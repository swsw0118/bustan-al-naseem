// Time, position at eye level, yaw and pitch in radians, vertical FOV.
export const track=[
 [0,-9.713,1.68,51.108,-.192,.302,78],
 [3.3,-9.523,1.685,49.768,-.183,.288,77],
 [6,-9.355,1.697,46.354,-.358,.205,74],
 [9.2,-8.63,1.663,42.24,-.985,.145,73],
 [11,-8.01,1.632,40.05,-1.321,.054,71],
 [13.31,-8.367,1.608,37.251,-1.49,.208,75],
 [16.76,-9.511,1.672,31.744,-1.507,.901,80],
 [19.5,-9.891,1.697,27.215,-1.19,1.251,84],
 [23.8,-8.881,1.69,20.57,-.524,1.132,85],
 [26.1,-7.181,1.684,17.823,-.42,1.134,84],
 [28.569,-5.243,1.68,16.684,-.369,.91,82],
 [32.7,-1.21,1.682,15.429,-.118,.364,79],
 [36,1.115,1.68,15.106,.061,.253,76]
];
export const oliveTrack=[
 [0,-22.9,1.68,46.25,-1.157,.116,65],
 [2.55,-21.78,1.68,45.84,-1.244,.115,66],
 [5.73,-17.34,1.675,44.91,-1.385,.09,71],
 [8.86,-12.54,1.686,43.643,-1.269,.121,74],
 [11.57,-8.59,1.675,42.966,-1.221,.16,74],
 [14.03,-7.625,1.68,41.88,-1.059,-.143,69],
 [16.04,-7.774,1.677,40.046,-1.237,.051,71],
 [18.46,-8.67,1.682,37.21,-1.523,.469,76],
 [21.12,-9.43,1.68,33.55,-.746,.931,80],
 [23.17,-9.61,1.682,31.03,-.267,1.052,82],
 [25.14,-9.65,1.676,30.27,.154,1.007,82],
 [27.62,-9.788,1.687,31.82,1.267,.566,80],
 [30.04,-9.505,1.676,35.96,2.179,.215,77],
 [33.48,-9.243,1.682,41.68,1.939,.145,73],
 [36.65,-13.508,1.68,43.95,1.889,.169,70],
 [39.76,-18.023,1.688,44.972,1.697,.239,69],
 [42.64,-21.799,1.679,45.903,.345,.571,72],
 [45.55,-22.867,1.68,46.25,-.826,.327,69],
 [48,-22.9,1.68,46.25,-1.157,.116,65]
];
// Through the lemon arcade, then up the east stair to the sea-facing salon.
// Y on the flight is sampled from its continuous walking surface.
const galleryTrack=[
 [0,40.864,1.68,8.14,-2.825,.146,69],
 [2.57,40.576,1.68,11.524,-2.339,.202,69],
 [5.24,40.272,1.68,15.046,-1.674,.227,70],
 [7.32,40.645,1.68,17.851,-1.658,.143,71],
 [10.96,42.034,1.68,23.44,-2.966,.088,69],
 [14.84,41.101,1.68,30.564,-3.37,.164,72],
 [17.831,40.274,1.68,34.596,-4.108,.123,69],
 [21.777,34.331,1.68,36.281,-4.184,.326,75],
 [23.816,33.229,1.68,38.779,-3.379,.417,76],
 [25.5,33.13,1.68,41.83,-3.134,.39,69],
 [30.2,33.187,5.014,48.819,-3.31,.522,72],
 [33.79,33.16,7.51,54.063,-3.386,.393,73],
 [37.72,33.03,10.61,60.14,-3.018,.134,71],
 [40.26,33.394,10.61,63.65,-2.123,.073,69],
 [43.36,37.287,10.61,64.541,-1.398,-.043,71],
 [46.96,41.04,10.61,64.694,-1.546,-.251,64],
 [49.24,41.461,10.61,64.54,-1.596,-.288,63],
 [52.57,41.567,10.61,63.48,-.144,.238,78],
 [55.64,41.328,10.61,59.227,.237,.309,78],
 [59.174,41.064,10.61,54.232,1.283,.425,76],
 [63.12,40.253,10.61,50.036,1.084,.38,73],
 [67,38.605,10.61,48.132,.787,.469,74]
];
function itinerary(track){
const end=track[track.length-1][0];
function path(t){
 let j=1;while(j<track.length-1&&track[j][0]<t)j++;
 const a=track[j-2]||track[0],b=track[j-1],c=track[j],d=track[j+1]||c,dur=c[0]-b[0],s=Math.min(1,Math.max(0,(t-b[0])/dur)),u=1-s;
 const pose=b.map((v,i)=>{
  let m1=(c[i]-a[i])/(c[0]-a[0])*dur,m2=(d[i]-b[i])/(d[0]-b[0])*dur;
  if(j===1)m1=0;if(j===track.length-1)m2=0;
  return v*(1+2*s)*u*u+c[i]*(1+2*u)*s*s+m1*s*u*u-m2*u*s*s;
 }).slice(1);
   if(track===galleryTrack){
   const u=t<38?(pose[2]-42)/18:1;
   // Ease the vertical velocity over the first and last two treads.
   const eased=a=>a<=0?0:a<.036?a*a*(.072-a)/(.036*.036):a;
   pose[1]=1.68+8.93*(u<.5?eased(u):1-eased(1-u));
 }
  return pose;
}
// Parameterize the camera stride by ground distance so that the first
// step eases in and the final step stops as the walk slows.
const samples=60,phaseAt=new Float32Array(samples*end+1),strideAt=new Float32Array(phaseAt.length);
let last=path(0);
for(let i=1;i<phaseAt.length;i++){
 const p=path(i/samples),d=Math.hypot(p[2]-last[2],p[0]-last[0]);
 const length=.632+.172*Math.min(2,d*samples);
 phaseAt[i]=phaseAt[i-1]+2*Math.PI*d/length;
 strideAt[i]=d*samples;
 last=p
}
function along(arr,t){
 let i=Math.max(0,Math.min(t*samples,arr.length-1)),j=Math.floor(i);
 return arr[j]+(i-j)*((arr[j+1]??arr[j])-arr[j])
}
function tourSteps(before,t,fn){
 if(t<=before||before<0)return;
 const index=p=>Math.floor((p+Math.PI*.5)/(Math.PI*2));
 const a=along(phaseAt,before),b=along(phaseAt,t);
 for(let i=index(a)+1;i<=index(b);i++){
  const contact=before+(2*Math.PI*i-Math.PI*.5-a)/(b-a)*(t-before);
  const v=along(strideAt,contact);
  if(v>.28)fn(v,i%2?-1:1,contact)
 }
}
function trace(t,steps=1){
 const pose=path(t);
 // A restrained footfall in the guided walk. Slow the steps at the ends.
 const ramp=Math.min(1,t/5,(end-t)/4.8);
 const weight=Math.max(0,ramp*ramp*(3.-2.*ramp))*steps;
 const phase=along(phaseAt,t);
 const drift=.013*Math.sin(phase/2)*weight;
 pose[0]+=drift*Math.cos(pose[3]);pose[2]-=drift*Math.sin(pose[3]);
 pose[1]+=.017*weight*Math.sin(phase);
 pose[4]+=.0011*weight*Math.cos(phase);
 return pose
}

return {trace,tourSteps,end}
}
export const mainRoute=itinerary(track),oliveRoute=itinerary(oliveTrack),galleryRoute=itinerary(galleryTrack);
export const {trace,tourSteps}=mainRoute;
