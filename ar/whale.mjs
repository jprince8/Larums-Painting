import {whaleModel,spine} from './humpback.mjs?v=async1'
// Local coordinates in the water plane. The same body mechanics, plume
// and painted skin drive the gallery and the foreground AR mesh.
export function whalePainter(sheet,original,hide){
 const g=sheet.getContext('2d')
 const {sin,cos,PI,exp}=Math;
 const clip=x=>Math.min(1,Math.max(0,x));
 let seed;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function line(points,colour,width=0){
  g.beginPath();g.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
  if(width){g.strokeStyle=colour;g.lineWidth=width;g.stroke()}
  else{g.closePath();g.fillStyle=colour;g.fill()}
 }
 function dab(x,y,r,h,c){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,h,0,0,2*PI);g.fill()
 }
 // Use small passages of real knife work from sail and hull as broken colour.

 function pigment(x,y,w,h,left,top,width,height,opacity){
  g.save();g.clip();g.globalAlpha=opacity;
  const k=(original.naturalWidth||original.width)/1610;
  g.drawImage(original,(x+55)*k,(y+55)*k,w*k,h*k,left,top,width,height);
  g.restore()
 }
 let whale;
 // Each jet has its own launch point, angle and break-up time. Droplets
 // continue ballistically after the thin sheet between them has torn away.
 function plume(time,x,width,power,direction,front){
  if(time<0||time>3.1)return;
  seed=1234+Math.round(x*100)+front*291;
  for(let i=0;i<(power<65?16:36);i++){
   const side=rand()<.5?-1:1,u=rand(),root=x+side*width*u;
   const depth=(front?1:-1)*rand()*9;
   const speed=power*(.34+.68*rand())*(1-.4*u);
   const vx=side*(15+55*u)*(.6+rand()*.7)+direction;
   const start=time-.32*rand()-.19*u;
   const shade=['#f5dfbc','#fff2d2','#d9c8b7','#aeaaa7','#fff4da'][i%5];
   // An opaque aerated core climbs behind the finer droplets. The jet
   // widens at its foot and breaks into rough, overlapping scallops.
   if(i%3===0){
    const tau=start-.05;
    const high=speed*.92*tau-64*tau*tau;
    for(let k=0;k<13;k++){
     const u=k/13,skew=rand()-.5,crest=rand(),light=rand();
     if(tau<=0||high<=0)continue;
     const r=(2.6+width*.072)*(1.37-.86*u);
     const x1=root+vx*tau*u+skew*r*2.3,y1=depth-high*u+(crest-.5)*5;
     g.globalAlpha=clip(high/12)*clip(1.8-tau)*(.081+.162*light);
     line([[x1-r,y1+1],[x1+r*.42,y1-r*crest],[x1+r,y1+1],[x1-r*.6,y1+r*.87]],u>.67?'#fff1d2':light>.34?'#f3e5cf':'#cbc3b5');
     line([[x1-r,y1],[x1+r*.52,y1-1.2]],'#fff5d9',.86);
    }
   }
   for(let j=0;j<16;j++){
    const age=start-.24*rand();
    const v=speed*(.56+rand()*.63);
    const dx=vx+18*(rand()-.5),r=.3+rand()**2*2.5;
    const z=rand()-.5;
    if(age<=0)continue;
    const height=v*age-64*age*age;
    if(height<0)continue;
    const px=root+dx*age+4*z,py=depth-height;
    const a=clip(age*18)*clip(height*.24);
    if(j<5&&age<.74){
     g.globalAlpha=a*.32*(1-age/.74);
     line([[root-5,depth],[px-1.8,py],[px+1.6,py+3],[root+7,depth]],shade);
    }
    g.globalAlpha=a*(.29+.56*(1-j/22));
    line([[px,py],[px-dx*.032,py+(v-128*age)*.033]],shade,r*(1.24-.6*clip(age)));
    if(j%4===0)dab(px,py,.63,.51,'#fff7df');
   }
  }
  g.globalAlpha=1;
 }
 // Connected sheets of displaced water. Each section rises under the
 // initial impulse, curls outward, then spreads along the surface.
 function surge(age,centre,width,height,front){
  if(age<=0||age>3.25)return;
  seed=791+centre*7+front*516;
  const impact=width>50;
  for(let layer=0;layer<3;layer++){
   const crest=[],foot=[];
   const n=impact?100:58;
   const depth=front?4+layer*2:-7+layer*2;
   for(let j=0;j<=n;j++){
    const u=j*2/n-1,f=Math.abs(u);
    const dt=Math.max(0,age-.15*f-.066*layer);
    const drive=height*(front?.49:1)*(1-.19*layer);
    const shape=.49+.16*sin(12*u+layer)+.12*cos(17*u+front)+.12*sin(41*u+layer)+.23*rand();
    const lift=drive*shape*(1-f**5);
    const rise=clip(dt/.73);
    const high=lift*(1-(1-rise)**2)*exp(-2.55*Math.max(0,dt-.67)**2);
    const run=(impact?47:20)*(1-exp(-dt*1.3));
    const x=centre+u*(width+run)+dt*5;
    const y=depth+(rand()-.5)*3;
    crest.push([x+u*high*.6,y-high]);
    foot.push([x,y]);
   }
   const wall=crest.concat(foot.slice().reverse());
   const alpha=clip(age*6)*clip((2.45-age)*1.4);
   g.globalAlpha=alpha;
   line(wall,['#9e9385','#8b8780','#7f7a71'][layer]);
   g.save();g.clip();
   // The broad blue-grey foot turns warm ivory as the lip overturns.
   for(let j=1;j<n;j++){
    const [x,y]=crest[j],[bx,by]=foot[j];
    const reach=.26+rand()*.51,dx=bx-x,dy=by-y;
    line([[x-4,y-2],[x+4,y-2],[x+dx*reach+2,y+dy*reach],[x+dx*reach-2,y+dy*reach+5]],
      ['#e7cba558','#faf1da85','#aeb4ac67','#fff1cd78'][j%4]);
    line([[bx-8,by-1],[bx+4,by-5*rand()],[bx+10,by+1]],'#5b5c5e79');
   }
   g.restore();
   line(wall,'#f9e7ce1c');
   pigment(775,794,219,60,centre-width-75,-height,2*width+150,height+22,.18*alpha);
   for(let j=1;j<n;j++){
    const [x,y]=crest[j],r=rand()*2.4+.7;
    g.globalAlpha=alpha*clip((depth-y)/9)*.84;
    const dx=(x-centre)*.045;
    line([[x-r,y+3],[x+dx,y-r],[x+r,y+1],[x+1-dx,y+r*2]],j%3?'#f6e3bf':'#e1d8c4');
    line([[x+dx,y-r],[x,y+1],[x-dx,y+r*2.3]],'#fff3d7',1.1);
   }
   g.globalAlpha=1;
  }
 }
 // Each clump leaves the flank once. Save the launch position and a
 // fraction of its velocity so it can fall freely as the whale rolls away.
 seed=312
 const beads=[]
 for(let j=0;j<60;j++){
  const index=42+Math.floor(rand()*109)
  const start=.31+(150-index)*.008+.48*rand()
  const p=spine(start)[index],q=spine(start+.02)[index]
  const radius=10+9*Math.sin((index-42)/108*PI)
  const x=p.x-radius*p.d, y=p.y+radius*p.c
  if(y>=0)continue
  const vx=19*(q.x-p.x)+16*rand()-8
  const vy=15*(q.y-p.y)+14*rand()
  for(let k=0;k<7;k++){
   beads.push({x:x+4*rand()-2,y:y+4*rand()-2,z:12*rand()-6,
    vx:vx+11*rand()-5,vy:vy+14*rand()-7,at:start+rand()*.09,
    size:.26+.72*rand()**3,opacity:.33+.53*rand()})
  }
 }
 function runoff(t,view){
  // Match the view basis of the mesh. The water breaks into small
  // tapered flecks with short motion trails behind the animal.
  const ex=view?.x||0,ey=-(view?.y||0)
  const side=Math.hypot(1,ex),depth=Math.hypot(side,ey)
  for(const d of beads){
   const dt=t-d.at
   if(dt<0||dt>1.1)continue
   const x=d.x-155+d.vx*dt, y=d.y+dt*(d.vy+105*dt)
   const z=(ex*x+ey*y+d.z)/depth
   const w=1-z/400
   const px=155+(x-ex*d.z)/(side*w)
   const py=(y*depth-ey*z)/(side*w)
   if(py>=0)continue
   g.globalAlpha=d.opacity*clip(dt*9)*clip(-py/6)
   const len=Math.min(3.1,Math.abs(d.vy+210*dt)*.013)
   line([[px-d.vx*.013,py-len],[px,py]],'#fce9c9',d.size)
  }
  g.globalAlpha=1
 }
 function renderSheet(t,view){
  const scale=sheet.width/360;
  g.setTransform(scale,0,0,scale,0,180*scale);
  g.clearRect(0,-180,360,216);
  g.lineCap='round';
  function spray(front){
   surge(t-.04,124,29,35,front);
   surge(t-.61,103,22,25,front);
   surge(t-2.25,166,78,78,front);
   plume(t-2.28,169,69,110,4,front);
  }
  spray(0);
  if(t>-.25&&t<3.2){
   seed=312;
   g.save();g.beginPath();g.rect(0,-180,360,180);g.clip();
   whale??=whaleModel(hide)
   runoff(t,view)
   const {canvas}=whale(t,view)
   g.drawImage(canvas,0,-180,360,216)
   g.restore();
  }
  spray(1);

 }
 return {renderSheet,plume}
}
