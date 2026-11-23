"""Long panel actions without freezing Fusion (docs/ADDIN_RELIABILITY_2026-11-23.md, item 1).

Fusion runs its UI and every add-in on one main thread. Until 4.25.0 each panel button (auto-route, recommend charge
piping, check clearance, tack jig, print split) ran to the end inside the palette's HTML event, and progress was shown
by calling adsk.doEvents() in loops; Autodesk's "Working in a Separate Thread" page says long work does not belong in
an event handler and that doEvents in a long loop is likely to crash Fusion at some point.

Now each such action is written as a generator, a "job", that makes the split between pure computation and Fusion
calls explicit:
    def job(data, ctx):
        markers = read_the_selection()                  # Fusion calls: on the main thread
        plan = yield Compute(router.route, scene, spec, log=ctx.log)   # pure Python: in a worker thread
        for tube in plan:
            build(tube)                                 # Fusion calls: back on the main thread
            yield Step('Built %s' % tube.name, k, n)    # hand Fusion its main thread back between tubes
        return {'ok': True, ...}                        # what the page gets, as before
A Compute runs its function in a worker thread that never touches the Fusion API (the functions handed to it come from
the add-in's pure modules: router, templates, chargeroute, turbomani, jig, printsplit, roundcheck, releasecheck); the
result comes back to the main thread through a custom event (Application.registerCustomEvent / fireCustomEvent, the
pattern hostrun.py already used for OpenWAM). A Step ends one main-thread chunk: the runner posts the progress line and
asks for the next chunk through the same custom event, so Fusion repaints and takes clicks between tubes, without
doEvents.

Two drivers run the same generator:
  run_sync(gen)        the old path (the page's direct action call): everything inline, results identical by
                       construction, Steps shown with the status callback;
  Runner.start(...)    the job path (the page's hostCall): the first chunk runs inside the HTML event (reading the
                       selection), then the handler returns at once and the rest runs as above.
Stop: Runner.cancel() (the page's per-run Stop) sets the job's event; the job is stopped at its next Step or when its
Compute returns (ctx.log raises Cancelled inside the worker, so the router stops at its next progress line); the
generator sees Cancelled where it waited and can clean up (delete the half-built component) before it ends.

This module imports nothing from Fusion: tests/test_jobs.py drives it with a fake event queue."""
import threading
import traceback


class Cancelled(BaseException):
    """Stop was pressed. A BaseException, so the pure modules' `except Exception` blocks cannot swallow it."""


class Compute(object):
    """Run fn(*args, **kw) off the main thread; the generator gets its return value (or its exception, raised where it
    yielded). label: an optional progress line posted as it starts."""
    __slots__ = ('fn', 'args', 'kw', 'label')

    def __init__(self, fn, *args, **kw):
        self.label = kw.pop('label', None)
        self.fn, self.args, self.kw = fn, args, kw


class Step(object):
    """End of one main-thread chunk: text for the progress line, and count/of when it counts parts built."""
    __slots__ = ('text', 'count', 'of')

    def __init__(self, text, count=None, of=None):
        self.text, self.count, self.of = text, count, of


def step_event(text, count=None, of=None):
    """The page's progress event for a line (web/index.html progHostEv: 'step' shows the text; 'done' with count/of
    shows a bar)."""
    if count is not None and of:
        return {'event': 'done', 'count': int(count), 'of': int(of), 'model': str(text)}
    return {'event': 'step', 'step': str(text)}


def result_of(err):
    """The page's answer for a job that ended with an exception, the same shape cadtools.dispatch gives."""
    if isinstance(err, Cancelled):
        return {'ok': False, 'stopped': True, 'msg': str(err) or 'Stopped.'}
    if isinstance(err, ValueError):
        return {'ok': False, 'msg': str(err)}
    tb = ''.join(traceback.format_exception(type(err), err, err.__traceback__))
    return {'ok': False, 'msg': 'Exhaust Tuner hit an error:\n' + tb}


class Ctx(object):
    """What a job's code is handed. log(text): a progress line; safe from any thread. From a worker it raises
    Cancelled once Stop was pressed (that is how a long router search stops); on the main thread it never raises."""

    def __init__(self, emit=None, cancel=None, main_ident=None):
        self.emit = emit or (lambda ev: None)
        self.cancel = cancel or threading.Event()
        self.main_ident = main_ident

    def log(self, text):
        if self.cancel.is_set() and threading.get_ident() != self.main_ident:
            raise Cancelled()
        self.emit(step_event(text))

    def cancelled(self):
        return self.cancel.is_set()


class SyncCtx(Ctx):
    """For run_sync: log goes to the status callback (on the main thread, as before), and never raises."""

    def __init__(self, status=None):
        Ctx.__init__(self, None, None, threading.get_ident())
        self.status = status

    def log(self, text):
        if self.status:
            self.status(text)


def run_sync(gen, status=None):
    """Drive a job to the end inline: Compute runs in place, Step goes to status(text). Returns the job's result;
    exceptions propagate as they did from the old synchronous actions."""
    value, exc = None, None
    while True:
        try:
            y = gen.throw(exc) if exc is not None else gen.send(value)
        except StopIteration as s:
            return s.value
        value, exc = None, None
        if isinstance(y, Compute):
            try:
                value = y.fn(*y.args, **y.kw)
            except Exception as e:          # handed back to the job where it asked, as a plain call would raise it
                exc = e
        elif isinstance(y, Step):
            if status:
                status(y.text)
        else:
            exc = TypeError('a job yielded %r; only Compute and Step are allowed' % (y,))


class Job(object):
    def __init__(self, jid, emit, finish, cancel):
        self.id, self.emit, self.finish, self.cancel = jid, emit, finish, cancel
        self.gen, self.done, self.result = None, False, None
        self.chunks = 0          # main-thread chunks run (the tests check builds are split one per event)
        self.computes = 0


class Runner(object):
    """Drives jobs on Fusion's main thread. post_main(fn) must arrange for fn() to run later on the main thread (in the
    add-in: a queue plus Application.fireCustomEvent; in the tests: a list the test pumps). spawn(fn) starts fn in a
    worker thread. main_ident: the main thread (the one that made the Runner, unless given); every chunk of every job
    is checked to run there, and a chunk found elsewhere is recorded in .violations and stops its job."""

    def __init__(self, post_main, spawn=None, main_ident=None):
        self.post_main = post_main
        self.spawn = spawn or (lambda f: threading.Thread(target=f, daemon=True).start())
        self.main_ident = main_ident if main_ident is not None else threading.get_ident()
        self.jobs = {}
        self.violations = []
        self._lock = threading.Lock()

    def start(self, jid, make_gen, emit, finish, cancel=None):
        """make_gen(ctx) -> the job's generator. Its first chunk runs now, on the calling (main) thread; finish(result)
        is called once, on the main thread, with the page's answer (a dict)."""
        job = Job(str(jid), emit, finish, cancel or threading.Event())
        ctx = Ctx(emit, job.cancel, self.main_ident)
        with self._lock:
            self.jobs[job.id] = job
        try:
            job.gen = make_gen(ctx)
        except BaseException as e:          # a job that fails before it is a generator (bad input)
            self._finish(job, None, e)
            return job
        self._advance(job, None, None)
        return job

    def cancel(self, jid=None):
        with self._lock:
            js = list(self.jobs.values()) if jid is None else [j for k, j in self.jobs.items() if k == str(jid)]
        for j in js:
            j.cancel.set()
        return len(js)

    def _advance(self, job, value, exc):
        if job.done:
            return
        if threading.get_ident() != self.main_ident:
            self.violations.append('job %s chunk ran off the main thread' % job.id)
            exc = RuntimeError('internal: a job chunk ran off the main thread')
        job.chunks += 1
        while True:
            if exc is None and job.cancel.is_set():
                exc = Cancelled()
            try:
                y = job.gen.throw(exc) if exc is not None else job.gen.send(value)
            except StopIteration as s:
                self._finish(job, s.value, None)
                return
            except BaseException as e:
                self._finish(job, None, e)
                return
            value, exc = None, None
            if isinstance(y, Compute):
                self._compute(job, y)
                return
            if isinstance(y, Step):
                try:
                    job.emit(step_event(y.text, y.count, y.of))
                except Exception:
                    pass
                self.post_main(lambda: self._advance(job, None, None))
                return
            exc = TypeError('a job yielded %r; only Compute and Step are allowed' % (y,))

    def _compute(self, job, c):
        job.computes += 1
        if c.label:
            try:
                job.emit(step_event(c.label))
            except Exception:
                pass

        def work():
            try:
                r, e = c.fn(*c.args, **c.kw), None
            except BaseException as ex:     # Cancelled from ctx.log included
                r, e = None, ex
            self.post_main(lambda: self._advance(job, r, e))
        self.spawn(work)

    def _finish(self, job, result, err):
        job.done = True
        try:
            job.gen.close()
        except Exception:
            pass
        res = result_of(err) if err is not None else result
        if res is None:
            res = {'ok': True}
        job.result = res
        with self._lock:
            self.jobs.pop(job.id, None)
        try:
            job.finish(res)
        except Exception:
            pass
