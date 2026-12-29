// Isolated chalk studies. Coordinates on the 1536 x 1024 source sheet.
// Rigid bones share a pivot at each joint. The heel moves at road speed
// for the whole stance phase, including the short double support.
// At road speed the oak clears in ~17.5 s, the walker in ~27 s
// and the last rook in ~10 s. Allow for the next entrance off screen.
export function encounter(seconds){
 if(seconds<30)return [-1,0]
 const phase=(seconds-30)%94
 if(phase<18)return [0,phase]
 if(phase>=31&&phase<60)return [1,phase-31]
 if(phase>=71&&phase<82)return [2,phase-71]
 return [-1,0]
}
export function roadside(T,sheet){
 const canvas=document.createElement('canvas')
 canvas.width=800;canvas.height=720
 const g=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas)
 texture.flipY=false;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
 const tau=2*Math.PI
 let last=''
 function clip(points,draw){
  g.save();g.beginPath()
  for(const [x,y] of points)g.lineTo(x,y)
  g.closePath();g.clip();draw();g.restore()
 }
 function piece(points){clip(points,()=>g.drawImage(sheet,0,0))}
 function pivot(x,y,a,draw){
  g.save();g.translate(x,y);g.rotate(a);g.translate(-x,-y);draw();g.restore()
 }
 function oak(){
  g.scale(.74,.74);g.translate(-270,-960)
  piece([[0,0],[815,0],[815,291],[678,358],[669,999],[0,999]])
 }
 function walker(t,look){
  // A shallow three-quarter view down the road. The near shoulder
  // and heel project left as the eye moves towards the horse's nose.
  const turn=1+.58*look
  const cycle=t/1.28,phase=tau*cycle,scale=.312
  const hip=740+5*Math.cos(2*phase-.8),s=Math.cos(phase-.27)
  g.scale(scale,scale);g.translate(-890,-959)
  function leg(near){
   const u=(cycle+(near?0:.5))%1
   const f=Math.max(0,(u-.61)/.39),lift=Math.sin(Math.PI*f)
   const track=903+(near?-1:1)*15*turn
   const x=track+60*1.28/scale*(.305-u+f*f*(3-2*f))
   const y=918-36*lift+(near?1:-1)*6*turn
   const dx=x-track,dy=y-hip
   // Two 100-unit bones with a forward bending knee.
   const k=Math.sqrt(Math.max(0,10000/(dx*dx+dy*dy)-.25))
   const X=track+dx/2+dy*k,Y=hip+dy/2-dx*k
   g.save()
   g.translate(track,hip);g.rotate(-Math.atan2(X-track,Y-hip))
   g.fillStyle='#161316';g.beginPath();g.ellipse(0,47,35,85,0,0,tau);g.fill()
   g.restore()
   g.save()
   g.translate(X,Y)
   const a=-Math.atan2(x-X,y-Y)
   g.rotate(a-(near?.31:-.35))
   if(near){
    g.translate(-780,-834)
    piece([[688,804],[785,786],[842,817],[780,918],[720,932]])
   }else{
    g.translate(-978,-823)
    piece([[925,793],[1004,786],[1043,893],[976,919]])
   }
   g.restore()
   // Break over the toe as the leg swings through.
   g.save();g.translate(x,y);g.rotate(.32*lift-.12*Math.sin(phase+(near?0:Math.PI)))
   if(!near)g.globalAlpha=.76
   g.scale(1-.19*turn,1);g.translate(-760,-918)
   piece([[725,891],[783,891],[796,923],[871,935],[872,983],[701,980]])
   g.restore()
  }
  leg(false);leg(true)
  g.translate(0,hip-734)
  pivot(915,712,.018*s,()=>{
   // The dark coat continues behind the lifted sleeve.
   g.fillStyle='#161317';g.beginPath();g.ellipse(897,565,83,194,.13,0,tau);g.fill()
   const sleeve=[[845,371],[905,331],[961,354],[902,506],[950,672],[880,685],[833,599],[819,509]]
   g.save()
   g.translate(903,0);g.scale(1+.105*turn,1);g.translate(-903,0)
   clip([[675,305],[1065,302],[1015,486],[1066,677],[1010,679],[1026,776],[929,797],[871,754],[677,799]],()=>{
    g.save();g.beginPath();g.rect(0,0,1536,1024)
    for(const [x,y] of sleeve)g.lineTo(x,y)
    g.closePath();g.clip('evenodd');g.drawImage(sheet,0,0);g.restore()
   })
   g.restore()
   // Let the brim and collar turn above the shoulders.
   g.save()
   g.translate(935-12*turn,330+4*turn)
   g.rotate(.045*s-.088*turn);g.scale(1-.06*turn,1);g.translate(-935,-330)
   piece([[843,166],[1070,166],[1060,302],[1000,369],[871,310]])
   g.restore()
   g.translate(-28*turn,3*turn)
   pivot(917,370,(.31-.038*turn)*s,()=>piece(sleeve))
  })
 }
 function rook(age,i){
  const t=age-2.78-.45*i,u=Math.max(t,0)
  const beat=tau*(u*(2.7-.17*i)+.55*(1-Math.exp(-2*u)))
  const rise=(429-57*i)*(1-Math.exp(-.7*u))
  const x=(i-1)*140+105*(Math.max(0,age-3.23)-u)
  const y=-36-rise+5*Math.sin(beat)
  const size=.405-.024*i
  g.save();g.translate(x,y);g.scale(size,size)
  if(t<0){
   g.translate(-1294,-210)
   pivot(1290,264,-.25*Math.pow(Math.max(0,Math.sin(5*age+2*i)),4),()=>{
    g.drawImage(sheet,1130,62,380,251,1130,62,380,251)
   })
  }else{
   g.rotate(.34*Math.exp(-u*1.7)-.15)
   // Project the two wings about the shoulder. Each half stroke exposes
   // a different painted surface, with the outer primaries following late.
   function wing(far){
    const angle=.5*Math.PI*Math.sin(beat+.15+(far?.08:0))
    const height=Math.sin(angle)
    g.save();g.translate(-6,-25)
    g.transform(far?-.52:.91,0,far?.3:-.13,Math.max(.055,Math.abs(height)),0,0)
    if(far)g.globalAlpha=.88
    if(height>0){
     g.translate(-1271,-537)
     piece([[1251,535],[1302,437],[1444,316],[1519,305],[1519,473],[1411,528],[1374,565],[1295,566]])
    }else{
     g.translate(-1277,-749)
     piece([[1253,748],[1302,720],[1396,777],[1382,901],[1278,979],[1166,980],[1200,849]])
    }
    g.restore()
   }
   wing(true)
   g.drawImage(sheet,1130,70,380,232,-164,-140,380,232)
   wing(false)
  }
  g.restore()
 }
 return {texture,update(kind,age,look=0){
  if(kind<0)return
  const key=kind===0?'tree':kind+'-'+Math.floor(age*60)+(kind===1?":"+Math.round(look*150):"")
  if(key===last)return
  last=key
  g.clearRect(0,0,800,720)
  g.save();g.translate(400,703)
  if(kind===0)oak()
  else if(kind===1)walker(age,look)
  else for(let i=2;i>=0;i--)rook(age,i)
  g.restore();texture.needsUpdate=true
 }}
}
