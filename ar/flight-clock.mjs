import {triggerTime,repeatInterval} from './timing.mjs?v=two120'
import {entry,leadIn} from './flight.mjs?v=branch1'

export function flightAge(seconds){
 return seconds%repeatInterval-triggerTime+entry-leadIn
}
