// Arc length along the animal, from the tail stock to the rostrum.
// Each station carries its centre, local tangent and roll to the next.
// The shoulders pitch down first. The tail flexes through the crest later.
export function spine(t){
 const stations=[]
 const bell=(c,w)=>Math.exp(-(((t-c)/w)**2))
 const pitch=-1.30+.32*t+.118*t*t
 const bend=-.16-.79*bell(1.27,.57)+1.04*bell(2.39,.41)
 const head=.36*bell(1.75,.65)-.12*bell(.63,.39)
 let x=0,y=0
 for(let s=-90;s<=80;s++){
  const aft=Math.max(0,-s/90),fore=Math.max(0,s/80)
  const angle=pitch+bend*aft**1.45+head*fore+.09*Math.sin(t*4+s*.044)*aft
  const roll=-.14+.45*Math.sin(1.7*t-1.8+s*.005)
  const c=Math.cos(angle),d=Math.sin(angle)
  stations.push({x,y,c,d,roll})
  x+=c;y+=d
 }
 const dx=104+29*t-stations[90].x,dy=66*(t-1.46)**2-69-stations[90].y
 for(const p of stations){p.x+=dx;p.y+=dy}
 return stations
}

// Width, dorsal and ventral paint coordinates traced on the oil study.
const sections=[
 [-90,3,306,296,391],[-75,5,450,277,408],[-62,7,604,246,443],
 [-43,11,795,219,479],[-28,15,952,199,508],[-10,20,1140,201,531],
 [11,22,1368,193,534],[26,21,1538,188,522],[38,19,1685,181,486],
 [55,15,1876,198,423],[67,11,2020,224,371],[74,7,2107,253,336],
 [78,4,2140,276,315],[80,0,2150,290,299]
]
function section(s){
 let i=1
 while(sections[i][0]<s)i++
 const a=sections[i-1],b=sections[i],u=(s-a[0])/(b[0]-a[0])
 return a.slice(1).map((v,j)=>v+(b[j+1]-v)*u)
}
const ribs=Array.from({length:171},(_,i)=>section(i-90))
export function whaleModel(hide){
 const canvas=typeof document==='undefined'?new OffscreenCanvas(720,432):document.createElement('canvas')
 canvas.width=720;canvas.height=432
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true})
 if(!gl)throw Error('Cannot open the whale renderer')
 const program=gl.createProgram()
 function shader(type,source){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+source)
  gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
 }
 shader(gl.VERTEX_SHADER,`
 in vec3 pos,normal;
 in vec2 uv;
 uniform vec2 eye;
 out vec2 st;
 out vec3 n;
 void main(){
  // Match the view through the frame, with perspective towards the phone.
  vec3 ray=normalize(vec3(eye.x,-eye.y,1.));
  vec3 right=normalize(cross(vec3(0.,1.,0.),ray));
  mat3 turn=transpose(mat3(right,cross(ray,right),ray));
  vec3 p=turn*vec3(pos.x-155.,pos.y,pos.z);
  float w=1.-p.z/400.;
  vec2 projected=vec2((p.x-25.*w)/180.,(-p.y-72.*w)/108.);
  gl_Position=vec4(projected,-p.z/260.,w);
  n=turn*normal;
  st=uv/vec2(2172.,724.);
 }`)
 shader(gl.FRAGMENT_SHADER,`
 in vec2 st;
 in vec3 n;
 uniform sampler2D paint;
 out vec4 frag;
 void main(){
  vec3 normal=normalize(n);
  vec3 c=texture(paint,st).rgb;
  float key=dot(normal,normalize(vec3(-.36,-.73,.57)));
  float rim=pow(1.-abs(normal.z),3.)*max(key,0.);
  c*=.86+.22*key;
  c+=vec3(.49,.33,.17)*rim+vec3(.06,.08,.10)*max(0.,normal.y);
  frag=vec4(c,1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 gl.enable(gl.DEPTH_TEST)
 const eye=gl.getUniformLocation(program,'eye')
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,hide)
 gl.generateMipmap(gl.TEXTURE_2D)
 const buffer=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 for(const [name,count,offset] of [['pos',3,0],['normal',3,12],['uv',2,24]]){
  const k=gl.getAttribLocation(program,name)
  gl.enableVertexAttribArray(k)
  gl.vertexAttribPointer(k,count,gl.FLOAT,false,32,offset)
 }
 const indices=[]
 let vertices=0
 function tube(length,sides){
  for(let i=0;i<length;i++)for(let j=0;j<sides;j++){
   const a=vertices+i*sides+j,b=vertices+i*sides+(j+1)%sides
   indices.push(a,b,a+sides,b,b+sides,a+sides)
  }
  vertices+=(length+1)*sides
 }
 tube(85,32)
 for(let j=0;j<2;j++){tube(34,12);tube(24,12)}
 tube(12,10)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
 const data=new Float32Array(vertices*8)
 let k
 function point(p,x,y,z,nx,ny,nz,u,v){
  const c=Math.cos(p.roll),s=Math.sin(p.roll)
  const h=y*c-z*s,b=ny*c-nz*s
  data[k++]=p.x+x*p.c-h*p.d
  data[k++]=p.y+x*p.d+h*p.c
  data[k++]=z*c+y*s
  data[k++]=nx*p.c-b*p.d
  data[k++]=nx*p.d+b*p.c
  data[k++]=nz*c+ny*s
  data[k++]=u;data[k++]=v
 }
 return (t,view)=>{
  const path=spine(t)
  k=0
  for(let i=0;i<=170;i+=2){
   const [r,u,top,bottom]=ribs[i]
   const slope=(ribs[Math.max(0,i-1)][0]-ribs[Math.min(170,i+1)][0])*.5
   for(let j=0;j<32;j++){
    const a=j*Math.PI/16,y=Math.sin(a),z=Math.cos(a)
    const pleat=y>0&&i>68?.39*Math.sin(24*a+i*.025)*y:0
    point(path[i],0,y*(r+pleat),z*r*.91,slope,y,z,u,top+(bottom-top)*(.5+.5*y))
   }
  }
  for(const side of [-1,1]){
   // Long swept pectorals, with independently moving, scalloped tips.
   const shoulder=path[108]
   for(let j=0;j<=34;j++){
    const u=j/34,stroke=Math.sin(2.86*t+side*.76)
    const width=(4.3+4.5*Math.sin(u*Math.PI)+.35*Math.cos(43*u))*(1-u**5)
    for(let l=0;l<12;l++){
     const a=l*Math.PI/6,v=Math.sin(a),z=Math.cos(a)
     point(shoulder,-(side>0?51:37)*u,7+(32+14*stroke)*u+6*Math.sin(3*u)+v*width,
      side*(14+(31-11*stroke)*u+z*width*.45),0,v,side*z,1500-570*u,445+v*44-74*u)
    }
   }
   const tail=path[0]
   for(let j=0;j<=24;j++){
    const u=j/24,w=(8+5*Math.sin(4*u))*(1-u**3)
    for(let l=0;l<12;l++){
     const a=l*Math.PI/6,v=Math.sin(a),x=Math.cos(a)
     point(tail,-2-20*u+x*w,v*w*.23+6*u*u,side*u*36,x,v,.15*side,
      990+420*u+95*x,309+66*v)
    }
   }
  }
  for(let j=0;j<=12;j++){
   const u=j/12
   for(let l=0;l<10;l++){
    const a=l*Math.PI/5
    point(path[54],-9*u+10*(1-u)*Math.cos(a),-10-11*u,2.4*(1-u)*Math.sin(a),
     Math.cos(a),-.4,Math.sin(a),890+70*Math.cos(a),272-25*u)
   }
  }
  gl.uniform2f(eye,view?.x||0,view?.y||0)
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
  return {canvas,path}
 }
}
