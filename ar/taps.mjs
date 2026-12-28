// Match the two gallery paintings. Listen for clicks only, so a tap that
// generates both pointer and compatibility mouse events counts once.
export function tripleTap(trigger){
 let previous=-Infinity,count=0
 function reset(){count=0;previous=-Infinity}
 function click(event){
  if(event.button!==0)return
  const gap=event.timeStamp-previous
  count=gap>=0&&gap<=650 ? count+1 : 1
  previous=event.timeStamp
  if(count===3){
   reset()
   trigger()
  }
 }
 return {click,reset}
}

// Both sea films have the same approach, impact and final swell.
// The hull animation also reads film.currentTime, so it follows this seek.
export function breach(film){
 const t=film.currentTime
 if(t>=60-.94 && t<60+11.5*2.27)return
 film.currentTime=60-.78
}
