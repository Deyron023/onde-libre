'use strict';
// Standard MIDI File 0/1. Les durées en noires suivent le tempo choisi pour le remix.
function lireMidi(buffer){
  const v=new DataView(buffer);
  let p=0,limit=v.byteLength;
  const bad=()=>{throw Error('MIDI incomplet ou non pris en charge.')};
  function byte(){if(p>=limit)bad();return v.getUint8(p++)}
  function word(){return byte()*256+byte()}
  function long(){return word()*65536+word()}
  function chaine(){return String.fromCharCode(byte(),byte(),byte(),byte())}
  function variable(){
    let n=0;
    for(let i=0;i<4;i++){const b=byte();n=n*128+(b&127);if(b<128)return n}
    bad()
  }
  if(limit>8*1024*1024||chaine()!=='MThd')bad();
  const header=long(),format=word(),count=word(),ppq=word();
  if(header<6||format>1||!ppq||ppq>=32768||count>256)bad();
  p=8+header;
  const notes=[],tempos=[];
  let fin=0;
  for(let track=0;track<count;track++){
    limit=v.byteLength;
    if(chaine()!=='MTrk')bad();
    const length=long();limit=p+length;if(limit>v.byteLength)bad();
    const on=new Map();
    let tick=0,status=0;
    while(p<limit){
      tick+=variable();
      const t=tick/ppq;
      let code=byte();
      if(code<128){if(!status)bad();code=status;p--}else if(code<240)status=code;
      if(code===255||code===240||code===247){
        const type=code===255?byte():-1,len=variable(),end=p+len;
        if(end>limit)bad();
        if(type===81&&len===3){
          const micros=byte()*65536+word();
          if(micros)tempos.push({t,bpm:60000000/micros})
        }
        p=end;continue
      }
      if(code>=240)bad();
      const op=code>>4,ch=code&15,n=byte(),vel=(op===12||op===13)?0:byte(),id=ch*128+n;
      if(n>127||vel>127)bad();
      if(op===9&&vel){
        if(notes.length>=80000)bad();
        const note={t,n,ch,vel,len:.25};notes.push(note);on.set(id,note)
      }else if(op===8||op===9){
        const note=on.get(id);
        if(note){note.len=Math.max(.02,t-note.t);on.delete(id)}
      }
    }
    fin=Math.max(fin,tick/ppq)
  }
  notes.sort((a,b)=>a.t-b.t);tempos.sort((a,b)=>a.t-b.t);
  return {notes,tempos,bpm:tempos[0]?.bpm||0,fin}
}
if(typeof module!=='undefined')module.exports=lireMidi;
