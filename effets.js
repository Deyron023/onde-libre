'use strict';
// Mémoire circulaire stéréo, toujours alimentée par le son sans effets.
// Aucune copie des titres entiers. Les temps sont exprimés en échantillons.
class TableFX {
  constructor(rate){
    this.rate=rate;
    // Gains du kick, des percussions et des notes. Le changement de titre
    // réinitialise les effets, sans déplacer les faders de la table.
    this.voies=[1,1,1];this.cibles=[1,1,1];this.rampe=0;
    this.max=Math.ceil(rate*36.1);
    this.ring=[new Float32Array(this.max),new Float32Array(this.max)];
    // Huit temps au tempo minimal de 40 BPM. Réserve fixe, sans copie à chaque tour.
    const capacite=8*Math.ceil(rate*1.5);
    this.extrait=[new Float32Array(capacite),new Float32Array(capacite)];
    this.amount=1;this.gate=1;this.tone=0;this.revision=0;this.reset()
  }
  reset(){
    this.seq=0;this.next=[];this.fx=null;this.voices=[];this.low=[0,0];this.med=[0,0];this.last=[0,0];
    this.fade=null;this.dice=5;this.auto=null;
    this.samples=new Map();this.prochaineNote=Infinity;
    this.mix=this.amount;this.level=this.gate;this.filtre=[0,0];this.color=0;this.coef=1
  }
  post(m){
    if(m.id==='voies'){
      for(let i=0;i<3;i++){
        const v=m.gains?.[i];
        this.cibles[i]=Number.isFinite(v)?Math.max(0,Math.min(1,v)):1
      }
      this.rampe=Math.max(1,Math.round(this.rate*.006));
      return
    }
    if(m.id==='mix'){
      this.amount=Math.max(0,Math.min(1,m.amount));
      if(m.cut&&this.gate){
        // Le Cut ferme aussi les effets déjà armés. Les nouveaux pads peuvent
        // jouer un fragment seul, avec du silence avant et après.
        if(this.fx)this.fx.solo=false;
        if(this.auto)this.auto.solo=false;
        this.next=this.next.filter(e=>['kick','clap','note','hat','autoLoop','sampleKick'].includes(e.id))
      }
      this.gate=m.cut?0:1;
      this.tone=Math.max(-1,Math.min(1,m.tone||0));
      // Centre neutre, vers les graves à gauche et vers les aigus à droite.
      const hz=this.tone<0?16000*160**this.tone:28*200**this.tone;
      this.target=1-Math.exp(-2*Math.PI*hz/this.rate);
      return
    }
    if(m.id==='reset'||m.id==='dry')this.revision=m.revision;
    if(m.id==='reset'){this.reset();return}
    if(m.id==='debutSample'){
      if(!m.notes?.length||!(m.temps>0)||!(m.bpm>0))return;
      const beat=60*this.rate/m.bpm;
      this.samples.set(m.cle,{...m,beat,index:0,tour:0,suivant:m.at});
      this.prochaineNote=Math.min(this.prochaineNote,m.at);
      return
    }
    if(m.id==='finSample'){
      this.samples.delete(m.cle);
      // Fondre uniquement les voix de cette boucle, même si deux pads jouent la même note.
      for(const v of this.voices)if(v.cle===m.cle)v.dur=Math.min(v.dur,v.n/this.rate+.006);
      return
    }
    if(m.id==='dry'){this.samples.clear();this.prochaineNote=Infinity;this.next=[];this.voices=[];this.fx=null;this.auto=null;this.fade=0;return}
    if(m.id==='finAuto'){
      this.next=this.next.filter(e=>e.id!=='autoLoop');
      if(this.auto){this.auto=null;this.fade=0}
      return
    }
    if(m.id==='autoLoop'){
      // Si Loop joue déjà, verrouiller le même extrait sans repartir du début.
      if(this.fx?.id==='loop')m.at=0;
      else m.at=this.next.find(e=>e.id==='loop')?.at??m.at
    }
    if(this.next.length>=256)return;
    this.next.push(m);this.next.sort((a,b)=>a.at-b.at)
  }
  avancerSamples(frame){
    this.prochaineNote=Infinity;
    for(const s of this.samples.values()){
      while(s.suivant<=frame){
        this.trigger(s.notes[s.index],frame,s.cle);
        if(++s.index===s.notes.length){s.index=0;s.tour++}
        // Toujours recalculer depuis le premier départ, sans accumuler les arrondis.
        s.suivant=s.at+Math.round((s.tour*s.temps+s.notes[s.index].t)*s.beat)
      }
      this.prochaineNote=Math.min(this.prochaineNote,s.suivant)
    }
  }
  trigger(m,frame,cle){
    const id=m.id,b=Math.round(this.rate*60/Math.max(40,Math.min(m.bpm||145,300)));
    // Un kick importé joue déjà sur la seconde entrée. Seul son départ est à signaler.
    if(id==='sampleKick'){this.geste('kick',frame,b);return}
    if(['kick','clap','note','hat'].includes(id)){
      if(id==='kick'||id==='clap')this.geste(id,frame,b);
      if(this.voices.length>=24)this.voices.shift();
      this.voices.push({id,cle,n:0,amp:m.amp||.8,hz:m.hz||110,phase:0,dur:Math.max(.055,m.dur||.38)});
      return
    }
    const size=Math.round((m.beats||1)*b);
    if(id==='autoLoop'){
      const court=this.fx?.id==='loop'?this.fx:null;
      const longueur=Math.min(court?.length||size,this.seq,this.extrait[0].length);
      if(longueur<32||this.auto){
        this.onAuto?.({id:'autoLoop',ordre:m.ordre,duree:0});return
      }
      const debut=((court?.from??this.seq)-longueur)%this.max;
      const n=Math.min(longueur,this.max-debut);
      for(let ch=0;ch<2;ch++){
        this.extrait[ch].set(this.ring[ch].subarray(debut,debut+n));
        if(n<longueur)this.extrait[ch].set(this.ring[ch].subarray(0,longueur-n),n)
      }
      this.auto={longueur,pos:court?court.age%longueur:0,solo:!this.gate};
      if(court)this.fx=null;
      this.fade=0;
      this.onAuto?.({id:'autoLoop',ordre:m.ordre,duree:longueur/this.rate,depart:(frame-this.auto.pos)/this.rate});
      return
    }
    const duration={reverse:2*b,scratch:b,echo:4*b,loop:size*2,break:4*b,drop:2*b,
      rise:4*b,filter:4*b,volume:2*b,eq:2*b,pan:2*b}[id];
    if(!duration)return;
    const available=Math.min(this.seq,this.max-1);
    const length=Math.min(size,available);
    if((id==='loop'||id==='reverse'||id==='scratch')&&length<32)return;
    if(id==='drop'&&!this.gate){this.gate=1;this.onDrop?.()}
    this.fx={id,b,solo:!this.gate,from:this.seq,age:0,length,n:id==='reverse'?Math.min(duration,available):duration,arg:m.arg||0};
    this.fade=0;
    this.geste(id,frame,this.fx.n);
    if(id==='drop')this.trigger({id:'kick',bpm:m.bpm,amp:.95})
  }
  geste(nom,frame,duree){
    // Annoncer les effets acceptés sur l'horloge audio, jamais à la mise en file.
    if(frame!=null&&this.amount>0)this.onGeste?.({id:'geste',nom,depart:frame/this.rate,
      duree:duree/this.rate,force:this.amount,revision:this.revision})
  }
  percu(){
    let out=0;
    for(let i=this.voices.length-1;i>=0;i--){
      const v=this.voices[i],t=v.n++/this.rate;
      if(t>=v.dur){this.voices.splice(i,1);continue}
      const tail=Math.min(1,t*800,(v.dur-t)*150);
      if(v.id==='kick'){
        const z=2*Math.PI*(46*t+3.1*(1-Math.exp(-57*t)));
        out+=this.voies[0]*.84*v.amp*tail*Math.tanh(1.7*Math.sin(z))*Math.exp(-10*t)
      }else if(v.id==='note'){
        v.phase=(v.phase+v.hz/this.rate)%1;
        const z=Math.PI*2*v.phase;
        out+=this.voies[2]*.34*v.amp*tail*(Math.sin(z)+.54*Math.sin(z*2)+.4*Math.sin(z*3)*Math.exp(-18*t))*Math.exp(-2.2*t/v.dur)
      }else{
        this.dice=(Math.imul(this.dice,1664525)+1013904223)>>>0;
        const noise=this.dice/2147483648-1;
        const e=v.id==='hat'?Math.exp(-54*t):Math.exp(-17*t)*(.45+.55*Math.abs(Math.sin(220*t)));
        out+=this.voies[1]*v.amp*.46*noise*e*tail
      }
    }
    return out
  }
  past(ch,n){
    if(n<0||n>=this.seq||this.seq-n>=this.max)return 0;
    const k=Math.floor(n),f=n-k,t=this.ring[ch];
    return t[k%this.max]*(1-f)+t[(k+1)%this.max]*f
  }
  process(ins,outs,frame,samples=[]){
    const r=this.rate,smooth=Math.min(1,600/r),low=1-Math.exp(-6.283*160/r);
    const color=Math.sign(this.tone)*Math.min(1,Math.abs(this.tone)*10);
    for(let i=0;i<outs[0].length;i++){
      while(this.next.length&&this.next[0].at<=frame+i)this.trigger(this.next.shift(),frame+i);
      if(frame+i>=this.prochaineNote)this.avancerSamples(frame+i);
      if(this.rampe){
        for(let j=0;j<3;j++)this.voies[j]+=(this.cibles[j]-this.voies[j])/this.rampe;
        this.rampe--
      }
      const f=this.fx,perc=this.percu(),n=this.seq,boucle=this.auto;
      // Les coupures et les faders ne déplacent jamais la tête de lecture.
      this.mix+=smooth*(this.amount-this.mix);
      this.level+=smooth*(this.gate-this.level);
      if(Math.abs(this.level-this.gate)<1e-6)this.level=this.gate;
      if(Math.abs(this.mix-this.amount)<1e-6)this.mix=this.amount;
      this.color+=smooth*(color-this.color);
      if(Math.abs(this.color-color)<1e-6)this.color=color;
      this.coef+=smooth*((this.target||1)-this.coef);
      let dry=1,wet=0,back=-1,k=.15,vol=1,pan=0;
      if(f){
        const a=f.age,p=a/f.n;
        wet=Math.min(1,a/(r*.005),(f.n-a)/(r*.009));dry=1-wet;
        if(f.id==='reverse')back=f.from-1-a;
        if(f.id==='loop'){
          const u=a%f.length;
          back=f.from-f.length+u;
          wet*=Math.min(1,u/(r*.002),(f.length-u)/(r*.002))
        }
        if(f.id==='scratch')back=f.from-1-(f.length-2)*(.5-.5*Math.cos(p*4*Math.PI));
        if(f.id==='filter'||f.id==='rise'){
          const pos=f.id==='rise'?1-p:Math.sin(p*Math.PI);
          k=1-Math.exp(-6.283*(130+12400*Math.pow(1-pos,4))/r)
        }
        if(f.id==='volume')vol=Math.pow(10,f.arg/40);
        if(f.id==='pan')pan=f.arg
      }
      for(let ch=0;ch<2;ch++){
        const direct=(ins[ch]||ins[0])?.[i]||0;
        const x=boucle?this.extrait[ch][boucle.pos]:direct;
        this.ring[ch][n%this.max]=x;
        this.low[ch]+=(x-this.low[ch])*low;
        this.med[ch]+=(x-this.med[ch])*k;
        let y=x;
        if(f){
          if(back>=0)y=this.past(ch,back);
          if(f.id==='echo')y=.52*this.past(ch,n-f.b)+.29*this.past(ch,n-2*f.b)+.15*this.past(ch,n-3*f.b);
          if(f.id==='break')y=x-this.low[ch];
          if(f.id==='drop')y=x+.36*this.low[ch];
          if(f.id==='filter'||f.id==='rise')y=this.med[ch];
          if(f.id==='volume')y=x*vol;
          if(f.id==='pan')y=x*(1-Math.max(0,ch?-pan:pan));
          if(f.id==='eq')y=[this.low[ch],this.med[ch],x-this.low[ch],x-this.med[ch]][f.arg]||0;
          if(!f.solo||this.gate)y=dry*x+wet*y
        }
        if(this.fade!==null)y=this.last[ch]+(y-this.last[ch])*this.fade;
        this.last[ch]=y;
        this.filtre[ch]+=(y-this.filtre[ch])*this.coef;
        if(this.color<0)y+=(-this.color)*(this.filtre[ch]-y);
        else if(this.color>0)y-=this.color*this.filtre[ch];
        const piste=this.mix===1?y:direct+(y-direct)*this.mix;
        const sample=(samples[ch]||samples[0])?.[i]||0;
        const fragment=this.gate?0:boucle?.solo?y*(1-this.level):f?.solo?y*wet*(1-this.level):0;
        outs[ch][i]=piste*this.level+(fragment+perc+sample)*this.mix
      }
      if(this.fade!==null&&(this.fade+=1/(r*.002))>=1)this.fade=null;
      this.seq++;
      if(boucle&&++boucle.pos===boucle.longueur){boucle.pos=0;this.fade=0}
      if(f&&++f.age>=f.n)this.fx=null
    }
  }
}
if(typeof registerProcessor==='function'){
  registerProcessor('onde-remix',class extends AudioWorkletProcessor{
    constructor(){
      super();this.dsp=new TableFX(sampleRate);
      this.dsp.onDrop=()=>this.port.postMessage({id:'drop'});
      this.dsp.onGeste=m=>this.port.postMessage(m);
      this.dsp.onAuto=m=>this.port.postMessage(m);
      this.port.onmessage=e=>this.dsp.post(e.data)
    }
    process(inputs,outputs){
      this.dsp.process(inputs[0],outputs[0],currentFrame,inputs[1]);return true
    }
  })
}
if(typeof module!=='undefined')module.exports=TableFX;
