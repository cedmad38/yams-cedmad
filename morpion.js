/* Morpion : règles et téléphone (aucun affichage ici). Après une modification, augmenter le ?v= dans morpion.html.
   Trois jeux : c = classique (3 × 3, trois à la suite), s = sans fin (3 × 3, chacun garde ses 3 derniers signes), g = cinq à la suite (11 × 11).
   La partie s'écrit avec deux signes par coup : la case en base 36 ("00", "01"… ligne × largeur + colonne). */
const Morpion=(()=>{
const JEUX={c:{n:3,k:3},s:{n:3,k:3,garde:3,max:80},g:{n:11,k:5}};
for(const J of Object.values(JEUX)){
  J.lignes=[];J.passe=Array.from({length:J.n*J.n},()=>[]);
  for(let y=0;y<J.n;y++)for(let x=0;x<J.n;x++)for(const[a,b]of[[1,0],[0,1],[1,1],[1,-1]]){
    const u=x+a*(J.k-1),v=y+b*(J.k-1);if(u>=J.n||v>=J.n||v<0)continue;
    const l=Array.from({length:J.k},(_,i)=>(y+i*b)*J.n+x+i*a);
    l.forEach(c=>J.passe[c].push(J.lignes.length));J.lignes.push(l);
  }
}
const ecris=i=>i.toString(36).padStart(2,'0');
const aligne=(J,g,p)=>J.passe[p].map(i=>J.lignes[i]).filter(l=>l.every(q=>g[q]===g[p]));
/* g : -1 vide, 0 ou 1 ; pose : les signes encore là, du plus ancien au plus récent ; part : celui qui va disparaître au prochain coup */
function lit(c,t){
  const J=JEUX[t],g=Array(J.n*J.n).fill(-1);let pose=[],gagne=null,ligne=[],n=0;
  for(let i=0;i+2<=c.length;i+=2,n++){
    const p=parseInt(c.slice(i,i+2),36),j=n%2;
    if(J.garde){const m=pose.filter(q=>g[q]===j);if(m.length>=J.garde){g[m[0]]=-1;pose=pose.filter(q=>q!==m[0]);}}
    g[p]=j;pose.push(p);
    const l=aligne(J,g,p);if(l.length){gagne=j;ligne=[...new Set(l.flat())];}
  }
  const tour=n%2,fin=gagne!==null||n===(J.max||g.length),m=pose.filter(q=>g[q]===tour);
  return{g,pose,n,tour,gagne,ligne,fin,part:!fin&&J.garde&&m.length>=J.garde?m[0]:-1};
}

// ── Le téléphone ──
/* Petite grille : il regarde toutes les suites, jusqu'à une profondeur donnée */
function petit(s,t,prof){
  const J=JEUX[t],g=[...s.g],moi=s.tour;
  const files=[0,1].map(j=>s.pose.filter(p=>s.g[p]===j));
  const va=(j,n,p,a,b)=>{
    if(n===(J.max||9)||!p)return 0;
    let m=-99;
    for(let c=0;c<9;c++){
      if(g[c]>=0)continue;
      const f=files[j];let ote=-1;
      if(J.garde&&f.length>=J.garde){ote=f.shift();g[ote]=-1;}
      g[c]=j;f.push(c);
      const v=aligne(J,g,c).length?50+p:-va(1-j,n+1,p-1,-b,-a);
      f.pop();g[c]=-1;if(ote>=0){f.unshift(ote);g[ote]=j;}
      if(v>m)m=v;if(m>a)a=m;if(a>=b)break;
    }
    return m;
  };
  const l=[];
  for(let c=0;c<9;c++){
    if(g[c]>=0)continue;
    const f=files[moi];let ote=-1;
    if(J.garde&&f.length>=J.garde){ote=f.shift();g[ote]=-1;}
    g[c]=moi;f.push(c);
    l.push({c,v:aligne(J,g,c).length?50+prof:-va(1-moi,s.n+1,prof-1,-99,99)});
    f.pop();g[c]=-1;if(ote>=0){f.unshift(ote);g[ote]=moi;}
  }
  const m=Math.max(...l.map(x=>x.v)),b=l.filter(x=>x.v===m);return b[Math.floor(Math.random()*b.length)].c;
}
/* Grande grille : chaque fenêtre de cinq cases compte selon ses signes, pour attaquer et pour défendre */
const ATT=[1,12,140,1800,1e6],DEF=[0,9,110,1500,1e5],VAL=[0,1,12,130,1400,1e7];
function grand(s,prof,temps){
  const J=JEUX.g,g=[...s.g],n=[new Uint8Array(J.lignes.length),new Uint8Array(J.lignes.length)],fin=Date.now()+temps;
  g.forEach((j,p)=>{if(j>=0)J.passe[p].forEach(l=>n[j][l]++);});
  let note=0;const vl=l=>{const a=n[0][l],b=n[1][l];return a&&b?0:VAL[a]-VAL[b];};
  J.lignes.forEach((_,l)=>note+=vl(l));
  const interet=(p,j)=>{let v=0;for(const l of J.passe[p]){const a=n[j][l],b=n[1-j][l];if(!b)v+=ATT[a];if(!a)v+=DEF[b];}return v;};
  const joue=(p,j,d)=>{let g5=false;for(const l of J.passe[p]){note-=vl(l);n[j][l]+=d;note+=vl(l);if(n[j][l]===5)g5=true;}g[p]=d>0?j:-1;return g5;};
  const cand=(j,k)=>{const l=[];for(let p=0;p<g.length;p++)if(g[p]<0){const v=interet(p,j);if(v>12)l.push([v,p]);}l.sort((a,b)=>b[0]-a[0]);return l.slice(0,k);};
  if(!s.n)return 60;
  const c0=cand(s.tour,12);if(!c0.length)return g.indexOf(-1);
  if(prof<2){const m=c0[0][0],b=c0.filter(x=>x[0]>m*.97);return b[Math.floor(Math.random()*b.length)][1];}
  if(c0[0][0]>=1e5)return c0[0][1];
  const va=(j,p,a,b)=>{
    if(Date.now()>fin)throw 0;
    if(!p)return(j?-note:note)*1.0;
    const l=cand(j,8);if(!l.length)return 0;
    let m=-1e12;
    for(const[,c]of l){
      const w=joue(c,j,1);let v;try{v=w?1e9+p:-va(1-j,p-1,-b,-a);}finally{joue(c,j,-1);}
      if(v>m)m=v;if(m>a)a=m;if(a>=b)break;
    }
    return m;
  };
  let ordre=c0.map(x=>x[1]),mieux=ordre[0];
  try{for(let p=2;p<=prof;p+=2){
    let a=-1e12,b=ordre[0];
    for(const c of ordre){const w=joue(c,s.tour,1);let v;try{v=w?1e9+p:-va(1-s.tour,p-1,-1e12,-a);}finally{joue(c,s.tour,-1);}if(v>a){a=v;b=c;}}
    mieux=b;ordre=[b,...ordre.filter(x=>x!==b)];if(Math.abs(a)>=1e9)break;
  }}catch(e){if(e!==0)throw e;}
  return mieux;
}
function ordi(c,t,niv){
  const s=lit(c,t),libres=s.g.map((x,i)=>x<0?i:-1).filter(i=>i>=0),r=Math.random();
  if(t==='g'){
    if(niv==='facile'){const l=libres.filter(p=>s.pose.some(q=>Math.max(Math.abs(p%11-q%11),Math.abs((p/11|0)-(q/11|0)))===1));return r<.3&&l.length?l[Math.floor(Math.random()*l.length)]:grand(s,1,0);}
    return grand(s,niv==='moyen'?1:8,500);
  }
  if(niv==='facile'&&r<.5||niv==='moyen'&&r<.12)return libres[Math.floor(Math.random()*libres.length)];
  return petit(s,t,t==='c'?(niv==='facile'?2:9):niv==='facile'?1:niv==='moyen'?4:9);
}
return{JEUX,ecris,lit,ordi};
})();
if(typeof module!=='undefined')module.exports=Morpion;
