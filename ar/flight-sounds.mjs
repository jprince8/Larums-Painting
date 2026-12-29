const rate=32000;
import {pose,entry,leadIn,duration} from './flight.mjs?v=gallery1';
import {touchdown,leave,perch,off,end,beat} from './visit.mjs';
export const soundEnd=touchdown+end;
export function flightSounds(){
 // Retarded time gives the propeller its pitch change on the pass.
 let seed=341,low=0,mid=0;
 function engine(l,r,age){
  for(let j=0;j<l.length;j+=128){
   const {p}=pose(age+j/rate),end=pose(age+(j+128)/rate).p;
   const d=p.length(),delta=(end.length()-d)/128;
   const pan=.68*Math.tanh(4*p.x/d);
   for(let i=j;i<Math.min(j+128,l.length);i++){
    const t=age+i/rate;
    const u=t-(d+delta*(i-j))/343;
    const phase=2*Math.PI*(27*u-.14*Math.max(0,u-25)**2)+.36*Math.sin(6*u)+.09*Math.sin(17*u);
    const noise=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1;
    low+=.12*(noise-low);mid+=.04*(low-mid);
    const beat=Math.cos(2*phase);
    const exhaust=Math.sin(4*phase+.68*Math.sin(phase))+.57*Math.sin(8*phase)+.27*Math.sin(12*phase);
    const gain=.093*(126/d)**1.35*Math.min(1,Math.max(0,(t-entry+leadIn)/leadIn))*Math.min(1,Math.max(0,(duration-t)/6));
    const sample=gain*(beat+.67*exhaust+(1+beat)**2*(low-mid)*1.45);
    l[i]+=sample*(1-pan);r[i]+=sample*(1+pan);
   }
  }
 }

 let air=0,bass=0,seedAir=93;
 const sat=x=>Math.min(1,Math.max(0,x));
 return (l,r,age)=>{
  if(age<duration)engine(l,r,age);
  if(age+l.length/rate<touchdown+leave)return;
  for(let i=0;i<l.length;i++){
   const t=age+i/rate-touchdown;
   const near=sat((t-leave)/1.67);
   const pass=sat((t-off+.02)*6)*sat((off+.54-t)*6);
   const flutter=.11*near*near*sat((perch+.13-t)*6)+.31*pass;
   const noise=(seedAir=(Math.imul(seedAir,1664525)+1013904223)>>>0)/2147483648-1;
   air+=.155*(noise-air);bass+=.029*(air-bass);
   const down=(.5-.5*Math.cos(beat(t)))**3;
   const pan=.52*(2*near-1)-.72*sat((t-off)*2.2);
   let sample=flutter*((.19+down)*(air-bass)+bass);
   for(const contact of [perch,perch+2.49]){
    const u=t-contact;
    if(u>0&&u<.09)sample+=.064*Math.exp(-74*u)*(noise+.67*Math.sin(3120*u));
   }
   l[i]+=sample*(1-pan);r[i]+=sample*(1+pan);
  }
 };
}
