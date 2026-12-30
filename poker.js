/* Poker Texas Hold'em en tournoi : règles et robots (aucun affichage ici).
   Après une modification, augmenter le ?v= dans poker.html.
   Une carte est un nombre : couleur × 13 + rang (0 = 2 … 12 = as). Couleurs : 0 pique, 1 cœur, 2 carreau, 3 trèfle.
   La partie s'écrit avec un point après chaque coup : "f." se couche, "c." parole ou suit, "r120." monte la mise à 120, "n." main suivante. */
const Poker=(()=>{
const JETONS=1000;
const NIVEAUX=[10,15,25,40,60,100,150,200,300,400,600,1000];
/* Petite blinde de la main k ; r.v = nombre de mains par niveau */
const blinde=(k,r)=>NIVEAUX[Math.min(NIVEAUX.length-1,Math.floor(k/r.v))];

function alea(txt){
  let h=2166136261;for(const x of txt)h=Math.imul(h^x.charCodeAt(0),16777619);
  return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
function paquet(g,k){
  const r=alea(g+'|'+k),p=Array.from({length:52},(_,i)=>i);r();r();
  for(let i=51;i>0;i--){const x=Math.floor(r()*(i+1));[p[i],p[x]]=[p[x],p[i]];}
  return p;
}

// ── Valeur d'une main de 5 à 7 cartes ── catégorie puis cartes qui départagent, 4 bits chacune
const haut=m=>{for(let h=12;h>3;h--)if((m>>h-4&31)===31)return h;return(m&4111)===4111?3:-1;};
const N=new Int8Array(13),SM=new Int32Array(4),SN=new Int8Array(4);
function valeur(l){
  N.fill(0);SM.fill(0);SN.fill(0);let m=0;
  for(const c of l){const r=c%13,s=c/13|0;N[r]++;SM[s]|=1<<r;SN[s]++;m|=1<<r;}
  let f=-1;for(let s=0;s<4;s++)if(SN[s]>4)f=s;
  if(f>=0){const h=haut(SM[f]);if(h>=0)return 8<<20|h<<16;}
  let q=-1,b=-1,p1=-1,p2=-1;
  for(let r=12;r>=0;r--){
    if(N[r]===4)q=r;
    else if(N[r]===3){if(b<0)b=r;else if(p1<0)p1=r;}
    else if(N[r]===2){if(p1<0)p1=r;else if(p2<0)p2=r;}
  }
  /* Complète avec les meilleures autres cartes */
  const reste=(v,n,dec,a,c)=>{for(let r=12;r>=0&&n;r--)if(N[r]&&r!==a&&r!==c){v|=r<<dec;dec-=4;n--;}return v;};
  if(q>=0)return reste(7<<20|q<<16,1,12,q,-1);
  if(b>=0){
    /* Une deuxième brelan ou la meilleure paire fait le full */
    let p=-1;for(let r=12;r>=0;r--)if(r!==b&&N[r]>1){p=r;break;}
    if(p>=0)return 6<<20|b<<16|p<<12;
  }
  if(f>=0){let v=5<<20,d=16;for(let r=12,n=5;r>=0&&n;r--)if(SM[f]>>r&1){v|=r<<d;d-=4;n--;}return v;}
  const h=haut(m);if(h>=0)return 4<<20|h<<16;
  if(b>=0)return reste(3<<20|b<<16,2,12,b,-1);
  if(p2>=0)return reste(2<<20|p1<<16|p2<<12,1,8,p1,p2);
  if(p1>=0)return reste(1<<20|p1<<16,3,12,p1,-1);
  return reste(0,5,16,-1,-1);
}
const NOMS=['2','3','4','5','6','7','8','9','10','valet','dame','roi','as'];
const de=r=>r===12?'d\'as':'de '+NOMS[r]+(r>8?'s':''),les=r=>NOMS[r]+(r>8&&r<12?'s':''),a=r=>r===12?'à l\'as':r===10?'à la dame':'au '+NOMS[r];
function nomMain(v){
  const c=v>>20,x=v>>16&15,y=v>>12&15;
  return c===8?(x===12?'Quinte flush royale':'Quinte flush '+a(x)):c===7?'Carré '+de(x):c===6?'Full aux '+les(x)+' par les '+les(y):c===5?'Couleur '+a(x):c===4?'Suite '+a(x):c===3?'Brelan '+de(x):c===2?'Deux paires, '+les(x)+' et '+les(y):c===1?'Paire '+de(x):'Carte haute, '+NOMS[x];
}
/* Les cinq cartes qui font la main, pour les montrer */
function cinq(l){
  const v=valeur(l),n=l.length;if(n<=5)return l;
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const k=l.filter((_,q)=>q!==i&&q!==j);if(n===6){for(let q=0;q<6;q++){const z=l.filter((_,w)=>w!==q);if(valeur(z)===v)return z;}}else if(valeur(k)===v)return k;}
  return l;
}

// ── Déroulé ──
const suivantDe=(s,j,ok)=>{const n=s.stack.length;for(let i=1;i<=n;i++){const k=(j+i)%n;if(ok(k))return k;}return-1;};
function donne(s,r){
  const n=s.stack.length,z=()=>Array(n).fill(0),p=paquet(r.g,s.k),pb=blinde(s.k,r);
  s.phase='jeu';s.pb=pb;s.bb=2*pb;s.board=0;s.mises=z();s.tot=z();s.agr=z();s.parle=Array(n).fill(false);s.dit=Array(n).fill('');s.bilan=null;
  s.dedans=s.stack.map(x=>x>0);s.plie=s.stack.map(x=>x<=0);
  s.mains=s.stack.map((x,j)=>x>0?[p[2*j],p[2*j+1]]:[]);s.tapis=p.slice(47);
  const v=j=>s.dedans[j],deux=s.dedans.filter(Boolean).length===2;
  const a=deux?s.don:suivantDe(s,s.don,v),b=suivantDe(s,a,v);
  mise(s,a,pb);mise(s,b,2*pb);s.blindes=[a,b];
  s.haut=2*pb;s.relance=2*pb;
  avancer(s,b);
}
function mise(s,j,x){x=Math.min(x,s.stack[j]);s.stack[j]-=x;s.mises[j]+=x;s.tot[j]+=x;}
function depart(r){
  const s={k:0,don:r.don||0,stack:Array(r.n).fill(JETONS),ordre:[],ev:null,gagne:null};
  donne(s,r);return s;
}
const actif=(s,j)=>!s.plie[j]&&s.stack[j]>0;
function doit(s,j){
  if(!actif(s,j))return false;
  const autres=s.stack.map((_,i)=>i).filter(i=>i!==j&&!s.plie[i]);
  /* Tous les autres sont à tapis et déjà couverts : plus rien à dire */
  if(!autres.some(i=>s.stack[i]>0)&&s.mises[j]>=Math.max(...autres.map(i=>s.mises[i])))return false;
  return s.mises[j]<s.haut||!s.parle[j];
}
function avancer(s,j){
  const la=s.stack.map((_,i)=>i).filter(i=>!s.plie[i]);
  if(la.length===1){seul(s,la[0]);return;}
  let t=suivantDe(s,j,i=>doit(s,i));
  while(t<0){
    if(s.board===5||la.filter(i=>s.stack[i]>0).length<2){s.board=5;abattage(s,la);return;}
    s.board=s.board?s.board+1:3;s.mises=s.mises.map(()=>0);s.haut=0;s.relance=s.bb;s.parle=s.parle.map(()=>false);
    s.dit=s.dit.map((d,i)=>s.plie[i]||!s.stack[i]?d:'');
    t=suivantDe(s,s.don,i=>doit(s,i));
  }
  s.tour=t;
}
function seul(s,j){
  const max=Math.max(...s.tot.filter((_,i)=>i!==j)),pot=s.tot.reduce((a,b)=>a+b,0),rendu=Math.max(0,s.tot[j]-max);
  s.stack[j]+=pot;
  const g=s.tot.map((_,i)=>i===j?pot-rendu:0);
  cloture(s,{gains:g,montre:false,vals:{},gagnants:[j]});
}
function abattage(s,la){
  const c=s.tapis,vals={};la.forEach(j=>vals[j]=valeur([...s.mains[j],...c]));
  const g=s.tot.map(()=>0),niv=[...new Set(la.map(j=>s.tot[j]))].sort((x,y)=>x-y);let av=0;const gagnants=new Set();
  for(const v of niv){
    const pot=s.tot.reduce((x,t)=>x+Math.max(0,Math.min(t,v)-av),0),l=la.filter(j=>s.tot[j]>=v),payeurs=s.tot.filter(t=>t>av).length;
    av=v;
    /* Personne n'a suivi cette part : elle revient à son propriétaire */
    if(payeurs===1){s.stack[l[0]]+=pot;continue;}
    const m=Math.max(...l.map(j=>vals[j])),w=l.filter(j=>vals[j]===m);let r=pot%w.length;
    const n=s.tot.length;w.sort((x,y)=>(x-s.don-1+n)%n-(y-s.don-1+n)%n);
    w.forEach(j=>{const x=Math.floor(pot/w.length)+(r-->0?1:0);g[j]+=x;s.stack[j]+=x;gagnants.add(j);});
  }
  cloture(s,{gains:g,montre:true,vals,gagnants:[...gagnants]});
}
function cloture(s,b){
  s.bilan=b;s.tour=-1;
  const reste=s.stack.filter(x=>x>0).length;
  b.sortis=s.stack.map((x,j)=>j).filter(j=>s.dedans[j]&&!s.stack[j]);
  s.ordre=[...s.ordre,...b.sortis.map(j=>({j,place:reste+1}))];
  if(reste===1){s.phase='fin';s.gagne=s.stack.findIndex(x=>x>0);}else s.phase='bilan';
}
const aSuivre=s=>Math.min(s.stack[s.tour],Math.max(0,s.haut-s.mises[s.tour]));
/* Bornes d'une relance (mise totale), ou null si on ne peut pas relancer */
function bornes(s){
  const j=s.tour,max=s.mises[j]+s.stack[j];
  if(s.parle[j]||max<=s.haut||!s.stack.some((x,i)=>i!==j&&actif(s,i)))return null;
  return{min:Math.min(max,s.haut+s.relance),max};
}
function possible(s,x){
  if(s.phase==='bilan')return x==='n';
  if(s.phase!=='jeu')return false;
  if(x==='c')return true;
  if(x==='f')return aSuivre(s)>0;
  const b=bornes(s);
  return/^r\d+$/.test(x)&&!!b&&+x.slice(1)>=b.min&&+x.slice(1)<=b.max;
}
const copie=s=>({...s,stack:[...s.stack],mises:[...s.mises],tot:[...s.tot],agr:[...s.agr],parle:[...s.parle],dit:[...s.dit],plie:[...s.plie]});
function pas(s0,x,r){
  if(!possible(s0,x))return s0;
  const s=copie(s0),j=s.tour;s.ev={j,x};
  if(x==='n'){s.k++;s.don=suivantDe(s,s.don,i=>s.stack[i]>0);donne(s,r);return s;}
  s.parle[j]=true;
  if(x==='f'){s.plie[j]=true;s.dit[j]='Couché';}
  else if(x==='c'){const d=aSuivre(s);mise(s,j,d);s.dit[j]=!s.stack[j]?'Tapis':d?'Suit':'Parole';}
  else{
    const v=+x.slice(1),plus=v-s.haut;
    s.dit[j]=s.haut?'Relance':'Mise';mise(s,j,v-s.mises[j]);
    /* Une relance complète rouvre la parole à tous ; un petit tapis ne la rouvre pas */
    if(plus>=s.relance){s.relance=plus;s.parle=s.parle.map((_,i)=>i===j);}
    s.haut=v;s.agr[j]++;if(!s.stack[j])s.dit[j]='Tapis';
  }
  s.ev.av=copie(s);
  avancer(s,j);
  return s;
}

// ── Robots ── ils ne regardent que leurs cartes, le tapis et les mises
const force2=(a,b)=>{const x=a%13,y=b%13,h=Math.max(x,y),l=Math.min(x,y);return x===y?26+2*x:h*1.3+l*.8+((a/13|0)===(b/13|0)?2.5:0)+(h-l<4?2-(h-l)*.4:0);};
/* Chances de gagner ; un adversaire qui a relancé est supposé mieux servi */
function chances(s,j,essais){
  const moi=s.mains[j],vu=s.tapis.slice(0,s.board),adv=s.stack.map((_,i)=>i).filter(i=>i!==j&&!s.plie[i]);
  const pris=new Uint8Array(52);[...moi,...vu].forEach(c=>pris[c]=1);
  const p=[];for(let c=0;c<52;c++)if(!pris[c])p.push(c);
  let tot=0;
  for(let k=0;k<essais;k++){
    let n=p.length;const tire=()=>{const i=Math.floor(Math.random()*n--);const c=p[i];p[i]=p[n];p[n]=c;return c;};
    const mains=adv.map(i=>{
      let b=[tire(),tire()];
      for(let q=Math.min(2,s.agr[i]);q>0&&n>12;q--){
        const c=[tire(),tire()],f=z=>vu.length?valeur([...z,...vu]):force2(z[0],z[1]);
        if(f(c)>f(b))b=c;
      }
      return b;
    });
    const t=[...vu];while(t.length<5)t.push(tire());
    const v=valeur([...moi,...t]);let ex=1,ok=true;
    for(const m of mains){const w=valeur([...m,...t]);if(w>v){ok=false;break;}if(w===v)ex++;}
    if(ok)tot+=1/ex;
  }
  return tot/essais;
}
function ordi(s){
  const j=s.tour,n=s.plie.filter(x=>!x).length-1,d=aSuivre(s),pot=s.tot.reduce((a,b)=>a+b,0),e=chances(s,j,240),b=bornes(s),juste=1/(n+1),H=Math.random();
  const cote=d/(pot+d),tour=s.agr.reduce((a,x)=>a+x,0),bb=s.bb;
  const monte=q=>{
    let v=s.haut+Math.max(s.relance,(pot+d)*q);v=Math.round(v/5)*5;
    if(v-s.mises[j]>s.stack[j]*.65)v=b.max;
    return'r'+Math.max(b.min,Math.min(b.max,v));
  };
  if(s.stack[j]<=9*bb&&!s.board&&b&&e>Math.min(.62,juste*1.55))return'r'+b.max;
  if(!d){
    if(b&&(e>Math.min(.72,juste*1.45)&&H<.8||H<(n<3?.13:.05)))return monte(.4+Math.random()*.4);
    return'c';
  }
  if(b&&e>Math.min(.86,Math.max(.6,juste*1.8)+tour*.05)&&H<.8)return monte(.6+Math.random()*.5);
  if(b&&H<.025&&d<s.stack[j]*.15)return monte(.7);
  /* Plus la mise pèse dans son tapis, plus il lui faut de marge */
  return e>cote+.02+.09*(d/s.stack[j])?'c':'f';
}

const CACHE=new Map();
function lit(c,r){
  const k=[r.g,r.n,r.v,r.don||0].join()+'|';
  let i=c.lastIndexOf('.')+1,s;
  while(!(s=CACHE.get(k+c.slice(0,i)))&&i)i=i<2?0:c.lastIndexOf('.',i-2)+1;
  if(!s){s=depart(r);CACHE.set(k,s);}
  if(CACHE.size>2500)CACHE.clear();
  for(let f;(f=c.indexOf('.',i))>=0;i=f+1){s=pas(s,c.slice(i,f),r);CACHE.set(k+c.slice(0,f+1),s);}
  return s;
}
return{JETONS,blinde,valeur,nomMain,cinq,aSuivre,bornes,possible,lit,ordi,chances};
})();
if(typeof module!=='undefined')module.exports=Poker;
