import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import seats from '@/lib/sarathi-real-seats.json';
import palace from '@/lib/picture-palace.json';
import { makeAudience } from './sarathiAudience';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export type View = 'overview' | 'front' | 'center' | 'back';
type Events = {
  ready: (stats: { triangles: number; draws: number }) => void;
  error: () => void; status: (s: 'loading' | 'playing' | 'paused' | 'ended') => void;
  time: (t: number) => void;
  select: (id: string) => void;
};
const SHOTS: Record<View,string> = { overview:'CinemaCutgentle_camera_push', front:'A02', center:'E07', back:'I08' };
const FALLBACK: Record<View,[number,number,number]> = {
  overview:[.08,5.63,13.25], front:[-5.9,2.6,-5.4], center:[-.31,3.8,3.2], back:[.65,5.0,9.7],
};
const FOV: Record<View,number> = {overview:47,front:64,center:56,back:48};

type FiberSurface = {
  renderer: T.WebGLRenderer;
  scene: T.Scene;
  camera: T.PerspectiveCamera;
  invalidate: () => void;
};

export function bootHall(host:HTMLElement, events:Events, mode: "tour"|"booking"="tour", fiber?:FiberSurface) {
  const renderer=fiber?.renderer??new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  if(!fiber)renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, innerWidth<820 ? 1.12 : 1.45));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.17;
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  if(!fiber)host.appendChild(canvas);
  const glScene=fiber?.scene??new T.Scene();glScene.background=new T.Color('#100b10');
  const camera=fiber?.camera??new T.PerspectiveCamera(47,1,.07,110);
  const center=new T.Vector3(0,4.6,-11.8);
  const target=center.clone();
  const position=new T.Vector3(...FALLBACK.overview);
  camera.position.copy(position);camera.lookAt(target);
  glScene.add(new T.HemisphereLight(0xffe1ce,0x706989,1.44));
  const key=new T.DirectionalLight(0xffe0bb,1.35);key.position.set(-4,9,8);glScene.add(key);
  const practical=new T.PointLight(0xe49e61,56,19,2);practical.position.set(-5.6,6,6.2);glScene.add(practical);
  const practical2=new T.PointLight(0xfcc783,62,18,2);practical2.position.set(5.8,6,-2.8);glScene.add(practical2);
  const projector=new T.PointLight(0x7ab5ff,0,17,2);projector.position.set(0,5.6,-10.1);glScene.add(projector);
  const video=document.createElement('video');
  video.loop=true;video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload='none';
  video.src=innerWidth<930?'/cinema/sarathi-projector-mobile.mp4':'/cinema/sarathi-projector.mp4';
  const movie=new T.VideoTexture(video);movie.colorSpace=T.SRGBColorSpace;movie.flipY=false;
  // A light-up title card is the first/last projection frame and buffering fallback.
  const slate=document.createElement('canvas');
  slate.width=960;slate.height=384;
  const ink=slate.getContext('2d');
  if(ink){
    const tint=ink.createLinearGradient(0,0,960,384);
    tint.addColorStop(0,'#18101d');tint.addColorStop(1,'#332342');
    ink.fillStyle=tint;ink.fillRect(0,0,960,384);
    ink.strokeStyle='#d4a472';ink.lineWidth=2;ink.strokeRect(22,22,916,340);
    ink.fillStyle='#ffebce';ink.textAlign='center';ink.textBaseline='middle';
    ink.font='italic 78px Georgia, serif';ink.fillText('Sarathi Cinemas',480,164);
    ink.fillStyle='#e2b985';ink.font='20px system-ui';ink.fillText('PRASADITYA MALL  •  RAJAHMUNDRY',480,235);
  }
  const titlePlate=new T.CanvasTexture(slate);
  titlePlate.colorSpace=T.SRGBColorSpace;titlePlate.flipY=false;
  const matte=new T.MeshBasicMaterial({ map:titlePlate, color:0xffffff, side:T.DoubleSide, toneMapped:false });
  const poster=document.createElement('canvas');poster.width=1920;poster.height=768;
  const posterPlate=new T.CanvasTexture(poster);
  posterPlate.colorSpace=T.SRGBColorSpace;posterPlate.flipY=false;
  let posterAvailable=false, posterFailed=false, posterDone=false, posterTime=0, posterFrame:number|undefined;
  const art=new Image();
  art.onload=()=>{
    if(disposed)return;
    const ctx=poster.getContext('2d');
    if(!ctx){posterFailed=true;frame();return;}
    const w=poster.height*art.naturalWidth/art.naturalHeight;
    ctx.fillStyle='#030705';ctx.fillRect(0,0,poster.width,poster.height);
    ctx.drawImage(art,(poster.width-w)/2,0,w,poster.height);
    const shade=ctx.createLinearGradient(0,0,670,0);
    shade.addColorStop(0,'#030705');shade.addColorStop(.58,'rgba(3,7,5,.8)');shade.addColorStop(1,'rgba(3,7,5,0)');
    ctx.fillStyle=shade;ctx.fillRect(0,0,670,poster.height);
    ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#e5f4e9';
    ctx.font='600 49px system-ui, sans-serif';
    if('letterSpacing' in ctx)ctx.letterSpacing='6px';
    ctx.fillText('COMING SOON',100,391);
    ctx.fillStyle='#8cbca0';ctx.fillRect(101,347,60,3);
    posterPlate.needsUpdate=true;posterAvailable=true;frame();
  };
  art.onerror=()=>{posterFailed=true;frame();};
  art.src='/cinema/coming-soon-private.jpg';
  function projectorMedia(showFilm:boolean){
    const texture=showFilm?movie:posterAvailable&&!posterDone&&posterFrame!==undefined?posterPlate:titlePlate;
    if(matte.map!==texture){matte.map=texture;matte.needsUpdate=true;}
    host.dataset.projection=showFilm?'film':texture===posterPlate?'poster':'title';
    frame();
  }
  let loops=0, lastVideoTime=0;
  let mixer:T.AnimationMixer|undefined;
  let actions:T.AnimationAction[]=[];
  type Motion = Record<string,{targets:string[];frames:number[][]}>;
  let moviePoses:Motion={};
  let curtainMeshes:{mesh:T.Mesh;frames:number[][];indices:number[]}[]=[];
  function applyCurtains(t:number) {
    if(!curtainMeshes.length){mixer?.setTime(t);return;}
    for(const c of curtainMeshes) {
      const f=Math.max(0,Math.min(c.frames.length-1,t*12)), i=Math.floor(f), j=Math.min(c.frames.length-1,i+1), k=f-i;
      const val=c.mesh.morphTargetInfluences;
      if(!val)continue;
      for(let n=0;n<c.indices.length;n++){
        const ix=c.indices[n];if(ix>=0)val[ix]=c.frames[i][n]*(1-k)+c.frames[j][n]*k;
      }
    }
  }
  let model:T.Group|undefined;
  let palaceLayer:T.Group|undefined;
  const houseDiffusers=new Set<T.MeshStandardMaterial>();
  function palaceLighting(progress:number){
    if(!palaceLayer)return;
    const dim=T.MathUtils.smoothstep(progress,0,1);
    houseDiffusers.forEach(m=>{m.emissiveIntensity=T.MathUtils.lerp(2.4,.42,dim);});
    host.dataset.houseLights=dim.toFixed(2);
    practical.intensity=T.MathUtils.lerp(62,35,dim);
    practical2.intensity=T.MathUtils.lerp(65,37,dim);
    key.intensity=T.MathUtils.lerp(1.50,1.02,dim);
  }
  function installPicturePalace(layer:T.Group){
    if(!model)return;
    const specs:Record<string,(string|number)[]>=palace.base;
    const rearTint=new T.Color(palace.rearMultiplier);
    const tintWhite=new T.Color('#ffffff');
    const matrix=new T.Matrix4(), chair=new T.Vector3();
    let rearCount=0;
    model.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      const mats=Array.isArray(o.material)?o.material:[o.material];
      let upholstered=false;
      mats.forEach(m=>{
        if(!(m instanceof T.MeshStandardMaterial))return;
        const name=m.name.replace(/^Web\s*\|\s*/,'').replace(/\s*\|\s*recliner$/,'');
        const spec=/garnet velvet/i.test(name)?palace.curtain:specs[name];
        if(typeof spec?.[0]==='string'&&typeof spec[1]==='number'){m.color.set(spec[0]);m.roughness=spec[1];}
        if(name.startsWith('Oxblood'))upholstered=true;
      });
      if(o instanceof T.InstancedMesh&&upholstered){
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,matrix);chair.setFromMatrixPosition(matrix).applyMatrix4(o.matrixWorld);
          const back=chair.z>3.5; if(back)rearCount++;
          o.setColorAt(i,back?rearTint:tintWhite);
        }
        if(o.instanceColor)o.instanceColor.needsUpdate=true;
      }
    });
    palaceLayer=layer;glScene.add(layer);
    layer.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{
        if(m instanceof T.MeshStandardMaterial && /Warm house lights/.test(m.name))houseDiffusers.add(m);
      });
    });
    host.dataset.interior='picture-palace';
    host.dataset.rearFabric=String(rearCount);
  }

  let disposed=false, visible=true, ready=false, opening=false, filmRequested=false, anim=0;
  let last=performance.now(), started=0, baseFov=47, shot:View='overview', yaw=0,pitch=0;
  let pointer:{x:number;y:number;startX:number;startY:number}|null=null;
  const audience=makeAudience(seats.filter(s=>s.status==='taken'));
  glScene.add(audience.group);
  host.dataset.bookedAudience=String(audience.count);
  const markerGeo=new T.SphereGeometry(.19,12,6);
  markerGeo.scale(1,.36,1);
  const markerMat=new T.MeshBasicMaterial();
  const markers=new T.InstancedMesh(markerGeo,markerMat,seats.length);
  const rig=new T.Matrix4();
  const raycaster=new T.Raycaster();
  const pointerNdc=new T.Vector2();
  let marksActive=false;
  let mapCamera=false;
  for(let i=0;i<seats.length;i++){
    const item=seats[i],booked=item.status==='taken';
    rig.makeScale(booked?.68:1,1,booked?.68:1);
    rig.setPosition(item.marker[0],item.marker[1]+(booked?.69:.17),item.marker[2]);
    markers.setMatrixAt(i,rig);
  }
  glScene.add(markers);markers.visible=false;
  function highlight(ids:string[],show:boolean){
      marksActive=show;markers.visible=show;
      for(let i=0;i<seats.length;i++)markers.setColorAt(i,new T.Color(ids.includes(seats[i].id)?'#ffb256':seats[i].status==='taken'?'#d39d8d':'#65d6a5'));
      if(markers.instanceColor)markers.instanceColor.needsUpdate=true;
      frame();
  }
  // These markers belong to the room: a vertical cone, an actual light
  // pointing down, and a horizontal ring at seated head height.
  const beamGeometry=new T.CylinderGeometry(.032,.59,1,32,1,true);
  const ringGeometry=new T.TorusGeometry(.48,.018,7,56);
  const poolGeometry=new T.CircleGeometry(.58,48);
  const ringMaterial=new T.MeshBasicMaterial({color:0xffb649,toneMapped:false});
  const beamMaterial=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.FrontSide,
    vertexShader:`
      varying float beamY;
      varying vec3 norm;
      varying vec3 viewDir;
      void main() {
        beamY = position.y + .5;
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        norm = normalize(normalMatrix * normal);
        viewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader:`
      varying float beamY;
      varying vec3 norm;
      varying vec3 viewDir;
      void main() {
        float feather = pow(abs(dot(normalize(norm), normalize(viewDir))), .65);
        float ends = smoothstep(0., .1, beamY) * (1. - smoothstep(.85, 1., beamY));
        gl_FragColor = vec4(1., .59, .23, feather * ends * mix(.18,.34,beamY));
      }
    `,
  });
  const poolMaterial=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 p;
      void main() { p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
    `,
    fragmentShader:`
      varying vec2 p;
      void main() {
        float a = (1. - smoothstep(.28,1.,length(p))) * .29;
        gl_FragColor = vec4(1., .63, .25, a);
      }
    `,
  });
  const bookingLights=mode==='booking'?Array.from({length:6},()=>{
    const beam=new T.Mesh(beamGeometry,beamMaterial);
    const ring=new T.Mesh(ringGeometry,ringMaterial);
    const pool=new T.Mesh(poolGeometry,poolMaterial);
    const spotlight=new T.SpotLight(0xffcc8a,0,20,.085,.65,2);
    ring.rotation.x=pool.rotation.x=-Math.PI/2;
    pool.scale.y=1.23;
    beam.visible=ring.visible=pool.visible=false;
    glScene.add(beam,ring,pool,spotlight,spotlight.target);
    return {beam,ring,pool,spotlight};
  }):[];
  const floorRay=new T.Raycaster();
  const floorOrigin=new T.Vector3();
  const floorDown=new T.Vector3(0,-1,0);
  const floorBySeat=new Map<string,number>();
  let bookingCarpet:T.Object3D|undefined;
  function markBookingSeats(ids:string[],viewing:string|null){
    host.dataset.litSeats=ids.join(',');
    const lit=ids.map(id=>seats.find(s=>s.id===id)).filter(s=>s!==undefined);
    bookingLights.forEach(({beam,ring,pool,spotlight},i)=>{
      const seat=lit[i];
      pool.visible=!!seat;
      ring.visible=!!seat&&seat.id!==viewing;
      beam.visible=!!seat&&seat.id!==viewing;
      spotlight.intensity=0;
      if(!seat)return;
      const [x,y,z]=seat.marker;
      const chairZ=z+.18;
      let floor=floorBySeat.get(seat.id);
      if(floor===undefined){
        floorRay.set(floorOrigin.set(x,y+.45,chairZ),floorDown);
        floor=(bookingCarpet?floorRay.intersectObject(bookingCarpet,true)[0]?.point.y:undefined)??(y-.94);
        floorBySeat.set(seat.id,floor);
      }
      const head=9.30;
      const extent=head-floor;
      beam.position.set(x,(head+floor)/2,chairZ);
      beam.scale.set(1,extent,1.23);
      ring.position.set(x,seat.eye[1]+.18,chairZ);
      pool.position.set(x,floor+.018,chairZ);
      spotlight.position.set(x,head,chairZ);
      spotlight.target.position.set(x,floor,chairZ);
      spotlight.angle=Math.atan(.59/extent);
      spotlight.intensity=seat.id===viewing?0:extent*extent*4.8;
    });
    host.dataset.seatSpotlights=String(bookingLights.filter(l=>l.beam.visible).length);
    host.dataset.seatRings=String(bookingLights.filter(l=>l.ring.visible).length);
    frame();
  }
  const poses:Partial<Record<View,T.Vector3>>={};
  const cameraTarget=new T.Quaternion();
  const dummy=new T.Object3D();
  const gesture=new T.Quaternion();
  const angles=new T.Euler(0,0,0,'YXZ');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let elapsed=0;
  const tourStart=new T.Vector3(...FALLBACK.overview);
  const lookOffset=new T.Vector3();
  let previousJourney=-1;
  function journey(progress:number){
    if(!ready||reduce||progress===previousJourney)return;
    previousJourney=progress;mapCamera=false;
    // Ease into and out of one continuous revolution, not separate cuts.
    const t=T.MathUtils.smoothstep(progress,.035,.99);
    const theta=2*Math.PI*t;
    const side=Math.sin(theta), depth=Math.cos(theta);
    const low=(1-depth)/2;
    const orbitZ=3.45;
    position.set(
      tourStart.x*depth-5.65*side,
      tourStart.y-2.05*low,
      orbitZ+(tourStart.z-orbitZ)*depth
    );
    // Aim inside the room so the heading rotates with the orbit. Start and
    // finish on the projector, tilt down across the seats, then look upward
    // from the low pass before returning to the opening sightline.
    const takeoff=T.MathUtils.smoothstep(Math.min(t,1-t),0,.18);
    const aimY=center.y-2.5*Math.max(0,side)+1.5*Math.max(0,-side)-.5*low;
    lookOffset.set(
      -center.x*takeoff,
      (aimY-center.y)*takeoff,
      (orbitZ-center.z)*takeoff
    );
    baseFov=T.MathUtils.lerp(47,61,Math.max(Math.abs(side),low));
    yaw=0;pitch=0;
    host.dataset.tourProgress=progress.toFixed(3);
    host.dataset.orbitDegrees=(t*360).toFixed(1);
    host.dataset.cameraAngle=t===0?'Rear opening':t===1?'Return to screen':t<.38?'Left aisle · high to low':t<.62?'Low pass across the front':'Right aisle · rising';
    host.dataset.cameraTarget=position.toArray().map(x=>x.toFixed(2)).join(',');
    frame();
  }
  let openingActive=true;
  function setOpeningActive(open:boolean){
    if(open===openingActive)return;
    openingActive=open;
    frame();
  }
  const viewFov=()=>camera.aspect>=1?baseFov:Math.max(baseFov,Math.min(97,T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(baseFov*.78)/2)/camera.aspect))));
  const reframe=()=>{
    if(disposed)return;
    const {clientWidth:w,clientHeight:h}=host;if(!w||!h)return;
    if(mode==='booking'){
      const css=getComputedStyle(host);
      const x=Number.parseFloat(css.getPropertyValue('--booking-camera-left'))||0;
      const y=Number.parseFloat(css.getPropertyValue('--booking-camera-up'))||0;
      camera.setViewOffset(w,h,w*x,h*y,w,h);
    }
    if(!fiber)renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=viewFov();camera.updateProjectionMatrix();draw();frame();
  };
  const size=new ResizeObserver(reframe);
  size.observe(host);
  const visibility=new IntersectionObserver(([e])=>{
    visible=e.isIntersecting && e.intersectionRatio>=.13;
    if(!visible) {posterFrame=undefined;video.pause();}
    else if(ready) {ensureFilm();frame();}
  },{threshold:[0,.13]});
  visibility.observe(host);
  function resetShot(view:View) {
    mapCamera=false;lookOffset.set(0,0,0);shot=view;yaw=0;pitch=0;previousJourney=-1;
    position.copy(poses[view]??new T.Vector3(...FALLBACK[view]));
    baseFov=FOV[view];
    if(reduce) {
      camera.position.copy(position);camera.fov=viewFov();camera.updateProjectionMatrix();
      camera.lookAt(target);
    }
    frame();
  }
  function draw() {
    if (!disposed && ready) {if(fiber)fiber.invalidate();else renderer.render(glScene,camera);}
  }
  function frame() {if(!disposed && visible && !document.hidden && !anim)anim=requestAnimationFrame(tick);}
  function tick(now:number) {
    anim=0;
    if(!ready||!visible||disposed||document.hidden)return;
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
    const k=reduce?1:1-Math.exp(-7.5*dt);
    camera.position.lerp(position,k);
    const targetFov=viewFov();
    if(Math.abs(camera.fov-targetFov)>.01){camera.fov=T.MathUtils.lerp(camera.fov,targetFov,k);camera.updateProjectionMatrix();}
    dummy.position.copy(camera.position);
    target.copy(center).add(lookOffset);if(mapCamera){target.y-=2;target.z+=6;}
    dummy.lookAt(target);
    angles.set(pitch,yaw,0);
    gesture.setFromEuler(angles);
    // Object3D looks down +Z; the preview camera looks down -Z.
    dummy.rotateY(Math.PI);
    cameraTarget.copy(dummy.quaternion).multiply(gesture);
    camera.quaternion.slerp(cameraTarget,reduce?1:Math.max(.15,k));
    if(opening) {
      elapsed=reduce?5.75:Math.max(0,Math.min(5.75,(now-started)/1000));
      applyCurtains(elapsed);palaceLighting((elapsed-1.7)/4);projector.intensity=T.MathUtils.smoothstep(elapsed,1.1,3.6)*102;
      if(elapsed>=5.75) opening=false;
    }
    if(!opening&&!posterDone){
      if(posterFailed){
        posterDone=true;ensureFilm();
      }else if(posterAvailable){
        if(posterFrame===undefined){
          posterFrame=now;projectorMedia(false);
          if(!reduce)video.preload='auto';
        }else{
          posterTime+=now-posterFrame;
          posterFrame=now;
          if(posterTime>=3000){
            posterDone=true;projectorMedia(false);ensureFilm();
          }
        }
      }
    }
    draw();
    if(opening||(!posterDone&&posterAvailable)||!video.paused||Math.abs(camera.fov-targetFov)>.02||camera.position.distanceToSquared(position)>.00001||1-Math.abs(camera.quaternion.dot(cameraTarget))>.00001)frame();
  }
  function ensureFilm(){
    if(!ready||disposed||!visible||document.hidden||reduce||!posterDone||!video.paused)return;
    filmRequested=true;
    video.play().catch(()=>{projectorMedia(false);events.status('paused');});
  }
  function playFromStart() {
    if(!ready) return;
    for(const a of actions){a.reset();a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;a.play();} applyCurtains(0);
    started=performance.now();last=started;elapsed=0;
    video.pause();posterDone=false;posterTime=0;posterFrame=undefined;
    filmRequested=true;opening=true;
    projectorMedia(false);
    video.currentTime=0;lastVideoTime=0;
    ensureFilm();
    frame();
  }
  video.addEventListener('playing',()=>{projectorMedia(true);events.status('playing');});
  video.addEventListener('waiting',()=>projectorMedia(false));
  video.addEventListener('pause',()=>{if(!video.ended)events.status('paused');});
  video.addEventListener('ended',()=>{projectorMedia(false);events.status('ended');});
  video.addEventListener('error',()=>{projectorMedia(false);events.status('paused');});
  video.addEventListener('timeupdate',()=>{
    const t=video.currentTime;
    if(lastVideoTime>3 && t<lastVideoTime-2 && video.loop && !video.paused)loops++;
    lastVideoTime=t;
    host.dataset.filmLoops=String(loops);host.dataset.filmTime=t.toFixed(1);
    events.time(t);
  });
  const onVisibility=()=>{if(document.hidden){posterFrame=undefined;video.pause();}else{ensureFilm();frame();}};
  document.addEventListener('visibilitychange',onVisibility);
  const pointerStart=(e:PointerEvent)=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    pointer={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};canvas.setPointerCapture(e.pointerId);
  };
  const pointerMove=(e:PointerEvent)=>{
    if(!pointer)return;
    if(Math.hypot(e.clientX-pointer.startX,e.clientY-pointer.startY)>5){
      yaw=T.MathUtils.clamp(yaw-(e.clientX-pointer.x)*.0044,-.53,.53);
      pitch=T.MathUtils.clamp(pitch-(e.clientY-pointer.y)*.0044,-.33,.33);
      frame();
    }
    pointer={...pointer,x:e.clientX,y:e.clientY};
  };
  const pointerStop=(e:PointerEvent)=>{
    const p=pointer;pointer=null;
    if(e.type!=='pointerup'||!p||!marksActive||Math.hypot(e.clientX-p.startX,e.clientY-p.startY)>7)return;
    const r=canvas.getBoundingClientRect();
    pointerNdc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    raycaster.setFromCamera(pointerNdc,camera);
    const picked=raycaster.intersectObject(markers,false)[0]?.instanceId;
    if(picked!==undefined&&seats[picked].status!=='taken')events.select(seats[picked].id);
  };
  canvas.addEventListener('pointerdown',pointerStart);canvas.addEventListener('pointermove',pointerMove);
  canvas.addEventListener('pointerup',pointerStop);canvas.addEventListener('pointercancel',pointerStop);
  canvas.addEventListener('webglcontextlost',events.error);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  void Promise.all([
    loader.loadAsync('/cinema/sarathi-auditorium-phone.glb'),
    fetch('/cinema/curtain-poses.json').then(r=>r.ok?r.json() as Promise<Motion>:{}).catch(()=>({})),
    loader.loadAsync('/cinema/sarathi-picture-palace.glb').catch(()=>null),
  ]).then(([gltf,posesData,palaceKit])=>{
    if(disposed)return;
    moviePoses=posesData;

    if(disposed)return;
    model=gltf.scene;
    glScene.add(model);model.updateMatrixWorld(true);
    if(palaceKit)installPicturePalace(palaceKit.scene);
    if(mode==='booking')model.traverse(o=>{if(/patterned wool carpet/i.test(o.name))bookingCarpet=o;});
    const screen=model.getObjectByName('ProjectionSurface');
    if(!screen){events.error();return;}
    screen.traverse(o=>{if(o instanceof T.Mesh)o.material=matte;});
    screen.getWorldPosition(target);
    // The projection mesh has world-space vertices, so use its world-space bounding center.
    new T.Box3().setFromObject(screen).getCenter(center);
    target.copy(center);
    for(const [v,needle] of Object.entries(SHOTS)) {
      let node:T.Object3D|undefined;
      model.traverse(o=>{
        const name=o.name.replace(/[^a-zA-Z0-9_]/g,'');
        if(o instanceof T.Camera && (name.includes(needle) || (v==='overview' && /gentle.*camera/i.test(name))))node=o;
      });
      if(node)poses[v as View]=node.getWorldPosition(new T.Vector3());
    }
    mixer=new T.AnimationMixer(model);
    for(const [name,entry] of Object.entries(moviePoses)){
      const plain=(x:string)=>x.toLowerCase().replace(/[^a-z0-9]/g,'');
      model.traverse(o=>{
        if(o instanceof T.Mesh&&plain(o.name).includes(plain(name))&&o.morphTargetDictionary){
          const indices=entry.targets.map((k,i)=>o.morphTargetDictionary?.[k]??i);
          curtainMeshes.push({mesh:o,frames:entry.frames,indices});
        }
      });
    }
    if(!curtainMeshes.length) actions=gltf.animations.filter(a=>a.tracks.some(t=>t.name.includes("morphTargetInfluences"))).map(a=>mixer!.clipAction(a));
    host.dataset.curtains=String(curtainMeshes.length);

    const start=poses.overview?.clone()??new T.Vector3(...FALLBACK.overview);
    tourStart.copy(start);
    ready=true;position.copy(start);camera.position.copy(position);camera.lookAt(center);
    draw();
    events.ready({triangles:renderer.info.render.triangles,draws:renderer.info.render.calls});
    if(mode==='booking'||document.body.dataset.hallPhase==='chapters'){applyCurtains(5.75);palaceLighting(1);projector.intensity=38;projectorMedia(false);openingActive=false;frame();}else playFromStart();
  }).catch((err)=>{if(disposed)return;host.dataset.loadError=String(err);console.error("Sarathi model load",err);events.error();});
  return {
    reframe,
    markBookingSeats,
    bookingOverview: ()=>{
      mapCamera=false;previousJourney=-1;yaw=0;pitch=0;
      position.set(-.67,6.35,12.75);
      lookOffset.set(0,-2.4,4.0);
      host.dataset.cameraTarget=position.toArray().map(v=>v.toFixed(2)).join(',');
      baseFov=62;frame();
    },
    view: resetShot,
    journey,
    setOpeningActive,
    resumeTour:()=>{previousJourney=-1;mapCamera=false;},
    highlight,
    seat: (id:string)=>{mapCamera=false;lookOffset.set(0,0,0);const p=seats.find(s=>s.id===id);if(!p)return;previousJourney=-1;yaw=0;pitch=0;position.set(p.eye[0],p.eye[1],p.eye[2]);host.dataset.cameraTarget=position.toArray().map(x=>x.toFixed(2)).join(',');baseFov=58;frame();},
    projectorView: ()=>{
      mapCamera=false;previousJourney=-1;yaw=0;pitch=0;
      position.set(2.15,6.6,4.2);
      lookOffset.set(-.67-center.x,7.72-center.y,8.51-center.z);
      host.dataset.cameraTarget=position.toArray().map(x=>x.toFixed(2)).join(',');
      baseFov=42;frame();
    },
    seatMapView: ()=>{mapCamera=true;lookOffset.set(0,0,0);previousJourney=-1;yaw=.12;pitch=0;position.set(-4.8,7.6,13.4);baseFov=55;frame();},
    replay: playFromStart,
    mute: (muted:boolean)=>{video.muted=muted;if(!muted&&video.paused&&filmRequested&&posterDone)video.play().catch(()=>events.status('paused'));frame();},
    toggle: ()=>{if(!posterDone)return;if(video.ended)playFromStart();else if(video.paused){video.play().catch(()=>events.status('paused'));frame();}else video.pause();},
    dispose: ()=>{
      disposed=true;cancelAnimationFrame(anim);video.pause();video.removeAttribute('src');video.load();
      size.disconnect();visibility.disconnect();document.removeEventListener('visibilitychange',onVisibility);
      mixer?.stopAllAction();
      for(const group of [model,palaceLayer])group?.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}});
      beamGeometry.dispose();ringGeometry.dispose();poolGeometry.dispose();ringMaterial.dispose();beamMaterial.dispose();poolMaterial.dispose();audience.dispose();matte.dispose();movie.dispose();titlePlate.dispose();posterPlate.dispose();markerGeo.dispose();markerMat.dispose();
      canvas.removeEventListener('pointerdown',pointerStart);canvas.removeEventListener('pointermove',pointerMove);
      canvas.removeEventListener('pointerup',pointerStop);canvas.removeEventListener('pointercancel',pointerStop);
      canvas.removeEventListener('webglcontextlost',events.error);
      if(fiber)glScene.clear();
      else{renderer.dispose();canvas.remove();}
    },
  };
}
