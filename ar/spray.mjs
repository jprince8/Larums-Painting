// Coordinates start on the moving water. Once a drop hits the glass,
// its position and the direction of gravity belong to the screen.
export function sprayLens(){
 const lens=document.createElement('canvas')
 lens.setAttribute('aria-hidden','true')
 lens.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50'
 lens.hidden=true
 document.body.append(lens)
 const ctx=lens.getContext('2d')
 const bead=document.createElement('canvas')
 bead.width=bead.height=100
 const g=bead.getContext('2d')
 const circle=(x,y,r,paint)=>{
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=paint;g.fill()
 }
 // A dark meniscus, a lower caustic and a pair of reflected highlights.
 const rim=g.createRadialGradient(50,54,0,50,50,42)
 for(const [f,c] of [[0,'#bddaea0c'],[.64,'#abc0c522'],[.89,'#19283863'],[.97,'#14263594'],[1,'#f1faff32']])
  rim.addColorStop(f,c)
 g.shadowColor='#051c2c99';g.shadowBlur=6;g.shadowOffsetY=4
 circle(50,50,42,rim)
 g.shadowColor='transparent'
 g.clip()
 const light=g.createRadialGradient(58,85,1,58,85,33)
 light.addColorStop(0,'#fffdeac9')
 light.addColorStop(1,'#deedf500')
 circle(58,85,33,light)
 g.strokeStyle='#f3fafcd4';g.lineWidth=4;g.lineCap='round'
 g.beginPath();g.arc(50,50,36,3.66,4.57);g.stroke()
 circle(31,26,5,'#ffffffed');circle(42,22,2,'#ffffffbc')
 let seed=4498
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const drops=Array.from({length:235},(_,i)=>{
  const size=i<18?.54+.46*rand():.08+.4*rand()**2
  return {u:.29+.36*rand(),v:.85+.04*rand(),x:rand(),y:rand(),
   launch:5.42+.84*rand(),flight:.54+.63*rand(),height:.18+.48*rand(),
   size,sticks:i<84,delay:.2+rand()*3,rate:.04+.115*size,phase:rand()*7}
 })
 const clear=()=>{lens.hidden=true}
 function update(t,project,width=innerWidth,height=innerHeight){
  if(!(t>5.42&&t<21.5)||!project)return clear()
  const scale=Math.min(2,devicePixelRatio,1800/Math.max(width,height))
  const w=Math.round(width*scale),h=Math.round(height*scale)
  if(w!==lens.width||h!==lens.height){lens.width=w;lens.height=h}
  lens.hidden=false
  ctx.setTransform(scale,0,0,scale,0,0)
  ctx.clearRect(0,0,width,height)
  const unit=Math.min(width,height)
  const cap=x=>Math.min(1,Math.max(0,x))
  for(const d of drops){
   const elapsed=t-d.launch
   if(elapsed<0)continue
   const p=elapsed/d.flight
   const r=unit*.028*d.size
   const x=d.x*width,y=d.y*height
   if(p<1){
    const [sx,sy]=project(d.u,d.v)
    // Acceleration towards the lens magnifies the front of the spray.
    const k=p/(2.6-1.6*p)
    const dx=x-sx,dy=y-sy
    const a=4*height*d.height
    const radius=r*(.14+.86*k)
    ctx.globalAlpha=cap(p*6)*.8*(d.sticks?1:cap((1-p)*5))
    ctx.fillStyle=p<.6?'#ffedd2':'#e0f1f5'
    ctx.beginPath()
    ctx.ellipse(sx+k*dx,sy+k*dy-a*k*(1-k),radius*(2.9-1.9*k),radius*.58,
     Math.atan2(dy-a*(1-2*k),dx),0,Math.PI*2)
    ctx.fill()
    continue
   }
   if(!d.sticks)continue
   const age=elapsed-d.flight
   const drain=Math.max(0,age-d.delay)
   const distance=height*d.rate*drain*drain/(drain+2.3)
   const yy=y+distance
   const drift=a=>x+r*.47*(Math.sin(d.phase+.021*a)-Math.sin(d.phase))
   const xx=drift(distance)
   const tail=Math.min(distance,9*r)
   if(yy-tail>height+r)continue
   const opacity=cap((21.5-t)/2)*(.63+.34*d.size)
   if(tail>2){
    ctx.lineCap='round'
    ctx.lineWidth=.52*r
    ctx.strokeStyle='#caedff'
    for(let i=0;i<9;i++){
     ctx.globalAlpha=.19*opacity*(1-i/9)
     const a=distance-tail*i/9,b=a-tail/9
     ctx.beginPath();ctx.moveTo(drift(a),y+a);ctx.lineTo(drift(b),y+b);ctx.stroke()
    }
   }
   const rx=r*(1+.42*Math.exp(-age*14)),ry=r*(1+.55*cap(drain))
   ctx.globalAlpha=opacity
   ctx.drawImage(bead,xx-rx,yy-ry,2*rx,2*ry)
  }
  ctx.globalAlpha=1
 }
 return {lens,update,clear}
}
