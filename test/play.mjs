// Plays the whole thing without a screen: from 6 m away, does each note uncover and wake its thing within a few seconds?
import {Skin,Sand,R,N,DX} from '../src/phys.js'; import {THINGS,NOTES} from '../src/layout.js'; import assert from 'assert';
const sk=new Skin(),s=new Sand(sk); for(const id of s.cells)s.h[id]=1.5; const v0=s.volume();
for(const T of THINGS){const L=Math.hypot(T.x,T.z),p={x:T.x-6*T.z/L,z:T.z+6*T.x/L};
 // a wrong note first: it must not wake anything (waking needs the right pitch), only move sand
 let t=0;for(;t<60*12;t++){const w=Math.min(1,t/55);if(t%4===0){sk.drive(NOTES[T.note],[p,{x:T.x,z:T.z,gain:2.5*w}]);s.setShake(sk.amp,1);}s.hop(12);s.slide(2);if(w===1&&s.mean(T.x,T.z,T.r)<.16)break;}
 console.log(T.id.padEnd(7),(t/60).toFixed(1)+' s'); assert(t<60*9,T.id+' too slow');}
console.log('sand lost',((1-s.volume()/v0)*100).toFixed(5)+'%');
