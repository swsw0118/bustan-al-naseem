import {upperClear} from './mezzanine.js';
import {solids,ground} from './core.js';
import {poolFree} from './pool.js';
const {abs,max,min}=Math;
export function floorHeight(x,z,last=0){
 const u=abs(x),v=abs(z);
 if(v>=86.96)return min(3.65,(v-86.96)*.511+.069);
 if(u>=30.29&&u<=35.99&&v>=41.98&&v<60.02)return min(8.93,(v-41.98)*.4961+.063);
 if(last>7.41&&(u>=35.52&&u<=46.52&&v<=80.32||u>=30.29&&u<=36.25&&v>=59.93&&v<=70.03))return 8.93;
 for(const [a,b,w,d,h] of ground)if(abs(x-a)<w&&abs(z-b)<d)return h;
 return 0;
}
export function canStep(x,z,level){
 const u=abs(x),v=abs(z);
 if(u>58.85||v>108.59||!poolFree(x,z))return false;
 const stair=u>=30.24&&u<=36.04&&v>=41.72&&v<=60.12;
 if(stair&&(u<30.94||u>34.5))return false;
 if(abs(floorHeight(x,z,level)-level)>.337)return false;
 if(level>7.4&&!stair){
  const entry=u>30.7&&u<36.74&&v>59.924&&v<69.415;
  if(!entry&&(u<36.55||u>45.42||v>79.66))return false;
  if((abs(u-36)<1.184||abs(u-46)<1.184)&&abs(v-Math.round(v/20)*20)<1.217)return false;
  return upperClear(x,z)
 }
 for(let [a,b,w,d] of solids){
  if(d!==undefined){if(abs(x-a)<w+.266&&abs(z-b)<d+.266)return false}
  else if((x-a)**2+(z-b)**2<(w+.248)**2)return false
 }
 return true
}
