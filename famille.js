/* Entrée de l'espace famille.
   Le code n'est écrit nulle part : il est transformé en clé, et la base ne répond qu'à la bonne clé.
   Changer le code : outils/code-famille.command. Après une modification, augmenter le ?v= dans les pages. */
const Famille={
  url:'https://yams-cedmad-default-rtdb.europe-west1.firebasedatabase.app',
  page:location.href,
  cle:(()=>{try{return localStorage.getItem('famille');}catch(e){return null;}})(),
  async calcule(code){
    const net=code.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,''),t=new TextEncoder();
    const k=await crypto.subtle.importKey('raw',t.encode(net),'PBKDF2',false,['deriveBits']);
    const b=await crypto.subtle.deriveBits({name:'PBKDF2',salt:t.encode('jeux-maduli'),iterations:200000,hash:'SHA-256'},k,256);
    return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
  },
  /* true : bonne clé, false : refusée. Sans internet, l'appel échoue. */
  async verifie(cle){
    const r=await fetch(this.url+'/f/'+cle+'/ok.json',{cache:'no-store'});
    if(r.ok)return true;
    if(r.status===401||r.status===403)return false;
    throw new Error(r.status);
  },
  /* La base, limitée au coin réservé à la famille */
  base(db){
    return{ref:p=>db.ref(p.startsWith('.info')?p:'f/'+(this.cle||'aucune')+'/'+p),goOffline:()=>db.goOffline(),goOnline:()=>db.goOnline()};
  },
  porte(texte){
    if(document.getElementById('porte'))return;
    document.head.insertAdjacentHTML('beforeend',`<style>
      #porte{position:fixed;inset:0;z-index:200;overflow:auto;text-align:center;padding:max(14svh,40px) 18px 28px;background:#07060f url('bg.jpg') center/cover no-repeat}
      #porte form{display:flex;flex-direction:column;gap:12px;max-width:340px;margin:28px auto 0;padding:20px 18px;border-radius:20px;background:rgba(12,14,34,.72);border:1px solid rgba(255,255,255,.22);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}
      #porte p{margin:0;font-size:15px;line-height:1.4;color:rgba(255,255,255,.8)}
      body.ferme{overflow:hidden}</style>`);
    document.body.classList.add('ferme');
    document.body.insertAdjacentHTML('beforeend',`<div id="porte" role="dialog" aria-modal="true" aria-label="Code famille">
      <div class="titre">Jeux Maduli</div><div class="signe">par Cedmad</div>
      <form><p>${texte}</p>
      <input class="yninput" type="text" placeholder="Code famille" aria-label="Code famille" maxlength="60" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false">
      <button class="bp">Entrer</button><div class="netmsg" role="status"></div></form></div>`);
    const f=document.querySelector('#porte form'),i=f.querySelector('input'),b=f.querySelector('button'),m=f.querySelector('.netmsg');
    const dit=(t,err)=>{m.textContent=t;m.classList.toggle('err',!!err);};
    f.onsubmit=async e=>{
      e.preventDefault();
      if(!i.value.trim()){dit('Entrez le code famille.',1);return;}
      b.disabled=true;dit('Vérification…');
      try{
        const cle=await this.calcule(i.value);
        if(await this.verifie(cle)){localStorage.setItem('famille',cle);if(location.href===this.page)location.reload();else location.replace(this.page);return;}
        dit('Ce n\'est pas le bon code.',1);i.select();
      }catch(e){dit('Connexion impossible. Vérifiez internet.',1);}
      b.disabled=false;
    };
  }
};
if(!Famille.cle)Famille.porte('Cet espace est réservé à la famille. Le code est demandé une seule fois sur ce téléphone.');
else Famille.verifie(Famille.cle).then(ok=>{
  if(ok)return;
  localStorage.removeItem('famille');Famille.cle=null;
  Famille.porte('Le code famille a changé. Entrez le nouveau.');
}).catch(()=>{});
