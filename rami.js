/* Rami : règles et robots (aucun affichage ici). Après une modification, augmenter le ?v= dans rami.html.
   108 cartes : 0 à 103 = deux jeux (jeu × 52 + couleur × 13 + rang, 0 = as … 12 = roi), 104 à 107 = jokers.
   Couleurs : 0 pique, 1 cœur, 2 carreau, 3 trèfle.
   La partie s'écrit avec un point après chaque coup : "p." pioche, "d." prend la défausse, "o3-4-5/20-33-46." pose des combinaisons,
   "a2-17." ajoute la carte 17 à la combinaison 2 (ou reprend son joker), "x17." jette, "n." manche suivante. */
const Rami=(()=>{
const estJ=c=>c>=104,coul=c=>c%52/13|0,rang=c=>c%52%13;
/* Points à une place d'une suite (0 = as bas … 13 = as haut) et dans la main */
const ptsPlace=v=>v===13?11:v>8?10:v+1;
const pts=c=>estJ(c)?20:rang(c)?ptsPlace(rang(c)):11;

function alea(txt){
  let h=2166136261;for(const x of txt)h=Math.imul(h^x.charCodeAt(0),16777619);
  return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
function melange(l,txt){const r=alea(txt),p=[...l];r();r();for(let i=p.length-1;i>0;i--){const x=Math.floor(r()*(i+1));[p[i],p[x]]=[p[x],p[i]];}return p;}

/* Une combinaison : {t:'b', r, c} brelan ou carré, {t:'s', s, d, c} suite qui commence à la place d ; un joker au plus. null si ce n'en est pas une. */
function combi(l){
  const n=l.length,N=l.filter(c=>!estJ(c)),J=l.filter(estJ);
  if(n<3||J.length>1)return null;
  if(n<5&&N.every(c=>rang(c)===rang(N[0]))&&new Set(N.map(coul)).size===N.length){
    const r=rang(N[0]);return{t:'b',r,c:[...N.sort((a,b)=>coul(a)-coul(b)),...J],pts:n*(r?ptsPlace(r):11)};
  }
  if(n>13||!N.every(c=>coul(c)===coul(N[0])))return null;
  let mieux=null;
  for(const haut of N.some(c=>!rang(c))?[1,0]:[0]){
    const p=N.map(c=>[haut&&!rang(c)?13:rang(c),c]).sort((a,b)=>a[0]-b[0]);
    let trou=-1,ok=true;
    for(let i=1;i<p.length;i++){const e=p[i][0]-p[i-1][0];if(e===2&&trou<0&&J.length)trou=i;else if(e!==1)ok=false;}
    if(!ok)continue;
    let d=p[0][0];const c=p.map(x=>x[1]);
    if(J.length){if(trou>0)c.splice(trou,0,J[0]);else if(d+n-1<=13)c.push(J[0]);else{c.unshift(J[0]);d--;}}
    if(d<0)continue;
    const m={t:'s',s:coul(N[0]),d,c,pts:c.reduce((a,_,i)=>a+ptsPlace(d+i),0)};
    if(!mieux||m.pts>mieux.pts)mieux=m;
  }
  return mieux;
}
/* Ajoute une carte à une combinaison posée : {m, joker} (joker repris) ou null */
function ajout(m,c){
  const ij=m.c.findIndex(estJ);
  if(m.t==='b'){
    if(estJ(c))return ij<0&&m.c.length<4?{m:{...m,c:[...m.c,c]}}:null;
    if(rang(c)!==m.r||m.c.some(x=>!estJ(x)&&coul(x)===coul(c)))return null;
    if(ij>=0){const l=[...m.c];const j=l.splice(ij,1,c)[0];return{m:{...m,c:l},joker:j};}
    return m.c.length<4?{m:{...m,c:[...m.c,c]}}:null;
  }
  const n=m.c.length,fin=m.d+n;
  if(estJ(c)){if(ij>=0||n>12)return null;return fin<=13?{m:{...m,c:[...m.c,c]}}:m.d>0?{m:{...m,d:m.d-1,c:[c,...m.c]}}:null;}
  if(coul(c)!==m.s)return null;
  for(const v of rang(c)?[rang(c)]:[0,13]){
    if(ij>=0&&v===m.d+ij){const l=[...m.c];const j=l.splice(ij,1,c)[0];return{m:{...m,c:l},joker:j};}
    if(n<13&&v===fin&&fin<=13)return{m:{...m,c:[...m.c,c]}};
    if(n<13&&v===m.d-1)return{m:{...m,d:m.d-1,c:[c,...m.c]}};
  }
  return null;
}
/* Ouverture : assez de points, dont une suite sans joker */
const ouvre=(l,r)=>!r.ouv||(l.reduce((a,m)=>a+m.pts,0)>=r.ouv&&l.some(m=>m.t==='s'&&!m.c.some(estJ)));

// ── Déroulé ── r = {g, n joueurs, man manches, ouv points pour ouvrir, don}
function donne(s,r){
  const p=melange(Array.from({length:108},(_,i)=>i),r.g+'|'+s.k);
  s.mains=Array.from({length:r.n},()=>p.splice(0,13));
  s.def=[p.pop()];s.pioche=p;s.tapis=[];s.ouvert=Array(r.n).fill(false);s.phase='pioche';s.tour=(s.don+1)%r.n;s.prise=-1;s.vient=-1;s.bat=0;s.bilan=null;
}
function depart(r){const s={k:0,don:r.don||0,score:Array(r.n).fill(0),hist:[],ev:null,gagne:null};donne(s,r);return s;}
const lis=x=>x.split('/').map(m=>m.split('-').map(Number));
function pose(s,x,r){
  const l=lis(x),t=l.flat(),main=s.mains[s.tour];
  if(new Set(t).size!==t.length||!t.every(c=>main.includes(c)))return null;
  const m=l.map(combi);
  return m.every(Boolean)&&(s.ouvert[s.tour]||ouvre(m,r))?m:null;
}
function possible(s,x,r){
  const j=s.tour,main=s.mains[j]||[],t=x[0],q=x.slice(1);
  if(s.phase==='bilan')return x==='n';
  if(s.phase==='pioche')return x==='p'||(x==='d'&&s.def.length>0);
  if(s.phase!=='jeu')return false;
  if(t==='o')return!!pose(s,q,r);
  if(t==='a'){const[i,c]=q.split('-').map(Number);return s.ouvert[j]&&!!s.tapis[i]&&main.includes(c)&&!!ajout(s.tapis[i],c);}
  /* On ne rejette pas la carte qu'on vient de prendre à la défausse */
  return t==='x'&&main.includes(+q)&&(+q!==s.prise||main.length===1);
}
function gagneManche(s,j,r){
  const p=s.mains.map(m=>m.reduce((a,c)=>a+pts(c),0));
  s.score=s.score.map((x,i)=>x+p[i]);s.bilan={j,p};s.hist=[...s.hist,s.bilan];
  if(s.k+1<r.man){s.phase='bilan';return;}
  s.phase='fin';const m=Math.min(...s.score);s.gagne=s.score[j]===m?j:s.score.indexOf(m);
}
function pas(s0,x,r){
  if(!possible(s0,x,r))return s0;
  const s={...s0,mains:s0.mains.map(m=>[...m]),def:[...s0.def],pioche:[...s0.pioche],tapis:[...s0.tapis],ouvert:[...s0.ouvert]},j=s.tour,m=s.mains[j],q=x.slice(1);
  s.ev={j,x:x[0]};
  if(x==='n'){s.k++;s.don=(s.don+1)%r.n;donne(s,r);return s;}
  if(x==='p'||x==='d'){
    const c=x==='p'?s.pioche.pop():s.def.pop();
    m.push(c);s.vient=c;s.prise=x==='d'?c:-1;s.ev.c=c;s.phase='jeu';
    /* Pioche vide : on remélange la défausse sauf la dernière carte */
    if(!s.pioche.length&&s.def.length){const haut=s.def.pop();s.pioche=melange(s.def,r.g+'|'+s.k+'|'+ ++s.bat);s.def=[haut];}
    return s;
  }
  const ote=c=>m.splice(m.indexOf(c),1);
  if(x[0]==='o'){
    const l=pose(s0,q,r);l.forEach(k=>{k.c.forEach(ote);s.tapis.push({...k,j});});
    s.ev.i=l.map((_,i)=>s0.tapis.length+i);s.ev.ouvre=!s.ouvert[j];s.ev.pts=l.reduce((a,k)=>a+k.pts,0);s.ouvert[j]=true;
  }else if(x[0]==='a'){
    const[i,c]=q.split('-').map(Number),a=ajout(s.tapis[i],c);
    ote(c);s.tapis[i]=a.m;s.ev.i=[i];s.ev.c=c;if(a.joker!==undefined){m.push(a.joker);s.vient=a.joker;s.ev.joker=true;}
  }else{ote(+q);s.def.push(+q);s.ev.c=+q;}
  if(!m.length){gagneManche(s,j,r);return s;}
  if(x[0]==='x'){s.tour=(j+1)%r.n;s.phase='pioche';s.prise=-1;s.vient=-1;}
  return s;
}

// ── Meilleur rangement d'une main ──
/* Toutes les combinaisons possibles, par leur masque de cartes */
function toutes(l){
  const r=new Map(),J=l.map((c,i)=>estJ(c)?i:-1).filter(i=>i>=0),groupes=[];
  for(let k=0;k<13;k++)groupes.push(l.map((c,i)=>!estJ(c)&&rang(c)===k?i:-1).filter(i=>i>=0));
  for(let k=0;k<4;k++)groupes.push(l.map((c,i)=>!estJ(c)&&coul(c)===k?i:-1).filter(i=>i>=0));
  for(const g of groupes){
    if(g.length<2)continue;
    for(let b=1;b<1<<g.length;b++){
      const t=[];let m=0;for(let i=0;i<g.length;i++)if(b>>i&1){t.push(g[i]);m|=1<<g[i];}
      if(t.length<2)continue;
      for(const j of[-1,...J]){
        if(j<0&&t.length<3)continue;
        const m2=j<0?m:m|1<<j;if(r.has(m2))continue;
        const c=combi((j<0?t:[...t,j]).map(i=>l[i]));if(c)r.set(m2,c);
      }
    }
  }
  return[...r];
}
/* Pour chaque ensemble de cartes : le plus de points qu'on puisse poser. Renvoie de quoi interroger un masque. */
function range(l){
  const n=l.length,C=toutes(l),val=C.map(([,c])=>c.c.reduce((a,x)=>a+pts(x),0)),parBas=Array.from({length:n},()=>[]);
  C.forEach(([m],i)=>{parBas[31-Math.clz32(m&-m)].push(i);});
  const memo=new Map(),plein=(1<<n)-1;
  const f=m=>{
    if(!m)return[0,-1];
    let r=memo.get(m);if(r)return r;
    const bas=m&-m,b=31-Math.clz32(bas),s=f(m^bas);r=[s[0],-1];
    for(const i of parBas[b]){const k=C[i][0];if((k&m)===k){const v=val[i]+f(m^k)[0];if(v>r[0])r=[v,i];}}
    memo.set(m,r);return r;
  };
  const liste=m=>{const o=[];while(m){const r=f(m);if(r[1]<0)m^=m&-m;else{o.push(C[r[1]]);m^=C[r[1]][0];}}return o;};
  return{C,plein,points:m=>f(m)[0],liste};
}
/* Meilleur groupe de combinaisons qui permet d'ouvrir, ou null */
function ouverture(l,r){
  const R=range(l),a=R.liste(R.plein);
  if(a.length&&ouvre(a.map(x=>x[1]),r))return a.map(x=>x[1]);
  if(!r.ouv)return null;
  let mieux=null;
  for(const x of R.C)if(x[1].t==='s'&&!x[1].c.some(estJ)){
    const b=[x,...R.liste(R.plein&~x[0])].map(y=>y[1]),v=b.reduce((s,m)=>s+m.pts,0);
    if(v>=r.ouv&&(!mieux||v>mieux.v))mieux={v,b};
  }
  return mieux&&mieux.b;
}

// ── Robots ── ils ne regardent que leur main, le tapis et la défausse
const ecris=l=>'o'+l.map(m=>m.c.join('-')).join('/');
/* Ce qui peut devenir une combinaison */
function avenir(l){
  let v=0;
  for(let i=0;i<l.length;i++)for(let k=i+1;k<l.length;k++){
    const a=l[i],b=l[k];
    if(estJ(a)||estJ(b)){v+=2;continue;}
    if(rang(a)===rang(b)){if(coul(a)!==coul(b))v+=3;}
    else if(coul(a)===coul(b)){const e=Math.min(Math.abs(rang(a)-rang(b)),!rang(a)?13-rang(b):!rang(b)?13-rang(a):99);if(e===1)v+=3.5;else if(e===2)v+=2;}
  }
  return v;
}
function ordi(s,r){
  const j=s.tour,main=s.mains[j];
  if(s.phase==='pioche'){
    const c=s.def[s.def.length-1];if(c===undefined)return'p';
    if(estJ(c))return'd';
    const A=range(main),B=range([...main,c]),gain=B.points(B.plein)-A.points(A.plein);
    if(gain>pts(c)&&(s.ouvert[j]||main.length>4))return'd';
    if(!s.ouvert[j]&&!ouverture(main,r)&&ouverture([...main,c],r))return'd';
    return'p';
  }
  if(!s.ouvert[j]){const o=ouverture(main,r);if(o)return ecris(o);}
  else{
    const R=range(main),l=R.liste(R.plein).map(x=>x[1]);
    if(l.length)return ecris(l);
    /* Reprendre un joker, puis placer ce qui va sur le tapis ; son joker, seulement pour finir */
    for(const reprend of[true,false])for(const c of main){
      if(estJ(c)&&main.length>2)continue;
      for(let i=0;i<s.tapis.length;i++){const a=ajout(s.tapis[i],c);if(a&&(a.joker!==undefined)===reprend)return'a'+i+'-'+c;}
    }
  }
  const R=range(main);let mieux=null;
  main.forEach((c,i)=>{
    if(c===s.prise&&main.length>1)return;
    const reste=main.filter(x=>x!==c);
    let v=R.points(R.plein&~(1<<i))*3+avenir(reste)*(s.ouvert[j]?1:1.6)+pts(c)*(s.ouvert[j]?.8:.35)-(estJ(c)?200:0)+Math.random()*.5;
    if(!estJ(c)&&s.tapis.some(m=>ajout(m,c)))v-=6;
    if(!mieux||v>mieux.v)mieux={v,c};
  });
  return'x'+mieux.c;
}

const CACHE=new Map();
function lit(c,r){
  const k=[r.g,r.n,r.man,r.ouv,r.don||0].join()+'|';
  let i=c.lastIndexOf('.')+1,s;
  while(!(s=CACHE.get(k+c.slice(0,i)))&&i)i=i<2?0:c.lastIndexOf('.',i-2)+1;
  if(!s){s=depart(r);CACHE.set(k,s);}
  if(CACHE.size>1500)CACHE.clear();
  for(let f;(f=c.indexOf('.',i))>=0;i=f+1){s=pas(s,c.slice(i,f),r);CACHE.set(k+c.slice(0,f+1),s);}
  return s;
}
return{estJ,coul,rang,pts,combi,ajout,ouvre,ecris,range,ouverture,possible,lit,ordi};
})();
if(typeof module!=='undefined')module.exports=Rami;
