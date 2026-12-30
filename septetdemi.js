/* Sept et demi : règles et robots (aucun affichage ici). Après une modification, augmenter le ?v= dans septetdemi.html.
   Une carte = 0 à 39 comme à la scopa. Les cartes 1 à 7 valent leur chiffre, les figures ½ ; le roi de deniers est la matta : ½ ou n'importe quel nombre de 1 à 7.
   On compte en demis : 15 = sept et demi. Chacun tient la banque à son tour, r.t fois ; le plus riche gagne, avec une donne de plus tant qu'il y a égalité en tête.
   La partie s'écrit avec deux signes par coup : mise "20" = le joueur 2 pose la mise de rang 0, "c-" une carte, "s-" je reste, "G-" donne suivante.
   r = {g graine, n joueurs, don premier banquier, t tours de banque chacun, dep jetons au départ} */
const Sept=(()=>{
const MATTA=9,MISES=[5,10,20,50,100];
const val=c=>c%10>6?1:(c%10+1)*2;
function alea(txt){
  let h=2166136261;for(const x of txt)h=Math.imul(h^x.charCodeAt(0),16777619);
  return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
function melange(txt){const r=alea(txt),p=Array.from({length:40},(_,i)=>i);r();r();for(let i=39;i>0;i--){const x=Math.floor(r()*(i+1));[p[i],p[x]]=[p[x],p[i]];}return p;}
/* Le meilleur total : la matta prend la valeur qui arrange le mieux */
function total(m){
  const t=m.filter(c=>c!==MATTA).reduce((a,c)=>a+val(c),0);
  if(!m.includes(MATTA))return t;
  let b=t+1;for(let v=2;v<=14;v+=2)if(t+v<=15&&t+v>b)b=t+v;return b;
}
const royal=m=>m.length===2&&total(m)===15;
const donnes=r=>r.n*r.t;
/* Les mises possibles : on ne mise jamais plus que ses jetons ; à sec, on joue la plus petite mise à crédit */
const mises=j=>{const l=MISES.map((v,i)=>[v,i]).filter(([v])=>v<=j);return l.length?l:[[MISES[0],0]];};
function donne(s,r){
  const p=melange(r.g+'|'+s.donne),don=(r.don+s.donne)%r.n;
  return{...s,phase:'mise',don,mains:Array.from({length:r.n},(_,j)=>[p[j]]),pioche:p.slice(r.n),mise:Array(r.n).fill(0),etat:Array(r.n).fill(''),tour:-1,bilan:null};
}
const depart=r=>donne({donne:0,jetons:Array(r.n).fill(r.dep),gagne:null,ev:null},r);
const suite=(s,r)=>{let j=(s.tour+1)%r.n;while(j!==s.don&&s.etat[j])j=(j+1)%r.n;return{...s,tour:j};};
/* Mise : tous en même temps ; le banquier ne mise pas */
function pas(s,x,r){
  if(x[0]==='G')return s.phase==='bilan'?donne({...s,donne:s.donne+1,ev:{x}},r):s;
  if(s.phase==='mise'){
    const j=parseInt(x[0],36),i=+x[1];if(!(j<r.n)||j===s.don||s.mise[j]||!mises(s.jetons[j]).some(([,k])=>k===i))return s;
    const mise=s.mise.map((v,k)=>k===j?MISES[i]:v);s={...s,mise,ev:{x,j,mise:MISES[i]}};
    return mise.every((v,k)=>v||k===s.don)?{...s,phase:'jeu',tour:(s.don+1)%r.n}:s;
  }
  if(s.phase!=='jeu')return s;
  const j=s.tour,ev={x,j};let n={...s,ev};
  if(x==='c-'){
    const c=s.pioche[0];if(c===undefined)return s;
    n.mains=s.mains.map((m,k)=>k===j?[...m,c]:m);n.pioche=s.pioche.slice(1);ev.c=c;const t=total(n.mains[j]);
    if(t<15)return n;
    ev.fin=t>15?'saute':'plein';
  }else if(x==='s-')ev.fin='reste';else return s;
  n.etat=s.etat.map((e,k)=>k===j?ev.fin:e);
  if(j===s.don)return regle(n,r);
  /* Tout le monde a sauté : le banquier n'a pas besoin de jouer */
  n=suite(n,r);
  if(n.tour===n.don&&n.etat.every((e,k)=>k===n.don||e==='saute'))return regle({...n,etat:n.etat.map((e,k)=>k===n.don?'reste':e)},r);
  return n;
}
/* À égalité la banque gagne ; sept et demi en deux cartes bat sept et demi en plusieurs, et paie double au joueur */
function regle(s,r){
  const B=s.don,tb=total(s.mains[B]),bs=tb>15,br=royal(s.mains[B]),g=Array(r.n).fill(0);
  for(let j=0;j<r.n;j++){
    if(j===B)continue;
    const t=total(s.mains[j]),ry=royal(s.mains[j]);let x;
    if(t>15)x=-1;else if(ry)x=br?-1:2;else if(bs)x=1;else x=t>tb?1:-1;
    g[j]=x*s.mise[j];g[B]-=g[j];
  }
  /* Égalité en tête à la fin : une donne de plus pour départager */
  const jetons=s.jetons.map((v,j)=>v+g[j]),m=Math.max(...jetons),fin=s.donne+1>=donnes(r)&&jetons.filter(v=>v===m).length===1,gagne=fin?jetons.indexOf(m):null;
  return{...s,phase:fin?'fin':'bilan',tour:-1,bilan:{g,tb,bs,br},jetons,gagne};
}
const MEM=new Map();
function lit(c,r){
  const k=[r.g,r.n,r.don,r.t,r.dep].join()+'|';if(MEM.size>4000)MEM.clear();
  let i=c.length-c.length%2,s;
  for(;i>=0;i-=2){s=i?MEM.get(k+c.slice(0,i)):depart(r);if(s)break;}
  for(;i+2<=c.length;i+=2){s=pas(s,c.slice(i,i+2),r);MEM.set(k+c.slice(0,i+2),s);}
  return s;
}
const possible=(s,x,r)=>pas(s,x,r)!==s;

// ── Robots ── ils ne regardent que leurs cartes et celles qui sont visibles
function inconnues(s,j){const v=new Set(s.mains[j]);s.mains.forEach((m,k)=>{m.slice(1).forEach(c=>v.add(c));if(k!==j&&(s.etat[k]==='saute'||s.etat[k]==='plein'))v.add(m[0]);});return Array.from({length:40},(_,c)=>c).filter(c=>!v.has(c));}
/* Fiche des totaux probables d'un joueur resté, vue par la banque */
function ordi(s,r,j=s.tour){
  if(s.phase==='mise'){
    const t=total(s.mains[j]),l=mises(s.jetons[j]);
    /* Bonne première carte (figure, 7, matta) : on mise plus fort */
    const q=s.mains[j][0]===MATTA?.95:t===14?.75:t===1?.6:t>=10?.4:.25,cap=Math.max(5,s.jetons[j]*(.08+q*.25)),b=l.filter(([v])=>v<=cap);
    return j.toString(36)+(b.length?b[b.length-1][1]:l[0][1]);
  }
  const m=s.mains[j],t=total(m),inc=inconnues(s,j);if(!s.pioche.length)return's-';
  const saute=inc.filter(c=>total([...m,c])>15).length/inc.length;
  if(j!==s.don)return saute===0||t<11&&saute<.45||t<10&&saute<.52?'c-':'s-';
  /* La banque : gain attendu si elle s'arrête, contre gain attendu avec une carte de plus */
  const gain=u=>{let g=0;for(let k=0;k<r.n;k++){if(k===j||s.etat[k]==='saute')continue;
    if(s.etat[k]==='plein'){g+=royal(s.mains[k])?-2*s.mise[k]:u===15?s.mise[k]:-s.mise[k];continue;}
    if(u>15){g-=s.mise[k];continue;}
    const vis=s.mains[k].slice(1),p=inc.map(c=>total([...vis,c])).filter(x=>x<15&&(vis.length||x>=8));
    const lui=p.length?p.filter(x=>x>u).length/p.length:.5;g+=s.mise[k]*(1-2*lui);}return g;};
  const la=gain(t),plus=inc.reduce((a,c)=>{const u=total([...m,c]);return a+Math.max(gain(u),u<9?gain(11)*.6+gain(16)*.4:-1e9);},0)/inc.length;
  return plus>la?'c-':'s-';
}
return{MATTA,MISES,val,total,royal,donnes,mises,depart,pas,lit,possible,ordi};
})();
if(typeof module!=='undefined')module.exports=Sept;
