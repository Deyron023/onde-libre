// Illustration procédurale du site. Les calques fixes sont recalculés à chaque changement de lieu.
'use strict';
// Une planche de danseurs de dos, calculée une seule fois pour les deux modes.
// Les poses couvrent deux temps. Les hauts, coiffures, bras et accessoires sont indépendants.
let silhouettes;
function planchePublic(){
  if(silhouettes)return silhouettes;
  const toile=document.createElement('canvas'),p=toile.getContext('2d');
  const styles=24,poses=16,w=52,h=84;
  // 16 pas de base, puis 4 angles par attitude (repos, bras à trois hauteurs, saut).
  const colonnes=poses+5*4;
  toile.width=w*colonnes;toile.height=h*styles;
  const rond=(x,y,r,c)=>{p.fillStyle=c;p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fill()};
  const trait=(x,y,u,v,c,l)=>{p.strokeStyle=c;p.lineWidth=l;p.beginPath();p.moveTo(x,y);p.lineTo(u,v);p.stroke()};
  p.lineCap='round';
  const habits=['#412d53','#255169','#9c455b','#303054','#4d4078','#295556','#844644','#332a48'];
  const bords=['#fb9f85','#78e7df','#ffbc82','#c4a0f8','#f282c1','#6fe6b6'];
  for(let i=0;i<styles;i++)for(let j=0;j<colonnes;j++){
    const attitude=Math.floor((j-poses)/4),repos=attitude===0,vol=attitude===4;
    const a=2*Math.PI*j/(j<poses?poses:4),acc=1.6+i%4;
    const saute=repos?-3:vol?1:acc*(.5+.5*Math.cos(a*2)),bal=Math.sin(a)*(repos?1:3);
    const c=habits[i%habits.length],lumiere=bords[i%6],nuit='#141328',peau=['#734448','#ae6955','#d49780','#985b53'][i%4];
    const veste=i%5!==0,largeur=i%3+12;
    p.save();p.translate(j*w+26,i*h+79);
    if(!vol){p.fillStyle='#08091666';p.beginPath();p.ellipse(0,0,14,2.4,0,0,Math.PI*2);p.fill()}
    for(const d of [-1,1]){
      const genou=d*(vol?10:repos?8:6)+bal*.6,cheville=d*(vol?5:6+i%3);
      const pied=vol?-6-(d*bal>0?4:0):-1-(d*bal>0?Math.abs(bal):0);
      trait(d*3,-23-saute,genou,-13,nuit,7);trait(genou,-13,cheville,pied,nuit,5.5);
      trait(cheville-2,pied,cheville+2,pied,i%3?'#1e1932':'#9382aa',3);
      trait(cheville+2,pied+1,cheville-2,pied+1,'#615978',.9)
    }
    const haut=-41-saute;
    trait(0,-24-saute,bal,haut,c,largeur);
    trait(-5,-27-saute,bal-6,haut,lumiere+'73',1.8);
    trait(bal-6,haut,bal+6,haut,c,7.5);
    for(const d of [-1,1]){
      const leve=!repos&&(i%7===0||(i%4===1&&d===1)||(i%5===3&&d===-1));
      const ouverture=leve?1:Math.max(0,Math.min(1,attitude/3));
      const angle=ouverture*(2.29+.22*Math.sin(i*3+d))-1.08+Math.sin(a+d)*.13;
      const coude=bal+d*(6+10*Math.cos(angle)),y=haut-10*Math.sin(angle);
      const bras=angle+(repos ? .08 : .36)+.18*Math.cos(a+i);
      const poignet=Math.max(-23,Math.min(23,coude+d*9*Math.cos(bras))),main=y-9*Math.sin(bras);
      trait(bal+d*6,haut,coude,y,c,5.8);trait(coude,y,poignet,main,veste?c:peau,4.4);
      trait(bal+d*6,haut-2,coude,y-1.6,lumiere+'b0',1.3);
      rond(poignet,main,2.4,peau);
      if(ouverture===1&&i%3===0){
        trait(poignet,main+2,poignet-d*2,main-7,lumiere+'65',5);
        trait(poignet,main,poignet-d*2,main-7,lumiere,2)
      }
    }
    if(i%3===2)trait(bal-5,haut+7,bal+5,haut+7,lumiere,1.8);
    if(i%5===2){trait(bal-6,haut,4,-21,nuit,2);trait(-1,-30,4,-34,'#39243e',7)}
    const tete=haut-9,cheveux=['#19152c','#362040','#392337','#271c2b','#512f3e'][i%5];
    rond(bal,tete,6.6,lumiere);rond(bal,tete+1,6.4,cheveux);
    if(i%6===1||i%6===4){rond(bal-2,tete-6,3.8,cheveux);trait(bal+3,tete,bal+5,tete+14,cheveux,5)}
    if(i%6===2){rond(bal,tete-2,6,c);trait(bal-6,tete,bal+6,tete,lumiere,2)}
    if(i%6===3){rond(bal,tete+3,8,c);rond(bal,tete+4,6,nuit);trait(bal-5,haut+1,bal+5,haut+1,lumiere+'aa',1.5)}
    if(i%6===0)trait(bal-5,tete-3,bal+7,tete-3,lumiere,2.2);
    p.restore()
  }
  silhouettes={toile,styles,poses,w,h};return silhouettes
}
function dispositionPublic(jauge,largeur,profondeur){
  const n=Math.max(1,jauge);
  const rangs=Math.max(2,Math.round(Math.sqrt(n*profondeur/largeur*1.72)));
  const colonnes=Math.ceil(n*1.07/rangs);
  const pas=largeur/(colonnes+1);
  const echelle=Math.min(1.48,pas/33,profondeur/(62+21*rangs));
  return {n,rangs,colonnes,pas,echelle}
}
// Placement reproductible. Les premiers arrivants gardent leur place quand la piste se remplit.
function placesPublic(jauge,largeur,profondeur){
  let graine=711;
  function hasard(){graine=(Math.imul(graine,1664525)+1013904223)>>>0;return graine/4294967296}
  const {n,rangs,colonnes,pas,echelle}=dispositionPublic(jauge,largeur,profondeur),places=[];
  // Garder les pieds et les ombres dans le cadre, même au dernier rang.
  const premier=62*echelle+4,dernier=profondeur-7*echelle;
  for(let r=0;r<rangs;r++){
    const z=r/(rangs-1);
    for(let k=0;k<colonnes;k++){
      const u=(k+.5+(r%2?-.21:.21)+(hasard()-.5)*.51)/colonnes-.5;
      const x=u*(largeur-pas)*(.77+.21*z);
      const y=premier+(dernier-premier)*Math.min(1,z+(hasard()-.5)*.46/rangs);
      const taille=echelle*(.74+.39*z+hasard()*.13);
      const ordre=1.12*Math.abs(u)+.43*z+hasard()*.50+.07*Math.sin(k*1.7+r);
      places.push({x,y,taille,ordre,style:Math.floor(hasard()*24),phase:hasard(),retard:hasard()*.28})
    }
  }
  places.sort((a,b)=>a.ordre-b.ordre);
  places.length=n;
  places.forEach((v,i)=>v.id=i);
  return places.sort((a,b)=>a.y-b.y)
}

// Position relative aux platines. La phase est celle du morceau, en temps.
// Les mains passent de la console aux disques en alternance, avec un temps
// pendant lequel les deux mains sont sur les disques.
function poseDJ(phase,danse){
  const limiter=x=>Math.min(1,Math.max(0,x));
  const presence=1-limiter(danse?.calme??1),levier=danse?.leveeDJ??0;
  const rythme=phase*2*Math.PI;
  const appui=Math.max(danse?.accent||0,.5+.5*Math.cos(rythme-.45));
  const hoche=presence*appui*(1-levier);
  const ax=danse?.lumiere?.axe||0;
  const bal=presence*(5*Math.sin(rythme/4)+ax*6)*(1-levier);
  const y=5*hoche-3*levier;
  const tete={x:bal*1.35,y:-116+y+5*hoche};
  const bras=[-1,1].map(d=>{
    const console=presence*limiter(2.2*d*Math.sin(rythme/8));
    const dx=Math.cos(rythme/2)*presence;
    const xDisque=46+6*dx+5*(danse?.bal||0);
    const xRepos=xDisque*(1-console)+(8-4*dx)*console;
    const epaule={x:bal+d*15,y:-93+y};
    // Le coude mène le geste vers l'extérieur, le poignet finit au-dessus du casque.
    const arc=Math.sin(levier*Math.PI);
    const coude={x:bal+d*(27+6*levier+8*arc),y:-77+y-34*levier};
    const main={
      x:d*(xRepos*(1-levier)+(36+3*dx)*levier+20*arc),
      y:(-68+2*presence*Math.sin(rythme/2))*(1-levier)-levier*(137+3*d*dx)
    };
    return {epaule,coude,main}
  });
  return {bal,y,tete,bras}
}

function paysage(canvas) {
  const ctx=canvas.getContext('2d'), fond=document.createElement('canvas');
  let g=ctx,seed=12,key='',W,H,unit,mid,base,frame=0,last=0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function r(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function oval(x,y,a,b,c){g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fillStyle=c;g.fill()}
  const dot=(x,y,a,c)=>oval(x,y,a,a,c);
  function line(x,y,a,b,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()}
  function shape(c,...p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fillStyle=c;g.fill()}
  function grad(y,b,...cols){let v=g.createLinearGradient(0,y,0,b);cols.forEach((c,i)=>v.addColorStop(i/(cols.length-1),c));return v}
  function glow(x,y,radius,c){let v=g.createRadialGradient(x,y,0,x,y,radius);v.addColorStop(0,c);v.addColorStop(1,c.slice(0,7)+'00');dot(x,y,radius,v)}
  function pine(x,y,h,c){
    r(x-h*.014,y-h*.74,h*.028,h*.75,c);
    for(let i=0;i<10;i++){
      const b=y-h+h*(.12+i*.079),w=h*(.04+i*.017);
      shape(c,x,b-h*.21,x+w*.55,b-h*.064,x+w*.4,b-h*.076,x+w,b,x+w*.55,b-2,x+w*.72,b+h*.025,x,b-h*.01,x-w*.77,b+h*.03,x-w*.53,b,x-w*(.9+rand()*.32),b+2,x-w*.52,b-h*.05,x-w*.68,b-h*.05);
    }
  }
  function ridge(y,amp,c,trees){
    const off=rand()*6;
    let lastY;
    for(let x=-32;x<W+32;x+=4){
      const yy=y-amp*(.46*Math.sin(x*.009+off)+.23*Math.cos(x*.023+off)+.13*Math.sin(x*.045)+.09*rand()+.33*Math.abs(x-W*.6)/W);
      if(lastY!==undefined)shape(c,x-4.9,lastY,x,yy,x+1,H,x-4.9,H);
      if(trees&&rand()<.66)pine(x,yy+4,trees*(.22+rand()),c);
      lastY=yy
    }
  }
  function hangar(){
    seed=135;g=fond.getContext('2d');
    const sol=base-27,plafond=Math.min(70,sol*.19);
    r(0,0,W,H,grad(0,sol,'#101625','#364557','#222835','#141427'));
    for(let i=0;i<W;i+=9){
      r(i,plafond,3,sol-plafond,'#080d172b');r(i+3,plafond,1,sol-plafond,'#b8e4ed0f')
    }
    // Verrière, fermes et portiques en acier.
    for(let x=mid-Math.ceil(W/240)*120;x<W;x+=120){
      r(x,plafond-45,119,38,'#0c1826');
      for(let j=0;j<6;j++){
        const a=x+3+j*19;
        r(a,plafond-42,17,31,grad(plafond-42,plafond-11,'#406890','#b2e3e3'));
        r(a,plafond-42,17,31,'rgba(9,24,51,'+rand()*.45+')');
        r(a,plafond-29,17,2,'#203049')
      }
      line(x,plafond-51,x+59,plafond,'#111828',7);
      line(x+59,plafond,x+120,plafond-51,'#111828',7);
      line(x,plafond-51,x-24,0,'#1c2435',6)
    }
    for(const y of [plafond-50,plafond-7,sol-47]){
      r(0,y,W,8,'#111626');r(0,y,W,1.6,'#798391')
    }
    for(let x=mid-Math.ceil(W/320)*160;x<W;x+=160){
      r(x-7,plafond,14,sol-plafond,'#131d2b');r(x-7,plafond,2,sol-plafond,'#536070');
      line(x,plafond+64,x+63,plafond,'#192535',7);
      line(x,plafond+64,x-63,plafond,'#192535',7);
      r(x-9,sol-60,18,60,'#192135');
      for(let i=0;i<4;i++)shape('#d69e52',x-8,sol-5-i*13,x+8,sol-11-i*13,x+8,sol-17-i*13,x-8,sol-11-i*13);
      r(x-37,plafond,74,6,'#111725');r(x-32,plafond+5,64,3,'#ddfffc');
      glow(x,plafond+5,95,'#71daff45');
      shape(grad(plafond,sol,'#d0ffff1e','#aceaff00'),x-32,plafond+8,x+32,plafond+8,x+102,sol,x-102,sol)
    }
    r(0,sol,W,H-sol,grad(sol,H,'#151826','#505566','#282d3c'));
    for(let i=-Math.ceil(W/180);i<=W/180;i++)line(mid+i*94,sol,mid+i*166,H,'#14172680',1.5);
    for(let y=sol+8;y<H;y+=(y-sol)*.91)line(0,y,W,y,'#11182a70',1.4);
    for(let i=0;i<1700;i++)r(rand()*W,sol+rand()*(H-sol),rand()*6,.75,i%2?'#f2feff1e':'#0709164a');
    for(let d of [-1,1]){
      const x=mid+d*275;
      line(x,sol,x+d*97,H,'#ffb951ac',4);
      line(x,sol,x-67*d,sol,'#ffb951ac',3);
      glow(mid+d*220,base-48,142,d<0?'#62c6db22':'#cc965e29')
    }
    g=ctx
  }
  function background(spot,night,aurora){
    seed=404+spot*11; g=fond.getContext('2d');
    const horizon=Math.max(40,base-Math.min(140,base*.42)),sunX=Math.min(W*.87,mid+225),sunY=Math.max(35,horizon-Math.min(139,base*.22));
    const skies=[['#201e47','#574472','#af627d','#fa8567','#ffc277'],['#151f48','#45578d','#787ca2','#d08a9c','#ffc58d'],['#1b1636','#653459','#b55063','#fb784f','#ffa461'],['#091837','#173c61','#2b7178','#74b1af','#e3b58f']];
    r(0,0,W,H,grad(0,horizon,...(night?['#080c24','#161942','#35265c','#614273','#ab6179']:skies[spot])));
    if(aurora||spot===3)for(let x=0;x<W;x+=3){
      let i=(x-W*.16)/3;
      let y=110+Math.sin(i*.027)*46+Math.sin(i*.042)*34;
      g.globalAlpha=Math.min(1,Math.sin(Math.PI*x/W)*1.5);
      r(x,y-170,3,200,grad(y-170,y+30,'#49e9c000','#3fe8c329','#7dfabe55','#7dfabe00'))
    }
    for(let i=0;i<510;i++){
      let x=rand()*W,y=rand()*horizon*.83;
      g.globalAlpha=rand()*(night?.95:.73)*(1-y/horizon);
      dot(x,y,.4+rand()*1.25,'#fff3da');
      if(i%29===0){line(x-4,y,x+4,y,'#fff5d5');line(x,y-5,x,y+5,'#fff5d5')}
    }
    g.globalAlpha=1;
    glow(sunX,sunY,night?125:335,night?'#75a8fa66':'#ffb148d0');
    dot(sunX,sunY,night?43:79,night?'#fff5c8':grad(sunY-79,sunY+79,'#fff3c2','#ffe298','#ffad69'));
    if(!night)for(let i=0;i<8;i++)r(sunX-85,sunY+5+i*10,170,1.5+i*.47,'#fa94644d');
    for(let i=0;i<26;i++){
      const x=rand()*W,y=rand()*horizon*.66+horizon*.14,w=55+rand()*280;
      const col=night?'#6e539032':(i%2?'#ffb37933':'#ff998745');
      for(let j=0;j<16;j++){let a=rand(),z=y-28*a;oval(x+w*a,z+rand()*12,rand()*w*.26+3,rand()*6+.8,col)}
    }
    if(!night)for(let j=0;j<7;j++){
      const x=mid-110+rand()*180,y=sunY-94+rand()*60;
      line(x-6,y-2,x,y+1,'#442443af',1.5);line(x,y+1,x+6,y-3,'#442443af',1.5)
    }
    ridge(horizon-60,112,night?'#35305c':'#85506a',0);
    ridge(horizon-32,89,night?'#272346':'#583e62',12);
    if(spot===2){
      for(let x=0;x<W;x+=118){
        const y=horizon-28-rand()*45;
        r(x,y,120,190,'#362f4b');
        shape('#362f4b',x,y+1,x+117,y-45,x+117,y+1);
        for(let i=0;i<7;i++)r(x+8+i*14,y+10,7,12,rand()<.33?'#e59253':'#211f36');
        if(rand()<.4){r(x,y-104,21,111,'#302c43');r(x-2,y-108,25,9,'#292438');dot(x+11,y-111,2,'#ee6d52')}
      }
    }
    ridge(horizon+4,57,night?'#171932':'#322c4b',35);
    if(spot===1){
      r(0,horizon+22,W,141,grad(horizon+22,horizon+144,'#917389','#3e4a6d'));
      for(let i=0;i<780;i++)r(rand()*W,horizon+22+rand()*130,rand()*65,.8,'#ffd7a864')
    }
    ridge(base-58,25,'#18182b',spot===1?10:43);
    for(let i=0;i<80;i++){
      let x=rand()*W;
      if(Math.abs(x-mid)>W*.28)pine(x,base-22,60+rand()*176,'#19182d')
    }
    r(0,base-30,W,H,grad(base-30,H,night?'#221a3d':'#483044','#221c33','#100e1e'));
    for(let i=0;i<2200;i++){
      const x=rand()*W,y=base-30+rand()*(H-base+33);
      line(x,y,x+rand()*18,y-rand()*4,i%2?'#120f2455':'#e1846723',.4+rand()*2)
    }
    for(let side of [-1,1]){
      for(let j=0;j<16;j++){
        const x=(side===1?W:0)-side*rand()*W*.134;
        pine(x,base+rand()*34,100+rand()*225,'#111424')
      }
      pine(side===1?W-20:28,base+90,440+rand()*128,'#101020');
    }
    for(let i=0;i<2500;i++){
      let x=rand()*W,y=base+rand()*(H-base);
      if(Math.abs(x-mid)>290+rand()*330)line(x,y,x-5+rand()*12,y-rand()*18,'#0f10206e',2)
    }
    // Guirlandes entre les pins
    for(const dir of [-1,1]){
      let px=mid+dir*219,py=base-172;
      for(let i=1;i<=29;i++){
        const x=mid+dir*(219+i*24),y=base-172+Math.sin(i/29*Math.PI)*66-i*2.9;
        line(px,py,x,y,'#141123',2.4);line(x,y,x,y+7,'#151326',2);
        dot(x,y+8,3.8,'#ffe7a4');glow(x,y+8,17,'#ffb454aa');px=x;py=y;
      }
    }
    for(let i=0;i<14000;i++)r(rand()*W,rand()*H,1.4,1.4,rand()<.5?'#110a2514':'#fff3cf12');
    g=ctx;
  }
  function van(x,y,kind,peinture,amenagement=0){
    const c=peinture||'#f48862',semi=kind===3,largeur=[200,250,308,368][kind];
    const l=-largeur*.5,d=-l,nez=d-(kind?78:74),fin=nez-(semi?25:2),haut=[111,130,148,156][kind];
    g.save();g.translate(x,y);
    oval(0,0,d+20,14,'#090916ab');
    r(l,-32,largeur,14,'#100e20');
    if(semi){r(l+25,-40,largeur-90,7,'#888193');r(nez-12,-61,8,36,'#232236')}
    r(l,-haut,fin-l,haut-35,grad(-haut,-33,c,'#45344b'));
    r(l,-haut,fin-l,4,'#ffe2ce');
    r(l+6,-haut+10,fin-l-12,haut-53,'#262038');
    r(l+9,-haut+13,fin-l-18,haut-59,grad(-haut,-42,'#17192e','#34293d'));
    if(!kind)shape(c,l,-haut,nez+32,-haut,nez+60,-69,nez,-65,nez,-haut+5,l,-haut+5);
    const toit=kind===0?-104:kind===1?-96:kind===2?-116:-139;
    shape(c,nez,toit,d-29,toit,d-7,-65,d,-58,d,-28,nez,-28);
    if(semi){r(nez+2,toit-6,43,9,c);r(nez+8,toit+7,27,6,'#201a30')}
    const vitre=semi?-112:toit+7;
    shape('#171a30',nez+9,vitre,d-32,vitre,d-14,-65,nez+9,-65);
    line(nez+17,vitre+3,nez+26,-66,'#90849b',3);
    r(nez+8,-55,13,3,'#201833');r(d-10,-49,10,9,'#ffe8ad');glow(d,-44,23,'#ffc47199');
    r(l+1,-46,5,11,'#ff746f');r(d-40,-33,45,6,'#898395');
    const roues=[[l+34,d-33],[l+35,d-32],[l+35,l+76,d-34],[l+32,l+71,nez-17,d-28]][kind];
    for(const a of roues){
      dot(a,-13,20,'#0c0a18');dot(a,-13,12,'#8e899b');dot(a,-13,9,'#39354a');dot(a,-13,4,c)
    }
    const a=l+12,b=fin-12,y0=-haut+17;
    if(amenagement===0){
      for(let i=0;i<2;i++){
        r(a+3,y0+4+i*17,b-a-6,14,'#5d586a');r(a+7,y0+6+i*17,b-a-14,10,'#141727');
        for(let j=0;j<4;j++)dot(a+14+j*6,y0+11+i*17,1.8,j>1?c:'#85f3df')
      }
      if(kind>0){g.save();g.translate((a+b)*.5,-59);g.scale(.36,.36);logo(c);g.restore()}
    }else if(amenagement===1){
      for(let i=0;i<5;i++){
        const w=(b-a)/5,k=a+i*w;
        r(k+1,y0,w-3,-48-y0,i%2?'#96634e':'#715769');r(k+4,y0+6,w-9,6,'#221929');
        r(k+3,-53,w-7,3,'#faca94')
      }
      r(a,-64,b-a,4,c)
    }else{
      r(a,-69,b-a,5,'#ffbc74');r(a,-63,b-a,14,'#67617d');
      for(let i=0;i<5;i++){
        const px=a+9+i*(b-a-18)/4;
        line(px,y0+6,px,-75,'#dfd4aa',3);dot(px,y0+6,4,c);r(px-5,-58,10,2,'#141425')
      }
      shape(c,a-9,y0-7,b+9,y0-7,b+18,y0+5,a-18,y0+5)
    }
    // Marquages, outils et feuillards visibles différemment selon la caisse.
    if(amenagement===2){
      const debut=y0+12;
      for(let j=0;j<4;j++){
        const px=a+9+(j+.5)*(b-a-18)/4;
        const teinte=['#65d8c6','#f3ac7f','#ffca68','#beafd9'][j];
        if(-69-debut>30){
          dot(px,debut+7,6,teinte);dot(px,debut+7,3,'#211d31');
          line(px,debut+12,px,debut+26,'#d7c9c4',2.2);
          r(px-2,debut+18,4,10,teinte)
        }
        r(px-7,-77-3*(j%2),14,8+3*(j%2),teinte);r(px-7,-76-3*(j%2),14,2,'#483750')
      }
    }
    for(let i=0;i<4;i++)r(l+4+i*(fin-l-11)/3,-haut+6,3,2,'#ffecbd');
    line(nez+4,-62,nez+4,-39,'#30304b',1.8);
    line(d-18,-64,d-7,-73,'#16132c',2);r(d-10,-79,6,11,'#232035');
    r(nez+9,-48,20,3,'#ffedca');r(nez+9,-43,12,2,'#ffedca');
    if(kind===1||kind===2){r(l+9,-haut-5,fin-l-18,5,'#262032');r(l+22,-haut-10,15,6,'#f6c171')}
    if(semi){for(let i=0;i<5;i++)r(l+8+43*i,-41,18,3,'#ffdc93')}
    g.restore()
  }
  function groupe(s){
    const n=s.groupe,w=56+n*13,h=40+n*8,x=-279-w,y=-h;
    const c=['#f5be62','#6ecad7','#fe8f62','#c59bff'][n];
    r(x-2,y-2,w+4,h+4,'#090817');r(x,y,w,h,c);r(x+4,y+4,w-8,h-8,'#1c1b2c');
    for(let i=0;i<6;i++)r(x+8,y+9+i*3,13+n*4,1,'#a69b99');
    etiquette((s.feux?['2','4,5','10','15']:['2','4,5','7,5'])[n]+' kW',x+w*.7,y+h/2+3,9,'#fff2dc',w*.45);
    for(const a of [x+6,x+w-6])dot(a,0,6,'#0c0d19');
    if(s.cables?.[0]||s.raccord>=1)line(x+w,1,positionTente-43,9,c,1.5)
  }
  function logo(c){
    for(let i=-4;i<=4;i++){const h=[72,42,60,28,12][Math.abs(i)];line(i*10-4,h*.5,i*10+4,-h*.5,c,6)}
  }
  // La tente est choisie en carrière et suit les missions en jeu rapide.
  const niveauTente=s=>s.regie??s.amp??(s.etape>=8?3:s.etape>=6?2:s.etape>=3?1:0);
  const positionTente=376;
  function tenteRegie(s,beat,lumiere){
    const n=niveauTente(s),a=97+n*7,y=-103-n*9,pointe=y-[40,45,36,47][n];
    const c=['#ffaf70','#89dcff','#82f2c9','#f68ebb'][n];
    const toile=['#ee8447','#377da0','#247e79','#643f78'][n];
    const fonce=['#924330','#223e63','#204653','#362547'][n];
    const largeur=a+3;
    g.save();g.translate(positionTente,5);
    oval(0,0,a+13,15,'#090819ac');
    // Fond de toile, haubans et plancher. La face avant reste ouverte.
    shape(grad(y,0,fonce,'#141225','#100e1b'),-a,y,a,y,a-5,0,-a+5,0);
    for(const d of [-1,1]){
      shape(fonce,d*a,y,d*(a-23),y+9,d*(a-11),0,d*a,0);
      line(d*(a-6),y+8,d*(a+8),2,'#b3a5b88a',1.8);
      line(d*(a-3),y+3,d*(a-3),2,'#212037',6);
      line(d*(a-4),y+4,d*(a-4),2,'#c0bdcd',1.5);
      if(n>0)for(let k=0;k<4;k++)line(d*(a-17+k*4),y+8,d*(a-13+k*3),-5,toile,1.8)
    }
    r(-a,-5,2*a,6,'#342b40');r(-a,0,2*a,3,'#877180');
    if(n===0){
      shape(toile,-largeur,y,-14,pointe,largeur,y);
      shape('#ffc06b',-largeur,y,-14,pointe,-35,y);
      shape('#b95735',-14,pointe,largeur,y,69,y);
      line(-14,pointe,-14,pointe-23,'#0d1222',2);
      shape('#ffb771',-14,pointe-24,18,pointe-16,-14,pointe-11)
    }else if(n===1){
      shape(toile,-largeur,y,0,pointe,largeur,y);
      shape('#63b4d2',-largeur,y,0,pointe,-60,y);
      shape('#22567e',0,pointe,largeur,y,58,y);
      for(let j=0;j<6;j++){
        const w=2*largeur/6,x=-largeur+j*w;
        shape(j%2?fonce:toile,x,y,x+w,y,x+w*.5,y+12)
      }
    }else{
      const lx=largeur*(n===2 ? .37 : .64);
      shape(toile,-largeur,y,-lx,pointe,lx,pointe,largeur,y);
      shape(fonce,lx,pointe,largeur,y,lx-15,y);
      shape(c+'77',-largeur,y,-lx,pointe,-lx+10,y);
      for(const d of [-1,1]){
        line(d*(a-18),y+9,d*(a-18),-5,'#423e54',7);
        for(let j=0;j<6;j++){
          const h=y+11+j*18;
          line(d*(a-18),h,d*(a-4),h+9,'#9296ae',2);
          line(d*(a-4),h+9,d*(a-18),h+18,'#615f79',2)
        }
        line(d*(a-21),y+5,d*(a-21),-9,c,2.4)
      }
      if(n===3){
        r(-lx,pointe-7,2*lx,8,'#18142b');
        line(-lx,pointe-6,lx,pointe-6,c,2);
        for(let i=0;i<15;i++)r(-lx+4+i*9.5,pointe-4,6,2,'#ceacfc');
        for(const d of [-1,1]){
          line(59*d,pointe-7,64*d,pointe-27,'#aaaac9',2);
          dot(64*d,pointe-27,2.5,c);
          r(49*d-14,y+11,28,17,'#0e1225');
          for(let k=0;k<6;k++)r(49*d-11+k*4,y+25,2,-(2+beat*(3+k%3*3)),k===5?'#ff8b67':c)
        }
      }
    }
    r(-largeur,y-4,2*largeur,7,fonce);r(-largeur,y-5,2*largeur,2,c);
    etiquette('RÉGIE',0,y-11,13,'#fff5de',73);
    for(const d of [-1,1]){
      const x=d*(a-21);
      dot(x,y+3,4,'#ffeaca');glow(x,y+3,20+10*(lumiere?.voix||0),c+'88')
    }
    g.save();g.translate(0,-5);
    rack(s,beat);
    g.restore();g.restore()
  }
  function posteDJ(s,live,beat,accent,phase,danse){
    // Référence fixe de la vue Ensemble, même en changeant de caméra.
    // Un danseur mesure 57 unités, au premier rang à environ 80 % de l'échelle.
    const {echelle}=dispositionPublic(live?.jauge||120,1160*.97,212-17);
    const taille=s.vue==='dj'?1:Math.max(.16,Math.min(.34,57*.8*echelle/129));
    if(s.raccord>=2||s.cables?.[1]){
      g.beginPath();g.moveTo(60*taille,-56*taille);
      g.bezierCurveTo(58*taille,34*taille,90,1,positionTente-42,6);
      g.strokeStyle='#7ed6c7';g.lineWidth=1.6;g.stroke()
    }
    // Le DJ, ses platines et les pieds de table partagent la même origine au sol.
    g.save();g.scale(taille,taille);
    const {bal,y,tete,bras}=poseDJ(phase,danse);
    // Un liseré sur le casque et les épaules garde la silhouette lisible de loin.
    glow(0,-95,70,accent+'99');
    for(const d of [-1,1]){
      line(d*7,-62,d*11,-34,'#403956',14);
      line(d*11,-34,d*14,-6,'#27223b',13);
      line(d*11,-4,d*20,-4,'#aea5bf',7)
    }
    shape('#362e50',-17,-57,bal-19,-96+y,bal,-104+y,bal+19,-96+y,17,-57);
    line(bal-18,-92+y,bal,-99+y,accent,5);line(bal,-99+y,bal+18,-92+y,accent,5);
    dot(tete.x,tete.y,13,accent);dot(tete.x,tete.y+1,12,'#19152c');dot(tete.x,tete.y+4,9,'#ffb289');
    line(tete.x-8,tete.y-1,tete.x+8,tete.y-1,'#221522',5);
    for(const d of [-1,1])r(tete.x+12*d-3,tete.y-2,6,12,'#fff1c8');
    g.save();g.scale(1,.75);
    tableDJ(s,beat,accent,danse&&danse.calme<1?phase:0);
    g.restore();
    g.lineCap='round';
    for(const {epaule:a,coude:b,main:m} of bras){
      line(a.x,a.y,b.x,b.y,'#433758',11);
      line(a.x,a.y-3,b.x,b.y-3,accent,4);
      line(b.x,b.y,m.x,m.y,'#f3a277',7);
      dot(m.x,m.y,5.3,'#ffdfb6')
    }
    g.restore()
  }
  // Les trois vues emploient les mêmes appareils, avec l'origine des disques
  // sous les mains du DJ et le centre du mixeur entre les deux platines.
  function appareils(s,beat,accent,t,etat=null){
    const platine=s.platine??0,mixeur=s.mixeur??0;
    const c=['#c2bdd4','#ffc264','#59f6ed','#ed91ff'][platine];
    const m=['#a9bace','#ffaf63','#76ecd1','#d893ff'][mixeur];
    const noir='#090c18',acier='#75829b';
    for(const d of [-1,1]){
      g.save();g.translate(d*46,-91);g.scale(d,1);
      const vinyle=platine<2,temps=etat?etat.temps[d<0?0:1]:t;
      shape('#060916',-25,-8,24,-8,26,10,-26,10);
      shape([acier,'#95603a','#285876','#594781'][platine],-24,-8,24,-8,26,8,-26,8);
      r(-23,-7,46,14,grad(-7,7,'#31374b','#14182a'));
      r(-24,7,48,1,c);
      const rayon=[14,15,10,12][platine],cy=vinyle?0:1.6;
      if(!vinyle){
        r(-13,-6.8,26,4,'#080e20');
        for(let i=0;i<24;i++){
          const h=1+2*Math.abs(Math.sin(i*.72+temps*2)*Math.cos(i*.32-temps));
          r(-11.8+i,-4.8-h/2,.72,h,i<12?c:'#f9a476')
        }
        r(0,-6.8,.55,4,'#fff2dc')
      }
      oval(0,cy,rayon+1,rayon*.408,vinyle?'#aab0bb':c);
      oval(0,cy,rayon,rayon*.36,'#090d1c');
      oval(0,cy,rayon*.81,rayon*.31,vinyle?'#292635':'#44506a');
      oval(0,cy,rayon*.72,rayon*.27,'#0e1221');
      oval(0,cy,vinyle?4:6,vinyle?1.6:2.1,platine===0?accent:c);
      oval(0,cy,1,.48,'#fffbc9');
      const angle=d*temps*(etat?Math.PI*[33.33,45,33.33,45][platine]/30:3);
      oval(.84*rayon*Math.cos(angle),cy+.31*rayon*Math.sin(angle),1.25,.56,'#fff');
      if(vinyle){
        oval(18,-4,2.4,1.3,acier);
        line(18,-4,17,1,'#e1e3ed',.85);line(17,1,10,2.2,'#e1e3ed',.85);
        r(8.5,1.7,3.8,1.2,c);
        oval(-19,4,2.6,1.3,platine?'#ff8140':'#72ead4');
        r(-20,-5,2,5,acier)
      }
      if(platine===1){
        r(19,1,2,5,'#141325');r(18,3,4,1,c);
        for(let j=0;j<3;j++)r(-15+4*j,5,3,1,c)
      }else if(platine===2){
        for(let i=0;i<4;i++){r(15,-5+3*i,4,1.6,i===1?'#ffc062':c);r(-21,-5+3*i,4,1.6,'#628baf')}
        r(21,-5,1,11,acier);r(20,-1,3,1,'#fff')
      }else if(platine===3){
        for(const x of [-21,15])for(let i=0;i<8;i++){
          r(x+4*(i%2),-5+3*Math.floor(i/2),3.1,2.25,['#58f1e2',c,'#ffb578','#ac97ff'][i%4])
        }
        line(-22,8,22,8,c,1.3)
      }
      g.restore()
    }
    const voies=[2,3,4,6][mixeur];
    r(-18,-100,36,19,noir);
    r(-17,-99,34,16,grad(-99,-83,'#343b52','#0c1020'));
    for(const d of [-1,1])r(d*17-1,-99,2,17,m);
    if(mixeur===3){
      r(-15,-104,30,6,'#151326');r(-14,-103,28,4,'#163249');
      for(let j=0;j<26;j++)r(-13+j,-100,.74,-(.7+2.3*Math.abs(Math.sin(j*.7+t))),j<13?m:'#68f6dc')
    }
    const pas=24/voies;
    for(let i=0;i<voies;i++){
      const x=-12+(i+.5)*pas;
      for(let j=0;j<3;j++)oval(x,-97+j*2.15,1.26,.78,j===1?m:acier);
      r(x-.45,-91,.9,5,'#050717');
      const position=etat?(1-etat.niveaux[i])*3.8:(i%3)*1.45;
      r(x-1.42,-90.5+position,2.85,1.1,'#f3edce')
    }
    for(const d of [-1,1]){
      const niveau=etat?Math.round(etat.vu[d<0?0:1]*9)-1:1+beat*7;
      for(let j=0;j<9;j++)r(d*14-1,-86-j*1.35,2,.92,j>niveau?'#444456':j>6?'#ff8059':'#6bf5c0');
      if(mixeur>=2)for(let k=0;k<3;k++)r(d*(7+k*2.8)-1,-85,2,1.4,k===0?'#ff896c':m)
    }
    r(-6,-85,12,1,acier);r(-1.5+(etat?(etat.fade-50)*.10:0),-85.5,3,2,m);
    r(-17,-82,34,1,m)
  }
  function grosPlanDJ(s,live,beat,t,danse){
    const accent=s.decor||'#ff995a';
    g.save();g.translate(mid,H/2);
    if(s.hangar){
      // La vue de dessus montre le matériel seul sur l'établi.
      r(-W/2,-H/2,W,H,grad(-H/2,H/2,'#252b40','#161524','#31304a'));
      for(let i=-Math.ceil(H/12);i<=H/12;i++)line(-W/2,i*6,W/2,i*6,'#00000029',.5);
      r(-81,-25,162,50,'#070813');r(-80,-24,160,47,'#64667a');r(-79,-23,158,45,'#151724');
      for(const d of [-1,1])for(const v of [-1,1]){
        dot(d*77,v*20,1,'#8f92a4');line(d*77-.6,v*20,d*77+.6,v*20,'#141525',.35)
      }
      g.scale(1,1.95);g.translate(0,92);
      appareils(s,0,accent,0)
    }else{
      g.translate(0,78);
      for(const d of [-1,1]){
        const x=d*93;
        line(x,-180,x,0,'#121421',4);line(x,-180,x,0,'#89819b',.6);
        if(s.lumiere){
          const c=d>0?accent:'#8be4ff';
          glow(x,-148,65+beat*22,c+'86');
          shape(grad(-149,0,c+'51',c+'00'),x-4,-149,x+4,-149,6*d,0,-53*d,0)
        }
      }
      oval(0,1,92,5,'#080815aa');
      posteDJ(s,live,beat,accent,t,danse)
    }
    g.restore()
  }
  function tableDJ(s,beat,accent,t){
    // Le plateau laisse voir les tréteaux et les jambes du DJ.
    for(const d of [-1,1]){
      line(d*65,-76,d*74,-2,'#141425',8);
      line(d*65,-76,d*74,-2,'#92849a',2);
      line(d*68,-8,-d*62,-71,'#645a77',3);
      r(d*74-7,-3,14,4,'#131223')
    }
    shape('#40384c',-73,-95,73,-95,85,-80,-85,-80);
    r(-85,-81,170,8,'#141321');r(-85,-81,170,2,'#b9a7a5');
    appareils(s,beat,accent,t);
    r(-82,-77,164,3,accent)
  }
  function etiquette(texte,x,y,taille,c,largeur){
    g.fillStyle=c;g.font='bold '+taille+'px "Segoe UI",sans-serif';g.textAlign='center';
    g.fillText(texte,x,y,largeur)
  }
  function hp(x,y,m,b,c){
    dot(x,y,m+1,'#070814');dot(x,y,m,'#72697b');dot(x,y,m-2,'#141423');
    dot(x,y,m-4,grad(y-m,y+m,'#100e1a','#302d42','#62566a'));
    dot(x,y,m*.42+b*1.6,'#0c0c18');
    dot(x-m*.09,y-m*.14,m*.18,'#2e2b40');
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;dot(x+Math.cos(a)*(m-1),y+Math.sin(a)*(m-1),.85,c)
    }
  }
  const modelesScene={};
  function box(x,y,w,h,top,beat,model){
    if(model>=4){
      const cle=top?(model===5?'exekut-top':'tms4'):(model===6?'exekut-sub':model===5?'mhb46':'mth46');
      let img=modelesScene[cle];
      if(!img){
        img=new Image();
        img.src='materiel-'+cle+'.svg';
        modelesScene[cle]=img;
      }
      if(img.complete&&img.naturalWidth){
        g.drawImage(img,x-3,y-6,w+10,h+6);
        if(beat>0)r(x+w/2-3,y+h-5,6,2,top?'#b9d1ef':'#ffce94');
        return;
      }
      model=0;
    }
    const c=top?['#b9d1ef','#71f1dc','#ffbf6b','#d799ff'][model]:['#ffac72','#f7d185','#71e7d4','#c59bff'][model];
    g.save();g.translate(x,y);
    shape('#141324',w,0,w+7,-6,w+7,h-6,w,h);
    shape('#746575',0,0,7,-6,w+7,-6,w,0);
    r(0,0,w,h,'#080c18');r(2,2,w-4,h-4,top?'#635c70':['#785a57','#ba764a','#335962','#634a7a'][model]);
    r(5,5,w-10,h-10,'#11101e');
    if(top&&model===3){
      for(const y of [26,64])hp(w/2,y,18,beat,c);
      for(const x of [9,w-14]){r(x,12,5,66,'#553b71');r(x,36,5,18,c)}
    }else if(top&&model===2){
      shape('#a26749',7,8,58,8,43,23,22,23);
      shape('#664230',7,44,58,44,43,29,22,29);
      for(const x of [7,58])shape('#e9a160',x,9,x,44,x<30?21:44,28,x<30?21:44,23);
      r(23,25,19,2,c);hp(w/2,64,17,beat,c)
    }else if(top&&model===1){
      hp(w/2,44,26,beat,c);dot(w/2,44,9,'#244658');dot(w/2,44,5,c);
      for(const y of [10,76])for(let i=0;i<5;i++)r(12+9*i,y,5,4,'#529e9d')
    }else if(top){
      shape('#373447',8,8,w-8,8,w-14,27,14,27);
      r(16,14,w-32,6,'#0a0a15');r(18,15,w-36,1,c);
      hp(w/2,55,24,beat,c)
    }else if(model===0){
      // Bass-reflex, un cône et un évent laminaire sous le haut-parleur.
      hp(w/2,29,23,beat,c);
      r(9,54,w-18,8,'#080813');r(9,54,w-18,1.6,c);r(w/2-2,54,4,8,'#645464')
    }else if(model===1){
      // Pavillon replié à deux bouches, flancs en contreplaqué.
      for(let d of [-1,1]){
        g.save();g.translate(w/2,0);g.scale(d,1);
        shape('#b4794f',2,5,33,5,16,24,6,24);
        shape('#5c382c',33,5,33,64,16,44,16,24);
        shape('#976040',2,64,33,64,16,44,6,44);
        shape('#f0b474',1,5,7,24,7,44,1,65);
        line(1,35,33,35,'#c28758',2);line(7,24,16,24,'#1c1120',2);g.restore()
      }
      r(w/2-1,5,2,60,c)
    }else if(model===2){
      // Double 18 pouces, deux moteurs inclinés dans une caisse large.
      for(let d of [-1,1]){
        const a=w/2+17*d,k=35-9*d;
        hp(a,k,16,beat,c);r(a-13,d===1?52:11,26,5,'#03040b');
        r(a-13,d===1?51:10,26,1,c)
      }
      line(9,9,23,9,c,2);line(w-23,61,w-9,61,c,2)
    }else{
      // Mur hybride, évents latéraux et grille centrale renforcée.
      hp(w/2,35,21,beat,c);
      for(let i=-5;i<=5;i++)line(w/2+i*3,21+Math.abs(i),w/2+i*3,49-Math.abs(i),'#9687b060',.9);
      for(let d of [-1,1]){
        const a=w/2;
        shape('#8d68b1',a+d*32,7,a+d*32,63,a+d*19,54,a+d*27,35,a+d*19,16);
        shape('#22182e',a+d*31,15,a+d*31,55,a+d*28,35);
        line(a+d*20,10,a,18,c,2);line(a+d*20,60,a,52,c,2)
      }
    }
    for(let i=0;i<4;i++){const a=2+i%2*(w-10),b=i>1?h-5:2;r(a,b,6,3,'#c8bbc0');r(a+2,b,2,2,'#26233a')}
    r(w/2-6,h-5,12,2,c);g.restore()
  }
  function rack(s,beat){
    const modele=s.amp??0,teinte=['#ffaf70','#89dcff','#82f2c9','#f68ebb'][modele];
    const canaux=[2,4,8,12][modele],connecte=Array.isArray(s.cables)?s.cables.every(Boolean):s.raccord===5;
    const signal=connecte?beat:0;
    // Console, filtre et ampli dans un flight case commun.
    r(-84,-93,168,93,'#090a17');r(-82,-91,164,88,'#373444');
    r(-85,-94,170,4,'#aea2ad');r(-80,-89,160,20,'#131223');
    for(let i=0;i<12;i++){
      const a=-73+(i<6?i*8:106+(i-6)*8);
      r(a,-86,2,13,'#504a60');r(a-1,-85+Math.round(Math.abs(Math.cos(i))*8),4,3,i%3?'#d9d4db':teinte)
    }
    for(let i=0;i<15;i++){
      let h=2+10*signal*Math.abs(Math.sin(i*.72+beat*2));
      r(-26+i*3.5,-73-h,2.6,h,signal?teinte:'#54485c')
    }
    r(-80,-67,160,19,'#181725');r(-21,-65,42,15,'#050d19');
    etiquette((s.hz||85)+' Hz',0,-54,10,'#83ecdc',39);
    for(let d of [-1,1]){
      const a=32*d;
      dot(a,-58,7,'#6b6672');dot(a,-58,5.5,'#121326');
      let angle=((s.hz||85)-85)*.08;
      line(a,-58,a+5*Math.sin(angle),-58-5*Math.cos(angle),teinte,1.5);
      for(let i=0;i<6;i++)dot((49+5*i)*d,-58,1.75,i<signal*6?'#88f6d2':'#464255')
    }
    const haut=22+modele*6;
    r(-80,-46,160,43,'#0a0814');
    const y=-25-haut/2;
    r(-78,y,156,haut,grad(y,y+haut,...[['#555566','#202132'],['#344766','#101b35'],['#21524b','#0c2628'],['#632942','#281026']][modele]));
    r(-78,y,156,1.6,teinte);
    etiquette('A'+canaux,-58,-21,13,'#fff5dc',27);
    for(let i=0;i<canaux;i++){
      const x=-35+(i+.5)*92/canaux;
      if(modele<2){
        dot(x,-25,7,'#0d0e1a');dot(x,-25,5,'#8e8997');line(x,-25,x+1,-30,'#171423',1.8)
      }
      for(let j=0;j<(modele<2?2:7);j++){
        const py=modele<2?-27+j*5:-14-j*3.6;
        r(x+(modele<2?9:-2.3),py,4.6,2.6,j<signal*(modele<2?2:7)?j>4?'#ffbf6a':teinte:'#100f21')
      }
    }
    dot(66,-25,5,'#100d1c');dot(66,-25,3,connecte?'#91ffd4':'#e18058');
    for(const d of [-1,1]){
      r(d*81-1,-92,2,91,'#b3a5af');
      for(const y of [-94,-8])r(d*80-5,y,10,7,'#dad0c7')
    }
    // Cordons visibles au pied de la régie, y compris les branchements partiels.
    const fils=Array.isArray(s.cables)?s.cables:[0,1,2,3,4].map(i=>i<s.raccord);
    fils.forEach((ok,i)=>{
      const x=-46+23*i,d=i%2===0?-1:1,fin=ok?d*(96+i*5):x+8;
      dot(x,-3,2,'#0b0c1a');if(!ok)return;
      g.beginPath();g.moveTo(x,-3);g.bezierCurveTo(x,18+i*2,fin,7+i*2,fin,-3);
      g.strokeStyle=['#f99764','#77ddc3','#91bcff','#e8bf7c','#da8bf7'][i];g.lineWidth=1.6;g.stroke()
    })
  }
  let plan=null,signature='';
  function publicDansant(s,live,phase,reduce,danse){
    const nombre=live.foule;
    if(!nombre||s.vue==='camion'||s.vue==='regie')return;
    const jauge=Math.max(nombre,live.jauge||400),detail=s.vue==='public',mur=s.vue==='mur';
    const profondeur=H-base-17;
    const largeur=Math.min(W*.97,detail?1240:mur?710:1190);
    const cle=[jauge,largeur,profondeur].join('/');
    if(cle!==signature){signature=cle;plan=placesPublic(jauge,largeur,profondeur)}
    const {toile,poses,w,h}=planchePublic();
    const centre=Math.max(largeur*.5-mid,Math.min(0,W-mid-largeur*.5));
    const ambiance=live.ambiance??55;
    const energie=Math.min(1,Math.max(0,ambiance/100));
    const pulsation=reduce?0:.5+.5*Math.cos(phase*Math.PI*2);
    const {bras=0,saut=0,bal=0,calme=0,accent=0}=danse||{};
    // Contre-jour et reflets au sol, sans recouvrir les enceintes de la scène.
    const bas=profondeur+17;
    g.save();g.translate(centre,15);
    oval(0,profondeur*.57,largeur*.51,profondeur*.51,'#170f3266');
    for(const d of [-1,1]){
      const x=d*largeur*.23;
      shape(grad(4,bas,d>0?'#84f7ec00':'#ffaf8c00',d>0?'#4fb1de1e':'#ff9b7430','#24123011'),x*.45,3,x-100,bas,x+114,bas);
      oval(x,profondeur*.72,largeur*.19,profondeur*.26,d>0?'#6e75fb0d':'#ff859e0d')
    }
    const jeu=danse?.lumiere;
    if(s.lumiere&&jeu&&jeu.niveau>0){
      g.globalAlpha=jeu.niveau*(.09+.18*bras+.17*saut+.14*jeu.basses);
      for(const d of [-1,1]){
        const x=d*largeur*(.15+.21*bras)+largeur*.21*jeu.axe;
        const couleur=d>0?s.decor||'#ffb56b':s.lumiere===2?'#64eeff':'#ffda87';
        shape(grad(0,bas,couleur,couleur+'00'),d*136,0,x-115,bas,x+115,bas)
      }
      g.globalAlpha=1
    }
    for(const place of plan){
      if(place.id>=nombre)continue;
      const {x,y,taille,style,retard}=place;
      const temps=phase*(style%4===0 ? .25 : .5)+place.phase*(1-energie*.68)+retard;
      const cycle=temps-Math.floor(temps);
      // Les bras montent par vagues. Pour le départ du saut, tout le monde est calé.
      const vague=bras>0?Math.ceil(3*Math.max(0,(bras-retard)/(1-retard))):0;
      const attitude=saut>.16?4:vague||((calme>.52+retard)?0:-1);
      const pose=attitude<0?Math.floor(cycle*poses):poses+4*attitude+Math.floor(cycle*4);
      const z=taille*(1+(reduce?0:.025*pulsation*energie*(1-calme)));
      const bond=saut*(21+9*place.phase)+accent*5;
      if(attitude===4)oval(x,y,taille*(14-5*saut),2.4*taille,'#08091670');
      g.drawImage(toile,pose*w,style*h,w,h,x+(bal*10-w/2)*z,y-(h-5+bond)*z,w*z,h*z)
    }
    g.restore()
  }
  function decor(mode,y,c,t){
    if(mode===0){
      for(const d of [-1,1]){
        let a=0,b=y;
        for(let i=1;i<=16;i++){
          const x=d*i*15,h=y+28*Math.sin(i/16*Math.PI);
          line(a,b,x,h,'#141025',2);line(x,h,x,h+5,'#0c0b19',1);
          dot(x,h+7,3,i%2?c:'#fff1c1');if(i%2)glow(x,h+7,12,c+'99');
          a=x;b=h
        }
      }
    }else if(mode===1){
      for(const d of [-1,1]){
        shape(c+'bf',0,y-18,240*d,y,102*d,y+75);
        shape('#212446a6',0,y-18,102*d,y+75,67*d,y+11);
        line(0,y-18,102*d,y+75,'#bdffe9',1.8)
      }
    }else if(mode===2){
      for(let i=-4;i<=4;i++){
        const a=i*50,b=y+20+12*Math.sin(i*2+t);
        line(a,y-1,a,b,'#9886d8',1.5);
        shape('#8d8ae6',a,b,a-18,b+25,a,b+46,a+18,b+25);
        shape('#ddf2ff',a,b,a-18,b+25,a,b+20);
        shape('#50499a',a,b+20,a,b+46,a+18,b+25)
      }
    }else if(mode===3){
      for(let i=0;i<10;i++){
        const x=-240+i*48;
        shape(i%2?'#ff8cc4':'#864673',0,y-34,x,y,x+48,y);
        shape(i%2?'#8f4b77':'#f18bb9',x,y,x+24,y+31,x+48,y)
      }
    }else if(mode===4){
      for(let i=0;i<3;i++)for(let d of [-1,1]){
        const a=y+8+i*14;
        line(0,a+27,d*(226-i*33),a,'#ee874355',10);
        line(0,a+27,d*(226-i*33),a,c,3);
        glow(d*(226-i*33),a,20,'#ffc05699')
      }
    }else{
      for(let i=-6;i<=6;i++){
        const a=i*34,b=y+42+(1+Math.cos(i*3+t)) * 18;
        line(a,y,a,b,'#8e51de',2);
        for(let j=0;j<3;j++){
          const h=b-14*j;
          shape(j%2?'#d785ff':'#84ecd9',a,h-22,a-10,h,a,h-6,a+10,h)
        }
        dot(a,b,3,'#f8bbff')
      }
    }
  }
  // Projecteurs sur le pont et scanners sur les deux mâts. Les axes restent
  // ancrés à leur matériel quelle que soit la caméra.
  function eclairer(s,toit,accent,jeu){
    const {basses=0,voix=0,brillance=0,course=0,axe=0,impulsion=0,
      ouverture=0,niveau=0,battement=0}=jeu||{};
    const plus=s.lumiere===2,ambre=s.deco==null&&!plus;
    const lyres=!s.feux||s.feux.includes(2);
    const puissance=niveau*(.38+.23*voix+.12*basses+.22*impulsion+.05*battement);
    const amplitude=(.56+.31*basses+.35*impulsion)*(1-.77*ouverture);
    const largeur=Math.max(326,Math.min(W*.53,810));
    const azimut=Math.sin(course*Math.PI/6)*.52+axe;
    g.save();
    for(const d of [-1,1]){
      const x=d*245,y=toit+75;
      const couleur=d>0?accent:ambre?'#ffcd84':(s.deco===1||s.deco===2||s.deco==null)?'#b699ff':'#55f6dc';
      // Nappes en contre-jour et taches des lyres au sol.
      const centre=d*(83+69*Math.sin(course*.6+d*.7)+impulsion*96)+azimut*104;
      const rayon=42+39*voix+37*impulsion;
      const bord=d*213;
      if(s.feux?.includes(0)){
        const sx=139*d,sy=toit+22;
        r(sx-11,sy-10,22,12,'#201e2a');r(sx-8,sy+2,16,3,'#ffde87');
        g.globalAlpha=.18+.75*puissance;
        shape(grad(sy,0,'#ffdd9ccc','#ffbf6050','#ffb55010'),sx-8,sy+4,sx+8,sy+4,d*184,0,d*16,0);
        glow(sx,sy+3,39,'#ffce87be');g.globalAlpha=1
      }
      if(s.feux?.includes(1)){
        const bx=73*d;
        r(bx-39,toit-6,78,11,'#141422');
        for(let i=0;i<9;i++){
          const px=bx+d*(i-4)*8;
          const color=['#49fff4','#aba5ff','#ff67aa'][Math.floor(i/3)];
          g.globalAlpha=.55+.45*Math.cos(course*2-i*.47);
          r(px-3,toit-4,6,6,color);glow(px,toit-2,14+23*brillance,color+'cb')
        }
        g.globalAlpha=1
      }
      if(lyres){
      g.globalAlpha=.10+.72*puissance;
      shape(grad(toit+28,7,couleur+'c5',couleur+'48',couleur+'0c'),
        bord-5,toit+26,bord+5,toit+26,centre+rayon,7,centre-rayon,7);
      oval(centre,5,rayon,11,couleur+'59');
      const bras=d*(248+104*amplitude)+azimut*163;
      shape(grad(y-295,y,couleur+'00',couleur+'4a',couleur+'d0'),x,y,bras-80*amplitude,y-295,bras+80*amplitude,y-295);
      glow(x,y,60+38*ouverture,couleur+'99');
      g.globalAlpha=1
      }
      // Le rideau de lasers se resserre pendant une montée, puis s'ouvre sur le kick.
      if(plus&&niveau>.01){
        const tx=d*largeur+axe*82;
        const ty=y-80-133*ouverture+66*Math.sin(course*.64+d*.6)+axe*d*85;
        const ecart=(78+65*brillance+65*impulsion)*amplitude;
        const faisceau=g.createLinearGradient(x,y,tx,ty);
        faisceau.addColorStop(0,'#e4fffa');faisceau.addColorStop(.28,couleur);
        faisceau.addColorStop(.82,couleur+'cc');faisceau.addColorStop(1,couleur+'00');
        g.globalAlpha=.22*puissance;
        shape(faisceau,x,y,tx,ty-ecart,tx,ty+ecart);
        for(let i=-3;i<=3;i++){
          const yy=ty+i*ecart/3;
          g.globalAlpha=Math.min(.94,puissance*(i%2===0?1.14:.68)+.17*brillance*niveau);
          line(x,y,tx,yy,faisceau,(i===0?2.3:1.55)/Math.max(.5,Math.min(1,unit)));
        }
        // Croisement au-dessus du DJ. Le balayage se retourne avec Reverse.
        const croix=toit-12-52*ouverture+azimut*d*43;
        g.globalAlpha=.71*puissance;
        line(x,y,-x,croix,couleur,1.9);
        line(x,y,-x,croix-18*amplitude,couleur+'ac',1.25)
      }
      g.globalAlpha=1;
      if(lyres){
        r(bord-8,toit+11,16,15,'#0e1020');
        line(bord-7,toit+26,bord+7,toit+26,couleur,3);
        if(puissance>0)glow(bord,toit+27,28+14*voix,couleur+'cb')
      }
      if(plus||lyres){
        r(x-10,y-8,20,16,'#111424');r(x-7,y-5,14,10,'#384054');
        if(puissance>0)glow(x,y,24+26*impulsion,couleur);
        dot(x,y,3.8,couleur);dot(x,y,1.9,'#fff6ee')
      }
    }
    g.restore()
  }
  function stage(s,live,t,b,jeu,phase,danse){
    g.save();g.translate(mid,base);
    const lit=s.lumiere===2,accent=s.decor||(lit?'#69f6d2':'#ff995a'),dt=live?t:0;
    const sub=s.sub/2,top=s.top/2;
    const exSub=s.cab===6, exTop=s.modeleTop===5;
    const subW=exSub?122:76,subH=exSub?60:s.cab===5?42:70,subX=exSub?84:128,subPas=exSub?134:77;
    const topW=exTop?44:65,topH=exTop?68:90;
    const toit=-Math.max(258,subH*Math.ceil(sub/2)+topH*top+36);
    oval(0,10,323,25,'#0f1020bd');
    for(let dir of [-1,1]){
      const x=dir*245;
      r(x-5,toit,10,2-toit,'#101020');r(x-3,toit,2,-toit,'#75677d');
      if(dir>0||s.camion<0)line(x,toit,dir*316,2,'#0e1226',2);
      shape(accent,x,toit,x+dir*51,toit+10,x+dir*21,toit+22,x+dir*45,toit+29,x,toit+27);

    }
    r(-245,toit,490,5,'#161528');
    for(let i=0;i<26;i++)line(-245+i*18.8,toit+4,-236+i*18.8,toit+12,'#605972',2);
    r(-245,toit+11,490,3,'#272139');
    // La bannière en tissu et la table du DJ
    shape('#211729',-87,toit+13,87,toit+13,84,-135,0,-103,-87,-135);
    decor(s.deco??0,toit,accent,dt);
    const grand=toit<-305,logoY=grand?(toit-91)/2+3:-158;
    if(grand||!s.nom){
      g.save();g.translate(0,logoY);g.scale(.67,.54);logo(accent);g.restore()
    }
    if(s.nom)etiquette(s.nom.toLocaleUpperCase('fr-FR'),0,grand?logoY+43:-145,grand?17:14,'#ffead4',149);
    for(let d of [-1,1]){
      for(let i=0;i<sub;i++)box(d*(subX+(i%2)*subPas)-subW/2,-subH-subH*Math.floor(i/2),subW,subH,false,b,s.cab??0);
      // Trois paires forment un escalier. Les têtes restent centrées sur l'appui haut.
      const centre=sub===2||sub===4?subX+subPas/2:subX;
      for(let i=0;i<top;i++)box(d*centre-topW/2,-subH*Math.ceil(sub/2)-topH*(1+i),topW,topH,true,b,s.modeleTop??0)
    }
    if(s.lumiere)eclairer(s,toit,accent,jeu);
    if(s.hangar){g.restore();return}
    posteDJ(s,live,b,accent,phase,danse);
    tenteRegie(s,b,jeu);
    if(Number.isInteger(s.groupe))groupe(s);
    g.restore()
  }
  function dessine(s,live,active,seconds,reduce=false,phase=null,danse=null) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const next=[w,h,s.spot,!!live,s.etape===9,s.sub,s.top,s.vue,s.hangar,s.deco,s.camion,niveauTente(s)].join('-');
    if(next!==key){
      key=next;
      unit=Math.max(.56,Math.min(w/1440,h/740,1.8));
      if(w<760)unit=Math.min(w/720,h/590);
      if(!s.vue)unit=Math.min(unit,w/(w<950?1040:1200));
      if(s.vue){
        // Cadrage en unités de décor. Le mur et les pieds des racks restent entièrement visibles.
        const scene=Math.max(258,70*Math.ceil(s.sub/4)+45*s.top+36)+(s.deco===3?45:24);
        const [largeur,hauteur,centre,sol]={
          site:live?[1160,scene+212,73,212]:[1160,scene+92,73,92],
          public:[1000,scene+360,0,360],
          mur:s.hangar?[706,scene+148,0,70]:live?[590,scene+94,0,94]:[590,scene+58,0,58],
          dj:s.hangar?[174,59,0,10]:[200,164,0,5],
          regie:[300,262,-positionTente,35],
          camion:[427,226,448,45]
        }[s.vue];
        unit=Math.min(w/largeur,h/hauteur);
        W=w/unit;H=h/unit;mid=W/2+centre;base=H-sol-(H-hauteur)*.26
      }else{
        W=Math.ceil(w/unit);H=Math.ceil(h/unit);mid=W*(w<950?.51:.577);base=H*.72
      }
      const style=canvas.parentElement.style;
      style.setProperty('--van',414*unit+'px');
      style.setProperty('--tent',positionTente*unit+'px');
      style.setProperty('--hauteur-tente',(172+niveauTente(s)*17)*unit+'px');
      style.setProperty('--truck-height',125*unit+'px');
      style.setProperty('--stack-height',(70*Math.ceil(s.sub/4)+45*s.top)*unit+'px');
      let d=Math.min(1.55,devicePixelRatio||1);
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      fond.width=canvas.width;fond.height=canvas.height;
      fond.getContext('2d').setTransform(unit*d,0,0,unit*d,0,0);
      if(s.hangar){if(s.vue!=='dj')hangar()}else background(s.spot,!!live||s.vue==='dj',s.etape===9);
      ctx.setTransform(unit*d,0,0,unit*d,0,0);
    }
    if(seconds-last<(reduce ? .3 : 1/30)&&frame===next)return;
    last=seconds;frame=next;
    const t=reduce?0:seconds;
    ctx.drawImage(fond,0,0,W,H);
    if(s.vue!=='dj'&&!s.hangar&&(s.camion>=0||!s.etape))van(mid-(s.vue?448:414),base+10,Math.max(0,s.camion),s.peinture,s.amenagement);
    const temps=reduce?0:Number.isFinite(phase)?phase:t*2.4;
    const lumiere=reduce?null:danse?.lumiere;
    const signal=lumiere?Math.max(lumiere.basses,lumiere.impulsion)*lumiere.niveau:
      !danse&&active&&!reduce?Math.pow(.5+.5*Math.cos(temps*2*Math.PI),3):0;
    if(s.vue==='dj')return grosPlanDJ(s,live,signal,temps,live&&!reduce?danse:null);
    stage(s,live,t,s.hangar?0:signal,s.hangar?{niveau:.95,course:t*1.1,voix:.6,brillance:.52}:lumiere,temps,live&&!reduce?danse:null);
    if(s.hangar)return;
    if(live){
      g.save();g.translate(mid,base);publicDansant(s,live,temps,reduce,reduce?null:danse);g.restore()
    }
    if(s.meteo===1)r(0,base-240,W,270,grad(base-240,base+30,'#b3cad600','#b3cad640','#b3cad600'));
    if(s.meteo>=2)for(let i=0;i<110;i++){
      let x=(i*411+t*(s.meteo===3?240:30))%W,y=(i*397+t*(s.meteo===5?50:320))%H;
      if(s.meteo===5)dot(x,y,2,'#ecf6ff99');else line(x,y,x+(s.meteo===3?23:3),y+(s.meteo===3?2:11),'#c4cffa50')
    }
    for(let i=0;i<30;i++){
      let x=(i*173+Math.sin(t*.51+i)*10)%W;
      let y=base+60*Math.sin(3*i+t*.37)+70;
      dot(x,y,1+Math.sin(i+t*.8)*.6,'#ffc58695')
    }
  }
  // Le poste jouable partage le dessin du hangar, mais chaque disque
  // suit sa propre tête de lecture et les curseurs suivent les vrais gains.
  dessine.poste=(materiel,etat)=>{
    g=ctx;g.save();
    g.setTransform(canvas.width/148,0,0,canvas.height/26,canvas.width/2,0);
    g.clearRect(-74,0,148,26);g.translate(0,105);
    appareils(materiel,0,'#ff976b',etat.temps[0]+etat.temps[1],etat);
    g.restore()
  };
  return dessine;
}
