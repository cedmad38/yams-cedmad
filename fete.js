/* Feux d'artifice, communs à tous les jeux. Après une modification, augmenter le ?v= dans les pages.
   Fete.yams(nom, suite)   : petit bouquet en haut de l'écran, la partie continue.
   Fete.victoire({titre, nom, perdu, dans}) : grand final de fin de partie, coupe et confettis ; un appui le ferme.
   Fete.stop() : à appeler en quittant ou en commençant une autre manche.
   Utilise les sons de la page : AC, SONS, sonPret, sonJoue, sonTampon, sonAir, sonVictoire, sonPerdu. */
const Fete={
  cours:null,attente:0,
  txt:t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  COUPE:`<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="feteor" x1="0" x2="1"><stop stop-color="#b87300"/><stop offset=".3" stop-color="#ffe9a0"/><stop offset=".55" stop-color="#f5b638"/><stop offset="1" stop-color="#a86400"/></linearGradient></defs>
    <path d="M32 24H12c0 24 9 36 26 38M88 24h20c0 24-9 36-26 38" fill="none" stroke="url(#feteor)" stroke-width="7" stroke-linecap="round"/>
    <path d="M28 12h64c0 38-8 60-32 64C36 72 28 50 28 12Z" fill="url(#feteor)"/><path d="M54 74h12l3 18H51Z" fill="url(#feteor)"/><rect x="36" y="92" width="48" height="14" rx="4" fill="#5a2c06"/><rect x="44" y="96" width="32" height="6" rx="2" fill="url(#feteor)"/>
    <path d="M60 24l5 10.500 11.500 1.500-8.500 8 2.100 11.500L60 50l-10.100 5.500L52 44l-8.500-8L55 34.500Z" fill="#fff6d2"/></svg>`,

  stop(){clearTimeout(this.attente);this.cours?.();},
  yams(nom,suite=true){
    if(this.cours)this.cours();
    this.lance({classe:'petite',html:`<b>YAMS !</b>${nom?`<span>${this.txt(nom)}</span>`:''}${suite?'<em>La partie continue !</em>':''}`,duree:2900,
      tirs:[[.5,.24,0],[.2,.3,380],[.8,.28,700],[.5,.34,1050]],n:46,rayon:.42,son:.4});
    sonAir([[0,0,.25],[4,.09,.25],[7,.18,.25],[12,.27,.7],[16,.27,.7]],.26);
  },
  /* On laisse d'abord voir le dernier coup, et finir le bouquet d'un Yams */
  victoire(o){
    clearTimeout(this.attente);
    if(o.perdu&&!this.cours)sonPerdu();
    const va=()=>{
      if(this.cours){this.attente=setTimeout(va,250);return;}
      if(!o.perdu)sonVictoire();
      this.lance({classe:'grande',html:`<div class="coupe"><i></i>${this.COUPE}</div><b>${this.txt(o.titre)}</b><span>${this.txt(o.nom)}</span>`,duree:6500,confettis:true,
        tirs:[[.5,.2,300],[.18,.3,700],[.82,.26,1100],[.34,.14,1600],[.68,.34,2000],[.5,.24,2900],[.18,.18,3050],[.82,.16,3200],[.32,.32,3350],[.68,.3,3500]],n:70,rayon:.62,son:o.perdu?.18:.55});
    };
    this.attente=setTimeout(va,o.dans??900);
  },

  petard(x,v){
    if(!sonPret())return;
    if(!SONS.petard)SONS.petard=[.09,.14,.2].map(l=>sonTampon(1,[[118,.5,.13],[74,.5,.2]],1.6,.17,l));
    const t=AC.currentTime;
    sonJoue('petard',t,v,.85+Math.random()*.3,x);
    for(let i=0;i<14;i++)sonJoue('clic',t+.25+Math.random()*.7,(.03+Math.random()*.05)*v*1.8,1.4+Math.random()*1.6,x);
  },
  lance(o){
    const calme=matchMedia('(prefers-reduced-motion:reduce)').matches,W=innerWidth,H=innerHeight,k=Math.min(2,devicePixelRatio||1);
    const d=document.createElement('div'),c=document.createElement('canvas'),g=c.getContext('2d'),grande=!!o.confettis;
    d.id='fete';d.className=o.classe;d.innerHTML=`<div role="status">${o.html}</div>`;
    c.width=W*k;c.height=H*k;g.scale(k,k);d.prepend(c);document.body.appendChild(d);
    const teintes=['#ffd45e','#ff4b4b','#4f8bff','#57e08a','#ff8ad8','#ffffff'],pts=[],pluie=[],tps=[];
    let fini=false,avant=performance.now();const t0=avant;
    const stop=this.cours=()=>{
      if(fini)return;fini=true;this.cours=null;tps.forEach(clearTimeout);removeEventListener('pointerdown',ferme,true);d.remove();
    };
    const part=()=>{d.classList.add('fin');tps.push(setTimeout(stop,450));};
    /* Un appui ferme le grand final, sans bloquer le bouton touché */
    const ferme=()=>{if(performance.now()-t0>500)part();};
    if(grande)addEventListener('pointerdown',ferme,true);
    tps.push(setTimeout(part,o.duree-450));
    if(calme)return;
    const fusees=o.tirs.map(([x,y,t],i)=>({t,x:W*(x+(Math.random()-.5)*.08),y:H*y,c:teintes[i%teintes.length],vol:.62}));
    if(grande)for(let i=0;i<110;i++)pluie.push({x:Math.random()*W,y:-20-Math.random()*H*1.5,v:H*(.28+Math.random()*.2),l:6+Math.random()*6,a:Math.random()*6,r:2+Math.random()*5,c:teintes[i%teintes.length]});
    const boum=f=>{
      const v=Math.min(W,520)*o.rayon;
      for(let i=0;i<o.n;i++){
        const a=i/o.n*Math.PI*2+Math.random()*.1,q=v*(i%3?.75+Math.random()*.25:.35+Math.random()*.2);
        pts.push({x:f.x,y:f.y,vx:Math.cos(a)*q,vy:Math.sin(a)*q,c:i%3?f.c:'#fff3c4',vie:1.05+Math.random()*.55,age:0});
      }
      this.petard(f.x/W*2-1,o.son);
    };
    /* Les confettis ont leur propre toile : la première garde des traînées */
    let g2=null;
    if(grande){const c2=c.cloneNode();c2.width=c.width;c2.height=c.height;g2=c2.getContext('2d');g2.scale(k,k);c.after(c2);}
    const image=now=>{
      if(fini)return;
      const dt=Math.min(.04,(now-avant)/1000),t=now-t0;avant=now;
      g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,'+Math.min(1,dt*7)+')';g.fillRect(0,0,W,H);
      g.globalCompositeOperation='lighter';g.lineCap='round';
      fusees.forEach(f=>{
        if(f.fait||t<f.t)return;
        const u=(t-f.t)/1000/f.vol;
        if(u>=1){f.fait=true;boum(f);return;}
        const y=H+(f.y-H)*(1-(1-u)*(1-u));
        g.strokeStyle='#ffe9b0';g.lineWidth=2.5;g.beginPath();g.moveTo(f.x,f.py||H);g.lineTo(f.x,y);g.stroke();f.py=y;
      });
      for(let i=pts.length-1;i>=0;i--){
        const p=pts[i];p.age+=dt;
        if(p.age>=p.vie){pts.splice(i,1);continue;}
        const f=Math.exp(-2.1*dt),x=p.x,y=p.y;
        p.vx*=f;p.vy=p.vy*f+150*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
        const r=1-p.age/p.vie;
        g.globalAlpha=r<.35?r/.35*(.5+Math.random()*.5):1;g.strokeStyle=p.c;g.lineWidth=1.2+2*r;
        g.beginPath();g.moveTo(x,y);g.lineTo(p.x,p.y+.1);g.stroke();
      }
      g.globalAlpha=1;
      if(g2){
        g2.clearRect(0,0,W,H);
        for(const q of pluie){
          q.y+=q.v*dt;q.a+=q.r*dt;if(q.y<-20||q.y>H+20)continue;
          const x=q.x+Math.sin(q.a*.6)*18;
          g2.setTransform(k*Math.cos(q.a),k*Math.sin(q.a),-k*Math.sin(q.a)*Math.cos(q.a*1.7),k*Math.cos(q.a)*Math.cos(q.a*1.7),k*x,k*q.y);
          g2.fillStyle=q.c;g2.fillRect(-q.l/2,-q.l*.35,q.l,q.l*.7);
        }
        g2.setTransform(k,0,0,k,0,0);
      }
      requestAnimationFrame(image);
    };
    requestAnimationFrame(image);
  }
};
document.head.insertAdjacentHTML('beforeend',`<style>
  #fete{position:fixed;inset:0;z-index:70;pointer-events:none;color:#fff;text-align:center;transition:opacity .45s}
  #fete.fin{opacity:0}
  #fete canvas{position:absolute;inset:0;width:100%;height:100%}
  #fete>div{position:absolute;left:0;right:0;padding:0 14px;animation:fetetitre .55s cubic-bezier(.2,1.6,.4,1) both}
  #fete b,#fete span,#fete em{display:block;font-style:normal;overflow-wrap:anywhere}
  #fete b{font-weight:800;line-height:1.05;letter-spacing:-1px;color:#f5b638;text-shadow:0 2px 0 #8a5200,0 5px 20px rgba(0,0,0,.9)}
  #fete.petite>div{top:14%;left:50%;right:auto;translate:-50% 0;width:max-content;max-width:calc(100vw - 28px);padding:12px 26px 14px;border-radius:20px;background:rgba(10,12,40,.88);border:2px solid #f5b638;box-shadow:0 8px 30px rgba(0,0,0,.6)}
  #fete.petite b{font-size:44px}
  #fete.petite span{font-size:19px;font-weight:700}
  #fete.petite em{margin-top:3px;font-size:16px;font-weight:600;color:#a9f0c2}
  #fete.grande{display:grid;align-items:center;background:rgba(5,5,22,.88);animation:fetefond .3s ease-out}
  #fete.grande>div{position:relative}
  #fete.grande b{font-size:min(13vw,72px)}
  #fete.grande span{margin-top:6px;font-size:min(8vw,38px);font-weight:800;text-shadow:0 2px 12px #000}
  .coupe{position:relative;width:150px;height:150px;margin:0 auto 10px}
  .coupe svg{position:relative;width:100%;height:100%;filter:drop-shadow(0 8px 14px rgba(0,0,0,.6));animation:fetecoupe 1s cubic-bezier(.3,0,.4,1) both}
  .coupe i{position:absolute;inset:-95px;border-radius:50%;background:repeating-conic-gradient(rgba(255,205,90,.34) 0 11deg,transparent 11deg 30deg);-webkit-mask:radial-gradient(circle,#000 15%,transparent 68%);mask:radial-gradient(circle,#000 15%,transparent 68%);animation:feterayon 14s linear infinite}
  @keyframes fetefond{from{opacity:0}}
  @keyframes fetetitre{from{transform:scale(.3);opacity:0}}
  @keyframes fetecoupe{0%{transform:translateY(-60vh) rotate(-25deg)}55%{transform:none}70%{transform:translateY(-22px) rotate(5deg)}85%{transform:none}93%{transform:translateY(-6px)}100%{transform:none}}
  @keyframes feterayon{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:reduce){#fete,#fete>div,.coupe svg,.coupe i{animation:none!important}}
</style>`);
