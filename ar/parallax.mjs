import * as T from 'three'
import {eyeFromPose,vertex,riverDepth,seaDepth,reference} from './relief.mjs'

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
 gl_Position=projectionMatrix*modelViewMatrix*vec4(opening.xy,0.,w);
}`
const frag=`
uniform sampler2D image,plate,stays,cloudPaint;
uniform float fade,seconds;
varying vec2 paintUV;
varying vec3 opening;
void main(){
 if(max(abs(opening.x),abs(opening.y))>.5*opening.z)discard;
 // Continue the painted texture just beyond the camera's original crop.
 vec2 st=1.-abs(1.-abs(paintUV));
 #ifdef OCEAN
 // Keep the outer bevel of the photographed canvas beyond the aperture.
 st.x+=.017*(1.-smoothstep(0.,.14,st.x))-.017*smoothstep(.86,1.,st.x);
 #endif
 vec4 color=texture2D(image,st);
 #ifdef RIVER
 vec4 hidden=texture2D(plate,st);
 vec2 p=vec2(st.x,1.-st.y)*vec2(900.,600.);
 // Continue the sky behind the low branch just left of the tallest pine.
 float pine=smoothstep(567.,596.,p.x);
 float crown=1.-mix(smoothstep(245.,269.,p.y),
                    smoothstep(225.-17.*pine,236.-20.*pine,p.y),step(450.,p.x));
 #ifdef TREES
 float edge=smoothstep(149.,215.,p.x)*(1.-smoothstep(626.,685.,p.x));
 // Average subpixel twigs before keying them against the sky. Otherwise
 // a slight pan can flip a single sample from opaque to transparent.
 vec2 dx=.25*dFdx(st),dy=.25*dFdy(st);
 if(crown*edge>0.){
  color=.25*(textureLod(image,st-dx-dy,0.)+textureLod(image,st+dx-dy,0.)
            +textureLod(image,st-dx+dy,0.)+textureLod(image,st+dx+dy,0.));
 }
 float leaf=1.-smoothstep(.55,.87,color.b+.55*(color.b-color.r));
 color.a=hidden.a*mix(1.,leaf,crown*edge);
 // The bank meshes overlap. Only the west bank owns the upper left twigs.
 #ifdef EAST
 if(p.x<450. && p.y<300.)discard;
 #endif
 #else
 // Keep the transition from live clouds to hidden sky in the painting's
 // coordinates. A change in viewing angle must never crossfade the sky.
 float clearance=mix(354.,315.,smoothstep(150.,217.,p.y));
 float west=1.-smoothstep(clearance,clearance+22.,p.x);
 float east=smoothstep(500.,526.,p.x);
 float cloudX=abs(mod(p.x+.075*p.y,280.)-140.)/140.;
 vec3 cloud=texture2D(cloudPaint,vec2(cloudX,1.-p.y/242.)).rgb;
 vec3 terrain=mix(color.rgb,hidden.rgb,hidden.a);
 vec3 sky=mix(color.rgb,cloud,max(west,east));
 color.rgb=mix(terrain,sky,crown);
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
function valley(root,uniforms,[hidden,sky]){
 const field={...uniforms,plate:{value:hidden},cloudPaint:{value:sky}}
 mesh(root,'Ridge, meadow and stepped river',sceneBox,110,155,
  (x,y)=>{
   // The near pines and rocky slopes are in front of the ridge. Walk the
   // underlying terrain forward to their roots before the foreground cut.
   const descent=clamp((y-.33)/.12,0,1)*clamp((.74-y)/.13,0,1)
   const bank=clamp((Math.abs(x-.47)-.14)/.115,0,1)
   const depth=riverDepth(x*900,y*600)
   return clamp(Math.min(y,1-y)/.125,0,1)*(depth-(depth-.023)*descent*bank)
  },field,{RIVER:1})
 // Separate sculpted banks. The bowed crowns and rounded birches
 // occlude the extended valley plate, including through gaps in the leaves.
 for(const left of [true,false]){
  const box=left?[0,0,.43,1]:[.35,0,.65,1]
  mesh(root,left?'West birches':'East birches',box,88,98,(u,v)=>{
   const x=u*900,y=v*600
   const trunks=left?[44,111+28*clamp(1-y/300,0,1)]:[732,832]
   const bark=Math.min(...trunks.map(center=>Math.abs(center-x)))
   const crown=Math.sin(x*.035+y*.016)*Math.sin(y*.041)
   const rise=.013+.004*crown-.009*Math.sqrt(Math.max(0,1-(bark/33)**2))
   return rim(u,v,.046)*Math.max(.002,rise-.007*clamp((y-410)/165,0,1))
  },field,{RIVER:1,TREES:1,EAST:!left})
 }
}
// Sample the travelling crest in water.frag at each moving hull. The
// heave peaks under the keel. The approaching end lifts first, then the
// far end, followed by a damped return at the boat's own roll period.
function hullResponse(t,x,y,period,lift,tilt){
 const breachStretch=2.27
 const life=(t-60)/breachStretch-2.38;
 if(life<0||life>8)return [0,0];
 const dx=(x-132)/2.86-177-6*life;
 const dy=(y-711)/2.86-1;
 const distance=Math.hypot(.32*dx,1.42*dy);
 const edge=distance-20-14*life;
 const speed=14+6*.32*.32*dx/distance;
 const phase=-edge/speed*breachStretch;
 if(phase< -1.7||phase>8)return [0,0];
 const ramp=Math.min(1,Math.max(0,(phase+1.7)/1.7));
 const fade=phase<0?ramp*ramp*(3-2*ramp):Math.exp(-.39*phase);
 const settle=Math.min(1,(8-phase)/2);
 const angle=2*Math.PI*phase/period;
 return [-lift*fade*settle*Math.cos(angle),-Math.sign(dx)*tilt*fade*settle*Math.sin(angle)];
}

function fleet(root,uniforms,[ships,second,stays]){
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
 return t=>{
  const u=clamp(Math.min((t-4.5)/4.5,(92-t)/2),0,1),release=u*u*(3-2*u)
  const follow=-15*s(.19*t)-9*s(.087*t)
  lead(t,follow,2.5*s(1.51*t)+.82*s(2.32*t),.008*s(1.51*t+.8)+.003*s(2.32*t),release)
  rear(t,follow-16+15*s(.235*t)-6*s(.081*t),2.2*s(1.57*t+1.1)+.9*s(2.41*t),.007*s(1.57*t+1.9)+.002*s(2.42*t),release)
  tender(t,follow-24*s(.204*t),3.2*s(1.83*t+2)+1.15*s(2.79*t),.016*s(1.83*t+.32)+.006*s(2.79*t),release)
 }
}

export async function makeRelief(evening,texture){
 const group=new T.Group()
 const loader=new T.TextureLoader()
 const assets=await Promise.all((evening?['ships','second','stays']:['underpaint','cloud']).map(name=>
  loader.loadAsync(new URL(name+'.webp',import.meta.url).href)))
 const eye=new T.Vector3(0,0,reference)
 const uniforms={eye:{value:eye},seconds:{value:0},image:{value:texture},fade:{value:0}}
 const animate=evening?fleet(group,uniforms,assets):valley(group,uniforms,assets)
 let last=0
 function update(plane,now,opacity){
  const pose=eyeFromPose(T,plane)
  if(pose){
   const dt=now-last
   eye.lerp(pose,dt>400?1:1-Math.exp(-dt/95))
   last=now
  }
  const t=texture.image.currentTime
  uniforms.seconds.value=t
  uniforms.fade.value=opacity
  if(animate)animate(t)
 }
 return {group,update}
}
