/* Cartes italiennes de la famille (scopa, sept et demi) : cartes-it.webp, 10 colonnes (as à roi) et 4 rangées (deniers, coupes, épées, bâtons),
   montée par _archives/cartes-italiennes/figures.py à partir des images de Cédric. Après une modification, augmenter le ?v= dans les pages (et celui de l'image ici).
   Une carte = 0 à 39 : couleur × 10 + valeur − 1 ; 0 deniers, 1 coupes, 2 épées, 3 bâtons ; 8 valet, 9 cavalier, 10 roi. −1 = de dos. */
const Ital=(()=>{
const COULEURS=['deniers','coupes','épées','bâtons'];
const nom=c=>{const v=c%10+1;return(['','As','2','3','4','5','6','7','Valet','Cavalier','Roi'][v])+' de '+COULEURS[c/10|0];};
document.head.insertAdjacentHTML('beforeend',`<style>
  .ci{position:relative;width:56px;aspect-ratio:210/322;flex:none;border-radius:9%/5.900%;background:#fffdf5 url(cartes-it.webp?v=1) 0 0/1000% 400%;box-shadow:0 1px 4px rgba(0,0,0,.5),0 0 0 .5px rgba(0,0,0,.35)}
  .ci.verso{background:#fffdf5 url(dos-it.webp?v=1) 0 0/100% 100%}
</style>`);
['cartes-it.webp?v=1','dos-it.webp?v=1'].forEach(u=>new Image().src=u);
const carte=(c,cl='',st='')=>c<0?`<div class="ci verso ${cl}" style="${st}" role="img" aria-label="Carte cachée"></div>`:`<div class="ci ${cl}" data-c="${c}" style="background-position:${(c%10)*100/9}% ${(c/10|0)*100/3}%;${st}" role="img" aria-label="${nom(c)}"></div>`;
return{COULEURS,nom,carte};
})();
