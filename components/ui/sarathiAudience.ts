import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type BookedSeat={id:string;eye:number[];marker:number[]};

/** Seated audience, shared geometry and one instance per occupied chair. */
export function makeAudience(seats:BookedSeat[]) {
  const group=new T.Group();group.name='Demo audience · booked seats only';
  const sphere=(x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
    const geo=new T.SphereGeometry(1,12,8);
    geo.scale(sx,sy,sz);geo.translate(x,y,z);return geo;
  };
  const limb=(from:[number,number,number],to:[number,number,number],r0:number,r1:number)=>{
    const a=new T.Vector3(...from),b=new T.Vector3(...to),dir=b.clone().sub(a);
    const geo=new T.CylinderGeometry(r1,r0,dir.length(),9,1);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
    geo.translate(...a.add(b).multiplyScalar(.5).toArray());
    return geo;
  };
  const merge=(items:T.BufferGeometry[])=>{
    const result=mergeGeometries(items);items.forEach(g=>g.dispose());return result;
  };
  const jacket=merge([
    sphere(0,-.40,0,.227,.278,.130),sphere(0,-.57,-.025,.19,.141,.135),
    limb([-.185,-.27,.005],[-.23,-.53,-.065],.087,.064),
    limb([.185,-.27,.005],[.23,-.53,-.065],.087,.064),
    limb([-.23,-.53,-.065],[-.201,-.57,-.31],.064,.047),
    limb([.23,-.53,-.065],[.201,-.57,-.31],.064,.047),
  ]);
  const denim=merge([
    limb([-.097,-.601,-.012],[-.107,-.655,-.358],.105,.085),
    limb([.097,-.601,-.012],[.107,-.655,-.358],.105,.085),
    limb([-.107,-.655,-.358],[-.11,-1.055,-.365],.085,.054),
    limb([.107,-.655,-.358],[.11,-1.055,-.365],.085,.054),
    sphere(-.11,-1.051,-.422,.073,.052,.132),sphere(.11,-1.051,-.422,.073,.052,.132),
  ]);
  const skin=merge([
    sphere(0,-.023,-.027,.112,.151,.105),
    sphere(0,-.167,.004,.065,.105,.062),
    sphere(0,-.035,-.13,.026,.035,.027),
    sphere(-.109,-.025,-.025,.017,.034,.024),sphere(.109,-.025,-.025,.017,.034,.024),
    sphere(-.201,-.57,-.333,.048,.039,.065),sphere(.201,-.57,-.333,.048,.039,.065),
  ]);
  const hair=new T.SphereGeometry(1,12,8,0,Math.PI*2,0,Math.PI*.58);
  hair.scale(.116,.126,.115);hair.translate(0,.035,-.01);
  const mats=[jacket,denim,skin,hair].map(()=>new T.MeshStandardMaterial({color:0xffffff,roughness:.88}));
  const pieces=[jacket,denim,skin,hair].map((g,i)=>new T.InstancedMesh(g,mats[i],seats.length));
  const colours=[
    ['#523e53','#4c575f','#5e4a3d','#6b433f','#454b69','#565945','#756458'],
    ['#252736','#30303c','#3b3437','#303941'],
    ['#977563','#b38b6c','#735347','#a77d62','#77503d'],
    ['#262128','#2d2425','#3c302a','#211e23'],
  ];
  const pose=new T.Object3D();
  seats.forEach((s,i)=>{
    const variation=(i*11)%13;
    pose.position.set(s.eye[0],s.eye[1]+.23,s.eye[2]+.105+(variation%3)*.025);
    pose.rotation.y=((variation%7)-3)*.045;
    pose.scale.setScalar(.94+variation*.009);pose.updateMatrix();
    pieces.forEach((mesh,k)=>{
      mesh.setMatrixAt(i,pose.matrix);
      const palette=colours[k];mesh.setColorAt(i,new T.Color(palette[(i*3+k+variation)%palette.length]));
    });
  });
  pieces.forEach(mesh=>{mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;group.add(mesh);});
  return {group,count:seats.length,dispose:()=>{pieces.forEach(p=>p.dispose());[jacket,denim,skin,hair].forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}};
}
