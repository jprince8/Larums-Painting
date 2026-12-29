import {roadside} from './roadside.mjs'
// All coordinates in the 1440 by 720 study, y down.
const fragmentShader=`
uniform sampler2D paint,sky,masks,atlas,passInk,verge;
uniform float time,fade;
uniform vec4 driver,ends,ropes[65];
uniform vec3 eye;
varying vec2 art;
const vec2 extent=vec2(1440.,720.);
vec2 uv(vec2 p){return p/extent;}
float spot(vec2 p,vec2 center,vec2 radii){
 vec2 d=(p-center)/radii;
 return exp(-dot(d,d));
}
float gesture(float t,float start,float up,float hold,float down){
 float s=t-start;
 return smoothstep(0.,up,s)*(1.-smoothstep(up+hold,up+hold+down,s));
}
// Intersect the eye ray with a layer behind the opening. Zero at the
// reference eye. Feather only the distant paint at the frame and road.
vec2 ray(vec2 p,float d){
 vec2 slope=(p-extent*.5)/1440.;
 return p+1440.*d*((slope-eye.xy)/eye.z-slope/1.1)/(1.+d/1.1);
}
float headDip(float t){
 return gesture(t,1.5,1.1,.42,1.43)+.55*gesture(t,12.1,.77,.23,1.1)
          +.32*gesture(t,13.7,.47,.06,.72)-.32*gesture(t,18.8,.48,.45,1.27);
}
// Planes share their projected corners. Each knot holds a reference x
// and horizontal disparity for the largest camera translation.
uniform float look;
float groundDepth(float y){
 // Single continuous road, receding to the dark horizon.
 return 61.-120.*smoothstep(480.,697.,y);
}
float planeX(float x,vec2 l,vec2 r){
 return l.x+(x-l.x-look*l.y)*(r.x-l.x)/(r.x-l.x+look*(r.y-l.y));
}
vec2 coachRay(vec2 p){
 // The roof curves back towards its ridge. The end wall returns away
 // from the side wall under the common edge of the canopy.
 float roll=1.-smoothstep(56.,146.,p.y);
 vec2 rear=vec2(219,38.+roll*13.);
 vec2 corner=vec2(480,-9.+roll*23.);
 vec2 front=vec2(746,42.);
 float x=p.x<corner.x+look*corner.y?planeX(p.x,rear,corner):planeX(p.x,corner,front);
 // The flue is a rigid cylinder rising through the roof.
 float pipe=1.-smoothstep(21.,53.,abs(x-399.));
 x=mix(x,p.x-look*17.,pipe*(1.-smoothstep(90.,135.,p.y)));
 return vec2(x,p.y);
}
// Intersect a horizontal elliptical section viewed from the moving eye.
// x = c + r sin(a), depth = z - thickness cos(a). The two roots
// exchange visibility at the tangent. Keep the nearer one.
float section(float x,float c,float r,float z,float thickness){
 float b=look*thickness;
 float w=length(vec2(r,b));
 float u=clamp((x-c-look*z)/w,-1.,1.);
 return c+r*(r*u+b*sqrt(max(0.,1.-u*u)))/w;
}
vec2 horseRay(vec2 p){
 // Follow the long axis to the collar, turning around the near shoulder.
 float high=1.-smoothstep(250.,393.,p.y);
 vec2 rump=vec2(612,0), flank=vec2(685,-27), shoulder=vec2(842,-71);
 vec2 brisket=vec2(954,-31.-high*48.);
 float x=p.x<flank.x+look*flank.y?planeX(p.x,rump,flank):
    p.x<shoulder.x+look*shoulder.y?planeX(p.x,flank,shoulder):
    planeX(p.x,shoulder,brisket);
 if(p.x<612.)x=p.x;
 if(p.x>brisket.x+look*brisket.y)x=p.x-look*brisket.y;
 return vec2(x,p.y);
}

const float roadSpeed=120.;
const float tau=6.283185307;
vec2 rot(vec2 d,float a){
 return mat2(cos(a),sin(a),-sin(a),cos(a))*d;
}
float signal(float t){
 return gesture(t,3.8,.24,.04,.33)+.73*gesture(t,4.29,.17,.04,.38)
       +.86*gesture(t,16.2,.29,.08,.38)+.74*gesture(t,16.8,.21,.03,.35);
}
// Four beats per walk. The lower leg flexes behind the knee on the
// forward swing. The hock of a hind leg folds in the opposite direction.
vec3 leg(vec3 under,vec2 p,bool fore,bool nearSide,float cycle,float bob){
 float u=fract(cycle+(fore?.75:0.)+(nearSide?0.:.5));
 float swing=clamp((u-.62)/.38,0.,1.);
 float lift=sin(3.14159265*swing);
 // Continuous speed through planting and breakover.
 float foot=roadSpeed*1.5*(.31-u+smoothstep(0.,1.,swing));
 vec2 hip=fore?vec2(844,410):vec2(633,381);
 vec2 shift=nearSide?vec2(0):fore?vec2(27,-22):vec2(29,-20);
 // Match the planted hoof to the road plane. Keep the leg root on
 // the flank, blending the two projections through the knee and hock.
 float sole=(fore?643.:610.)+shift.y;
 float root=(fore?-69.:-12.)+(nearSide?0.:49.);
 float track=(fore?-65.:-10.)+(nearSide?0.:48.);
 p.x=art.x*1440.-look*mix(root,track,smoothstep(431.,sole-34.,p.y));
 vec2 local=p-shift;
 float raise=lift*(fore?36.:31.);
 float kneeY=hip.y+87.-raise*.41;
 float ankY=hip.y+140.-raise;
 float knee=foot*.52+(fore?1.:-1.)*lift*18.;
 vec2 q=local;
 float k=clamp((local.y-hip.y-bob)/(kneeY-hip.y-bob),0.,1.);
 float f=clamp((local.y-kneeY)/(ankY-kneeY),0.,1.);
 q.x-=mix(knee*k,foot,f);
 q.y+=mix(mix(-bob,raise*.41,k),raise,f);
 // Swing the heavy feathering from the fetlock, then level it to meet the road.
 vec2 ankle=fore?vec2(882,550):vec2(653,521);
 q=ankle+rot(q-ankle,-lift*(.27+.21*cos(3.14159*swing))*smoothstep(-12.,16.,q.y-ankle.y));
 if(!nearSide){
  float feather=smoothstep(ankle.y-20.,ankle.y+50.,q.y);
  q.x+=feather*(fore?6.:-4.);
 }
 float mask=texture2D(masks,uv(q)).b;
 mask*=smoothstep(hip.y-16.,hip.y+14.,q.y);
 if(abs(q.x-hip.x)>95.)mask=0.;
 vec3 ink=texture2D(paint,uv(q)).rgb;
 if(!nearSide && fore){
  vec2 offset=q-vec2(878,595);
  vec3 cream=texture2D(paint,uv(vec2(834,576)+vec2(.57*offset.x,.83*offset.y))).rgb;
  ink=mix(ink,cream,.78*smoothstep(541.,564.,q.y)*(1.-smoothstep(604.,631.,q.y)));
 }
 if(!nearSide)ink=ink*vec3(.47,.49,.59);
 vec2 contact=(fore?vec2(876,643):vec2(673,610))+shift+vec2(foot,0);
 under*=1.-.56*(1.-lift)*spot(p,contact,vec2(42,11));
 return mix(under,ink,mask);
}
vec3 coachPaint(vec2 v){

 return texture2D(atlas,uv(v)).rgb;
}
// Keep the rim lighting in place. Turn only the spoke field in the
// projected ellipse. Different diameters give different angular speeds.
vec3 wheel(vec3 base,vec2 v,vec2 center,vec2 radius,float angle){
 vec2 r=(v-center)/radius;
 float d=length(r);
 if(d>=1.)return base;
 vec2 source=vec2(center.x<300.?988.:1268.,128.)+rot(r,-angle)*126.;
 vec3 spoke=coachPaint(source);
 float rim=1.-smoothstep(.82,.985,d);
 float light=.71-.13*r.x+.05*cos(angle*2.+d*2.);
 if(center.x>600.)light*=.63;
 return mix(base,spoke*light+vec3(.024,.021,.025),rim*smoothstep(.105,.21,d));
}
// Axle ends recede across the width of the wagon. The wheels themselves
// share a side plane orientation, independent of the front panel.
float tyre(vec2 q,vec2 c,vec2 size){
 float d=length((q-c)/size);
 return 1.-smoothstep(.94,1.04,d);
}
vec3 rollingWheel(vec3 under,vec2 pos,vec2 c,vec2 size,vec2 spokeSize,float depth,float spin){
 float width=1.-.18*look;
 vec2 q=c+vec2((pos.x-c.x-look*depth)/width,pos.y-c.y);
 float m=tyre(q,c,size);
 if(m<.001)return under;
 vec3 face=wheel(coachPaint(q),q,c,spokeSize,spin);
 return mix(under,face,m);
}

vec3 carriage(vec2 v,float a,float t){
 vec3 col=coachPaint(v);
 if(v.x>505. && v.x<710. && v.y>93. && v.y<265.){
  vec2 panel=v;
  // The seated figure is inset, facing mostly to the right.
  v.x=480.+(v.x-480.)*(1.+look*51./266.)-look*9.;
  v.x=594.+(v.x-594.-look*4.)/(1.-.052*look);
  vec2 q=v;
  float torso=1.-smoothstep(172.,239.,v.y);
  q.y-=driver.y*torso;
  q=rot(q-vec2(588,241),-driver.x)+vec2(588,241);
  q=rot(q-vec2(604,165),-driver.z*(1.-smoothstep(151.,179.,q.y)))+vec2(604,165);
  float pull=driver.w;
  // Lift the near wrist out of the lap. The elbow stays beside the coat.
  vec2 wrist=v-vec2(587.-9.*pull,236.-23.*pull);
  float grip=1.-smoothstep(.38,1.25,length(wrist/vec2(23.,35.)));
  q=mix(q,vec2(587.,236.)+wrist,grip*pull);
  float alpha=texture2D(masks,uv(q)).b;
  // The far forearm rotates separately about the planted elbow.
  alpha*=1.-smoothstep(608.,617.,q.x)*smoothstep(208.,217.,q.y);
  col=mix(col,texture2D(paint,uv(q)).rgb,alpha);
  vec2 arm=rot(v-vec2(610.,226.-5.*pull),.65*pull)+vec2(610.,226.);
  float sleeve=1.-smoothstep(.75,1.08,length((arm-vec2(632.,224.))/vec2(25.,10.)));
  col=mix(col,texture2D(paint,uv(arm)).rgb,sleeve);
  v=panel;
 }
 col=wheel(col,v,vec2(267,421),vec2(58,151),6.*a);
 float glow=.55*sin(5.*a)+.24*sin(17.*a+.7)+.21*sin(37.*a);
 return col+vec3(.096,.046,.013)*glow*(spot(v,vec2(387,209),vec2(44,49))+
              .68*spot(v,vec2(422,337),vec2(68,66)));
}
vec3 landscape(vec2 p,float t){
 float skyX=p.x/1440.+t/240.;
 float distanceX=p.x+roadSpeed*t;
 // The original sunset runs into the earth at a wandering height.
 // Continue the last umber strokes under the moving paint.
 float meander=16.*sin(skyX*18.84956)+9.*sin(skyX*50.26548);
 float y=p.y+meander*smoothstep(336.,490.,p.y);
 float horizon=510.-sqrt((y-510.)*(y-510.)+96.);
 vec3 skyInk=texture2D(sky,vec2(skyX,horizon/720.)).rgb;
 if(y<378.)return skyInk;
 vec3 road=texture2D(verge,vec2(distanceX/3840.,(p.y-360.)/360.)).rgb;
 return mix(skyInk,road,smoothstep(378.,570.,y));
}
vec3 passing(vec3 under,vec2 p){
 if(time<30.)return under;
 float age=mod(time-30.,120.);
 if(age>32.)return under;
 float kind=mod(floor((time-30.)/120.),3.);
 float speed=kind==1.?roadSpeed-60.:roadSpeed;
 float start=kind==0.?1710.:kind==1.?1550.:1708.;
 float base=kind==1.?554.:550.;
 vec2 local=p-vec2(start-speed*age,base);
 if(kind==2.)local.x+=105.*max(0.,age-3.23);
 if(kind==0.)local*=vec2(.96,.92);
 if(abs(local.x)>398.||local.y< -702.||local.y>16.)return under;
 vec4 dab=texture2D(passInk,(local+vec2(400.,703.))/vec2(800.,720.));
 float span=kind==1.?36.:kind==0.?181.:215.;
 float shadow=spot(local,vec2(0.,2.),vec2(span,9.));
 if(kind==2.)shadow*=1.-smoothstep(2.78,3.7,age);
 under*=1.-.56*shadow;
 return mix(under,dab.rgb*vec3(.85,.84,.9),dab.a);
}
void main(){
 vec2 p=art*extent;
 float t=mod(time,24.),a=t*.261799388;
 float walk=16.*a;
 float bob=3.8*sin(walk*2.-.9)+1.1*sin(walk);
 float road=1.-smoothstep(325.,627.,p.y);
 // Road depths approach the viewer at the hoof contacts.
 vec2 farP=p-vec2(look*groundDepth(p.y),0.);
 vec2 v=coachRay(p);
 vec2 h=horseRay(p);

 vec3 col=landscape(farP,time);
 #ifdef FRONTAL
 col=passing(col,p-vec2(look*groundDepth(550.),0.));
 #else
 col=passing(col,p-vec2(look*groundDepth(550.),0.));
 #endif
 // Shade the same moving road beneath the horse and wagon.
 if(p.y>475.){
  float contact=spot(h,vec2(765,602),vec2(257,89))+spot(v,vec2(344,567),vec2(169,70));
  col*=1.-.3854*smoothstep(.07,.67,contact)*smoothstep(480.,535.,p.y);
 }
 vec2 airP=v;
 float bounce=2.6*sin(23.*a)+1.3*sin(43.*a+.6)+1.1*sin(14.*a);
 float pitch=.008*sin(17.*a)+.005*cos(31.*a);
 v=rot(v-vec2(375,451)-vec2(1.8*sin(walk-.4),bounce),-pitch)+vec2(375,451);
 if(v.x>168. && v.x<785. && v.y<630.){
  vec2 axle=rot(p-vec2(375,451)-vec2(1.8*sin(walk-.4),bounce),-pitch)+vec2(375,451);
  vec2 nearC=vec2(434,512),farC=vec2(642,493);
  vec2 nearR=vec2(72,112),farR=vec2(77,100);
  float n=tyre(v,nearC,nearR),f=tyre(v,farC,farR);
  // Reconstruct only the occluded seam behind each tyre. Keep the
  // lower opening transparent where a wheel moves past the chassis.
  float wall=texture2D(masks,uv(v)).g;
  vec3 body=carriage(v,a,t);
  float reveal=max(n,f);
  vec3 shadow=texture2D(paint,uv(vec2(1160.+.3*v.x,124.+.2*v.y))).rgb*.78;
  body=mix(body,shadow,reveal);
  wall*=1.-reveal*smoothstep(481.,514.,v.y);
  col=mix(col,body,wall);
  col=rollingWheel(col,axle,farC,farR,vec2(69,88),23.,7.*a);
  col=rollingWheel(col,axle,nearC,nearR,vec2(57,101),-6.,7.*a);
 }
 // A faint plume escaping under the left lip of the cowl. The opening
 // is high on the canvas, so it trails off to the left before rising.
 // Use the unbounced projection for the plume. Only its first few
 // pixels follow the moving lip. Released smoke drifts in the air.
 vec2 plume=p-vec2(17.*look,0.);
 plume=mix(v,plume,smoothstep(0.,17.,390.-plume.x));
 if(plume.x<404. && plume.y<75.){
  float d=390.-plume.x;
  float u=clamp(d/174.,0.,1.);
  float phase=3.*a-.052*d;
  float mid=21.-23.*u+(1.+7.*u)*sin(phase)+2.*sin(2.*phase+u);
  float w=4.+14.*u;
  float haze=exp(-pow(abs((plume.y-mid)/w),2.))*smoothstep(0.,13.,d)*(1.-smoothstep(.47,1.,u));
  float pigment=texture2D(sky,vec2(fract((plume.x+time*15.)/1440.),(260.+plume.y*2.)/720.)).r;
  col+=haze*(.50+.26*cos(phase)+2.6*pigment)*vec3(.115,.108,.107);
 }
 // Exhaled flecks detach from the moving nose and trail back in the air.
 if(p.x>822. && p.x<1340. && h.y>198. && h.y<420.){
  for(int i=0;i<3;i++){
   float age=mod(t-2.9+.24*float(i)+24.,8.);
   if(age<1.8){
    float u=age/1.8;
    float launch=t-age;
    float beat=launch*tau/1.5;
    float nose=317.+17.*headDip(launch)+10.*sin(2.*beat-.2)+3.8*sin(beat*2.-.9);
    vec2 d=p+vec2(115.*look,0.)-vec2(1074.+47.*sin(2.6*u),nose+16.*sin(4.*u)+4.*float(i)-13.*u);
    vec2 r=d/vec2(7.+29.*u,4.+11.*u);
    float grain=texture2D(paint,uv(vec2(1238,604)+r*vec2(60,47)+vec2(15.*u,0))).r;
    float alpha=smoothstep(0.,.28,u)*(1.-smoothstep(.3,1.,u))*exp(-dot(r,r));
    col+=vec3(.74,.73,.8)*alpha*(.022+.21*grain);
   }
  }
 }
 if(h.x>495. && p.x<1250. && h.y>94. && h.y<680.){
  bool feet=h.y>345. && h.x<1065.;
  if(feet){
   col=leg(col,h,false,false,t/1.5,bob);
   col=leg(col,h,true,false,t/1.5,bob);
  }
  vec2 q=h-vec2(1.6*sin(walk),bob);
  float air=sin(6.*a+.33*sin(2.*a));
  float nod=.55*headDip(t)+.31*sin(2.*walk-.2)-.18*signal(t-.25);
  float neck=smoothstep(820.,994.,q.x)*(1.-smoothstep(332.,448.,q.y));
  float tilt=.119*nod+.009*air;
  q=vec2(862.,320.)+rot(q-vec2(862.,320.),-neck*tilt);
  q.y-=neck*(5.*nod+1.7*air);
  q.y-=nod*8.*spot(q,vec2(989,389),vec2(36,35));
  float twitch=gesture(t,.33,.16,.08,.35)+gesture(t,8.1,.14,.03,.25)
             +.64*gesture(t,8.53,.14,.03,.32)+gesture(t,18.4,.19,.39,.29);
  q.x+=(10.*twitch+2.*sin(5.*a))*spot(q,vec2(1003,136),vec2(16,21));
  float f=smoothstep(267.,422.,q.y);
  float lag=t-.24*f;
  float flick=gesture(lag,3.85,.46,.08,.64)-.29*gesture(lag,4.81,.28,.04,.52)
             +.74*gesture(lag,15.1,.67,.16,.82);
  q.x+=f*(17.*flick+8.+8.*sin(walk-2.*f))*spot(q,vec2(571,393),vec2(51,80));
  // The throat opens to the sky. Continue the mane under the cheek
  // so the head can occlude the collar as the viewer moves right.
  float throat=981.-.56*max(0.,q.y-244.)+49.*smoothstep(284.,366.,q.y);
  float cut=mix(990.,throat,smoothstep(201.,249.,q.y));
  float edge=mix(cut,932.,smoothstep(368.,439.,q.y));
  float horse=texture2D(masks,uv(q)).r*(1.-smoothstep(edge-2.,edge+2.,q.x));
  vec3 hide=texture2D(paint,uv(q)).rgb;
  col=mix(col,hide,horse);

  if(p.y<391. && p.x>795.){
   // Separate poll, cheek and muzzle. The nose comes toward us
   // faster than the poll. Undo the nod about the neck pivot.
   vec2 face=p-vec2(1.6*sin(walk),bob);
   float depth=-76.-39.*smoothstep(176.,327.,face.y);
   face.x-=look*depth;
   face=vec2(862.,320.)+rot(face-vec2(862.,320.),-tilt);
   face.y-=5.*nod+1.7*air;
   float y=face.y;
   float jaw=smoothstep(230.,315.,y);
   float c=1020.+8.*smoothstep(169.,207.,y)+27.*jaw;
   float radius=41.+21.*smoothstep(175.,198.,y)-26.*jaw;
   float thick=13.+24.*smoothstep(160.,211.,y)-13.*jaw;
   float extentX=length(vec2(radius,look*thick));
   float u=face.x-c;
   float src=section(face.x,c,radius,0.,thick);
   // Blend toward the centre-view outline at grazing angles.
   // Stop the projected surface at the tangent on either side.
   float edgeDist=abs(u)-extentX;
   float polar=src-c;
   float linear=u*radius/extentX;
   float blend=.40+.26*smoothstep(169.,206.,y);
   face.x=c+mix(linear,polar,blend);
   // The noseband becomes more level as the muzzle faces the eye.
   face.y-=.23*look*clamp(face.x-1035.,-8.,43.)*smoothstep(253.,293.,y)*(1.-smoothstep(299.,333.,y));
   face.x+=(10.*twitch+2.*sin(5.*a))*spot(face,vec2(1003,136),vec2(16,21));
   float left=976.+5.*smoothstep(174.,236.,y)+48.*clamp((y-249.)/56.,0.,1.);
   float alpha=(1.-smoothstep(-2.,0.,edgeDist))*texture2D(masks,uv(face)).r*smoothstep(left-2.,left+2.,face.x)
     *(1.-smoothstep(321.,338.,y));
   // Dark return under the off-side blinker, revealed in three-quarter view.
   float returnMask=smoothstep(0.,.75,look)*smoothstep(207.,233.,y)*(1.-smoothstep(280.,300.,y))
      *smoothstep(0.,20.,u)*(1.-smoothstep(.81,.98,u/extentX));
   vec3 shade=texture2D(paint,uv(vec2(1038.-.26*u,y))).rgb;
   col=mix(col,shade,returnMask);
   col=mix(col,texture2D(paint,uv(face)).rgb,alpha);
  }
  if(feet){
   col=leg(col,h,false,true,t/1.5,bob);
   col=leg(col,h,true,true,t/1.5,bob);
  }
 }
 // Project from the seat plane towards the bit in the tracked view.
 vec2 leather=vec2(planeX(p.x,vec2(587,4),vec2(1033,-120)),p.y);
 if(leather.x>555. && leather.x<1060. && leather.y>170. && leather.y<470.){
  for(int i=1;i>=0;i--){
   vec2 span=i==0?ends.xy:ends.zw;
   float u=(leather.x-span.x)/(span.y-span.x);
   if(u<=0. || u>=1.)continue;
   float f=u*64.;
   int index=min(63,int(f));
   vec4 state=mix(ropes[index],ropes[index+1],fract(f));
   vec2 sampleAt=i==0?state.xy:state.zw;
   float d=leather.y-sampleAt.x;
   if(abs(d)>5.)continue;
   vec3 grain=texture2D(atlas,uv(vec2(866.+443.*sampleAt.y,326.+d))).rgb;
   float edge=1.-smoothstep(.58,2.12,abs(d));
   float light=.64+.48*grain.r;
   vec3 leatherPaint=mix(grain,vec3(.49,.345,.235)*light,.43);
   float amount=i==0?.98:.75;
   col=mix(col,leatherPaint,edge*amount);
  }
 }
 gl_FragColor=vec4(col,fade);
}
`
export async function makeCaravan(T,sources){
 const loader=new T.TextureLoader()
 const [paint,sky,masks,atlas,verge]=await Promise.all((sources?[...sources.slice(0,4),sources[5]]:['./caravan-clean.jpg','./caravan-under.jpg','./caravan-mask.png','./caravan-atlas.jpg','./verge.jpg']).map(async url=>{
  const tex=await loader.loadAsync(sources?url:url+"?v=rig1")
  tex.flipY=false
  return {value:tex}
 }))
 sky.value.wrapS=verge.value.wrapS=T.RepeatWrapping
 const group=new T.Group()
 const pass=roadside(T,await new T.ImageLoader().loadAsync(sources?sources[4]:'./roadside.png'))
 const uniforms={look:{value:0},passInk:{value:pass.texture},paint,sky,masks,atlas,verge,time:{value:0},fade:{value:1},eye:{value:new T.Vector3(0,0,1.1)}}
 const rig=makeReins()
 Object.assign(uniforms,{ropes:{value:null},ends:{value:new T.Vector4()},driver:{value:new T.Vector4()}})
 const material=new T.ShaderMaterial({uniforms,defines:sources?{FRONTAL:1}:{},side:T.DoubleSide,forceSinglePass:true,depthTest:false,transparent:true,depthWrite:false,fragmentShader,
  vertexShader:`varying vec2 art;
  void main(){art=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`})
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material)
 mesh.onBeforeRender=()=>{
  pass.update(uniforms.time.value)
  const {data,ends,driver}=rig(uniforms.time.value)
  uniforms.ropes.value=data
  uniforms.ends.value.fromArray(ends)
  uniforms.driver.value.fromArray(driver)
 }
 mesh.frustumCulled=false
 group.add(mesh)
 let last
 return {group,uniforms,update(plane,now,opacity){
  const pose=new T.Vector3().applyMatrix4(plane.matrixWorld.clone().invert())
  const z=Math.abs(pose.z),w=plane.geometry.parameters.width
  if(z>.02*w){
   const range=Math.max(.64,Math.min(2.2,z/w))
   pose.set(.69*Math.tanh(pose.x/z/.69)*range,-.38*Math.tanh(pose.y/z/.38)*range,range)
   uniforms.eye.value.lerp(pose,last?1-Math.exp((last-now)/95):1)
  }
  const eye=uniforms.eye.value
  // Signed viewing angle in the artwork frame, independent of crop size.
  uniforms.look.value=Math.tanh(2.75*eye.x/eye.z)
  last=now
  uniforms.fade.value=opacity
 }}
}

// The driver and the bit are evaluated on the physics clock too. Study
// coordinates are y down. The seat follows the wagon while the rider
// absorbs some vertical motion through the hips and leans into each pull.
const tau=2*Math.PI,{sin,cos}=Math
function ease(u){u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)}
function pulse(t,start,rise,hold,fall){
 const s=t-start
 return ease(s/rise)*(1-ease((s-rise-hold)/fall))
}
function tug(t){
 return pulse(t,3.8,.24,.04,.33)+.73*pulse(t,4.29,.17,.04,.38)
    +.86*pulse(t,16.2,.29,.08,.38)+.74*pulse(t,16.8,.21,.03,.35)
}
function pose(seconds){
 const t=(seconds%24+24)%24,a=t*tau/24,w=16*a
 const bounce=2.6*sin(23*a)+1.3*sin(43*a+.6)+1.1*sin(14*a)
 const pitch=.008*sin(17*a)+.005*cos(31*a)
 const pull=tug(t)
 const lean=.044*sin(w-.88)+.023*sin(5*a)+.027*sin(23*a-1)-.063*tug(t+.08)
 const rise=-.7*bounce+1.7*sin(23*a-.91)+1.1*sin(w*2-.45)
 const nod=.055*sin(2*w-1.5)+.034*sin(3*a)+.07*tug(t-.18)
 function seat(x,y){
  return [375+1.8*sin(w-.4)+(x-375)*cos(pitch)-(y-451)*sin(pitch),
          451+bounce+(x-375)*sin(pitch)+(y-451)*cos(pitch)]
 }
 const hand=seat(584-9*pull,234-23*pull)
 const other=seat(610+37*cos(.65*pull)-2*sin(.65*pull),226-5*pull-37*sin(.65*pull)-2*cos(.65*pull))
 const dip=pulse(t,1.5,1.1,.42,1.43)+.55*pulse(t,12.1,.77,.23,1.1)
    +.32*pulse(t,13.7,.47,.06,.72)-.32*pulse(t,18.8,.48,.45,1.27)
 const tilt=.55*dip+.31*sin(2*w-.2)-.18*tug(t-.25)
 const air=sin(6*a+.33*sin(2*a)),angle=.119*tilt+.009*air
 const bit=[862+171*cos(angle)-(5+5*tilt+1.7*air)*sin(angle)+1.6*sin(w),
  320+171*sin(angle)+(5+5*tilt+1.7*air)*cos(angle)+3.8*sin(w*2-.9)+1.1*sin(w)]
 return {hand,other,bit,driver:[lean,rise,nod,pull]}
}

// Fixed-step damped Verlet integration. Endpoints have infinite mass.
// Alternate constraint sweeps so neither hand nor bit leads numerically.
const links=24,hz=120,samples=64
function cord(length,gravity){
 const x=new Float64Array(links+1),y=x.slice(),px=x.slice(),py=x.slice()
 const rest=length/links
 return (start,end,reset)=>{
  x[0]=start[0];y[0]=start[1];x[links]=end[0];y[links]=end[1]
  for(let i=1;i<links;i++){
   if(reset){
    const u=i/links
    x[i]=px[i]=start[0]+u*(end[0]-start[0])
    y[i]=py[i]=start[1]+u*(end[1]-start[1])+74*sin(Math.PI*u)
   }
   const vx=(x[i]-px[i])*.977,vy=(y[i]-py[i])*.977
   px[i]=x[i];py[i]=y[i]
   x[i]+=vx;y[i]+=vy+gravity/(hz*hz)
  }
  for(let k=0;k<18;k++)for(let j=0;j<links;j++){
   const i=k%2?links-1-j:j
   const dx=x[i+1]-x[i],dy=y[i+1]-y[i]
   const s=(1-rest/Math.sqrt(dx*dx+dy*dy))*(i===0||i===links-1?1:.5)
   if(i){x[i]+=s*dx;y[i]+=s*dy}
   if(i+1<links){x[i+1]-=s*dx;y[i+1]-=s*dy}
  }
  return {x,y}
 }
}
export function makeReins(){
 const near=cord(493,1650),far=cord(448,1540)
 const data=new Float32Array((samples+1)*4)
 let tick,one,two
 return seconds=>{
  const target=Math.round(seconds*hz)
  const reset=tick===undefined||target<tick||target-tick>hz*2
  if(reset)tick=target-2*hz
  while(tick<target){
   const p=pose(++tick/hz),init=reset&&tick===target-2*hz+1
   one=near(p.hand,p.bit,init)
   two=far(p.other,[p.bit[0]-2,p.bit[1]+3],init)
  }
  // Resample at regular horizontal intervals for the shader. Carry
  // material distance too, so the original gold flecks ride the leather.
  function pack({x,y},offset){
   let j=0
   for(let i=0;i<=samples;i++){
    const at=x[0]+(x[links]-x[0])*i/samples
    while(j<links-1 && x[j+1]<at)j++
    const f=Math.max(0,Math.min(1,(at-x[j])/(x[j+1]-x[j])))
    data[4*i+offset]=y[j]+f*(y[j+1]-y[j])
    data[4*i+offset+1]=(j+f)/links
   }
  }
  pack(one,0);pack(two,2)
  return {data,ends:[one.x[0],one.x[links],two.x[0],two.x[links]],driver:pose(seconds).driver}
 }
}
