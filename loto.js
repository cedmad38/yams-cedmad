/* Loto : cartons, tirage et gains (aucun affichage ici). Après une modification, augmenter le ?v= dans loto.html.
   Un carton : 3 rangées de 9 cases, 5 numéros par rangée, les dizaines en colonnes, 0 = case vide.
   La partie s'écrit avec un point après chaque chose : "t." un numéro sort, "g2." le joueur 2 crie et gagne l'étape en cours.
   r = {g graine, n joueurs, nc cartons chacun, but: 1 = quine, double quine puis carton plein, 0 = carton plein seulement} */
const Loto=(()=>{
const NOMS=['','quine','double quine','carton plein'];
function alea(txt){
  let h=2166136261;for(const x of txt)h=Math.imul(h^x.charCodeAt(0),16777619);
  return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
function melange(l,r){const p=[...l];for(let i=p.length-1;i>0;i--){const x=Math.floor(r()*(i+1));[p[i],p[x]]=[p[x],p[i]];}return p;}
const colonne=n=>Math.min(8,n/10|0);
function carton(txt){
  const r=alea(txt);r();r();
  for(;;){
    /* 5 colonnes par rangée ; aucune colonne ne reste vide */
    const l=[0,1,2].map(()=>melange([0,1,2,3,4,5,6,7,8],r).slice(0,5)),nb=Array(9).fill(0);
    l.flat().forEach(c=>nb[c]++);if(nb.includes(0))continue;
    const k=[0,1,2].map(()=>Array(9).fill(0));
    nb.forEach((n,c)=>{
      const de=c?c*10:1,a=c===8?90:c*10+9,num=melange(Array.from({length:a-de+1},(_,i)=>de+i),r).slice(0,n).sort((x,y)=>x-y);
      [0,1,2].filter(i=>l[i].includes(c)).forEach((i,q)=>k[i][c]=num[q]);
    });
    return k;
  }
}
const JEUX=new Map();
function jeu(r){
  const k=[r.g,r.n,r.nc].join();let j=JEUX.get(k);
  if(!j){
    if(JEUX.size>30)JEUX.clear();
    const a=alea(r.g+'|tirage');a();a();
    j={ordre:melange(Array.from({length:90},(_,i)=>i+1),a),cartons:Array.from({length:r.n},(_,i)=>Array.from({length:r.nc},(_,q)=>carton(r.g+'|'+i+'|'+q)))};
    JEUX.set(k,j);
  }
  return j;
}
/* Combien de numéros manquent sur ce carton pour cette étape, avec les numéros du Set donné */
function manque(k,but,vus){return k.map(l=>l.filter(n=>n&&!vus.has(n)).length).sort((a,b)=>a-b).slice(0,but).reduce((a,b)=>a+b,0);}
function lit(c,r){
  const J=jeu(r),buts=r.but?[1,2,3]:[3],s={n:0,gains:[],dernier:null};
  s.vus=new Set();
  for(const x of c.split('.')){
    if(!x||s.gains.length===buts.length)continue;
    if(x==='t'){if(s.n<90){s.vus.add(J.ordre[s.n++]);s.dernier={x:'t'};}}
    else{const j=+x.slice(1),b=buts[s.gains.length],q=J.cartons[j]?J.cartons[j].findIndex(k=>!manque(k,b,s.vus)):-1;if(q>=0){s.gains.push({j,but:b,n:s.n,q});s.dernier={x:'g'};}}
  }
  s.sortis=J.ordre.slice(0,s.n);s.cartons=J.cartons;
  s.fin=s.gains.length===buts.length;s.but=s.fin?0:buts[s.gains.length];
  /* Points : 1 la quine, 2 la double quine, 3 le carton plein ; à égalité, le carton plein l'emporte */
  s.pts=Array(r.n).fill(0);s.gains.forEach(g=>s.pts[g.j]+=g.but);
  s.gagne=null;if(s.fin){const m=Math.max(...s.pts),d=s.gains[s.gains.length-1].j;s.gagne=s.pts[d]===m?d:s.pts.indexOf(m);}
  return s;
}
/* Ce joueur peut-il crier ? */
const peut=(s,j)=>!s.fin&&!!s.cartons[j]&&s.cartons[j].some(k=>!manque(k,s.but,s.vus));
return{NOMS,colonne,carton,jeu,manque,lit,peut};
})();
if(typeof module!=='undefined')module.exports=Loto;
