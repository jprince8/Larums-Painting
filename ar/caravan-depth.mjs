import {roadside,encounter,waveCrest} from './roadside.mjs?v=wave1'
// All coordinates in the 1440 by 720 study, y down.
const fragmentShader=`
uniform sampler2D paint,sky,masks,atlas,passInk,verge;
uniform float time,fade,answer,reply,flockX;
uniform vec2 visit;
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
// The shafts and wheel contacts rise towards the rear. Project the
// travelling ground along the same axis, in y-down study coordinates.
float grade(){return .068+.042*look;}
const float tau=6.283185307;
vec2 rot(vec2 d,float a){
 return mat2(cos(a),sin(a),-sin(a),cos(a))*d;
}
float signal(float t){
 return gesture(t,3.8,.17,.035,.26)+.73*gesture(t,4.29,.14,.04,.31)
       +1.08*gesture(t,16.2,.18,.055,.28)+.91*gesture(t,16.72,.14,.03,.32);
}
// Back-project onto three rigid pieces of the original brushwork.
// Only feather the overlap across a narrow band at each joint.
uniform vec4 limb[12];
vec2 unbend(vec2 p,vec2 start,vec2 end,vec2 a,vec2 b){
 vec2 d=end-start,e=b-a;
 vec2 cs=vec2(dot(d,e),d.x*e.y-d.y*e.x)/dot(e,e);
 return a+mat2(cs.x,cs.y,-cs.y,cs.x)*(p-start);
}
vec3 leg(vec3 under,vec2 p,bool fore,bool nearSide){
 int j=(fore?3:0)+(nearSide?0:6);
 vec2 root=limb[j].xy,knee=limb[j].zw;
 vec2 ankle=limb[j+1].xy,foot=limb[j+1].zw;
 vec2 hip=fore?vec2(844,410):vec2(633,381);
 vec2 joint=fore?vec2(885,510):vec2(645,467);
 vec2 fetlock=fore?vec2(882,550):vec2(653,521);
 vec2 heel=fore?vec2(876,643):vec2(673,610);
 vec2 shift=nearSide?vec2(0):fore?vec2(27,-22):vec2(50,-20);
 // Match the planted hoof to the road plane. Keep the leg root on
 // the flank, blending the two projections through the knee and hock.
 float sole=(fore?643.:610.)+shift.y;
 float rootDepth=(fore?-69.:-12.)+(nearSide?0.:49.);
 float track=(fore?-65.:-10.)+(nearSide?0.:48.);
 p.x=art.x*1440.-look*mix(rootDepth,track,smoothstep(431.,sole-34.,p.y));
 vec2 local=p-shift;
 if(abs(local.x-hip.x)>150.)return under;
 vec2 top=unbend(local,root,knee,hip,joint);
 vec2 shin=unbend(local,knee,ankle,joint,fetlock);
 vec2 hoof=unbend(local,ankle,foot,fetlock,heel);
 float k=dot(local-knee,normalize(normalize(knee-root)+normalize(ankle-knee)));
 float f=dot(local-ankle,normalize(normalize(ankle-knee)+normalize(foot-ankle)));
 float radius=fore?19.:9.;
 vec2 q=mix(top,shin,smoothstep(-radius,radius,k));
 q=mix(q,hoof,smoothstep(-9.,9.,f));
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
 vec2 contact=limb[j+2].xy+shift;
 under*=1.-.56*limb[j+2].z*spot(p,contact,vec2(42,11));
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
  // Uncover the dark coat beneath the near arm as it leaves the lap.
  float lifted=smoothstep(0.,.24,reply);
  float oldArm=1.-smoothstep(.81,1.15,length((q-vec2(563,215))/vec2(30,49)));
  alpha*=1.-oldArm*lifted;
  // The far forearm rotates separately about the planted elbow.
  alpha*=1.-smoothstep(608.,617.,q.x)*smoothstep(208.,217.,q.y);
  col=mix(col,texture2D(paint,uv(q)).rgb,alpha);
  vec2 arm=rot(v-vec2(610.,226.-5.*pull),.65*pull)+vec2(610.,226.);
  float sleeve=1.-smoothstep(.75,1.08,length((arm-vec2(632.,224.))/vec2(25.,10.)));
  col=mix(col,texture2D(paint,uv(arm)).rgb,sleeve);
  if(reply>0.){
   // Shoulder, elbow and near grip share the rope solver's joint angles.
   vec2 shoulder=vec2(571,171);
   vec2 elbow=shoulder+rot(vec2(-21,48),-2.18*reply);
   vec2 upper=shoulder+rot(v-shoulder,2.18*reply);
   vec2 fore=vec2(550,219)+rot(v-elbow,1.72*reply);
   vec2 shaft=upper-vec2(571,171)-vec2(-21,48)*clamp(dot(upper-shoulder,vec2(-21,48))/2745.,0.,1.);
   float coat=1.-smoothstep(10.,17.,length(shaft));
   vec2 d=fore-vec2(550,219);
   float cuff=1.-smoothstep(9.,14.,length(d-vec2(34,15)*clamp(dot(d,vec2(34,15))/1381.,0.,1.)));
   col=mix(col,texture2D(paint,uv(upper)).rgb,lifted*coat);
   col=mix(col,texture2D(paint,uv(fore)).rgb,lifted*cuff);
  }
  // End seated figure.
  v=panel;
 }
 col=wheel(col,v,vec2(267,421),vec2(58,151),6.*a);
 float glow=.55*sin(5.*a)+.24*sin(17.*a+.7)+.21*sin(37.*a);
 return col+vec3(.096,.046,.013)*glow*(spot(v,vec2(387,209),vec2(44,49))+
              .68*spot(v,vec2(422,337),vec2(68,66)));
}
vec3 roadInk(float x,float row){
 // Wrapped photographic strips share gutters. Use continuous gradients
 // so the mip level does not jump where the second strip starts.
 vec2 unit=vec2(2./3904.,2./1920.);
 vec2 point=vec2(x,row);
 float second=step(1920.,mod(x,3840.));
 vec2 pos=vec2(mod(x,1920.)+16.,row-360.+8.+480.*second);
 return textureGrad(verge,pos*unit,dFdx(point)*unit,dFdy(point)*unit).rgb;
}
vec3 landscape(vec2 p,float t){
 float skyX=p.x/1440.+t/240.;
 float distanceX=p.x+roadSpeed*(t-5.);
 // The original sunset runs into the earth at a wandering height.
 // Continue the last umber strokes under the moving paint.
 float meander=16.*sin(skyX*18.84956)+9.*sin(skyX*50.26548);
 float y=p.y+meander*smoothstep(336.,490.,p.y);
 float horizon=510.-sqrt((y-510.)*(y-510.)+96.);
 vec3 skyInk=texture2D(sky,vec2(skyX,horizon/720.)).rgb;
 if(y<378.)return skyInk;
 float row=p.y-grade()*(p.x-720.);
 vec3 road=roadInk(distanceX,row);
 return mix(skyInk,road,smoothstep(380.,497.,y));
}
// Trace the air between the collar, the lower jaw and the bit in the
// original study. Apply the contours in each moving part's own coordinates.
float segment(float y,float y0,float y1){
 return clamp((y-y0)/(y1-y0),0.,1.);
}
float chestCover(vec2 q){
 float y=q.y;
 float x=991.-10.*smoothstep(213.,250.,y)
              -20.*segment(y,250.,285.)
              +2.*segment(y,285.,304.)
              +3.*segment(y,304.,342.)
              -10.*segment(y,342.,368.)
              -10.*segment(y,368.,396.)
              -15.*segment(y,396.,420.)
              -25.*segment(y,420.,452.);
 return 1.-smoothstep(x-2.,x+2.,q.x);
}
float jawCover(vec2 q){
 float y=q.y;
 float x=975.+4.*smoothstep(213.,250.,y)
             +10.*segment(y,250.,267.)
             +13.*segment(y,267.,278.)
             +28.*segment(y,278.,304.)
             +2.*segment(y,304.,321.)
             +9.*segment(y,321.,332.);
 float chin=331.-6.*segment(q.x,1045.,1068.)-11.*segment(q.x,1068.,1082.);
 return smoothstep(x-1.8,x+1.8,q.x)*(1.-smoothstep(chin-2.,chin+2.,y));
}
vec3 passing(vec3 under,vec2 p){
 float kind=visit.x,age=visit.y;
 if(kind<0.)return under;
 float speed=kind==1.?roadSpeed-60.:roadSpeed;
 float pathX=(kind==0.?1710.:1550.)-speed*age;
 float base=kind==0.?602.:554.;
 float advance=grade()*(pathX-720.);
 base+=advance;
 // Project about the ground contact. The team overtakes each subject
 // so it recedes towards the left, following the incline of the road.
 float size=1.+.00078*advance;
 // Road disparity at the feet, held rigid up the figure and trunk.
 float contact=mix(base,p.y,smoothstep(-42.,-5.,p.y-base));
 p.x-=look*groundDepth(contact);
 vec2 local=p-vec2(pathX,base);

 float planted=kind==1.?smoothstep(-58.,-9.,local.y):0.;
 // Keep the planted boot travelling exactly at road speed.
 local/=vec2(mix(size,1.,planted),size);
 if(kind==1.)local.y-=grade()*local.x*smoothstep(-70.,-8.,local.y);

 // Seat the root flare on the inclined verge. Only grade the foot
 // of the trunk so the crown stays upright.
 if(kind==0.){
  local.y-=grade()*local.x*smoothstep(-148.,-18.,local.y);
  local*=vec2(.96,.92);
 }
 if(abs(local.x)>398.||local.y< -702.||local.y>16.)return under;
 vec4 dab=texture2D(passInk,(local+vec2(400.,703.))/vec2(800.,720.));

 float span=kind==1.?36.:kind==0.?181.:215.;
 float shadow=spot(local,vec2(0.,2.),vec2(span,9.));
 if(kind==0.){
  shadow=max(shadow,spot(local,vec2(6.,-10.),vec2(158.,24.)));
  float dirt=roadInk(p.x+(time-5.)*roadSpeed,base+local.y).r;
  dab.a*=1.-smoothstep(-18.,4.,local.y+clamp(dirt,0.,.6)*19.);
 }

 under*=1.-.56*shadow;
 return mix(under,dab.rgb*vec3(.85,.84,.9),dab.a);
}
// A single awakening. Light travels over the raised paint on the still
// before it picks up the moving highlights. Study coordinates are y down.
uniform sampler2D original;
uniform vec4 crop;
uniform float opening, motion;
float bell(float x){return exp(-x*x);}
float spark(vec2 d){
 float r=dot(d,d);
 return 1.65*exp(-r*.044)+.51*exp(-r*.0028)+.17*exp(-r*.00039)
  +.8*exp(-d.x*d.x*.0011-d.y*d.y*.53)+.42*exp(-d.y*d.y*.006-d.x*d.x*.74);
}
float rimFire(vec2 p,vec2 hub,vec2 radius,float start){
 vec2 d=(p-hub)/radius;
 float r=length(d);
 float turn=acos(clamp(-d.y/max(.001,r),-1.,1.));
 return bell((time-start-.36*turn-.22*r)/.24)
        *(.58*bell((r-.97)/.11)+.29*bell(r/.88));
}
vec3 awakening(vec2 p,vec3 live){
 vec2 st=crop.xy+art*crop.zw;
 vec3 still=texture2D(original,st).rgb;
 // Start at the amber panel above the wheel. Carry the glow through
 // the roof line and into the spokes on either side of the hub.
 vec2 d=p-vec2(419.,338.);
 float grit=still.r-textureLod(original,st,3.5).r;
 float start=.36+length(d*vec2(1.,.78))*.0053+.21*grit;
 float kindle=bell((time-start)/.39);
 float pane=spot(p,vec2(417,338),vec2(43,54));
 float fire=bell((time-.48)/.32)*spark(d)+pane*.43*bell((time-.86)/.67);
 float rims=rimFire(p,vec2(269,419),vec2(68,159),.93)
           +rimFire(p,vec2(436,514),vec2(65,101),1.18);
 // Let each pulse follow the moving leather from the hand. The
 // leading pulse reaches the bit just as the horse takes the strain.
 float u=clamp((time-1.63)/1.24,0.,1.);
 float f=u*64.;
 int n=min(63,int(f));
 float y=mix(ropes[n].x,ropes[n+1].x,f-float(n));
 vec2 trace=p-vec2(mix(ends.x,ends.y,u),y);
 float thread=smoothstep(1.53,1.74,time)*(1.-smoothstep(2.88,3.18,time));
 float run=thread*(.66*spark(trace)+.24*spot(trace,vec2(0),vec2(56,13)));
 float crest=bell((time-2.55-(p.x-850.)*.0034-(330.-p.y)*.002)/.36)
   *smoothstep(620.,835.,p.x)*(1.-smoothstep(1070.,1200.,p.x));
 float bridle=bell((time-2.93)/.29)*spark(p-vec2(ends.y,ropes[64].x));
 // Reveal the seated figure and reins before the first cue. The
 // wheels and feet stay at rest until the light reaches the bridle.
 float upper=smoothstep(401.,530.,p.x)*(1.-smoothstep(394.,447.,p.y));
 float release=mix(2.84+.12*sin(.008*p.x),1.27,upper)+.08*grit;
 float wake=smoothstep(release-.20,release+.20,time);
 // Leave the road in the original painting until the reins tighten.
 wake=mix(wake,smoothstep(2.86,3.45,time),smoothstep(418.,512.,p.y));
 vec3 base=mix(still,live,wake);
 float peak=max(base.r,max(base.g,base.b));
 float edge=smoothstep(.02,.21,peak);
 float chalk=smoothstep(.1,.72,peak);
 float gold=smoothstep(.04,.39,base.r-base.b);
 float raised=.15*edge+.35*chalk+.33*gold+.34*smoothstep(.02,.2,grit)*(1.-wake);
 float ground=bell((time-3.87-(595.-p.x)*.00155-.004*(p.y-590.))/.41)
              *smoothstep(443.,584.,p.y);
 float skyAge=time-4.4-.0026*abs(p.x-640.)-.002*(360.-p.y);
 float afterglow=bell((skyAge+.16*sin(p.x*.014+p.y*.021))/.58);
 float wave=(kindle*.93+rims*1.65)*(1.-wake)+crest*.97;
 vec3 amber=vec3(1.,.64,.24),ivory=vec3(1.,.91,.68);
 vec3 light=amber*(fire+wave*raised+.07*kindle*edge+ground*raised)
           +ivory*(run+bridle+.29*chalk*wave+.28*ground*chalk)
           +vec3(.87,.45,.25)*afterglow*(.025+.39*raised);
 // Small flecks of lit pastel rise near the travelling light. Each
 // cell owns one drifting speck, with a fixed birth time and lifetime.
 vec2 cell=floor(p/vec2(74,81));
 vec2 hash=fract(sin(vec2(dot(cell,vec2(71.7,19.1)),dot(cell,vec2(8.3,44.9))))*783.43);
 vec2 seed=(cell+.16+.68*hash)*vec2(74,81);
 float age=time-.48-.0046*length((seed-vec2(419,338))*vec2(1.,.85))-.64*hash.y;
 float dust=bell((age-.53)/.31)*smoothstep(.32,.9,hash.x);
 vec2 delta=p-seed-vec2(-6.*age,12.-24.*age);
 light+=ivory*dust*(.76*exp(-dot(delta,delta)/4.)+.13*exp(-dot(delta,delta)/44.));
 float envelope=smoothstep(0.,.23,time)*(1.-smoothstep(5.85,7.,time));
 return base+(1.-base)*min(light,vec3(.98))*envelope;
}
vec3 drawRein(vec3 col,vec2 leather,int i){
 if(leather.x>555. && leather.x<1060. && leather.y>94. && leather.y<470.){
  vec2 span=i==0?ends.xy:ends.zw;
  float u=(leather.x-span.x)/(span.y-span.x);
  if(u<=0. || u>=1.)return col;
  float f=u*64.;
  int index=min(63,int(f));
  vec4 state=mix(ropes[index],ropes[index+1],fract(f));
  vec2 sampleAt=i==0?state.xy:state.zw;
  float d=leather.y-sampleAt.x;
  if(abs(d)>5.)return col;
  vec3 grain=texture2D(atlas,uv(vec2(866.+443.*sampleAt.y,326.+d))).rgb;
  float edge=1.-smoothstep(.58,2.12,abs(d));
  float light=.64+.48*grain.r;
  vec3 leatherPaint=mix(grain,vec3(.49,.345,.235)*light,.43);
  float amount=i==0?.98:.75;
  float ripple=time-(i==0?1.60:2.11)-1.25*u;
  float gleam=opening*bell(ripple/.19);
  leatherPaint+=gleam*vec3(.9,.61,.25);
  col=mix(col,leatherPaint,edge*amount);
  col+=vec3(.17,.09,.035)*gleam*bell(d/3.5);
 }
 return col;
}
void main(){
 vec2 p=art*extent;
 float t=mod(motion,24.),a=t*.261799388;
 float walk=16.*a;
 float bob=3.8*sin(walk*2.-.9)+1.1*sin(walk);
 float road=1.-smoothstep(325.,627.,p.y);
 // Road depths approach the viewer at the hoof contacts.
 vec2 farP=p-vec2(look*groundDepth(p.y),0.);
 vec2 v=coachRay(p);
 vec2 h=horseRay(p);

 vec3 col=landscape(farP,motion);
 #ifdef FRONTAL
 if(visit.x!=2.)col=passing(col,p);
 #else
 if(visit.x!=2.)col=passing(col,p);
 #endif
 // The rooks stay behind the entire team. Project each bird before
 // compositing, so a change in ground slope cannot bend its flight.
 if(visit.x==2.){
  vec2 local=p-vec2(flockX,695.);
  if(abs(local.x)<398. && local.y<16. && local.y> -702.){
   vec4 ink=texture2D(passInk,(local+vec2(400,703))/vec2(800,720));
   col=mix(col,ink.rgb*vec3(.85,.84,.9)*(1.+.38*smoothstep(3.,9.,visit.y)),ink.a);
  }
 }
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
 // A windblown plume escaping under the left lip of the cowl. The opening
 // is high on the canvas, so it trails off to the left before rising.
 // Use the unbounced projection for the plume. Only its first few
 // pixels follow the moving lip. Released smoke drifts in the air.
 vec2 plume=p-vec2(17.*look,0.);
 plume=mix(v,plume,smoothstep(0.,17.,390.-plume.x));
 if(plume.x<404. && plume.y<75.){
  float d=390.-plume.x;
  float u=clamp(d/222.,0.,1.);
  // Keep the first wisp on the cowl, with expanding curls advected
  // independently at 24 units per second. No wagon bob in the trail.
  float phase=4.*a-.044*d;
  float bend=sin(phase)+.47*sin(phase*2.+4.*u);
  float mid=21.-11.*smoothstep(0.,.35,u)+(1.2+7.5*u)*bend;
  float width=4.+14.*u+1.8*sin(phase+.8);
  float vSmoke=plume.y-mid;
  float core=bell(vSmoke/width);
  float drift=bell((vSmoke+6.*sin(phase*1.5)-4.*u)/(width*1.65));
  float curl=bell((vSmoke-5.*cos(phase*2.5)-5.*u)/(width*.58));
  float pigment=texture2D(sky,vec2((plume.x+time*24.)/1440.,(316.+plume.y*2.)/720.)).r;
  float haze=(.59*core+.28*drift+.23*curl)*smoothstep(0.,12.,d)*(1.-smoothstep(.32,1.,u));
  col+=(1.-col)*haze*(.74+.17*cos(phase)+1.1*pigment)*vec3(.36,.33,.32);
 }
 // The off-side strap disappears behind the neck and can reappear below the jaw.
 vec2 leather=vec2(planeX(p.x,vec2(ends.x,4.-.052*(ends.x-594.)),vec2(ends.y,-120)),p.y);
 col=drawRein(col,vec2(planeX(p.x,vec2(647,2),vec2(1031,-94)),p.y),1);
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
   col=leg(col,h,false,false);
   col=leg(col,h,true,false);
  }
  vec2 q=h-vec2(1.6*sin(walk),bob);
  float air=sin(6.*a+.33*sin(2.*a));
  float nod=.55*headDip(t)+.31*sin(2.*walk-.2)-.18*signal(t-.25)-answer;
  float neck=smoothstep(820.,994.,q.x)*(1.-smoothstep(332.,448.,q.y));
  float tilt=.119*nod+.009*air;
  q=vec2(862.,320.)+rot(q-vec2(862.,320.),-neck*tilt);
  q.y-=neck*(5.*nod+1.7*air);
  q.y-=nod*8.*spot(q,vec2(989,389),vec2(36,35));
  float twitch=gesture(t,.33,.16,.08,.35)+gesture(t,8.1,.14,.03,.25)
             +.64*gesture(t,8.53,.14,.03,.32)+gesture(t,18.4,.19,.39,.29);
  q.x+=(10.*twitch+2.*sin(5.*a))*spot(q,vec2(1003,136),vec2(16,21));
  // Carry the hip and shoulder excursions through broad masses of
  // paint, easing towards the saddle and the collar.
  vec2 pelvis=limb[0].xy-vec2(633,381);
  vec2 shoulder=limb[3].xy-vec2(844,410);
  vec2 sway=mix(pelvis,shoulder,smoothstep(668.,820.,h.x));
  float weight=smoothstep(232.,396.,h.y)*(1.-smoothstep(861.,947.,h.x))*smoothstep(518.,596.,h.x);
  q-=weight*(sway-vec2(1.6*sin(walk),bob));
  float f=smoothstep(267.,422.,q.y);
  float lag=t-.24*f;
  float flick=gesture(lag,3.85,.46,.08,.64)-.29*gesture(lag,4.81,.28,.04,.52)
             +.74*gesture(lag,15.1,.67,.16,.82);
  q.x+=f*(17.*flick+8.+8.*sin(walk-2.*f))*spot(q,vec2(571,393),vec2(51,80));
  // Project the chest and head separately so their overlap follows the eye.
  float horse=texture2D(masks,uv(q)).r*chestCover(q);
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
   float alpha=(1.-smoothstep(-2.,0.,edgeDist))*texture2D(masks,uv(face)).r*jawCover(face);
   // Dark return under the off-side blinker, revealed in three-quarter view.
   float returnMask=smoothstep(0.,.75,look)*smoothstep(207.,233.,y)*(1.-smoothstep(280.,300.,y))
      *smoothstep(0.,20.,u)*(1.-smoothstep(.81,.98,u/extentX));
   vec3 shade=texture2D(paint,uv(vec2(1038.-.26*u,y))).rgb;
   col=mix(col,shade,returnMask);
   col=mix(col,texture2D(paint,uv(face)).rgb,alpha);
  }
  if(feet){
   col=leg(col,h,false,true);
   col=leg(col,h,true,true);
  }
 }
 col=drawRein(col,leather,0);
 if(opening>.5 && time<7.)col=awakening(p,col);
 gl_FragColor=vec4(col,fade);
}
`
export async function makeCaravan(T,sources){
 const loader=new T.TextureLoader()
 const [paint,sky,masks,atlas,verge]=await Promise.all((sources?[...sources.slice(0,4),sources[5]]:['./caravan-clean.jpg','./caravan-under.jpg','./caravan-mask.png','./caravan-atlas.jpg','./verge.jpg']).map(async url=>{
  const tex=await loader.loadAsync(sources?url:url+(url.includes("verge")?"?v=paint2":"?v=rig1"))
  tex.flipY=false
  return {value:tex}
 }))
 sky.value.wrapS=verge.value.wrapS=T.RepeatWrapping
 const group=new T.Group()
 const pass=roadside(T,await new T.ImageLoader().loadAsync(sources?sources[4]:'./roadside.png'))
 const uniforms={look:{value:0},passInk:{value:pass.texture},paint,sky,masks,atlas,verge,time:{value:0},fade:{value:1},eye:{value:new T.Vector3(0,0,1.1)}}
 // Use the same still that the viewer saw before pressing play.
 const frame=sources && document.querySelector('#painting img')
 const enable=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches && (!sources||frame||sources[6])
 let original=paint.value
 if(enable){
  if(frame){
   await frame.decode()
   original=await loader.loadAsync(frame.currentSrc||frame.src)
   original.needsUpdate=true
  }else original=await loader.loadAsync(sources?sources[6]:'./caravan.jpg')
  original.flipY=false
 }
 Object.assign(uniforms,{original:{value:original},opening:{value:enable?1:0},motion:{value:0},
  crop:{value:frame?new T.Vector4(200/2400,180/1360,2000/2400,1000/1360):new T.Vector4(0,0,1,1)}})
 const rig=makeReins()
 const limbs=new Float32Array(48)
 uniforms.limb={value:limbs}
 Object.assign(uniforms,{flockX:{value:0},visit:{value:new T.Vector2()},answer:{value:0},reply:{value:0},ropes:{value:null},ends:{value:new T.Vector4()},driver:{value:new T.Vector4()}})
 const material=new T.ShaderMaterial({uniforms,defines:sources?{FRONTAL:1}:{},side:T.DoubleSide,forceSinglePass:true,depthTest:false,transparent:true,depthWrite:false,fragmentShader,
  vertexShader:`varying vec2 art;
  void main(){art=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`})
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material)
 mesh.onBeforeRender=()=>{
  const elapsed=uniforms.time.value
  const [kind,age]=encounter(elapsed)
  uniforms.visit.value.set(kind,age)
  uniforms.flockX.value=pass.update(kind,age,uniforms.look.value)
  stride(elapsed,.068+.042*uniforms.look.value).forEach(({root,knee,ankle,foot,sole,lift},i)=>{
   limbs.set([...root,...knee,...ankle,...foot,...sole,Math.exp(-lift/10),0],12*i)
  })
  uniforms.motion.value=journey(elapsed)
  uniforms.answer.value=response(elapsed)
  const {data,ends,driver,reply}=rig(elapsed)
  uniforms.reply.value=reply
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
  const reveal=uniforms.opening.value?Math.max(0,Math.min(1,(uniforms.time.value-3.47)/1.92)):1
  uniforms.look.value=Math.tanh(2.75*eye.x/eye.z)*reveal*reveal*(3-2*reveal)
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
 return pulse(t,3.8,.17,.035,.26)+.73*pulse(t,4.29,.14,.04,.31)
    +1.08*pulse(t,16.2,.18,.055,.28)+.91*pulse(t,16.72,.14,.03,.32)
}
// Integral of smoothstep velocity. No relative slip between road,
// hooves and wheels. At seven seconds the clocks agree exactly.
export function journey(seconds){
 if(seconds>=7)return seconds
 const u=Math.max(0,(seconds-3)/4)
 return 5+4*u*u*u*(1-.5*u)
}
function cue(t){
 return pulse(t,1.50,.25,.035,.29)+.92*pulse(t,2.06,.22,.05,.34)
}
function response(t){
 return .19*cue(t-.26)+.27*pulse(t,2.59,.39,.07,.57)
}
function pose(seconds){
 const t=(journey(seconds)%24+24)%24,a=t*tau/24,w=16*a
 const bounce=2.6*sin(23*a)+1.3*sin(43*a+.6)+1.1*sin(14*a)
 const pitch=.008*sin(17*a)+.005*cos(31*a)
 // Acknowledge the walker with the near hand. The other grip stays low.
 const [kind,age]=encounter(seconds)
 const reply=kind===1?pulse(age,waveCrest+.34,.53,.32,.69):0
 const quiet=kind===1?pulse(age,waveCrest-1.47,.5,3.03,.53):0
 const pull=tug(t)*(1-quiet)+cue(seconds)
 const lean=.044*sin(w-.88)+.023*sin(5*a)+.027*sin(23*a-1)-.063*(1-quiet)*tug(t+.08)-.105*cue(seconds+.08)+.055*response(seconds)
 const rise=-.7*bounce+1.7*sin(23*a-.91)+1.1*sin(w*2-.45)
 const nod=.055*sin(2*w-1.5)+.034*sin(3*a)+.07*(1-quiet)*tug(t-.18)+.105*cue(seconds-.13)+.078*reply
 function seat(x,y){
  return [375+1.8*sin(w-.4)+(x-375)*cos(pitch)-(y-451)*sin(pitch),
          451+bounce+(x-375)*sin(pitch)+(y-451)*cos(pitch)]
 }
 const lift=2.18*reply,bend=1.72*reply
 const hand=seat(571-21*cos(lift)+48*sin(lift)+34*cos(bend)+15*sin(bend)-9*pull,
                 171+21*sin(lift)+48*cos(lift)-34*sin(bend)+15*cos(bend)-23*pull)
 const elbow=.65*pull
 const other=seat(610+37*cos(elbow)-2*sin(elbow),226-5*pull-37*sin(elbow)-2*cos(elbow))
 const dip=pulse(t,1.5,1.1,.42,1.43)+.55*pulse(t,12.1,.77,.23,1.1)
    +.32*pulse(t,13.7,.47,.06,.72)-.32*pulse(t,18.8,.48,.45,1.27)
 const tilt=.55*dip+.31*sin(2*w-.2)-.18*tug(t-.25)-response(seconds)
 const air=sin(6*a+.33*sin(2*a)),angle=.119*tilt+.009*air
 const bit=[862+171*cos(angle)-(5+5*tilt+1.7*air)*sin(angle)+1.6*sin(w),
  320+171*sin(angle)+(5+5*tilt+1.7*air)*cos(angle)+3.8*sin(w*2-.9)+1.1*sin(w)]
 return {hand,other,bit,reply,driver:[lean,rise,nod,pull]}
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
  for(let k=0;k<36;k++)for(let j=0;j<links;j++){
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
  const {reply,driver}=pose(seconds)
  return {data,reply,ends:[one.x[0],one.x[links],two.x[0],two.x[links]],driver}
 }
}

// Study-space joint chains, timed from the reference walk. The four
// contacts stay a quarter cycle apart, matching the recorded hoofbeats.
export function stride(seconds,grade=.068){
 const cycle=journey(seconds)/1.5
 const opening=ease((seconds-3.12)/.94)
 return Array.from({length:4},(_,i)=>{
  const fore=i%2===1,far=i>=2
  const phase=(cycle+(fore?.5:.75)+(far?.5:0))%1
  const stance=.63,s=Math.max(0,(phase-stance)/(1-stance))
  // During stance the sole travels exactly 120 units/s with the road.
  const step=180*(stance*.5-phase+ease(s))
  const arch=sin(Math.PI*s)**2
  const roll=arch*(1+.64*cos(Math.PI*s))
  const x=fore?856:632,y=fore?643:610
  // The nearer forefoot is already partway through its swing in the
  // still. Pick it up from that painted position during the reveal.
  const pick=i===1?1-opening:0
  const sole=[x+step+(20-step)*pick,y+step*grade*(1-pick)]
  // Roll from heel to toe as the body travels over the support.
  // Keep the feathered foot in line with the loaded foreleg.
  const bearing=fore?Math.atan2(-6,93)-Math.asin((2+.77*step)/241):.15-.00325*step
  const toe=bearing*(1-pick)+(fore?.29:.24)*roll*opening
  const lift=(fore?19:27)*arch*opening
  const foot=[sole[0],sole[1]-lift]
  // Recover the ankle from the rotating hoof rather than scaling the
  // feathering to reach the road.
  const bx=fore?-6:20,by=fore?93:89
  const ankle=[foot[0]-bx*cos(toe)+by*sin(toe),foot[1]-bx*sin(toe)-by*cos(toe)]
  const a=fore?Math.hypot(41,100):Math.hypot(12,86)
  const b=fore?Math.hypot(-3,40):Math.hypot(8,54)
  const hx=(fore?854:633)+.23*step+(fore?10:7)*arch
  // Near full extension through support. Allow the shoulder and pelvis
  // to rise and fall with the arc of each load-bearing leg.
  const dx=ankle[0]-hx
  const reach=a+b-(fore?.007:2.8)
  const low=ankle[1]-Math.sqrt(Math.max(0,reach*reach-dx*dx))
  // Ease out of extension continuously. The pelvis rides higher
  // during recovery and falls as the leading hoof takes the load.
  const carry=(fore?405:379)+grade*step+step*step*.0013
  const gap=carry-low
  const slack=.5*(gap+Math.hypot(gap,1.2))
  // Share the swing between the shoulder and knee. Limit shortening
  // smoothly so the short lower segment never folds to a sharp angle.
  const hy=low+(fore?10*Math.tanh(slack*arch*opening/10):slack)
  const dy=ankle[1]-hy,len=Math.hypot(dx,dy)
  const along=(a*a-b*b+len*len)/(2*len)
  const across=(fore?1:-1)*Math.sqrt(Math.max(0,a*a-along*along))
  const knee=[hx+(dx*along+dy*across)/len,hy+(dy*along-dx*across)/len]
  return {phase,root:[hx,hy],knee,ankle,foot,sole,lift}
 })
}
