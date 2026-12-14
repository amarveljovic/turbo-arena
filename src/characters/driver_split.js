// v20.4 split rider (AyVe): body, driver (hip pivot) and head (neck pivot) are separate nodes of the GLB (tools/wheels.py split_driver); arms and steering wheel are built here.
// Everything below is in the driver's local space (origin = hip). Two-bone arms reach from the shoulders to the wheel rim, the wheel turns with the front wheels.
function drvRig(d,root){const dr=root.getObjectByName('driver'),hd=root.getObjectByName('head');if(dr&&hd)d.dv={dr,hd,hip:dr.position.y}}
function drvAnim(d,u){const v=d.dv,Z=u.uRid.value,B=u.uBody.value;
  // the driver follows the body (roll, pitch, spring) and adds his own lean and nod (the numbers that shear a bike rider); the head tilts further into the bend and looks along it;
  // arms and wheel turn about the wheel axis in the vertex shader (uArm, weighted per vertex by tools/wheels.py), the shoulders turn a little with it
  v.dr.position.y=v.hip-B.x-.46*B.z;v.dr.rotation.set(-B.z+Z.w,-d.st*.18,B.y-Z.z);v.hd.rotation.set(0,d.hd*.5+d.st*.18,-(d.ln||0)*.8);Z.z=Z.w=0;u.uHd.value.z=0;u.uArm.value=-d.st*2.2}
