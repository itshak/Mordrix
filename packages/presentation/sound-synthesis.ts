// Original synthesized sound design. No sampled instruments or external recordings.
const effectRate=22050, ambienceRate=4000, tau=2*Math.PI;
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
 defeat:{seconds:1.3,low:55,high:165,decay:2.6,noise:.08},
 arrow:{seconds:.28,low:510,high:2100,decay:12,noise:.62},
 critical:{seconds:.42,low:120,high:960,decay:8,noise:.44},
 shield:{seconds:.38,low:390,high:1560,decay:8,noise:.12},
 fuse:{seconds:.32,low:175,high:720,decay:7,noise:.29},
 pulse:{seconds:.70,low:92,high:277,decay:4,noise:.09},
 dodge:{seconds:.23,low:260,high:1600,decay:16,noise:.64},
 venom:{seconds:.55,low:135,high:430,decay:6,noise:.4},
 'hound-lunge':{seconds:.39,low:68,high:210,decay:9,noise:.65},
 'stone-shift':{seconds:.46,low:91,high:470,decay:7,noise:.72},
 'veil-shift':{seconds:.51,low:285,high:890,decay:5,noise:.13},
 'heavy-blast':{seconds:.92,low:36,high:105,decay:4,noise:.82},
 'freeze':{seconds:.41,low:620,high:1850,decay:8,noise:.23},
 'parry':{seconds:.34,low:480,high:1900,decay:12,noise:.16}
};
const atmospheres={
 'ambience-ashen':{root:720,color:1,depth:.72},'ambience-silted':{root:608,color:2,depth:.85},
 'ambience-veiled':{root:768,color:3,depth:.60},'ambience-silence':{root:544,color:4,depth:.45},
 'ambience-dawn':{root:880,color:5,depth:.65},'ambience-dusk':{root:576,color:6,depth:1},
 'ambience-refuge':{root:960,color:7,depth:.38},'ambience-trial':{root:496,color:8,depth:.85}
} as const;
const flourishes={
 'relic-rare':{seconds:.65,root:392,notes:[0,7,12]},
 'relic-epic':{seconds:.85,root:294,notes:[0,3,7,12]},
 'relic-legendary':{seconds:1.1,root:330,notes:[0,7,12,16]},
 'enemy-summon':{seconds:.58,root:131,notes:[0,6,12]},
 'boss-phase':{seconds:.85,root:98,notes:[0,6,13,18]}
} as const;
export const audioKeys=[...Object.keys(cues),'ambience',...Object.keys(atmospheres),...Object.keys(flourishes)];
export const isAmbience=(name:string)=>name==='ambience'||Object.hasOwn(atmospheres,name);
export function synthesizeWav(name:string):ArrayBuffer{
 const ambient=isAmbience(name),atmosphere=atmospheres[name as keyof typeof atmospheres],flourish=flourishes[name as keyof typeof flourishes],p=cues[name as keyof typeof cues];if(!ambient&&!flourish&&!p)throw Error('Unknown cue '+name);const duration=ambient?16:flourish?.seconds??p.seconds,rate=ambient?ambienceRate:effectRate;
 const n=Math.round(rate*duration),out=new ArrayBuffer(44+n*2),view=new DataView(out);
 const ascii=(text:string,offset:number)=>{for(let i=0;i<text.length;i++)view.setUint8(offset+i,text.charCodeAt(i))};
 ascii('RIFF',0);view.setUint32(4,out.byteLength-8,true);ascii('WAVEfmt ',8);view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);ascii('data',36);view.setUint32(40,n*2,true);
 let rng=0x57bca331,filtered=0;
 for(let i=0;i<n;i++){const t=i/rate;let v:number;
  if(atmosphere){
   // Integer cycles, slow phase modulation and zero-value seam. Each biome
   // has a separate original harmonic bed, not a pitch-shifted recording.
   const a=t/duration,{root,color,depth}=atmosphere;
   const swell=.65+.25*Math.cos(tau*a)+.10*Math.cos(tau*3*a);
   v=depth*(.105*Math.sin(tau*root*a+.35*Math.sin(tau*2*a))*swell
    +.045*Math.sin(tau*Math.round(root*1.5)*a)*Math.cos(tau*a)
    +.028*Math.sin(tau*(root*2+color)*a)*(.5+.5*Math.cos(tau*color*a))
    +.022*Math.sin(tau*(root*3+color*11)*a)*Math.sin(tau*2*a));
  }else if(flourish){
   // Soft bell attacks and staggered harmonics, deterministic and bounded.
   v=0;
   for(let j=0;j<flourish.notes.length;j++){
    const age=t-j*.085;if(age<0)continue;
    const hz=flourish.root*2**(flourish.notes[j]/12);
    const env=Math.min(1,age/.018)*Math.exp(-age*5)*Math.min(1,(duration-t)/.08);
    v+=env*(.11*Math.sin(tau*hz*age)+.045*Math.sin(tau*hz*2.01*age)+.018*Math.sin(tau*hz*3.97*age));
   }
  }else if(ambient){ // integer cycles over 16 seconds: seamless loop without a click
   const a=t/duration;v=.16*Math.sin(tau*704*a)*( .65+.35*Math.cos(tau*a))+.07*Math.sin(tau*1056*a)+.04*Math.sin(tau*1409*a)*Math.cos(tau*3*a)+.025*Math.sin(tau*2111*a)*Math.sin(tau*2*a);
  }else{
   rng=(Math.imul(rng,1664525)+1013904223)>>>0;filtered=.72*filtered+.28*(rng/2147483648-1);
   const envelope=Math.min(1,t/.009)*Math.exp(-p.decay*t)*Math.min(1,(duration-t)/.045);
   const sweep=p.low*t+(p.high-p.low)*.045*(1-Math.exp(-t/.045));
   const tone=Math.sin(tau*sweep)*.58+Math.sin(tau*(sweep*1.503))*.21+Math.sin(tau*(sweep*2.12))*.09;
   v=.6*envelope*(tone*(1-p.noise)+filtered*p.noise);
  }
  view.setInt16(44+i*2,Math.max(-32767,Math.min(32767,Math.round(v*32767))),true);
 }
 return out;
}
