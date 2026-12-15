// Optional offline bake. Run after changing the lighting or garden layout.
// Capture the hall around each fountain without the reflective assembly
// itself. A single small, square-root-encoded HDR atlas is used at runtime.
const {chromium}=require('playwright');
const fs=require('node:fs');
const esbuild=require('esbuild');

async function bake(T,createWorld,sites){
  const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
  renderer.setSize(innerWidth,innerHeight);
  const {scene,draw,camera}=await createWorld(renderer,false);
  camera.position.set(-8,1.68,42);
  draw(7.3);
  const n=192,w=320,h=w/2;
  const target=new T.WebGLRenderTarget(n,n,{type:T.HalfFloatType});
  const cube=new T.CubeCamera(.15,600,target);
  cube.layers.enable(1);
  cube.coordinateSystem=renderer.coordinateSystem;
  cube.updateCoordinateSystem();
  const atlas=document.createElement('canvas');
  atlas.height=h*sites.length;atlas.width=w;
  const ctx=atlas.getContext('2d');
  const table=Float32Array.from({length:65536},(_,i)=>T.DataUtils.fromHalfFloat(i));
  for(let site=0;site<sites.length;site++){
    const [x,z,s]=sites[site];
    cube.position.set(x,s*2.35,z);
    cube.updateMatrixWorld(true);
    const faces=Array.from({length:6},(_,face)=>{
      const data=new Uint16Array(n*n*4);
      renderer.setRenderTarget(target);
      renderer.render(scene,cube.children[face]);
      renderer.readRenderTargetPixels(target,0,0,n,n,data);
      return data;
    });
    const image=ctx.createImageData(w,h);
    const px=image.data;
    function sample(i,j,rgb){
      const theta=(i/w-.5)*Math.PI*2,phi=(.5-j/h)*Math.PI;
      const x=Math.sin(theta)*Math.cos(phi),y=Math.sin(phi),z=Math.cos(theta)*Math.cos(phi);
      const X=Math.abs(x),Y=Math.abs(y),Z=Math.abs(z);
      let face,u,v;
      if(X>=Y&&X>=Z){face=x>0?0:1;u=-z/x;v=-y/X;}
      else if(Y>=Z){face=y>0?2:3;u=x/Y;v=z/y;}
      else {face=z>0?4:5;u=x/z;v=-y/Z;}
      const k=t=>Math.max(0,Math.min(n-1,Math.floor((t+1)*n*.5)));
      const a=4*(k(v)*n+k(u));
      for(let c=0;c<3;c++)rgb[c]+=Math.min(3.5,Math.max(0,table[faces[face][a+c]]));
    }
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const rgb=[0,0,0];
      for(let u=0;u<3;u++)for(let v=0;v<3;v++)sample(i+(u+.5)/3,j+(v+.5)/3,rgb);
      const a=(j*w+i)*4;
      for(let c=0;c<3;c++)px[a+c]=255*Math.sqrt(rgb[c]/(9*3.5));
      px[a+3]=255;
    }
    ctx.putImageData(image,0,h*(sites.length-1-site));
  }
  return atlas.toDataURL('image/jpeg',.945).split(',')[1];
}

(async()=>{
  const entry=`import * as T from "three";import {createWorld} from "./world.js";import {fountainSites} from "./fountain-impact.js";window.capture=()=> (${bake.toString()})(T,createWorld,fountainSites);`;
  const bundle=(await esbuild.build({bundle:true,write:false,stdin:{contents:entry,resolveDir:process.cwd()},loader:{'.jpg':'dataurl','.webp':'dataurl','.bin':'base64','.png':'dataurl','.glb':'base64','.dat':'base64'},minify:true,plugins:[{
    name:'probe',setup(build){
      build.onLoad({filter:/[\\/]fountain\.js$/},()=>({contents:'export function fountain(){}'}));
    }
  }]})).outputFiles[0].text;
  const font=n=>fs.readFileSync(require.resolve('@fontsource/'+n+'/files/'+n+'-arabic-400-normal.woff2')).toString('base64');
  const html=fs.readFileSync('index.html','utf8').replace('RUQAADATA',font('aref-ruqaa')).replace('AMIRIDATA',font('amiri')).replace('/*BUNDLE*/','');
  const b=await chromium.launch({headless:true,channel:'chrome'});
  try{
    const page=await b.newPage({viewport:{width:640,height:360}});
    page.on('pageerror',console.error);page.on('console',m=>console.log(m.text().slice(0,2000)));
    await page.setContent(html);
    await page.addScriptTag({content:bundle});
    const data=await page.evaluate(()=>window.capture());
    fs.writeFileSync('fountain-reflections.jpg',Buffer.from(data,'base64'));
  }finally{await b.close()}
})()
