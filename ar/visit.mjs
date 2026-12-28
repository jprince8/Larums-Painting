// The car touches down at route knot 17. The remaining times start at touchdown.
export const touchdown=34,leave=3.55,travel=1.68,rest=5.05;
export const perch=leave+travel,off=perch+rest,end=off+.61;
// Share the downstroke timing between the model and the near-field flutter.
export function beat(u){
 const q=Math.max(0,Math.min(1,(u-leave)/travel));
 return Math.PI*2*(9.75*(u-leave)-.74*q*q)+.43*Math.sin(19*u);
}
