import {launchPoint} from './woodland.mjs'
import * as T from 'three';
import {leave,travel,perch,off,beat} from './visit.mjs';
const {PI,sin,cos,exp,max,min}=Math;
const smooth=T.MathUtils.smoothstep;
const bell=(t,c,w)=>exp(-(((t-c)/w)**2));
const V=(...args)=>new T.Vector3(...args);

// Local +X points down the bill. Model dimensions are measured at the lip
// of the frame, in the painting's original 900 x 600 coordinates.
function makeRobin(oils){
 const body=new T.Group(),head=new T.Group(),tail=new T.Group();
 body.add(head,tail);
 const sphere=new T.SphereGeometry(1,40,28);

 // The grain follows the feathers in object space, including during turns.
 const vertexShader=`
 varying vec3 local,normalEye,world,brush;
 uniform float kind;
 uniform mat4 invBody;
 void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;local=position;normalEye=normalMatrix*normal;
  brush=(invBody*vec4(world,1.)).xyz;
  // An uneven bristle edge in the local frame of the moving surface.
  if(kind>=1. && kind<=3.){
   float fuzz=sin(position.x*26.+position.y*9.)*cos(position.z*32.-position.y*21.);
   world+=normalize(normalEye)*(.59*fuzz+.25*sin(brush.x*1.8));
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`;
 const fragmentShader=`
 varying vec3 local,normalEye,world,brush;
 uniform sampler2D oils;
 uniform vec3 pigment;
 uniform float kind;
 float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
 }
 float noise(vec2 q){
  vec2 i=floor(q),f=smoothstep(0.,1.,fract(q));
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 void main(){
  vec3 p=local,n=normalize(normalEye);
  vec2 q=vec2(p.x+.41*p.z,p.y-.24*p.z);
  float angle=kind==3.?-.22:1.03+.35*p.y;
  vec2 s=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*q;
  float broad=noise(s*vec2(6.,12.))-.5;
  float bristle=noise(s*vec2(13.,55.)+broad*2.)-.5;
  float dry=noise(s*vec2(36.,105.))-.5;
  float rag=.17*broad+.115*bristle+.055*dry;
  // Wrapped local coordinates carry larger marks across adjacent
  // feathers. Use the head's own coordinate system for head turns.
  vec3 b=kind==2.?local*26.:brush;
  vec2 page=vec2(b.x+.16*b.z,b.y-.08*b.z)+broad*.92;
  vec2 st=.25+.435*page/vec2(112.,99.);
  st=clamp(st,vec2(.019),vec2(.48));
  vec3 ochre=texture2D(oils,st+vec2(0.,.5),-.72).rgb;
  vec3 ivory=texture2D(oils,st,-.72).rgb;
  vec3 bark=texture2D(oils,st+.5,-.72).rgb;
  vec3 slate=texture2D(oils,st+vec2(.5,0.),-.72).rgb;
  // Cross-project down the breast where the side strokes run edge-on.
  vec2 front=clamp(.25+vec2(-b.z+.05*b.x,b.y)*.0042,.02,.48);
  float weight=smoothstep(.32,.8,abs(kind==1.?.91*p.x-.41*p.y:p.x));
  ochre=mix(ochre,texture2D(oils,front+vec2(0.,.5),-.65).rgb,weight);
  ivory=mix(ivory,texture2D(oils,front,-.65).rgb,weight);
  bark=mix(bark,texture2D(oils,front+.5,-.65).rgb,weight);
  vec3 c=pigment;
  vec3 rust=mix(vec3(.57,.234,.102),vec3(.94,.505,.172),clamp(.52+p.y*.37+p.x*.22+broad*.44,0.,1.));
  if(kind==1.){
   float bib=p.x+.47*p.y+rag;
   c=mix(c,vec3(.80,.725,.59),smoothstep(.04,.3,p.x*.54-p.y+rag));
   c=mix(c,vec3(.43,.405,.373),smoothstep(.12,.34,bib)*smoothstep(-.48,.1,p.y));
   c=mix(c,rust,smoothstep(.26,.45,bib)*smoothstep(-.66,-.39,p.y+rag)*(1.-smoothstep(.68,.94,p.y+rag)));
  }
  if(kind==2.){
   float mask=p.x-.53*p.y+rag;
   c=mix(c,vec3(.416,.405,.375),smoothstep(-.48,-.12,mask));
   c=mix(c,rust,smoothstep(-.16,.05,mask)*(1.-smoothstep(.48,.78,p.y+rag)));
  }
  // Scumbled throat feathers bridge the two moving volumes.
  if(kind==1.||kind==2.){
   float chest=smoothstep(5.,19.,world.y+rag*26.)*(1.-smoothstep(25.,38.,world.y));
   if(kind==1.)chest*=smoothstep(.06,.42,p.x+rag);
   c=mix(c,vec3(.735,.338,.128),chest*.88);
   c+=vec3(.082,.059,.032)*(noise(q*vec2(22.,31.))-.5);
  }
  if(kind==1.||kind==2.){
   float red=smoothstep(.17,.32,c.r-c.g+rag*.56);
   float white=smoothstep(.42,.66,c.g+rag*.64);
   vec3 stain=mix(mix(bark,slate,.23),ivory,white);
   stain=mix(stain,ochre,red);
   c=mix(c,stain,.68);
   c+=vec3(.052,.045,.025)*white;
  }
  if(kind==3.){
   vec2 v=.022+.45*abs(fract(vec2(b.x-.49*b.z,b.y+.21*b.z)/vec2(191.,142.)+.31)*2.-1.);
   vec3 loaded=mix(texture2D(oils,v+.5,-.79).rgb,texture2D(oils,v+vec2(.5,0.),-.79).rgb,.33);
   c=mix(c,loaded,.58);
  }
  float key=dot(n,normalize(vec3(-.49,.84,.28)));
  float light=.93+.085*floor(2.*key+bristle)+.11*broad+.18*bristle+.11*dry;
  if(kind==1.||kind==2.)light=mix(light,.9+.19*broad+.24*bristle+.18*dry,1.-smoothstep(0.,13.,abs(world.y-22.)));
  if(kind==3.)light+=.19*(noise(vec2(p.x*7.,p.y*3.+p.z*15.))-.5);
  if(kind==4.)light=1.;
  vec3 edge=vec3(.85,.70,.43)*pow(1.-abs(n.z),3.)*max(0.,key)*.08;
  gl_FragColor=vec4(c*light+edge,1.);
 }`;
 const invBody=new T.Matrix4(),paints=new Map();
 function paint(hex,kind=0){
  const key=hex+kind*0x1000000;
  if(!paints.has(key))paints.set(key,new T.ShaderMaterial({
   vertexShader,fragmentShader,uniforms:{invBody:{value:invBody},oils:{value:oils},kind:{value:kind},pigment:{value:new T.Color(hex).convertLinearToSRGB()}}
  }));
  return paints.get(key);
 }
 function oval(parent,c,x,y,z,w,h,d,r=0,kind=0){
  const m=new T.Mesh(sphere,paint(c,kind));
  parent.add(m);m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.z=r;return m;
 }
 function rod(parent,c,a,b,r,tip=r){
  const v=b.clone().sub(a);
  const m=new T.Mesh(new T.CylinderGeometry(tip,r,v.length(),8),paint(c));
  m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());
  parent.add(m);return m;
 }
 const umber=0x695238,ink=0x302626;
 const torso=oval(body,umber,0,1,0,46,37,33,.42,1);
 const crown=oval(head,0x795e42,0,0,0,27,24.5,25,.03,2);
 const bill=rod(head,0x292321,V(22,-1,0),V(45,-4,0),3.2,.19);
 bill.scale.z=.81;
 rod(head,0x77604b,V(24,.7,0),V(43,-3.3,0),1.1,.1);
 tail.position.set(-31,0,0);
 for(let i=-3;i<=3;i++){
  const f=oval(tail,i%2?0x493828:0x514133,-35,0,i*3,39-Math.abs(i),1.85,4,.04,3);
  f.rotation.y=i*.046;
 }
 const eyes=[],wings=[],legs=[];
 for(const side of [-1,1]){
  const eye=new T.Group();head.add(eye);eyes.push(eye);
  eye.position.set(8,4,23*side);
  oval(eye,0x63412c,0,0,0,4.65,4.75,1.8);
  oval(eye,0x221d1a,.1,0,side,3.79,3.83,2.1,0,4);
  oval(eye,0xf8dfbc,1.11,1.56,side*3,.77,.78,.4,0,4);
  const shoulder=new T.Group(),hand=new T.Group();body.add(shoulder);shoulder.add(hand);
  shoulder.position.set(0,13,side*22);hand.position.set(-6,0,side*50);
  oval(shoulder,0x685339,-5,0,side*23,29,6,33,0,3);
  for(let j=0;j<9;j++){
   const x=17-j*5.2;
   const feather=oval(shoulder,j%2?0x786049:0x66503c,x-5,-2,side*35,5,2.5,28,0,3);
   feather.rotation.y=-side*(.15+.018*j);
  }
  for(let j=0;j<10;j++){
   const len=45-1.1*j-.15*j*j;
   const feather=oval(hand,j%2?0x544433:0x705841,7-5*j,0,side*(len-9),6,1.8,len,0,3);
   feather.rotation.y=-side*(.14+.053*j);
  }
  const folded=new T.Group();body.add(folded);
  oval(folded,0x574431,-17,6,side*26,40,17,8,.52,3);
  for(let i=0;i<10;i++){
   const x=-36+i*2,y=-8+i*2.3;
   oval(folded,i%2?0x48392c:0x584431,x,y,side*(32+i*.35),31-i*.88,2.9,2,.33+i*.019,3);
   oval(folded,0xc69a60,x,y+1.3,side*(35+i*.35),26-i*.93,.87,.82,.33+i*.019,3);
  }
  oval(folded,0x756044,-10,12,side*34,25,12,6,.36,3);
  for(let j=0;j<15;j++){
   const x=-28+(j%5)*7+2*(j%3),y=6+Math.floor(j/5)*4+(x+21)*.28;
   oval(folded,j%2?0xad8551:0x664625,x,y,side*39,7,1.45,1.4,.43,3);
  }
  wings.push({side,shoulder,hand,folded});
  const leg=new T.Group();legs.push(leg);
  const tan=0x906346;
  rod(leg,tan,V(0,0,0),V(-8,20,0),1.2,1.7);
  rod(leg,0x65412e,V(-8,20,0),V(0,38,0),1.8,3);
  for(const sign of [-1,1,1]){
   const z=sign<0?0:(leg.children.length===5?-6:5);
   const a=V(0,0,0),b=V(sign*7,1,z),c=V(sign*11,-2,z-4),d=V(sign*10,-7,z-7);
   rod(leg,tan,a,b,1.3,.87);rod(leg,tan,b,c,.95,.74);rod(leg,0x503327,c,d,1.05,.2);
  }
 }
 // Tapered broken strokes at the silhouette soften the contour. Keep
 // every mark attached to its actual feather tract as the head turns.
 let seed=271;
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 for(const [part,skin] of [[body,torso],[head,crown]]){
  const points=[],colors=[];
  for(let j=0;j<1650;j++){
   const y=rand()*2-1,r=Math.sqrt(1-y*y),a=rand()*2*PI,x=r*cos(a),z=r*sin(a);
   const base=V(x,y,z).multiply(skin.scale).applyQuaternion(skin.quaternion).add(skin.position);
   const normal=V(x,y,z).applyQuaternion(skin.quaternion);
   const tip=base.clone().addScaledVector(normal,rand()*1.35).add(V(-1.2-rand()*2,-1-rand()*2,0));
   const side=V(-z,.3,x).multiplyScalar(.18+rand()*.5);
   const rust=part===body?x+.47*y>.36&&y>-.55&&y<.8:x-.53*y>-.08&&y<.61;
   const c=new T.Color(rust?0xbd602c:part===body&&x*.54-y>.26?0xb4a386:0x70583d).multiplyScalar(.42+1.1*rand());
   for(const v of [base.clone().sub(side),base.clone().add(side),tip]){
    points.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  part.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
 }
 return {body,head,tail,legs,eyes,wings,invBody};
}

function animate(b,u,wood){
 const a=u-perch,h=u-off;
 const progress=smooth(u,leave,perch);
 const q=Math.max(0,Math.min(1,(u-leave)/travel));
 const brake=smooth(q,.70,.99),launch=smooth(h,-.06,.10);
 const beating=wood?wood.wings:smooth(q,0,.037)*(1-smooth(a,.015,.19))+launch;
 const phase=wood?wood.phase:beat(u);
 const hop=smooth(a,2.26,2.49),bounce=4*hop*(1-hop);
 const crouch=bell(a,.062,.075)*8+bell(a,2.237,.049)*5+bell(a,2.52,.06)*6+bell(h,-.09,.092)*10;
 const yaw=-.12-2.63*smooth(q,.62,.97)+1.07*smooth(h,-.17,.065);
 const swing=wood?beating:smooth(q,.05,.22)*(1-brake);
 const bank=.31*sin(q*PI*2)*swing;
 const nod=-.21*bell(a,.10,.1)-.25*bell(a,1.74,.12)+.12*bell(a,3.07,.16)-.22*bell(h,-.1,.1);
 const lean=.023*sin(4*a)-crouch*.013;
 const x=166+(.54*q+.46*progress)*573+86*sin(PI*smooth(q,.42,1))-29*hop;
 const y=361+198*progress-85*sin(PI*q)-14*sin(2*PI*q)+
   3.3*beating*(1-smooth(a,-.04,.02)+launch)*sin(phase+.6)+crouch-18*bounce;
 b.body.rotation.set(bank,yaw,.03+lean-.21*swing+.22*bell(q,.88,.09)+.22*launch,'YZX');
 b.body.position.y=.87*sin(7*a)*(1-beating);
 b.head.position.set(22+9*swing,35-20*swing+nod*13,0);
 const look=wood ? .35*sin(wood.phase*.81)*(1-beating)*(1-smooth(wood.phase,36,37)) : .91*(smooth(a,.51,.60)-smooth(a,1.18,1.26))-.29*(smooth(a,1.56,1.64)-smooth(a,2.08,2.17))
  +.94*(smooth(a,2.82,2.92)-smooth(a,3.49,3.58))+.55*(smooth(a,4.33,4.45)-launch);
 b.head.rotation.set(.17*bell(a,.84,.25)-.15*bell(a,3.2,.25),look,nod+.026*sin(9*a)-lean,'YZX');
 for(const eye of b.eyes)eye.scale.y=1-.96*(bell(a,1.33,.027)+bell(a,3.74,.032));
 b.tail.rotation.z=.24+.27*bell(a,.19,.14)-.24*bell(a,.53,.14)+.16*bell(a,2.54,.17)
  -.2*bell(a,3.85,.12)-.35*swing+.16*launch;
 for(const {side,shoulder,hand,folded} of b.wings){
  const lift=sin(phase),recovery=max(0,cos(phase));
  shoulder.visible=beating>.03;folded.visible=beating<.95;
  folded.scale.setScalar(max(.01,1-beating));
  shoulder.scale.set(1,1,max(.02,beating));
  shoulder.rotation.set(-side*(.28+.98*lift),-side*(.18+.35*recovery+.42*(1-beating)),.14*lift,'YXZ');
  hand.rotation.set(-side*(.98*sin(phase-.74)-.98*lift-.37*recovery),-side*.92*recovery,0,'YXZ');
 }
 const feet=wood?1-beating:Math.max(1-smooth(q,0,.075),smooth(q,.81,.97)*(1-smooth(h,.01,.13)));
 b.legs.forEach((leg,i)=>{
  const s=i?1:-1;
  leg.visible=feet>.05;
  leg.position.set(s*8,-57+crouch+17*(1-feet),s*9);
  leg.rotation.set(0,yaw,(1-feet)*(h<0?.63:-1.1),'YZX');
  leg.scale.y=feet*(1-.028*crouch-.2*bounce);
 });
 return {x,y,q,shadow:(1-bounce)*smooth(a,-.12,0)*(1-launch)};
}

// The near bird is a second 3D pass on the full camera surface. Project
// through the tracked opening but let the wings cross all four edges.
export function closeRobin(renderer,oils,opening,eye){
 const b=makeRobin(oils),scene=new T.Scene(),camera=new T.Camera()
 scene.add(b.body,...b.legs)
 scene.traverse(part=>part.frustumCulled=false)
 const feet=new T.Vector3()
 const contact=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{opening:{value:opening},feet:{value:feet}},
  vertexShader:`uniform mat4 opening;uniform vec3 feet;varying vec2 st;
   void main(){st=position.xy;
    gl_Position=opening*vec4((feet.xy+st*vec2(116.,21.))/vec2(900.,600.),0.,1.);
   }`,
  fragmentShader:`uniform vec3 feet;varying vec2 st;
   void main(){gl_FragColor=vec4(.09,.05,.03,feet.z*.6*exp(-dot(st,st)*19.));}`
 }))
 contact.frustumCulled=false
 const shadowScene=new T.Scene()
 shadowScene.add(contact)
 const project=new T.Matrix4(),model=new T.Matrix4(),origin=V(),viewer=V()
 return (u,wood)=>{
  const {x,y,q,shadow}=animate(b,u,wood)
  viewer.copy(eye).multiplyScalar(900)
  // Hold the feet on the lower rail. The bird starts deep in the wood,
  // brakes as it lands, then launches up and across the viewer's eye.
  const size=1.24
  const h=Math.max(0,u-off),approach=Math.pow(h/.52,1.55)
  const factor=1-13/viewer.z
  origin.set(x-450,300-y+57*(size-1)*q,0)
  origin.sub(viewer).multiplyScalar(factor).add(viewer)
  // The perch is a point on the live birch surface. Keep both feet
  // there until the first wing stroke, then ease into the approach.
  const lift=smooth(q,0,.45)
  const small=.118
  const scale=small+(size-small)*(.21*q+.79*smooth(q,.46,1))
  const twig=V().fromArray(wood?wood.pos:launchPoint)
  twig.y+=57*small
  if(!wood){
   twig.x+=x-166
   twig.y+=361-y
  }
  origin.lerp(twig,1-lift)
  origin.lerp(viewer,approach)
  origin.x-=70*h+520*h*h
  origin.y+=355*h+360*h*h+1090*h*h*h
  if(shadow>0){
   feet.set(x-450,-316,shadow)
   renderer.render(shadowScene,camera)
  }
  // Keep the local skeleton coordinates and normals used by the painted
  // feather shaders. Perspective comes from the real eye, including roll.
  camera.position.subVectors(viewer,origin).multiplyScalar(1/scale)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  model.makeScale(scale,scale,scale).setPosition(origin)
  project.set(viewer.z/900,0,-viewer.x/900,0,
              0,viewer.z/600,-viewer.y/600,0,
              0,0,0,0, 0,0,-1,viewer.z)
  camera.projectionMatrix.copy(opening).multiply(project)
  const e=camera.projectionMatrix.elements
  for(let i=0;i<16;i+=4)e[i+2]=.95*e[i+3]
  e[14]-=36
  camera.projectionMatrix.multiply(model).multiply(camera.matrixWorld)
  b.body.updateMatrixWorld()
  b.invBody.copy(b.body.matrixWorld).invert()
  renderer.render(scene,camera)
 }
}
