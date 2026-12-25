// Round chamber between two pipes, for exhaust-tuner-fem (rust/et_fem). parts 4: quarter model, pipes on the axis; 2: half model,
// pipes shifted by off1 / off2 along x; metres. gmsh -3 chamber.geo -o chamber.msh -setnumber D 0.1524 ...
SetFactory("OpenCASCADE");
DefineConstant[ D=0.1524, L=0.3, d=0.0508, off1=0, off2=0, lp=0.06, h=0.02, hs=0.003, nc=16, parts=4 ];
a = 2*Pi/parts;
Cylinder(1) = {0,0,0, 0,0,L, D/2, a};
Cylinder(2) = {off1,0,-lp, 0,0,lp, d/2, a};
Cylinder(3) = {off2,0,L, 0,0,lp, d/2, a};
v() = BooleanFragments{ Volume{1}; Delete; }{ Volume{2,3}; Delete; };
Physical Volume("chamber") = {1}; Physical Volume("in") = {2}; Physical Volume("out") = {3};
e = 1e-5;
Physical Surface("port1") = Surface In BoundingBox{-1,-1,-lp-e,1,1,-lp+e};
Physical Surface("port2") = Surface In BoundingBox{-1,-1,L+lp-e,1,1,L+lp+e};
// finer round the two steps, where the field is singular at the edge
rim() = Curve In BoundingBox{off1-d/2-e,-d/2-e,-e,off1+d/2+e,d/2+e,e};
rim() += Curve In BoundingBox{off2-d/2-e,-d/2-e,L-e,off2+d/2+e,d/2+e,L+e};
Field[1] = Distance; Field[1].CurvesList = {rim()}; Field[1].Sampling = 60;
Field[2] = Threshold; Field[2].InField = 1; Field[2].SizeMin = hs; Field[2].SizeMax = h; Field[2].DistMin = 0.002; Field[2].DistMax = 0.03;
Background Field = 2;
Mesh.MeshSizeMax = h; Mesh.MeshSizeFromCurvature = nc; Mesh.ElementOrder = 2; Mesh.MshFileVersion = 2.2;
