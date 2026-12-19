'use strict';
const Club=(()=>{
  const base='https://sound.fmtribe.fr/';
  // Le contexte du compteur reste privé et disparaît avec chaque liste de pistes.
  const contextes=new WeakMap(),lecteurs=new WeakSet();
  const surSite=location.origin===new URL(base).origin;
  const extension=location.protocol==='chrome-extension:' && !!globalThis.chrome?.tabs;
  const normaliser=([kind,name,count,id])=>{
    if(!['album','playlist'].includes(kind)||typeof id!=='string'||!/^[a-z0-9_-]{1,80}$/i.test(id)||typeof name!=='string'||!name.trim())return null;
    return {kind,id:kind+'-'+id,nom:name.trim().slice(0,100),count:Number.isInteger(count)&&count>0?count:0,url:base+'?'+kind+'='+id};
  };
  function lien(v){
    const u=new URL(v);
    if(u.origin!==new URL(base).origin || u.username || u.password || u.pathname!=='/')throw Error('Adresse du club invalide');
    const k=['playlist','album'].find(key=>u.searchParams.has(key));
    if(!k || !normaliser([k,'Test',0,u.searchParams.get(k)]))throw Error('Copie un lien de playlist ou d’album du salon.');
    return [k,u.searchParams.get(k)]
  }
  // La page du salon est lue dans un gabarit inerte. Aucun contenu du salon
  // n'est injecté dans l'interface et seuls les liens de sélection en sortent.
  function selections(zone){
    if(!zone)throw Error('Page du salon non reconnue');
    if(zone.querySelector('#connexion, #inscription')&&!zone.matches('[data-fm-session]:not([data-fm-session=""])'))return null;
    const items=new Map();
    for(const a of zone.querySelectorAll('a[href]')){
      if(a.closest('[hidden], [aria-hidden="true"], template, form'))continue;
      try{
        const url=new URL(a.getAttribute('href'),base);
        const [kind,id]=lien(url);
        const libelle=Array.from(a.childNodes,n=>n.textContent).join(' ').trim();
        const titre=(libelle||a.getAttribute('aria-label')||a.getAttribute('title')||'').replace(/\s+/g,' ').trim();
        const total=titre.match(/(?:^|\s|·)(\d+)\s*titres?\s*$/i);
        const nom=total?titre.slice(0,total.index).replace(/[\s·|–-]+$/,''):titre;
        const item=normaliser([kind,nom,Number(total?.[1]||0),id]);
        if(item&&(!items.has(item.id)||item.count))items.set(item.id,item)
      }catch{ /* Une entrée de navigation ne fait pas partie du catalogue. */ }
    }
    if(!items.size&&!zone.matches('[data-fm-session]:not([data-fm-session=""])')&&!zone.querySelector('article'))return null;
    return [...items.values()]
  }
  const integre=surSite||extension;
  function probleme(utilisateur){
    return Object.assign(new Error(utilisateur),{utilisateur})
  }
  async function pageSalon(url,signal){
    if(!integre)throw probleme('La lecture FM Tribe requiert la version du jeu hébergée sur le site.');
    const response=await fetch(url,{
      credentials:extension?'include':'same-origin',mode:extension?'cors':'same-origin',
      cache:'no-store',referrerPolicy:'no-referrer',headers:{Accept:'text/html'},signal
    });
    if(response.status===401||response.status===403)return null;
    if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))throw probleme('Salon indisponible.');
    const page=document.createElement('template');
    page.innerHTML=await response.text();
    const zone=page.content.querySelector('main#fm-page');
    if(!zone)throw probleme('Page du salon non reconnue.');
    if(zone.querySelector('#connexion, #inscription')&&!zone.matches('[data-fm-session]:not([data-fm-session=""])'))return null;
    if(surSite){
      const lecteur=page.content.querySelector('audio[data-fm-social]')||zone.querySelector('[data-fm-social]');
      const csrf=lecteur?.dataset?.fmSocial;
      const secondes=Number(lecteur?.dataset?.fmSeconds);
      if(csrf)contextes.set(zone,{csrf,seuil:Number.isFinite(secondes)&&secondes>0?secondes:20})
    }
    return zone
  }
  async function catalogue(signal){
    const zone=await pageSalon(base,signal);
    return zone?selections(zone):null
  }
  // Même ordre et mêmes attributs que le lecteur FM Tribe. Aucun lien de téléchargement.
  function referenceRadio(url,selection){
    // Pour une radio partagée, le lecteur du Cloud met l'identifiant sur le flux.
    // Ne jamais déduire une référence du titre, d'une jaquette ou d'un autre salon.
    const q=url.searchParams;
    if(!selection||url.pathname!=='/'||q.get('playlist')!==selection||q.get('public-media')!=='audio')return;
    if(q.has('download')||q.has('album')||['playlist','public-media','id'].some(k=>q.getAll(k).length!==1))return;
    const id=q.get('id');
    if(/^[a-f0-9]{24}$/i.test(id))return id
  }
  function titres(zone,selection){
    const items=[];
    for(const bouton of zone.querySelectorAll('button.track[data-audio]')){
      if(bouton.disabled)continue;
      const chemin=bouton.dataset.audio?.trim();
      if(!chemin)continue;
      let url;
      try{url=new URL(chemin,base)}catch{continue}
      if(url.origin!==new URL(base).origin||url.protocol!==new URL(base).protocol||url.username||url.password)continue;
      const nom=bouton.dataset.title?.trim().slice(0,180)||'Piste '+(items.length+1);
      const piste={nom,url:url.href},social=contextes.get(zone),track=bouton.dataset.fmTrack||referenceRadio(url,selection);
      if(social&&track)contextes.set(piste,{...social,track});
      items.push(piste)
    }
    return items
  }
  async function pistes(source,signal){
    const [kind,id]=lien(source.url);
    if(source.id!==kind+'-'+id)throw probleme('Sélection FM Tribe inconnue.');
    const zone=await pageSalon(base+'?'+kind+'='+id,signal);
    if(!zone)throw probleme('Session expirée. Reconnecte-toi à FM Tribe.');
    return titres(zone,kind==='playlist'?id:null)
  }
  // Même compteur que le salon. Une reprise ou une boucle garde le même ticket.
  function suivre(media,piste,audible,confirmer){
    const params=contextes.get(piste);
    if(!params||lecteurs.has(media)||media.src!==piste.url)return;
    lecteurs.add(media);
    const {csrf,track,seuil}=params;
    let valide=false,occupe=false,ticket='',prochain=0,secondes=0;
    let instant=performance.now(),position=media.currentTime;
    function repere(){instant=performance.now();position=media.currentTime}
    const actif=()=>!valide&&media.src===piste.url&&!media.paused&&!media.seeking&&!media.muted&&media.volume>0&&audible();
    async function envoyer(){
      if(occupe||!actif()||performance.now()<prochain||(ticket&&secondes<seuil))return;
      occupe=true;
      try{
        const body=new URLSearchParams({csrf,track,op:ticket?'listen_end':'listen_start'});
        if(ticket)body.set('ticket',ticket);
        const r=await fetch(base+'?fm-social=1',{method:'POST',credentials:'same-origin',mode:'same-origin',
          cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',body,signal:AbortSignal.timeout(10000)});
        if(r.status===425){prochain=performance.now()+1250;return}
        if(!r.ok){if(r.status>=400&&r.status<500)valide=true;throw Error('Indisponible')}
        const data=await r.json();
        if(!ticket){
          if(!data.ticket)throw Error('Lecture indisponible');
          ticket=data.ticket
        }else{
          if(data.retry){prochain=performance.now()+1250;return}
          valide=true;
          if(Number.isSafeInteger(data.plays))confirmer(data.plays)
        }
      }catch{prochain=performance.now()+10000}
      finally{occupe=false}
    }
    media.addEventListener('playing',()=>{repere();envoyer()});
    for(const ev of ['pause','waiting','seeking','seeked','volumechange'])media.addEventListener(ev,repere);
    media.addEventListener('timeupdate',()=>{
      if(valide)return;
      const avance=media.currentTime-position,duree=(performance.now()-instant)/1000;
      repere();
      if(!actif()||avance<=0||avance>2.5||avance>duree+.25)return;
      if(ticket)secondes+=Math.min(avance,duree);
      envoyer()
    });
    envoyer()
  }
  // Seules la connexion et la navigation explicite vers le compte quittent le jeu.
  function connexion(){window.open(base+'#connexion','_blank','noopener,noreferrer')}
  function externe(){window.open(base,'_blank','noopener,noreferrer')}
  return {base,surSite,extension,integre,normaliser,lien,connexion,selections,catalogue,externe,titres,pistes,suivre}
})();
if(typeof module!=='undefined')module.exports=Club;
