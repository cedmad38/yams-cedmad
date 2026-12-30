/* Coinche : règles, enchères et adversaires du téléphone (aucun affichage ici).
   Après une modification, augmenter le ?v= dans coinche.html.
   Une carte est un nombre : couleur × 8 + rang. Couleurs : 0 pique, 1 cœur, 2 carreau, 3 trèfle ; 4 sans atout, 5 tout atout.
   La partie s'écrit deux signes à la fois : "P-" passe, "C-" coinche ou surcoinche, "a1" annonce (a = 80 … i = 160, k = capot, puis la couleur),
   "07" une carte, "G-" donne suivante. */
const Coinche=(()=>{
const RANGS=['7','8','9','10','V','D','R','A'];
/* Force et points de 7 8 9 10 V D R A */
const F_ATOUT=[0,1,6,4,7,2,3,5],F_NORMAL=[0,1,2,6,3,4,5,7];
const P_ATOUT=[0,0,14,10,20,3,4,11],P_NORMAL=[0,0,0,10,2,3,4,11],P_SA=[0,0,0,10,2,3,4,19],P_TA=[0,0,9,5,14,1,3,6];
const coul=c=>c>>3,rang=c=>c&7;
const estAtout=(c,t)=>t===5||coul(c)===t;
const force=(c,t)=>estAtout(c,t)?F_ATOUT[c&7]:F_NORMAL[c&7];
const pts=(c,t)=>t===5?P_TA[c&7]:t===4?P_SA[c&7]:(c>>3)===t?P_ATOUT[c&7]:P_NORMAL[c&7];
const VAL={a:80,b:90,c:100,d:110,e:120,f:130,g:140,h:150,i:160,k:250};
const signe=(v,s)=>(v===250?'k':String.fromCharCode(97+(v-80)/10))+s;

function alea(txt){
  let h=2166136261;for(const x of txt)h=Math.imul(h^x.charCodeAt(0),16777619);
  return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
function donne(g,k){
  const r=alea(g+'|'+k),p=Array.from({length:32},(_,i)=>i);r();r();
  for(let i=31;i>0;i--){const x=Math.floor(r()*(i+1));[p[i],p[x]]=[p[x],p[i]];}
  return[0,1,2,3].map(j=>p.slice(j*8,j*8+8));
}
/* Qui tient le pli : rang dans le pli */
function maitre(pli,t){
  let m=0;
  for(let i=1;i<pli.length;i++){
    const a=pli[i].c,b=pli[m].c;
    if(coul(a)===coul(b)?force(a,t)>force(b,t):t<4&&coul(a)===t)m=i;
  }
  return m;
}
/* Cartes permises : fournir, monter à l'atout, couper sauf si le partenaire est maître */
function permises(main,pli,t,j){
  if(!pli.length)return main;
  const d=coul(pli[0].c),m=main.filter(c=>coul(c)===d);
  if(m.length){
    if(!(t===5||d===t))return m;
    let f=-1;for(const x of pli)if(coul(x.c)===d)f=Math.max(f,force(x.c,t));
    const h=m.filter(c=>force(c,t)>f);return h.length?h:m;
  }
  if(t>3)return main;
  const a=main.filter(c=>coul(c)===t);
  if(!a.length||(pli[maitre(pli,t)].j-j+4)%4===2)return main;
  let f=-1;for(const x of pli)if(coul(x.c)===t)f=Math.max(f,force(x.c,t));
  const h=a.filter(c=>force(c,t)>f);return h.length?h:a;
}
const arrondi=p=>Math.floor((p+4)/10)*10;

// ── Déroulé ──
function nouvelleDonne(s,g){
  s.mains=donne(g,s.k);s.phase='ench';s.tour=(s.don+1)%4;s.ench=[];s.passes=0;s.contrat=null;s.pli=[];s.der=null;s.points=[0,0];s.nb=[0,0];s.belote=null;s.dits=0;s.bilan=null;s.joues=[];s.vides=[0,0,0,0];
}
function depart(r){const s={k:0,don:r.don||0,score:[0,0],hist:[],ev:null,gagne:null};nouvelleDonne(s,r.g);return s;}
function minimum(s){return s.contrat?s.contrat.v>=160?250:s.contrat.v+10:80;}
/* Ce que le joueur dont c'est le tour peut dire ou jouer */
function possible(s,x,r){
  if(s.phase==='bilan')return x==='G-';
  if(s.phase==='ench'||s.phase==='sur'){
    if(x==='P-')return true;
    if(x==='C-')return s.phase==='sur'?s.contrat.x===2:!!s.contrat&&(s.contrat.j-s.tour)%2!==0;
    const v=VAL[x[0]],c=+x[1];
    return s.phase==='ench'&&!!v&&c>=0&&c<=(r.sa?5:3)&&v>=minimum(s)&&!(s.contrat?.v===250);
  }
  return s.phase==='jeu'&&/^\d\d$/.test(x)&&permises(s.mains[s.tour],s.pli,s.contrat.s,s.tour).includes(+x);
}
function commence(s){
  s.phase='jeu';s.tour=(s.don+1)%4;
  const t=s.contrat.s;
  if(t<4)for(let j=0;j<4;j++)if(s.mains[j].includes(t*8+5)&&s.mains[j].includes(t*8+6))s.belote={j,n:0};
}
function compte(s,r){
  const{v,s:t,j,x}=s.contrat,a=j%2,d=1-a,p=[...s.points],bel=[0,0];
  if(s.belote)bel[s.belote.j%2]=20;
  /* Capot : les 162 points deviennent 250 */
  if(s.nb[a]===8)p[a]=250;else if(s.nb[d]===8)p[d]=250;
  const fait=v===250?s.nb[a]===8:p[a]+bel[a]>=v&&p[a]+bel[a]>p[d]+bel[d];
  const g=[0,0];
  if(x>1)g[fait?a:d]=160+v*x;
  else if(fait){g[a]=v+arrondi(p[a]);g[d]=arrondi(p[d]);}
  else g[d]=160+v;
  g[0]+=bel[0];g[1]+=bel[1];
  s.score=[s.score[0]+g[0],s.score[1]+g[1]];
  s.bilan={v,s:t,j,x,fait,p,bel,g,capot:s.nb[a]===8||s.nb[d]===8};s.hist=[...s.hist,s.bilan];
  const[m,n]=s.score;
  if(Math.max(m,n)>=r.obj&&m!==n){s.phase='fin';s.gagne=m>n?0:1;}else s.phase='bilan';
}
function pas(s0,x,r){
  if(!possible(s0,x,r))return s0;
  const s={...s0,mains:s0.mains.map(m=>[...m]),ench:[...s0.ench],pli:[...s0.pli],points:[...s0.points],nb:[...s0.nb],vides:[...s0.vides],contrat:s0.contrat&&{...s0.contrat},belote:s0.belote&&{...s0.belote}},j=s.tour;
  s.ev={j,x};
  if(x==='G-'){s.k++;s.don=(s.don+1)%4;nouvelleDonne(s,r.g);s.ev.donne=true;return s;}
  if(s.phase==='ench'){
    if(x==='P-')s.passes++;
    else if(x==='C-'){s.contrat.x=2;s.contrat.par=j;s.phase='sur';s.passes=0;}
    else{s.contrat={v:VAL[x[0]],s:+x[1],j,x:1};s.passes=0;}
    s.ench.push({j,x});s.tour=(j+1)%4;
    if(s.phase==='ench'){
      if(s.contrat&&s.passes===3)commence(s);
      else if(!s.contrat&&s.passes===4){s.k++;s.don=(s.don+1)%4;const e=s.ench;nouvelleDonne(s,r.g);s.ev.donne=true;s.ev.passe=e;}
    }
    return s;
  }
  if(s.phase==='sur'){
    /* Seule l'équipe du contrat peut surcoincher : les deux partenaires répondent */
    s.ench.push({j,x});
    if(x==='C-'){s.contrat.x=4;commence(s);}
    else if(++s.passes===2)commence(s);
    else s.tour=(j+2)%4;
    return s;
  }
  const c=+x,t=s.contrat.s;
  s.mains[j]=s.mains[j].filter(y=>y!==c);s.joues=[...s.joues,c];
  /* Ce qu'on apprend : il n'a plus la couleur demandée, ou plus d'atout */
  if(s.pli.length&&coul(c)!==coul(s.pli[0].c)){
    s.vides[j]|=1<<coul(s.pli[0].c);
    if(t<4&&coul(c)!==t&&(s.pli[maitre(s.pli,t)].j-j+4)%4!==2)s.vides[j]|=1<<t;
  }
  if(s.belote&&s.belote.j===j&&coul(c)===t&&(rang(c)===5||rang(c)===6)){s.belote.n++;s.ev.belote=s.belote.n;}
  s.pli.push({j,c});
  if(s.pli.length<4){s.tour=(j+1)%4;return s;}
  const g=s.pli[maitre(s.pli,t)].j;
  s.points[g%2]+=s.pli.reduce((a,y)=>a+pts(y.c,t),0);s.nb[g%2]++;
  s.der={l:s.pli,g};s.ev.pli=g;s.pli=[];s.tour=g;
  if(!s.mains[0].length&&!s.mains[1].length&&!s.mains[2].length&&!s.mains[3].length){s.points[g%2]+=10;compte(s,r);}
  return s;
}

// ── Le téléphone ── il ne regarde que sa main, les cartes jouées et les annonces
/* Joue une donne jusqu'au bout, simplement, pour estimer les points de chaque équipe */
function simple(main,pli,t,j,att,tombes){
  const l=permises(main,pli,t,j);if(l.length===1)return l[0];
  const bas=x=>x.reduce((a,b)=>{const p=pts(a,t)-pts(b,t)||(estAtout(a,t)?1:0)-(estAtout(b,t)?1:0)||force(a,t)-force(b,t);return p<=0?a:b;});
  if(!pli.length){
    if(t<4){
      const a=l.filter(c=>coul(c)===t);
      if(j%2===att&&a.length){let reste=8-a.length;for(let r=0;r<8;r++)if(tombes[t*8+r])reste--;
        if(reste>0){const h=a.reduce((x,y)=>force(x,t)>force(y,t)?x:y);let plus=false;for(let r=0;r<8;r++)if(!tombes[t*8+r]&&!a.includes(t*8+r)&&F_ATOUT[r]>force(h,t))plus=true;if(!plus)return h;if(a.length>3)return bas(a);}}
    }
    /* Une carte maîtresse, sinon une petite */
    for(const c of l){
      if(t<4&&coul(c)===t)continue;
      let m=true;for(let r=0;r<8&&m;r++){const x=(c&24)|r;if(x!==c&&!tombes[x]&&!main.includes(x)&&force(x,t)>force(c,t))m=false;}
      if(m)return c;
    }
    const n=l.filter(c=>t>3||coul(c)!==t);return bas(n.length?n:l);
  }
  const m=maitre(pli,t),ami=(pli[m].j-j+4)%4===2,d=pli.length===3;
  const gagne=c=>{const a=pli[m].c;return coul(c)===coul(a)?force(c,t)>force(a,t):t<4&&coul(c)===t;};
  if(ami&&(d||!l.some(gagne)||force(pli[m].c,t)>=6)){
    const n=l.filter(c=>!estAtout(c,t)||t===5),x=n.length?n:l;
    return x.reduce((a,b)=>pts(a,t)>=pts(b,t)?a:b);
  }
  const g=l.filter(gagne);
  if(g.length&&!ami){
    if(d){const h=g.reduce((a,b)=>pts(a,t)>=pts(b,t)?a:b);return estAtout(h,t)&&t<4&&coul(pli[0].c)!==t?bas(g):h;}
    const h=g.reduce((a,b)=>force(a,t)>=force(b,t)?a:b);
    if(estAtout(h,t)&&t<4)return bas(g);
    if(force(h,t)>=7)return h;
  }
  return bas(l);
}
function deroule(mains,pli,t,j,att,tombes,points,nb){
  pli=[...pli];
  for(;;){
    const m=mains[j];
    if(!m.length)break;
    const c=simple(m,pli,t,j,att,tombes);
    m.splice(m.indexOf(c),1);tombes[c]=1;pli.push({j,c});
    if(pli.length<4){j=(j+1)%4;continue;}
    const g=pli[maitre(pli,t)].j;let p=0;for(const x of pli)p+=pts(x.c,t);
    points[g%2]+=p;nb[g%2]++;pli=[];j=g;
    if(!mains[0].length&&!mains[1].length&&!mains[2].length&&!mains[3].length)points[g%2]+=10;
  }
}
/* Répartit au hasard les cartes qu'on ne voit pas, en respectant ce qu'on sait */
function imagine(s,j){
  const vues=new Set([...s.mains[j],...s.joues]),reste=[];
  for(let c=0;c<32;c++)if(!vues.has(c))reste.push(c);
  const n=s.mains.map(m=>m.length);
  for(let essai=0;essai<30;essai++){
    for(let i=reste.length-1;i>0;i--){const x=Math.floor(Math.random()*(i+1));[reste[i],reste[x]]=[reste[x],reste[i]];}
    const m=[[],[],[],[]];m[j]=[...s.mains[j]];
    /* D'abord les cartes que peu de joueurs peuvent avoir */
    const qui=c=>[0,1,2,3].filter(i=>i!==j&&(essai>24||!(s.vides[i]>>coul(c)&1)));
    let ok=true;
    for(const c of [...reste].sort((a,b)=>qui(a).length-qui(b).length)){
      const l=qui(c).filter(i=>m[i].length<n[i]);
      if(!l.length){ok=false;break;}
      let tot=0;for(const i of l)tot+=n[i]-m[i].length;
      let x=Math.random()*tot,k=0;while((x-=n[l[k]]-m[l[k]].length)>0&&k<l.length-1)k++;
      m[l[k]].push(c);
    }
    if(ok)return m;
  }
  const m=[[],[],[],[]];m[j]=[...s.mains[j]];let k=0;
  for(let i=0;i<4;i++)if(i!==j)while(m[i].length<n[i])m[i].push(reste[k++]);
  return m;
}
/* Points espérés par l'équipe de `att` si on joue à la couleur t, vu de la main de j */
function espoir(s,j,t,att,N){
  let tot=0;
  for(let k=0;k<N;k++){
    const m=imagine(s,j),p=[0,0],nb=[0,0];
    let b=0;if(t<4)for(let i=0;i<4;i++)if(i%2===att&&m[i].includes(t*8+5)&&m[i].includes(t*8+6))b=20;
    deroule(m,[],t,(s.don+1)%4,att,new Uint8Array(32),p,nb);
    tot+=(nb[att]===8?200:p[att])+b;
  }
  return tot/N;
}
function annonce(s,r){
  const j=s.tour,K=s.contrat;
  if(s.phase==='sur'){const e=espoir(s,j,K.s,j%2,60)+(K.j===j?0:14);return K.v<250&&e>K.v+45?'C-':'P-';}
  if(K&&K.v===250)return'P-';
  const ami=(K&&(K.j-j+4)%4===2),mini=minimum(s);
  /* Coincher : la défense semble tenir largement */
  if(K&&K.j%2!==j%2){const e=espoir(s,j,K.s,K.j%2,60)+18+(K.v-80)*.35;if(e<K.v-22)return'C-';}
  let mieux=null;
  for(let t=0;t<(r.sa?6:4);t++){
    let e=espoir(s,j,t,j%2,50);
    const dit=[...s.ench].reverse().find(x=>(x.j-j+4)%4===2&&VAL[x.x[0]]),contre=s.ench.some(x=>x.j%2!==j%2&&VAL[x.x[0]]);
    if(dit&&+dit.x[1]===t)e+=14+(VAL[dit.x[0]]-80)*.3;
    if(contre)e-=6;
    if(ami&&K.s!==t)e-=22;
    if(!mieux||e>mieux.e)mieux={t,e};
  }
  const max=Math.min(160,Math.floor((mieux.e-MARGE)/10)*10);
  if(max<mini||mini===250)return'P-';
  return signe(Math.max(mini,max-10),mieux.t);
}
let MARGE=6;
function carte(s){
  const j=s.tour,t=s.contrat.s,l=permises(s.mains[j],s.pli,t,j);
  if(l.length===1)return l[0];
  const a=s.contrat.j%2,moi=j%2,N=l.length>5?45:60,note=new Float64Array(l.length);
  const bel=[0,0];if(s.belote&&s.belote.n)bel[s.belote.j%2]=20;
  if(s.belote&&s.belote.j===j)bel[moi]=20;
  for(let k=0;k<N;k++){
    const m=imagine(s,j);
    l.forEach((c,i)=>{
      const x=m.map(y=>[...y]),p=[...s.points],nb=[...s.nb],tb=new Uint8Array(32);
      for(const y of s.joues)tb[y]=1;tb[c]=1;
      x[j].splice(x[j].indexOf(c),1);
      const pli=[...s.pli,{j,c}];let suiv=(j+1)%4,q=pli;
      if(pli.length===4){const g=pli[maitre(pli,t)].j;for(const y of pli)p[g%2]+=pts(y.c,t);nb[g%2]++;if(!x.some(y=>y.length))p[g%2]+=10;suiv=g;q=[];}
      deroule(x,q,t,suiv,a,tb,p,nb);
      const pa=p[a]+bel[a],fait=s.contrat.v===250?nb[a]===8:pa>=s.contrat.v&&pa>p[1-a]+bel[1-a];
      note[i]+=p[moi]-p[1-moi]+(fait===(a===moi)?180:-180)+(nb[moi]===8?90:nb[1-moi]===8?-90:0);
    });
  }
  let b=0;for(let i=1;i<l.length;i++)if(note[i]>note[b]+.01||(Math.abs(note[i]-note[b])<=.01&&pts(l[i],t)<pts(l[b],t)))b=i;
  return l[b];
}
function ordi(s,r){return s.phase==='jeu'?String(carte(s)).padStart(2,'0'):annonce(s,r);}

const CACHE=new Map();
function lit(c,r){
  const k=[r.g,r.obj,r.sa?1:0,r.don||0].join()+'|';
  let i=c.length-c.length%2,s;const max=i;
  while(!(s=CACHE.get(k+c.slice(0,i)))&&i)i-=2;
  if(!s){s=depart(r);CACHE.set(k,s);}
  if(CACHE.size>2500)CACHE.clear();
  for(;i<max;i+=2){s=pas(s,c.substr(i,2),r);CACHE.set(k+c.slice(0,i+2),s);}
  return s;
}
return{RANGS,VAL,coul,rang,force,pts,signe,donne,maitre,permises,minimum,possible,lit,ordi,estAtout,marge:m=>MARGE=m};
})();
if(typeof module!=='undefined')module.exports=Coinche;
