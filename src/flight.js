import * as T from 'three';
import { horizon } from './horizon.js';

const saturate=x=>Math.max(0,Math.min(1,x));
const lerp=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,p){
 const k=saturate((p-a)/(b-a));
 return k*k*(3-2*k);
}

// Draw the actual unrolled keyboard and lid geometry. Only two line draws,
// including the per-key outlines, are needed to lay out the blueprint.
function blueprint(book,lid){
 const scan={value:-1},viewport={value:new T.Vector2(1,1)};
 const outlines=new T.ShaderMaterial({
  uniforms:{scan,viewport},transparent:true,depthWrite:false,depthTest:false,
  vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
    uniform vec2 viewport;
    uniform float scan;
    void main(){
     vec2 st=gl_FragCoord.xy/viewport;
     float f=st.x+.17*st.y-scan;
     vec3 ink=mix(vec3(1.,.35,.055),vec3(.69,.88,1.),smoothstep(.0,.13,f));
     gl_FragColor=vec4(ink,.72*smoothstep(-.02,.01,f));
    }`
 });
 const sheets=[];
 const ink=new Set();
 const tmp=new T.Matrix4(),point=new T.Vector3(),cache=new Map();
 book.updateMatrixWorld(true);
 for(const origin of [book.children[0],lid]){
  const coords=[],toLocal=origin.matrixWorld.clone().invert();
  for(const part of [...origin.children]){
   if(!part.isMesh)continue;
   ink.add(part.material);
   if(part.geometry.type==='CylinderGeometry' || part.material.transparent)continue;
   const matrix=toLocal.clone().multiply(part.matrixWorld);
   // Rounded extrusions carry many bevels. A planar perimeter reads better in X-ray.
   if(!cache.has(part.geometry)){
    const geo=part.geometry,bounds=new T.Box3().setFromBufferAttribute(geo.attributes.position);
    const {min,max}=bounds;
    const points=[];
    if(geo.type==='ShapeGeometry'||geo.type==='ExtrudeGeometry'){
     const shape=geo.parameters.shapes;
     const path=shape.getPoints(8);
     const area=new T.Box2().setFromPoints(path);
     const shift=area.getCenter(new T.Vector2());
     for(let i=0;i<path.length;i++){
      const a=path[i],b=path[(i+1)%path.length];
      points.push(a.x-shift.x,a.y-shift.y,max.z,b.x-shift.x,b.y-shift.y,max.z)
     }
    }else{
     const z=part.isInstancedMesh?max.y:max.z;
     const x1=min.x,x2=max.x,y1=part.isInstancedMesh?min.z:min.y,y2=part.isInstancedMesh?max.z:max.y;
     const path=[[x1,y1],[x1,y2],[x2,y2],[x2,y1],[x1,y1]];
     for(let j=0;j<4;j++)for(const [x,y] of [path[j],path[j+1]])
      points.push(x,part.isInstancedMesh?z:y,part.isInstancedMesh?y:z);
    }
    cache.set(geo,points);
   }
   const positions=cache.get(part.geometry);
   for(let j=0;j<(part.isInstancedMesh?part.count:1);j++){
    if(part.isInstancedMesh){part.getMatrixAt(j,tmp);tmp.premultiply(matrix)}else tmp.copy(matrix);
    for(let i=0;i<positions.length;i+=3){
     point.fromArray(positions,i).applyMatrix4(tmp);
     coords.push(point.x,point.y,point.z);
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const outline=new T.LineSegments(geo,outlines);origin.add(outline);outline.renderOrder=6;outline.visible=false;
  sheets.push(outline);
 }
 // The same scan line controls both the x-ray drawing and the physical finishes.
 for(const mat of ink){
  mat.onBeforeCompile=shader=>{
   shader.uniforms.nsScan=scan;
   shader.uniforms.nsViewport=viewport;
   shader.fragmentShader='uniform float nsScan; uniform vec2 nsViewport;\n'+shader.fragmentShader.replace(
    '#include <dithering_fragment>',
    `#include <dithering_fragment>
     if (nsScan<1.3) {
      vec2 nsUV=gl_FragCoord.xy/nsViewport;
      float nsGap=nsUV.x+.17*nsUV.y-nsScan;
      vec3 nsDrawing=vec3(.023,.055,.092)+vec3(.028,.072,.10)*gl_FragColor.g;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,nsDrawing,smoothstep(-.012,.003,nsGap));
      gl_FragColor.rgb+=vec3(1.,.44,.15)*exp(-abs(nsGap)*200.);
     }`
   )
  }
 }
 return (p,w,h)=>{
  scan.value=lerp(-.18,1.35,smooth(.318,.436,p));
  viewport.value.set(w,h);for(const s of sheets)s.visible=p<.49
 }
}

// Perspective particles expand away from a vanishing point. No particle texture,
// bloom postprocess, or second WebGL context is required.
function streaks(world){
 const geometry=new T.BufferGeometry(),count=610;
 const coords=new Float32Array(count*6),colors=new Float32Array(count*6);
 let seed=139;
 const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<count;i++){
  const radius=.45+random()*11,angle=Math.PI*2*random();
  const x=radius*Math.cos(angle),y=radius*Math.sin(angle),depth=21*random();
  const tone=random()<.3?[1,.22,.038]:[.42,.66,1];
  coords.set([x,y,depth, x,y,depth],i*6);
  colors.set([.01,.018,.024,...tone],i*6)
 }
 geometry.setAttribute('position',new T.BufferAttribute(coords,3));
 geometry.setAttribute('color',new T.BufferAttribute(colors,3));
 const mat=new T.LineBasicMaterial({transparent:true,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false});
 const stream=new T.LineSegments(geometry,mat);
 stream.frustumCulled=false;world.add(stream);
 const rest=coords.slice();
 return (p,t)=>{
  const pulse=Math.sin(Math.PI*smooth(.074,.332,p))+.6*Math.sin(Math.PI*smooth(.545,.83,p));
  stream.visible=pulse>.01;
  if(!stream.visible)return;
  mat.opacity=.76*pulse;
  for(let i=2;i<coords.length;i+=6){
   const z=-5+(rest[i]+t*.35+p*144)%21;
   coords[i]=z-.14-2.95*pulse;coords[i+3]=z
  }
  geometry.attributes.position.needsUpdate=true;
  stream.rotation.z=p*.61;
 }
}

function titlePlane(world,word){
 const panel=document.createElement('canvas');
 panel.width=2048;panel.height=510;
 const ctx=panel.getContext('2d');
 function draw(){
  ctx.clearRect(0,0,panel.width,panel.height);
  ctx.save();ctx.translate(1024,263);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='800 548px Tight, Arial, sans-serif';
  ctx.scale(2010/ctx.measureText(word).width,1.04);
  ctx.fillStyle='rgba(246,242,234,0.12)';ctx.lineWidth=1.5;
  ctx.strokeStyle='rgba(255,243,216,.46)';ctx.fillText(word,0,0);ctx.strokeText(word,0,0);
  ctx.restore()
 }
 draw();
 const map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace;
 document.fonts?.ready.then(()=>{draw();map.needsUpdate=true});
 const m=new T.Mesh(new T.PlaneGeometry(1,.249),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 m.position.z=-8;m.renderOrder=-22;world.add(m);return m
}

// Actual desktop and mobile captures follow two staggered paths past the camera.
function filmstrip(world,read,capture){
 const slides=[];
 const frame={value:new T.Vector2(1,1)};
 let started=false;
 function setup(){
  started=true;
  for(let i=0;i<10;i++){
   const phone=i%2===1;
   const group=new T.Group();
   const finish=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
   finish.onBeforeCompile=shader=>{
    shader.uniforms.nsFrame=frame;
    shader.fragmentShader='uniform vec2 nsFrame;\n'+shader.fragmentShader.replace(
     '#include <dithering_fragment>',
     `#include <dithering_fragment>
      vec2 nsPosition=gl_FragCoord.xy/nsFrame;
      gl_FragColor.a*=smoothstep(.235,.396,nsPosition.y)*(1.-smoothstep(.73,.904,nsPosition.y));
      gl_FragColor.a*=smoothstep(.0,.13,min(nsPosition.x,1.-nsPosition.x))*.67+.33;
     `
    )
   };
   const card=new T.Mesh(new T.PlaneGeometry(phone?1.84:4.96,phone?3.72:3.1),finish);
   group.add(card);group.visible=false;world.add(group);slides.push(group);
   read(capture((i*3+1)%5,phone)).then(img=>{
    const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;
    finish.map=tex;finish.needsUpdate=true;
   }).catch(()=>{group.userData.unavailable=true})
  }
 }
 return (p,ratio,w=1,h=1)=>{
  frame.value.set(w,h);
  if(p>.21&&p<.94&&!started)setup();
  for(let i=0;i<slides.length;i++){
   const strip=slides[i],mat=strip.children[0].material;
   const k=(p-.55-(i%5)*.038-(i>=5?.015:0))/.166;
   strip.visible=k>0&&k<1&&!!mat.map;
   if(!strip.visible)continue;
   const side=i<5?-1:1;
   const angle=i*2.7+.58*k;
   const lane=Math.min(1,ratio*.675);
   const z=-12+k*22;
   strip.position.set(side*(8.1-1.6*k)*lane,1+Math.sin(angle)*3.25*lane,z);
   strip.scale.setScalar(lane);
   strip.rotation.set(-.19*Math.sin(angle),-side*(.66-.4*k),side*(.2+.22*Math.sin(angle)));
   mat.opacity=smooth(0,.29,k)*(1-smooth(.66,.97,k))*.8
  }
 }
}

// In the full-screen scene the camera stays at z=16 with a 32° field of view.
// The dial moves the world relative to it, so playing backwards is frame-accurate.
export function makeFlight(world,book,phone,lid,read,capture){
 const sky=horizon(world,document.querySelector('.hero-art img'));
 const scan=blueprint(book,lid),dust=streaks(world),gallery=filmstrip(world,read,capture);
 const titles=['NORTH','STONE'].map(s=>titlePlane(world,s));
 let mouseX=0,mouseY=0,sx=0,sy=0;
 const remote=document.querySelector('.flight-window');
 remote.addEventListener('pointermove',ev=>{
  if(ev.pointerType!=='mouse')return;
  mouseX=(ev.clientX/innerWidth-.5)*2;
  mouseY=(ev.clientY/innerHeight-.5)*2;
 });
 remote.addEventListener('pointerleave',()=>{mouseX=mouseY=0});
 function off(){
  sky.plane.visible=false;titles.forEach(m=>m.visible=false);
  dust(0,0);gallery(0,1);scan(1,1,1)
 }
 let solo=0,focusPhone=0;
 function draw(p,t,dt,w,h,cell,manual,model,fade){
  const ratio=w/h,stack=ratio<1.01,short=h<540&&ratio>1.45;
  sx=lerp(sx,mouseX,1-Math.exp(-4.6*dt));sy=lerp(sy,mouseY,1-Math.exp(-4.6*dt));
  sky.plane.visible=true;sky.draw(p,t,w,h,sx,sy);
  scan(p,w,h);dust(p,t);gallery(p,ratio,w,h);
  const a=smooth(.188,.312,p),lift=smooth(.338,.507,p);
  const drop=smooth(.555,.692,p),rise=smooth(.806,.958,p);
  const forward=smooth(.563,.727,p);
  const active=p>.45;
  if(!active)solo=0;
  if(!solo)focusPhone=model==='phone'?1:0;
  const follow=1-Math.exp(-11*dt);
  solo=lerp(solo,manual&&active?1:0,follow);
  focusPhone=lerp(focusPhone,model==='phone'?1:0,follow);
  const pair=manual==='both';
  const macFocus=manual&&!pair?1-focusPhone:1;
  const phoneFocus=manual&&!pair?focusPhone:1;
  const center=stack?.90:short?.79:.616;
  const laptopSize=Math.min(ratio*1.115,short?.77:stack?.825:.975);
  const phoneSize=Math.min(ratio*2.35,short?.97:stack?1.02:1.19);
  const cardFit=Math.min(ratio*1.03,1);
  const gap=stack?2.26:3.03;
  const shrink=stack?.535:.68;
  const facing=1-Math.cos(cell.x);
  const macManual=1/(1+.065*facing+.26*Math.abs(cell.y)+.08*Math.abs(Math.sin(cell.x)));
  const mobileManual=1/(1+.058*Math.abs(cell.y));
  const sway=Math.sin(t*.74);
  const pitch=sx*.075;
  // A rear view of the studio emblem opens into the working laptop.
  let macX=-ratio*7.9*drop*(1-rise)-.81*cardFit*rise;
  const swing=Math.sin(Math.PI*lift);
  let macY=center+.20+.074*sway-.31*swing-.19*drop*(1-rise);
  let macZ=-10*(1-a)+1.81*swing-4*drop*(1-rise);
  let macS=laptopSize*(.33+.67*a)*(1-.18*rise)*(1-.18*swing);
  let rx=.66-.423*lift+.23*drop*(1-rise),ry=-4.85+1.54*a+3.01*lift-1.42*drop*(1-rise),rz=-.56+.31*a+.20*lift-.32*drop*(1-rise);
  let phoneX=ratio*6.3*(1-forward)+gap*rise*cardFit;
  let phoneY=center+.038*sway-.32*rise;
  let phoneZ=-2.8+2.8*forward+2.73*Math.sin(Math.PI*forward)+1.32*rise;
  let phoneS=phoneSize*(.84+.16*forward)*lerp(1,shrink,rise);
  let px=.215*(1-forward),py=4.94-5.15*forward+.37*rise,pz=-.36*(1-forward)-.085+.15*rise;
  const both=lerp(rise,pair?1:0,solo);
  if(solo>.0001){
   macX=lerp(macX,pair?-.81*cardFit:-ratio*6.7*(1-macFocus),solo);
   macY=lerp(macY,center+.22+.06*sway,solo);
   macZ=lerp(macZ,0,solo);macS=lerp(macS,laptopSize*(pair?.82:macFocus),solo);
   rx=lerp(rx,.238,solo);ry=lerp(ry,-.27,solo);rz=lerp(rz,-.055,solo);
   phoneX=lerp(phoneX,pair?gap*cardFit:ratio*6.7*(1-phoneFocus),solo);
   phoneY=lerp(phoneY,center+.038*sway-(pair?.32:0),solo);
   phoneZ=lerp(phoneZ,pair?1.32:0,solo);
   phoneS=lerp(phoneS,phoneSize*(pair?shrink:phoneFocus),solo);
   px=lerp(px,0,solo);py=lerp(py,pair?.16:-.21,solo);pz=lerp(pz,pair?.065:-.085,solo);
  }
  const orientation=smooth(.41,.5,p);
  const macSpin=model==='laptop'?orientation:0,phoneSpin=model==='phone'?orientation:0;
  book.visible=p>.183&&macS>.012&&((drop<.999||rise>.001)||solo>.001);
  phone.visible=(p>.551||solo>.001)&&phoneS>.012;
  lid.rotation.x=.58*(1-lift)-.19+.44*drop*(1-rise)*(1-solo);
  book.position.set(macX,macY,macZ);
  book.rotation.set(rx+cell.y*macSpin+.02*sy,ry+(pitch+sway*.054)+cell.x*macSpin+.28*fade,rz+sway*.014,'XYZ');
  book.scale.setScalar(macS*lerp(1,macManual,macSpin)*(1-.075*fade));
  phone.position.set(phoneX,phoneY,phoneZ);
  phone.rotation.set(px+cell.y*phoneSpin+.045*sy,py+pitch+cell.x*phoneSpin+sway*.054+.29*fade,pz-.021*sway,'XYZ');
  phone.scale.setScalar(phoneS*lerp(1,mobileManual,phoneSpin)*(1-.08*fade));
  // Letterforms sit behind the devices, in front of the orbital plotting lines.
  for(let i=0;i<titles.length;i++){
   const label=titles[i];
   const alpha=(i?smooth(.61,.736,p):smooth(.311,.487,p)*(1-smooth(.552,.661,p)));
   label.visible=alpha>.01;
   if(label.visible){
    const size=Math.min(13.45*ratio,29);
    label.scale.setScalar(size);
    label.material.opacity=alpha*(1-.23*both);
    label.position.x=(1-alpha)*ratio*5*(i?1:-1)+sx*.15;
    label.position.y=stack?3.96:1.41+.34*(1-alpha);
    label.rotation.z=(1-alpha)*.42*(i?1:-1)
   }
  }
 }
 return {off,draw}
}

// A single scroll position drives input, autoplay and deep links. No wheel,
// touch or keyboard events are cancelled. Pausing leaves the user in place.
export function flightControls({root,reduced,ru,reset,setDevice,refresh}){
 const find=q=>root.querySelector(q);
 const stage=find('.flight-window'),intro=find('.hero-wrap'),bar=find('.transport');
 const rack=find('.hero-tools'),manip=find('.manip'),flip=find('.flip'),canvas=find('.model');
 const note=find('.blueprint-note'),launch=find('.launch'),player=find('.reel'),timer=find('.clock');
 const cues=[...root.querySelectorAll('[data-cue]')],next=find('[data-next]');
 const lang=(a,b)=>ru?a:b;
 const track=find('.time-track');
 const normalLabel=next.querySelector('span').textContent;
 const html=document.documentElement;
 const state={progress:0,manual:null,playing:false,enabled:false};
 let raf=0,began=0,stamp=-1,previous=null,mode,limit=0,top=0,unavailable=false;
 function label(){
  player.classList.toggle('playing',state.playing);
  player.setAttribute('aria-label',state.playing?lang('Приостановить полёт','Pause flight'):
    state.progress>=.998?lang('Повторить полёт','Replay flight'):lang('Воспроизвести полёт','Play flight'));
  player.title=player.getAttribute('aria-label');
 }
 function pause(){
  cancelAnimationFrame(raf);raf=0;
  if(state.playing){state.playing=false;label()}
 }
 function move(time){
  if(!state.playing)return;
  const fraction=saturate((time-began)/12000);
  window.scrollTo({top:top+fraction*limit,behavior:'instant'});
  if(fraction<1)raf=requestAnimationFrame(move);else pause()
 }
 function play(){
  if(!state.enabled)return;
  if(state.playing){pause();return}
  cancelManual();reset();
  state.playing=true;label();
  began=performance.now()-(state.progress>=.998?0:state.progress*12000);
  raf=requestAnimationFrame(move)
 }
 function cancelManual(){
  if(!state.manual)return;
  state.manual=null;mode=undefined;reset();
 }
 function seek(point){
  pause();cancelManual();
  window.scrollTo({top:top+point*limit,behavior:'smooth'})
 }
 function show(el,a){
  el.style.opacity=String(a);
  const inactive=a<.58;
  if(el.inert!==inactive)el.inert=inactive;
  el.style.visibility=a<=0?'hidden':'visible'
 }
 function sync(p){
  if(!state.enabled)return;
  const current=p>.849?'both':p>.64?'phone':'laptop';
  if(mode!==current&&!state.manual){
   mode=current;
   setDevice(mode)
  }
  const fadeIn=smooth(.437,.491,p),fadeOut=1-smooth(.006,.137,p);
  show(intro,fadeOut);
  const unlocked=fadeIn>=.58;
  stage.classList.toggle('unlocked',unlocked);
  canvas.tabIndex=unlocked?0:-1;
  canvas.setAttribute('aria-hidden',String(!unlocked));
  const inner=intro.firstElementChild;
  inner.style.transform='translate3d('+(-28*(1-fadeOut))+'%,0,0) scale('+(1+.12*(1-fadeOut))+')';
  show(rack,fadeIn);show(flip,fadeIn);show(manip,fadeIn);
  rack.style.transform='translateY('+((1-fadeIn)*36)+'px)';
  note.style.opacity=smooth(.22,.295,p)*(1-smooth(.365,.455,p));
  const atEnd=p>.975;
  const labelText=atEnd?lang('К проектам','View projects'):normalLabel;
  if(next.querySelector('span').textContent!==labelText)next.querySelector('span').textContent=labelText;
  const seconds=Math.min(12,Math.floor(p*12+.015));
  if(seconds!==stamp){timer.textContent='00:'+String(seconds).padStart(2,'0');stamp=seconds;label()}
  bar.style.setProperty('--progress',p*100+'%');
  const currentCue=cues.reduce((a,b)=>Math.abs(+a.dataset.cue-p)<Math.abs(+b.dataset.cue-p)?a:b);
  if(currentCue!==previous){
   previous?.removeAttribute('aria-current');currentCue.setAttribute('aria-current','true');previous=currentCue
  }
 }
 function scroll(){
  if(!state.enabled)return;
  const p=saturate((window.scrollY-top)/Math.max(1,limit));
  if(Math.abs(p-state.progress)<.00001)return;
  if(state.manual&&Math.abs(p-state.hold)>.035)cancelManual();
  state.progress=p;sync(p);refresh()
 }
 function configure(){
  state.enabled=!reduced.matches&&!unavailable&&CSS.supports('height: 100svh')&&innerHeight>=315;
  html.classList.toggle('cinema',state.enabled);
  pause();
  top=root.getBoundingClientRect().top+scrollY;
  limit=Math.max(1,root.offsetHeight-stage.offsetHeight);
  if(!state.enabled){
   state.progress=0;state.manual=null;mode=undefined;
   for(const e of [intro,rack,flip,manip]){e.inert=false;e.style.cssText=''}
   intro.firstElementChild.style.transform='';canvas.tabIndex=0;canvas.removeAttribute('aria-hidden');
   stage.classList.remove('unlocked');setDevice('laptop')
  }else{
   state.progress=saturate((scrollY-top)/limit);sync(state.progress)
  }
  refresh()
 }
 state.choose=choice=>{
  pause();
  if(state.enabled){state.manual=choice;state.hold=state.progress}
  setDevice(choice)
 };
 state.disable=()=>{unavailable=true;configure()};
 state.scroll=scroll;state.pause=pause;state.resize=configure;
 for(const cue of cues){
  cue.style.left=Number(cue.dataset.cue)*100+'%';
  cue.onclick=()=>seek(+cue.dataset.cue);
 }
 next.onclick=()=>{
  const cue=cues.find(btn=>+btn.dataset.cue>state.progress+.025);
  if(cue)seek(+cue.dataset.cue);else{pause();document.getElementById('works').scrollIntoView()}
 };
 track.addEventListener('click',e=>{
  if(e.target.closest('button'))return;
  const rect=track.getBoundingClientRect();seek(saturate((e.clientX-rect.left)/rect.width))
 });
 launch.onclick=()=>{player.focus({preventScroll:true});play()};
 player.onclick=play;
 window.addEventListener('wheel',pause,{passive:true});
 window.addEventListener('touchstart',ev=>{if(!ev.target.closest('.reel,.launch'))pause()},{passive:true});
 window.addEventListener('pointerdown',ev=>{if(!ev.target.closest('.reel,.launch'))pause()},{passive:true});
 window.addEventListener('keydown',e=>{if(!player.contains(e.target)||!['Enter',' '].includes(e.key))pause()});
 window.addEventListener('hashchange',()=>{pause();cancelManual();scroll()});
 root.querySelectorAll('a,.menuBtn').forEach(node=>node.addEventListener('click',pause));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 configure();
 return state;
}
