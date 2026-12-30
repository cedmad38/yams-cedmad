/* Uno : règles et robots (aucun affichage ici). Après une modification, augmenter le ?v= dans uno.html.
   108 cartes : 0 à 99 = couleur × 25 + rang (0 = le zéro, puis deux fois 1 à 9, passe, sens, +2), 100 à 103 = jokers, 104 à 107 = +4.
   Couleurs : 0 rouge, 1 jaune, 2 vert, 3 bleu. Valeurs : 0 à 9, 10 passe, 11 sens, 12 +2, 13 joker, 14 +4.
   La partie s'écrit avec un point après chaque coup : "c17." joue la carte 17, "c104-2." un joker en demandant le vert, "p." pioche,
   "g." garde la carte piochée, "u1." le joueur 1 dit UNO, "k1-0." le joueur 0 le prend en faute, "n." manche suivante. */
const Uno=(()=>{
const coul=c=>c>99?-1:c/25|0,val=c=>c>103?14:c>99?13:c%25?(c%25-1)%12+1:0;
const pts=c=>{const v=val(c);return v>12?50:v>9?20:v;};
const MAIN=7,FAUTE=2,BUT=500;

function alea(txt){
  let h=2166136261;for(const x of txt)h=Math.imul(h^x.charCodeAt(0),16777619);
  return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
function melange(l,txt){const r=alea(txt),p=[...l];r();r();for(let i=p.length-1;i>0;i--){const x=Math.floor(r()*(i+1));[p[i],p[x]]=[p[x],p[i]];}return p;}

// ── Déroulé ── r = {g, n joueurs, man manches (0 = en 500 points), cum +2 et +4 qui s'empilent, don}
function donne(s,r){
  const p=melange(Array.from({length:108},(_,i)=>i),r.g+'|'+s.k);
  s.mains=Array.from({length:r.n},()=>p.splice(0,MAIN));
  /* La première carte retournée est toujours un chiffre */
  let i=p.length-1;while(val(p[i])>9)i--;
  s.def=p.splice(i,1);s.pioche=p;s.coul=coul(s.def[0]);
  s.sens=1;s.tour=(s.don+1)%r.n;s.phase='jeu';s.dette=0;s.vient=-1;s.dit=Array(r.n).fill(false);s.oubli=null;s.bat=0;s.bilan=null;
}
function depart(r){const s={k:0,don:r.don||0,score:Array(r.n).fill(0),ev:null,gagne:null};donne(s,r);return s;}
const suivant=(s,j,r)=>(j+s.sens+r.n)%r.n;
/* La carte c de la main du joueur dont c'est le tour peut-elle être jouée ? */
function jouable(s,c){
  const haut=val(s.def[s.def.length-1]),v=val(c),main=s.mains[s.tour];
  if(!main.includes(c)||(s.phase==='choix'&&c!==s.vient))return false;
  if(s.dette)return v===14||(v===12&&haut===12);
  if(v===13)return true;
  if(v===14)return!main.some(x=>coul(x)===s.coul);
  return coul(c)===s.coul||v===haut;
}
function possible(s,x,r){
  if(s.phase==='bilan')return x==='n';
  if(s.phase!=='jeu'&&s.phase!=='choix')return false;
  if(x==='p')return s.phase==='jeu';
  if(x==='g')return s.phase==='choix';
  const q=x.slice(1).split('-').map(Number),j=q[0];
  if(x[0]==='u')return s.oubli===j||(s.tour===j&&!s.dit[j]&&s.mains[j].length===2);
  if(x[0]==='k')return s.oubli===j&&q[1]!==j&&q[1]>=0&&q[1]<r.n;
  return x[0]==='c'&&(val(j)>12?q[1]>=0&&q[1]<4:q.length===1)&&jouable(s,j);
}
function tire(s,j,n,r){
  let t=0;
  for(;t<n;t++){
    /* Pioche vide : on remélange les cartes jouées, sauf la dernière */
    if(!s.pioche.length){if(s.def.length<2)break;const h=s.def.pop();s.pioche=melange(s.def,r.g+'|'+s.k+'|'+ ++s.bat);s.def=[h];}
    s.mains[j].push(s.pioche.pop());
  }
  if(t){s.dit[j]=false;if(s.oubli===j)s.oubli=null;}
  return t;
}
function gagneManche(s,j,r){
  const p=s.mains.map(m=>m.reduce((a,c)=>a+pts(c),0)),g=p.reduce((a,b)=>a+b,0);
  s.score[j]+=g;s.bilan={j,p,g};s.oubli=null;s.dette=0;
  if(r.man?s.k+1<r.man:s.score[j]<BUT){s.phase='bilan';return;}
  s.phase='fin';const m=Math.max(...s.score);s.gagne=s.score[j]===m?j:s.score.indexOf(m);
}
function pas(s0,x,r){
  if(!possible(s0,x,r))return s0;
  const s={...s0,mains:s0.mains.map(m=>[...m]),def:[...s0.def],pioche:[...s0.pioche],dit:[...s0.dit],score:[...s0.score]},j=s.tour,q=x.slice(1).split('-').map(Number);
  s.ev={j,x:x[0]};
  if(x==='n'){s.k++;s.don=(s.don+1)%r.n;donne(s,r);return s;}
  if(x[0]==='u'){s.ev.j=q[0];if(s.oubli===q[0])s.oubli=null;else s.dit[q[0]]=true;return s;}
  if(x[0]==='k'){s.ev={j:q[1],x:'k',cible:q[0]};s.ev.nb=tire(s,q[0],FAUTE,r);s.oubli=null;return s;}
  /* Dès que quelqu'un joue, il est trop tard pour l'oubli d'avant */
  s.oubli=null;
  const passe=()=>{s.tour=suivant(s,j,r);s.phase='jeu';s.vient=-1;};
  if(x==='g'){passe();return s;}
  if(x==='p'){
    const du=s.dette;s.dette=0;s.ev.nb=tire(s,j,du||1,r);
    if(du){s.ev.du=true;passe();return s;}
    const c=s.mains[j][s.mains[j].length-1];
    if(s.ev.nb&&jouable(s,c)){s.vient=c;s.phase='choix';}else passe();
    return s;
  }
  const c=q[0],v=val(c),m=s.mains[j];
  m.splice(m.indexOf(c),1);s.def.push(c);s.coul=v>12?q[1]:coul(c);s.ev.c=c;s.ev.coul=s.coul;
  if(m.length===1&&!s.dit[j])s.oubli=j;
  s.dit[j]=false;
  if(v===11&&r.n>2)s.sens=-s.sens;
  let saut=v===10||(v===11&&r.n===2);
  if(saut)s.ev.cible=suivant(s,j,r);
  if(v===12||v===14){
    const nb=(v===12?2:4)+s.dette;
    if(r.cum&&m.length){s.dette=nb;s.ev.dette=nb;}
    else{s.dette=0;s.ev.cible=suivant(s,j,r);s.ev.nb=tire(s,s.ev.cible,nb,r);saut=true;}
  }
  passe();if(saut)s.tour=suivant(s,s.tour,r);
  if(!m.length)gagneManche(s,j,r);
  return s;
}

// ── Robots ── ils ne regardent que leur main, le nombre de cartes des autres et la carte du dessus
const ecris=(c,q)=>'c'+c+(val(c)>12?'-'+q:'');
/* La couleur qu'on a le plus en main */
function prefere(l){
  const n=[0,0,0,0];l.forEach(c=>{if(coul(c)>=0)n[coul(c)]+=1+pts(c)/40;});
  return n.indexOf(Math.max(...n));
}
function ordi(s,r){
  const j=s.tour,main=s.mains[j],l=main.filter(c=>jouable(s,c));
  if(!l.length)return s.phase==='choix'?'g':'p';
  const apres=s.mains[suivant(s,j,r)].length;
  let mieux=null;
  for(const c of l){
    const v=val(c),reste=main.filter(x=>x!==c),k=v>12?prefere(reste):coul(c);
    /* Garder de quoi jouer ensuite et ses jokers pour la fin, freiner le suivant s'il va finir */
    let n=reste.filter(x=>coul(x)===k).length*1.5+Math.random()*.5;
    if(v>9&&v!==13)n+=apres<3?9:1;
    if(v>12)n-=20;
    if(!mieux||n>mieux.n)mieux={n,c,k};
  }
  /* Un robot oublie parfois de dire UNO */
  if(main.length===2&&!s.dit[j]&&Math.random()<.8)return'u'+j;
  return ecris(mieux.c,mieux.k);
}

const CACHE=new Map();
function lit(c,r){
  const k=[r.g,r.n,r.man,r.cum,r.don||0].join()+'|';
  let i=c.lastIndexOf('.')+1,s;
  while(!(s=CACHE.get(k+c.slice(0,i)))&&i)i=i<2?0:c.lastIndexOf('.',i-2)+1;
  if(!s){s=depart(r);CACHE.set(k,s);}
  if(CACHE.size>1500)CACHE.clear();
  for(let f;(f=c.indexOf('.',i))>=0;i=f+1){s=pas(s,c.slice(i,f),r);CACHE.set(k+c.slice(0,f+1),s);}
  return s;
}
return{coul,val,pts,jouable,possible,suivant,ecris,lit,ordi,depart,pas};
})();
if(typeof module!=='undefined')module.exports=Uno;
