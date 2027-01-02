import * as T from './three.module.min.js';

/* Unité = 1 arête de dé. Le plan z=0 est la surface de l'écran, x à droite, y vers le haut. */

const FACE_ORDER = [2, 5, 3, 4, 1, 6]; // ordre des groupes de BoxGeometry : +x -x +y -y +z -z
const FACE_NORMAL = {
  2: new T.Vector3(1, 0, 0), 5: new T.Vector3(-1, 0, 0),
  3: new T.Vector3(0, 1, 0), 4: new T.Vector3(0, -1, 0),
  1: new T.Vector3(0, 0, 1), 6: new T.Vector3(0, 0, -1),
};
const PIPS = (() => {
  const a = .26;
  return {
    1: [[0, 0]],
    2: [[-a, a], [a, -a]],
    3: [[-a, a], [0, 0], [a, -a]],
    4: [[-a, a], [a, a], [-a, -a], [a, -a]],
    5: [[-a, a], [a, a], [0, 0], [-a, -a], [a, -a]],
    6: [[-a, a], [a, a], [-a, 0], [a, 0], [-a, -a], [a, -a]],
  };
})();
const pipRadius = v => (v === 1 ? .125 : .098);

/* ───────── Géométrie : cube à coins arrondis, UV rangées dans un atlas 3 × 2 ───────── */
function dieGeometry() {
  const S = 14, R = .17, g = new T.BoxGeometry(1, 1, 1, S, S, S);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  const v = new T.Vector3(), c = new T.Vector3(), k = .5 - R;
  const perFace = p.count / 6;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(T.MathUtils.clamp(v.x, -k, k), T.MathUtils.clamp(v.y, -k, k), T.MathUtils.clamp(v.z, -k, k));
    v.sub(c).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, c.x + v.x * R, c.y + v.y * R, c.z + v.z * R);
    const f = Math.floor(i / perFace);
    uv.setXY(i, (f % 3 + uv.getX(i)) / 3, ((f < 3 ? 1 : 0) + uv.getY(i)) / 2);
  }
  return g;
}

/* ───────── Matières ───────── */
const CELL = 256;
function seeded(s) { return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296; }

const paint = {
  plain: (a) => (c) => { c.fillStyle = a; c.fillRect(0, 0, CELL, CELL); },
  wood: (c, f) => {
    const r = seeded(77 + f * 13);
    c.fillStyle = '#c98d55'; c.fillRect(0, 0, CELL, CELL);
    for (let i = 0; i < 46; i++) {
      const y = i * 6 - 10 + r() * 5, amp = 3 + r() * 6, ph = r() * 6;
      c.strokeStyle = `rgba(${86 + r() * 30 | 0},${42 + r() * 18 | 0},14,${.12 + r() * .34})`;
      c.lineWidth = .8 + r() * 2.6;
      c.beginPath();
      for (let x = 0; x <= CELL; x += 8) c.lineTo(x, y + Math.sin(x / 58 + ph) * amp + Math.sin(x / 23 + ph * 2) * 1.2);
      c.stroke();
    }
  },
  brushed: (c, f) => {
    const r = seeded(31 + f * 7);
    c.fillStyle = '#c3c8cf'; c.fillRect(0, 0, CELL, CELL);
    for (let i = 0; i < 520; i++) {
      c.fillStyle = r() > .5 ? 'rgba(255,255,255,.10)' : 'rgba(40,46,58,.10)';
      c.fillRect(r() * CELL - 60, r() * CELL, 60 + r() * 180, 1);
    }
  },
  gem: (core, edge) => (c) => {
    const g = c.createRadialGradient(CELL * .42, CELL * .4, 10, CELL / 2, CELL / 2, CELL * .72);
    g.addColorStop(0, core); g.addColorStop(1, edge);
    c.fillStyle = g; c.fillRect(0, 0, CELL, CELL);
  },
};

const SKINS = {
  '':       { body: paint.plain('#fff6e2'), pip: '#15130f', rough: .34, coat: .55 },
  bois:     { body: paint.wood, pip: '#2b1206', rough: .52, coat: .35 },
  metal:    { body: paint.brushed, pip: '#15171b', rough: .3, metal: 1, coat: 0 },
  or:       { body: paint.plain('#f3b63a'), pip: '#3b1d00', rough: .2, metal: 1, coat: .3 },
  obsi:     { body: paint.gem('#2c2547', '#0d0b18'), pip: '#f0c659', rough: .1, coat: 1, pipGlow: .25 },
  rubis:    { body: paint.gem('#e0182c', '#7a0010'), pip: '#ffffff', rough: .08, coat: 1, glow: .5, pipGlow: .35 },
  neon:     { body: paint.plain('#0b0c18'), pip: '#00ffc8', rough: .22, coat: .8, pipGlow: 1.5, edge: '#00ffc8' },
  cristal:  { body: paint.gem('#eaf6ff', '#8fc4f2'), pip: '#0c3f96', rough: .05, coat: 1, glow: .22 },
  emeraude: { body: paint.gem('#1fbf62', '#04511f'), pip: '#ffffff', rough: .08, coat: 1, glow: .45, pipGlow: .35 },
};

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* Creux des points : une calotte sphérique, identique pour toutes les matières */
let normalTex = null;
function pipNormals() {
  if (normalTex) return normalTex;
  const c = canvas(CELL * 3, CELL * 2), x = c.getContext('2d'), im = x.createImageData(c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = 128; d[i + 2] = d[i + 3] = 255; }
  FACE_ORDER.forEach((v, f) => {
    const ox = (f % 3) * CELL, oy = f < 3 ? 0 : CELL, R = pipRadius(v) * CELL;
    PIPS[v].forEach(([px, py]) => {
      const cx = ox + (px + .5) * CELL, cy = oy + (.5 - py) * CELL;
      for (let j = Math.floor(cy - R); j <= cy + R; j++) for (let i = Math.floor(cx - R); i <= cx + R; i++) {
        const dx = (i + .5 - cx) / R, dy = -(j + .5 - cy) / R, q = Math.hypot(dx, dy);
        if (q >= 1) continue;
        const k = 1.15 * Math.min(1, (1 - q) * 7);
        const nx = -dx * k, ny = -dy * k, l = Math.hypot(nx, ny, 1), o = (j * c.width + i) * 4;
        d[o] = 128 + nx / l * 127; d[o + 1] = 128 + ny / l * 127; d[o + 2] = 128 + 127 / l;
      }
    });
  });
  x.putImageData(im, 0, 0);
  normalTex = new T.CanvasTexture(c);
  normalTex.anisotropy = 8;
  return normalTex;
}

const matCache = {};
function material(id) {
  if (matCache[id]) return matCache[id];
  const s = SKINS[id] || SKINS[''];
  const col = canvas(CELL * 3, CELL * 2), glow = canvas(CELL * 3, CELL * 2);
  const c = col.getContext('2d'), e = glow.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, glow.width, glow.height);
  FACE_ORDER.forEach((v, f) => {
    const ox = (f % 3) * CELL, oy = f < 3 ? 0 : CELL;
    c.save(); c.translate(ox, oy); c.beginPath(); c.rect(0, 0, CELL, CELL); c.clip(); s.body(c, f); c.restore();
    if (s.glow) { e.globalAlpha = s.glow; e.drawImage(col, ox, oy, CELL, CELL, ox, oy, CELL, CELL); e.globalAlpha = 1; }
    if (s.edge) {
      e.strokeStyle = s.edge; e.lineWidth = 5; e.globalAlpha = .75;
      e.beginPath(); e.roundRect(ox + 23, oy + 23, CELL - 46, CELL - 46, 26); e.stroke(); e.globalAlpha = 1;
    }
    PIPS[v].forEach(([px, py]) => {
      const cx = ox + (px + .5) * CELL, cy = oy + (.5 - py) * CELL, r = pipRadius(v) * CELL;
      c.fillStyle = s.pip; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
      e.globalAlpha = Math.min(1, s.pipGlow || 0);
      e.fillStyle = s.pipGlow ? s.pip : '#000';
      if (!s.pipGlow) e.globalAlpha = 1;
      e.beginPath(); e.arc(cx, cy, r, 0, 7); e.fill(); e.globalAlpha = 1;
    });
  });
  const map = new T.CanvasTexture(col), em = new T.CanvasTexture(glow);
  map.colorSpace = em.colorSpace = T.SRGBColorSpace;
  map.anisotropy = em.anisotropy = 8;
  return matCache[id] = new T.MeshPhysicalMaterial({
    map, normalMap: pipNormals(), emissiveMap: em, emissive: 0xffffff,
    emissiveIntensity: Math.max(1, s.pipGlow || 0),
    roughness: s.rough, metalness: s.metal || 0,
    clearcoat: s.coat, clearcoatRoughness: .12, envMapIntensity: s.metal ? 1 : .75,
  });
}

/* Reflets : une grande lampe au-dessus, bleu à gauche et rouge à droite comme le fond du jeu */
function studio(renderer) {
  const sc = new T.Scene();
  sc.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: 0x3a3d46, side: T.BackSide })));
  const panel = (color, k, w, h, x, y, z) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m);
  };
  panel('#fff6e6', 9, 6, 4, -3, 5, 8);
  panel('#ffffff', 3, 9, 2, 2, -7, 5);
  panel('#2b5cff', 7, 4, 9, -9, 0, 2);
  panel('#ff2a2a', 6, 4, 9, 9, 0, 2);
  const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(sc, .03);
  pm.dispose();
  return rt.texture;
}

/* ───────── Physique : cubes rigides, murs, chocs entre dés ───────── */
const G = 78, REST = .42, MU = .32, IINV = 6, RC = .17, CORNER = .5 - RC;
const CORNERS = [];
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) CORNERS.push(new T.Vector3(x, y, z).multiplyScalar(CORNER));

function simulate(bodies, statics, box, duration) {
  const dt = 1 / 240, frames = [], r = new T.Vector3(), vp = new T.Vector3(), t = new T.Vector3(), n = new T.Vector3(), im = new T.Vector3(), dq = new T.Quaternion();
  /* Chocs relevés pour le son : { t, type, force 0..1, x }, un seul par contact rapproché */
  const hits = [], recent = new Map();
  let now = 0;
  const note = (key, type, speed, min, x) => {
    if (speed < min) return;
    const force = Math.min(1, speed / 15), old = recent.get(key);
    if (old && now - old.t < .032) { old.force = Math.max(old.force, force); return; }
    const h = { t: now, type, force, x };
    recent.set(key, h); hits.push(h);
  };
  const contact = (b, normal, depth) => {
    vp.copy(b.w).cross(r).add(b.v);
    const vn = vp.dot(normal);
    b.p.addScaledVector(normal, depth * .35);
    if (vn >= 0) return;
    if (normal.z) note('s' + b.n, 'tapis', -vn, 1.3, b.p.x); else note('m' + b.n, 'bord', -vn, 1.5, b.p.x);
    const e = -vn > 2.2 ? REST : 0;
    const jn = -(1 + e) * vn / (1 + IINV * t.copy(r).cross(normal).lengthSq());
    im.copy(normal).multiplyScalar(jn);
    t.copy(vp).addScaledVector(normal, -vn);
    const vt = t.length();
    if (vt > 1e-4) {
      t.multiplyScalar(1 / vt);
      const kt = 1 + IINV * n.copy(r).cross(t).lengthSq();
      im.addScaledVector(t, -Math.min(MU * jn, vt / kt));
    }
    b.v.add(im);
    b.w.addScaledVector(n.copy(r).cross(im), IINV);
  };
  const UP = new T.Vector3(0, 0, 1), WX0 = new T.Vector3(1, 0, 0), WX1 = new T.Vector3(-1, 0, 0), WY0 = new T.Vector3(0, 1, 0), WY1 = new T.Vector3(0, -1, 0);
  const hit = new T.Vector3();
  bodies.forEach((b, i) => { b.n = i; });
  for (let s = 0; s <= duration * 240; s++) {
    now = s * dt;
    if (s % 4 === 0) frames.push(bodies.map(b => ({ p: b.p.clone(), q: b.q.clone() })));
    for (const b of bodies) {
      if (s * dt < b.delay) continue;
      b.v.z -= G * dt;
      b.p.addScaledVector(b.v, dt);
      const wl = b.w.length();
      if (wl > 1e-5) b.q.premultiply(dq.setFromAxisAngle(t.copy(b.w).multiplyScalar(1 / wl), wl * dt)).normalize();
      b.v.multiplyScalar(1 - .25 * dt); b.w.multiplyScalar(1 - .9 * dt);
      for (const c of CORNERS) {
        const at = (normal, limit, coord) => {
          r.copy(c).applyQuaternion(b.q);
          const d = limit - (r[coord] + b.p[coord]) * (normal[coord]) + RC;
          if (d > 0) { r.addScaledVector(normal, -RC); contact(b, normal, d); }
        };
        at(UP, 0, 'z');
        if (b.in) { at(WX0, box.x0, 'x'); at(WX1, -box.x1, 'x'); at(WY0, box.y0, 'y'); at(WY1, -box.y1, 'y'); }
      }
      if (!b.in && b.p.x < box.x1 - .8) b.in = true;
    }
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (s * dt < a.delay) continue;
      for (let j = i + 1; j < bodies.length + statics.length; j++) {
        const o = j < bodies.length ? bodies[j] : null, op = o ? o.p : statics[j - bodies.length];
        hit.copy(a.p).sub(op);
        const L = hit.length(), D = 1.16;
        if (L >= D || L < 1e-4 || (o && s * dt < o.delay)) continue;
        hit.multiplyScalar(1 / L);
        const push = (D - L) * (o ? .5 : 1);
        a.p.addScaledVector(hit, push); if (o) o.p.addScaledVector(hit, -push);
        const rel = (o ? vp.copy(a.v).sub(o.v) : vp.copy(a.v)).dot(hit);
        if (rel < 0) {
          note(i + '-' + j, 'des', -rel, 1.2, a.p.x);
          const jn = -1.4 * rel * (o ? .5 : 1);
          a.v.addScaledVector(hit, jn); if (o) o.v.addScaledVector(hit, -jn);
          a.w.add(t.set(hit.y, -hit.x, .4).multiplyScalar(jn * .5));
        }
      }
    }
  }
  frames.hits = hits;
  return frames;
}

/* ───────── Moteur ───────── */
const yawQ = [0, 1, 2, 3].map(k => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), k * Math.PI / 2));
const upQ = v => new T.Quaternion().setFromUnitVectors(FACE_NORMAL[v], FACE_NORMAL[1]);
const UPRIGHT = {}, UPY = new T.Vector3(0, 1, 0);
for (let v = 1; v <= 6; v++) UPRIGHT[v] = yawQ.map(y => y.clone().multiply(upQ(v)));
UPRIGHT[6] = yawQ.map(y => y.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI)));
const nearest = (v, q) => UPRIGHT[v].reduce((a, b) => (Math.abs(a.dot(q)) >= Math.abs(b.dot(q)) ? a : b));

export function createDice(tray, opts = {}) {
  let ABOVE = opts.above ?? 190;
  const ABOVE0 = ABOVE, BELOW = 14, TILT = .24, D = 20;
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.LinearToneMapping;
  renderer.toneMappingExposure = .82;
  const el = renderer.domElement;
  el.className = 'ycanvas';
  tray.appendChild(el);

  const scene = new T.Scene(), camera = new T.PerspectiveCamera();
  scene.environment = studio(renderer);
  const sun = new T.DirectionalLight(0xfff0d8, 1.75);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  scene.add(sun, sun.target);
  const floor = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: .46 }));
  floor.receiveShadow = true; scene.add(floor);

  const geo = dieGeometry();
  const dice = Array.from({ length: 5 }, () => {
    const m = new T.Mesh(geo, material('')); m.castShadow = true; m.visible = false; scene.add(m);
    m.userData.v = 0; return m;
  });

  let S = 44, W = 0, V = 0, H = 0, trayH = 0, token = 0, rolling = false, raf = 0;
  const slot = i => {
    const { x, y } = opts.slot(i, S);
    /* Compense la perspective : c'est le dé vu à l'écran qui est centré sur sa place */
    const k = (D - .5) / D, cam = -TILT * D;
    return new T.Vector3((x + S / 2 - W / 2) / S * k, cam + ((trayH / 2 - y - S / 2) / S - cam) * k, .5);
  };

  function layout() {
    const w = tray.clientWidth, h = tray.clientHeight;
    if (!w || !h) return false;
    const s = opts.size(w);
    /* La vue déborde du tapis pour que les dés entrent depuis le bord de l'écran */
    const box = tray.getBoundingClientRect(), bleed = Math.max(0, Math.min(140, Math.floor(Math.min(box.left, innerWidth - box.right)) + tray.clientLeft));
    const v = w + bleed * 2;
    if (w === W && v === V && h === trayH && s === S) return true;
    /* Gros dés (tablette, ordinateur) : plus de hauteur au-dessus du tapis, sans dépasser le haut de l'écran */
    ABOVE = s > 46 ? Math.max(ABOVE0, Math.min(Math.round(ABOVE0 * s / 46 * 1.3), Math.floor(box.top))) : ABOVE0;
    W = w; V = v; trayH = h; S = s; H = trayH + ABOVE + BELOW;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2.5));
    renderer.setSize(V, H, false);
    el.style.cssText = `width:${V}px;height:${H}px;left:${-bleed}px;top:${-ABOVE}px`;
    /* Projection décalée : le plan de l'écran reste au pixel près, on voit juste la tranche avant des dés */
    const near = 4, k = near / D, cy = (ABOVE - BELOW) / 2 / S, cam = -TILT * D;
    camera.position.set(0, cam, D);
    camera.projectionMatrix.makePerspective(-V / 2 / S * k, V / 2 / S * k, (cy + H / 2 / S - cam) * k, (cy - H / 2 / S - cam) * k, near, 40);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    floor.position.set(0, cy, 0); floor.scale.set(V / S * 1.2, H / S * 1.2, 1);
    sun.position.set(-3.5, cy + 5, 11); sun.target.position.set(0, cy, 0);
    const c = sun.shadow.camera;
    c.left = -V / S * .62; c.right = V / S * .62; c.top = H / S * .75; c.bottom = -H / S * .75; c.near = 1; c.far = 30;
    c.updateProjectionMatrix();
    return true;
  }
  const draw = () => renderer.render(scene, camera);
  const request = () => { if (!raf && !rolling) raf = requestAnimationFrame(() => { raf = 0; if (!rolling) draw(); }); };

  function rest(i, v) {
    const m = dice[i], u = m.userData, now = performance.now();
    /* Garde l'ancienne pose un instant : c'est elle qu'on ramasse avant de relancer */
    if (u.v !== v || !u.old || now - u.old.at > 60) u.old = { at: now, on: m.visible, p: m.position.clone(), q: m.quaternion.clone() };
    if (m.userData.v !== v) { m.quaternion.copy(UPRIGHT[v][0]); m.userData.v = v; }
    m.position.copy(slot(i)); m.scale.setScalar(1); m.visible = true;
  }

  const api = {
    el,
    get rolling() { return rolling; },
    skin(id) { dice.forEach(m => { m.material = material(id); }); request(); },
    clear() { token++; rolling = false; dice.forEach(m => { m.visible = false; m.userData.v = 0; }); request(); },
    show(values) {
      if (!layout()) return;
      if (rolling && values.every((v, i) => dice[i].userData.v === v)) return;
      token++; rolling = false;
      values.forEach((v, i) => rest(i, v));
      request();
    },
    /* Lance les dés `ids`, qui s'arrêtent sur values[i], après `wait` secondes dans la main. Résout à la fin. */
    roll(ids, values, wait = 0) {
      if (!layout() || !ids.length) return Promise.resolve();
      const me = ++token; rolling = true;
      const halfW = W / 2 / S, box = { x0: -halfW + .1, x1: halfW - .1, y0: -trayH / 2 / S + .05, y1: (trayH / 2 + (S > 46 ? Math.min(ABOVE / 1.3, ABOVE0 * S / 46) : ABOVE) * .62) / S };
      const statics = [];
      values.forEach((v, i) => { rest(i, v); if (!ids.includes(i)) statics.push(slot(i)); });
      const rnd = (a, b) => a + Math.random() * (b - a);
      const bodies = ids.map((id, k) => ({
        p: new T.Vector3(V / 2 / S + .9 + (k % 2) * .9, rnd(.6, 2.6) + (k % 3) * .35, rnd(1.4, 2.6) + k * .12),
        v: new T.Vector3(-rnd(14, 20) * Math.max(1, halfW / 4.4), rnd(-1, 6), rnd(1, 6)),
        w: new T.Vector3(rnd(-10, 10), -rnd(14, 26), rnd(-9, 9)),
        q: new T.Quaternion().random(), delay: k * .035, in: false,
      }));
      const T1 = .92 + ids.length * .035, T2 = .3, frames = simulate(bodies, statics, box, T1), last = frames[frames.length - 1];
      const plan = ids.map((id, k) => {
        const q = last[k].q, up = new T.Vector3(0, 0, 1).applyQuaternion(q.clone().invert());
        let top = 1, best = -2;
        for (let v = 1; v <= 6; v++) { const d = FACE_NORMAL[v].dot(up); if (d > best) { best = d; top = v; } }
        /* Le dé physique s'est posé sur `top` : on tourne ses faces pour y afficher la valeur tirée */
        const fix = UPRIGHT[top][0].clone().invert().multiply(UPRIGHT[values[id]][0]);
        const qEnd = nearest(values[id], q.clone().multiply(fix)).clone();
        const from = last[k].p.clone(), to = slot(id);
        return { m: dice[id], fix, qLast: q.clone().multiply(fix), qEnd, from, to, k };
      });
      opts.hits?.([...frames.hits.map(h => ({ ...h, t: h.t + wait, x: h.x / halfW })), ...plan.map(d => ({ t: wait + T1 + T2 - .05 + Math.random() * .07, type: 'pose', force: .12 + Math.random() * .16, x: d.to.x / halfW }))]);
      return new Promise(done => {
        const start = performance.now(), t0 = start + wait * 1000, q = new T.Quaternion();
        let inHand = wait > 0;
        /* La main ramasse les dés : ils filent vers le bord droit, d'où ils seront relancés */
        const pick = plan.map(({ m }) => ({ m, ...m.userData.old }));
        const gather = now => pick.forEach(({ m, on, p, q: from }, k) => {
          const u = Math.min(1, Math.max(0, (now - start - k * 14) / 210)), s = u * u;
          m.visible = on && u < 1;
          m.position.set(p.x + (V / 2 / S + 1.2 - p.x) * s, p.y + s * .9, p.z + Math.sin(Math.PI * u) * .8 + s);
          m.quaternion.copy(from);
          m.rotateOnWorldAxis(UPY, s * 1.4);
        });
        if (inHand) gather(start);
        const step = now => {
          if (me !== token) { done(); return; }
          if (now < t0) { gather(now); draw(); requestAnimationFrame(step); return; }
          if (inHand) { inHand = false; plan.forEach(({ m }) => { m.visible = true; }); }
          const t = Math.max(0, (now - t0) / 1000);
          if (t < T1) {
            const f = Math.min(frames.length - 2, Math.floor(t * 60)), a = Math.min(1, t * 60 - f);
            plan.forEach(({ m, fix, k }) => {
              const A = frames[f][k], B = frames[f + 1][k];
              m.position.lerpVectors(A.p, B.p, a);
              m.quaternion.copy(q.slerpQuaternions(A.q, B.q, a)).multiply(fix);
            });
          } else {
            const u = Math.min(1, (t - T1) / T2), s = u * u * (3 - 2 * u);
            plan.forEach(({ m, qLast, qEnd, from, to }) => {
              m.position.lerpVectors(from, to, s);
              m.position.z += Math.sin(Math.PI * u) * Math.min(1.1, .25 + from.distanceTo(to) * .22);
              m.quaternion.slerpQuaternions(qLast, qEnd, s);
            });
            if (u >= 1) { rolling = false; draw(); done(); return; }
          }
          draw(); requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        /* Onglet en arrière-plan : requestAnimationFrame s'arrête, la partie ne doit pas rester bloquée */
        setTimeout(() => {
          if (me !== token || !rolling) { done(); return; }
          plan.forEach(({ m, qEnd, to }) => { m.visible = true; m.position.copy(to); m.quaternion.copy(qEnd); });
          token++; rolling = false; draw(); done();
        }, (wait + T1 + T2) * 1000 + 700);
      });
    },
  };
  el.addEventListener('webglcontextlost', e => { e.preventDefault(); opts.lost?.(); });
  return api;
}
