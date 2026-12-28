import * as T from 'three';
// Painted coordinates, optical depth and bank. The curve is interpolated
// in world space so the wheels, wings and nose share the same perspective.
// Equal two-second intervals. The broad turn banks through the gap by
// the east birches. The central crown briefly hides the return flight.
const route=[
 [-165,223,165,0],[-48,238,152,0],[81,234,141,0],
 [225,229,133,0],[378,227,129,-.04],[505,228,133,-.12],
 [592,231,144,-.22],[639,232,161,-.30],[657,237,182,-.32],
 [646,251,205,-.29],[611,275,227,-.22],[555,294,247,-.15],
 [497,311,265,-.08],[439,324,279,-.035],[368,331,289,0],
 [301,341,295,0],[243,350,298,0],[201,357,299,0],
 [179,357,299,0],[172,357,299,0]
];
export const entry=2.4,leadIn=10;
export const duration=2*(route.length-1);
const points=route.map(([x,y,d])=>new T.Vector3((x-450)*d/820,3.6+(300-y)*d/820,-d));
const curve=new T.CatmullRomCurve3(points,false,'catmullrom');
export function pose(t){
 const q=T.MathUtils.clamp(t/duration,0,1);
 const i=Math.min(route.length-2,Math.floor(q*(route.length-1)));
 const p=curve.getPoint(q),v=curve.getTangent(q);
 if(t>=34){p.y=points.at(-1).y;p.z=-299;v.set(-1,0,0)}
 return {p,v,bank:T.MathUtils.lerp(route[i][3],route[i+1][3],q*(route.length-1)-i)};
}

// Traced upper edge of the far row, from the west bank to the central birch.
const crowns=[[200,282],[268,314],[284,332],[301,327],[309,325],[322,329],
 [330,339],[342,344],[351,337],[363,335],[377,330],[389,333],[402,340],
 [408,337],[410,329],[415,326],[422,325],[425,316],[429,316],[435,314],
 [439,314],[443,315],[448,320],[450,323],[456,321],[463,323],
 [467,326],[470,329],[474,336],[476,341],[540,344]];
function skyline(x){
 const i=crowns.findIndex(([a])=>a>x);
 if(i===0)return 282;
 if(i<0)return 600;
 const [a,h]=crowns[i-1],[b,k]=crowns[i];
 return T.MathUtils.lerp(h,k,(x-a)/(b-a));
}

export function flight(renderer,oilMap,opening,eye){
 const camera=new T.PerspectiveCamera(2*Math.atan(300/820)*180/Math.PI,1.5,.15,2400);
 camera.position.y=3.6;
 const stage=new T.Scene(),car=new T.Group();
 stage.add(car);
 // Sample the finished frame so the occlusion follows wind and fine twigs.
 const origin=new T.Vector2(),centre=new T.Vector3()
 const frame={value:null},returning={value:false};
 const ridge=new T.DataTexture(Float32Array.from({length:900},(_,x)=>skyline(x)),900,1,T.RedFormat,T.FloatType);
 ridge.needsUpdate=true;
 const localFromWorld=new T.Matrix4();
 const paint=new T.ShaderMaterial({
  uniforms:{frame,origin:{value:origin},returning,localFromWorld:{value:localFromWorld},oils:{value:oilMap},
   opening:{value:opening},eye:{value:eye},ridge:{value:ridge}},
  vertexShader:`varying vec4 clip; varying vec3 n,modelPoint; varying vec2 aperture;
   uniform mat4 localFromWorld,opening;
   uniform vec3 eye;
   void main(){n=normalMatrix*normal;
    modelPoint=(localFromWorld*modelMatrix*vec4(position,1.)).xyz;
    clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
    // Fly between the trees and the distant ridge in the same tracked
    // opening as the river. The reference eye keeps Original flat.
    float d=mix(.043,.06,smoothstep(130.,300.,clip.w));
    vec2 base=.5*clip.xy/clip.w;
    aperture=(base*(1.+d/1.1)*eye.z+eye.xy*vec2(1.,1.5)*d)/(eye.z+d);
    gl_Position=opening*vec4(aperture,0.,1.);
    gl_Position.z=gl_Position.w*clip.w/500.;
   }`,
  fragmentShader:`uniform sampler2D frame,ridge,oils; uniform vec2 origin;
   varying vec2 aperture;
   uniform bool returning;
   varying vec4 clip; varying vec3 n,modelPoint;
   void main(){
    vec2 uv=.5+.5*clip.xy/clip.w;
    if(max(abs(aperture.x),abs(aperture.y))>.5)discard;
    vec3 bg=texelFetch(frame,clamp(ivec2(gl_FragCoord.xy-origin),ivec2(0),textureSize(frame,0)-1),0).rgb;
    float x=uv.x*900.,y=(1.-uv.y)*600.;
    float tooth=texture2D(oils,uv*vec2(.7,.9)).r-.5;
    if(returning && x<622.){
     // Follow the ragged west edge of the firs against the mountain.
     float edge=550.-.34*(y-270.)+tooth*5.;
     if(x>edge+12. || (x>edge-5. && bg.b<.39))discard;
     // The snow shows through the birch tips. Keep it behind the car.
     bool snow=x>407. && x<474. && y<326. && bg.b>.53 && bg.b>bg.r-.035;
     if(!snow && y>=texture2D(ridge,vec2(uv.x,.5)).r+tooth*1.6)discard;
    }else if(returning || x<539. || x>635.){
     // Outbound, the car passes in front of both firs.
     // Blue sky between warm leaves. Keep the pale bark opaque too.
     if(bg.b<.49 || bg.b-bg.r<.048 ||
        abs(x-43.)<16. || abs(x-120.)<27. ||
        abs(x-734.)<26. || abs(x-834.)<18.) discard;
    }
    float wash=.16+.15*smoothstep(135.,300.,clip.w);
    vec3 ink=vec3(.208,.181,.202)+.026*floor(1.7*normalize(n).y+tooth)+.04*tooth;
    vec2 uvPaint=.25+vec2(modelPoint.x*.057+.011*modelPoint.z,modelPoint.y*.107+.014*modelPoint.z);
    vec3 oil=texture2D(oils,clamp(uvPaint,.018,.48)+vec2(.5,0.),-1.).rgb;
    ink=mix(ink,oil,.38);
    // Outbound haze is sky light. Sampling the fir through the body
    // would make the silhouette look translucent at the crossing.
    vec3 haze=returning?bg:vec3(.67,.76,.81);
    gl_FragColor=vec4(mix(ink,haze,wash),1.);
   }`
 });
 function part(g,x,y,z){
  const m=new T.Mesh(g,paint);car.add(m);m.position.set(x,y,z);return m;
 }
 function oval(x,y,z,l,h,w){
  part(new T.SphereGeometry(1,16,10),x,y,z).scale.set(l,h,w);
 }
 function profile(width,outline){
  const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
  part(new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false}),0,0,-width/2);
 }
 // Tapered tail boom, swept fin and visor with an open windscreen.
 profile(1.26,[[-3,.38],[-.65,.46],[1.83,.19],[1.92,-.39],[1.51,-.56],[-.3,-.48]]);
 profile(.13,[[-3,.35],[-3,1.55],[-2.57,1.53],[-2.05,.36]]);
 profile(1.17,[[-1.6,.32],[-.7,.75],[.16,.87],[.7,.84],[.68,.22]]);
 oval(.11,.84,0,1.04,.091,.72);
 oval(-2.7,.39,0,.41,.058,1.41);
 for(const s of [-1,1]){
  part(new T.BoxGeometry(.055,.62,.055),1.12,.55,s*.55).rotation.z=.28;
  oval(.62,-.39,s*1.96,.78,.078,2.12);
  part(new T.BoxGeometry(.09,.49,.09),.66,-.66,s*.94);
  oval(.66,-.99,s*.94,.34,.35,.146);
 }
 oval(1.97,-.11,0,.17,.16,.16);
 return t=>{
  const {p,v,bank}=pose(t);
  car.position.copy(p);
  car.rotation.set(bank,-Math.atan2(v.z,v.x),Math.asin(v.y),'YZX');
  car.updateMatrixWorld();localFromWorld.copy(car.matrixWorld).invert();
  returning.value=t>16;
  // Project the aircraft centre through the same opening as the vertex
  // shader. Only the branches in this neighbourhood can occlude it.
  camera.updateMatrixWorld()
  centre.copy(p).project(camera)
  const d=.043+.017*T.MathUtils.smoothstep(-p.z,130,300)
  const scale=.5*(1+d/1.1)*eye.z/(eye.z+d)
  centre.set(centre.x*scale+eye.x*d/(eye.z+d),centre.y*scale+1.5*eye.y*d/(eye.z+d),0)
  centre.applyMatrix4(opening)
  const {width:w,height:h}=renderer.domElement
  const size=Math.max(256,Math.ceil(Math.max(w,h)/4))
  const width=Math.min(w,size),height=Math.min(h,size)
  if(frame.value?.image.width!==width||frame.value.image.height!==height){
   frame.value?.dispose()
   frame.value=new T.FramebufferTexture(width,height)
  }
  const x=(centre.x+1)*w/2,y=(centre.y+1)*h/2
  origin.set(T.MathUtils.clamp(Math.round(x-width/2),0,w-width),
             T.MathUtils.clamp(Math.round(y-height/2),0,h-height))
  renderer.copyFramebufferToTexture(origin,frame.value)
  renderer.render(stage,camera);
 };
}
