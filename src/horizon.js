import * as T from 'three';

// The silhouette is sampled in pixels of the existing 1536 × 1024 photograph.
// It lets the mountains pass in front of the corona and travel faster than the sky.
function skyline(){
 const points=[[0,500],[380,488],[505,475],[540,462],[564,461],[585,475],[610,491],
 [661,480],[684,471],[702,469],[721,475],[749,493],[773,524],[792,507],[813,496],
 [823,484],[838,480],[846,462],[854,433],[860,431],[867,411],[873,405],[879,390],
 [887,388],[892,377],[900,375],[907,380],[915,376],[924,379],[932,372],[939,376],
 [942,371],[948,371],[952,381],[956,370],[964,359],[970,353],[974,357],[982,379],
 [987,384],[995,377],[1001,363],[1012,356],[1020,350],[1028,324],[1036,316],
 [1040,319],[1047,293],[1056,272],[1061,255],[1067,244],[1071,247],[1079,229],
 [1088,220],[1096,217],[1102,224],[1106,220],[1111,231],[1117,229],[1121,231],
 [1127,228],[1132,235],[1134,249],[1140,246],[1145,252],[1151,248],[1158,254],
 [1168,276],[1175,268],[1179,274],[1184,266],[1190,271],[1193,279],[1199,274],
 [1203,282],[1211,284],[1218,257],[1225,251],[1232,226],[1242,204],[1249,203],
 [1263,179],[1269,160],[1276,149],[1282,151],[1287,148],[1295,174],[1299,191],
 [1305,164],[1310,151],[1317,151],[1325,135],[1332,123],[1336,127],[1344,164],
 [1354,201],[1362,192],[1368,202],[1377,189],[1385,182],[1391,143],[1399,122],
 [1407,102],[1413,104],[1423,75],[1428,55],[1435,45],[1444,31],[1448,34],
 [1453,31],[1461,53],[1465,53],[1474,88],[1480,80],[1487,60],[1494,54],[1502,77],
 [1509,83],[1516,95],[1523,111],[1536,101]];
 const bytes=new Uint8Array(1536*4);
 for(let x=0,i=0;x<1536;x++){
  while(x>points[i+1][0])i++;
  const [a,y]=points[i],[b,z]=points[i+1];
  const h=Math.round((y+(z-y)*(x-a)/(b-a))*64);
  bytes.set([Math.floor(h/256),h%256,0,255],4*x);
 }
 const t=new T.DataTexture(bytes,1536,1);
 t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;
 return t
}
function noiseMap(){
 let s=771;
 const data=new Uint8Array(256*256*4);
 for(let i=0;i<data.length;i++){s=(s*1664525+1013904223)>>>0;data[i]=s>>>24}
 const t=new T.DataTexture(data,256,256);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;
 return t
}

export function horizon(scene,img){
 const plate=new T.Texture(img);plate.needsUpdate=true;
 const uniforms={
  plate:{value:plate},ridge:{value:skyline()},noiseTex:{value:noiseMap()},
  drive:{value:0},clockTime:{value:0},ptr:{value:new T.Vector2()},resolution:{value:new T.Vector2(1,1)}
 };
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`
   varying vec2 coord;
   void main(){
    coord=vec2(uv.x,1.-uv.y);
    gl_Position=vec4(position.xy,0.99999,1.);
   }`,
  fragmentShader:`
  varying vec2 coord;
  uniform sampler2D plate,ridge,noiseTex;
  uniform vec2 resolution,ptr;
  uniform float drive,clockTime;
  const vec3 orange=vec3(1.,.251,.063);
  const vec3 sun=vec3(1.,.49,.157);
  const vec3 ash=vec3(.025,.034,.054);

  float n(vec2 p){return texture2D(noiseTex,(p+.5)/256.).r;}
  float clouds(vec2 p){
   return .5*n(p)+.25*n(2.07*p)+.14*n(4.09*p)+.07*n(8.81*p)+.04*n(17.37*p);
  }
  float skyDots(vec2 p,float zoom){
   p*=zoom;
   vec2 rnd=texture2D(noiseTex,(floor(p)+.5)/256.).gb;
   vec2 o=fract(p)-.17-.66*rnd;
   float f=max(.01,zoom/resolution.y);
   return smoothstep(.91,1.,rnd.x)*(.65+.26*sin(clockTime*2.+77.*rnd.y))*
          (1.-smoothstep(.0,f*1.4+.033*rnd.x,length(o)));
  }
  // Diffraction at the dark lunar limb, with a bright moving contact point.
  vec3 eclipse(vec2 v,vec2 q,float r){
   vec2 a=v/r;
   float d=max(.0001,length(a));
   vec2 u=a/d;
   float t=clockTime*.07;
   float pix=1./(resolution.y*r);
   float b=clouds(u*6.+t*.42);
   float waves=clouds(u*19.+vec2(t,-t)+v*1.3);
   float plasma=waves*.67+b*.33;
   float x=d-1.-.025*(plasma-.5);
   float h=abs(x);
   float outside=smoothstep(-pix*1.5,pix*1.5,x);
   float az=2.19+.075*sin(t*1.7)+drive*1.7;
   vec2 flash=a-vec2(cos(az),sin(az));
   float nearRay=length(flash);
   float twinkle=.82+.17*sin(t*3.);
   float beam=1.65*exp(-nearRay*3.)+.15;
   float sides=pow(max(0.,dot(u,vec2(.73,-.68))),10.);
   float ray=texture2D(noiseTex,u*.5+t*.001).a;
   float fire=pow(plasma,2.)*(.65+1.6*beam+.66*sides);
   float shell=1./(1.+h*(8.+7.*b));
   vec3 tint=mix(vec3(.33,.56,.87),orange,.33+.63*smoothstep(-.4,.2,u.y-u.x*.45));
   vec3 sky=mix(vec3(.02,.031,.06),vec3(.11,.155,.20),smoothstep(-1.5,.58,a.y));
   float cloud=clouds(q*6.+vec2(t*.22,0.));
   sky*=.55+.97*cloud;
   sky+=vec3(.83,.88,1.)*(skyDots(q,44.)+.48*skyDots(q+3.,87.))*.83;
   sky+=tint*(shell*2.7+.26*exp(-h))*fire;
   sky+=sun*shell*(.28+ray*.68)*(.36+beam);
   vec3 disc=ash*.52+(.025+.032*cloud)*vec3(.58,.68,1.)*d;
   disc+=tint*pow(min(1.,d),4.)*.071*beam;
   vec3 col=mix(disc,sky,outside);
   col+=sun*exp(-h*54.)*(.5+fire)*(.23+.77*outside);
   col+=vec3(1.,.80,.55)*(1.-smoothstep(.001,pix*2.4+.004,h))*(.53+.82*fire);
   col+=orange*exp(-nearRay*4.2)*.82;
   col+=sun*exp(-nearRay*13.)*1.7;
   col+=vec3(1.,.96,.81)*exp(-nearRay*39.)*2.5;
   col+=vec3(1.,.51,.18)*exp(-abs(flash.y)*175.-abs(flash.x)*1.9)*.56*twinkle;
   return col;
  }
  vec3 shot(vec2 q,float ratio,float small,float dive){
   vec2 base=mix(vec2(.735*ratio,.411),vec2(.575*ratio,.303),small);
   float radius=mix(min(.273,.216*ratio),min(.187,.399*ratio),small);
   float dist=1.+.26*dive+5.9*pow(dive,3.);
   vec2 center=mix(base,vec2(ratio*.5,.477),smoothstep(.008,.225,drive));
   vec2 v=(q-center)/dist+ptr*.012;
   vec2 world=v+base;
   vec3 color=eclipse(v,world,radius);
   // Independent camera for the photographic foreground. The peaks drop away on approach.
   float span=mix(max(1.14,ratio*.68),.80,small);
   vec2 top=mix(vec2(.733,.144),vec2(.668,.16),small);
   vec2 uv=top+vec2(v.x*.667,v.y)/span+ptr*.011;
   uv.y-=dive*.26+dive*dive*.33;
   vec2 enc=texture2D(ridge,vec2(uv.x,.5)).rg;
   float edge=dot(enc,vec2(65280.,255.))/65536.;
   vec3 photo=texture2D(plate,vec2(uv.x,1.-uv.y)).rgb;
   float luma=dot(photo,vec3(.299,.587,.114));
   float horizonY=uv.y-edge;
   float soften=mix(.029,.0018,smoothstep(.43,.58,uv.x));
   float cover=smoothstep(-soften,soften,horizonY);
   float mist=clouds(vec2(uv.x*9.+clockTime*.004,uv.y*34.));
   float air=max(.0,luma-.25)*smoothstep(-.27,.1,horizonY)*mist;
   color+=vec3(.48,.53,.63)*air*.34;
   float side=exp(-length(v-vec2(-.57,.82)*radius)*5.5);
   vec3 rock=vec3(.011,.021,.033)+vec3(.53,.71,.912)*pow(luma,1.52);
   rock+=max(vec3(0.),photo-vec3(.34))*vec3(1.4,.7,.28)*(.36+side);
   rock+=vec3(.9,.35,.125)*side*luma*.66;
   rock+=vec3(.8,.33,.13)*exp(-max(0.,horizonY)*29.)*side*1.21;
   color=mix(color,rock,cover);
   color+=sun*.27*exp(-length(v-vec2(-.57,.82)*radius)*11.);
   float fog=1.-smoothstep(.14,.66,coord.x);
   float under=smoothstep(.29,.62,coord.y);
   return mix(color,ash*.74,(1.-dive)*mix(fog*.78,under*.91,small));
  }
  // As the camera clears the eclipse, its ring becomes the drafting table.
  vec3 workshop(vec2 xy,float ratio,float small){
   float p=drive;
   vec2 v=xy-vec2(.5*ratio,mix(.432,.405,small));
   float scale=mix(1.,.76,small);
   float r=length(v)/scale;
   float d=resolution.y;
   float draw=smoothstep(.195,.31,p)*(1.-smoothstep(.398,.512,p));
   float phase=smoothstep(.28,.61,p)-.76*smoothstep(.69,.94,p);
   float ring=mix(.07,.38,smoothstep(.19,.365,p))+.05*phase;
   float light=exp(-abs(r-ring)*10.);
   float edge=1.-smoothstep(.0,1.6/d,abs(r-ring));
   float spin=atan(v.y,v.x)+clockTime*.05+p*3.1;
   float spoke=max(0.,sin(spin*144.));
   float marks=pow(spoke,10.)*smoothstep(.011,.013,r-ring)*(1.-smoothstep(.018,.021,r-ring));
   float planet=1.-smoothstep(ring-1./d,ring+1./d,r);
   vec3 col=mix(ash*.52,vec3(.12,.19,.25),.65*exp(-1.4*r));
   float gridStep=scale*(.056+.017*phase);
   vec2 g=abs(fract(v/gridStep+.5)-.5)*gridStep;
   float grid=1.-smoothstep(0.,1.15/d,min(g.x,g.y));
   col+=vec3(.48,.63,.79)*grid*(.15*draw+.025);
   col+=vec3(.61,.76,1.)*(skyDots(v+1.,53.)*.74+skyDots(v,110.)*.40);
   col+=orange*(marks*.8+edge*.85+light*.23)*draw;
   float up=smoothstep(.38,.487,p);
   vec3 disc=vec3(.02,.025,.04);
   if(planet>0. && up>0.){
    vec2 sphere=v/(ring*scale);
    float z=sqrt(max(0.,1.-dot(sphere,sphere)));
    vec3 surface=vec3(sphere,z);
    float day=dot(surface,normalize(vec3(.5,-.83,.24)));
    vec2 tile=vec2(atan(surface.x,max(.0001,z)),asin(clamp(surface.y,-1.,1.)));
    tile.x+=.025*clockTime+.84*drive;
    tile.y+=.21*sphere.x;
    float storm=clouds(tile*vec2(3.2,6.)+vec2(.02*clockTime,0.));
    float wind=clouds(tile*vec2(7.,30.)+vec2(storm*3.,storm*4.));
    float shadow=smoothstep(-.47,.52,day+wind*.135);
    float textureMix=(storm*.27+wind*.22-.24);
    vec3 dark=vec3(.032,.038,.06)+vec3(.108,.029,.028)*(1.-z);
    vec3 rust=mix(vec3(.52,.095,.041),vec3(1.,.358,.106),clamp(.3+day*.8+textureMix,0.,1.));
    disc=mix(dark,rust,shadow);
    disc+=sun*max(0.,shadow)*textureMix;
    disc+=sun*(.12+shadow*.83)*pow(1.-z,3.8);
   }
   float R=mix(.0,.91,smoothstep(.55,.675,p))*(1.-smoothstep(.72,.93,p));
   col+=vec3(.94,.25,.09)*light*.26*up;
   col=mix(col,disc,planet*up*(.96-R));
   col+=sun*up*(.56+.37*R)*edge;
   col+=vec3(.2,.33,.46)*(.48+.48*R)*exp(-length(v+vec2(.22,-.1))*2.7);
   return col;
  }
  void main(){
   float ratio=resolution.x/resolution.y;
   float small=1.-smoothstep(1.,1.1,ratio);
   vec2 xy=coord*vec2(ratio,1.);
   float dive=smoothstep(.0,.235,drive);
   vec3 col=vec3(0.);
   if(drive<.253) col=shot(xy,ratio,small,dive);
   if(drive>.17) col=mix(col,workshop(xy,ratio,small),smoothstep(.17,.253,drive));
   float vignette=1.-.31*dot(coord-.5,coord-.5);
   col*=vignette*(.56+.44*smoothstep(.0,.2,coord.y));
   col=mix(col,ash*.6,.92*smoothstep(mix(.65,.565,small),1.,coord.y));
   col+=.017*(texture2D(noiseTex,gl_FragCoord.xy/256.).b-.5);
   gl_FragColor=vec4(col,1.);
  }`
 }));
 plane.frustumCulled=false;plane.renderOrder=-111;
 scene.add(plane);
 return {plane,draw(p,time,w,h,x,y){
  uniforms.drive.value=p;uniforms.clockTime.value=time;
  uniforms.resolution.value.set(w,h);uniforms.ptr.value.set(x,y)
 }}
}
