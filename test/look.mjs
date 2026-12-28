import {Skin,Sand,R,N,DX} from '../src/phys.js'; import {THINGS,NOTES} from '../src/layout.js';
const sk=new Skin();
for(const T of THINGS){const s=new Sand(sk);for(const id of s.cells)s.h[id]=1.2;const L=Math.hypot(T.x,T.z),src=[{x:T.x-5*T.z/L,z:T.z+5*T.x/L},{x:T.x,z:T.z,gain:2.5}];sk.drive(NOTES[T.note],src);s.setShake(sk.amp,1);
const id=((T.z+R)/DX|0)*N+((T.x+R)/DX|0);let frac=0;for(const c of s.cells)if(sk.amp[c]>.3)frac++;const v=[];for(let f=0;f<=360;f++){if(f%60===0)v.push(s.mean(T.x,T.z,T.r).toFixed(2));s.hop(14);s.slide(2);}
console.log(T.id,'amp here',sk.amp[id].toFixed(2),'k',s.k[id].toFixed(3),'shaking area',(frac/s.cells.length).toFixed(2),'sand/sec',v.join(' '));}
// without slide
const T=THINGS[1],s=new Sand(sk);for(const id of s.cells)s.h[id]=1.2;sk.drive(NOTES[T.note],[{x:T.x,z:T.z}]);s.setShake(sk.amp,1);for(let f=0;f<360;f++)s.hop(14);console.log('no slide',s.mean(T.x,T.z,T.r).toFixed(3));
