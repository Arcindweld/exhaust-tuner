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
import time
import traceback


class Cancelled(BaseException):
    """Stop was pressed. A BaseException, so the pure modules' `except Exception` blocks cannot swallow it."""


class Ended(Cancelled):
    """The job was ended by something other than Stop (round two): its document closed or stopped being the active
    one, or the add-in stopped. A Cancelled, so every job's clean-up runs as for Stop. keep_model True: the job's
    design must not be touched any more (it is closing, or it is not the active document), so its clean-up skips the
    Fusion calls (cadtools._may_touch). The page gets this text as the answer, not the plain 'Stopped.'."""

    def __init__(self, text, keep_model=False, why='document'):
        Cancelled.__init__(self, text)
        self.keep_model, self.why = keep_model, why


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


def result_of(err, reason=None):
    """The page's answer for a job that ended with an exception, the same shape cadtools.dispatch gives. reason: the
    Ended the runner threw in (document closed or switched, add-in stopped); its text leads, the job's own clean-up
    words follow, and the answer says ended_by instead of stopped (the page shows its own words for a plain Stop, which
    would hide why). Before round two there was no reason and the answer is unchanged."""
    if reason is not None and isinstance(err, Cancelled):
        tail = str(err) if err is not reason else ''
        if tail.startswith('Stopped.'):
            tail = tail[len('Stopped.'):].strip()
        return {'ok': False, 'ended_by': reason.why, 'msg': (str(reason) + (' ' + tail if tail else '')).strip()}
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
    def __init__(self, jid, emit, finish, cancel, guard=None, meta=None):
        self.id, self.emit, self.finish, self.cancel = jid, emit, finish, cancel
        self.gen, self.done, self.result = None, False, None
        self.chunks = 0          # main-thread chunks run (the tests check builds are split one per event)
        self.computes = 0
        self.guard = guard       # guard() -> None, or an Ended to throw in before the next chunk (document gone)
        self.meta = meta or {}   # what the caller wants kept with the job (cadtools: its document and action)
        self.reason = None       # the Ended thrown in, if any (its words lead the answer)
        self.running = False     # inside one of its chunks now
        self.pending = None      # an Ended asked for while the chunk ran: thrown in at its next yield
        self.threads = []        # its worker threads (joined when the add-in stops)


class Runner(object):
    """Drives jobs on Fusion's main thread. post_main(fn) must arrange for fn() to run later on the main thread (in the
    add-in: a queue plus Application.fireCustomEvent; in the tests: a list the test pumps). spawn(fn) starts fn in a
    worker thread. main_ident: the main thread (the one that made the Runner, unless given); every chunk of every job
    is checked to run there, and a chunk found elsewhere is recorded in .violations and stops its job."""

    def __init__(self, post_main, spawn=None, main_ident=None):
        self.post_main = post_main
        self.spawn = spawn or self._thread
        self.main_ident = main_ident if main_ident is not None else threading.get_ident()
        self.jobs = {}
        self.violations = []
        self.throwing = None     # the exception being thrown into a job right now (cadtools reads its keep_model)
        self._lock = threading.Lock()

    @staticmethod
    def _thread(f):
        t = threading.Thread(target=f, daemon=True)
        t.start()
        return t

    def running(self):
        """The jobs not yet finished (round two: one build job at a time; cadtools refuses a second)."""
        with self._lock:
            return [j for j in self.jobs.values() if not j.done]

    def start(self, jid, make_gen, emit, finish, cancel=None, guard=None, meta=None):
        """make_gen(ctx) -> the job's generator. Its first chunk runs now, on the calling (main) thread; finish(result)
        is called once, on the main thread, with the page's answer (a dict). guard(): called on the main thread before
        every later chunk; an exception it returns is thrown into the job there (its design closed or switched)."""
        job = Job(str(jid), emit, finish, cancel or threading.Event(), guard, meta)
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

    def abort(self, jid, exc=None):
        """End a job now, on the main thread (round two): the document is closing or switching, or the add-in stops.
        Its cancel flag is set (a worker stops at its next progress line) and exc (an Ended; Cancelled() if None) is
        thrown into the generator where it waits, so its own clean-up runs before this returns. A Compute still running
        in a worker hands back later; that late chunk finds the job done and does nothing. Called during one of the
        job's own chunks (an event Fusion fired inside it), the exception waits for the chunk's next yield. Returns True
        when the job ended here."""
        with self._lock:
            job = self.jobs.get(str(jid))
        if job is None or job.done:
            return False
        job.cancel.set()
        exc = exc if exc is not None else Cancelled()
        if isinstance(exc, Ended):
            job.reason = job.reason or exc
        if job.running:
            job.pending = exc
            return False
        for _ in range(3):                 # a clean-up that yields again gets Cancelled again; then it is closed
            if job.done:
                break
            self._advance(job, None, exc, post=False)
            exc = Cancelled()
        if not job.done:
            self._finish(job, None, job.reason or Cancelled())
        return True

    def drain(self, exc=None, timeout=5.0):
        """The add-in is stopping: end every job now (each one's clean-up runs here, on the main thread), then wait up
        to timeout seconds in all for their worker threads (a router search ends at its next progress line). Returns
        (jobs ended, worker threads still running)."""
        with self._lock:
            js = list(self.jobs.values())
        n = 0
        threads = []
        for j in js:
            threads.extend(j.threads)
            if self.abort(j.id, exc):
                n += 1
        t_end = time.time() + timeout
        for t in threads:
            t.join(max(0.0, t_end - time.time()))
        return n, sum(1 for t in threads if t.is_alive())

    def _advance(self, job, value, exc, post=True):
        if job.done:
            return
        if threading.get_ident() != self.main_ident:
            self.violations.append('job %s chunk ran off the main thread' % job.id)
            exc = RuntimeError('internal: a job chunk ran off the main thread')
        if exc is None and job.guard is not None:
            try:
                g = job.guard()
            except Exception:
                g = None
            if g is not None:
                job.cancel.set()
                if isinstance(g, Ended):
                    job.reason = job.reason or g
                exc = g
        job.chunks += 1
        while True:
            if exc is None and job.pending is not None:
                exc, job.pending = job.pending, None
            if exc is None and job.cancel.is_set():
                exc = Cancelled()
            job.running = True
            self.throwing = exc if exc is not None else None
            try:
                y = job.gen.throw(exc) if exc is not None else job.gen.send(value)
            except StopIteration as s:
                job.running, self.throwing = False, None
                self._finish(job, s.value, None)
                return
            except BaseException as e:
                job.running, self.throwing = False, None
                self._finish(job, None, e)
                return
            job.running, self.throwing = False, None
            value, exc = None, None
            if not post:
                if isinstance(y, (Compute, Step)):
                    return             # abort() throws again or closes the job
                exc = TypeError('a job yielded %r; only Compute and Step are allowed' % (y,))
                continue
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
        t = self.spawn(work)
        if isinstance(t, threading.Thread):
            job.threads.append(t)

    def _finish(self, job, result, err):
        job.done = True
        try:
            job.gen.close()
        except Exception:
            pass
        res = result_of(err, job.reason) if err is not None else result
        if res is None:
            res = {'ok': True}
        job.result = res
        with self._lock:
            self.jobs.pop(job.id, None)
        try:
            job.finish(res)
        except Exception:
            pass
