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
  if(!va||haut.fullscreenEnabled===false||appli||petit)return;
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
})();
