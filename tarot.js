/* Tarot : règles, enchères et adversaires du téléphone (aucun affichage ici).
   Après une modification, augmenter le ?v= dans tarot.html.
   Une carte est un nombre : 0-55 = couleur × 14 + rang (0 = as … 9 = dix, 10 valet, 11 cavalier, 12 dame, 13 roi),
   56-76 = atouts 1 à 21, 77 = l'Excuse. Couleurs : 0 pique, 1 cœur, 2 carreau, 3 trèfle, 4 atout, 5 Excuse.
   La partie s'écrit coup par coup, chacun suivi d'un point : "-" passe, "b1" à "b4" petite, garde, garde sans, garde contre,
   "r12" appelle cette carte, "e3-4-5" écart, "g" montre une poignée, "17" une carte, "n" donne suivante.
   Les points sont comptés en demi-points : 182 au total, pour 91. */
const Tarot=(()=>{
const PETIT=56,VINGT=76,EXC=77;
const RANGS=['1','2','3','4','5','6','7','8','9','10','V','C','D','R'];
const MULT=[0,1,2,4,6],BESOIN=[56,51,41,36],POIGNEES={3:[13,15,18],4:[10,13,15],5:[8,10,13]},PRIME=[0,20,30,40];
const coul=c=>c<56?(c/14|0):c<77?4:5,rang=c=>c<56?c%14:c-55;
const bout=c=>c===PETIT||c===VINGT||c===EXC;
const pts=c=>c>55?(bout(c)?9:1):c%14>9?(c%14-10)*2+3:1;
const atouts=m=>m.filter(c=>c>55);

function alea(txt){
  let h=2166136261;for(const x of txt)h=Math.imul(h^x.charCodeAt(0),16777619);
  return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
const taille=n=>({3:24,4:18,5:15})[n];
/* Petit sec (seul atout, sans l'Excuse) : la donne est annulée, on redistribue */
function donne(g,k,n){
  const r=alea(g+'|'+k),w=taille(n);r();r();
  for(;;){
    const p=Array.from({length:78},(_,i)=>i);
    for(let i=77;i>0;i--){const x=Math.floor(r()*(i+1));[p[i],p[x]]=[p[x],p[i]];}
    const mains=Array.from({length:n},(_,j)=>p.slice(j*w,j*w+w));
    if(!mains.some(m=>m.includes(PETIT)&&atouts(m).length===1))return{mains,chien:p.slice(n*w)};
  }
}
/* Couleur demandée : l'Excuse ne compte pas */
const demande=pli=>{for(const x of pli)if(x.c!==EXC)return coul(x.c);return-1;};
/* Qui tient le pli : rang dans le pli */
function maitre(pli){
  let m=-1;
  for(let i=0;i<pli.length;i++){
    const c=pli[i].c;if(c===EXC)continue;
    if(m<0){m=i;continue;}
    const b=pli[m].c;if(coul(c)===coul(b)?c>b:coul(c)===4)m=i;
  }
  return m<0?0:m;
}
/* Cartes permises : fournir, sinon couper, toujours monter à l'atout. `interdit` : couleur du roi appelé, à la première entame */
function permises(main,pli,interdit=-1,appel=-1){
  const d=demande(pli);
  if(d<0){
    if(interdit<0||pli.length)return main;
    const l=main.filter(c=>coul(c)!==interdit||c===appel);return l.length?l:main;
  }
  let l=d<4?main.filter(c=>coul(c)===d):[];
  if(!l.length){
    l=main.filter(c=>coul(c)===4);
    let f=-1;for(const x of pli)if(coul(x.c)===4&&x.c>f)f=x.c;
    const h=l.filter(c=>c>f);if(h.length)l=h;
  }
  if(!l.length)return main;
  return main.includes(EXC)?[...l,EXC]:l;
}
/* À l'écart : ni roi, ni bout, ni carte appelée ; des atouts seulement si on ne peut pas faire autrement */
function ecartables(main,n,appel=-1){
  const l=main.filter(c=>c<56&&c%14!==13&&c!==appel);
  return{libres:l,atouts:l.length<n?main.filter(c=>c>55&&!bout(c)):[],manque:Math.max(0,n-l.length)};
}
function bonEcart(main,l,n,appel){
  if(l.length!==n||new Set(l).size!==n||!l.every(c=>main.includes(c)))return false;
  const e=ecartables(main,n,appel),a=l.filter(c=>c>55);
  return a.length===e.manque&&l.every(c=>c>55?e.atouts.includes(c):e.libres.includes(c));
}
/* À cinq : un roi ; une dame seulement avec les quatre rois en main, et ainsi de suite */
function appelables(main){
  for(let r=13;r>9;r--){const l=[0,1,2,3].map(s=>s*14+r);if(!l.every(c=>main.includes(c)))return l;}
  return[13,27,41,55];
}
const niveau=(n,a)=>POIGNEES[n].filter(x=>a>=x).length;

// ── Déroulé ──
function nouvelleDonne(s,r){
  const d=donne(r.g,s.k,r.n);
  s.mains=d.mains;s.chien=d.chien;s.phase='ench';s.tour=(s.don+1)%r.n;s.ench=[];s.pren=null;s.appel=-1;s.ami=-1;s.connu=false;s.ecart=[];s.pli=[];s.der=null;
  s.att=0;s.bouts=0;s.nb=[0,0];s.poig=[];s.excuse=null;s.tas=[];s.auBout=null;s.avant=null;s.joues=[];s.vides=Array(r.n).fill(0);s.max=Array(r.n).fill(99);s.bilan=null;
}
function depart(r){const s={k:0,num:0,don:r.don||0,score:Array(r.n).fill(0),ev:null,gagne:null};nouvelleDonne(s,r);return s;}
const camp=(s,j)=>j===s.pren.j||j===s.ami?0:1;
/* Première entame à cinq : pas la couleur du roi appelé, sauf ce roi */
const interdit=s=>s.appel>=0&&!s.nb[0]&&!s.nb[1]?coul(s.appel):-1;
const legales=s=>permises(s.mains[s.tour],s.pli,interdit(s),s.appel);
const nbEcart=n=>n===5?3:6;
const peutPoignee=(s,n)=>s.phase==='jeu'&&!s.nb[0]&&!s.nb[1]&&!s.poig.some(p=>p.j===s.tour)?niveau(n,atouts(s.mains[s.tour]).length):0;
function possible(s,x,r){
  if(s.phase==='bilan')return x==='n';
  if(s.phase==='ench')return x==='-'||/^b[1-4]$/.test(x)&&+x[1]>(s.pren?s.pren.v:0);
  if(s.phase==='appel')return/^r\d+$/.test(x)&&appelables(s.mains[s.tour]).includes(+x.slice(1));
  if(s.phase==='ecart')return/^e\d+(-\d+)*$/.test(x)&&bonEcart(s.mains[s.tour],x.slice(1).split('-').map(Number),nbEcart(r.n),s.appel);
  if(s.phase!=='jeu')return false;
  if(x==='g')return peutPoignee(s,r.n)>0;
  return/^\d+$/.test(x)&&legales(s).includes(+x);
}
/* Le chien : montré et ramassé pour une petite ou une garde, sinon il reste fermé */
function ouvreChien(s,r){
  if(s.pren.v<3){s.mains[s.pren.j].push(...s.chien);s.phase='ecart';s.tour=s.pren.j;}
  else{if(s.pren.v===3)compteAtt(s,s.chien);commence(s,r);}
}
function compteAtt(s,l){for(const c of l){s.att+=pts(c);if(bout(c))s.bouts++;}}
function commence(s,r){
  s.phase='jeu';s.tour=(s.don+1)%r.n;
  if(s.appel>=0){const j=s.mains.findIndex(m=>m.includes(s.appel));s.ami=j===s.pren.j?-1:j;}
}
/* Marque de la donne : ce que vaut le contrat pour chaque défenseur */
function valeur(att,bouts,v,aBout,prime,tout){
  const p=att/2,b=BESOIN[bouts],fait=p>=b,d=Math.ceil(Math.abs(p-b)),g=fait?1:-1;
  return{p,b,fait,d,base:g*(25+d)*MULT[v],bout:aBout*10*MULT[v],prime:g*prime,chelem:tout*200};
}
function compte(s,r){
  /* L'Excuse reste à son camp contre une petite carte ; un camp sans aucun pli n'a rien à donner et la perd */
  if(s.excuse){
    const{camp:a,de}=s.excuse,troc=s.nb[a]>0||(a===0&&s.pren.v<4),att=a===de||troc?a===0:a!==0;
    if(att){s.bouts++;s.att+=a===de||!troc?9:8;}else if(a===1&&troc&&de===0)s.att+=1;
  }
  const tout=s.nb[1]===0?1:s.nb[0]===0?-1:0;
  const e=valeur(s.att,s.bouts,s.pren.v,s.auBout===null?0:s.auBout===0?1:-1,s.poig.reduce((a,p)=>a+PRIME[p.k],0),tout);
  const t=e.base+e.bout+e.prime+e.chelem,g=Array(r.n).fill(-t);
  g[s.pren.j]=t*(r.n-1);if(s.ami>=0){g[s.ami]=t;g[s.pren.j]=t*2;}
  s.score=s.score.map((x,j)=>x+g[j]);s.num++;
  s.bilan={...e,v:s.pren.v,j:s.pren.j,ami:s.ami,bouts:s.bouts,tout,t,g};s.connu=true;
  const m=Math.max(...s.score);
  if(s.num>=r.nd&&s.score.filter(x=>x===m).length===1){s.phase='fin';s.gagne=s.score.indexOf(m);}else s.phase='bilan';
}
function pas(s0,x,r){
  if(!possible(s0,x,r))return s0;
  const n=r.n,s={...s0,mains:s0.mains.map(m=>[...m]),ench:[...s0.ench],pli:[...s0.pli],nb:[...s0.nb],vides:[...s0.vides],max:[...s0.max],poig:[...s0.poig]},j=s.tour;
  s.ev={j,x};
  if(x==='n'){s.k++;s.don=(s.don+1)%n;nouvelleDonne(s,r);return s;}
  if(s.phase==='ench'){
    s.ench.push({j,v:x==='-'?0:+x[1]});if(x!=='-')s.pren={j,v:+x[1]};
    s.tour=(j+1)%n;
    if(s.ench.length<n&&s.pren?.v!==4)return s;
    if(!s.pren){const e=s.ench;s.k++;s.don=(s.don+1)%n;nouvelleDonne(s,r);s.ev.passe=e;return s;}
    s.ev.pris=true;s.tour=s.pren.j;
    if(n===5)s.phase='appel';else ouvreChien(s,r);
    return s;
  }
  if(s.phase==='appel'){s.appel=+x.slice(1);ouvreChien(s,r);return s;}
  if(s.phase==='ecart'){
    s.ecart=x.slice(1).split('-').map(Number);s.mains[j]=s.mains[j].filter(c=>!s.ecart.includes(c));
    s.ev.montre=s.ecart.filter(c=>c>55);compteAtt(s,s.ecart);commence(s,r);return s;
  }
  if(x==='g'){
    /* On cache d'abord ses meilleurs secrets : l'Excuse, le Petit, puis les plus gros */
    const k=peutPoignee(s,n),l=atouts(s.mains[j]).sort((a,b)=>b-a),o=[...l.filter(c=>c===EXC),...l.filter(c=>c===PETIT),...l.filter(c=>c!==EXC&&c!==PETIT)];
    s.poig.push({j,k,l:o.slice(o.length-POIGNEES[n][k-1]).sort((a,b)=>a-b)});return s;
  }
  const c=+x,d=demande(s.pli);
  s.mains[j]=s.mains[j].filter(y=>y!==c);s.joues=[...s.joues,c];
  if(c===s.appel){s.connu=true;s.ev.roi=true;}
  /* Ce qu'on apprend : il n'a plus la couleur, plus d'atout, ou pas plus haut */
  if(d>=0&&c!==EXC){
    if(coul(c)!==d){s.vides[j]|=1<<d;if(d<4&&coul(c)!==4)s.vides[j]|=16;}
    if(coul(c)===4){let f=-1;for(const y of s.pli)if(coul(y.c)===4&&y.c>f)f=y.c;if(f>c)s.max[j]=Math.min(s.max[j],f);}
  }
  s.pli.push({j,c});
  if(s.pli.length<n){s.tour=(j+1)%n;return s;}
  const fini=!s.mains[j].length,ex=s.pli.find(y=>y.c===EXC);
  let g=s.pli[maitre(s.pli)].j;
  /* Excuse au dernier pli : perdue, sauf pour un camp qui a déjà tout gagné */
  if(ex&&fini&&!s.nb[1-camp(s,ex.j)])g=ex.j;
  const w=camp(s,g);let p=0;
  for(const y of s.pli){
    if(y.c===EXC&&!fini){s.excuse={camp:camp(s,ex.j),de:w,j:ex.j,g};continue;}
    p+=pts(y.c);if(w===0&&bout(y.c))s.bouts++;
  }
  if(w===0)s.att+=p;
  s.tas=[...s.tas,{g,l:s.pli.map(y=>y.c).filter(c=>c!==EXC||fini)}];
  s.nb[w]++;
  if(s.pli.some(y=>y.c===PETIT))s.avant={k:s.nb[0]+s.nb[1],w};
  if(fini&&s.avant&&(s.avant.k===s.nb[0]+s.nb[1]||(ex&&g===ex.j&&s.avant.k===s.nb[0]+s.nb[1]-1)))s.auBout=s.avant.w;
  s.der={l:s.pli,g};s.ev.pli=g;s.pli=[];s.tour=g;
  if(fini)compte(s,r);
  return s;
}

// ── Le téléphone ── il ne regarde que sa main, les cartes jouées, le chien montré, les poignées et les annonces
/* Carte jouée simplement, pour dérouler vite une donne jusqu'au bout. `vus` : cartes déjà tombées ; `A` : camp de chacun */
const grosse=l=>l.reduce((a,b)=>pts(b)>pts(a)||pts(b)===pts(a)&&b<a?b:a),petite=l=>l.reduce((a,b)=>cout(b)<cout(a)||cout(b)===cout(a)&&b<a?b:a);
const cout=c=>bout(c)?60:c>55?8:pts(c);
function simple(main,pli,j,A,n,vus,x,appel){
  let l=permises(main,pli,x,appel);if(l.length===1)return l[0];
  if(l[l.length-1]===EXC||l.includes(EXC)){if(main.length<=2)return EXC;l=l.filter(c=>c!==EXC);if(l.length===1&&!(pts(l[0])>4&&pli.length))return l[0];}
  if(!pli.length||demande(pli)<0&&pli.length===1){
    /* Entame : un roi quand la couleur est fraîche, sinon une petite de sa couleur longue */
    const nb=[0,0,0,0,0];for(const c of l)nb[coul(c)]++;
    if(A[j]===0&&nb[4]>5){const t=l.filter(c=>c>55&&c!==PETIT);let h=0;for(const c of t)if(c>h)h=c;let plus=false;for(let c=h+1;c<=VINGT;c++)if(!vus[c])plus=true;if(!plus)return h;}
    for(const c of l)if(c<56&&c%14===13){let t=0;for(let k=c-13;k<c;k++)t+=vus[k];if(t<n&&nb[coul(c)]<7)return c;}
    let b=-1;for(let q=0;q<4;q++)if(nb[q]&&(b<0||nb[q]>nb[b]))b=q;
    if(b<0){const t=l.filter(c=>c!==PETIT);return Math.min(...(t.length?t:l));}
    return petite(l.filter(c=>coul(c)===b));
  }
  const d=demande(pli),m=pli[maitre(pli)],ami=A[m.j]===A[j],der=pli.length===n-1,a=m.c;
  const gagne=c=>coul(c)===coul(a)?c>a:coul(c)===4;
  const sur=der||a>55&&a>70||a<56&&a%14===13&&pli.length>=n-2;
  if(ami&&sur){if(l.includes(PETIT)&&!gagne(PETIT)&&der)return PETIT;const q=l.filter(c=>c<56);return q.length?grosse(q):petite(l);}
  const g=l.filter(gagne);
  if(g.length){
    if(der){if(g.includes(PETIT))return PETIT;const q=g.filter(c=>c<56);return q.length?grosse(q):petite(g);}
    if(g[0]>55||g[g.length-1]>55){const t=g.filter(c=>c!==PETIT);return t.length?Math.min(...t):PETIT;}
    const roi=g.find(c=>c%14===13);if(roi!==undefined){let t=0;for(let k=roi-13;k<roi;k++)t+=vus[k];if(t<n+2)return roi;}
  }
  /* Rien à gagner : l'Excuse sauve une belle carte, sinon la plus petite */
  const p=petite(l);return pts(p)>4&&main.includes(EXC)&&d>=0?EXC:p;
}
/* Finit la donne ; o = {att, bouts, nb, exc, petit} est rempli au passage */
function deroule(mains,pli,j,A,n,vus,o,x,appel){
  pli=[...pli];
  for(;;){
    const m=mains[j];if(!m.length)return;
    const c=simple(m,pli,j,A,n,vus,x,appel);
    m.splice(m.indexOf(c),1);vus[c]=1;pli.push({j,c});
    if(pli.length<n){j=(j+1)%n;continue;}
    j=ferme(pli,mains,A,o);pli=[];x=-1;
  }
}
function ferme(pli,mains,A,o){
  const fini=!mains.some(m=>m.length),ex=pli.find(y=>y.c===EXC);
  let g=pli[maitre(pli)].j;if(ex&&fini&&!o.nb[1-A[ex.j]])g=ex.j;
  const w=A[g];
  for(const y of pli){if(y.c===EXC&&!fini){o.exc=[A[y.j],w];continue;}if(w===0){o.att+=pts(y.c);if(bout(y.c))o.bouts++;}}
  o.nb[w]++;if(fini&&pli.some(y=>y.c===PETIT))o.petit=w===0?1:-1;
  return g;
}
/* Gain du preneur pour chaque défenseur */
function gain(o,v,prime){
  let{att,bouts}=o;
  if(o.exc){const[a,de]=o.exc,t=o.nb[a]>0||a===0&&v<4;if(a===de||t?a===0:a!==0){bouts++;att+=a===de||!t?9:8;}else if(a===1&&t&&de===0)att++;}
  const e=valeur(att,bouts,v,o.petit||0,prime||0,!o.nb[1]?1:!o.nb[0]?-1:0);
  return e.base+e.bout+e.prime+e.chelem;
}
const melange=l=>{for(let i=l.length-1;i>0;i--){const x=Math.floor(Math.random()*(i+1));[l[i],l[x]]=[l[x],l[i]];}return l;};
/* Répartit au hasard les cartes qu'on ne voit pas, en respectant ce qu'on sait ; la dernière case est le talon caché (écart ou chien) */
function imagine(s,j,n){
  const p=s.pren?.j,vu=s.pren&&s.pren.v<3&&s.phase!=='ench'&&s.phase!=='appel',moiP=j===p;
  const connues=new Set([...s.mains[j],...s.joues]),m=Array.from({length:n+1},()=>[]);m[j]=[...s.mains[j]];
  const cap=s.mains.map(x=>x.length);cap.push(s.phase==='jeu'?nbEcart(n):s.chien.length);
  if(moiP&&s.phase==='jeu'&&vu){for(const c of s.ecart){connues.add(c);m[n].push(c);}}
  for(const q of s.poig)if(q.j!==j)for(const c of q.l)if(!connues.has(c)){connues.add(c);m[q.j].push(c);}
  if(vu&&!moiP)for(const c of s.chien)if(!connues.has(c)){
    const d=c>55||c%14===13||c===s.appel?p:Math.random()<.6&&m[n].length<cap[n]?n:p;
    if(m[d].length<cap[d]){connues.add(c);m[d].push(c);}
  }
  const reste=[];for(let c=0;c<78;c++)if(!connues.has(c))reste.push(c);
  const fixe=m.map(x=>x.length);
  for(let essai=0;essai<12;essai++){
    for(let i=0;i<=n;i++)m[i].length=fixe[i];
    melange(reste);const libre=essai>9;
    const peut=(i,c)=>i===n?!(vu&&(c>55||c%14===13||c===s.appel))||libre:libre||!(s.vides[i]>>coul(c)&1)&&!(coul(c)===4&&c>s.max[i]);
    const qui=reste.map(c=>{const l=[];for(let i=0;i<=n;i++)if(i!==j&&cap[i]>fixe[i]&&peut(i,c))l.push(i);return[c,l];}).sort((a,b)=>a[1].length-b[1].length);
    let ok=true;
    for(const[c,l0]of qui){
      let tot=0;for(const i of l0)tot+=Math.max(0,cap[i]-m[i].length);
      if(!tot){ok=false;break;}
      let x=Math.random()*tot,k=0;for(;k<l0.length-1;k++){x-=Math.max(0,cap[l0[k]]-m[l0[k]].length);if(x<0)break;}
      while(m[l0[k]].length>=cap[l0[k]])k=(k+1)%l0.length;
      m[l0[k]].push(c);
    }
    if(ok)return m;
  }
  /* Impossible à concilier : au plus simple */
  for(let i=0;i<=n;i++)m[i].length=fixe[i];
  let k=0;for(let i=0;i<=n;i++)if(i!==j)while(m[i].length<cap[i]&&k<reste.length)m[i].push(reste[k++]);
  return m;
}
/* Écart : créer des couleurs vides, puis sauver dames et cavaliers mal gardés */
function choixEcart(main,n,appel){
  const e=ecartables(main,n,appel);
  if(e.manque)return[...e.libres,...e.atouts.sort((a,b)=>a-b).slice(0,e.manque)];
  const par=[0,1,2,3].map(q=>e.libres.filter(c=>coul(c)===q)),roi=[0,1,2,3].map(q=>main.includes(q*14+13)),long=[0,1,2,3].map(q=>main.filter(c=>coul(c)===q).length);
  let top=null;
  for(let b=0;b<16;b++){
    const pris=[];for(let q=0;q<4;q++)if(b>>q&1)pris.push(...par[q]);
    if(pris.length>n)continue;
    let note=0;for(let q=0;q<4;q++)if(b>>q&1&&par[q].length)note+=par[q].length===long[q]?7:3;
    const suite=e.libres.filter(c=>!pris.includes(c)).sort((a,b)=>{const f=c=>pts(c)*(roi[coul(c)]?.3:1)*(long[coul(c)]>5?.6:1)-(roi[coul(c)]?.4:0)-c%14*.01;return f(b)-f(a);});
    pris.push(...suite.slice(0,n-pris.length));
    for(const c of pris)note+=pts(c)*(roi[coul(c)]?.35:1);
    if(!top||note>top.note)top={note,pris};
  }
  return top.pris;
}
/* Quel roi appeler : une couleur où l'on a déjà de quoi suivre */
function choixAppel(main){
  const v=c=>{const l=main.filter(x=>coul(x)===coul(c));return l.reduce((a,x)=>a+pts(x),0)+(main.includes(c)?-20:0)-(l.length?0:4)-(l.length>5?5:0);};
  return appelables(main).reduce((a,b)=>v(b)>v(a)?b:a);
}
/* Ce que rapporterait en moyenne chaque contrat avec cette main */
function espoirs(s,j,r,N,vs){
  const n=r.n,tot={};for(const v of vs)tot[v]=0;
  for(let k=0;k<N;k++){
    const m=imagine(s,j,n),chien=m[n];
    for(const v of vs){
      const x=m.slice(0,n).map(y=>[...y]),A=Array(n).fill(1),o={att:0,bouts:0,nb:[0,0],exc:null,petit:0};A[j]=0;
      let appel=-1;if(n===5){appel=choixAppel(x[j]);const i=x.findIndex(y=>y.includes(appel));if(i>=0)A[i]=0;}
      if(v<3){x[j].push(...chien);const e=choixEcart(x[j],chien.length,appel);x[j]=x[j].filter(c=>!e.includes(c));for(const c of e){o.att+=pts(c);}if(n===5&&x[j].includes(appel)){A.fill(1);A[j]=0;}}
      else if(v===3)for(const c of chien){o.att+=pts(c);if(bout(c))o.bouts++;}
      deroule(x,[],(s.don+1)%n,A,n,new Uint8Array(78),o,appel>=0?coul(appel):-1,appel);
      tot[v]+=gain(o,v,0);
    }
  }
  for(const v of vs)tot[v]/=N;
  return tot;
}
const SEUIL={petite:-6,garde:14,sans:75,contre:200};
function annonce(s,r){
  const j=s.tour,deja=s.pren?s.pren.v:0,e=espoirs(s,j,r,24,[1]);
  if(e[1]<SEUIL.petite)return'-';
  /* Un contrat se juge à la petite ; les plus hauts sont estimés à part quand la main est très forte */
  let v=e[1]>=SEUIL.garde?2:1;
  if(e[1]>45){const h=espoirs(s,j,r,24,[3,4]);if(h[3]>SEUIL.sans&&h[3]>e[1]*2)v=3;if(h[4]>SEUIL.contre&&h[4]>h[3])v=4;}
  return v>deja?'b'+v:'-';
}
let TEMPS=140;
function carte(s,r){
  const n=r.n,j=s.tour,main=s.mains[j],l=legales(s);
  if(l.length===1)return l[0];
  if(main.length===2&&main.includes(EXC)&&l.includes(EXC)&&s.nb[1-camp(s,j)])return EXC;
  /* Deux cartes voisines de même valeur se jouent pareil : une seule est étudiée */
  const vus=new Uint8Array(78);for(const c of s.joues)vus[c]=1;
  const cand=l.filter(c=>{if(c===EXC||c===PETIT)return true;for(let k=c-1;k>=0&&coul(k)===coul(c)&&k!==PETIT;k--){if(vus[k])continue;return!(l.includes(k)&&pts(k)===pts(c));}return true;});
  if(cand.length===1)return cand[0];
  const note=new Float64Array(cand.length),v=s.pren.v,prime=s.poig.reduce((a,p)=>a+PRIME[p.k],0),fin=Date.now()+TEMPS,x0=interdit(s);
  /* Le chien d'une garde sans se compte à la fin : on ne le connaît pas */
  for(let k=0;k<200&&(k<8||Date.now()<fin);k++){
    const m=imagine(s,j,n),A=Array(n).fill(1),o0={att:0,bouts:0,nb:[...s.nb],exc:s.excuse?[s.excuse.camp,s.excuse.de]:null,petit:0};
    A[s.pren.j]=0;
    if(s.appel>=0){const i=s.connu?s.ami:m.findIndex((y,i)=>i<n&&y.includes(s.appel));if(i>=0)A[i]=0;}
    for(const t of s.tas){const w=A[t.g];if(w===0)for(const c of t.l){o0.att+=pts(c);if(bout(c))o0.bouts++;}}
    if(!s.connu&&s.appel>=0){o0.nb=[0,0];for(const t of s.tas)o0.nb[A[t.g]]++;if(s.excuse)o0.exc=[A[s.excuse.j],A[s.excuse.g]];}
    if(v<4)for(const c of m[n]){o0.att+=pts(c);if(bout(c))o0.bouts++;}
    cand.forEach((c,i)=>{
      const x=m.slice(0,n).map(y=>[...y]),o={...o0,nb:[...o0.nb]},vb=vus.slice();
      x[j].splice(x[j].indexOf(c),1);vb[c]=1;
      let pli=[...s.pli,{j,c}],q=(j+1)%n,y=x0;
      if(pli.length===n){q=ferme(pli,x,A,o);pli=[];y=-1;}
      deroule(x,pli,q,A,n,vb,o,y,s.appel);
      note[i]+=gain(o,v,prime)*(A[j]===0?1:-1);
    });
  }
  let b=0;for(let i=1;i<cand.length;i++)if(note[i]>note[b]+.01)b=i;
  return cand[b];
}
function ordi(s,r){
  const m=s.mains[s.tour];
  if(s.phase==='ench')return annonce(s,r);
  if(s.phase==='appel')return'r'+choixAppel(m);
  if(s.phase==='ecart')return'e'+choixEcart(m,nbEcart(r.n),s.appel).join('-');
  /* Une poignée se montre si le camp a de bonnes chances de gagner : le preneur, surtout */
  if(peutPoignee(s,r.n)&&(s.tour===s.pren.j||peutPoignee(s,r.n)>1))return'g';
  return String(carte(s,r));
}

const CACHE=new Map();
function lit(c,r){
  const k=[r.g,r.n,r.nd,r.don||0].join()+'|',max=c.lastIndexOf('.')+1;
  let i=max,s;
  while(!(s=CACHE.get(k+c.slice(0,i)))&&i)i=c.lastIndexOf('.',i-2)+1;
  if(!s){s=depart(r);CACHE.set(k,s);}
  if(CACHE.size>2500)CACHE.clear();
  while(i<max){const f=c.indexOf('.',i);s=pas(s,c.slice(i,f),r);i=f+1;CACHE.set(k+c.slice(0,i),s);}
  return s;
}
return{RANGS,PETIT,VINGT,EXC,coul,rang,bout,pts,donne,maitre,permises,legales,ecartables,bonEcart,appelables,peutPoignee,niveau,valeur,possible,camp,demande,interdit,nbEcart,lit,pas,depart,ordi,choixEcart,choixAppel,espoirs,SEUIL,temps:t=>TEMPS=t,atouts,POIGNEES,PRIME,MULT,BESOIN};
})();
if(typeof module!=='undefined')module.exports=Tarot;
