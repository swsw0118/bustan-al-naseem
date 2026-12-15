import * as THREE from 'three';
import oliveBark from './olivebark.jpg';
import { SUN } from './sun.js';

const {sin, cos, PI, sqrt, abs, floor, pow, min, max, round} = Math;
const tau = PI * 2;
const vec = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const polar = (a,w,h) => vec(cos(a)*w,h,sin(a)*w);
const clamp = x => min(1,max(x,0));
const lerp = (a,b,x) => a+x*(b-a);
const rgb = (r,g,b) => 'rgb('+round(r)+','+round(g)+','+round(b)+')';
function random(seed) {
  return (a=0,b=1) => {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return a + (b-a) * seed / 4294967296;
  };
}

// Start decoding at the same time as the other stone and plaster textures.
const barkMap = new THREE.TextureLoader().load(oliveBark);
barkMap.colorSpace = THREE.SRGBColorSpace;
barkMap.wrapS = barkMap.wrapT = THREE.RepeatWrapping;
barkMap.anisotropy = 8;

// Each tile is a whole spray of paired, slender blades. The single-leaf
// tile is for shoots close enough to show individual curved leaf surfaces.
function branchAtlas() {
  const rand = random(379), c = document.createElement('canvas');
  c.width=2048; c.height=1024;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.lineCap='round';
  const forward=(p,a,d)=>({x:p.x+sin(a)*d,y:p.y-cos(a)*d});
  function stem(a,b,w,color) {
    ctx.strokeStyle=color;ctx.lineWidth=w;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  function blade(p,a,len,w,k,conifer,single=false) {
    const silver=!conifer && !single && rand()<.165;
    const [r,g,b]=conifer ? [105,137,71] : silver ? [167,186,147] : [124,162,70];
    const tint=rand(-.11,.13), twist=rand(-.96,.94)*w;
    const color=t=>rgb(r*k*(t+tint),g*k*t,b*k*(t-tint*.45));
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);
    ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(-w,-len*.23,-w+twist,-len*.64,twist,-len);
    ctx.bezierCurveTo(w+twist,-len*.65,w,-len*.24,0,0);
    ctx.fillStyle=color(rand(.87,.99));ctx.fill();
    ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(-w,-len*.23,-w+twist,-len*.64,twist,-len);
    ctx.quadraticCurveTo(twist*.29,-len*.45,0,0);
    ctx.fillStyle=color(rand(1.06,1.28));ctx.fill();
    if(!conifer) {
      ctx.strokeStyle=color(1.38);ctx.lineWidth=single?5:.69;
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.quadraticCurveTo(twist*.29,-len*.45,twist*.86,-len*.9);ctx.stroke();
    }
    ctx.restore();
  }
  for(let tile=0;tile<8;tile++) {
    const conifer=tile>=6;
    ctx.save(); ctx.translate((tile%4)*512, tile<4?512:0);
    ctx.beginPath();ctx.rect(6,6,500,500);ctx.clip();
    let p={x:256,y:504};
    if(tile===5) {
      blade(p,0,496,128,1,false,true);ctx.restore();continue;
    }
    const straight=rand(-.094,.094), count=conifer?17:tile+10;
    let yaw=straight;
    for(let j=0;j<count;j++){
      const t=j/(count-1);
      yaw += rand(-.18,.18)-yaw*.36;
      const a=straight*.68+yaw*.56+.09*sin(t*7+tile);
      const q=forward(p,a,434/count);
      stem(p,q,lerp(conifer?13:6,1.45,t),conifer?'#564f2a':'#816636');
      for(let d=0;d<(conifer?2:1);d++) {
        const side=((j+d)%2)*2-1;
        let b=a+side*rand(.69,1.32)*(1-.49*t);
        const n=conifer?7:6;
        const extent=rand(.8,1.21)*min(204,231*(1-.81*t*t));
        const light=rand(.78,1.08)*(.8+t*.24);
        let prev=p;
        for(let i=1;i<=n;i++) {
          const s=i/n;
          b+=side*rand(-.26,.18);
          const next=forward(prev,b,extent/n);
          stem(prev,next,lerp(conifer?6:3.1,.93,s),conifer?'#646032':'#7b7035');
          for(let sign=-1;sign<2;sign+=2) {
            const angle=b+sign*rand(.29,1.26);
            const brightness=light*rand(.84,1.12)*(.8+.4*s);
            if(conifer) {
              blade(next,angle,rand(21,37),rand(8,11),brightness,true);
              const tip=forward(next,angle,rand(11,25));
              for(let w=-2;w<=2;w++) {
                blade(tip,angle+w*.28,rand(12,28),rand(2.3,5.7),brightness*rand(.78,1.23),true);
              }
            } else blade(next,angle,rand(26,49),rand(3.9,8.1),brightness,false);
          }
          prev=next;
        }
        blade(prev,b,rand(27,54),7.8,light*1.24,conifer);
      }
      p=q;
    }
    blade(p,straight,52,7.1,1.22,conifer);
    ctx.restore();
  }
  const bytes=ctx.getImageData(0,0,c.width,c.height).data;
  // Bleed colour past the cutout to keep distant edges from going black.
  for(let i=0;i<bytes.length;i+=4) if(!bytes[i+3]) {
    const fir=i<2048*512*4 && i%8192>=4096;
    bytes[i]=fir?92:122;bytes[i+1]=fir?133:154;bytes[i+2]=fir?65:80;
  }
  const texture=new THREE.DataTexture(new Uint8Array(bytes.buffer),c.width,c.height);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.flipY=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.generateMipmaps=texture.needsUpdate=true;
  texture.anisotropy=2;
  return texture;
}

function batch() {
  return { pos:[], uv:[], norm:[], color:[], index:[] };
}
function meshOf(buffer,material,name) {
  const geometry=new THREE.BufferGeometry();
  for(const [key,data,stride] of [['position',buffer.pos,3],['normal',buffer.norm,3],['color',buffer.color,3],['uv',buffer.uv,2]]) {
    geometry.setAttribute(key,new THREE.Float32BufferAttribute(data,stride));
  }
  geometry.setIndex(buffer.index);
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

// A sparse, seamless patch field for the pale crust of lichen that survives
// on older bark. The tiny dark boundaries break up the broader colour wash.
function lichenMap() {
  const rand=random(2189),n=512;
  const patch=new Float32Array(n*n);
  for(let size=6;size<n;size*=2){
    const field=Float32Array.from({length:size*size},()=>rand(-1,1));
    const amplitude=.32*pow(6/size,.42);
    for(let y=0;y<n;y++){
      const fy=y*size/n,j=floor(fy),top=j*size,bottom=((j+1)%size)*size;
      const dy=fy-j,t=dy*dy*(3-2*dy);
      for(let x=0;x<n;x++) {
        const fx=x*size/n,i=floor(fx),k=(i+1)%size;
        const dx=fx-i,s=dx*dx*(3-2*dx);
        patch[y*n+x]+=amplitude*lerp(lerp(field[top+i],field[top+k],s),
          lerp(field[bottom+i],field[bottom+k],s),t);
      }
    }
  }
  const data=Uint8Array.from(patch,v=>255*clamp(.5+v+rand(-.056,.056)));
  const map=new THREE.DataTexture(data,n,n,THREE.RedFormat);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}

// Fade the millimetre-scale bump as it falls below one pixel. Deriving
// height from the same grain as the albedo keeps every groove in register.
function barkMaterial() {
  const bark = new THREE.MeshLambertMaterial({
    map:barkMap, bumpMap:barkMap, bumpScale:.011, vertexColors:true
  });
  const crust=lichenMap();
  bark.onBeforeCompile=shader=>{
    shader.uniforms.lichen={value:crust};
    shader.fragmentShader='uniform sampler2D lichen;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`
      #include <map_fragment>
      float patches=texture2D(lichen,vMapUv).r+.29*sampledDiffuseColor.r;
      float crust=smoothstep(.762,.861,patches);
      float ring=smoothstep(.739,.771,patches)*(1.-crust);
      diffuseColor.rgb*=vec3(1.33,1.45,1.54)*(1.-.22*ring);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,1.,.75)*(.14+sampledDiffuseColor.g*.92),crust*.88);
    `)
    .replace('#include <normal_fragment_maps>',`
      vec2 spacing=vec2(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
      vec2 slope=dHdxy_fwd()/max(spacing,vec2(.0035));
      normal=perturbNormalArb(-vViewPosition,normal,slope,faceDirection);
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      reflectedLight.indirectDiffuse*=vec3(1.97,1.77,1.59);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.081,.076,.063);
    `);
  };
  return bark;
}

function foliageMaterial(map,clock) {
  const leaves = new THREE.MeshLambertMaterial({
    map, vertexColors:true, alphaTest:.32, alphaToCoverage:true, side:THREE.DoubleSide
  });
  const coverage={value:0};
  leaves.onBeforeRender=renderer=>{
    coverage.value=renderer.getRenderTarget()?.samples>1?1:0;
  };
  leaves.onBeforeCompile=shader=>{
    shader.uniforms.treeTime=clock;
    shader.uniforms.coverage=coverage;
    shader.vertexShader='uniform float treeTime; varying vec2 vLeafTurn;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float fir=step(.5,uv.x)*step(.5,uv.y);
      float blade=step(.25,uv.x)*step(.5,uv.y)-fir;
      float tip=fract(uv.y*2.);
      float gust=sin(dot(position,vec3(.72,.36,.38))-treeTime*1.57)
                 +.53*sin(dot(position,vec3(.44,-.38,-1.1))-treeTime*1.91);
      float flutter=sin(dot(position,vec3(4.85,3.1,-1.77))+treeTime*3.91+gust);
      float turn=(.34*gust+.59*flutter)*tip;
      float strength=(1.-.67*fir-.81*blade)*tip;
      float drift=(.028*gust+.009*flutter)*strength;
      transformed+=vec3(drift,.014*turn*strength,drift*.52);
      vLeafTurn=vec2(turn,fir);
    `);
    // The same shadow-filtered incident light drives transmission and the
    // diffuse response. In a shaded arcade the undersides remain a cool grey.
    const light=THREE.ShaderChunk.lights_lambert_pars_fragment.replace(
      /float dotNL = [\s\S]*?BRDF_Lambert\( material.diffuseColor \);/,`
      vec3 L=directLight.direction;
      float ndl=dot(geometryNormal,L);
      float olive=1.-vLeafTurn.y;
      float through=pow(max(0.,-dot(geometryViewDir,L)),3.);
      float wrap=max(0.,ndl*.68+.32);
      float back= max(0.,.28-ndl*.72);
      float leafGlow=(.09+.26*back+through*(.47+.26*back))*(.18+.82*olive);
      vec3 translucent=leafGlow*vec3(1.5,1.45,.56);
      vec3 hard=vec3(.1+.84*wrap);
      vec3 wax=normalize(geometryNormal+.24*mat3(viewMatrix)*vec3(vLeafTurn.x,.3,.48));
      float shine=pow(max(0.,dot(reflect(-L,wax),geometryViewDir)),16.);
      vec3 sheen=vec3(.024,.031,.019)*shine*olive;
      reflectedLight.directDiffuse+=directLight.color*(
        (hard+translucent)*BRDF_Lambert(material.diffuseColor)+sheen);
    `);
    shader.fragmentShader='uniform float coverage; varying vec2 vLeafTurn;\n'+shader.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>',light)
      .replace('#include <alphatest_fragment>',`
        #ifdef ALPHA_TO_COVERAGE
          // Fade a spray before it becomes a sparkling edge-on sliver.
          vec2 dx=dFdx(vMapUv),dy=dFdy(vMapUv);
          float ratio=abs(dx.x*dy.y-dx.y*dy.x)/max(1e-13,dot(dx,dx)+dot(dy,dy));
          diffuseColor.a*=smoothstep(.009,.078,ratio);
          float edge=mix(.001,clamp(.45*fwidth(diffuseColor.a),.02,.29),coverage);
          diffuseColor.a=smoothstep(alphaTest-edge,alphaTest+edge,diffuseColor.a);
          if(diffuseColor.a<.01) discard;
        #else
          #include <alphatest_fragment>
        #endif
      `)
      .replace('#include <normal_fragment_begin>',`
        float faceDirection=gl_FrontFacing?1.:-1.;
        float hue=clamp(8.*(sampledDiffuseColor.r-.52*sampledDiffuseColor.g),-1.,1.);
        float silver=smoothstep(.36,.69,sampledDiffuseColor.b/(.035+sampledDiffuseColor.g));
        float roll=vLeafTurn.x+.48*hue+.28*faceDirection;
        float turns=smoothstep(.23,1.17,roll+.43*silver)*(1.-vLeafTurn.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.g*vec3(1.19,1.31,1.08),turns*.81);
        vec3 normal=normalize(vNormal+mat3(viewMatrix)*vec3(.45*hue,.32*roll,.21*roll));
        vec3 nonPerturbedNormal=normal;
      `)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        reflectedLight.indirectDiffuse*=mix(vec3(1.26,1.42,1.44),vec3(1.72),turns);
      `);
  };
  return leaves;
}

export function makeTrees(scene) {
  const clock={value:0}, blocks=new Map();
  const bark=barkMaterial(), map=branchAtlas(), leaves=foliageMaterial(map,clock);
  const depth=new THREE.MeshDepthMaterial({
    depthPacking:THREE.RGBADepthPacking, map, alphaTest:.39, side:THREE.DoubleSide
  });
  let rand,trunk,canopy,base,scale;
  function prepare(x,y,z,height) {
    // Independent seeds preserve the shape of every surviving tree when
    // planting changes elsewhere in the hall.
    rand=random(13873^Math.imul(round(x*233),73856093)^Math.imul(round(z*233),19349663));
    const key = floor(x/24)+','+floor(z/24);
    if (!blocks.has(key)) blocks.set(key,[batch(),batch()]);
    [trunk,canopy]=blocks.get(key);
    base=vec(x,y,z); scale=height;
  }
  function point(buffer,p) {
    buffer.pos.push(base.x+p.x*scale,base.y+p.y*scale,base.z+p.z*scale);
  }

  // A parallel-transport frame carries the grain up each limb. The folds
  // rotate along the centre line, then divide into finer flutes in the bark.
  function wood(path,radii,sides,rough=0,brightness=1,subdiv=1,turn=null,scar=false) {
    if(subdiv>1) {
      const curve=new THREE.CatmullRomCurve3(path,false,'catmullrom',.4);
      const radii2=[radii[0]];
      for(let k=1;k<radii.length;k++)
        for(let j=1;j<=subdiv;j++) radii2.push(lerp(radii[k-1],radii[k],j/subdiv));
      path=curve.getPoints(radii2.length-1);
      radii=radii2;
    }
    const stride=sides+1, origin=trunk.pos.length/3;
    const axis=vec(),n=vec(0,0,1),u=vec(),radial=vec(),p=vec();
    if(abs(path[1].clone().sub(path[0]).normalize().z)>.85) n.set(1,0,0);
    const phase=rand(0,tau), spin=turn??rand(-.87,.87), start=rand(), loops=max(1,round(radii[0]*scale*4.5));
    const texH=sides>=12?.97:max(.2,radii[0]*scale*5);
    let v=rand();
    for(let i=0;i<path.length;i++){
      const center=path[i], t=i/(path.length-1);
      axis.subVectors(path[min(path.length-1,i+1)],path[max(0,i-1)]).normalize();
      u.crossVectors(axis,n).normalize();
      n.crossVectors(u,axis).normalize();
      if(i) v+=center.distanceTo(path[i-1])*scale/texH;
      const crown=clamp(.54+center.y*3);
      const ground=.44+.56*clamp(center.y*28);
      const join=i===0 && center.y>.025 && sides>=8?.56:1;
      const shade=brightness*crown*ground*join*(scar&&i===path.length-1?.15:1);
      const turnAngle=spin*t+.3*rough*sin(8*t+phase);
      for(let j=0;j<=sides;j++){
        const a=tau*j/sides, h=a+turnAngle;
        let fold=0, rib=0;
        if(rough) {
          const b=a+.17*sin(3*a+phase+2.6*t)+.063*sin(5*a-3*t+phase);
          fold=.41*sin(a*2+phase+2*t)+.43*cos(b*4-1.8*t)+.27*sin(b*7+t+phase);
          if(sides>=12) fold+=.14*sin(11*b+3.4*t+phase);
          if(sides>=24) {
            rib=.17-abs(cos(7*b+2.1*t))*.25+.053*cos(17*a-4*t+phase);
            fold+=rib+.058*sin(17*a+2*t+phase)*cos(19*t+phase);
          }
        }
        const r=radii[i]*(1+rough*fold);
        radial.copy(u).multiplyScalar(cos(h)).addScaledVector(n,sin(h));
        p.copy(center).addScaledVector(radial,r);
        point(trunk,p);trunk.norm.push(radial.x,radial.y,radial.z);
        trunk.uv.push(start+(j/sides)*loops+.016*fold,v+.04*rough*fold);
        const ao=clamp(.85+rough*(.83*fold+.53*rib));
        const c=shade*(.24+ao*.89);
        trunk.color.push(c,c*1.03,c*1.11);
        if(i && j<sides) {
          const b=origin+i*stride+j,a=b-stride;
          trunk.index.push(a,b,a+1,b,b+1,a+1);
        }
      }
    }
    // True surface normals including buttress ridges, taper, and bark folds.
    if(sides>=7) {
      const pos=trunk.pos;
      for(let i=0;i<path.length;i++) for(let j=0;j<=sides;j++) {
        const k=origin+i*stride+j;
        const left=3*(k+(j===0?sides-1:-1)),right=3*(k+(j===sides?1-sides:1));
        const bottom=3*(k-(i?stride:0)),top=3*(k+(i===path.length-1?0:stride));
        axis.fromArray(pos,top).sub(p.fromArray(pos,bottom));
        u.fromArray(pos,right).sub(p.fromArray(pos,left));
        n.crossVectors(axis,u).normalize();
        radial.fromArray(trunk.norm,k*3);
        if(n.dot(radial)>0) n.lerp(radial,.13).normalize().toArray(trunk.norm,k*3);
      }
    }
    if(radii[radii.length-1]>.002 || scar) {
      const end=origin+(path.length-1)*stride;
      for(let j=1;j<sides-1;j++) trunk.index.push(end,end+j+1,end+j);
    }
  }
  function branch(p,q,r1,r2,count,sides,bulge,roughness=0,subdiv=1) {
    const path=[],radii=[];
    const offset=polar(rand(0,tau),bulge,rand(-1,.58)*bulge);
    const kink=sides>=9?.2:.36;
    for(let i=0;i<=count;i++){
      const t=i/count,v=p.clone().lerp(q,t);
      if(i>0 && i<count) {
        v.addScaledVector(offset,sin(PI*t));
        v.add(polar(rand(0,tau),rand(0,bulge*kink),rand(-kink,kink)*bulge));
      }
      path.push(v);radii.push(lerp(r1,r2,t)*(i===0?1.18:rand(.9,1.13)));
    }
    wood(path,radii,sides,roughness,1,subdiv);
    return path;
  }

  function spray(p,axis,length,width,roll,normal,light,fir=false) {
    const tile=floor(fir?rand(6,8):rand(0,5));
    const u=(tile%4)*.25,v=floor(tile/4)*.5;
    const i=canopy.pos.length/3;
    const lateral=vec().crossVectors(axis,abs(axis.y)>.9?vec(1,0,0):vec(0,1,0))
      .normalize().applyAxisAngle(axis,roll);
    const tint=rand(-.12,.16);
    const n=vec(),pt=vec();
    for(let j=0;j<4;j++) {
      const right=j%2,top=j>=2?1:0;
      pt.copy(p).addScaledVector(lateral,(right-.5)*width).addScaledVector(axis,top*length);
      point(canopy,pt);
      n.copy(normal).addScaledVector(lateral,(right-.5)*1.24).addScaledVector(axis,(top-.48)*.84).normalize();
      canopy.norm.push(n.x,n.y,n.z);
      canopy.uv.push(u+.0005+.249*right,v+.001+.498*top);
      const c=light*(top?1.32:.54);
      canopy.color.push(c*(1+tint),c,c*(1-1.29*tint));
    }
    canopy.index.push(i,i+1,i+2,i+1,i+3,i+2);
  }

  // Real, curved leaves on the small shoots at standing height. Unlike the
  // distant sprays, these each have a ridge and independent torsion.
  function leaf(p,axis,len,roll,tint) {
    const lateral=vec().crossVectors(axis,vec(0,1,0)).normalize().applyAxisAngle(axis,roll);
    const n=vec().crossVectors(lateral,axis).normalize();
    const w=len*rand(.205,.297), bend=rand(-.3,.13), twist=rand(-.35,.35);
    const start=canopy.pos.length/3;
    const v=vec(),normal=vec();
    for(let i=0;i<=2;i++) {
      const t=i*.5;
      for(let j=-1;j<=1;j++){
        v.copy(p).addScaledVector(axis,t*len).addScaledVector(lateral,j*w*.64)
          .addScaledVector(n,len*bend*t*t+w*(.18*abs(j)+twist*j*t));
        point(canopy,v);
        normal.copy(n).addScaledVector(axis,-2*bend*t)
          .addScaledVector(lateral,-j*.34-twist*t).normalize();
        canopy.norm.push(normal.x,normal.y,normal.z);
        canopy.uv.push(.375+.124*j,.501+.498*t);
        const c=tint*(.67+.55*t);
        const silver=n.y<-.15;
        canopy.color.push(c*(silver?1.41:.92),c,c*(silver?2.58:.95));
        if(i && j<1) {
          const k=start+3*i+j+1;
          canopy.index.push(k-3,k-2,k,k-2,k+1,k);
        }
      }
    }
  }
  function shoot(p,angle,reach,drop,brightness) {
    const tip=p.clone().add(polar(angle,reach,drop));
    const stem=branch(p,tip,.00061,.00014,6,5,.0028,0,2);
    for(let i=1;i<=6;i++) {
      const a=angle+rand(-.32,.32);
      const axis=stem[i].clone().sub(stem[i-1]).normalize();
      for(let j=-1;j<=1;j+=2) {
        const dir=polar(a+j*rand(.58,1.41),1,rand(-.67,.31)).addScaledVector(axis,.7).normalize();
        leaf(stem[i],dir,rand(.006,.0102),rand(-1.86,1.24),brightness*rand(.73,1.27));
      }
      if(i===6) leaf(tip,axis,rand(.007,.01),rand(0,PI),brightness);
    }
  }

  // Raised collar of an old, pruned limb with a dark central scar.
  function knot(p,dir,r) {
    dir.normalize();
    const v=[0,.54,1.04,1.18,1.23,1.235].map(t=>p.clone().addScaledVector(dir,t*r));
    wood(v,[1.29,1.14,.88,.86,.67,.51].map(k=>k*r),19,.32,.79,1,-.43,true);
  }
  function bole(spin,hero) {
    const handed=hero?1:(rand()<.5?1:-1);
    const lean=hero?1:rand(.54,1.24);
    const height=hero?1:rand(.93,1.22);
    const thick=hero?1:rand(.83,1.03);
    const split=hero?1:rand(.14,.66);
    const twist=hero?0:rand(-1.21,1.34);
    const arc=hero?0:rand(-.053,.084),wind=hero?0:rand(-.045,.038);
    const pointAt=(x,y,z)=>{
      const f=clamp(y/.3);
      const curve=f*(f*arc+wind*sin(PI*f));
      const k=1-(1-split)*min(1,f*4,4*(1-f));
      return vec(x*lean+curve,y*height,z*handed*k).applyAxisAngle(vec(0,1,0),-spin-twist*f);
    };
    const tr=(path,sides,twist,k=1)=>{
      const points=path.map(row=>pointAt(...row));
      wood(points,path.map(row=>row[3]*thick),hero?sides:max(7,round(sides*.45)),
        .41,k,hero?4:2,twist);
      return points;
    };
    // Two living columns grown together above and below a narrow hollow.
    const a=tr([
      [0,-.031,-.004,.083],[-.002,.009,-.008,.063],
      [-.009,.042,-.017,.049],[-.013,.074,-.034,.039],
      [-.008,.108,-.043,.034],[.004,.139,-.048,.032],
      [.008,.172,-.032,.036],[.004,.195,-.021,.036],
      [.009,.224,-.018,.042],[.021,.254,-.022,.037],
      [.024,.277,-.004,.034],[.016,.298,.007,.029]
    ],62,2.39);
    const b=tr([
      [.004,-.023,.019,.066],[-.009,.023,.032,.047],
      [-.018,.052,.036,.038],[-.019,.088,.038,.035],
      [-.009,.114,.038,.029],[.012,.149,.043,.025],
      [.028,.172,.04,.024],[.032,.201,.018,.032],
      [.027,.232,.012,.033],[.022,.252,.008,.028],
      [.016,.269,.006,.024]
    ],52,-2.47,.96);
    // A torn spur hugs one side of the hollow and rejoins the crown.
    tr([
      [.018,.113,.041,.013],[.013,.142,.052,.018],
      [-.001,.165,.044,.016],[-.006,.176,.028,.014],
      [-.011,.197,.021,.014],[-.009,.215,.007,.018],
      [.002,.234,-.008,.011]
    ],23,1.26,.91);
    tr([
      [-.015,.032,-.022,.026],[-.035,.06,-.03,.021],
      [-.037,.093,-.049,.018],[-.019,.127,-.067,.015],
      [.003,.149,-.063,.014],[.014,.178,-.049,.017],[.009,.204,-.025,.013]
    ],24,1.69,.95);
    tr([
      [.005,.03,-.003,.04],[.024,.055,-.004,.027],
      [.028,.073,-.012,.021],[.022,.089,-.027,.016],
      [.011,.113,-.041,.018]
    ],20,-1.09,.87);

    // Buttresses bend over the soil line and end below grade. Only the
    // largest split into smaller roots so that the foot stays legible.
    const rootCount=hero?10:8;
    for(let i=0;i<rootCount;i++){
      const angle=spin+tau*i/rootCount+rand(-.16,.16);
      const offset=rand(-.57,.47);
      const width=rand(.78,1.37);
      const end=rand(.117,.171);
      const p=polar(angle+offset,.041,rand(.039,.062));
      const q=polar(angle+offset*.15,rand(.06,.072),rand(.012,.03));
      const s=polar(angle-.11,.087,rand(.002,.009));
      const t=polar(angle-.13+rand(-.16,.28),end*.79,-.002);
      const foot=polar(angle-.08,end,-.017);
      wood([p.clone().multiplyScalar(.52),p,q,s,t,foot],
        [.016,.022,.024,.018,.009,.003].map(k=>k*width),hero?19:9,.36,.92,hero?3:1,rand(-1,1));
      if(hero && i%3!==1) {
        const r=polar(angle+.27,end*.8,.001);
        wood([q,s.clone().lerp(r,.43),r,polar(angle+.39,end,-.012)],
          [.011,.009,.005,.001],11,.34,.83,2,rand(-1,1));
      }
    }
    if(hero) {
      knot(pointAt(-.015,.177,-.04),pointAt(-1,.24,-.32),.015);
      knot(pointAt(-.027,.076,.046),pointAt(-1,.23,.36),.009);
      knot(pointAt(-.003,.242,-.003),pointAt(-1,.22,.46),.014);
      knot(pointAt(.034,.166,.038),pointAt(.88,.69,.24),.016);
      const saved=rand; rand=random(4129);
      tr([
        [-.009,.04,.016,.021],[-.021,.068,.023,.017],
        [-.031,.102,.032,.015],[-.019,.123,.017,.011],
        [-.001,.129,.018,.007],[.006,.146,.027,.007],[.012,.153,.044,.009]
      ],19,-.86,.82);
      tr([
        [-.004,.091,-.047,.015],[.002,.107,-.028,.013],
        [.007,.125,-.025,.012],[.012,.149,-.012,.009],
        [.006,.167,-.014,.011],[.003,.178,-.021,.016]
      ],17,1.31,.84);
      rand=saved;
    }
    return {a,b,pointAt};
  }

  // Indirect shade from the volume of foliage above each vertex. A diffuse
  // sky term and a more directional crown term use the hall's shared sun.
  function shadeCanopy(firstLeaf,firstWood) {
    const w=32, slice=w*w,density=new Float32Array(slice*w);
    const p=canopy.pos;
    const index=(x,y,z)=>{
      const ix=min(w-1,max(0,floor((x-base.x)*21/scale+w/2)));
      const iy=min(w-1,max(0,floor((y-base.y)*21/scale+2)));
      const iz=min(w-1,max(0,floor((z-base.z)*21/scale+w/2)));
      return ix+w*iz+slice*iy;
    };
    for(let k=firstLeaf;k<p.length;k+=12) {
      density[index((p[k]+p[k+9])*.5,(p[k+1]+p[k+10])*.5,(p[k+2]+p[k+11])*.5)]+=.13;
    }
    for(let y=w-2;y>0;y--) for(let z=1;z<w-1;z++) for(let x=1;x<w-1;x++) {
      const j=x+w*z+slice*(y+1);
      density[j-slice]+=.16*(density[j]+density[j-1]+density[j+1]+density[j-w]+density[j+w]);
    }
    const dx=SUN.x*scale*.074,dy=SUN.y*scale*.074,dz=SUN.z*scale*.074;
    for(const [buf,start] of [[canopy,firstLeaf],[trunk,firstWood]]) {
      const p=buf.pos,color=buf.color;
      for(let k=start;k<p.length;k+=3) {
        const x=p[k],y=p[k+1],z=p[k+2];
        const d=density[index(x,y,z)]+.32*density[index(x+dx,y+dy,z+dz)];
        const ao=1/(1+.78*d);
        color[k]*=ao*.94;
        color[k+1]*=ao;
        color[k+2]*=sqrt(ao);
      }
    }
  }

  function olive(x,y,z,height,rotation=0,hero=false) {
    prepare(x,y,z,height);
    const firstLeaf=canopy.pos.length,firstWood=trunk.pos.length;
    const spin=rotation+(hero?0:rand(0,tau));
    const {a,b,pointAt}=bole(spin,hero);
    const spread=hero?1:rand(.87,1.16);
    const tint=rand(.99,1.27),nearby=[];
    const count=hero?5:(rand()<.5?5:4);
    for(let i=0;i<count;i++) {
      const leader=i===count-1;
      const angle=spin-1.73+i*tau/(count-1)+rand(-.36,.36);
      const start=leader?a[11]:[a[8],a[10],b[8],a[11]][i];
      let limb;
      if(hero && i===0) {
        limb=[start,pointAt(.006,.25,-.056),pointAt(-.011,.267,-.093),
          pointAt(-.012,.288,-.121),pointAt(.003,.295,-.14),
          pointAt(.001,.301,-.169),pointAt(-.023,.321,-.197),
          pointAt(-.026,.359,-.207),pointAt(-.041,.382,-.231)];
        wood(limb,[.036,.033,.029,.026,.029,.022,.019,.015,.009],29,.31,1,3,1.5);
        knot(pointAt(-.025,.275,-.109),pointAt(-.83,.65,-.15),.013);
        knot(pointAt(.005,.304,-.156),pointAt(.54,.86,-.31),.017);
        nearby.push([limb[3],-1.88],[limb[6],-2.34]);
      } else {
        const end=a[9].clone().add(polar(angle,leader?rand(.03,.1):spread*rand(.142,.224),0));
        end.y=leader?rand(.536,.616):rand(.368,.52);
        limb=branch(start,end,rand(.024,.031),.0105,8,hero?22:11,.044,.29,hero?3:2);
        if(hero) knot(limb[3],polar(angle-.89,.87,.76),.019);
      }
      const armCount=hero?5:4;
      for(let j=0;j<armCount;j++) {
        const low=hero && i===0 && j===0;
        const s=limb[[4,6,8,8,5][j]];
        const phi=low?-1.91:angle+[1,-1,0,.85,1.4][j]*rand(.58,1.27)+rand(-.49,.49);
        const r=s.clone().add(polar(phi,spread*rand(.089,.178),rand(.048,.168)));
        if(low) r.copy(pointAt(-.035,.342,-.26));
        if(j===3) {
          r.x=lerp(s.x,r.x,.4); r.z=lerp(s.z,r.z,.4); r.y=s.y+rand(.126,.203);
        }
        const arm=branch(s,r,j<2?.013:.009,.0046,5,hero?10:7,.026,.23,hero?2:1);
        for(let m=0;m<4;m++) {
          const c=phi+m*2.36+rand(-.87,.71), s0=arm[m+2];
          const q=s0.clone().add(polar(c,rand(.049,.124),low?rand(-.034,.061):rand(.006,.124)));
          const stick=branch(s0,q,rand(.0035,.0058),.0015,4,5,.017,.11);
          const shoots=hero?4:3;
          for(let k=0;k<shoots;k++) {
            const angle=c+rand(-1,1)+k*2.28,pos=stick[min(4,k+2)];
            const q1=pos.clone().add(polar(angle,rand(.037,.079),rand(-.019,.069)));
            const whip=branch(pos,q1,.00173,.00055,2,3,.008);
            const primary=q1.clone().sub(pos).normalize();
            const bright=tint*(.76+.41*clamp((q1.y-.37)*1.8))*rand(.87,1.12);
            if(hero && q1.y<.388 && rand()<.52) nearby.push([q1,angle]);
            for(let f=0;f<(low?6:10);f++) {
              const origin=whip[f<3?1:2];
              const dir=polar(angle+rand(-2.83,2.83),rand(.38,1.12),rand(-.88,1.33))
                .addScaledVector(primary,rand(.15,.89)).normalize();
              const len=rand(.069,.124)*min(1.14,11.5/height)**.48*(hero?.78:1);
              const normal=dir.clone().add(vec(0,.54,0)).normalize();
              spray(origin,dir,len,len*rand(.72,1.18),rand(0,PI),normal,bright*rand(.78,1.22));
            }
          }
        }
      }
    }
    shadeCanopy(firstLeaf,firstWood);
    if(hero) {
      for(const [p,a] of nearby) {
        for(let i=0;i<3;i++) shoot(p,a+rand(-1.35,1.35),rand(.02,.046),rand(-.044,.036),rand(.83,1.09));
      }
      for(const [x,y,z,a] of [[-.022,.198,-.016,-2.4],[-.014,.165,.043,2.8],[.041,.21,.027,.6],[-.008,.109,-.081,-1.7]]){
        const p=pointAt(x,y,z),tip=p.clone().add(polar(a,.022,.026));
        p.x*=.63;p.z*=.76;
        const spur=branch(p,tip,.0019,.00048,4,7,.003,.08,2);
        for(let i=0;i<5;i++) shoot(spur[2+i%3],a+rand(-1.5,1.5),rand(.01,.03),rand(-.007,.033),rand(.81,1.24));
      }
    }
  }

  function cypress(x,y,z,height,rotation=0) {
    prepare(x,y,z,height);
    const spin=rotation+rand(0,tau),foot=rand(.045,.225);
    const width=rand(.052,.087),lean=rand(.009,.034);
    const fullness=rand(1.21,2.78),pointed=rand(.52,.94),bunched=rand(.045,.153);
    const phase=rand(0,tau);
    function center(f) {
      return polar(spin+.78*f,lean*f*f+.006*sin(f*6+phase),f);
    }
    const path=[],radii=[];
    for(let i=0;i<=14;i++) {
      const f=i/14;
      path.push(center(f*.971-.015));
      radii.push(lerp(.016,.001,f)*(i===0?1.45:1));
    }
    wood(path,radii,9,.19,.89);
    const shade=rand(.55,.98);
    const columns=round(rand(6,9));
    const density=round(rand(32,43));
    const shoots=Array.from({length:columns},(_,j)=>({
      angle:j*tau/columns+spin,tip:rand(.69,1.06),width:rand(.81,1.19),hue:rand(.81,1.18)
    }));
    for(let i=0;i<density;i++) {
      const t=i/density,h=lerp(foot,.977,t);
      const radius=width*min(1,.67+4*t)*pow(1-pow(t,fullness),pointed);
      const br=shade*(.66+.57*t)*rand(.86,1.09);
      for(const shoot of shoots) {
        const a=shoot.angle+.42*sin(shoot.angle+t*7)+rand(-.32,.32);
        const tuft=1+bunched*cos(19*t+phase+shoot.angle)+.079*sin(41*t+shoot.angle);
        const r=radius*shoot.width*tuft*rand(.84,1.12);
        const expanded=t<shoot.tip;
        const p=center(h+rand(-.033,.017)*(1-t));
        p.add(polar(a,r*(expanded?.52:.11),0));
        const length=min(rand(.105,.178),(1-p.y)*rand(.59,1.03));
        const dir=polar(a,r*(expanded?.69:.32),length).normalize();
        const normal=polar(a,1,rand(.19,.84)).normalize();
        const exposure=br*shoot.hue;
        spray(p,dir,length,r*rand(.89,1.28),rand(-.84,.84),normal,exposure,true);
        const q=center(p.y-.013);
        const axis=polar(a,r*.87,length).normalize();
        spray(q,axis,length*1.06,r*rand(.79,1.39),rand(.63,2.24),normal,br*.79,true);
        if(expanded && rand()<.17) {
          const tip=p.clone().add(polar(a,r*.52,length*.52));
          const tipDir=polar(a,r*.54,length*.69).normalize();
          spray(tip,tipDir,length*.53,r*.59,rand(-1,1),normal,exposure*1.15,true);
        }
      }
    }
    // A few staggered leaders keep the tops pointed against the skyline.
    for(let i=0;i<9;i++) {
      const a=spin+i*2.39;
      const p=center(rand(.863,.912));
      const extent=rand(1.006,1.052)-p.y;
      const axis=polar(a,rand(.005,.016),extent).normalize();
      const normal=polar(a,1,.62).normalize();
      spray(p,axis,extent,width*rand(.27,.55),rand(-1.2,1.2),normal,shade*rand(.91,1.31),true);
    }
  }
  function finish() {
    for(const [woodBuffer,leafBuffer] of blocks.values()) {
      const m=meshOf(leafBuffer,leaves,'Silver leaves & cypress sprays');
      m.customDepthMaterial=depth;
      scene.add(meshOf(woodBuffer,bark,'Gnarled boughs'),m);
    }
    blocks.clear();
    trunk=canopy=null;
  }
  return {olive,cypress,finish,update(t){clock.value=t;}};
}
