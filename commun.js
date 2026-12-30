/* Base commune des jeux de la famille : sons, parties en ligne, spectateurs, discussion.
   Après une modification, augmenter le ?v= dans les pages qui chargent ce fichier. */
const $=id=>document.getElementById(id);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const show=(id,on)=>{const e=$(id);if(e)e.style.display=on?'':'none';};
const ents=o=>Object.entries(o||{}).filter(([,v])=>v!==null&&v!==undefined);
function store(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function load(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}}

function sparks(x,y,n){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const cols=['#f5b638','#ffe08a','#2b5cff','#ff3b3b','#ffffff'];
  for(let i=0;i<n;i++){
    const e=document.createElement('i'),a=-Math.PI/2+(Math.random()-.5)*2.4,d=90+Math.random()*190;
    e.className='eclat';e.style.left=x+'px';e.style.top=y+'px';e.style.background=cols[i%cols.length];
    document.body.appendChild(e);
    const px=Math.cos(a)*d,py=Math.sin(a)*d,r=Math.random()*900-450;
    e.animate([{transform:'translate(0,0) scale(.4)'},{transform:`translate(${px}px,${py}px) rotate(${r}deg)`,opacity:1,offset:.4,easing:'ease-in'},{transform:`translate(${px*1.3}px,${py+260}px) rotate(${r*2}deg)`,opacity:0}],{duration:1100+Math.random()*600,easing:'cubic-bezier(.1,.7,.3,1)'}).onfinish=()=>e.remove();
  }
}

/* ───────── Sons ─────────
   Vrais chocs de dés, découpés un par un dans « Casino Audio » de Kenney (kenney.nl, licence CC0) : sons-des.wav */
const CHOCS={"des":[[0.0,0.0439],[0.0559,0.0645],[0.1324,0.0696],[0.2139,0.0804],[0.3063,0.1],[0.4183,0.0639],[0.4942,0.0704],[0.5766,0.0799],[0.6685,0.0877],[0.7682,0.0899],[0.87,0.0825],[0.9645,0.0512],[1.0278,0.08],[1.1198,0.0664],[1.1982,0.0992]],"tapis":[[1.3093,0.1158],[1.4371,0.1414],[1.5905,0.1305],[1.7329,0.0943],[1.8392,0.1468],[1.998,0.0804],[2.0904,0.0884],[2.1908,0.1656],[2.3684,0.1171],[2.4975,0.1372],[2.6466,0.1306]],"main":[[2.7893,0.6],[3.4012,0.58],[3.9932,0.58]]};
let CHOCS_WAV=null;
const chocsCharge=()=>CHOCS_WAV=CHOCS_WAV||fetch('sons-des.wav?v=2').then(r=>r.ok?r.arrayBuffer():Promise.reject()).catch(()=>CHOCS_WAV=null);
const SON_TOUR={};
let SON_ON=localStorage.getItem('yams_son')!=='0',AC=null,SONS=null,SON_OUT=null;
/* Bruit bref + résonances amorties : modes=[fréquence, volume, durée] */
function sonTampon(dur,modes,bruit,bdur,lisse){
  const sr=AC.sampleRate,n=Math.floor(sr*dur),b=AC.createBuffer(1,n,sr),d=b.getChannelData(0);
  let lp=0,max=0;
  for(let i=0;i<n;i++){
    const t=i/sr;
    lp+=(Math.random()*2-1-lp)*lisse;
    let v=lp*bruit*Math.exp(-t/bdur);
    for(const[f,a,k]of modes)v+=a*Math.sin(2*Math.PI*f*t)*Math.exp(-t/k);
    d[i]=v*Math.min(1,t/.0004)*Math.min(1,(dur-t)/.004);
    max=Math.max(max,Math.abs(d[i]));
  }
  for(let i=0;i<n;i++)d[i]/=max;
  return b;
}
function sonInit(ctx){
  AC=ctx;
  const c=AC.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=5;c.attack.value=.002;c.release.value=.08;
  SON_OUT=AC.createGain();SON_OUT.gain.value=.8;SON_OUT.connect(c);c.connect(AC.destination);
  SONS={clic:[sonTampon(.05,[[1450,1,.008],[2600,.3,.004]],.3,.002,.7)]};
  chocsCharge().then(w=>w&&new Promise((ok,ko)=>ctx.decodeAudioData(w.slice(0),ok,ko))).then(b=>{
    if(!b)return;
    for(const k in CHOCS)SONS[k]=CHOCS[k].map(([t,d])=>{
      const i=Math.round(t*b.sampleRate),n=Math.round(d*b.sampleRate),o=ctx.createBuffer(1,n,b.sampleRate);
      o.getChannelData(0).set(b.getChannelData(0).subarray(i,i+n));return o;
    });
    SONS.bord=SONS.pose=SONS.tapis;
  }).catch(()=>{});
}
function sonReveil(){
  if(!SON_ON)return;
  try{
    if(!AC){
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      /* iPhone : respecte le bouton silencieux et ne coupe pas la musique en cours */
      try{if(navigator.audioSession&&!Vocal.actif())navigator.audioSession.type='ambient';}catch(e){}
      sonInit(new C());
    }
    if(AC.state!=='running')AC.resume().catch(()=>{});
  }catch(e){AC=null;}
}
/* Les téléphones n'autorisent le son qu'après un appui */
['touchend','pointerup','click','keydown'].forEach(e=>document.addEventListener(e,sonReveil,{capture:true,passive:true}));
const sonPret=()=>SON_ON&&AC&&AC.state==='running'&&!document.hidden;
function sonJoue(type,quand,vol,ton,x,clair){
  const l=SONS[type];if(!l)return;
  const s=AC.createBufferSource(),g=AC.createGain();
  s.buffer=l[SON_TOUR[type]=((SON_TOUR[type]||0)+1+Math.floor(Math.random()*(l.length-1)))%l.length];s.playbackRate.value=ton||1;g.gain.value=vol;
  /* Un choc faible est plus mat, un choc fort plus brillant */
  if(clair){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=clair;f.Q.value=.4;s.connect(f);f.connect(g);}
  else s.connect(g);
  if(x!==undefined&&AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=Math.max(-.6,Math.min(.6,x*.6));g.connect(p);p.connect(SON_OUT);}
  else g.connect(SON_OUT);
  s.start(quand);
}
/* Une carte : le papier qui glisse, puis le petit claquement sec quand elle se pose. Que du souffle, aucune note : une note grave ferait tambour */
function sonPapier(glisse,claque,aigu){
  const sr=AC.sampleRate,n=Math.floor(sr*(glisse+.07)),b=AC.createBuffer(1,n,sr),d=b.getChannelData(0);
  const k=f=>1-Math.exp(-2*Math.PI*f/sr),filtre=(bas,haut)=>{let a=0,c=0,e=0,g=0;return x=>{a+=k(haut)*(x-a);c+=k(haut)*(a-c);e+=k(bas)*(c-e);const y=c-e;g+=k(bas)*(y-g);return y-g;};};
  const fg=filtre(2200,aigu),fc=filtre(1100,aigu*.8);let grain=1,max=0;
  for(let i=0;i<n;i++){
    const t=i/sr,u=t/glisse,x=Math.random()*2-1,r=t-glisse;
    if(i%90===0)grain=.55+Math.random()*.45;
    const g=fg(x)*(u<1?Math.pow(Math.sin(Math.PI*Math.pow(u,1.4)),1.5)*grain:0)*.5;
    const c=fc(x)*(r>0?Math.min(1,r/.0005)*(Math.exp(-r/.005)+.22*Math.exp(-r/.02)):0)*claque;
    d[i]=(g+c)*Math.min(1,(n-i)/sr/.006);max=Math.max(max,Math.abs(d[i]));
  }
  for(let i=0;i<n;i++)d[i]/=max;
  return b;
}
function sonCarte(q=0){
  if(!sonPret())return;
  if(!SONS.carte)SONS.carte=[sonPapier(.085,1,7500),sonPapier(.07,1.1,8500),sonPapier(.1,.9,6800),sonPapier(.078,1,7900)];
  sonJoue('carte',AC.currentTime+q,.5,.92+Math.random()*.16);
}
/* Dé gardé ou relâché : un vrai petit coup de dé sur la table */
function sonDe(){if(sonPret())sonJoue('pose',AC.currentTime,.3,1.25);}
function sonClic(vol){if(sonPret())sonJoue('clic',AC.currentTime,vol||.4);}
/* notes=[demi-tons depuis do5, début, durée] */
function sonAir(notes,vol){
  if(!sonPret())return;
  const t0=AC.currentTime+.03;
  notes.forEach(([n,t,d])=>[[1,1],[2,.28],[3,.1]].forEach(([h,a])=>{
    const o=AC.createOscillator(),g=AC.createGain(),q=t0+t;
    o.type='sine';o.frequency.value=523.25*Math.pow(2,n/12)*h;
    g.gain.setValueAtTime(0,q);g.gain.linearRampToValueAtTime(vol*a,q+.008);g.gain.exponentialRampToValueAtTime(.0008,q+d);
    o.connect(g);g.connect(SON_OUT);o.start(q);o.stop(q+d+.02);
  }));
}
const sonVictoire=()=>sonAir([[0,0,.22],[0,.14,.2],[0,.28,.2],[7,.42,.5],[4,.72,.3],[7,.88,.3],[12,1.04,1.3],[16,1.04,1.3],[7,1.04,1.3]],.24);
function sonBoutons(){
  const ic=`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>${SON_ON?'<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>':'<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
  document.querySelectorAll('.btson').forEach(b=>{b.innerHTML=ic;b.setAttribute('aria-label','Son');b.setAttribute('aria-pressed',SON_ON);b.title=SON_ON?'Son activé':'Son coupé';b.style.opacity=SON_ON?'':'.6';});
}
sonBoutons();
if(SON_ON)chocsCharge();
function sonBascule(){
  SON_ON=!SON_ON;
  try{localStorage.setItem('yams_son',SON_ON?'1':'0');}catch(e){}
  if(SON_ON){sonReveil();setTimeout(()=>sonClic(.6),60);}
  else if(AC)AC.suspend().catch(()=>{});
  sonBoutons();
}

const sonPerdu=()=>sonAir([[4,0,.3],[2,.2,.3],[0,.4,.3],[-5,.6,.9]],.2);

// ── Firebase ──
let FBDB=null;
const FB_CFG={
  apiKey:'AIzaSyBpAG_EN7FK6pD7Lh-2AwNVjAUZJIgsg0s',
  authDomain:'yams-cedmad.firebaseapp.com',
  databaseURL:'https://yams-cedmad-default-rtdb.europe-west1.firebasedatabase.app',
  projectId:'yams-cedmad',
  storageBucket:'yams-cedmad.firebasestorage.app',
  messagingSenderId:'963006567688',
  appId:'1:963006567688:web:dca71a6bf1b3de99abc8bd'
};
try{firebase.initializeApp(FB_CFG);FBDB=Famille.base(firebase.database());}catch(e){console.warn('Firebase',e);}
const NET_WORDS=['ROSE','BLEU','LUNE','FEUX','VENT','BOIS','CHAT','POIS','DAME','TOUR'];
const GENRES={mm:['Mastermind','mastermind.html'],p4:['Puissance 4','puissance4.html'],tc:['Touché-coulé','touche-coule.html'],dm:['Dames','dames.html'],dd:['Dessine et devine','dessine.html'],pb:['Petit bac','petitbac.html'],pc:['Petits chevaux','chevaux.html'],co:['Coinche','coinche.html'],pk:['Poker','poker.html'],ra:['Rami','rami.html'],dlm:['Yams','yams.html']};

/* ───────── Salon : une partie en ligne ─────────
   Salon.d contient les données de la partie, tenues à jour toutes seules.
   La page du jeu fournit Salon.change(noeud), appelée à chaque nouveauté. */
const Salon={
  jeu:'',code:null,slot:-1,nom:'',cle:null,d:{},change:()=>{},
  enLigne(){return !!this.code;},
  spectateur(){return !!this.code&&this.slot<0;},
  ref(p){return FBDB.ref('rooms/'+this.code+(p?'/'+p:''));},
  present(i){return this.d.presence?.[i]===true;},
  joueurs(){return ents(this.d.slots).map(([i,s])=>({i:+i,nom:s.name}));},
  nomDe(i){return this.d.slots?.[i]?.name||'?';},
  maintenant(){return Date.now()+(this.ecart||0);},

  async creer(nom,donnees){
    let code;
    for(let k=0;k<12;k++){
      code=NET_WORDS[Math.floor(Math.random()*NET_WORDS.length)]+'-'+(10+Math.floor(Math.random()*90));
      const p=(await FBDB.ref('rooms/'+code+'/presence').once('value')).val();
      if(!ents(p).some(([,v])=>v===true))break;
    }
    await FBDB.ref('rooms/'+code).set({mode:this.jeu,status:'lobby',host:nom,ts:firebase.database.ServerValue.TIMESTAMP,slots:{0:{name:nom}},...donnees});
    this.entrer(code,0,nom);
  },
  /* Renvoie un message d'erreur, ou rien si tout va bien */
  async lire(code){
    const d=(await FBDB.ref('rooms/'+code).once('value')).val();
    if(!d||!d.mode)return{err:'Code introuvable : '+code};
    if(d.mode!==this.jeu){
      const g=GENRES[d.mode];
      if(!g)return{err:'Cette partie est trop ancienne.'};
      location.href=g[1]+'?code='+encodeURIComponent(code);
      return{err:'C\'est une partie de '+g[0]+', on y va…'};
    }
    return{d};
  },
  async rejoindre(code,nom){
    const{d,err}=await this.lire(code);if(err)return err;
    const pareil=n=>n.trim().toLowerCase()===nom.toLowerCase();
    const deja=ents(d.slots).find(([,s])=>pareil(s.name));
    /* Même prénom : c'est quelqu'un qui revient, sauf s'il est déjà là */
    if(deja){
      if(d.presence?.[deja[0]]===true)return 'Il y a déjà '+deja[1].name+' dans cette partie. Choisissez un autre prénom.';
      this.entrer(code,+deja[0],deja[1].name);return;
    }
    let place=-1;
    const r=await FBDB.ref('rooms/'+code+'/slots').transaction(s=>{
      s=s||{};
      const pris=ents(s).map(([i])=>+i);
      place=pris.length?Math.max(...pris)+1:0;
      if(place>=10)return;
      s[place]={name:nom};return s;
    });
    if(!r.committed)return 'La partie est complète (10 joueurs).';
    this.entrer(code,place,nom);
  },
  async regarder(code,nom){
    const{err}=await this.lire(code);if(err)return err;
    this.entrer(code,-1,nom);
  },
  entrer(code,slot,nom){
    this.quitter(true);
    this.code=code;this.slot=slot;this.nom=nom;this.d={};
    store('yams_prenom',nom);
    try{sessionStorage.setItem('salon_'+this.jeu,JSON.stringify({code,slot,nom}));}catch(e){}
    this.cle=slot<0?this.ref('spectators').push().key:'j'+slot;
    const moi=slot<0?this.ref('spectators/'+this.cle):this.ref('presence/'+slot);
    this.moi=moi;
    this.conn=s=>{
      if(!s.val())return;
      if(slot<0){moi.onDisconnect().remove();moi.set({n:nom,ts:Date.now()});}
      else{moi.onDisconnect().set(false);moi.set(true);}
    };
    FBDB.ref('.info/connected').on('value',this.conn);
    FBDB.ref('.info/serverTimeOffset').once('value').then(s=>this.ecart=s.val()||0);
    this.ecoutes=['mode','status','host','slots','presence','regle','manches','essais','spectators','typing','chat'].map(n=>{
      const r=n==='chat'?this.ref(n).limitToLast(50):this.ref(n);
      r.on('value',s=>{
        const avant=this.d[n];
        this.d[n]=s.val();
        if(n==='chat')Chat.recu(avant,s.val());
        else if(n==='typing')Chat.frappes(s.val());
        else{
          if(n==='spectators'||n==='slots')Chat.spectateurs(n==='spectators'?avant:undefined);
          if(n==='presence'&&avant)this.passage(avant);
          this.change(n);
        }
      });
      return r;
    });
    Chat.ouvrir();
    Vocal.salle({ref:p=>FBDB.ref('rooms/'+code+'/'+p),nom:()=>nom,qui:()=>slot<0?'s':'j'+slot});
  },
  passage(avant){
    this.joueurs().forEach(({i,nom})=>{
      if(i===this.slot)return;
      const a=avant[i],b=this.d.presence?.[i];
      if(a===true&&b===false)annonce(nom+' a quitté la partie');
      if(a!==true&&b===true)annonce(nom+(a===false?' est de retour':' rejoint la partie'));
    });
  },
  quitter(garder){
    Fete.stop();
    if(!garder)try{sessionStorage.removeItem('salon_'+this.jeu);}catch(e){}
    if(!this.code)return;
    Vocal.salle(null);
    Chat.fermer();
    FBDB.ref('.info/connected').off('value',this.conn);
    this.ecoutes.forEach(r=>r.off());
    this.moi.onDisconnect().cancel();
    if(this.slot<0)this.moi.remove();else this.moi.set(false);
    this.code=null;this.slot=-1;this.d={};
  },
  /* Page rechargée en pleine partie : on y revient tout seul */
  async reprendre(){
    let s=null;
    try{s=JSON.parse(sessionStorage.getItem('salon_'+this.jeu));}catch(e){}
    if(!s||!FBDB)return false;
    const{d}=await this.lire(s.code);
    if(!d||(s.slot>=0&&d.slots?.[s.slot]?.name!==s.nom)){this.quitter();return false;}
    this.entrer(s.code,s.slot,s.nom);
    return true;
  },
  async partager(){
    const url=location.origin+location.pathname+'?code='+this.code,texte='On joue au '+GENRES[this.jeu][0]+' ? Code '+this.code;
    if(navigator.share){try{await navigator.share({text:texte,url});}catch(e){}return;}
    try{await navigator.clipboard.writeText(texte+' '+url);annonce('Lien copié');}catch(e){annonce(url);}
  }
};

/* ───────── Discussion, halo et spectateurs ───────── */
const Chat={
  nouveau:null,sonne:false,tSonne:0,ecrit:{},vu:null,frappe:null,frappeTs:0,tFrappe:0,
  monter(){
    document.body.insertAdjacentHTML('afterbegin','<div id="halo" style="display:none"></div>');
    $('titre').insertAdjacentHTML('beforeend','<small id="regard" style="display:none"></small><button id="pill" style="display:none" onclick="Chat.aller()"></button>');
    $('chat').innerHTML=`<div class="chat-t">Discussion<span id="chatspec" style="display:none"></span></div>
      <div id="chatmsgs" onclick="Chat.lu()"></div>
      <div class="chat-s"><input id="chatin" type="text" placeholder="Message" maxlength="100" autocomplete="off">
      <button class="bp" onclick="Chat.envoyer()">Envoyer</button></div>`;
    const i=$('chatin');
    i.oninput=()=>this.tape();i.onblur=()=>this.pause();i.onfocus=()=>this.lu();
    i.onkeydown=e=>{if(e.key==='Enter')this.envoyer();};
    addEventListener('scroll',()=>{if(this.nouveau&&!this.sonne&&this.visible())this.lu();},{passive:true});
  },
  ouvrir(){this.vu=null;$('chatmsgs').innerHTML='';show('chat',true);},
  fermer(){
    this.pause();
    Object.values(this.ecrit).forEach(t=>clearTimeout(t.fin));clearTimeout(this.tSonne);
    this.ecrit={};this.nouveau=null;this.sonne=false;$('chatin').value='';
    this.alerte();show('chat',false);show('regard',false);show('chatspec',false);
  },
  monNom(){return(Salon.slot<0?'👁 ':'')+Salon.nom;},
  envoyer(){
    const i=$('chatin'),t=i.value.trim();
    if(!t||!Salon.code)return;
    i.value='';this.pause();
    Salon.ref('chat').push({n:this.monNom(),t,ts:Date.now()});
  },
  recu(avant,data){
    const premier=avant===undefined,ancien=this.vu,cles=Object.keys(data||{}).sort();
    this.vu=cles[cles.length-1]||'';
    $('chatmsgs').innerHTML=cles.map(k=>`<div><span style="font-weight:700;color:${data[k].n===this.monNom()?'#8a5200':'#1f4fd8'}">${esc(data[k].n)} </span>${esc(data[k].t)}</div>`).join('');
    $('chatmsgs').scrollTop=1e6;
    const m=data&&data[this.vu];
    if(premier||!m||this.vu<=ancien||m.n===this.monNom()||document.activeElement===$('chatin'))return;
    this.nouveau=m;this.sonne=true;
    clearTimeout(this.tSonne);
    this.tSonne=setTimeout(()=>{this.sonne=false;if(this.visible())this.lu();else this.alerte();},8000);
    this.alerte();
  },
  visible(){const b=$('chatmsgs').getBoundingClientRect();return b.height>0&&b.top>=0&&b.bottom<=innerHeight;},
  lu(){this.nouveau=null;this.sonne=false;this.alerte();},
  aller(){$('chat').scrollIntoView({behavior:'smooth',block:'end'});this.lu();},
  alerte(){
    const noms=Object.values(this.ecrit).map(t=>t.n),e=noms.length>0,m=this.nouveau;
    show('halo',e||this.sonne);
    $('chat').classList.toggle('appel',e||!!m);
    show('pill',e||!!m);
    const[a,b]=m?[m.n,m.t]:[noms.join(', '),noms.length>1?'écrivent un message…':'écrit un message…'];
    $('pill').innerHTML=`<b>💬 ${esc(a)}</b><span>${esc(b)}</span>`;
  },
  tape(){
    if(!Salon.code)return;
    if(!$('chatin').value.trim()){this.pause();return;}
    clearTimeout(this.tFrappe);this.tFrappe=setTimeout(()=>this.pause(),4000);
    if(this.frappe&&Date.now()-this.frappeTs<2500)return;
    if(!this.frappe){this.frappe=Salon.ref('typing/'+Salon.cle);this.frappe.onDisconnect().remove();}
    this.frappeTs=Date.now();
    this.frappe.set({n:this.monNom(),ts:this.frappeTs});
  },
  pause(){
    clearTimeout(this.tFrappe);
    if(!this.frappe)return;
    this.frappe.onDisconnect().cancel();this.frappe.remove();this.frappe=null;
  },
  frappes(l){
    const avant=this.ecrit;this.ecrit={};
    ents(l).forEach(([k,v])=>{
      if(k===Salon.cle)return;
      const a=avant[k];
      if(a&&a.ts===v.ts){this.ecrit[k]=a;return;}
      if(a)clearTimeout(a.fin);
      this.ecrit[k]={...v,fin:setTimeout(()=>{delete this.ecrit[k];this.alerte();},9000)};
    });
    Object.keys(avant).forEach(k=>{if(!this.ecrit[k])clearTimeout(avant[k].fin);});
    this.alerte();
  },
  spectateurs(avant){
    const l=Salon.d.spectators||{},moi=Salon.cle,s=Salon.slot<0;
    const autres=Object.keys(l).filter(k=>k!==moi).sort((a,b)=>l[a].ts-l[b].ts).map(k=>l[k].n);
    const noms=autres.join(', '),tous=(s?[Salon.nom+' (vous)',...autres]:autres).join(', ');
    $('regard').textContent=s?(noms?'Vous regardez avec '+noms:'Mode spectateur'):autres.length>1?`👁 ${autres.length} spectateurs : ${noms}`:'👁 Spectateur : '+noms;
    show('regard',s||!!noms);
    $('chatspec').textContent='👁 Regardent la partie : '+tous;
    show('chatspec',!!tous);
    if(avant===undefined)return;
    const a=avant||{},venu=Object.keys(l).find(k=>!a[k]&&k!==moi),parti=Object.keys(a).find(k=>!l[k]&&k!==moi);
    if(venu)annonce('👁 '+l[venu].n+' regarde la partie');
    else if(parti)annonce(a[parti].n+' ne regarde plus la partie');
  }
};

/* ───────── Accueil, salle d'attente et messages, communs aux jeux ─────────
   La page du jeu fournit : REGLE (réglages de départ), menu(), reglages(moi,r), mancheSuivante(),
   manche(), oublie(), puis appelle demarre(). */
const ECRANS=`    <div id="e_ligne" class="ygcard" style="display:none">
      <p class="lib">Jouer en famille</p>
      <div class="pile">
        <input id="nom" class="yninput" type="text" placeholder="Votre prénom" maxlength="14" autocomplete="off">
        <button class="bp" id="bcreer" onclick="creer()">Créer une partie</button>
        <p class="lib" id="oucode" style="margin:4px 0 0">ou entrer avec un code</p>
        <input id="code" class="yninput" type="text" placeholder="ROSE-42" maxlength="8" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase">
        <div class="deux"><button class="bs" id="bjoin" onclick="rejoindre()">Rejoindre</button><button class="bs" onclick="rejoindre(true)">Regarder</button></div>
        <div id="netmsg" class="netmsg" role="status"></div>
        <button class="bl" onclick="ecran('e_menu')">Retour</button>
      </div>
    </div>

    <div id="e_salle" class="ygcard" style="display:none">
      <p class="lib" style="margin-bottom:6px">Code de la partie</p>
      <div id="sallecode"></div>
      <div class="ligne"><button class="bs" onclick="Salon.partager()">Envoyer le lien</button><div class="vxbar" data-tous></div></div>
      <div id="salleliste"></div>
      <div id="sallereglage"></div>
      <button class="bp" id="bdemarrer" style="width:100%;margin-top:14px" onclick="mancheSuivante()">Démarrer</button>
      <div id="sallemsg" class="netmsg" style="margin-top:8px" role="status"></div>
      <button class="bl" onclick="quitter()">Quitter</button>
    </div>`;
function ecran(id){Fete.stop();['e_menu','e_ligne','e_salle'].forEach(e=>show(e,e===id));show('accueil',true);show('partie',false);if(id==='e_menu')menu();}
function jouer(){show('accueil',false);show('partie',true);scrollTo(0,0);}
const pl=(n,m)=>n+' '+m+(n>1?'s':'');
const regle=()=>({...REGLE,...Salon.d.regle});
function manche(){const l=ents(Salon.d.manches);if(!l.length)return null;const[n,m]=l[l.length-1];return{n:+n,...m};}
const hote=()=>Salon.joueurs().map(j=>j.i).filter(i=>Salon.present(i))[0];
async function creer(){
  const nom=prenom();if(!nom)return;
  note('Création…');
  try{await Salon.creer(nom,{regle:REGLE});note('');}catch(e){note('Connexion impossible. Vérifiez internet.',1);}
}
async function rejoindre(regarder){
  const nom=prenom();if(!nom)return;
  const code=$('code').value.trim().toUpperCase();
  if(!code){note('Entrez le code de la partie.',1);return;}
  note('Connexion…');
  let err;
  try{err=await Salon[regarder?'regarder':'rejoindre'](code,nom);}catch(e){err='Connexion impossible. Vérifiez internet.';}
  note(err||'',!!err);
}
function prenom(){
  if(!FBDB){note('Connexion impossible. Vérifiez internet.',1);return'';}
  const n=$('nom').value.trim();
  if(!n){note('Entrez votre prénom.',1);$('nom').focus();}
  return n;
}
function note(t,err){$('netmsg').textContent=t;$('netmsg').classList.toggle('err',!!err);}
function quitter(){
  if(Salon.enLigne()&&!Salon.spectateur()&&manche()&&!confirm('Quitter la partie ?'))return;
  Salon.quitter();oublie();ecran('e_menu');
}
function regler(r){if(Salon.slot===hote())Salon.ref('regle').set({...regle(),...r});}

function salle(){
  ecran('e_salle');
  const r=regle(),h=hote(),moi=Salon.slot>=0&&Salon.slot===h,la=Salon.joueurs().filter(j=>Salon.present(j.i));
  $('sallecode').textContent=Salon.code;
  const spec=ents(D().spectators).map(([,s])=>s.n);
  $('salleliste').innerHTML=la.map(j=>`<div>${esc(j.nom)}${j.i===h?' 👑':''}</div>`).join('')+(spec.length?`<div class="netmsg">👁 ${esc(spec.join(', '))}</div>`:'');
  $('sallereglage').innerHTML=reglages(moi,r);
  show('bdemarrer',moi);$('bdemarrer').disabled=la.length<2;
  $('sallemsg').textContent=moi?(la.length<2?'En attente d\'un deuxième joueur…':''):'En attente que '+(h===undefined?'quelqu\'un':Salon.nomDe(h))+' démarre…';
}
let BASE='',TMSG=0;
function base(t){BASE=t;if(!TMSG)$('msg').textContent=t;}
const annonce=t=>{clearTimeout(TMSG);$('msg').textContent=t;$('sallemsg').textContent=t;TMSG=setTimeout(()=>{TMSG=0;$('msg').textContent=BASE;if(Salon.enLigne()&&!manche())salle();},3000);};
async function demarre(){
  $('accueil').insertAdjacentHTML('beforeend',ECRANS);
  Chat.monter();menu();
  $('nom').value=load('yams_prenom')||'';
  const lien=new URLSearchParams(location.search).get('code');
  if(lien)history.replaceState(null,'',location.pathname);
  if(await Salon.reprendre().catch(()=>false))return;
  if(lien){
    $('code').value=lien.toUpperCase().slice(0,8);
    ecran('e_ligne');show('bcreer',false);show('oucode',false);$('bjoin').className='bp';
    if(!$('nom').value)$('nom').focus();
  }
}

/* ───────── Jeux à deux : le gagnant reste, les autres passent à tour de rôle ─────────
   manches/n = {j:[premier, second]}. La page fournit resultat(n, manche) → {fin, gagne: 0, 1 ou null},
   et si besoin nouvelle() pour ajouter des réglages à la manche. */
function victoires(){
  const v={};
  ents(Salon.d.manches).forEach(([n,m])=>{const g=resultat(+n,m).gagne;if(g!==null)v[m.j[g]]=(v[m.j[g]]||0)+1;});
  return v;
}
/* Les deux prochains : le premier de la liste commence */
function prochains(la){
  const m=manche();
  if(!m)return la.slice(0,2);
  if(la.length===2)return la.includes(m.j[0])?[la.find(i=>i!==m.j[0]),m.j[0]]:la;
  const dernier={};ents(Salon.d.manches).forEach(([n,x])=>x.j.forEach(i=>dernier[i]=+n));
  const file=[...la].sort((a,b)=>(dernier[a]||0)-(dernier[b]||0)||a-b);
  const g=resultat(m.n,m).gagne,roi=g===null?undefined:m.j[g];
  return la.includes(roi)?[file.find(i=>i!==roi),roi]:file.slice(0,2);
}
async function mancheSuivante(){
  const la=Salon.joueurs().map(j=>j.i).filter(i=>Salon.present(i)),m=manche(),n=(m?.n||0)+1;
  /* Deux appuis de suite : la manche vient déjà de commencer */
  if(m&&!resultat(m.n,m).fin&&m.j.every(i=>Salon.present(i)))return;
  if(la.length<2){annonce('Il faut être au moins deux');return;}
  const suiv={j:prochains(la),ts:firebase.database.ServerValue.TIMESTAMP,...window.nouvelle?.()};
  await Salon.ref('manches/'+n).transaction(x=>x?undefined:suiv);
  Salon.ref('status').set('playing');
}
