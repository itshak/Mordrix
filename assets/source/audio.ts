// Original synthesized sound design. No sampled instruments or external recordings.
const effectRate=22050, ambienceRate=8000, tau=2*Math.PI;
const cues={
 move:{seconds:.26,low:140,high:680,decay:15,noise:.5},
 hit:{seconds:.31,low:82,high:330,decay:13,noise:.78},
 guard:{seconds:.35,low:250,high:1120,decay:12,noise:.3},
 heal:{seconds:.62,low:330,high:660,decay:5,noise:.04},
 equip:{seconds:.48,low:195,high:780,decay:7,noise:.2},
 souls:{seconds:.46,low:430,high:1290,decay:9,noise:.08},
 blast:{seconds:.65,low:48,high:150,decay:6,noise:.85},
 curse:{seconds:.54,low:110,high:263,decay:6,noise:.19},
 gate:{seconds:.9,low:72,high:216,decay:4,noise:.36},
 victory:{seconds:1.4,low:220,high:440,decay:2.4,noise:.03},
 defeat:{seconds:1.3,low:55,high:165,decay:2.6,noise:.08}
};
export const audioKeys=[...Object.keys(cues),'ambience'];
export function synthesize(name:string):Buffer{
 const ambient=name==='ambience',p=cues[name as keyof typeof cues],duration=ambient?16:p.seconds,rate=ambient?ambienceRate:effectRate;
 const n=Math.round(rate*duration),out=Buffer.alloc(44+n*2);out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*2,28);out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(n*2,40);
 let rng=0x57bca331,filtered=0;
 for(let i=0;i<n;i++){const t=i/rate;let v:number;
  if(ambient){ // integer cycles over 16 seconds: seamless loop without a click
   const a=t/duration;v=.16*Math.sin(tau*704*a)*( .65+.35*Math.cos(tau*a))+.07*Math.sin(tau*1056*a)+.04*Math.sin(tau*1409*a)*Math.cos(tau*3*a)+.025*Math.sin(tau*2111*a)*Math.sin(tau*2*a);
  }else{
   rng=(Math.imul(rng,1664525)+1013904223)>>>0;filtered=.72*filtered+.28*(rng/2147483648-1);
   const envelope=Math.min(1,t/.009)*Math.exp(-p.decay*t)*Math.min(1,(duration-t)/.045);
   const sweep=p.low*t+(p.high-p.low)*.045*(1-Math.exp(-t/.045));
   const tone=Math.sin(tau*sweep)*.58+Math.sin(tau*(sweep*1.503))*.21+Math.sin(tau*(sweep*2.12))*.09;
   v=.6*envelope*(tone*(1-p.noise)+filtered*p.noise);
  }
  out.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(v*32767))),44+i*2);
 }
 return out;
}
