/* Jeu de l'oie : règles (aucun affichage ici). Après une modification, augmenter le ?v= dans oie.html.
   Une position : 0 au départ, 1 à 62, 63 arrivé. La partie s'écrit avec les deux dés de chaque tour : "35" puis "61"… */
const Oie=(()=>{
const FIN=63,OIES=[9,18,27,36,45,54],PONT=6,HOTEL=19,PUITS=31,LABY=42,PRISON=52,MORT=58;
/* Tours passés dans chaque piège (le puits et la prison libèrent aussi dès que quelqu'un arrive) */
const ATTENTE={[HOTEL]:2,[PUITS]:3,[PRISON]:3};
function depart(r){return{pos:Array(r.n).fill(0),att:Array(r.n).fill(0),tour:(r.don||0)%r.n,gagne:null,ev:null};}
function pas(s0,a,b){
  if(s0.gagne!==null)return s0;
  const s={...s0,pos:[...s0.pos],att:[...s0.att]},j=s.tour,de=s.pos[j],d=a+b,n=s.pos.length,ch=[];
  let p=de;
  /* ch : la suite des étapes à montrer, {t:'marche', de, a, demi: on repart en arrière à 63} ou {t:'saut', de, a, q} */
  if(p===0&&d===9){
    const v=a===6||b===6?26:53;ch.push({t:'marche',de:0,a:9},{t:'saut',de:9,a:v,q:'neuf'});p=v;
  }else{
    let sens=1;
    do{
      let v=p+sens*d,demi=false;
      if(v>FIN){v=2*FIN-v;sens=-1;demi=true;}
      ch.push({t:'marche',de:p,a:v,demi,oie:OIES.includes(p)&&ch.length>0});p=v;
    }while(OIES.includes(p));
    const saut=(v,q)=>{ch.push({t:'saut',de:p,a:v,q});p=v;};
    if(p===PONT)saut(12,'pont');else if(p===LABY)saut(30,'laby');else if(p===MORT)saut(0,'mort');
  }
  s.pos[j]=p;s.ev={j,a,b,ch};
  if(p===FIN){s.gagne=j;return s;}
  /* La case est prise : celui qui y était va à la place d'où l'on vient */
  const k=p?s.pos.findIndex((x,i)=>i!==j&&x===p):-1;
  if(k>=0){s.pos[k]=de;s.ev.echange={k,a:de,libre:s.att[k]>0};s.att[k]=0;}
  if(ATTENTE[p]){s.att[j]=ATTENTE[p];s.ev.piege=p;}
  s.ev.passe=[];
  do{s.tour=(s.tour+1)%n;if(!s.att[s.tour])break;s.att[s.tour]--;s.ev.passe.push(s.tour);}while(true);
  return s;
}
const CACHE=new Map();
function lit(c,r){
  const k=r.n+'|'+(r.don||0)+'|';
  let i=c.length-c.length%2,s;
  while(!(s=CACHE.get(k+c.slice(0,i)))&&i)i-=2;
  if(!s){s=depart(r);CACHE.set(k,s);}
  if(CACHE.size>1500)CACHE.clear();
  for(;i+2<=c.length;i+=2){s=pas(s,+c[i],+c[i+1]);CACHE.set(k+c.slice(0,i+2),s);}
  return s;
}
/* Ce que fait chaque case spéciale */
const DIT={[PONT]:'Le pont : on file à la case 12',[HOTEL]:'L\'auberge : on y dort 2 tours',[PUITS]:'Le puits : 3 tours, ou jusqu\'à ce que quelqu\'un arrive',[LABY]:'Le labyrinthe : on retourne à la case 30',[PRISON]:'La prison : 3 tours, ou jusqu\'à ce que quelqu\'un arrive',[MORT]:'La tête de mort : retour au départ',[FIN]:'L\'arrivée : il faut tomber juste, sinon on recule'};
OIES.forEach(o=>DIT[o]='L\'oie : on avance encore du même nombre');
return{FIN,OIES,PONT,HOTEL,PUITS,LABY,PRISON,MORT,DIT,depart,pas,lit};
})();
if(typeof module!=='undefined')module.exports=Oie;
