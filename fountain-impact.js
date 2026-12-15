// The pool, the raised basins and the spray share these outlet patterns.
// Angles are measured from +Z. Radii and fall distances are in model metres.
export const fountainSites=[[0,-40,.891],[0,0,1.566],[0,40.8,1.16]];
export const tiers=[
  // count, clocking, landing radius, variation, wave scale
  [18,0,3.692,.074,1],
  [14,.173,2.301,.043,.81],
  [10,.09,1.27,.032,.59],
  [7,.31,.499,.022,.42]
];

export function landingRadius(tier,i) {
  return tier[2]+tier[3]*Math.sin(i*4.123+tier[0]);
}

const vec4=v=>'vec4('+v.slice(0,4).map(n=>n.toFixed(6)).join(',')+')';
export const wakeGLSL=`
  float sector(vec2 p,vec4 outlets){
    return floor((atan(p.x,p.y+1.e-7)-outlets.y)*(.15915494309*outlets.x)+.5);
  }
  vec2 outletAt(float i, vec4 outlets){
    float j=mod(i,outlets.x);
    float angle=6.283185307*j/outlets.x+outlets.y;
    return vec2(sin(angle),cos(angle))*(outlets.z+outlets.w*sin(j*4.123+outlets.x));
  }
  // XY normal perturbation in the same units as the pool wave texture.
  // Z is the fraction of aerated water at the impact.
  vec3 wavelet(vec2 q,float phase,float t,float footprint){
    float d=length(q);
    vec2 dir=q/max(d,.0001);
    float wave=d-(t+phase)*1.13;
    float fringe=sin(25.*wave+sin(5.*wave+phase))+.39*sin(48.*(wave+.079*t)+phase);
    float filterWave=1.-smoothstep(.037,.17,footprint);
    float slope=fringe*filterWave*smoothstep(.012,.12,d)*exp(-2.2*d)*(1.-smoothstep(.45,1.,d));
    vec2 curl=sin(q*65.+sin(q.yx*48.-t*7.1)+vec2(6.7,-8.3)*t+phase);
    vec2 bubble=sin(vec2(101.,91.)*q+2.6*curl.yx+phase);
    float froth=.67+.33*bubble.x*bubble.y*(1.-smoothstep(.008,.037,footprint));
    float spray=1.-smoothstep(.015,.147+curl.x*.044+.018*curl.y,d);
    return vec3(dir*slope*1.26+bubble*spray*.82*filterWave,spray*froth*.79);
  }
  vec3 tierWake(vec2 p,float t,vec4 outlets,float size,float footprint){
    float a=abs(length(p)-outlets.z);
    if(a>size+outlets.w)return vec3(0.);
    float i=sector(p,outlets);
    vec2 centre=outletAt(i,outlets);
    vec3 result=wavelet((p-centre)/size,mod(i,outlets.x)*1.735,t,footprint/size);
    // Include the nearest neighbouring wave wherever the two can overlap.
    if(outlets.z<outlets.x*size*.322){
      float j=i+sign(dot(p,vec2(centre.y,-centre.x)));
      result+=wavelet((p-outletAt(j,outlets))/size,mod(j,outlets.x)*1.735,t,footprint/size);
    }
    return result;
  }
`;
export const bowlWakeGLSL=wakeGLSL+`
  vec3 bowlWake(vec2 p,float t,float level,float footprint){
    vec3 result=vec3(0.);
    if(level<2.)result=tierWake(p,t,${vec4(tiers[1])},${tiers[1][4]},footprint);
    else if(level<4.)result=tierWake(p,t,${vec4(tiers[2])},${tiers[2][4]},footprint);
    else result=tierWake(p,t,${vec4(tiers[3])},${tiers[3][4]},footprint);
    return result;
  }
`;
export const fountainImpactGLSL=wakeGLSL+`
  vec3 fountainImpacts(vec2 p,float t){
    float footprint=length(fwidth(p));
    vec3 result=vec3(0.);
    ${fountainSites.map(([x,z,s])=>`
      if(abs(p.y-${z.toFixed(1).replace('-',' -')})<${(4.85*s).toFixed(4)}) {
        result=tierWake((p-vec2(${x.toFixed(1)},${z.toFixed(1)}))/${s},
          t/${Math.sqrt(s).toFixed(6)},${vec4(tiers[0])},1.,footprint/${s});
      }`).join('')}
    return result;
  }
`;
