'use strict';
// Un seul élément audio rejoint le mix. Les URL du salon ne sont pas sauvegardées.
function creerSalon(club){
  let origine='',liste=[],index=0,controle=null,version=0;
  function vider(){
    version++;controle?.abort();controle=null;origine='';liste=[];index=0
  }
  async function choisir(source,n){
    if(origine!==source.id)vider();
    if(!liste.length){
      controle?.abort();
      const seq=++version,requete=controle=new AbortController();
      const delai=setTimeout(()=>requete.abort(),15000);
      let resultats;
      try{resultats=await club.pistes(source,requete.signal)}
      catch(e){
        if(seq===version&&requete.signal.aborted)throw Error('Délai de chargement dépassé.');
        throw e
      }finally{clearTimeout(delai);if(controle===requete)controle=null}
      if(seq!==version||requete.signal.aborted)throw new DOMException('Sélection périmée','AbortError');
      if(!resultats.length)throw Error('Aucun morceau disponible.');
      origine=source.id;liste=resultats
    }
    if(Number.isInteger(n))index=((n%liste.length)+liste.length)%liste.length;
    return {kind:'file',id:source.id+'-'+index,url:liste[index].url,nom:liste[index].nom}
  }
  return {choisir,vider,get liste(){return liste},get index(){return index},get nom(){return liste[index]?.nom||''}}
}
if(typeof module!=='undefined')module.exports=creerSalon;
