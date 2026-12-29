// Isolated chalk studies. Coordinates on the 1536 x 1024 source sheet.
// Rigid bones share a pivot at each joint. The heel moves at road speed
// for the whole stance phase, including the short double support.
// At road speed the oak clears in ~17.5 s, the walker in ~27 s
// and the last rook in ~18 s. Allow for the next entrance off screen.
export function encounter(seconds){
 if(seconds<30)return [-1,0]
 const phase=(seconds-30)%100
 if(phase<18)return [0,phase]
 if(phase>=31&&phase<60)return [1,phase-31]
 if(phase>=71&&phase<90)return [2,phase-71]
 return [-1,0]
}
// Seconds from walker entry to full lift, as the horse catches up.
// Keep both people on one clock regardless of camera position.
export const waveCrest=6.18
// Shoulder yaw is separate from the pelvis. The raised arm travels in a
// vertical plane through the shoulder, its normal following the chest.
// Positive flexion always brings the wrist towards the front of the body.
export function walkerPose(t,look=0){
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 const greeting=t-waveCrest
 const hold=(a,b,c,d)=>smooth((greeting-a)/(b-a))*smooth((d-greeting)/(d-c))
 const gaze=.5*hold(-1.69,-.61,1.22,2.34)
 const chest=hold(-1.54,-.39,1.03,2.19)
 const raise=hold(-.88,0,.35,1.36)
 const bend=hold(-.94,-.08,.43,1.27)
 const sway=Math.cos(t*2*Math.PI/1.28-.27)
 const yaw=.34+.21*look+1.32*chest
 const axis=yaw+1.04*raise
 const angle=(-.35-.27*sway)*(1-raise)+1.77*raise
 const flex=.73+.38*bend
 const shoulder=[916-85*Math.sin(yaw),371-12*raise,85*Math.cos(yaw)]
 function link([x,y,z],l,a){
  const reach=l*Math.sin(a)
  return [x+reach*Math.cos(axis),y+l*Math.cos(a),z+reach*Math.sin(axis)]
 }
 const elbow=link(shoulder,153,angle)
 const wrist=link(elbow,113,angle+flex)
 const tip=link(wrist,53,angle+flex+.14*raise)
 const headX=Math.max(shoulder[0]+30,953-11*(1+.58*look)-76*gaze)
 return {shoulder,elbow,wrist,tip,gaze,chest,raise,flex,headX}
}
// Move at constant velocity in the painting's 3D space. Before
// liftoff only the moving road carries a bird. After liftoff its
// velocity relative to the ground adds to the tracking camera speed.
export function rookPose(age,i,look=0){
 const launch=[2.78,3.19,3.74][i],t=age-launch,u=Math.max(0,t)
 const road=120,back=[134,91,66][i],climb=[97,70,63][i]
 const groundX=1708+(i-1)*140-road*Math.min(age,launch)
 const groundY=550+(.068+.042*look)*(groundX-720)
 const start=.405-.024*i
 const f=Math.min(1,Math.max(0,(groundY-480)/217))
 const depth=61-120*f*f*(3-2*f)
 // Project both coordinates, wing span and camera disparity with
 // one reciprocal distance. A straight path stays straight in AR.
 const scale=1/(1+.112*u)
 const x=720+(groundX-720-(road+back)*u)*scale+look*(61+(depth-61)*scale)
 const y=360+(groundY-90*start-360-climb*u)*scale
 return {t,u,x,y,away:1-scale,size:start*scale}
}
export function roadside(T,sheet){
 const canvas=document.createElement('canvas')
 canvas.width=800;canvas.height=720
 const g=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas)
 texture.flipY=false;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
 const tau=2*Math.PI
 let last='',centre=0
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
 function smooth(x){
  x=Math.min(1,Math.max(0,x))
  return x*x*(3-2*x)
 }
 function gesture(t,start,up,hold,down){
  return smooth((t-start)/up)*(1-smooth((t-start-up-hold)/down))
 }
 function walker(t,look){
  // A shallow three-quarter view down the road. The near shoulder
  // and heel project left as the eye moves towards the horse's nose.
  const turn=1+.58*look
  const {shoulder,elbow,wrist,tip,gaze,chest,raise,headX}=walkerPose(t,look)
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
  pivot(915,712,.018*s-.065*chest,()=>{
   // The dark coat continues behind the lifted sleeve.
   g.fillStyle='#161317';g.beginPath();g.ellipse(897,565,83,194,.13,0,tau);g.fill()
   const sleeve=[[845,371],[905,331],[961,354],[902,506],[950,672],[880,685],[833,599],[819,509]]
   g.save()
   g.translate(903,0);g.scale(1+.105*turn+.105*chest,1);g.translate(-903,0)
   clip([[675,305],[1065,302],[1015,486],[1066,677],[1010,679],[1026,776],[929,797],[871,754],[677,799]],()=>{
    g.save();g.beginPath();g.rect(0,0,1536,1024)
    for(const [x,y] of sleeve)g.lineTo(x,y)
    g.closePath();g.clip('evenodd');g.drawImage(sheet,0,0);g.restore()
   })
   g.restore()
   // The coat opening travels around the chest as the head leads
   // the turn. Keep the scarf trailing in the direction of travel.
   if(chest>0){
    g.save();g.globalAlpha=chest
    g.translate(983-129*chest,0)
    g.transform(1,0,.095,1,0,0)
    g.drawImage(sheet,959,356,33,335,-55,357,33,335)
    g.restore()
   }
   // Project the shadow under the brim and the lit edge of the nose
   // separately, so the profile turns through frontal without flipping.

   g.save();g.translate(headX,297-12*gaze)
   g.rotate(.034*s-.074*turn-.155*gaze)
   g.fillStyle='#171317';g.beginPath();g.ellipse(0,1,53,54,0,0,tau);g.fill()
   if(gaze>0){
    g.save();g.globalAlpha=gaze
    g.translate(36-87*gaze,-3)
    g.fillStyle='#1a1416';g.beginPath();g.moveTo(16,-25);g.lineTo(-3,-18)
    g.lineTo(-19,5);g.lineTo(-10,7);g.lineTo(-6,29);g.lineTo(19,31);g.fill()
    clip([[-2,-17],[-19,4],[-8,5],[-2,0],[6,1],[13,-16]],()=>{
     g.drawImage(sheet,841,463,39,38,-19,-29,48,64)
    })
    g.restore()
   }
   g.translate(-959,-288)
   piece([[843,166],[1070,166],[1060,289],[974,281],[875,271],[844,274]])
   g.restore()

   // Place each painted sleeve along a projected bone. The shoulder and
   // elbow are shared endpoints, with a rounded overlap beneath the cuff.
   function bone(a,b,from,to,shape,width=1){
    const dx=b[0]-a[0],dy=b[1]-a[1],sx=to[0]-from[0],sy=to[1]-from[1]
    g.save();g.translate(a[0],a[1]);g.rotate(-Math.atan2(dx,dy))
    g.scale(width,Math.hypot(dx,dy)/Math.hypot(sx,sy))
    g.rotate(Math.atan2(sx,sy));g.translate(-from[0],-from[1])
    piece(shape);g.restore()
   }
   g.lineCap='round';g.strokeStyle='#19151a';g.lineWidth=63
   g.beginPath();g.moveTo(...shoulder.slice(0,2));g.lineTo(...elbow.slice(0,2));g.lineTo(...wrist.slice(0,2));g.stroke()
   bone(shoulder,elbow,[911,371],[857,511],[[839,380],[872,342],[907,329],[959,351],[913,485],[896,524],[860,543],[826,523],[823,493]])
   bone(elbow,wrist,[857,511],[894,605],[[823,500],[899,485],[925,555],[931,599],[854,628],[839,581],[827,546]],.94)
   // Relax the curled fingers into a small open palm.
   bone(wrist,tip,[894,605],[913,663],[[858,616],[927,586],[945,643],[925,678],[892,673],[871,641]],.91)
   if(raise>0){
    g.save();g.globalAlpha=raise;g.translate(tip[0],tip[1])
    g.rotate(-Math.atan2(tip[0]-wrist[0],tip[1]-wrist[1]))
    clip([[-18,-11],[-16,23],[-11,23],[-10,31],[-5,32],[-2,35],[4,35],[7,32],[13,33],[17,25],[18,7],[27,14],[30,11],[25,-4],[15,-15]],()=>{
     g.drawImage(sheet,879,634,47,27,-20,-11,40,48)
    });g.restore()
   }
  })
 }
 function rook(age,i,look,pose){
  const {t,u,x,y,away,size}=pose
  const crouch=gesture(t,-.31,.19,.025,.12)
  const open=smooth((t+.095)/.21)
  const phase=tau*((2.68-.13*i)*u+.42*(1-Math.exp(-2.8*u))+.044*Math.sin(4*u+i)*open)
  // Rooks keep beating their wings. Ease the amplitude after the
  // hard launch strokes and stagger effort across the flock.
  const effort=1-.19*away+.075*away*Math.sin(3*u+i)
  g.save();g.translate(x-centre,y-695);g.scale(size,size)
  if(u<.38){
   g.save();g.globalAlpha=.38*(1-smooth(u/.38));g.fillStyle='#0e0b10'
   g.beginPath();g.ellipse(0,90+u*95,118,15,0,0,tau);g.fill();g.restore()
  }
  if(open<1){
   g.save();g.globalAlpha=1-open
   // Bend above the toes without shifting the point of contact.
   g.translate(0,90);g.scale(1,1-.14*crouch);g.translate(-1294,-300)
   const peck=gesture(t,-1.64+.15*i,.21,.09,.24)
   pivot(1290,289,-.33*peck+.11*smooth((t+.68)/.26),()=>{
    g.drawImage(sheet,1130,62,380,251,1130,62,380,251)
   })
   g.restore()
  }
  if(open>0){
   g.globalAlpha=open
   // Foreshorten the body along its heading. The near wing sweeps
   // towards the eye while the far shoulder recedes above the back.
   const yaw=.51+.19*look
   g.rotate(.085+.023*Math.sin(phase)*effort)
   g.scale(Math.cos(yaw),1)
   g.translate(-14,-20)
   // Sweep the wings back and fold on the recovery. The far wing
   // remains behind the head. The feather tips trail the shoulder.
   function wing(far){
    const a=phase+(far?.075:0)
    const recovery=Math.max(0,-Math.sin(a))
    const reach=1-.28*recovery*effort
    const h=effort*Math.cos(a+.13*Math.sin(a))
    const sweep=effort*Math.sin(a-.32)
    g.save()
    if(far){g.translate(18,-16);g.globalAlpha*=.79}
    const top=smooth((h+.19)/.38)
    for(const up of [true,false]){
     const alpha=up?top:1-top
     if(alpha<=0)continue
     g.save();g.globalAlpha*=alpha
     const span=(.11+.89*Math.abs(h))*reach
     // Both wings trail the shoulder in the direction of the tail.
     // Use the separate upstroke and downstroke paintings at the turn.
     const width=(far?.63:.92)*reach
     const skew=(far?-.35:.65)*Math.sin(yaw)*(.52+.48*Math.abs(Math.sin(a)))
     g.transform(width,.075*sweep,(up?skew:-skew)-.14*sweep,span*(far?.86:1),0,0)
     if(up){
      g.translate(-1271,-537)
      piece([[1251,535],[1302,437],[1444,316],[1519,305],[1519,473],[1411,528],[1374,565],[1295,566]])
     }else{
      g.translate(-1277,-749)
      piece([[1253,748],[1302,720],[1396,777],[1382,901],[1278,979],[1166,980],[1200,849]])
     }
     g.restore()
    }
    g.restore()
   }
   wing(true)
   // Use the long flying silhouette and draw the legs up beneath it.
   const tuck=smooth(u/.29)
   if(tuck<1){
    g.save();g.translate(17,54);g.rotate(-1.24*tuck);g.scale(1,1-tuck)
    g.drawImage(sheet,1220,253,100,54,-63,0,100,54);g.restore()
   }
   g.save();g.translate(-1271,-537)
   piece([[1142,553],[1177,515],[1236,505],[1262,524],[1316,537],[1365,560],[1506,628],[1506,670],[1252,642],[1163,570]])
   g.restore()
   wing(false)
  }
  g.restore()
 }
 return {texture,update(kind,age,look=0){
  if(kind<0)return 0
  const key=kind===0?'tree':kind+'-'+Math.floor(age*60)+":"+Math.round(look*150)
  if(key===last)return centre
  last=key
  g.clearRect(0,0,800,720)
  g.save();g.translate(400,703)
  if(kind===0)oak()
  else if(kind===1)walker(age,look)
  else{
   // Keep the moving texture centred on the projected flock.
   const flock=[0,1,2].map(i=>rookPose(age,i,look))
   centre=(flock[0].x+flock[2].x)/2
   for(let i=2;i>=0;i--)rook(age,i,look,flock[i])
  }
  g.restore();texture.needsUpdate=true
  return centre
 }}
}
