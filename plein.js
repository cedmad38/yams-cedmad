/* Plein écran : un bouton dans chaque jeu et sur l'accueil (tablette et ordinateur).
   Changer de page fait sortir du plein écran : on y retourne au premier toucher de la page suivante. */
(()=>{
  const R=document.documentElement,va=R.requestFullscreen||R.webkitRequestFullscreen,sort=document.exitFullscreen||document.webkitExitFullscreen;
  const dedans=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
  /* Ouvert depuis l'icône de l'écran d'accueil : déjà en plein écran */
  const appli=!dedans()&&matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches;
  const petit=Math.min(screen.width,screen.height)<500;
  if(!va||document.fullscreenEnabled===false||appli||petit)return;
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
    const b=document.createElement('button');b.type='button';b.className='bi plein';
    b.onclick=e=>{e.stopPropagation();if(dedans()){veut(false);sort.call(document);}else{veut(true);entre();}};
    boutons.push(b);return b;
  }
  let fin=0;
  const change=()=>{peint();clearTimeout(fin);if(!dedans())fin=setTimeout(()=>{if(!dedans())veut(false);},600);};
  document.addEventListener('fullscreenchange',change);document.addEventListener('webkitfullscreenchange',change);
  addEventListener('pagehide',()=>clearTimeout(fin));
  document.addEventListener('click',e=>{
    if(veut()&&!dedans()&&!e.target.closest?.('.plein,a'))entre();
  },true);
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelectorAll('.tete').forEach(t=>{
      const s=t.querySelector('.btson')||t.lastElementChild;
      t.insertBefore(bouton(),s);
      t.style.gridTemplateColumns='44px minmax(0,1fr)'+' 44px'.repeat(t.children.length-2);
    });
    const son=document.querySelector('.btson.coin'),b=bouton();
    b.style.cssText=`position:fixed;z-index:5;top:calc(8px + env(safe-area-inset-top));right:${son?60:8}px`;
    (son?son.parentNode:document.getElementById('accueil'))?.append(b);
    peint();
  });
})();
