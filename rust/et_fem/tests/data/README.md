Meshes for tests/solver.rs, made with Gmsh 5.0.0 from tools/muffler3d (coordinates rounded to 7 figures):

    gmsh -3 chamber.geo -o chamber_quarter.msh -setnumber h 0.03 -setnumber hs 0.006
    gmsh -3 chamber.geo -o chamber_offset_half.msh -setnumber parts 2 -setnumber off1 0.04 -setnumber off2 0.04 -setnumber h 0.03 -setnumber hs 0.012
    gmsh -3 can.geo -o can_c08_quarter.msh -setnumber D 0.1644 -setnumber L 0.2572 -setnumber d 0.049 -setnumber h 0.022 -setnumber nc 12
    gmsh -3 can.geo -o can_c07_quarter.msh -setnumber h 0.022 -setnumber nc 12
