import {Skin,Sand,besselZeros,R,N,DX,F0} from '../src/phys.js'; import assert from 'assert';
// 1. published zeros of Bessel functions
const known={0:[2.4048,5.5201,8.6537],1:[3.8317,7.0156],2:[5.1356,8.4172],3:[6.3802],4:[7.5883]};
for(const m in known) besselZeros(+m,known[m].length).forEach((z,i)=>assert(Math.abs(z-known[m][i])<1e-4,`J${m} zero ${z}`));
let t=performance.now(); const sk=new Skin(); console.log('modes',sk.modes.length,'cells',sk.cells.length,'setup ms',(performance.now()-t).toFixed(0)); console.log(sk.modes.slice(0,12).map(m=>`(${m.m},${m.n}) ${m.ratio.toFixed(3)} ${(m.ratio*F0).toFixed(0)}Hz`).join(' '));
// 2. driven at a mode's own frequency, the skin takes that mode's shape
const M=sk.modes.find(m=>m.m===2&&m.n===1); sk.drive(M.ratio*F0,[{x:18,z:0}],.004); let ab=0,aa=0,bb=0; sk.cells.forEach((id,q)=>{ab+=sk.im[id]*M.c[q];aa+=sk.im[id]**2;bb+=M.c[q]**2;}); const corr=Math.abs(ab)/Math.sqrt(aa*bb); console.log('match with (2,1) shape',corr.toFixed(4)); assert(corr>.99);
// 3. sand is conserved, never negative, and ends on the still lines
const s=new Sand(sk); s.h.fill(0); for(const id of s.cells) s.h[id]=1.6; const v0=s.volume(); sk.drive(M.ratio*F0,[{x:18,z:0}]); s.setShake(sk.amp,1); t=performance.now(); for(let f=0;f<900;f++){s.hop(8);s.slide(2);} console.log('ms per frame',((performance.now()-t)/900).toFixed(2));
const v1=s.volume(); let min=9,still=0,ns=0,loud=0,nl=0,max=0; for(const id of s.cells){min=Math.min(min,s.h[id]);max=Math.max(max,s.h[id]);if(sk.amp[id]<.12){still+=s.h[id];ns++;}if(sk.amp[id]>.5){loud+=s.h[id];nl++;}} console.log('volume drift',((v1/v0-1)*100).toFixed(4)+'%','min',min.toFixed(4),'max',max.toFixed(2),'depth on still lines',(still/ns).toFixed(2),'where it shakes',(loud/nl).toFixed(3));
assert(Math.abs(v1/v0-1)<1e-3&&min>-1e-6&&still/ns>10*loud/nl); console.log('ok');
