import { makeFlight, flightControls } from './flight.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
const ru=document.documentElement.lang==='ru',L=(r,e)=>ru?r:e, low=matchMedia('(prefers-reduced-motion: reduce)');
const sources=all('#works .cover'), names=all('#works h3').map(el=>el.textContent);
const modal=$('.viewer'), menu=$('.menuBtn'), feature=$('.feature'), hero=$('.hero'),shirtStage=$('.lookbook');
const cells=all('canvas.model').map(c=>({el:c,ctx:c.getContext('2d',{alpha:true}),id:c.dataset.scene,show:false,dirty:true,drag:null,x:0,y:0,dx:0,dy:0}));
const [front,cloth,focus]=cells;
const update=()=>{cells.forEach(a=>a.dirty=true);run()};
let selected=0,device='laptop',design=3,reverse=true,fade=0,start=0,controls,flight,liveMode='laptop';
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(v,h)), mix=(a,b,t)=>a+(b-a)*t;
const asset=name=>window.nsAsset?window.nsAsset(name):new URL((ru?'':'../')+'assets/'+name,document.baseURI).href;
function fold(){menu.setAttribute('aria-expanded','false')}
menu.onclick=()=>menu.getAttribute('aria-expanded')==='true'?fold():menu.setAttribute('aria-expanded','true');
document.addEventListener('keydown',e=>{if(e.key==='Escape')fold()});
document.addEventListener('click',e=>{if(!e.target.closest('.menuBtn'))fold()});
const screenshot=(i,phone=false)=>(!ru && i<4?'en-':'')+(phone?'m':'d')+i+'.jpg';
let renderer,world,camera,notebook,mobile,shirt,hinge,screen,mobileFace,shirtReady=false,failed=false,ready=false;
const cache=new Map();
function read(name){
 if(cache.has(name))return cache.get(name);
 let img=new Image();img.src=asset(name);const promise=img.decode().then(()=>img);cache.set(name,promise);return promise;
}
function ctx2(w,h){
 let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
function texture(c){
 const tex=new T.CanvasTexture(c.canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex
}
function group(g){const z=new T.Group();g.add(z);return z}
function mesh(g,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);g.add(m);m.position.set(x,y,z);return m}
const metal=(color,rough=.3,met=.6)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:met});
const flat=color=>new T.MeshBasicMaterial({color});
function box(p,w,h,d,r,m,x,y,z){
 return mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)
}
function rect(w,h,r){
 const s=new T.Shape(),x=-w/2,y=-h/2;
 s.moveTo(x+r,y);s.lineTo(-x-r,y);s.quadraticCurveTo(-x,y,-x,y+r);s.lineTo(-x,-y-r);s.quadraticCurveTo(-x,-y,-x-r,-y);s.lineTo(x+r,-y);s.quadraticCurveTo(x,-y,x,-y-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s
}
function slab(p,w,h,d,r,b,m,x,y,z){
 const geo=new T.ExtrudeGeometry(rect(w-2*b,h-2*b,r-b),{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:9});
 geo.center();return mesh(p,geo,m,x,y,z)
}
function face(p,w,h,r,m,x,y,z){
 const geo=new T.ShapeGeometry(rect(w,h,r));const pos=geo.attributes.position,uv=geo.attributes.uv;
 for(let j=0;j<pos.count;j++)uv.setXY(j,pos.getX(j)/w+.5,pos.getY(j)/h+.5);
 return mesh(p,geo,m,x,y,z)
}
// The studio owns the ten screenshots. Never open third-party pages inside the scene.
function panelTexture(i,img,ph){
 const c=ctx2(ph?804:2160,ph?1748:1396),W=c.canvas.width,H=c.canvas.height;
 c.scale(ph?2:1.5,ph?2:1.5);
 const bg=['#eaeae3','#eee4fa','#f6f1e9','#efeee9','#374353'][i];
 if(ph){
  c.fillStyle=bg;c.fillRect(0,0,402,874);
  c.drawImage(img,0,51,402,812);
  c.drawImage(img,0,811,402,1,0,863,402,11);
  const a=i===4?'white':'#181819';c.fillStyle=c.strokeStyle=a;c.lineCap='round';
  c.font='bold 16px -apple-system,Arial';c.fillText('9:41',53,34);
  for(let j=0;j<4;j++){c.beginPath();c.roundRect(290+j*4,32-(j+1)*2.5,3,(j+1)*2.5,1.3);c.fill()}
  c.lineWidth=2;for(let j of [2,5,8]){c.beginPath();c.arc(317,33,j,-2.36,-.78);c.stroke()}
  c.lineWidth=1;c.beginPath();c.roundRect(331,22,22,11,3);c.stroke();c.beginPath();c.roundRect(333,24,17,7,1.6);c.fill();c.fillRect(355,25,1.5,5);
  c.fillStyle=i===4?'#fff':'#111';c.beginPath();c.roundRect(138,862,126,5,3);c.fill()
 }else{
  c.fillStyle='#24282b';c.fillRect(0,0,1440,32);
  c.drawImage(img,0,31,1440,900);
  c.fillStyle='#fff';c.font='600 14px -apple-system,Arial';
  c.fillText('Safari',48,21);c.font='14px -apple-system,Arial';
  c.fillText(L('Файл      Правка      Вид      История      Закладки      Окно      Справка','File      Edit      View      History      Bookmarks      Window      Help'),110,21);
  c.save();c.translate(16,8);c.scale(.28,.28);c.fill(new Path2D('M0 50L28 31 38 33 46 26 53 27 64 0 71 14 77 32 83 28 100 50 83 36 77 40 68 21 64 8 57 32 52 36 46 32 38 39 28 36Z'));c.restore();
  c.fillText('100%',1243,21);c.strokeStyle='white';c.lineWidth=1.5;c.beginPath();c.roundRect(1286,10,22,11,2);c.stroke();c.fillRect(1288,12,17,7);c.fillRect(1310,13,2,5);
  for(let j of [2,5,8]){c.beginPath();c.arc(1331,21,j,-2.36,-.78);c.stroke()}
  c.beginPath();c.arc(1361,14,5,0,Math.PI*2);c.moveTo(1365,18);c.lineTo(1370,23);c.stroke();c.fillText('9:41',1390,21)
 }
 let glint=c.createLinearGradient(0,0,W*.41,H*.48);glint.addColorStop(0,'#ffffff25');glint.addColorStop(.55,'#ffffff02');glint.addColorStop(1,'#ffffff09');c.fillStyle=glint;c.fillRect(0,0,W,H);
 return texture(c)
}

const spin=Math.PI/2;
function puck(p,x,y,z,r,h,m,axis='z'){
 const u=mesh(p,new T.CylinderGeometry(r,r,h,40),m,x,y,z);
 if(axis==='z')u.rotation.x=spin;
 if(axis==='x')u.rotation.z=spin;
 return u
}
function stampNorth(p,w,x,y,z,mat){
 // Exact outline of the North Stone wordmark's summit.
 const s=new T.Shape();
 [[0,100],[28,62],[38,66],[46,52],[53,54],[64,0],[71,28],[77,65],[83,56],[100,100],[83,72],[77,81],[68,43],[64,16],[57,65],[52,72],[46,65],[38,78],[28,72]].forEach(([a,b],i)=>s[i?'lineTo':'moveTo']((50-a)*w/100,(50-b)*w/200));s.closePath();
 const logo=mesh(p,new T.ExtrudeGeometry(s,{depth:.0025,bevelThickness:.001,bevelSize:.0015,bevelSegments:2}),mat,x,y,z);
 return logo
}
function desk(){
 const alloy=metal(0xe4e5e6,.32,.78),lid=metal(0xd5d6d7,.26,.81),cut=metal(0xfafafa,.14,.95),track=metal(0xd9dadd,.35,.74),shadow=metal(0x515458,.44,.55),black=metal(0x191a1c,.29,.46),rubber=metal(0x101113,.72,.07),glass=flat(0x07080a);
 notebook=group(world);
 const body=group(notebook);body.position.set(0,-1.69,.035);
 hinge=group(body);hinge.position.set(0,.082,-1.985);
 slab(hinge,5.86,4.022,.059,.207,.016,lid,0,2.011,0);
 slab(hinge,5.834,3.988,.016,.195,.006,cut,0,2.016,.031);
 slab(hinge,5.811,3.976,.021,.19,.007,black,0,2.016,.038);
 face(hinge,5.79,3.95,.181,glass,0,2.021,.050);
 screen=face(hinge,5.647,3.65,.115,flat(0xffffff),0,2.092,.052);
 // Lower display chin and webcam notch.
 face(hinge,5.743,.18,.04,metal(0x0f1012,.32,.13),0,.158,.0525);
 face(hinge,.544,.157,.045,glass,0,3.887,.056);
 puck(hinge,0,3.858,.058,.031,.005,metal(0x181a1b,.28,.4));
 puck(hinge,0,3.858,.061,.018,.004,metal(0x101832,.16,.68));
 puck(hinge,-.005,3.865,.065,.005,.002,flat(0x6d808d));
 stampNorth(hinge,1.02,0,2.004,-.034,metal(0x282b30,.115,.83));
 function deck(w,h,d,y,z,r,b,m,x=0){const u=slab(body,w,h,d,r,b,m,x,y,z);u.rotation.x=-spin;return u}
 deck(5.85,4.082,.124,-.012,0,.222,.048,alloy);
 deck(5.86,4.093,.071,.023,0,.218,.019,alloy);
 deck(5.78,4.008,.009,-.071,0,.2,.003,lid);
 // The top case is one uninterrupted piece of metal with inset keyboard.
 deck(4.79,2.044,.007,.06,-.655,.085,.002,shadow);
 deck(4.779,2.032,.008,.062,-.655,.079,.002,metal(0xb1b5b9,.59,.56));
 deck(2.435,1.48,.01,.06,1.211,.091,.002,shadow);
 deck(2.422,1.464,.01,.062,1.211,.085,.002,cut);
 deck(2.412,1.454,.011,.064,1.211,.081,.002,track);
 deck(1.09,.081,.012,.055,2.002,.04,.003,metal(0xb6b8ba,.4,.7));
 box(body,1.09,.044,.019,.008,shadow,0,.038,2.043);
 box(body,1.055,.019,.012,.004,lid,0,.023,2.054);
 box(body,5.04,.111,.149,.046,rubber,0,.078,-1.94);
 for(let dx of [-1,1]){
  for(let z of [1.73,-1.73]){
   puck(body,dx*2.59,-.085,z,.119,.021,shadow,'y');
   puck(body,dx*2.59,-.105,z,.106,.022,rubber,'y');
   puck(body,dx*2.72,-.077,z*.75,.018,.006,black,'y')
  }
 }
 for(const [z,len] of [[-1.6,.24],[-1.255,.148],[-1.015,.148]]){
  box(body,.014,.063,len+.016,.007,cut,-2.927,.001,z);
  box(body,.016,.054,len,.007,rubber,-2.93,0,z);
  box(body,.018,.012,len*.72,.004,shadow,-2.933,0,z)
 }
 puck(body,2.927,0,-1.53,.042,.012,cut,'x');puck(body,2.935,0,-1.53,.034,.014,rubber,'x');
 keyboard(body)
}
function keyboard(body){
 const print=ctx2(2256,960);print.textBaseline='middle';
 const keycap=metal(0x101012,.64,.27);keycap.envMapIntensity=.27;
 const inst=new T.InstancedMesh(new RoundedBoxGeometry(1,1,1,2,.119),keycap,85);
 const tmp=new T.Object3D();let n=0;const w=4.7,h=1.973,depth=-.655;
 const rows=[
 ['esc','☀','☼','▦','⌕','♩','☾','◀◀','▷Ⅱ','▶▶','◁','◀','◀))','◉'],
 ['`','1','2','3','4','5','6','7','8','9','0','-','=','delete'],
 ['tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
 ['caps lock','A','S','D','F','G','H','J','K','L',';',"'","return"],
 ['shift','Z','X','C','V','B','N','M',',','.','/','shift'],
 ['fn','control','option','command','','command','option','◀','▲','▶']];

 rows.forEach((letters,j)=>{
 const weight=[ [1.5,...Array(12).fill(1),1.5],[1,...Array(12).fill(1),2],[1.5,...Array(12).fill(1),1.5],[1.8,...Array(11).fill(1),2.2],[2.25,...Array(10).fill(1),2.75],[1,1,1,1.28,5.44,1.28,1,1,1,1] ][j];
 let at=0;const total=weight.reduce((a,b)=>a+b,0);
 letters.forEach((letter,i)=>{
  const dw=weight[i]/total,x=at+dw/2;at+=dw;
  const half=j===5&&i>=7;
  function cap(q,height,label){
   const y=(j+q)/6;
   tmp.position.set(w*(x-.5),.084,depth+h*(y-.5));tmp.scale.set(dw*w-.027,.039,height*h/6-.026);tmp.updateMatrix();inst.setMatrixAt(n++,tmp.matrix);
   const cx=x*2256,cy=y*960;
   print.textAlign='center';print.fillStyle='#f8f6f0';print.font='500 '+(label.length>2?21:half?18:34)+'px Arial';
   if(j===0&&i===13){
    print.fillStyle='#0c0d0e';print.beginPath();print.arc(cx,cy,46,0,Math.PI*2);print.fill();print.strokeStyle='#4b4d51';print.lineWidth=4;print.stroke();return
   }
   print.fillText(label,cx,cy+(label.length>2?33:0));
   if(j===5&&i<7&&i!==4){print.font='34px Arial';print.fillText(['◎','⌃','⌥','⌘','','⌘','⌥'][i],cx+18,cy-26)}
   if(j===0&&i>0&&i<13){print.font='17px Arial';print.fillText('F'+i,cx,cy+45)}
  }
  if(half&&i===8)cap(.25,.5,'▲');
  cap(half?.75:.5,half?.5:1,half&&i===8?'▼':letter)
 })
 });
 inst.count=n;body.add(inst);
 const keys=mesh(body,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(print),transparent:true,depthWrite:false}),0,.105,depth);
 keys.rotation.x=-spin
}

function phone(){
 mobile=group(world);
 const band=metal(0xbdccdf,.236,.85),edge=metal(0xe2edfe,.146,.91),black=metal(0x0d0f12,.27,.54),ink=flat(0x050506),ceramic=metal(0xd0ddef,.335,.32),lens=metal(0x192139,.105,.73);
 // 71.5 × 149.6 × 7.95 mm, with a 402 × 874 pt active area.
 slab(mobile,2.1,4.394,.226,.438,.046,band,0,0,0);
 slab(mobile,2.063,4.354,.044,.426,.018,edge,0,0,.088);
 slab(mobile,2.045,4.338,.042,.409,.017,black,0,0,.099);
 face(mobile,2.025,4.321,.402,ink,0,0,.122);
 mobileFace=face(mobile,1.951,4.242,.367,flat(0xffffff),0,0,.125);
 face(mobile,.602,.175,.087,ink,0,1.994,.131);
 puck(mobile,.203,1.994,.134,.052,.005,black);puck(mobile,.203,1.994,.138,.036,.006,lens);puck(mobile,.193,2.009,.143,.009,.005,flat(0x344c6c));
 face(mobile,.488,.014,.006,metal(0x2d3034),0,2.144,.125);
 slab(mobile,2.026,4.315,.04,.402,.018,ceramic,0,0,-.099);
 stampNorth(mobile,.455,0,0,-.124,metal(0x929eac,.19,.72));
 // Rear cameras sit in a curved, colour-matched vertical glass plinth.
 slab(mobile,.685,1.344,.116,.342,.04,metal(0xb6c8df,.255,.45),.544,1.349,-.158);
 slab(mobile,.643,1.283,.035,.32,.014,ceramic,.544,1.349,-.212);
 for(let y of [1.667,1.032]){
  let x=.544;
  for(let [r,d,z,m] of [[.285,.087,-.257,band],[.278,.012,-.303,edge],[.258,.014,-.314,black],[.239,.011,-.324,ink],[.146,.006,-.331,lens],[.127,.004,-.335,ink],[.1,.005,-.338,lens],[.068,.005,-.342,ink]]){
    puck(mobile,x,y,z,r,d,m)
  }
  puck(mobile,x-.025,y+.026,-.347,.029,.006,metal(0x334681,.12,.58));
  puck(mobile,x+.049,y-.04,-.348,.012,.003,flat(0x516697));
  mesh(mobile,new T.TorusGeometry(.24,.004,6,56),metal(0x353942,.18,.9),x,y,-.329)
 }
 puck(mobile,-.036,1.385,-.124,.113,.013,edge);
 puck(mobile,-.036,1.385,-.132,.099,.009,flat(0xfaf1d8));
 puck(mobile,-.036,1.18,-.126,.023,.011,black);
 for(let [x,y,h] of [[-1.052,1.17,.212],[-1.052,.681,.378],[-1.052,.211,.378],[1.052,.44,.595],[1.051,-1.153,.536]]){
  box(mobile,.035,h,.103,.015,band,x,y,0);
  if(y<0)box(mobile,.012,h-.018,.088,.006,shadowPhone(),x+.017,y,0)
 }
 function shadowPhone(){return metal(0x677589,.2,.79)}
 for(let side of [-1,1]){
  for(let y of [-1.646,1.7])box(mobile,.012,.031,.18,.005,ceramic,side*1.046,y,0);
  for(let i=0;i<5;i++)puck(mobile,side*(.307+i*.067),-2.196,0,.018,.012,ink,'y');
  puck(mobile,side*.206,-2.196,0,.017,.01,black,'y')
 }
 box(mobile,.286,.018,.094,.009,ink,0,-2.194,0);
 box(mobile,.213,.019,.016,.005,band,0,-2.199,0)
}

// UV landmarks in each supplied flat lay: neck, shoulder, armpit, cuff, hem.
// Front and back share their shoulder line and have separate collar profiles.
const prints=[
 ['design-dragon-sakura.jpg',510,261,129,382,11,243,76,80,81,120,88,87,117,0x19191b],
 ['design-mile-27-alpine-transit.jpg',510,170,66,189,25,138,33,40,41,60,73,44,86,0x656261],
 ['design-mile-27-alpine-transit.jpg',510,170,321,445,25,138,33,40,41,60,73,44,86,0x656261],
 ['design-dragon-chains.png',510,340,126,377,46,297,75,73,77,122,129,88,164,0x19191b],
 ['design-orbit-ramen.png',510,510,255,255,13,494,161,171,182,246,151,195,231,0x171f35]
];
const fabric=[],trims=[];
const armpit=.375;
const sq=x=>x*x,root=x=>Math.sqrt(Math.max(0,1-sq(x)));
function bodyPt(x,v,s){
 const u=Math.abs(x),area=1-u;
 const neckline=root(x/.368);
 const shoulder=1.69-.345*Math.pow(clamp((u-.35)/.65),1.31)-.035*u;
 let top=shoulder-neckline*(s===1?.295:.132);
 const length=-1.613-.052*Math.cos(x*3.4+.12)+.014*Math.cos(x*11);
 let y=mix(top,length,v);
 const arm=v<armpit?Math.pow(Math.sin(Math.PI*v/armpit),.76):0;
 let width=1.068+.072*Math.pow(v,1.85)-.025*Math.sin(v*Math.PI)+.044*arm;
 const chest=(.452-.132*v+.04*Math.sin(5.1*v))*root(x);
 const start=Math.min(1,Math.sqrt(v*8.6+neckline*neckline));
 let z=s*start*Math.sqrt(sq(chest)+sq(.315*arm*u));
 const drape=.032*Math.sin(x*11-1.6*v)+.023*Math.sin(18*x+v*1.3)+.014*Math.cos(23*x-v*4.5);
 const crease=.075*Math.cos(14*u-10*v+.4)*Math.exp(-sq((u+.58*v-1)/.23));
 const tension=.043*Math.sin(29*(v+.42*u-.72))*Math.exp(-sq((v+u*.44-.85)/.146))*Math.pow(u,1.4);
 z+=.018*Math.cos(x*4.6)+.09*Math.sin(v*3.18)+drape*(.26+v)+s*start*root(x)*(crease+tension);
 const px=x*width+.014*Math.sin(v*6)*u+.01*Math.sin(12*x+3*v)*v*v;
 return [px,y,z]
}
function armPt(a,t,s,dir){
 const start=bodyPt(dir,armpit*t,s);
 const curve=Math.pow(Math.max(0,Math.sin(t*Math.PI)),.78);
 const x=mix(start[0],dir*(1.765-.52*t+.021*Math.sin(t*5.5)),a);
 const y=mix(start[1],.635-.684*t+.023*Math.sin(t*4.9),a)+.066*Math.sin(a*Math.PI)*(1-2*t);
 const z=mix(start[2],.067+curve*.26*s+.023*Math.sin(t*8.8),a)+.019*Math.sin(a*7-t*1.9)*a+.033*Math.sin(a*4.7)*s*curve;
 return [x,y,z]
}
function textile(){
 shirt=group(world);
 function surface(cols,rows,point,side,part,material){
  const pos=[],idx=[],uv=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   let x=i/cols,u=j/rows;pos.push(...point(x,u));uv.push(x,1-u);
   if(j<rows&&i<cols){let a=i+j*(cols+1),b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1)}
  }
  let geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  let mat=material||new T.MeshStandardMaterial({roughness:.89,side:T.DoubleSide});
  const obj=mesh(shirt,geo,mat);if(!material)fabric.push({obj,side,part,uv})
 }
 const rib=new T.MeshStandardMaterial({color:0x19191b,roughness:.94,side:T.DoubleSide});
 const thread=new T.MeshStandardMaterial({color:0x303134,roughness:.95,side:T.DoubleSide});
 trims.push(rib,thread);
 function seam(fn,steps,r,mat,closed=false){
  const path=Array.from({length:steps+(closed?0:1)},(_,i)=>new T.Vector3(...fn(i/steps)));
  mesh(shirt,new T.TubeGeometry(new T.CatmullRomCurve3(path,closed),steps*2,r,5,closed),mat)
 }
 for(let s of [1,-1]){
  surface(100,80,(u,v)=>bodyPt(u*2-1,v,s),s,0);
  for(let dir of [-1,1]){
   surface(32,30,(u,v)=>armPt(u,v,s,dir),s,dir);
   seam(t=>armPt(.942,t,s,dir),36,.0045,thread);
   seam(t=>armPt(.987,t,s,dir),36,.005,rib);
   seam(t=>bodyPt(dir,t*armpit,s),32,.006,thread)
  }
  for(const t of [.977,.985,.999])seam(u=>bodyPt(u*2-1,t,s),76,t===.999?.009:.004,t===.999?rib:thread)
 }
 function neck(a,w){
  const s=Math.sin(a)>=0?1:-1;
  const [x,y,z]=bodyPt(.368*Math.cos(a),0,s);
  return [x*(1.064-.132*w),y+(.060+.021*Math.abs(Math.sin(a)))*w-.042,z*(1.1-.12*w)+.009*s*Math.abs(Math.sin(a))];
 }
 surface(120,7,(u,t)=>neck(u*2*Math.PI,t),0,0,rib);
 for(let [w,r,m] of [[.06,.009,thread],[.23,.004,thread],[1,.013,rib]])seam(t=>neck(2*Math.PI*t,w),100,r,m,true)
}
let shirtTex,shirtToken=0;
async function materialize(){
 const token=++shirtToken,entry=prints[design];
 const [file,w,h,frontX,backX,top,end,shoulder,pit,base,tip,tipY,cuff,cuffY,col]=entry;
 const img=await read(file);
 if(token!==shirtToken||!shirt)return;
 const t=new T.Texture(img);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const span=end-top,cut=design===4?.136:design===3?.105:.115;
 for(let {obj,part,side,uv} of fabric){
  let m=obj.material,blank=design===4&&side===1;
  m.map=blank?null:t;m.color.set(blank?col:0xffffff);m.needsUpdate=true;
  const uvs=obj.geometry.attributes.uv,center=side>0?frontX:backX;
  for(let i=0;i<uv.length/2;i++){
   const u=uv[2*i],v=1-uv[2*i+1],x=u*2-1;
   let px,py;
   if(!part){
    const edge=clamp((Math.abs(x)-.34)/.66),inner=root(x/.368);
    const radius=v<armpit?mix(shoulder,pit,v/armpit):mix(pit,base,(v-armpit)/(1-armpit));
    px=center+side*x*radius;
    const follow=clamp(v/.39);
    const rise=mix((.018+cut*edge+(side===1?.108:.044)*inner),(.018+.104*edge**1.31+(side===1?.089:.04)*inner),follow);
    py=mix(top+span*rise,end,v)
   }else{
    const u0=mix(shoulder,pit,v);
    px=center+part*side*mix(u0,mix(tip,cuff,v),u);
    py=mix(mix(top+span*(.018+cut),end,v*armpit),mix(tipY,cuffY,v),u)+span*(.016+.015*Math.cos(v*Math.PI))*Math.sin(u*Math.PI)
   }
   uvs.setXY(i,px/w,1-py/h)
  }uvs.needsUpdate=true
 }
 trims[0].color.set(col);trims[1].color.set(col).multiplyScalar(1.48);
 if(shirtTex)shirtTex.dispose();shirtTex=t;shirtReady=true;cloth.dirty=true;run()
}

let paintId=0;
async function paint(){
 const token=++paintId,k=selected;
 const files=await Promise.all([read(screenshot(k)),read(screenshot(k,true))]);
 if(token!==paintId||failed)return;
 for(const [i,surface] of [screen,mobileFace].entries()){
  const mat=surface.material;
  if(mat.map)mat.map.dispose();
  mat.map=panelTexture(k,files[i],i===1);mat.color.set(0xffffff);mat.needsUpdate=true;
 }
 ready=true;fade=low.matches?0:1;update()
}
function liveDevice(mode){
 const next=mode==='phone'?'phone':'laptop';
 if(device!==next||liveMode!==mode)restoreCell(front);
 liveMode=mode;device=next;updateButtons();update()
}
function faceControl(cell){
 let back=Math.cos(cell.dx)<0;
 const b=cell.el.parentElement.querySelector('[data-flip]');
 if(!b)return;
 b.setAttribute('aria-pressed',String(back));
 b.title=b.ariaLabel=back?L('Показать экран','Show screen'):L('Показать сзади','Show back');
 b.querySelector('span').textContent=back?L('Экран','Screen'):L('Сзади','Back');
}
function flipDevice(c){
 const angle=Math.cos(c.dx)<0?0:Math.PI;
 c.dx+=Math.atan2(Math.sin(angle-c.dx),Math.cos(angle-c.dx));c.dy=0;
 faceControl(c);update()
}
function restoreCell(cell){
 cell.dx=cell.dy=cell.x=cell.y=0;cell.dirty=true;faceControl(cell)
}
function updateButtons(){
 const k=selected;
 const shownName=!ru && k===4?names[k]+' (RU)':names[k];
 if(modal.classList.contains('shot'))syncCapture();
 all('.deviceName').forEach(el=>el.textContent=device==='phone'?'iPhone 17':'MacBook Air 15″');
 $('.chosenPrint').textContent=$('[data-print="'+design+'"] .printName').textContent;
 faceControl(front);faceControl(focus);
 all('[data-site]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.site===k));
 all('[data-device]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.device===(b.closest('.hero')?liveMode:device)));
 if(liveMode==='both')$('.feature .deviceName').textContent='MacBook Air + iPhone 17';
 $('.feature strong').textContent=names[k];$('.view-head h2').textContent=shownName;
 feature.href=$('.siteLink').href=sources[k].href;
 $('.substitute').src=asset(screenshot(k,device==='phone'));
 $('.substitute').classList.toggle('mobile-shot',device==='phone');
 $('.substitute').alt=names[k];
 modal.style.setProperty('--mist',['#dfdfd8','#f5d2e0','#ffd6c4','#d6c6b6','#c3d1c9'][k]);
 all('[data-print]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.print===design));
 all('[data-side]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.side===(reverse?'back':'front')));
 $('.garmentNote').hidden=!(design===4&&!reverse);
}
function syncCapture(){
 const img=$('.realShot img');
 img.src=asset(screenshot(selected,device==='phone'));
 img.alt=names[selected]+' · '+(device==='phone'?'iPhone 17':'MacBook Air');
 $('.realShot').classList.remove('enlarged');
 $('.realShot').scrollTo(0,0)
}
function previewMode(shot){
 modal.classList.toggle('shot',shot);$('.realShot').hidden=!shot;
 all('[data-view]').forEach(item=>item.setAttribute('aria-pressed',String((item.dataset.view==='shot')===shot)));
 if(shot)syncCapture();else update()
}
$('.realShot img').onclick=()=>$('.realShot').classList.toggle('enlarged');
function choose(k,d){
 let changed=k!==selected;
 selected=k;device=d;updateButtons();restoreCell(front);restoreCell(focus);
 if(renderer&&!failed&&changed)paint().catch(degrade);update()
}
function rotateTo(back){
 reverse=back;let want=reverse?Math.PI:0;
 const diff=want-cloth.dx;
 cloth.dx+=Math.atan2(Math.sin(diff),Math.cos(diff));cloth.dy=0;updateButtons();update()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.view){previewMode(d.view==="shot")}else if(d.flip!==undefined){flipDevice(modal.open?focus:front)}else if(d.zoom!==undefined){
  if(d.zoom!=='')choose(+d.zoom,device);
  restoreCell(focus);modal.showModal();previewMode(failed);update()
 }else if(b.matches('.dismiss'))modal.close();
 else if(d.site!==undefined)choose(+d.site,device);
 else if(d.device){
  if(modal.open)choose(selected,d.device);else controls.choose(d.device)
 }
 else if(d.print!==undefined){design=+d.print;rotateTo(true);materialize().catch(degrade)}
 else if(d.side)rotateTo(d.side==='back')
});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)modal.close()}});
modal.addEventListener('close',()=>{previewMode(false);liveDevice(liveMode)});
function syncShirt(){
 if(!cloth.drag){reverse=Math.cos(cloth.dx)<0;updateButtons()}
}
for(let cell of cells){
 let el=cell.el;
 el.addEventListener('pointerdown',e=>{
 if(e.button!==0||cell.drag)return;
 el.setPointerCapture(e.pointerId);
 cell.drag=[e.clientX,e.clientY,cell.dx,cell.dy,e.pointerId]
 });
 el.addEventListener('pointermove',e=>{
 if(!cell.drag||cell.drag[4]!==e.pointerId)return;
 const [x,y,a,b]=cell.drag;
 cell.dx=a+(e.clientX-x)/el.clientWidth*Math.PI*2;
 cell.dy=clamp(b+(e.clientY-y)/el.clientHeight*2,-.89,.89);
 cell.dirty=true;run()
 });
 el.addEventListener('lostpointercapture',()=>{cell.drag=null;if(cell===cloth)syncShirt();else faceControl(cell);update()});
 el.addEventListener('dblclick',()=>{if(cell===cloth)rotateTo(!reverse);else restoreCell(cell);update()});
 el.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','Home','Enter'].includes(e.key))return;e.preventDefault();
 if(e.key==='Home'||e.key==='Enter'){if(cell===cloth)rotateTo(!reverse);else restoreCell(cell)}
 else cell.dx+=e.key==='ArrowRight'?.36:-.36;
 if(cell===cloth)syncShirt();else faceControl(cell);update()
 })
}
function lighting(){
 const c=ctx2(1024,512),g=c.createLinearGradient(0,0,0,512);
 for(const [a,b] of [[0,'#e3e3df'],[.27,'#aaa8a7'],[.47,'#ffffff'],[.51,'#282826'],[.64,'#313130'],[1,'#bfc4cf']])g.addColorStop(a,b);
 c.fillStyle=g;c.fillRect(0,0,1024,512);c.fillStyle='#0f1215';c.fillRect(60,125,124,201);c.fillRect(790,121,82,188);c.fillStyle='#fff';c.fillRect(204,59,103,251);c.fillRect(631,45,87,266);
 const env=texture(c);env.mapping=T.EquirectangularReflectionMapping;world.environment=env;world.environmentIntensity=1.11;
 world.add(new T.HemisphereLight(0xfffaf0,0xbed0f9,1.1));
 const sunlight=new T.DirectionalLight(0xfffcf4,1.65);sunlight.position.set(-5,5,4);world.add(sunlight);
 const edge=new T.DirectionalLight(0xefefff,2.1);edge.position.set(6,4,-3);world.add(edge)
}
function init(){
 renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
 renderer.domElement.addEventListener('webglcontextlost',degrade);
 renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{
  const errors=gl.getProgramInfoLog(program)||gl.getShaderInfoLog(fragment)||gl.getShaderInfoLog(vertex);
  console.warn('3D program',errors);queueMicrotask(()=>degrade(errors))
 };
 world=new T.Scene();camera=new T.PerspectiveCamera(32,1,.05,110);
 lighting();desk();phone();cloth.x=cloth.dx=Math.PI;start=performance.now();paint().catch(degrade)
}
let waiting=false,last=0;
function run(){
 if(waiting||document.hidden||failed)return;
 waiting=true;requestAnimationFrame(step)
}

function step(now){
 waiting=false;
 if(!renderer||document.hidden||failed||modal.open&&modal.classList.contains("shot"))return;
 const inert=low.matches,t=inert?0:(now-start)/1000,dt=clamp((now-last)/1000,.001,.085);
 let again=false;
 const list=cells.filter(c=>modal.open?c===focus:c.show&&c!==focus);
 if(!list.length)return;
 const moving=list.some(c=>c.dirty||c.drag||Math.abs(c.x-c.dx)>.002||Math.abs(c.y-c.dy)>.002);
 if(!inert&&dt<(moving||fade>.02||controls.playing?1/78:1/33)){run();return}
 last=now;fade*=Math.exp(-dt*6.5);
 for(const c of list){
  const canvas=c.el,w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)continue;
  const m=c===cloth,full=c===focus,ph=device==='phone',cinematic=c===front&&controls.enabled;
  if(m&&!shirt){textile();materialize().catch(degrade)}
  if(m?!shirtReady:!ready)continue;
  if(inert&&!c.dirty)continue;
  c.dirty=false;
  // Limit fill rate, especially on high-density phones, independently of the CSS layout.
  const quota=full?2400000:cinematic?(w<760?760000:1700000):1400000;
  const ratio=Math.min(2,Math.max(1.25,devicePixelRatio||1),Math.sqrt(quota/(w*h)));
  const ww=Math.round(w*ratio),hh=Math.round(h*ratio);
  if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh}
  if(renderer.domElement.width!==ww||renderer.domElement.height!==hh)renderer.setSize(ww,hh,false);
  const a=inert?1:1-Math.exp(-dt*(c.drag?23:9));
  c.x=mix(c.x,c.dx,a);c.y=mix(c.y,c.dy,a);
  const aspect=w/h;camera.aspect=aspect;
  let vh=m?Math.max(4.44,4.2/aspect):ph?Math.max(full?5.53:7.8,3.8/aspect):Math.max(full?6.26:9.21,(full?8.24:8.19)/aspect);
  if(!m)vh+=(ph?.16:.68)*Math.abs(Math.sin(c.x))+(ph?.2:1.55)*Math.abs(c.y)+(ph?0:1.41)*Math.max(0,-Math.cos(c.x));
  camera.position.z=cinematic?16:vh/(2*Math.tan(camera.fov*Math.PI/360));
  camera.updateProjectionMatrix();
  const f=inert||full?0:Math.sin(t*1.03),rot=inert||full?0:Math.sin(t*.57);
  notebook.visible=!m&&!ph;mobile.visible=!m&&ph;if(shirt)shirt.visible=m;
  let g=m?shirt:ph?mobile:notebook;
  if(cinematic){
   const image=$('.hero-art img');
   if(!image.complete){image.addEventListener('load',update,{once:true});image.addEventListener('error',update,{once:true});continue}
   if(!image.naturalWidth){controls.disable();continue}
   if(!flight){
    try{flight=makeFlight(world,notebook,mobile,hinge,read,screenshot)}
    catch(e){console.warn('Opening scene disabled',e);controls.disable();continue}
   }
   flight.draw(controls.progress,t,dt,ww,hh,c,controls.manual,device,fade);
  }else{
   if(flight)flight.off();
   if(m){
    g.position.set(0,-.025+f*.032,0);g.rotation.set(c.y+.033,c.x+rot*.145,.01*f)
   }else{
    hinge.rotation.x=-.19;
    g.position.set(0,(ph?.09:.325)+f*.045+(full?0:vh*.104),0);
    g.rotation.set((ph?.01:.238)+c.y+.016*f,c.x+(full?-.07:ph?-.285:-.326)+rot*.055+fade*.29,full?0:(ph?-.09:-.07)+.017*f,'XYZ');
    g.scale.setScalar(1-.073*fade)
   }
  }
  renderer.render(world,camera);
  c.ctx.clearRect(0,0,ww,hh);c.ctx.drawImage(renderer.domElement,0,0);
  if(!inert&&(!full||moving||fade>.002))again=true;
 }
 if(again)run()
}
function degrade(e){
 if(failed)return;
 failed=true;document.documentElement.classList.add('no3d');
 controls.disable();if(modal.open)previewMode(true);
 if(e)console.warn('Static preview',e)
}
controls=flightControls({root:hero,reduced:low,ru,reset:()=>restoreCell(front),setDevice:liveDevice,refresh:update});
window.addEventListener('scroll',controls.scroll,{passive:true});
let cachedWidth=innerWidth,stageHeight=$('.flight-window').offsetHeight;
window.addEventListener('resize',()=>{
 const height=$('.flight-window').offsetHeight;
 if(innerWidth!==cachedWidth||height!==stageHeight){
  controls.resize();cachedWidth=innerWidth;stageHeight=$('.flight-window').offsetHeight
 }
 update()
});
document.addEventListener('visibilitychange',update);
low.addEventListener('change',()=>{if(low.matches)fade=0;controls.resize();update()});
const watch=new IntersectionObserver(entries=>{
 for(const item of entries){
  const c=cells.find(c=>c.el===item.target);
  c.show=item.isIntersecting;c.dirty=true
 }
 if(!renderer&&!failed&&cells.some(c=>c.show)){
  try{init()}catch(e){degrade(e)}
 }
 run()
});
cells.forEach(c=>watch.observe(c.el));
updateButtons();controls.scroll();
