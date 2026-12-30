/* Chat vocal, commun à tous les jeux. La voix passe directement d'un téléphone à l'autre ;
   la base ne sert qu'à les mettre en relation. Après une modification, augmenter le ?v= dans les pages.
   La page appelle Vocal.salle({ref, nom, qui}) en entrant dans une partie, Vocal.salle(null) en sortant,
   place des <span class="vxbar"></span> et des data-j="numéro" sur les joueurs, puis appelle Vocal.peint(). */
const Vocal={
  MAX:6,c:null,gens:{},id:null,flux:null,muet:false,occupe:false,pairs:{},parle:{},ctx:null,
  IC:{
    mic:'<path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z" fill="currentColor"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21"/>',
    coupe:'<path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z" fill="currentColor"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M4 3l16 18"/>',
    fin:'<path d="M3 14.500c0-6 18-6 18 0v1.500l-5 .800-.600-3c-2-.700-4.800-.700-6.800 0l-.600 3-5-.800z" fill="currentColor"/>'
  },
  svg(n){return`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${this.IC[n]}</svg>`;},
  txt:t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  actif(){return !!this.flux;},
  dit(t){
    let e=document.getElementById('vxdit');
    if(!e){document.body.insertAdjacentHTML('beforeend','<div id="vxdit" role="status"></div>');e=document.getElementById('vxdit');e.offsetWidth;}
    e.textContent=t;e.className='vis';clearTimeout(this.tDit);this.tDit=setTimeout(()=>e.className='',4500);
  },
  /* Une coupure de réseau fait revenir quelqu'un : on ne le réannonce pas */
  arrive(n){
    const t=Date.now(),d=this.annonces=this.annonces||{};
    if(!(t-d[n]<60000))this.dit('🎙️ '+n+' est en vocal');
    d[n]=t;
  },

  // ── Entrée et sortie d'une partie ──
  salle(c){
    if(this.c){this.quitter();this.rGens.off();}
    this.c=c;this.gens={};
    if(c){
      this.rGens=c.ref('voix/gens');
      this.rGens.on('value',s=>{
        const avant=this.gens;this.gens=s.val()||{};
        Object.keys(this.gens).forEach(k=>{if(!avant[k]&&k!==this.id&&!this.connus?.has(this.gens[k].q+this.gens[k].n)&&this.connus)this.arrive(this.gens[k].n);});
        this.connus=new Set(Object.values(this.gens).map(g=>g.q+g.n));
        if(this.id)this.relie();
        this.peint();
      });
    }else this.connus=null;
    this.peint();
  },

  // ── Rejoindre ──
  async parler(){
    if(this.flux||this.occupe||!this.c)return;
    const c=this.c;
    if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){this.dit('Vocal impossible ici : ouvrez la page dans Safari ou Chrome');return;}
    if(Object.keys(this.gens).length>=this.MAX){this.dit('Le vocal est complet ('+this.MAX+' personnes)');return;}
    this.occupe=true;this.peint();
    try{
      try{if(navigator.audioSession)navigator.audioSession.type='play-and-record';}catch(e){}
      /* Créé pendant l'appui, sinon l'iPhone le laisse muet */
      this.ctx=new(window.AudioContext||window.webkitAudioContext)();this.ctx.resume?.().catch(()=>{});
      const f=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
      if(this.c!==c){f.getTracks().forEach(t=>t.stop());this.nettoieAudio();return;}
      this.flux=f;this.muet=false;
      this.ecouteMoi();
      this.conn=s=>{if(s.val())this.inscrit();};
      FBDB.ref('.info/connected').on('value',this.conn);
    }catch(e){
      this.nettoieAudio();
      this.dit(e.name==='NotAllowedError'?'Micro refusé : autorisez-le pour parler':e.name==='NotFoundError'?'Aucun micro trouvé':'Le micro ne répond pas');
    }finally{this.occupe=false;this.peint();}
  },
  /* À chaque connexion (ou retour de réseau) : nouvelle identité, on se relie à tout le monde */
  inscrit(){
    this.desinscrit();
    const c=this.c,moi=c.ref('voix/gens').push(),id=this.id=moi.key,boite=this.boite=c.ref('voix/lettres/'+id);
    moi.onDisconnect().remove();boite.onDisconnect().remove();
    boite.on('child_added',s=>{const m=s.val();s.ref.remove();if(m&&this.id===id)this.recu(m);});
    this.moi=moi;
    moi.set({n:c.nom(),q:c.qui(),m:this.muet,ts:Date.now()});
  },
  desinscrit(){
    if(!this.id)return;
    Object.keys(this.pairs).forEach(k=>this.coupe(k));
    this.boite.off();this.boite.onDisconnect().cancel();this.boite.remove();
    this.moi.onDisconnect().cancel();this.moi.remove();
    this.id=null;
  },
  quitter(){
    if(!this.flux)return;
    FBDB.ref('.info/connected').off('value',this.conn);
    this.desinscrit();
    this.flux.getTracks().forEach(t=>t.stop());this.flux=null;
    this.nettoieAudio();this.peint();
  },
  nettoieAudio(){
    clearInterval(this.oreille);this.parle={};
    this.ctx?.close?.().catch(()=>{});this.ctx=null;
    try{if(navigator.audioSession)navigator.audioSession.type='ambient';}catch(e){}
  },
  micro(){
    if(!this.flux)return;
    this.muet=!this.muet;
    this.flux.getAudioTracks().forEach(t=>t.enabled=!this.muet);
    this.moi?.child('m').set(this.muet);
    this.peint();
  },

  // ── Liaisons : le dernier arrivé appelle les autres ──
  relie(){
    Object.keys(this.pairs).forEach(k=>{if(!this.gens[k]&&Date.now()-this.pairs[k].ne>8000)this.coupe(k);else if(!this.gens[k]&&this.pairs[k].vu)this.coupe(k);});
    if(!this.gens[this.id])return;
    Object.keys(this.gens).forEach(k=>{
      if(k===this.id)return;
      if(!this.pairs[k]&&this.id>k)this.appelle(this.pair(k));
      if(this.pairs[k])this.pairs[k].vu=true;
    });
  },
  poste(a,t,d){this.c.ref('voix/lettres/'+a).push({de:this.id,t,d:JSON.stringify(d)});},
  pair(k){
    if(this.pairs[k])return this.pairs[k];
    const pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]});
    const p=this.pairs[k]={k,pc,attente:[],suite:Promise.resolve(),ne:Date.now(),essais:0,appelant:this.id>k};
    const son=p.son=document.createElement('audio');
    son.autoplay=true;son.setAttribute('playsinline','');son.style.display='none';document.body.appendChild(son);
    this.flux.getTracks().forEach(t=>pc.addTrack(t,this.flux));
    pc.ontrack=e=>{son.srcObject=e.streams[0]||new MediaStream([e.track]);son.play().catch(()=>{});};
    pc.onicecandidate=e=>{if(e.candidate&&this.pairs[k]===p)this.poste(k,'ice',e.candidate);};
    const canal=c=>{p.canal=c;c.onmessage=e=>{this.parle[k]=e.data==='1';this.peintVoix();};c.onopen=()=>c.send(this.parle[this.id]?'1':'0');};
    if(p.appelant)canal(pc.createDataChannel('voix'));else pc.ondatachannel=e=>canal(e.channel);
    pc.onconnectionstatechange=()=>{
      if(this.pairs[k]!==p)return;
      const s=pc.connectionState;
      if(s==='connected'){p.essais=0;p.rate=false;clearTimeout(p.t);this.peint();}
      if(s==='failed'||s==='disconnected'){
        clearTimeout(p.t);
        p.t=setTimeout(()=>{
          if(this.pairs[k]!==p||pc.connectionState==='connected')return;
          if(p.appelant&&p.essais++<3)this.appelle(p,true);
          else if(pc.connectionState==='failed'&&!p.rate){p.rate=true;this.dit('Pas de son avec '+(this.gens[k]?.n||'un joueur')+' : essayez en Wi-Fi');this.peint();}
        },s==='failed'?200:4000);
      }
    };
    return p;
  },
  appelle(p,relance){
    p.suite=p.suite.then(async()=>{
      const o=await p.pc.createOffer({iceRestart:!!relance});
      await p.pc.setLocalDescription(o);this.poste(p.k,'offre',o);
    }).catch(e=>console.warn('vocal',e));
  },
  recu(m){
    if(m.t!=='offre'&&!this.pairs[m.de])return;
    const p=this.pair(m.de),d=JSON.parse(m.d);
    p.suite=p.suite.then(async()=>{
      if(m.t==='ice'){if(p.pc.remoteDescription)await p.pc.addIceCandidate(d);else p.attente.push(d);return;}
      await p.pc.setRemoteDescription(d);
      for(const i of p.attente.splice(0))await p.pc.addIceCandidate(i);
      if(m.t==='offre'){const r=await p.pc.createAnswer();await p.pc.setLocalDescription(r);this.poste(p.k,'reponse',r);}
    }).catch(e=>console.warn('vocal',e));
  },
  coupe(k){
    const p=this.pairs[k];if(!p)return;
    delete this.pairs[k];delete this.parle[k];clearTimeout(p.t);
    p.pc.close();p.son.srcObject=null;p.son.remove();
  },

  // ── Qui parle : chacun mesure son propre micro et prévient les autres ──
  ecouteMoi(){
    const a=this.ctx.createAnalyser();a.fftSize=512;
    this.ctx.createMediaStreamSource(this.flux).connect(a);
    const b=new Uint8Array(a.fftSize);let fin=0;
    this.oreille=setInterval(()=>{
      a.getByteTimeDomainData(b);
      let s=0;for(const v of b)s+=(v-128)*(v-128);
      const t=Date.now();
      if(!this.muet&&Math.sqrt(s/b.length)/128>.02)fin=t+450;
      const p=t<fin&&!this.muet;
      if(p===!!this.parle[this.id]||!this.id)return;
      this.parle[this.id]=p;
      Object.values(this.pairs).forEach(x=>{if(x.canal?.readyState==='open')x.canal.send(p?'1':'0');});
      this.peintVoix();
    },110);
  },

  // ── Affichage ──
  peint(){
    const g=Object.entries(this.gens),autres=g.filter(([k])=>k!==this.id).length,en=this.actif();
    document.querySelectorAll('.vxbar').forEach(e=>{
      e.innerHTML=!this.c?'':en?`<button class="vx ${this.muet?'non':'oui'}" onclick="Vocal.micro()" aria-pressed="${!this.muet}" aria-label="${this.muet?'Rallumer mon micro':'Couper mon micro'}">${this.svg(this.muet?'coupe':'mic')}</button><button class="vx fin" onclick="Vocal.quitter()" aria-label="Quitter le vocal">${this.svg('fin')}</button>`
        :`<button class="vx${autres?' appel':''}" onclick="Vocal.parler()" ${this.occupe?'disabled':''}>${this.svg('mic')} ${this.occupe?'…':'Parler'}${autres?' <b>'+autres+'</b>':''}</button>`;
      if('tous' in e.dataset&&g.length)e.insertAdjacentHTML('beforeend',g.map(([k,x])=>`<span class="vxn" data-v="${k}">${this.txt(x.n)}${x.m?' 🔇':''}</span>`).join(''));
    });
    /* Les spectateurs en vocal n'ont pas de case à eux : on les ajoute après les joueurs */
    document.querySelectorAll('.vxgens').forEach(e=>e.innerHTML=g.filter(([,x])=>x.q==='s').map(([k,x])=>`<span class="vxn" data-v="${k}">${this.txt(x.n)}${x.m?' 🔇':''}</span>`).join(''));
    this.peintVoix();
  },
  peintVoix(){
    const j={};
    Object.entries(this.gens).forEach(([k,x])=>{if(x.q!=='s')j[x.q]=[k,x.m];});
    document.querySelectorAll('[data-j]').forEach(e=>{
      const v=j['j'+e.dataset.j];
      e.classList.toggle('vocal',!!v);e.classList.toggle('vmuet',!!v&&!!v[1]);
      e.classList.toggle('parle',!!v&&!v[1]&&!!this.parle[v[0]]);
    });
    document.querySelectorAll('[data-v]').forEach(e=>e.classList.toggle('parle',!!this.parle[e.dataset.v]&&!this.gens[e.dataset.v]?.m));
  }
};
document.head.insertAdjacentHTML('beforeend',`<style>
  .vxbar{display:flex;gap:4px;flex:none}
  .joueurs .vxbar{position:sticky;left:0;z-index:1;background:#eef1f8;border-radius:9px}
  .vxbar[data-tous]{flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;margin:12px 0}
  button.vx,.joueurs button.vx{flex:none;display:flex;align-items:center;justify-content:center;gap:4px;min-height:30px;min-width:40px;padding:0 9px;border:0;border-radius:9px;font-size:13px;font-weight:700;color:#fff;background:#1c7c43;cursor:pointer}
  .vxbar[data-tous] button.vx{min-height:44px;min-width:52px;padding:0 16px;font-size:15px;border-radius:12px}
  button.vx.non,.joueurs button.vx.non{background:#c8102e}
  button.vx.fin,.joueurs button.vx.fin{background:#4a5476}
  button.vx:disabled{opacity:.6}
  button.vx b{margin:0!important;min-width:18px;border-radius:9px;background:#fff;color:#1c7c43;font-size:12px;line-height:18px}
  button.vx.appel{animation:vxappel 1.2s ease-in-out infinite}
  @keyframes vxappel{50%{box-shadow:0 0 0 3px #57e08a}}
  .vxbar:empty{display:none}
  #vxdit{position:fixed;pointer-events:none;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));z-index:90;transform:translate(-50%,80px);max-width:calc(100vw - 24px);width:max-content;padding:11px 18px;border-radius:14px;background:#fff;color:#14204a;font-size:15px;font-weight:700;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.5);opacity:0;visibility:hidden;transition:.25s}
  #vxdit.vis{transform:translate(-50%,0);opacity:1;visibility:visible}
  .vxgens{display:flex;gap:4px;flex:none}.vxgens:empty{display:none}
  .vxn{display:flex;align-items:center;padding:0 10px;min-height:30px;border-radius:9px;font-size:13px;font-weight:600;white-space:nowrap;background:#dfe5f2;color:#4a5476}
  [data-j].vocal::before{content:'';display:inline-block;width:8px;height:8px;margin-right:5px;border-radius:50%;background:#1c9a50}
  [data-j].vmuet::before{background:none;box-shadow:inset 0 0 0 2px #c8102e}
  .joueurs [data-j].parle,.vxn.parle{box-shadow:inset 0 0 0 3px #1fb35c;animation:vxparle .7s ease-in-out infinite}
  @keyframes vxparle{50%{box-shadow:inset 0 0 0 3px #1fb35c,0 0 10px 2px rgba(60,220,120,.9)}}
  @media (prefers-reduced-motion:reduce){button.vx.appel,.parle{animation:none!important}}
</style>`);
addEventListener('pagehide',()=>{if(Vocal.id)Vocal.moi.remove();});
