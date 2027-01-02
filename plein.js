/* Plein écran : un bouton dans chaque jeu et sur l'accueil (tablette et ordinateur).
   Changer de page fait sortir du plein écran : tant qu'on y est, la page suivante s'ouvre donc dans un cadre
   posé sur la première, qui garde le plein écran (« socle »). Secours : on y retourne au premier toucher. */
(()=>{
  const ici=document;
  let socle=window;
  try{if(parent!==window&&parent.__socle)socle=parent;}catch(e){}
  const interne=socle!==window,haut=socle.document;
  const R=haut.documentElement,va=R.requestFullscreen||R.webkitRequestFullscreen,sort=haut.exitFullscreen||haut.webkitExitFullscreen;
  const dedans=()=>!!(haut.fullscreenElement||haut.webkitFullscreenElement);
  /* Ouvert depuis l'icône de l'écran d'accueil (adresse de départ du manifeste) : déjà en plein écran.
     Ne pas se fier à display-mode : sur Mac il reste vrai pendant la sortie du plein écran. */
  let appli=false;
  try{if(new URLSearchParams(location.search).has('appli'))sessionStorage.setItem('appli','1');appli=sessionStorage.getItem('appli')==='1';}catch(e){}
  const petit=Math.min(screen.width,screen.height)<500;
  installer();
  if(!va||haut.fullscreenEnabled===false||(appli&&/Android/.test(navigator.userAgent))||petit)return;
  const veut=v=>{try{if(v===undefined)return sessionStorage.getItem('plein')==='1';sessionStorage.setItem('plein',v?'1':'0');}catch(e){return false;}};
  const entre=()=>{try{const p=va.call(R,{navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{});}catch(e){}};
  const trace={non:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',oui:'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5'};
  const boutons=[];
  function peint(){
    const d=dedans();
    boutons.forEach(b=>{
      b.innerHTML=`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${trace[d?'oui':'non']}"/></svg>`;
      b.title=d?'Quitter le plein écran':'Plein écran';b.setAttribute('aria-label',b.title);
    });
  }
  function bouton(){
    const b=ici.createElement('button');b.type='button';b.className='bi plein';
    b.onclick=e=>{e.stopPropagation();if(dedans()){veut(false);sort.call(haut);}else{veut(true);entre();}};
    boutons.push(b);return b;
  }
  let fin=0;
  const change=()=>{peint();clearTimeout(fin);if(!dedans())fin=setTimeout(()=>{if(!dedans())veut(false);},600);};
  haut.addEventListener('fullscreenchange',change);haut.addEventListener('webkitfullscreenchange',change);
  addEventListener('pagehide',()=>{
    clearTimeout(fin);
    haut.removeEventListener('fullscreenchange',change);haut.removeEventListener('webkitfullscreenchange',change);
  });
  function cadre(u){
    const f=haut.createElement('iframe');
    window.__socle=true;
    f.allow='fullscreen; microphone; autoplay; web-share; clipboard-write; screen-wake-lock';
    f.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483000;background:#07060f';
    /* L'adresse suit la page du cadre : recharger garde le bon jeu */
    f.onload=()=>{try{const w=f.contentWindow;history.replaceState(null,'',w.location.pathname+w.location.search);haut.title=w.document.title;w.focus();}catch(e){}};
    f.src=u;R.style.overflow='hidden';haut.body.append(f);
  }
  /* Changer de page sans perdre le plein écran */
  window.allerA=u=>{if(!interne&&dedans()&&!window.__socle)cadre(u);else location.href=u;};
  ici.addEventListener('click',e=>{
    const a=e.target.closest?.('a[href]');
    if(a&&!interne&&dedans()&&!e.metaKey&&!e.ctrlKey&&!a.target&&a.origin===location.origin){e.preventDefault();cadre(a.href);return;}
    if(veut()&&!dedans()&&!e.target.closest?.('.plein,a'))entre();
  },true);
  ici.addEventListener('DOMContentLoaded',()=>{
    ici.querySelectorAll('.tete').forEach(t=>{
      const s=t.querySelector('.btson')||t.lastElementChild;
      t.insertBefore(bouton(),s);
      t.style.gridTemplateColumns='44px minmax(0,1fr)'+' 44px'.repeat(t.children.length-2);
    });
    const son=ici.querySelector('.btson.coin'),b=bouton();
    b.style.cssText=`position:fixed;z-index:5;top:calc(8px + env(safe-area-inset-top));right:${son?60:8}px`;
    (son?son.parentNode:ici.getElementById('accueil'))?.append(b);
    peint();
  });

  /* ── Bouton « Installer » de l'accueil : pose l'icône des jeux sur la tablette ou l'ordinateur ── */
  function installer(){
    const ua=navigator.userAgent,android=/Android/.test(ua),ipad=/iPad/.test(ua)||(/Mac/.test(ua)&&navigator.maxTouchPoints>1);
    if(!interne)addEventListener('beforeinstallprompt',e=>{e.preventDefault();window.__installe=e;});
    if(appli||Math.min(screen.width,screen.height)<500)return;
    ici.addEventListener('DOMContentLoaded',()=>{
      const ac=ici.getElementById('accueil');
      if(!ac||ici.querySelector('.btson.coin'))return;
      const b=ici.createElement('button');b.type='button';b.className='bi';b.id='installer';
      b.style.cssText='position:fixed;z-index:5;left:8px;top:calc(8px + env(safe-area-inset-top));width:auto;padding:0 14px;display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700';
      b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>Installer';
      b.onclick=async()=>{
        const p=socle.__installe;
        if(p){socle.__installe=null;try{await p.prompt();const c=await p.userChoice;if(c.outcome==='accepted')b.remove();return;}catch(e){}}
        if(dedans())try{await sort.call(haut);}catch(e){}
        aide();
      };
      ac.append(b);
    });
    function aide(){
      const safari=/Safari/.test(ua)&&!/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS/.test(ua),firefox=/Firefox|FxiOS/.test(ua),samsung=/SamsungBrowser/.test(ua),chrome=/Chrome/.test(ua)&&!/Edg|OPR|SamsungBrowser|; wv\)|GSA/.test(ua);
      const l=ipad?['Touchez le bouton Partager (un carré avec une flèche vers le haut).','Choisissez « Sur l\'écran d\'accueil », puis « Ajouter ».']
        :android?(chrome?['Touchez les trois points ⋮ en haut à droite de Chrome.','Choisissez « Ajouter à l\'écran d\'accueil » ou « Installer l\'application ».','Validez avec « Installer » ou « Ajouter ».']
          :samsung?['Touchez les trois traits en bas à droite.','Choisissez « Ajouter la page à », puis « Écran d\'accueil ».']
          :['Ouvrez cette page avec l\'application Chrome.','Touchez à nouveau le bouton « Installer ».'])
        :safari?['Dans la barre de menus, tout en haut, ouvrez « Fichier ».','Choisissez « Ajouter au Dock », puis « Ajouter ».']
        :firefox?['Firefox ne sait pas installer un site.','Ouvrez cette page avec Chrome ou Safari, puis touchez « Installer ».']
        :['Ouvrez le menu ⋮ en haut à droite de Chrome.','Choisissez « Caster, enregistrer et partager », puis « Installer la page en tant qu\'application ».'];
      const d=ici.createElement('div');d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
      d.style.cssText='position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:16px;background:rgba(4,5,16,.72)';
      d.innerHTML='<div style="max-width:440px;background:#fff;color:#14204a;border-radius:20px;padding:20px 22px;text-align:left;font-size:17px;line-height:1.45"><b style="font-size:20px">Installer les jeux</b><ol style="margin:10px 0 16px;padding-left:22px">'+l.map(x=>'<li style="margin:6px 0">'+x+'</li>').join('')+'</ol><button class="bp" type="button" style="width:100%">J\'ai compris</button></div>';
      d.onclick=e=>{if(e.target===d||e.target.tagName==='BUTTON')d.remove();};
      ici.body.append(d);d.querySelector('button').focus();
    }
  }
})();
