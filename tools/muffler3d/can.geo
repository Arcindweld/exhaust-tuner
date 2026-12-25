// Straight-through can on a core perforated over its whole length, quarter model, for exhaust-tuner-fem (rust/et_fem); metres.
SetFactory("OpenCASCADE");
// the pipes, the core and the annulus are separate volumes, so the case file can say what lies between them
DefineConstant[ D=0.1524, L=0.315, d=0.074, lp=0.06, h=0.02, nc=16 ];
Cylinder(1) = {0,0,0, 0,0,L, d/2, Pi/2};
Cylinder(2) = {0,0,-lp, 0,0,lp, d/2, Pi/2};
Cylinder(3) = {0,0,L, 0,0,lp, d/2, Pi/2};
Cylinder(4) = {0,0,0, 0,0,L, D/2, Pi/2};
Cylinder(5) = {0,0,0, 0,0,L, d/2, Pi/2};
BooleanDifference(6) = { Volume{4}; Delete; }{ Volume{5}; Delete; };
v() = BooleanFragments{ Volume{1}; Delete; }{ Volume{2,3,6}; Delete; };
Physical Volume("core") = {1};
Physical Volume("in") = {2};
Physical Volume("out") = {3};
Physical Volume("annulus") = {6};
e=1e-5;
Physical Surface("port1") = Surface In BoundingBox{-1,-1,-lp-e,1,1,-lp+e};
Physical Surface("port2") = Surface In BoundingBox{-1,-1,L+lp-e,1,1,L+lp+e};
Mesh.MeshSizeMax=h; Mesh.MeshSizeFromCurvature=nc; Mesh.ElementOrder=2; Mesh.MshFileVersion=2.2;
