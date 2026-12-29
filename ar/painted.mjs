import * as T from 'three'
const {sin,cos,PI}=Math
// Original painted facets and wing rig from the gallery's birds.js.
// Local +X points down the bill. Units below are half wingspans.
// Paint each facet directly so the birds share the landscape's baked light.
function bird(){
  const root=new T.Group(),head=new T.Group(),legs=new T.Group();
  const ink=0x2e2923, back=0x63503a;
  const gold=0xbb914b, flight=0x413631;
  root.add(head,legs);head.position.set(.19,.119,0);
  function oval(parent,position,size,pigment,tilt=0){
    const g=new T.IcosahedronGeometry(1,1),attr=g.attributes.position,colors=[];
    for(let i=0;i<attr.count;i+=3){
      const c=new T.Color(pigment).multiplyScalar(.91+.16*attr.getY(i)+.055*sin(i*4.2));
      for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}));
    mesh.position.set(...position);mesh.scale.set(...size);mesh.rotation.z=tilt;
    parent.add(mesh);return mesh;
  }
  oval(root,[0,0,0],[.295,.159,.139],back,.18);
  oval(root,[.048,-.05,0],[.201,.128,.14],0xc9b693,.21);
  oval(head,[0,0,0],[.145,.134,.126],back);
  oval(head,[.165,-.013,0],[.118,.029,.037],ink,-.06);
  {
    oval(root,[.209,.012,0],[.102,.16,.127],0xb65728,-.54);
    oval(head,[.061,-.036,0],[.105,.106,.122],0xd57836);
    for(const s of [-1,1]){
      oval(head,[.072,.016,.119*s],[.025,.026,.015],0x181719);
      oval(head,[.079,.024,.134*s],[.007,.007,.004],0xffedd6);
      oval(legs,[.005,-.211,.041*s],[.014,.071,.014],ink,.34);
      oval(legs,[.054,-.274,.041*s],[.059,.012,.013],ink);
    }
  }
  const tail=new T.Group();tail.position.set(-.19,-.04,0);root.add(tail);
  for(const s of [-1,1])oval(tail,[-.231,0,.045*s],[.29,.023,.062],flight,.045);
  const folded=new T.Group();root.add(folded);
  for(const s of [-1,1]){
    oval(folded,[-.107,.024,.108*s],[.274,.103,.061],flight,.30);
    oval(folded,[-.089,.068,.152*s],[.17,.043,.015],back,.25);
    oval(folded,[-.118,.024,.168*s],[.095,.012,.008],gold,.42);
  }

  // Upper arm, wrist, and hand follow different arcs. Individual primary
  // feathers fan apart on the power stroke and fold on recovery.
  const wings=[-1,1].map(side=>{
    const geom=new T.BufferGeometry(),coords=[],colors=[],indices=[];
    function add(x,span,c){
      coords.push([x,span]);colors.push(...new T.Color(c).toArray());
      return coords.length-1;
    }
    const strips=[[.062,-.245,.14],[.23,-.23,.153],[.46,-.205,.192],[.63,-.19,.141]];
    for(const [z,l,r] of strips){
      const a=add(l,z,flight);add((l+r)*.5,z,back);add(r,z,gold);
      if(a)for(let k=a;k<a+2;k++)indices.push(k-3,k,k+1,k-3,k+1,k-2);
    }
    for(let i=0;i<6;i++){
      const x=.14-i*.056,span=1-.009*(i-1)**2;
      const a=add(x,.59,back);add(x-.076,.59,flight);
      add(x-.15-.025*i,span,flight);add(x-.047,.81-(1-span)*.4,i%2?ink:back);
      indices.push(a,a+1,a+3,a+1,a+2,a+3);
    }
    const pos=new T.BufferAttribute(new Float32Array(coords.length*3),3);
    geom.setIndex(indices);geom.setAttribute('position',pos);
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
    mesh.frustumCulled=false;root.add(mesh);
    return (phase,amount,bank)=>{
      mesh.visible=amount>0;
      if(!mesh.visible)return;
      const arm=.25+amount*(.98*sin(phase)+.07);
      const fold=amount*Math.max(0,cos(phase));
      const hand=.075+amount*1.13*sin(phase-.86)-fold*.44+side*bank*.3;
      for(let k=0;k<coords.length;k++){
        const [x,span]=coords[k],inner=Math.min(.44,span),outer=span-inner;
        pos.setXYZ(k,x-fold*outer*.46,.055+inner*sin(arm)+outer*sin(hand)+.03*sin(PI*span),
          side*(inner*cos(arm)+outer*cos(hand)*(1-.29*fold)));
      }
      pos.needsUpdate=true;
    };
  });


  function pose(p,direction,phase,amount,bank,perched=false,turn=0){
    root.position.copy(p);direction.normalize();
    // A heading along negative X needs an explicit upright reference.
    root.rotation.set(bank,-Math.atan2(direction.z,direction.x),Math.asin(direction.y),'YZX');
    folded.visible=perched;legs.visible=perched;
    head.rotation.y=turn;tail.rotation.z=perched?-.085+.069*sin(phase):-.045*amount*sin(phase);
    for(const wing of wings)wing(phase,perched?0:amount,bank);
    if(!perched)root.position.y+=root.scale.x*.052*amount*sin(phase+.78);
  }
  return {root,pose};
}


export function paintedRobin(renderer,opening,eye){
 const scene=new T.Scene(),camera=new T.Camera(),robin=bird()
 scene.add(robin.root)
 scene.traverse(part=>part.frustumCulled=false)
 // Match the film's sampling density even in a close-up. Composite only
 // this small patch, with the painted feet fixed to the moving branch.
 const target=new T.WebGLRenderTarget(72,72,{samples:4})
 const patch=new T.Scene(),view=new T.Camera()
 const sprite=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  uniforms:{paint:{value:target.texture}},transparent:true,depthTest:false,depthWrite:false,
  // Clip in painting coordinates before the tracked perspective transform.
  // The close-up bird uses its own unrestricted pass.
  vertexShader:`varying vec2 st,aperture;
   void main(){
    st=uv;
    vec4 p=modelMatrix*vec4(position,1.);
    aperture=p.xy;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`uniform sampler2D paint;
   varying vec2 st,aperture;
   void main(){
    if(max(abs(aperture.x),abs(aperture.y))>.5)discard;
    gl_FragColor=texture2D(paint,st);
    #include <colorspace_fragment>
   }`}))
 sprite.frustumCulled=false
 patch.add(sprite)
 const point=new T.Vector3(),direction=new T.Vector3(),clear=new T.Color()
 const scale=.115*820/3.81,span=72*900/960
 robin.root.scale.setScalar(scale)
 camera.projectionMatrix.makeScale(2/span,2/span,-1/80)
 function draw({pos,wings,phase}){
  const z=pos[2]/900,w=eye.z-z
  // Shrink around the feet as the wings fold on either branch.
  const size=span*(1-z/1.1)*eye.z/w*((1+2*wings)/3)
  sprite.scale.set(size/900,size/600,1)
  sprite.position.set((pos[0]*eye.z-900*eye.x*z)/(900*w),(pos[1]*eye.z-900*eye.y*z)/(600*w),0)
  point.set(0,.26*scale,0)
  const age=phase/5
  const glance=.58*sin(4.35*age)*T.MathUtils.smoothstep(sin(3.7*age),-.5,.6)
  robin.pose(point,direction.set(1,.09,.19),phase,wings,0,!wings,wings?0:glance)
  const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
  renderer.getClearColor(clear)
  try{
   renderer.setRenderTarget(target)
   renderer.setClearColor(0,0)
   renderer.clear()
   renderer.render(scene,camera)
  }finally{
   renderer.setRenderTarget(previous)
   renderer.setClearColor(clear,alpha)
  }
  view.projectionMatrix.copy(opening)
  renderer.render(patch,view)
 }
 draw.dispose=()=>{target.dispose();sprite.material.dispose();sprite.geometry.dispose()
  scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})}
 return draw
}
