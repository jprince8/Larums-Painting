// Artwork coordinates are 880 by 660. Each itinerary gives a spline parameter, waterline
// station and perspective scale. Hermite interpolation keeps the heading
// continuous around the bend. Time always runs forward, including upstream.
const passages=[
 [[6,829,455,.16],[9,766,464,.22],[12,743,492,.32],[15,693,524,.48],[18,586,553,.68],[21,436,590,.91],[24,259,644,1.23],[27,49,735,1.63],[30,-238,856,2]],
 [[6,882,865,2],[10,568,728,1.63],[13,448,636,1.24],[16,321,567,.93],[19,235,516,.67],[22,197,469,.44],[25,174,435,.29],[28,120,420,.21],[30,70,417,.17]]
]
function passagePainter(T,number){
 const {sin,cos,PI,max,min,abs,sqrt}=Math, second=number===2
 const sat=v=>max(0,min(1,v)),ease=v=>sat(v)**2*(3-2*sat(v))
 const mix=(a,b,t)=>a+(b-a)*t
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d')
 const scale=1.25, waterTop=400
 canvas.width=880*scale; canvas.height=(660+660-waterTop)*scale
 ctx.scale(scale,scale)
 const texture=new T.CanvasTexture(canvas)
 texture.flipY=false;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
 const route=passages[number-1]
 function sampleRoute(t){
  let n=0
  while(n<route.length-2&&route[n+1][0]<t)n++
  const a=route[max(0,n-1)],b=route[n],c=route[n+1],d=route[min(n+2,route.length-1)]
  const dt=c[0]-b[0],u=sat((t-b[0])/dt)
  return [1,2,3].map(k=>mix(b[k],c[k],ease(u))+dt*u*(1-u)*((1-u)*(c[k]-a[k])/(c[0]-a[0])-u*(d[k]-b[k])/(d[0]-b[0])))
 }
 // Integrate projected travel in apparent boat lengths, not equal times
 // between bends. The same distance takes more time when the boat is small.
 // A constant speed in scaled picture space prevents acceleration at the pier.
 const start=second?5.7:-.7, period=second?84:76
 const travel=[start],step=1/32
 const speed=s=>29*s**.74*(second?(1+2*ease((s-.48)/.44))/3:.32+.68*ease((s-.18)/.47))
 let prev=sampleRoute(6)
 for(let i=1;i<=24/step;i++){
  const next=sampleRoute(6+i*step)
  travel.push(travel[i-1]+Math.hypot(next[0]-prev[0],next[1]-prev[1])/speed(.5*(prev[2]+next[2])))
  prev=next
 }
 const finish=travel.at(-1)
 function when(u){
  const i=(u-6)/step,k=Math.floor(i)
  return mix(travel[k],travel[k+1]??finish,i-k)
 }
 function station(t){
  let lo=0,hi=travel.length-1
  while(hi-lo>1){
   const mid=(lo+hi)>>1
   if(travel[mid]<t)lo=mid
   else hi=mid
  }
  return sampleRoute(6+step*(lo+sat((t-travel[lo])/(travel[hi]-travel[lo]))))
 }
 // Allow the stern to clear each landing area. On River 1 the
 // westbound approach clears the hull earlier than the eastbound one.
 const returnAt=visit=>second?32:visit%2?61.7:57.8
 const landing=i=>(cycle?returnAt(cycle)-period:9.25)+.95*i
 const takeoff=i=>when(second?13.05+.42*i:17.72-.57*i)-1.35-(!second&&cycle%2?2.3:0)
 function view(t){
  const [x,y,s]=station(t),a=station(t-.06),b=station(t+.06)
  const dy=(b[1]-a[1])/.31,dx=b[0]-a[0],len=Math.hypot(dx,dy)||1
  return {x,y,s,along:dx/len,deep:dy/len}
 }
 // Short chisel marks, with the broken edges fixed in the subject's
 // local coordinates. No random regeneration as the boat turns.
 function path(col,p,weight=0){
  ctx.fillStyle=col
  if(!weight){
   ctx.beginPath();ctx.moveTo(...p[0])
   for(let i=1;i<p.length;i++)ctx.lineTo(...p[i])
   ctx.closePath();ctx.fill()
   return
  }
  for(let j=1;j<p.length;j++){
   const [x,y]=p[j-1],[X,Y]=p[j],dx=X-x,dy=Y-y
   const n=weight*.55/(Math.hypot(dx,dy)||1),a=-dy*n,b=dx*n
   const marks=[[0,-.48],[.21,-1.1],[.38,-.73],[.77,-.96],[1.04,-.36],
    [.92,.19],[1,.52],[.54,1.1],[.16,.68],[-.04,1.05]]
   ctx.beginPath()
   for(const [along,across] of marks)ctx.lineTo(x+along*dx+across*a,y+along*dy+across*b)
   ctx.fill()
  }
 }
 function oval(col,[x,y],w,h,angle=0){
  const a=cos(angle),b=sin(angle)
  const mark=[[-1,-.18],[-.52,-.87],[.04,-.71],[.62,-1],[1,.01],[.77,.53],[.12,.98],[-.72,.68]]
  path(col,mark.map(([u,v])=>[x+u*w*a-v*h*b,y+v*h*a+u*w*b]))
 }
 const cream='#dece9e',wake='#c9c39d'
 // A tapered plank hull in local longitudinal, transverse and vertical
 // coordinates. Reproject its stations, benches, oars and crew at every turn.
 const cadence=second?1.56:1.35
 const seat=second?1:-43
 function paddle(t,side){
  const push=sin(t*cadence),lift=max(0,cos(t*cadence)),d=second?52:61
  return [seat+8+d*.83*push,side*(21+d*(1-.26*push**2)),-3+12*lift]
 }
 function surface(v,u,w){
  return [v.x+v.s*(u*v.along-w*v.deep),v.y+.31*v.s*(u*v.deep+w*v.along)]
 }
 function boat(t,reflection){
  const {x,y,s,along,deep}=view(t)
  if(t<start||t>=finish||y>865)return
  const stroke=t*cadence,roll=.022*sin(2.1*t),bob=sin(2.63*t)*.65
  const sign=reflection?-1:1
  ctx.save()
  // The stone soffit and the banks occlude the craft as it rounds the bend.
  if((second&&t>when(22))||(!second&&t<when(11.9))){
   ctx.clip(new Path2D(second?
    'M111 441 Q134 404 191 395 Q231 397 266 439 L394 526 L0 526 L113 468 Z':
    'M714 478 Q737 409 797 445 L791 479 L786 515 L584 530 L692 502 Z'))
  }
  ctx.translate(x,y);ctx.scale(s,s)
  const P=([u,v,h])=>[u*along-v*deep,(deep*u+along*v)*.31-sign*(h+v*roll+bob)]
  const poly=(c,...pts)=>path(c,pts.map(P)),line=(c,w,...pts)=>path(c,pts.map(P),w)
  const dab=(c,p,w,h,r=0)=>oval(c,P(p),w,h,r*sign)
  const ribs=second?[[-79,1,16],[-64,12,13],[-32,19,11],[0,21,10],[36,18,11],[61,11,13],[80,0,17]]:
                     [[-96,16,14],[-78,21,12],[-42,23,11],[13,23,11],[59,22,12],[85,16,14],[99,10,18]]
  const rim=(side,off=0)=>ribs.map(([u,v,h])=>[u,v*side,h+off])
  // Block in the shadow, then pull a few interrupted strokes along it.
  const hull=side=>{
   const top=rim(side),base=ribs.map(([u,v])=>[u*.92,side*v*.82,0])
   poly(second?'#323f3c':'#503127',...top,...base.reverse())
   for(let i=1;i<top.length;i++){
    const a=top[i-1],b=top[i]
    const pick=(u,d)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)-d]
    line(second?['#536860','#455851','#2d4a49'][i%3]:['#91502d','#844024','#a25831'][i%3],
     6+i%3,pick(-.03,6),pick(.62,4),pick(1,5))
    if(i!==3)line(i%2?'#c29251':'#dfb96d',3.6,pick(.09,1),pick(i%2?.72:1.04,.2))
    if(i%2)line('#443123',4,pick(.38,8),pick(1,10))
   }
  }
  const oar=(side)=>{
   const lock=[seat+8,side*21,13],blade=paddle(t,side)
   const grip=lock.map((v,k)=>v+(v-blade[k])*.32)
   line('#59402a',4.1,grip,blade)
   line('#c09557',2.45,lock,blade)
   const toe=blade.map((v,k)=>mix(lock[k],v,.79))
   line('#89542d',6.7,toe,blade)
   if(!reflection&&blade[2]<1){
    const wet=[blade[0],blade[1],0]
    dab('#635744',wet,7,2)
    dab('#eddbad',wet,5,1.15)
    // The pressure lip rises in front of the blade during the pull.
    const strength=ease((1-blade[2])/3)*(.52+.48*abs(cos(stroke)))
    ctx.globalAlpha=strength
    const [cx,cy]=P(wet)
    for(let k=0;k<8;k++){
     const a=k*PI/7
     const fx=cx-9*along*sin(a)-10*deep*cos(a)
     const fy=cy+.31*(10*along*cos(a)-9*deep*sin(a))
     oval('#584e3b',[fx,fy+1],3.1,1.65)
     oval(k%3?'#fff3d1':'#cbd2b8',[fx,fy-.9+sin(7*t+k)*.65],3,1.24,.18*cos(a))
    }
    ctx.globalAlpha=1
   }
   if(!reflection){
    const since=(stroke+Math.acos(.25))%(2*PI)/cadence
    for(let k=0;k<7;k++){
     const age=since-.052*k
     if(age<0||age>.36)continue
     const [u,w,h]=paddle(t-age,side)
     const z=h+2+12*age-129*age*age
     if(z<=0)continue
     dab(k%3?'#fff4d5':'#ced8c4',[u+2*sin(3*k),w+side*age*9,z],1.2,1.7)
    }
   }
   return grip
  }
  hull(1)
  poly('#402e25',...rim(1),...rim(-1).reverse())
  line('#855333',7,[-64,6,6],[49,6,7])
  for(const u of (second?[-39,35]:[-59,21]))line('#ab7e4c',6,[u,-17,10],[u,16,10])
  if(!second){
   // The produce reads as two masses of colour like the ochre banks.
   dab('#85532d',[40,0,15],35,10,-.19)
   dab('#c28a42',[47,-5,16],18,8,-.12)
   dab('#657039',[24,-5,20],16,9,.24)
   dab('#a6a044',[31,-6,24],9,5,-.24)
   dab('#b44924',[49,4,23],14,7,.34)
   dab('#d98b32',[56,1,26],8,4,-.31)
   line('#e1b562',3,[29,-12,17],[46,-11,17])
  }else{
   dab('#824e2c',[-47,3,14],15,6)
   dab('#ba8f54',[-51,-1,17],10,4,.18)
  }
  const farHand=second?oar(1):[seat+9,4,23]
  const lean=-7*sin(stroke)+1,shoulder=seat+lean,head=[shoulder-2,0,39+.85*cos(stroke)]
  const coat=second?'#8a3921':'#364949',light=second?'#b7612e':'#67756a'
  function arm(side,hand){
   const elbow=[shoulder-6,side*8,22+2*cos(stroke)]
   line(coat,8,[shoulder,side*5,31],elbow,hand)
   line(light,4.4,[shoulder,side*5,32],elbow)
   dab('#b18452',hand,2.8,2.3)
  }
  arm(1,farHand)
  dab('#352d26',[seat-6,0,12],13,7)
  line('#3c3027',17,[seat,0,11],[shoulder,0,33])
  line(coat,15,[seat,0,14],[shoulder-1,0,33])
  line(light,6,[seat-3,-2,20],[shoulder-4,-3,32])
  dab('#563527',[head[0],0,37],6.6,8)
  dab('#bb8452',[head[0]-2,-2,37],4.5,5,.22)
  dab('#493727',[head[0],0,42],10,2.6,-.17)
  dab(second?'#574836':'#bc8c41',[head[0],0,44],7,5,-.09)
  dab(second?'#8e6a40':'#e0b363',[head[0]-2,0,43],9.4,2.1,-.2)
  hull(-1)
  arm(-1,oar(-1))
  ctx.restore()
 }
 // Mallards. The shoulder and the hand articulate with a phase delay as
 // in minute/birds.js, grouped into a single painted fan.
 // Each track records seconds after landing, distance along the river and
 // cross-current drift. Both ends stay fixed for the landing and launch.
 const swims=second?[
  // The first skiff arrives soon after touchdown. Keep the glide at
  // landing speed, then make a shorter turn before the boat approaches.
  {path:[[0,0,0],[1,29,3],[2.1,52,7],[2.6,54,9],[3.85,47,11],[4.4,47,10],[5.9,77,4],[6.75,89,0]],
   turns:[[2.56,4.17]],actions:[[1.12,.85,-.67],[5.12,1.06,-1]]},
  {path:[[0,0,0],[1,28,-4],[2.55,43,-9],[4.4,47,-8],[5.65,77,-2],[6.42,89,0]],
   turns:[],actions:[[4.9,1.16,-.8]]}
 ]:[
  {path:[[0,0,0],[1.2,31,3],[4.8,65,7],[7.5,68,9],[11.4,42,18],[15,38,16],
    [19,42,13],[24,94,4],[27.4,99,3],[32,104,9],[35,101,5],[37.67,113,0]],
   turns:[[7.5,15.6]],actions:[[3.9,1.8,-.72],[6,1.22,1],[12.75,.81,.88],[14.1,1.4,1],
    [20,2.4,-.6],[25.7,1.12,.54],[30.33,1.66,1],[34.9,1.78,-1]]},
  {path:[[0,0,0],[1.6,33,-2],[5.8,40,-3],[11.5,92,-12],[16,101,-10],
    [20.1,79,-4],[23.6,53,-6],[25,51,-8],[29,87,-11],[33.6,98,-5],[35.57,113,0]],
   turns:[[16,24.8]],actions:[[2.5,1.45,1],[4.35,.67,.86],[8.5,1.9,-.62],
    [18.9,.96,-.67],[20.36,1.04,1],[27.2,1.45,-.8],[29.55,1.54,-.46],[32.75,1.2,.9]]}
 ]
 // Distant birds cross in short loose groups. As in the woodland flock,
 // wrist motion lags the shoulder and the beating yields to a banked glide.
 function flock(t,pass){
  const visit=t<(second?34:35)?0:1
  const elapsed=t-(visit?(second?54:48):(second?5.3:6.2))-1.25*sin(pass*2.3)
  if(elapsed<0||elapsed>13)return
  const direction=(second?-1:1)*(visit?-1:1)
  const count=visit?2:second?3:4
  for(let i=0;i<count;i++){
   const age=elapsed-[0,.35,.63,1.07][i],u=age/(9.1+.13*i)
   if(u<0||u>1)continue
   const x=440+direction*(u-.5)*958
   const y=(second?133:96)+[0,17,-10,8][i]-(second?88:62)*sin(PI*u)
     +9*sin(7*u+.55*i+visit)+visit*12
   const beat=2*PI*age*(3.55+.095*i)+.54*sin(4*age)
   const effort=.08+.92*ease(.5+cos(4.33*PI*u+i*.68))
   const bank=.45*sin(u*8+.4*i)-.19
   const size=(.8+.42*u-.065*i)*(visit?.82:1)
   ctx.save()
   ctx.translate(x,y+.8*effort*sin(beat+.4))
   ctx.scale(size*direction,size)
   ctx.globalAlpha=.82
   for(const side of [-1,1]){
    const arm=.23+effort*sin(beat)+side*bank
    const hand=.13+effort*sin(beat-.83)+side*bank
    const wing=(a,b,dx)=>[dx+side*(a*cos(arm)+b*cos(hand))*.65-.48*b,-a*sin(arm)-b*sin(hand)]
    path(side>0?'#443831':'#594e43',[[-2,0],[2,0],wing(5,0,1.6),wing(5,7,-1.5),wing(5,2,-2),wing(4,0,-2)])
   }
   path('#372e29',[[-7,-1],[-2,-.7],[2,-1.7],[5,-.4],[2,.8],[-2,.7],[-7,1.5]])
   path('#a78a62',[[-2,.2],[2,.3]],.85)
   ctx.restore()
  }
 }

 // A brief tail-up dabble in the shallows. Skip some visits altogether.
 function feedingTime(index){
  if(cycle%4===3)return Infinity
  if(cycle===0)return index===(second?1:0)?landing(index)+(second?2.95:5.45):Infinity
  if(second)return index===1?9.15+.28*sin(cycle):Infinity
  return index===0?10.7+.32*sin(cycle):Infinity
 }
 // A longer swim for returning mallards. Use the full reach below
 // the bridge, with separate rests and changes of heading for each bird.
 const returning=[
  {path:[[0,0,0],[1.3,32,4],[5,53,8],[9,56,9],[16,23,5],[20,20,2],
   [27,61,12],[31,64,11],[38,75,3],[43,72,1],[49,37,7],[56,33,11],
   [62,61,9],[66,67,5],[70,75,3],[72,89,0]],
   turns:[[9,18.6],[40,54]],actions:[[6,1.3,-.7],[15,1.24,.86],[27,2,-.54],[36,1.6,1],[47,1,-.64],[58,1.27,.74],[68,1.6,-.73]]},
  {path:[[0,0,0],[1.4,31,-3],[4,40,-6],[10,48,-7],[16,75,-4],[23,78,-8],
   [32,41,-6],[35,42,-5],[44,74,-8],[50,76,-6],[56,60,-3],[59,57,-5],
   [65,73,-7],[69,74,-4],[71.67,89,0]],
   turns:[[21,33],[49,58.7]],actions:[[3,1.4,.62],[10,1.86,-.63],[19,1.4,1],[34,1.33,-.51],[43,1,.8],[54,1.55,-.78]]}
 ]
 let cycle=0
 function birdClock(time){
  // Change visits only while both pairs are outside the painting.
  const pass=Math.floor(time/period)
  return pass+(time-pass*period>=(second?23.6:49.65)?1:0)
 }
 // Shape-preserving Hermite tangents ease to a stop at changes of direction.
 function drift(track,age,key){
  let i=0
  while(i<track.length-2&&track[i+1][0]<age)i++
  const slope=j=>(track[j+1][key]-track[j][key])/(track[j+1][0]-track[j][0])
  function tangent(j){
   if(!j)return key===1?37.73:0
   if(j===track.length-1)return key===1?9:-3
   const a=slope(j-1),b=slope(j)
   return a*b<=0?0:2*a*b/(a+b)
  }
  const dt=track[i+1][0]-track[i][0],u=sat((age-track[i][0])/dt)
  return mix(track[i][key],track[i+1][key],ease(u))+dt*u*(1-u)*((1-u)*tangent(i)-u*tangent(i+1))
 }
 const stepTime=.235, steps=7, runTime=steps*stepTime
 function duck(t,index){
  const reverse=cycle%2===1
  const dir=(second?1:-1)*(reverse?-1:1)
  const land=landing(index),rise=takeoff(index)
  const a=(t-land)*.77,b=t-rise
  const approach=max(0,-a),run=min(runTime,max(0,b)),flight=max(0,b-runTime)
  const s=(index?.94:1.085)*(second?.97:1)
  const extended=second&&cycle>0
  const {path:track,turns,actions}=(extended?returning:swims)[index]
  const wait=sat((t-land)/(rise-land)),span=track.at(-1)[0]
  const phase=cycle*2.399+index*2.1+number
  const envelope=sin(PI*wait)**2
  const clock=span*wait+(rise-land-span)*wait*(1-wait)**3+envelope*(second?(extended?.36:.09):1.6)*sin(phase+wait*4)
  const rest=extended?(index?46:30):second?(index?3.48:3.65):(index?11.75:25.4)
  const length=second?(extended?1.32:.61):2.16
  // Lie still briefly, easing into and out of the drift.
  const age=clock-(clock-rest)*ease((length*.94-abs(clock-rest))/(length*.53))
  const feeding=t-feedingTime(index)
  const tip=ease(feeding/.54)*ease((1.76-feeding)/.48)
  const swim=drift(track,age,1)+49*min(0,a)
  const curve=drift(track,age,2)+envelope*2.7*cos(phase+age*.38)
  let facing=1,dip=0,look=0
  for(const [out,back] of turns){
   facing-=2*(ease((age-out+.85)/1.7)-ease((age-back+.76)/1.52))
  }
  // Positive accents are short feeding bouts. Negative ones are alert
  // glances, with quiet stretches between them and no metronomic nod.
  for(const [at,duration,height] of actions){
   const shift=sin(phase+at*3)
   if(!second&&height>0&&shift<-.8&&cycle>0)continue
   const u=(age-at-.24*shift)/(duration*(1+.16*cos(phase+at)))
   if(u<=0||u>=1)continue
   const amount=ease(u/.32)*ease((1-u)/.46)*ease((abs(clock-rest)-length*.4)/.55)*ease((abs(feeding-.88)-1.)/.6)
   if(height>0)dip=height*amount
   else look=-height*amount
  }
  const ripple=.32*sin(1.27*t+phase)+.19*sin(2.28*t+index*3)
  const kick=run/stepTime
  const chase=9*run+18*run*run+(9+36*runTime)*flight+14*flight*flight
  const shore=second?(reverse?308:238):(reverse?458:604)
  const x=shore+dir*(swim-index*51-approach**2*57+chase)
  const y=(second?557:589)-index*21+curve+ripple*envelope-3*run
  const alt=approach*25+approach**2*24+run*2.6+1.65*sin(PI*kick)**2+flight*17+flight**2*11
  const reach=1-ease((a+.12)/.56)+ease((b+.29)/.45)
  const beat=(t+index*.23)*PI*2*3.55
  return {x,y,alt,s,dir,beat,reach,a,b,index,facing,dip,look,kick,tip}
 }
 function mallard(d,mirror){
  const {x,y,alt,s,dir,beat,reach,a,b,index,facing,dip,look,kick,tip}=d
  if(x< -60||x>940)return
  ctx.save()
  ctx.translate(x,y);ctx.scale(s*dir,s*(mirror?-1:1))
  if(tip>0){
   ctx.beginPath();ctx.rect(-30,-48,60,50);ctx.clip()
  }
  ctx.translate(0,tip*4-alt-2.8-1.5*reach*sin(beat+.6))
  ctx.rotate(1.19*tip*facing+.09*dip-.04*look-.22*max(ease((b+.28)/.46),1-ease(abs(a)/.6)))
  const hen=index===1
  const ink='#342d27',breast=hen?'#95633b':'#723c27',feather=hen?'#795333':'#777364'
  function wing(side){
   if(reach<.01)return
   const shoulder=.28+.98*sin(beat),hand=.15+1.08*sin(beat-.81)-.35*max(0,cos(beat))
   const span=(u,v)=>{
    const arm=min(v,11),tip=max(0,v-11),out=(arm*cos(shoulder)+tip*cos(hand))*reach
    return [u-side*.32*out-3.3*tip/12,-3+out*side*.26-(arm*sin(shoulder)+tip*sin(hand))*reach]
   }
   path(side>0?feather:'#66543d',[span(-8,0),span(4,0),span(6,9),span(2,20),span(-7,15)])
   path('#4b4134',[span(-6,8),span(5,10),span(0,22),span(-3,19),span(-6,22),span(-9,16)])
   path('#918774',[span(-6,6),span(3,10)],3)
  }
  wing(-1)
  if(reach>.15)for(let j=0;j<2;j++){
   const leg=b>=0&&b<runTime?6*cos(kick*PI+j*PI):a<.2&&a>-.65?6:-7
   path('#c07c33',[[j-1,0],[leg*.65,3+j],[leg,4.2+j]],1.45)
  }
  ctx.save();ctx.scale(facing,1)
  path(ink,[[-7,-3],[-16,-6],[-10,.5],[-4,2]])
  ctx.restore()
  oval(breast,[3*facing,-1],8+2.8*abs(facing),5.5,.1)
  oval(hen?'#ac7845':'#c4b8a0',[-3*facing,.2],7+3*abs(facing),4.4)
  oval(feather,[-4*facing,-2.6],6+3.3*abs(facing),3.5,.04)
  path(hen?'#583925':'#494941',[[-12*facing,-3],[-6*facing,-1]],2.7)
  const hx=(9+reach*4+3*dip-2*look)*facing,hy=-8+7*dip+7*tip+reach*2.2-2.7*look-1.2*ease((b+.95)/.6)
  path(breast,[[7*facing,0],[hx,hy]],7)
  oval(hen?'#805434':'#233f34',[hx,hy],4.9,4.5)
  oval(hen?'#bb8e50':'#506856',[hx-1,hy-2],3.1,1.7,-.15)
  path(hen?'#b58045':'#d6a64b',[[hx+2*facing,hy],[hx+9*facing,hy+1+2*dip]],2.55)
  wing(1)
  ctx.restore()
 }
 // Reconstruct each event from its time of contact. The wavefront stays
 // in river coordinates even after the blade or bird has left the water.
 const impacts=new Float32Array(80)
 let count=0
 function impact([x,y],age,s,dir,force){
  if(age<0||age>=2.8||x< -100||x>980||y>710)return
  if(count<20)impacts.set([x,y,age,s],4*count++)
  ctx.save()
  const r=s*(4+25*age),fade=(1-age/2.8)**1.45
  for(let j=0;j<16;j++){
   const a=j*PI/8+.13*sin(x+j*6.6),b=a+.33
   const pt=u=>[x+r*cos(u),y+r*.26*sin(u)]
   const l=pt(a),h=pt(b)
   ctx.globalAlpha=fade*(.55+.4*sin(j*5.4+age*3)**2)
   path('#51483b',[l,h],2.7*s)
   path('#f7e6b9',[[l[0],l[1]-s],[h[0],h[1]-s]],1.7*s)
  }
  // Short broken fan of spray, falling back under gravity.
  for(let k=0;k<13;k++){
   const u=age-.013*k,vy=force*(28+39*sin(k*12.1)**2)
   if(u<0||u>vy/131)continue
   const px=x+s*u*(47*cos(k*7.2)-dir*22),py=y+s*(131*u*u-vy*u+sin(k*2)*3)
   ctx.globalAlpha=.94*(1-(131*u/vy)**3)
   oval(k%4?'#f8e9c4':'#85745a',[px,py],s*(1.2+u*3),s*1.1,k*.6)
  }
  ctx.restore()
 }
 function disturbance(t,d){
  const {s,index,dir}=d
  const land=landing(index),rise=takeoff(index)
  for(const event of [land,land+.34]){
   const hit=duck(event,index)
   impact([hit.x,hit.y],t-event,s*(event===land?1:.69),dir,1.15)
  }
  for(const offset of [.37,1.52]){
   const at=feedingTime(index)+offset
   if(t<at||t-at>=2.8)continue
   const hit=duck(at,index)
   impact([hit.x+dir*hit.facing*8,hit.y],t-at,.64*s,dir,.34)
  }
  // The alternating feet slap the surface while the wings lift the body.
  for(let k=0;k<=steps;k++){
   const at=rise+k*stepTime,age=t-at
   if(age<0||age>=2.8)continue
   const hit=duck(at,index)
   impact([hit.x-3*dir,hit.y+(k%2?1:-1)],age,s*(.74+.29*sin(PI*k/steps)),dir,1.18+.52*sin(PI*k/steps))
  }
  // A pair of ripples shed at the flanks, opening behind the swimming bird.
  for(const side of [-1,1]){
   let prev,prior
   for(let j=0;j<=23;j++){
    const age=j*.13,at=t-age
    if(at<land||at>rise+runTime)continue
    const v=duck(at,index)
    const xy=[v.x-dir*v.facing*(3+age*8)*s,v.y+side*(2+age*5)*s+.55*sin(.8*j+t*3)]
    if(prev){
     const motion=sat(Math.hypot(v.x-prior.x,(v.y-prior.y)*2)/.94)
     ctx.globalAlpha=(1-age/3.06)**1.18*(.5+.5*abs(v.facing))*sqrt(motion)
     path('#483e33',[prev,xy],3.6*s)
     path('#fff1c9',[[prev[0],prev[1]-1.35],[xy[0],xy[1]-1.35]],2.15*s)
     const glint=sin(11*age-3*t+side)
     if(glint>.12)oval('#f8edd2',[xy[0],xy[1]+side*3.4],(1.6+glint)*s,.8*s)
    }
    prev=xy;prior=v
   }
  }
  ctx.globalAlpha=1
 }
 // Airborne spray belongs above the reflected wake. Each brush mark
 // describes a short segment of a droplet's flight back toward the water.
 function footSpray(t,d){
  const {index,dir,s}=d
  for(let k=0;k<=steps;k++){
   const at=takeoff(index)+k*stepTime,age=t-at
   if(age<0||age>.77)continue
   const hit=duck(at,index)
   for(let j=0;j<9;j++){
    const u=age-.012*j,seed=k*8.11+j*4.51+index*5
    const speed=47+44*sin(seed)**2
    if(u<0||u>speed/147)continue
    const pt=a=>[hit.x-dir*s*(4+a*(39+36*cos(seed))),hit.y+s*(147*a*a-speed*a+2*sin(seed*4))]
    const pair=[pt(max(0,u-.052)),pt(u)]
    ctx.globalAlpha=.95*(1-(147*u/speed)**3)
    path('#75664f',pair,2.7*s)
    path(j%3?'#fff2ce':'#c6d6cc',pair,1.8*s)
   }
  }
  ctx.globalAlpha=1
 }
 // Each submerged blade leaves a curved seam of disturbed water.
 // Reproject past blade positions so each eddy stays in the river.
 function bladeWash(t,side){
  let prev
  for(let j=0;j<=30;j++){
   const age=j*.055,at=t-age
   if(at<start)break
   const [u,w,h]=paddle(at,side)
   if(h>0){prev=null;continue}
   const v=view(at),s=v.s
   const [x,y]=surface(v,u,w)
   const power=ease(-h/2.2),fade=(1-age/1.7)**1.3
   const curl=side*(age*6+sin(6*age+at*2)*age*3)*s
   const pt=[x+curl,y+side*age*2*s]
   ctx.globalAlpha=fade*(.42+.58*power)
   if(prev){
    path('#454237',[prev,pt],6*s)
    path('#f7e4ae',[[prev[0],prev[1]-1.6*s],[pt[0],pt[1]-1.6*s]],2.7*s)
   }
   const angle=side*(age*5+at*.9)
   oval(j%3?'#fff2cd':'#938b71',[pt[0]+cos(angle)*6*s,pt[1]+sin(angle)*3*s],3*s,1.25*s,.18*sin(angle))
   if(j===0){
    for(let k=0;k<7;k++){
     const u=(t*3+k*.37)%1
     ctx.globalAlpha=power*(1-u)
     oval('#fff2d2',[x+s*(k-3)*(1+u*2),y-s*(2+3*sin(k*3)+19*u*(1-u))],2.1*s,1.2*s)
    }
   }
   prev=pt
  }
  ctx.globalAlpha=1
 }
 function rowing(t){
  const v=view(t)
  if(t<start||t>=finish||v.y>740||(!second&&v.x>788)||(second&&v.x<118))return
  for(const side of [-1,1]){
   if(second||side===-1)bladeWash(t,side)
   // Entry, mid-pull and extraction use the same blade path as the rower.
   if(second||side===-1)for(const phase of [Math.acos(.25),PI,2*PI-Math.acos(.25)]){
    const hit=(phase+2*PI*Math.floor((cadence*t-phase)/(2*PI)))/cadence
    if(hit<start||t-hit>=2.8)continue
    const pose=view(hit),[u,w]=paddle(hit,side)
    impact(surface(pose,u,w),t-hit,pose.s*(phase===PI?.92:1.14),side,phase===PI?.7:1.26)
   }
   // Curl around the bow and spread down both sides of the hull.
   let prev
   for(let i=0;i<=24;i++){
    const f=i/24
    const p=surface(v,(second?79:98)-f*(second?143:175),side*((second?1:10)+sqrt(f)*49+2*sin(17*f-3*t)))
    if(prev){
     ctx.globalAlpha=(1-f)**.72*(.82+.18*sin(f*23-4*t))
     path('#413928',[prev,p],5.7*v.s)
     path('#ffedbe',[[prev[0],prev[1]-1.7*v.s],[p[0],p[1]-1.7*v.s]],3.4*v.s)
     if(sin(f*43-t*5+side)>.1)oval('#ffefca',[p[0],p[1]-v.s*3.5],3.8*v.s,1.15*v.s)
    }
    prev=p
   }
   ctx.globalAlpha=1
  }
 }
 function trail(t){
  if(t<start||t>finish+4.8||(!second&&view(t).x>788))return
  const histories=[]
  for(let j=0;j<=80;j++){
   const age=j*.06,now=t-age
   if(now<start||now>=finish)continue
   histories.push({age,...view(now)})
  }
  for(const side of [-1,1]){
   let prev
   for(const v of histories){
    const age=v.age
    const w=side*(15+age*26+sin(7*age+2*t+side)*2.2+age*1.35*sin(3*age-t+side))*v.s
    const end=(second?56:77)*v.s
    const xy=[v.x-end*v.along-w*v.deep,v.y+.31*(w*v.along-end*v.deep)]
    if(prev){
     const light=.5+.3*sin(9*age-2.3*t+side)+.2*sin(23*age+3*t)
     const fade=(1-age/4.86)**1.24*(.45+.55*ease(light*1.7))
     ctx.globalAlpha=fade
     path('#514431',[[prev[0],prev[1]+1.5*v.s],[xy[0],xy[1]+1.5*v.s]],4.2*v.s)
     ctx.globalAlpha*=.56+.44*light
     path('#f7e5b9',[prev,xy],(1.7+2.4*light)*v.s)
     // Smaller crests within the V catch broken reflections.
     const inner=surface(v,-(second?56:77),.67*w/v.s)
     ctx.globalAlpha=fade*(.3+.67*light)
     oval('#d8d4b1',inner,(2+5*light)*v.s,1.45*v.s,.16*sin(age*4))
     if(light>.64)oval('#fff1d1',xy,4*v.s,1.45*v.s)
    }
    prev=xy
   }
  }
  ctx.globalAlpha=1
 }
 function band(top,offset,fn){
  ctx.save();ctx.beginPath();ctx.rect(0,top+offset,880,660-top);ctx.clip()
  ctx.translate(0,offset);fn();ctx.restore()
 }
 // Pigment coordinates travel with each subject, independently of the water.
 const anchors=new Float32Array(9)
 texture.userData={anchors,impacts}
 let active=false
 function update(time,eyeX=0,eyeY=0){
  const pass=Math.floor(time/period),t=time%period
  cycle=birdClock(time)
  const birdTime=time-cycle*period
  const live=(cycle>0)||(t>.4&&t<finish+3.35)
  if(!live&&!active)return
  impacts.fill(0);count=0
  active=live
  ctx.clearRect(0,0,880,920)
  if(live){
   const ducks=[duck(birdTime,1),duck(birdTime,0)]
   const craft=view(t)
   anchors.set([craft.x,craft.y,craft.s])
   ducks.forEach((d,i)=>anchors.set([d.x,d.y-d.alt,d.s],3+3*i))
   band(waterTop,260,()=>{
    ctx.globalAlpha=.58;boat(t,true)
    for(const d of ducks)if(d.alt<100){ctx.globalAlpha=.52*(1-d.alt/100);mallard(d,true)}
    ctx.globalAlpha=1;trail(t)
    rowing(t)
    for(const d of ducks)disturbance(birdTime,d)
   })
   band(0,0,()=>{
    // Project before clipping so a leaning viewer still sees the flock
    // enter and leave at the actual edges of the frame.
    ctx.save()
    ctx.translate(.014*eyeX,.014*eyeY)
    flock(t,pass)
    ctx.restore()
    boat(t,false)
    for(const d of ducks)footSpray(birdTime,d)
    for(const d of ducks)mallard(d,false)
   })
  }
  texture.needsUpdate=true
 }
 return {texture,update}
}
// Each painting owns its textures, relief and clock. Both use the same brush motion.
const common=`
uniform vec2 eye;
uniform float second;
varying vec2 point;
const vec2 dim=vec2(880.,660.);
`
const vertexShader=common+`
void main(){
 point=vec2(uv.x,1.-uv.y)*dim;
 // A fixed aperture. Each rigid plane is sampled with a uniform offset.
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=common+`
uniform sampler2D paintLayer,motion,far,actors;
uniform vec3 anchors[3];
uniform vec4 impacts[20];
uniform float t,fade;
// Only the narrow strip outside the opening uses reflected edge paint.
vec2 coords(vec2 p){return 1.-abs(1.-abs(p/dim));}
vec3 paint(vec2 q){return texture2D(paintLayer,coords(q)).rgb;}
// Adapted from Evening Passage's waves and reflected pigment transport.
// Compress wavelengths towards the bridge, crossing the current at two angles.
vec3 flow(vec2 q){
 // Perspective compresses the stroke spacing and the speed at both arches.
 // Downstream distance has one origin and one phase across the entire river.
 float h=max(0.,q.y-mix(432.,392.,second));
 float x=mix(q.x,880.-q.x,second),z=log(1.+h*.012)*86.;
 float swell=sin(.021*x-.23*z+1.42*t)+.67*sin(.034*x+.37*z-1.79*t)+.39*sin(.06*x-.51*z+2.23*t);
 float ripple=sin(.065*x+.84*z-2.85*t+swell*.61)+.51*sin(.094*x-1.29*z+3.43*t);
 float near=smoothstep(0.,mix(209.,249.,second),h);
 vec2 bend=vec2(swell*2.3+ripple*1.28,swell*.78+ripple*.49)*(.28+near);
 float phase=fract(t*.215+z*.013+x*.00071+.032*swell);
 vec2 drift=vec2((1.-2.*second)*(17.+near*14.),-3.6)*(.24+near);
 vec3 a=paint(q+bend-drift*(phase-.5));
 vec3 b=paint(q+bend-drift*(fract(phase+.5)-.5));
 float glint=.047*smoothstep(1.04,1.65,ripple+.28*swell)*(.34+near);
 return mix(b,a,smoothstep(.12,.88,1.-abs(phase*2.-1.)))+glint*vec3(1.,.9,.67);
}
// A single seven-second awakening, adapted from Autumn Water. Follow the
// painted channel from the arch, then the raised edges of the rooftops.
uniform float opening;
float bell(float d){return exp(-d*d);}
// Slow rising wisps. The plume widens as it drifts and loses contrast
// in the clouds. Sample the original paint to break up the soft edges.
float wisp(vec2 p,vec2 stack,float extent,float breeze,float seed){
 float h=stack.y-p.y;
 if(h<=0.||h>=extent||abs(p.x-stack.x)>112.)return 0.;
 float u=h/extent;
 float age=t-h/15.;
 float pulse=sin(age*1.13+seed)+.52*sin(age*2.3+seed*.7);
 float spread=3.1+u*(15.+3.*pulse);
 float center=stack.x+breeze*h*(.09+.55*u)+u*(9.*sin(.79*age+seed)+4.*pulse);
 vec2 brush=vec2(342.+(p.x-stack.x)*1.6,314.+19.*age+seed*27.);
 float grit=textureLod(paintLayer,coords(brush),2.).g-.4;
 float gap=(p.x-center)/spread+grit*.62;
 float body=bell(gap)+.46*bell((gap+.62*sin(age*1.31))*.62);
 float strength=.16+.043*pulse+.05*sin(.45*age+seed);
 return strength*body*smoothstep(0.,3.,h)*(1.-smoothstep(.12,1.,u))*clamp(1.+grit,.55,1.4);
}
vec3 awaken(vec3 live,vec2 q,vec3 mask){
 vec2 origin=mix(vec2(754.,478.),vec2(181.,442.),second);
 vec2 d=q-origin;
 float age=t;
 float source=length(d*vec2(.58,1.));
 float seed=bell((age-.48)/.31)*(bell(source/5.)+.48*bell(source/16.)+
   .72*bell(d.x/29.)*bell(d.y/1.6));
 float ring=bell((source-39.*max(age-.42,0.))/2.3)*bell((age-.87)/.38);
 vec3 still=paint(q);
 vec3 raised=still-textureLod(paintLayer,coords(q),3.3).rgb;
 float lip=smoothstep(.01,.18,still.r-paint(q+vec2(1.,3.)).r);
 float tooth=dot(raised,vec3(.4,.5,.1));
 float warmth=smoothstep(.01,.26,still.r-still.b);
 float pearl=smoothstep(.24,.78,live.g);
 float shimmer=sin(.37*q.y+.04*q.x+2.*age)+.6*sin(.73*q.y-.026*q.x-2.4*age);
 float along=clamp(d.y/(660.-origin.y),0.,1.);
 float centre=mix(754.-410.*along*along,181.+124.*along*along,second);
 float lane=abs(q.x-centre);
 float current=.55+2.23*along+.0036*lane+.012*max(0.,-d.y)
   +.058*shimmer+.52*tooth;
 float delay=age-current;
 float wet=mask.r;
 float crest=bell((delay-.1)/.21)+.37*bell((delay-.59)/.17);
 float silver=wet*(crest*(.18+.56*pearl)*(.69+.3*shimmer)+.54*ring);
 float climb=clamp((510.-q.y)/460.,0.,1.);
 float arrival=3.18+1.9*climb+.00145*abs(d.x)+.15*sin(q.x*.026+.01*q.y)
   +.1*sin(.049*q.x-.06*q.y)+.59*tooth-.13*warmth;
 float cloudAge=age-(5.41+.57*climb+.17*sin(.015*q.x)+tooth*.47);
 float bankAge=age-arrival;
 float gilt=bell((bankAge-.18)/.34)*(.026+.29*warmth+.16*pearl+.44*lip);
 float thread=bell((bankAge+.04)/.19)*smoothstep(.02,.19,tooth)*(.62+.4*warmth);
 float sky=mask.b*bell((cloudAge-.14)/.57)*(.095+.19*pearl+.13*lip);
 vec3 light=vec3(.73,.92,1.)*silver+vec3(1.,.78,.38)*
   (seed+(1.-wet)*((gilt+thread)*(1.-mask.b)+sky));
 float land=mix(smoothstep(-.18,.85,bankAge),smoothstep(-.18,.85,cloudAge),mask.b);
 float wake=mix(land,smoothstep(-.1,.42,delay),wet);
 float close=smoothstep(6.28,7.,age);
 vec3 base=mix(still,live,mix(wake,1.,close));
 return base+(1.-base)*min(light,vec3(.87))*smoothstep(0.,.16,age)*(1.-close);
}
void main(){
 // Compute visibility at the near roof. Never interpolate depth across
 // a tree, a building or the masonry. The bridge moves with the far house.
 vec2 nearPoint=point-eye*.016;
 vec2 farPoint=point-eye*.026;
 float rear=clamp((texture2D(far,coords(nearPoint)).a*255.-128.)/127.,0.,1.);
 vec2 q=rear>.5?farPoint:nearPoint;
 vec2 uv=coords(q);
 float gust=(.64+.36*sin(.91*t-.008*q.x))*sin(1.68*t-.016*q.x+.01*q.y)+.28*sin(3.22*t+.047*q.y+.03*q.x);
 vec3 mask=texture2D(motion,uv).rgb;
 vec2 wind=mask.g*vec2(1.65*gust,.58*gust);
 vec3 c=mix(paint(nearPoint+wind),texture2D(far,coords(farPoint+wind)).rgb,rear);
 if(mask.b>.001){
  // Two slow moving scales of cloud over fixed canvas tooth.
  vec2 p=q+vec2(13.*sin(.14*t+.003*q.x),2.*sin(.26*t+.014*q.x));
  float safe=texture2D(motion,p/dim).b;
  c+=mask.b*safe*.77*(textureLod(paintLayer,p/dim,2.).rgb-textureLod(paintLayer,uv,2.).rgb);
 }
 // Invert a single water plane. Its apparent depth falls linearly from
 // the bridge foot towards the frame. Use the bank mask only for occlusion.
 if(point.y>375.){
  float foot=mix(475.,443.,second);
  float slope=.026/(660.-foot);
  float depth=clamp((660.-point.y)*slope/(1.-eye.y*slope),0.,.026);
  vec2 water=point-eye*depth;
  float wet=texture2D(motion,coords(water)).r;
  float cover=mask.r;
  // Keep water paint off the bank. Both samples share one continuous
  // surface, even where its parallax differs from the bank above.
  if(cover>.001)c=mix(c,flow(water),cover*smoothstep(.0,.72,wet));
  // The artist signatures and the nearest reeds sit in the frame plane.
  float edge=smoothstep(mix(554.,536.,second),mix(605.,564.,second),point.y);
  float foreground=1.-smoothstep(.03,.75,texture2D(motion,coords(point)).r);
  c=mix(c,paint(point),edge*foreground);
 }
 // Independent sheets of the atlas hold reflected pigment and dry paint.
 // Their projection follows the same depth law as the river under the keel.
 float z=.026*clamp((660.-point.y)/(660.-mix(475.,443.,second)),0.,1.);
 vec2 r=point-eye*z;
 if(r.y>402.){
  float wave=sin(.39*r.y+.061*r.x-2.6*t)+.61*sin(.83*r.y-.033*r.x+3.1*t);
  vec2 bend=vec2(2.4*wave,.76*wave)*(.27+smoothstep(430.,645.,r.y));
  vec2 chop=vec2(0.);
  for(int i=0;i<20;i++){
   vec4 hit=impacts[i];
   if(hit.w<=0.)break;
   vec2 delta=(r-hit.xy)*vec2(1.,3.85);
   float dist=length(delta);
   float crest=dist/hit.w-4.-25.*hit.z;
   if(abs(crest+5.)<16.){
    float envelope=(1.-smoothstep(1.,16.,abs(crest+5.)))*(1.-hit.z/2.8);
    chop+=delta/max(1.,dist)*sin(.54*crest)*envelope*hit.w;
   }
  }
  vec2 shift=chop*vec2(4.,2.6);
  if(dot(shift,shift)>.01)c=mix(c,flow(r+shift),.86*texture2D(motion,coords(r)).r);
  bend+=shift*.68;
  vec4 reflection=texture2D(actors,(r+bend+vec2(0.,260.))/vec2(880.,920.));
  c=mix(c,reflection.rgb,reflection.a*texture2D(motion,coords(r)).r*(.77+.14*wave));
 }
 if(opening>.5&&t<7.)c=awaken(c,q,mask);
 if(point.y<255.){
  float smoke=second>.5?wisp(farPoint,vec2(394.,240.),105.,-.89,2.):
    wisp(nearPoint,vec2(199.,68.),85.,1.,1.)+.84*wisp(nearPoint,vec2(308.,173.),116.,.92,4.);
  c=mix(c,vec3(.87,.83,.74),smoke*smoothstep(1.,6.,t));
  // The birds cross in front of the skyline. Only their own painted
  // alpha controls visibility. The blue mask describes moving clouds.
  vec4 birds=texture2D(actors,point/vec2(880.,920.));
  c=mix(c,birds.rgb,birds.a);
 }
 vec4 ink=texture2D(actors,vec2(r.x,min(r.y,659.5))/vec2(880.,920.));
 vec2 hullDelta=abs(r-anchors[0].xy);
 float radius=max(.18,anchors[0].z);
 bool hull=hullDelta.x<145.*radius+4.&&hullDelta.y<85.*radius+4.;
 bool ducks=min(distance(r,anchors[1].xy),distance(r,anchors[2].xy))<40.;
 if((hull||ducks)&&r.x>0.&&r.x<880.&&r.y>1.&&r.y<660.){
  // Lift actual bristle and knife textures from the painted bank. Move
  // them in local coordinates so they stay locked to the subjects.
  vec3 local=anchors[0];
  for(int i=1;i<3;i++){
   if(distance(r,anchors[i].xy)<27.)local=anchors[i];
  }
  vec2 brushUV=(vec2(425.,428.)+(r-local.xy)*vec2(.83,1.25)/max(.78,local.z))/dim;
  vec3 broken=textureLod(paintLayer,brushUV,1.).rgb-textureLod(paintLayer,brushUV,4.).rgb;
  vec2 offset=clamp(vec2(broken.r+.43*broken.g,broken.b-.54*broken.r)*5.5,-1.65,1.65);
  vec2 size=vec2(880.,920.);
  vec4 scumble=texture2D(actors,min(r+offset,vec2(880.,659.5))/size);
  vec4 drag=texture2D(actors,min(r+offset*.62+vec2(1.2,-.45),vec2(880.,659.5))/size);
  float cover=ink.a*.21+scumble.a*.56+drag.a*.23;
  if(cover>.001){
   vec3 pigment=(ink.rgb*ink.a*.21+scumble.rgb*scumble.a*.56+drag.rgb*drag.a*.23)/cover;
   vec3 tooth=paint(r)-textureLod(paintLayer,coords(r),2.5).rgb;
   float haze=.085+.19*(1.-smoothstep(432.,574.,r.y));
   pigment+=clamp(broken*.55,-.125,.125)+tooth*.62;
   c=mix(c,pigment,cover*(1.-haze));
  }
 }
 gl_FragColor=vec4(c,fade);

}`
export async function riverScene(T,number,urls,pose){
 const group=new T.Group()
 const uniforms={eye:{value:new T.Vector2()},second:{value:number-1},fade:{value:1},t:{value:0}}
 const passage=typeof document==='undefined'?null:passagePainter(T,number)
 uniforms.opening={value:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:1}
 uniforms.actors={value:passage?.texture}
 uniforms.impacts={value:passage?.texture.userData.impacts}
 uniforms.anchors={value:passage?.texture.userData.anchors}
 const loader=new T.TextureLoader()
 await Promise.all(['paintLayer','motion','far'].map(async key=>{
  const tex=await loader.loadAsync(urls?.[key]||'./river'+number+'-'+key+'.webp')
  tex.flipY=false
  uniforms[key]={value:tex}
 }))
 const mesh=new T.PlaneGeometry(1,1)
 const layer=new T.Mesh(mesh,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
  depthWrite:false,depthTest:false,transparent:true}))
 layer.frustumCulled=false
 group.add(layer)
 let last,seconds=0
 function frame(time,x=0,y=0,opacity=1){
  passage?.update(time,880*x,-880*y)
  uniforms.t.value=time
  uniforms.eye.value.set(880*x,-880*y)
  uniforms.fade.value=opacity
 }
 return {group,frame,pause(){last=null},update(plane,now,opacity){
  const eye=pose(T,plane)
  const dt=last==null?0:(now-last)/1000
  last=now
  seconds+=dt
  const k=dt===0?1:1-Math.exp(-dt*14)
  const v=uniforms.eye.value
  frame(seconds,(1-k)*v.x/880+k*(eye?eye.x/eye.z:0),
   -(1-k)*v.y/880+k*(eye?eye.y/eye.z:0),opacity)
 }}
}
