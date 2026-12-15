import * as T from 'three';
import leaf from './acanthus.bin';
import jar from './krater.bin';

// The two small, indexed Blender meshes share the stone and ceramic batches.
// Triplanar stone uses world metres. A cylindrical projection runs around the clay.
function unpack(data) {
 const bytes=Uint8Array.from(atob(data),v=>v.charCodeAt(0));
 const g=new T.BufferGeometry();
 const [n,m]=new Uint32Array(bytes.buffer,0,2);
 const raw=new Int16Array(bytes.buffer,8,n*7);
 const p=[],u=[],normal=[],color=[];
 for(let k=0;k<n*7;k+=7){
  let x=raw[k]*2/32767,y=raw[k+1]*2/32767,z=raw[k+2]*2/32767;
  p.push(x,y,z);normal.push(raw[k+3]/32767,raw[k+4]/32767,raw[k+5]/32767);
  const q=raw[k+6]/32767;color.push(q,q,q);
  u.push(.5+Math.atan2(x,z)/(2*Math.PI),y);
 }
 for(let [id,a,c] of [['position',p,3],['normal',normal,3],['color',color,3],['uv',u,2]])g.setAttribute(id,new T.Float32BufferAttribute(a,c));
 g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,8+n*14,m),1));return g;
}
export const acanthus=unpack(leaf),krater=unpack(jar);
