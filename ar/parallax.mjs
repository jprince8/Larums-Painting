import {addOpening} from './awakening.mjs?v=glow1'
import {breachAge} from './timing.mjs?v=two120'
import {whaleFrames} from './whale-frames.mjs'
import {fleetClock} from './fleet-clock.mjs?v=auto1'
import * as T from 'three'
import {eyeFromPose,vertex,riverDepth,seaDepth,reference,birchDepth,bankMargin} from './relief.mjs?v=banks1'

// Project the 3D scene through the stationary opening, then through
// the measured frame homography supplied by frameAssist. Keep both
// homogeneous divisors for correct texture interpolation at oblique angles.
const vert=`
uniform vec3 eye, motion;
uniform vec2 pivot;
varying vec2 paintUV;
varying vec3 opening;
void main(){
 vec3 p=position;
 #ifdef BOAT
 vec2 r=p.xy-pivot;
 float c=cos(motion.z),s=sin(motion.z);
 p.xy=pivot+mat2(c,-s,s,c)*r+motion.xy;
 #endif
 paintUV=uv;
 float w=eye.z-p.z;
 opening=vec3((p.xy*eye.z-eye.xy*p.z)*vec2(1.,1.5),w);
 #ifdef TREES
 // The woodland continues beyond the sides only. Ease the vertical
 // displacement into the top and bottom without bending the trunks.
 float edge=min(uv.y,1.-uv.y);
 opening.y=mix((uv.y-.5)*w,opening.y,smoothstep(0.,.24,edge));
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*vec4(opening.xy,0.,w);
}`
const frag=`
uniform sampler2D image,plate,stays,banks,landscape;
uniform float fade,seconds;
varying vec2 paintUV;
varying vec3 opening;
#if defined(RIVER) && !defined(TREES)
uniform sampler2D grain;
float noiseAt(vec2 p){
 vec2 a=fract(p);
 return textureLod(grain,(floor(p)+a*a*(3.-2.*a)+.5)/256.,0.).r;
}
// The original Autumn Water drift, extended across the entire opening.
// Generate the billows in canvas coordinates so every gap in the moving
// canopy reveals the same sky, even outside the photographed clearing.
vec3 clouds(vec2 p,float t){
 vec2 q=p-vec2(7.4,-.65)*t;
 float broad=noiseAt(q/vec2(78.,49.));
 float billow=noiseAt((q+vec2(1.25*t,17.*broad))/vec2(35.,27.));
 float fringe=noiseAt((q+vec2(0.,8.*billow))/vec2(12.,9.));
 float wisp=noiseAt((q+vec2(6.*fringe,4.*billow))/vec2(5.,4.));
 float cover=smoothstep(.30,.74,.48*broad+.31*billow+.15*fringe+.06*wisp);
 float haze=noiseAt((p-vec2(3.1,.2)*t)/vec2(49.,31.));
 float height=smoothstep(0.,260.,p.y);
 vec3 blue=mix(vec3(.46,.68,.80),vec3(.74,.85,.91),height);
 vec3 white=mix(vec3(.88,.95,.99),vec3(.96,.97,.97),height);
 // The fine brush texture stays on the canvas as the cloud mass drifts.
 vec2 stroke=p+vec2(.65*p.y+9.*sin(.05*p.y+.02*p.x),0.);
 float flecks=noiseAt(stroke/vec2(2.,3.))-.5;
 return mix(blue,white,cover)*(.956+.088*haze)+.034*flecks;
}
#endif
void main(){
 if(max(abs(opening.x),abs(opening.y))>.5*opening.z)discard;
 // Continue the painted texture just beyond the camera's original crop.
 vec2 st=1.-abs(1.-abs(paintUV));
 #ifdef OCEAN
 // Keep the outer bevel of the photographed canvas beyond the aperture.
 st.x+=.017*(1.-smoothstep(0.,.14,st.x))-.017*smoothstep(.86,1.,st.x);
 #endif
 vec4 color=texture2D(image,st);
 #ifdef WHALE
 vec2 flow=vec2(st.x,st.y+.15*seconds);
 float foam=sin(flow.y*153.+5.*cos(flow.x*167.));
 float wet=smoothstep(65.2,65.8,seconds)*(1.-smoothstep(68.,71.,seconds));
 color.rgb=mix(color.rgb,vec3(.81,.57,.39),.095);
 color.rgb+=.035*wet*foam;
 color.a*=.98-.36*wet*(1.-smoothstep(.13,.25,st.y));
 #endif
 #ifdef RIVER
 vec4 hidden=texture2D(plate,st);
 vec2 p=vec2(st.x,1.-st.y)*vec2(900.,600.);
 // Continue the sky behind the low branch just left of the tallest pine.
 float pine=smoothstep(567.,596.,p.x);
 float crown=1.-mix(smoothstep(245.,269.,p.y),
                    smoothstep(225.-17.*pine,236.-20.*pine,p.y),smoothstep(458.,544.,p.x));
 #ifdef TREES
 float edge=(1.-smoothstep(686.,733.,p.x));
 crown=max(crown,smoothstep(555.,605.,p.x)*(1.-smoothstep(246.,264.,p.y)));
 // Average subpixel twigs before keying them against the sky. Otherwise
 // a slight pan can flip a single sample from opaque to transparent.
 vec2 dx=.25*dFdx(st),dy=.25*dFdy(st);
 if(crown*edge>0.){
  color=.25*(textureLod(image,st-dx-dy,0.)+textureLod(image,st+dx-dy,0.)
            +textureLod(image,st-dx+dy,0.)+textureLod(image,st+dx+dy,0.));
 }
 float leaf=1.-smoothstep(.55,.87,color.b+.55*(color.b-color.r));
 // Pale bark stays solid. Open even the small blue gaps between west trunks.
 float westSky=smoothstep(.40,.58,color.b)*smoothstep(.025,.083,color.b-color.r);
 leaf=mix(1.-westSky,leaf,smoothstep(177.,217.,p.x));
 color.a=hidden.a*mix(1.,leaf,crown*edge);
 // Two registered 304 x 824 strips extend the woods. Use signed
 // coordinates outside the opening to avoid mirroring the live birches.
 float x=paintUV.x*900.;
 float inset=min(x,900.-x);
 if(inset<23.){
  float y=p.y;
  float west=200.+.036*y+1.33*x;
  float east=424.+.012*y+1.33*(x-900.);
  vec2 atlas=vec2(mix(west,east,step(450.,x)),824.-1.345*y-1.);
  vec3 wood=textureLod(banks,atlas/vec2(608.,824.),0.).rgb;
  wood=mix(wood,vec3(dot(wood,vec3(.3,.6,.1))),.14);
  wood=mix(wood,vec3(.46,.52,.67),.08);
  float blend=1.-smoothstep(0.,22.,inset);
  float shore=1.-smoothstep(548.,559.,y);
  float opacity=mix(shore,1.,step(450.,x));
  // The extended bank includes the first sliver of open sky.
  float blue=smoothstep(.4,.58,wood.b)*smoothstep(.025,.083,wood.b-wood.r);
  opacity*=1.-blue*crown*(1.-step(450.,x));
  color=mix(color,vec4(wood,opacity),blend);
 }
 // The bank meshes overlap. Only the west bank owns the upper left twigs.
 #ifdef EAST
 if(p.x<450. && p.y<300.)discard;
 #endif
 #else
 #ifdef LANDING
 // Redraw just the firs on descent, using the valley mesh's own UVs.
 // Keep the sky open around individual needles.
 if(p.y<198. || p.y>355. || p.x<510. || p.x>692.)discard;
 #endif
 // Keep the base of the existing pine stand connected to its crowns.
 // Elsewhere, uncover the extended hillside and rocks behind the trees.
 float firs=smoothstep(466.,548.,p.x)*(1.-smoothstep(315.,368.,p.y));
 vec3 slope=mix(texture2D(landscape,st).rgb,hidden.rgb,firs);
 vec3 terrain=mix(color.rgb,slope,hidden.a);
 if(p.y<273. && p.x<770.){
  // Match the three-second lead-in and the end of the film's minute loop.
  vec3 sky=clouds(p,seconds+3.);
  if(seconds>57.)sky=mix(sky,clouds(p,seconds-57.),smoothstep(57.15,59.85,seconds));
  // Keep the bird silhouettes and the ridge from the original animation.
  float openingLeft=mix(354.,315.,smoothstep(150.,217.,p.y));
  float clearing=smoothstep(openingLeft,openingLeft+16.,p.x)*(1.-smoothstep(507.,526.,p.x));
  float bird=clearing*(1.-smoothstep(.58,.81,color.b));
  sky=mix(sky,color.rgb,bird);
  float ridge=245.+.10*abs(p.x-415.);
  float mist=smoothstep(ridge-61.,ridge,p.y+7.*sin(.045*p.x+.023*p.y));
  // Remove the old ochre twig above the pines as its live counterpart
  // moves away. Keep the dark green needles against the moving clouds.
  float east=smoothstep(511.,552.,p.x);
  float needles=(1.-smoothstep(.23,.54,terrain.b))*smoothstep(-.09,.015,terrain.g-terrain.r);
  needles*=smoothstep(578.,592.,p.x)+
           (1.-smoothstep(578.,592.,p.x))*smoothstep(235.,245.,p.y);
  float clearingSky=(1.-smoothstep(234.,257.,p.y))*(1.-smoothstep(206.,218.,p.y)*needles);
  color.rgb=mix(terrain,sky,mix(crown*(1.-mist),clearingSky,east));
 }else if(p.x<315. && p.y>468.){
  // Carry moving water just under the rim of the near ochre rocks.
  float shore=p.y-(558.-.13*p.x-.00029*p.x*p.x);
  float ripple=smoothstep(-23.,-7.,shore)*(1.-smoothstep(2.,15.,shore));
  ripple*=1.-smoothstep(248.,310.,p.x);
  vec3 water=textureLod(image,st+vec2(.037,-.046),0.).rgb;
  color.rgb=mix(terrain,water,ripple);
 }else color.rgb=terrain;
 #ifdef LANDING
 float margin=p.x-(550.-.34*(p.y-270.));
 float needlesMask=1.-smoothstep(.29,.53,color.b);
 color.a*=smoothstep(-7.,3.,margin)*max(needlesMask,smoothstep(266.,283.,p.y));
 #endif
 #endif
 #endif
 #ifdef BOAT
 vec2 q=vec2(st.x,1.-st.y)*vec2(1500.,1000.);
 #ifdef REAR
 q=vec2(950.,150.)+q*vec2(.3,.59);
 #endif
 #ifndef TENDER
 // Flutter only the unrestrained cloth, keeping stays and mast fixed.
 float cloth=texture2D(stays,vec2(q.x/1500.,1.-q.y/1000.)).r;
 float wind=sin(.09*q.x+.025*q.y-seconds*6.9+sin(.03*q.y));
 float fill=cloth*wind*(1.-smoothstep(450.,720.,q.y));
 #ifdef REAR
 color=texture2D(image,st+vec2(.005,.002)*fill);
 #else
 color=texture2D(image,st+vec2(.0016,.0012)*fill);
 #endif
 color.rgb*=1.+.045*fill;
 #endif
 color.a*=1.-smoothstep(WATERLINE-1.,WATERLINE+2.,q.y);
 #endif
 gl_FragColor=vec4(color.rgb,color.a*fade);
}`
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function mesh(root,name,box,columns,rows,depth,uniforms,defines,tex=box){
 const [x,y,w,h]=box
 const g=new T.PlaneGeometry(1,1,columns,rows)
 const {position,uv}=g.attributes
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i), v=1-uv.getY(i)
  const a=x+u*w,b=y+v*h
  position.setXYZ(i,...vertex(a,b,depth(a,b)))
  uv.setXY(i,tex[0]+u*tex[2],1-tex[1]-v*tex[3])
 }
 const material=new T.ShaderMaterial({uniforms,defines,vertexShader:vert,fragmentShader:frag,
  side:T.DoubleSide,depthWrite:false,depthTest:false,transparent:true,forceSinglePass:true})
 const part=new T.Mesh(g,material)
 part.name=name
 part.frustumCulled=false
 part.renderOrder=root.children.length
 root.add(part)
 return part
}
const sceneBox=[-.095,0,1.19,1]
// Round the edge of the relief back to the opening to avoid repeating
// foreground branches or boats at the edge of an oblique view.
const rim=(u,v,pad)=>clamp(Math.min(u,1-u,v*.67,(1-v)*.67)/pad,0,1)
function valley(root,uniforms,[hidden,banks,landscape]){
 // Use the gallery's noise seed and interpolation for the moving sky.
 let seed=7351
 const data=Uint8Array.from({length:256*256},()=>((seed=Math.imul(seed,1664525)+1013904223)>>>24))
 const grain=new T.DataTexture(data,256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.minFilter=grain.magFilter=T.LinearFilter
 grain.needsUpdate=true
 const field={...uniforms,plate:{value:hidden},grain:{value:grain},
  banks:{value:banks},landscape:{value:landscape}}
 const ridge=mesh(root,'Ridge, meadow and stepped river',sceneBox,110,155,
  (x,y)=>{
   // The near pines and rocky slopes are in front of the ridge. Walk the
   // underlying terrain forward to their roots before the foreground cut.
   const descent=clamp((y-.33)/.12,0,1)*clamp((.74-y)/.13,0,1)
   const bank=clamp((Math.abs(x-.47)-.14)/.115,0,1)
   const depth=riverDepth(x*900,y*600)
   return clamp(Math.min(y,1-y)/.125,0,1)*(depth-(depth-.023)*descent*bank)
  },field,{RIVER:1})
 const pines=new T.Mesh(ridge.geometry,new T.ShaderMaterial({
  uniforms:field,defines:{RIVER:1,LANDING:1},vertexShader:vert,fragmentShader:frag,
  side:T.DoubleSide,depthWrite:false,depthTest:false,transparent:true,forceSinglePass:true}))
 pines.name='Firs in front of the returning plane'
 pines.layers.set(2)
 pines.frustumCulled=false
 root.add(pines)
 // Separate sculpted banks. The bowed crowns and rounded birches
 // occlude the extended valley plate, including through gaps in the leaves.
 for(const left of [true,false]){
  const box=left?[-bankMargin,0,.43+bankMargin,1]:[.35,0,.65+bankMargin,1]
  const bank=mesh(root,left?'West birches':'East birches',box,120,100,
   (u,v)=>birchDepth(u,v,left),field,{RIVER:1,TREES:1,EAST:!left})
  bank.layers.set(1)
 }
}
// Sample the travelling crest in water.frag at each moving hull. The
// heave peaks under the keel. The approaching end lifts first, then the
// far end, followed by a damped return at the boat's own roll period.
function hullResponse(t,x,y,period,lift,tilt){
 const breachStretch=2.27
 const life=breachAge(t)/breachStretch-2.38;
 if(life<0||life>8)return [0,0];
 const dx=(x+10)/4.25-177-6*life;
 const dy=(y-882)/4.25-1;
 const distance=Math.hypot(.32*dx,1.42*dy);
 const edge=distance-20-14*life;
 const speed=14+6*.32*.32*dx/Math.max(.001,distance);
 const phase=-edge/speed*breachStretch;
 if(phase< -1.7||phase>8)return [0,0];
 const ramp=Math.min(1,Math.max(0,(phase+1.7)/1.7));
 const fade=phase<0?ramp*ramp*(3-2*ramp):Math.exp(-.39*phase);
 const onset=Math.min(1,Math.max(0,(life-.28)/.42));
 const settle=Math.min(1,(8-phase)/2)*onset*onset*(3-2*onset);
 const angle=2*Math.PI*phase/period;
 return [-lift*fade*settle*Math.cos(angle),-Math.sign(dx)*tilt*fade*settle*Math.sin(angle)];
}

function fleet(root,uniforms,[ships,second,stays]){
 const film=uniforms.image.value.image
 const clock=fleetClock()
 mesh(root,'Open water and horizon',[0,0,1,1],90,100,(u,v)=>rim(u,v,.17)*seaDepth(1500*u,1000*v),uniforms,{OCEAN:1})
 const motions=[]
 function boat(name,box,cx,cy,period,lift,tilt,flags){
  const d=seaDepth(cx,cy),factor=1+d/reference
  const pivot=new T.Vector2((cx/1500-.5)*factor,(.5-cy/1000)*2/3*factor)
  const motion=new T.Vector3()
  // Shell depth across the hull, with a shallow camber between the spars.
  const depth=(u,v)=>{
   const x=u*1500,y=v*1000
   const hull=Math.max(0,1-((x-cx)/(flags.TENDER?89:176))**2-((y-cy+29)/37)**2)
   const sail=Math.max(0,1-((x-(flags.REAR?1174:917))/66)**2)
   return d-.006*Math.sqrt(hull)-.004*sail*clamp((cy-y-90)/70,0,1)
  }
  mesh(root,name,box,60,72,depth,{...uniforms,image:{value:flags.REAR?second:ships},
   stays:{value:stays},pivot:{value:pivot},motion:{value:motion}},
   {BOAT:1,...flags,WATERLINE:cy.toFixed(1)},flags.REAR?[0,0,1,1]:box)
  motions.push((t,x,y,r,release)=>{
   const [heave,pitch]=hullResponse(t,cx+x*release,cy,period,lift,tilt)
   motion.set((x*release)*factor/1500,-(y*release+heave)*factor/1500,r*release+pitch)
  })
 }
 boat('Rear junk',[950/1500,.15,.3,.59],1180,726,3.58,6,.028,{REAR:1})
 boat('Lead junk',[.42,.14,.35,.68],905,788,3.85,8,.034,{})
 boat('Tender',[.15,.43,.21,.42],391,816,2.78,11,.059,{TENDER:1})
 const [rear,lead,tender]=motions,s=Math.sin
 function update(time){
  const t=clock.advance(time,film.seeking)
  uniforms.seconds.value=t
  const u=clamp((t-4.5)/4.5,0,1),release=u*u*(3-2*u)
  const follow=-15*s(.19*t)-9*s(.087*t)
  lead(time,follow,2.5*s(1.51*t)+.82*s(2.32*t),.008*s(1.51*t+.8)+.003*s(2.32*t),release)
  rear(time,follow-16+15*s(.235*t)-6*s(.081*t),2.2*s(1.57*t+1.1)+.9*s(2.41*t),.007*s(1.57*t+1.9)+.002*s(2.42*t),release)
  tender(time,follow-24*s(.204*t),3.2*s(1.83*t+2)+1.15*s(2.79*t),.016*s(1.83*t+.32)+.006*s(2.79*t),release)
 }
 return update
}

// Resolve the curved body and its self-occlusion from the tracked eye
// before compositing the spray at the same waterline as the reflection.
async function breachLayer(root,uniforms){
 const loader=new T.ImageLoader()
 const [{whalePainter},hide,paint]=await Promise.all([
  import('./whale.mjs?v=async1'),loader.loadAsync('./humpback.webp'),loader.loadAsync('./evening.jpg')
 ])
 const sheet=document.createElement('canvas')
 sheet.width=720;sheet.height=432
 const {renderSheet}=whalePainter(sheet,paint,hide)
 const draw=whaleFrames(sheet,paint,hide,renderSheet,new URL('./whale-worker.mjs',import.meta.url))
 const image=new T.CanvasTexture(sheet)
 image.generateMipmaps=false
 image.minFilter=T.LinearFilter
 const box=[-10/1500,(882-180*4.25)/1000,360*4.25/1500,216*4.25/1000]
 const layer=mesh(root,'Breaching humpback',box,1,1,()=>seaDepth(750,882),
  {...uniforms,image:{value:image}},{WHALE:1},[0,0,1,1])
 return seconds=>{
  const age=breachAge(seconds)/2.27
  layer.visible=age>-.25&&age<5.7
  if(!layer.visible)return
  const eye=uniforms.eye.value
  if(draw(age,{x:eye.x/eye.z,y:eye.y/eye.z}))image.needsUpdate=true
 }
}

export async function makeRelief(evening,texture){
 const group=new T.Group()
 const loader=new T.TextureLoader()
 const assets=await Promise.all((evening?['ships','second','stays']:['underpaint','banks','valley']).map(name=>
  loader.loadAsync(new URL(name+'.webp',import.meta.url).href)))
 const eye=new T.Vector3(0,0,reference)
 const uniforms={eye:{value:eye},seconds:{value:0},image:{value:texture},fade:{value:0}}
 const animate=evening?fleet(group,uniforms,assets):valley(group,uniforms,assets)
 const whale=evening?await breachLayer(group,uniforms):null
 let opening=await addOpening(group,evening,uniforms.fade)
 let last=0
 function update(plane,now,opacity){
  const pose=eyeFromPose(T,plane)
  if(pose){
   const dt=now-last
   eye.lerp(pose,dt>400?1:1-Math.exp(-dt/95))
   last=now
  }
  const t=evening?texture.image.currentTime:texture.image.currentTime%60
  uniforms.seconds.value=t
  if(opening){opening(t);if(t>=7)opening=null}
  uniforms.fade.value=opacity
  animate?.(t)
  whale?.(t,now)
 }
 return {group,update,eye}
}
