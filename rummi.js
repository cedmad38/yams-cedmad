/* Rummi : règles et robots (aucun affichage ici). Après une modification, augmenter le ?v= dans rummi.html.
   106 tuiles : 0 à 103 = deux jeux (jeu × 52 + couleur × 13 + chiffre - 1), 104 et 105 = jokers.
   Couleurs : 0 noir, 1 rouge, 2 bleu, 3 orange.
   La partie s'écrit avec un point après chaque tour : "p." pioche (ou passe si elle est vide), "n." manche suivante,
   "t…/…/…." = toute la table telle que le joueur la laisse, une lettre par tuile (à partir de À). */
const Rummi=(()=>{
const estJ=c=>c>=104,coul=c=>c%52/13|0,val=c=>c%52%13+1,pts=c=>estJ(c)?30:val(c),MIN=30;

function alea(txt){
  let h=2166136261;for(const x of txt)h=Math.imul(h^x.charCodeAt(0),16777619);
  return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
function melange(l,txt){const r=alea(txt),p=[...l];r();r();for(let i=p.length-1;i>0;i--){const x=Math.floor(r()*(i+1));[p[i],p[x]]=[p[x],p[i]];}return p;}

/* Un groupe posé, dans n'importe quel ordre : {t:'g'|'s', c tuiles rangées, v chiffre de chacune, pts}, ou null s'il ne vaut rien.
   Les jokers prennent la place qui rapporte le plus. */
function combi(l){
  const n=l.length,N=l.filter(c=>!estJ(c)),J=l.filter(estJ);
  if(n<3||n>13||!N.length)return null;
  let a=null;const v0=val(N[0]);
  if(n<5&&N.every(c=>val(c)===v0)&&new Set(N.map(coul)).size===N.length)
    a={t:'g',c:[...N.sort((x,y)=>coul(x)-coul(y)),...J],v:Array(n).fill(v0),pts:n*v0};
  if(N.every(c=>coul(c)===coul(N[0]))&&new Set(N.map(val)).size===N.length){
    N.sort((x,y)=>x%52-y%52);const j=[...J],c=[];let d=val(N[0]);
    for(const x of N){while(d+c.length<val(x)&&j.length)c.push(j.pop());if(d+c.length!==val(x))return a;c.push(x);}
    while(j.length)if(d+c.length<=13)c.push(j.pop());else{c.unshift(j.pop());d--;}
    const v=c.map((_,i)=>d+i),p=v.reduce((x,y)=>x+y,0);
    if(!a||p>a.pts)a={t:'s',c,v,pts:p};
  }
  return a;
}

// ── Écriture d'une table ──
const ecris=T=>'t'+T.map(g=>g.map(c=>String.fromCharCode(192+c)).join('')).join('/');
const lis=x=>x.slice(1).split('/').map(g=>[...g].map(c=>c.charCodeAt(0)-192));
const cle=g=>[...g].sort((a,b)=>a-b).join();

/* Vérifie la table laissée par un joueur : {ok, T, pose, pts} ou {ok:false, pb} avec ce qui ne va pas */
function juge(s,T,r){
  const main=s.mains[s.tour],av=new Set(s.table.flat()),t=T.flat(),vu=new Set(t);
  if(vu.size!==t.length||[...av].some(c=>!vu.has(c)))return{ok:false,pb:'manque'};
  const pose=t.filter(c=>!av.has(c));
  if(!pose.every(c=>main.includes(c)))return{ok:false,pb:'manque'};
  if(!pose.length)return{ok:false,pb:'rien'};
  const C=T.map(combi),faux=C.filter(x=>!x).length;
  /* Première pose : seulement avec ses tuiles, sans toucher à la table */
  let p=0;
  if(!s.ouvert[s.tour]){
    const old=new Set(s.table.map(cle));let garde=0;
    T.forEach((g,i)=>{if(old.has(cle(g)))garde++;else p+=C[i]?C[i].pts:0;});
    if(garde<old.size)return{ok:false,pb:'touche',pose};
  }
  if(faux)return{ok:false,pb:'faux',faux,pose,pts:p};
  if(!s.ouvert[s.tour]&&p<MIN)return{ok:false,pb:'min',pose,pts:p};
  return{ok:true,T:C.map(x=>x.c),pose,pts:p};
}

// ── Déroulé ── r = {g, n joueurs, man manches, don, niv robots 1 faciles, 2 moyens, 3 forts}
function donne(s,r){
  const p=melange(Array.from({length:106},(_,i)=>i),r.g+'|'+s.k);
  s.mains=Array.from({length:r.n},()=>p.splice(0,14));
  s.pioche=p;s.table=[];s.ouvert=Array(r.n).fill(false);s.passe=0;s.phase='jeu';s.tour=(s.don+1)%r.n;s.vient=Array(r.n).fill(-1);s.bilan=null;
}
function depart(r){const s={k:0,don:r.don||0,score:Array(r.n).fill(0),hist:[],ev:null,gagne:null};donne(s,r);return s;}
function possible(s,x,r){
  if(s.phase==='bilan')return x==='n';
  if(s.phase!=='jeu')return false;
  return x==='p'||(x[0]==='t'&&juge(s,lis(x),r).ok);
}
/* Le gagnant marque ce que les autres perdent. Table bloquée : le plus petit reste gagne, les autres perdent la différence. */
function finManche(s,j,r){
  const p=s.mains.map(m=>m.reduce((a,c)=>a+pts(c),0)),bloque=j<0;
  if(bloque){const o=Array.from({length:r.n},(_,i)=>(s.tour+i)%r.n);j=o.sort((a,b)=>p[a]-p[b]||s.mains[a].length-s.mains[b].length)[0];}
  const g=p.map((x,i)=>i===j?0:p[j]-x);g[j]=-g.reduce((a,x)=>a+x,0);
  s.score=s.score.map((x,i)=>x+g[i]);s.bilan={j,p,g,bloque};s.hist=[...s.hist,s.bilan];s.tour=-1;
  if(s.k+1<r.man){s.phase='bilan';return;}
  s.phase='fin';const m=Math.max(...s.score);s.gagne=s.score[j]===m?j:s.score.indexOf(m);
}
function pas(s0,x,r){
  const s={...s0},j=s.tour;
  if(s.phase==='bilan'){if(x!=='n')return s0;s.k++;s.don=(s.don+1)%r.n;s.ev={x:'n'};donne(s,r);return s;}
  if(s.phase!=='jeu')return s0;
  if(x==='p'){
    s.vient=[...s.vient];s.vient[j]=-1;s.ev={j,x:'p',vide:!s.pioche.length};
    if(s.pioche.length){
      s.pioche=[...s.pioche];s.mains=s.mains.map(m=>[...m]);const c=s.pioche.pop();s.mains[j].push(c);s.vient[j]=c;s.passe=0;
    }else if(++s.passe>=r.n){finManche(s,-1,r);return s;}
    s.tour=(j+1)%r.n;return s;
  }
  if(x[0]!=='t')return s0;
  const q=juge(s0,lis(x),r);if(!q.ok)return s0;
  s.ev={j,x:'t',pose:q.pose,ouvre:!s.ouvert[j],pts:q.pts,
    bouge:s0.table.filter(g=>!q.T.some(h=>g.every(c=>h.includes(c)))).length};
  s.table=q.T;s.mains=s.mains.map((m,i)=>i===j?m.filter(c=>!q.pose.includes(c)):m);
  s.ouvert=[...s.ouvert];s.ouvert[j]=true;s.vient=[...s.vient];s.vient[j]=-1;s.passe=0;
  if(!s.mains[j].length)finManche(s,j,r);else s.tour=(j+1)%r.n;
  return s;
}

// ── Chercheur ── range des tuiles en groupes valables : toutes celles de T, et de M celles qui pèsent le plus lourd.
/* On avance chiffre par chiffre. Pour chaque couleur on retient la longueur (0, 1, 2, 3 et plus) de ses deux suites en cours :
   une suite de 1 ou 2 doit continuer, une suite de 3 peut s'arrêter. Une seule façon utile de continuer à chaque fois. */
const PA=[[0,0],[0,1],[0,2],[0,3],[1,1],[1,2],[1,3],[2,2],[2,3],[3,3]],IP={};PA.forEach((p,i)=>IP[p]=i);
const court=x=>x===1||x===2,SUIT=PA.map(([a,b])=>[0,1,2].map(q=>{
  if(!q)return court(a)||court(b)?-1:0;
  if(q===2)return IP[[Math.min(a+1,3),Math.min(b+1,3)].sort()];
  if(court(a)&&court(b))return-1;
  return IP[[0,Math.min((court(a)?a:court(b)?b:Math.max(a,b))+1,3)]];
}));
const P10=[1,10,100,1000,10000],BON=new Uint8Array(30000);
for(let i=0;i<30000;i++)BON[i]=[0,1,2,3].every(c=>!court(PA[(i/P10[c]|0)%10][0])&&!court(PA[(i/P10[c]|0)%10][1]))?1:0;
const NV=Array.from({length:14},()=>new Float64Array(30000)),NO=Array.from({length:14},()=>new Int16Array(30000)),NP=Array.from({length:14},()=>new Uint16Array(30000));

function cherche(T,M,poids,ptsJoker){
  const vide=()=>Array.from({length:13},()=>[[],[],[],[]]),t=vide(),m=vide(),JT=T.filter(estJ),JM=M.filter(estJ),nj=JT.length+JM.length;
  T.forEach(c=>{if(!estJ(c))t[val(c)-1][coul(c)].push(c);});M.forEach(c=>{if(!estJ(c))m[val(c)-1][coul(c)].push(c);});
  const O=[];let act=[0];NV[0][0]=0;
  for(let v=0;v<13;v++){
    /* Façons d'employer les tuiles de ce chiffre : q[c] dans des suites, g[c] dans des groupes, le meilleur poids pour chaque q */
    const par=new Map(),q=[0,0,0,0],g=[0,0,0,0],h=[0,0,0,0],jk=[0,0,0,0];
    const va=(c,ju,p)=>{
      if(c===4){
        const S=g[0]+g[1]+g[2]+g[3];
        if(S&&!(S>=6||(S>=3&&g.every(x=>x<2))))return;
        const k=q[0]+3*q[1]+9*q[2]+27*q[3]+81*ju,o=par.get(k);
        if(!o||p>o.p)par.set(k,{p,ju,q:[...q],g:[...g],h:[...h],jk:[...jk]});
        return;
      }
      const a=t[v][c].length,b=m[v][c];let w=0;
      for(let x=0;x<=b.length;x++){
        if(x)w+=poids(b[x-1]);
        for(let j=0;j<=(x===b.length?nj-ju:0);j++){
          const u=a+x+j;h[c]=x;jk[c]=j;
          for(q[c]=Math.max(0,u-2);q[c]<=2&&q[c]<=u;q[c]++){g[c]=u-q[c];va(c+1,ju+j,p+w+(ptsJoker?j*(v+1):0));}
        }
      }
      q[c]=g[c]=h[c]=jk[c]=0;
    };
    va(0,0,0);
    const L=[...par.values()];O.push(L);
    const A=NV[v],B=NV[v+1],Bo=NO[v+1],Bp=NP[v+1],suite=[];B.fill(-1);
    for(const e of act){
      const s0=SUIT[e%10],s1=SUIT[(e/10|0)%10],s2=SUIT[(e/100|0)%10],s3=SUIT[(e/1000|0)%10],ju=e/10000|0,x=A[e];
      for(let i=0;i<L.length;i++){
        const o=L[i];if(ju+o.ju>nj)continue;
        const a=s0[o.q[0]];if(a<0)continue;const b=s1[o.q[1]];if(b<0)continue;const c=s2[o.q[2]];if(c<0)continue;const d=s3[o.q[3]];if(d<0)continue;
        const n=a+10*b+100*c+1000*d+10000*(ju+o.ju);
        if(B[n]<0)suite.push(n);
        if(x+o.p>B[n]){B[n]=x+o.p;Bo[n]=i;Bp[n]=e;}
      }
    }
    act=suite;if(!act.length)return null;
  }
  let mieux=-1,mv=-1;const pj=JM.length&&!ptsJoker?poids(JM[0]):0;
  for(const e of act){const ju=e/10000|0;if(!BON[e]||ju<JT.length)continue;const x=NV[13][e]+(ju-JT.length)*pj;if(x>mv+1e-9){mv=x;mieux=e;}}
  if(mieux<0)return null;
  const ch=[];for(let v=13,e=mieux;v>0;v--){ch[v-1]=O[v-1][NO[v][e]];e=NP[v][e];}
  /* On reconstruit les groupes */
  const J=[...JT,...JM],G=[],cours=[[],[],[],[]];
  ch.forEach((o,v)=>{
    const gr=[];
    for(let c=0;c<4;c++){
      const l=[...t[v][c],...m[v][c].slice(0,o.h[c])];for(let i=0;i<o.jk[c];i++)l.push(J.shift());
      const q=o.q[c];let k=cours[c];
      if(!q)k=[];
      else{
        if(q===1)k=[k.find(x=>x.length<3)||k[0]].filter(Boolean);
        while(k.length<q){const x=[];G.push(x);k.push(x);}
        k.forEach(x=>x.push(l.shift()));
      }
      cours[c]=k;gr.push(l);
    }
    const S=gr.reduce((a,l)=>a+l.length,0);if(!S)return;
    const a=[],b=[];gr.filter(l=>l.length===2).forEach(l=>{a.push(l[0]);b.push(l[1]);});
    gr.filter(l=>l.length===1).forEach(l=>(S>=6&&b.length<a.length?b:a).push(l[0]));
    G.push(a);if(b.length)G.push(b);
  });
  return{G,v:mv};
}
/* Une pile qui ne vaut rien d'un bloc mais se partage en groupes valables (3-4-5-5-6-7) : la liste, ou null */
const partage=l=>{if(l.length<6)return null;const q=cherche(l,[],()=>0);return q&&q.G.length>1&&q.G.every(combi)?q.G:null;};

// ── Robots ── ils ne regardent que leur chevalet, la table et le nombre de tuiles des autres
/* Garde les groupes de la table à leur place quand on les reconnaît */
function ordonne(old,neuf){
  const reste=[...neuf],o=[];
  for(const g of old){
    let m=-1,n=0;reste.forEach((h,i)=>{const k=h.filter(c=>g.includes(c)).length;if(k>n){n=k;m=i;}});
    if(m>=0)o.push(reste.splice(m,1)[0]);
  }
  return[...o,...reste];
}
/* Un robot ne voit pas toujours qu'il pourrait réarranger la table */
const REUSSITE=[0,.12,.4,1];
function ordi(s,r){
  const j=s.tour,main=s.mains[j];
  if(s.phase!=='jeu')return'n';
  if(!s.ouvert[j]){
    const q=cherche([],main,val,true);
    if(!q||!q.G.length)return'p';
    const T=[...s.table,...q.G];return juge(s,T,r).ok?ecris(T):'p';
  }
  /* Un joker se garde, sauf s'il aide à poser davantage ou si la fin approche */
  const presse=s.pioche.length<12||s.mains.some((m,i)=>i!==j&&m.length<4),poids=c=>estJ(c)?(presse?1.5:.4):1+val(c)*.02;
  const q=cherche([],main,poids),pose=q?q.G:[],T=s.table.map(g=>[...g]).concat(pose);
  let reste=main.filter(c=>!pose.some(g=>g.includes(c)));
  for(let f=true;f;){f=false;for(const c of reste){
    if(estJ(c)&&!presse&&reste.length>1)continue;
    const g=T.find(g=>combi([...g,c]));if(g){g.push(c);reste=reste.filter(x=>x!==c);f=true;break;}
  }}
  const simple=reste.length<main.length&&juge(s,T,r).ok?T:null;
  if(s.pioche.length&&Math.random()>(REUSSITE[r.niv]??1))return simple?ecris(simple):'p';
  const poidsDe=l=>l.reduce((a,c)=>a+poids(c),0),vs=simple?poidsDe(main)-poidsDe(reste):0,h=Date.now();
  let W=cherche(s.table.flat(),main,poids);
  if(!W||W.v<=vs+.6)return simple?ecris(simple):'p';
  /* Même résultat en dérangeant le moins possible la table */
  const but=W.v;let fixe=[],libre=[...s.table];
  for(const g of s.table){
    if(Date.now()-h>250)break;
    const l=libre.filter(x=>x!==g),w=cherche(l.flat(),main,poids);
    if(w&&w.v>=but-1e-6){W=w;libre=l;fixe.push(g);}
  }
  const X=ordonne(s.table,[...fixe,...W.G]);
  return juge(s,X,r).ok?ecris(X):simple?ecris(simple):'p';
}

const CACHE=new Map();
function lit(c,r){
  const k=[r.g,r.n,r.man,r.don||0].join()+'|';
  let i=c.lastIndexOf('.')+1,s;
  while(!(s=CACHE.get(k+c.slice(0,i)))&&i)i=i<2?0:c.lastIndexOf('.',i-2)+1;
  if(!s){s=depart(r);CACHE.set(k,s);}
  if(CACHE.size>600)CACHE.clear();
  for(let f;(f=c.indexOf('.',i))>=0;i=f+1){s=pas(s,c.slice(i,f),r);CACHE.set(k+c.slice(0,f+1),s);}
  return s;
}
return{estJ,coul,val,pts,MIN,combi,partage,cherche,juge,ecris,lis,possible,pas,depart,lit,ordi};
})();
if(typeof module!=='undefined')module.exports=Rummi;
