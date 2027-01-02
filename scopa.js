/* Scopa : règles et robots (aucun affichage ici). Après une modification, augmenter le ?v= dans scopa.html.
   Une carte = 0 à 39 : couleur × 10 + valeur − 1 (0 deniers, 1 coupes, 2 épées, 3 bâtons ; 8 valet, 9 cavalier, 10 roi).
   La partie s'écrit avec trois signes par coup : la carte (un signe) puis le numéro de la prise en base 36 ("00" si rien à choisir) ; "G--" = donne suivante.
   r = {g graine, n joueurs, don premier donneur, obj points à atteindre}. À quatre : 0 et 2 contre 1 et 3. */
const Scopa=(()=>{
const S='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmn',SETTE=6,PRIM=[0,16,12,13,14,15,18,21,10,10,10];
const coul=c=>c/10|0,val=c=>c%10+1,signe=(c,o)=>S[c]+o.toString(36).padStart(2,'0');
function alea(txt){
  let h=2166136261;for(const x of txt)h=Math.imul(h^x.charCodeAt(0),16777619);
  return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
function melange(txt){const r=alea(txt),p=Array.from({length:40},(_,i)=>i);r();r();for(let i=39;i>0;i--){const x=Math.floor(r()*(i+1));[p[i],p[x]]=[p[x],p[i]];}return p;}
/* Les prises possibles : une carte égale est obligatoire ; sinon toutes les sommes justes */
function prises(table,c){
  const v=val(c),l=table.filter(x=>val(x)===v);if(l.length)return l.map(x=>[x]);
  const t=table.filter(x=>val(x)<v).sort((a,b)=>val(b)-val(a)||a-b),o=[];
  const va=(i,reste,p)=>{if(!reste){o.push(p);return;}for(let k=i;k<t.length;k++)if(val(t[k])<=reste)va(k+1,reste-val(t[k]),[...p,t[k]]);};
  va(0,v,[]);return o;
}
const camps=n=>n===4?2:n,camp=(j,n)=>n===4?j%2:j;
function donne(s,r){
  let p,t=0;do p=melange(r.g+'|'+s.donne+'|'+t++);while(p.slice(0,4).filter(c=>val(c)===10).length>2);
  const don=(r.don+s.donne)%r.n;
  s={...s,phase:'jeu',don,table:p.slice(0,4),pioche:p.slice(4),mains:[],pris:Array.from({length:camps(r.n)},()=>[]),scopas:Array(camps(r.n)).fill(0),der:-1,tour:(don+1)%r.n,bilan:null};
  return sert(s,r);
}
function sert(s,r){const p=s.pioche;return{...s,mains:Array.from({length:r.n},(_,j)=>p.slice(j*3,j*3+3)),pioche:p.slice(r.n*3)};}
const depart=r=>donne({donne:0,score:Array(camps(r.n)).fill(0),gagne:null,ev:null},r);
/* La primiera : la meilleure carte de chaque couleur ; il faut les quatre couleurs */
function primiera(l){let t=0;for(let k=0;k<4;k++){const m=Math.max(0,...l.filter(c=>coul(c)===k).map(c=>PRIM[val(c)]));if(!m)return 0;t+=m;}return t;}
const seul=l=>{const m=Math.max(...l);return m&&l.filter(x=>x===m).length===1?l.indexOf(m):-1;};
function compte(s,r){
  const b={cartes:s.pris.map(l=>l.length),den:s.pris.map(l=>l.filter(c=>coul(c)===0).length),prim:s.pris.map(primiera),scopas:s.scopas,sette:s.pris.findIndex(l=>l.includes(SETTE))};
  b.g=[seul(b.cartes),seul(b.den),b.sette,seul(b.prim)];b.pts=b.scopas.map((x,k)=>x+b.g.filter(q=>q===k).length);
  const score=s.score.map((x,k)=>x+b.pts[k]),m=Math.max(...score),fin=m>=r.obj&&score.filter(x=>x===m).length===1;
  return{...s,bilan:b,score,phase:fin?'fin':'bilan',gagne:fin?score.indexOf(m):null,tour:-1};
}
function pas(s,x,r){
  if(x==='G--')return s.phase==='bilan'?donne({...s,donne:s.donne+1,ev:{x}},r):s;
  if(s.phase!=='jeu')return s;
  const j=s.tour,c=S.indexOf(x[0]),k=camp(j,r.n),o=prises(s.table,c),p=o[parseInt(x.slice(1),36)]||o[0];
  if(!s.mains[j].includes(c))return s;
  const mains=s.mains.map((m,i)=>i===j?m.filter(q=>q!==c):m),vide=mains.every(m=>!m.length),bout=vide&&!s.pioche.length,ev={x,j,c,p:p||null};
  let n={...s,mains,ev,tour:(j+1)%r.n};
  if(p){
    n.table=s.table.filter(q=>!p.includes(q));n.pris=s.pris.map((l,i)=>i===k?[...l,c,...p]:l);n.der=j;
    if(!n.table.length&&!bout){ev.scopa=true;n.scopas=s.scopas.map((q,i)=>i===k?q+1:q);}
  }else n.table=[...s.table,c];
  if(vide&&!bout){n=sert(n,r);ev.sert=true;}
  if(bout){
    /* Ce qui reste va au dernier qui a pris, sans compter de scopa */
    if(n.table.length&&n.der>=0){ev.reste=n.table;ev.va=n.der;const d=camp(n.der,r.n);n.pris=n.pris.map((l,i)=>i===d?[...l,...n.table]:l);n.table=[];}
    n=compte(n,r);
  }
  return n;
}
const MEM=new Map();
function lit(c,r){
  const k=[r.g,r.n,r.don,r.obj].join()+'|';if(MEM.size>4000)MEM.clear();
  let i=c.length-c.length%3,s;
  for(;i>=0;i-=3){s=i?MEM.get(k+c.slice(0,i)):depart(r);if(s)break;}
  for(;i+3<=c.length;i+=3){s=pas(s,c.slice(i,i+3),r);MEM.set(k+c.slice(0,i+3),s);}
  return s;
}
const possible=(s,x)=>x==='G--'?s.phase==='bilan':s.phase==='jeu'&&x.length===3&&s.mains[s.tour].includes(S.indexOf(x[0]))&&parseInt(x.slice(1),36)<Math.max(1,prises(s.table,S.indexOf(x[0])).length);

// ── Robots ── ils ne regardent que leur main, la table et les cartes déjà passées
const VAL=Array.from({length:40},(_,c)=>.12+(coul(c)===0?.2:0)+(c===SETTE?1:0)+[0,.09,0,0,.02,.04,.17,.33,0,0,0][val(c)]);
const vaut=l=>l.reduce((a,c)=>a+VAL[c],0);
/* Ce que le suivant peut espérer prendre sur cette table */
function menace(table,vus,nb){
  if(!table.length||!nb)return 0;
  const inc=[];for(let c=0;c<40;c++)if(!vus.has(c))inc.push(c);if(!inc.length)return 0;
  const g=inc.map(c=>{const o=prises(table,c);return o.length?Math.max(...o.map(p=>vaut(p)+VAL[c]*.5+(p.length===table.length?1.15:0))):0;}).sort((a,b)=>b-a);
  let e=0,p=1;const q=Math.min(1,nb/inc.length);for(const x of g){e+=p*q*x;p*=1-q;}return e;
}
function ordi(s,r){
  const j=s.tour,m=s.mains[j],vus=new Set([...m,...s.table,...s.pris.flat()]),suiv=(j+1)%r.n,nb=s.mains[suiv].length||(s.pioche.length?3:0),bout=!s.pioche.length&&s.mains.every((l,i)=>l.length===(i===j?1:0));
  let b=null;
  for(const c of m){
    const o=prises(s.table,c);
    (o.length?o:[null]).forEach((p,i)=>{
      const t=p?s.table.filter(q=>!p.includes(q)):[...s.table,c];
      let v=p?vaut(p)+VAL[c]+(!t.length&&!bout?1.15:0):-VAL[c]*.25;
      v-=menace(t,vus,nb)*.8;v+=Math.random()*.01;
      if(!b||v>b.v)b={v,x:signe(c,i)};
    });
  }
  return b.x;
}
return{S,SETTE,coul,val,signe,prises,camps,camp,depart,pas,lit,possible,ordi,primiera};
})();
if(typeof module!=='undefined')module.exports=Scopa;
