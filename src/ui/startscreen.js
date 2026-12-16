// Startscherm: naam van je ijssalon, kleurencombinatie en je eigen poppetje.
// Ook later te openen via Stijl ("Jij"): extra kapsels, prints en accessoires koop je met sprinkels.
import * as THREE from 'three';
import { t } from '../i18n.js';
import { Person, avatarOpts, AVATAR_OPTIONS } from '../world/characters.js';

export const COMBOS = [
  { id: 'aardbei', awning: 'awning.aardbei', sign: 'sign.aardbei', staff: 'staff.aardbei', sw: ['#c4705a', '#7a3b2e', '#c4705a'] },
  { id: 'munt', awning: 'awning.mint', sign: 'sign.groen', staff: 'staff.mint', sw: ['#7f9f8c', '#4f6b5a'] },
  { id: 'bosbes', awning: 'awning.bosbes', sign: 'sign.navy', staff: 'staff.bosbes', sw: ['#7d6b8f', '#2f3e55'] },
  { id: 'mango', awning: 'awning.mango', sign: 'sign.goud', staff: 'staff.mango', sw: ['#c99a42', '#c9973b'] },
  { id: 'choco', awning: 'awning.choco', sign: 'sign.aardbei', staff: 'staff.aardbei', sw: ['#6b4a36', '#c4705a'] },
  { id: 'salie', awning: 'awning.mint', sign: 'sign.navy', staff: 'staff.mint', sw: ['#7f9f8c', '#2f3e55'] },
  { id: 'nacht', awning: 'awning.bosbes', sign: 'sign.goud', staff: 'staff.bosbes', sw: ['#2f3e55', '#c9973b'] },
  { id: 'kers', awning: 'awning.aardbei', sign: 'sign.groen', staff: 'staff.aardbei', sw: ['#b8433a', '#4f6b5a'] },
  { id: 'citroen', awning: 'awning.mango', sign: 'sign.navy', staff: 'staff.mango', sw: ['#e0c35a', '#2f3e55'] },
  { id: 'karamel', awning: 'awning.choco', sign: 'sign.goud', staff: 'staff.mango', sw: ['#a5714a', '#c9973b'] },
];

// keuzes; met een prijs = te koop met sprinkels (gratis wordt direct van jou)
const HAIRSTYLES = [
  ['short', 0],
  ['side', 0],
  ['bob', 0],
  ['long', 0],
  ['bun', 0],
  ['pony', 0],
  ['curly', 0],
  ['bald', 0],
  ['afro', 8],
  ['mohawk', 10],
];
const PATTERNS = [
  ['', 0],
  ['stripes', 6],
  ['check', 8],
  ['floral', 10],
];
const EXTRAS = [
  ['', 0],
  ['glasses', 0],
  ['beard', 0],
  ['mustache', 0],
  ['sunglasses', 6],
  ['scarf', 8],
];
const FIGURES = ['recht', 'getailleerd', 'stevig'];
const AV_TABS = ['face', 'hair', 'clothes', 'extra'];
// ruim palet voor je zaak (plus een vrije kleurkiezer)
const PALETTE = ['#c4705a', '#b8433a', '#8b2c3a', '#e9a6a0', '#d6a548', '#c99a42', '#e0c35a', '#f3e6c8', '#7f9f8c', '#4f6b5a', '#2f5d50', '#a9c3d6', '#6f8fa6', '#46566e', '#2f3e55', '#7d6b8f', '#c48ab0', '#6b4a36', '#a5714a', '#3e4a48', '#2e2e33', '#f5eee3', '#ffffff'];
const lum = (h) => {
  const n = parseInt(h.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
/** Live voorbeeld: gevel met luifel, bord met jouw naam (altijd leesbaar) en een schort. */
function previewHtml(name, c) {
  const txt = lum(c.sign) > 0.6 ? '#2f2a26' : '#f5eee3';
  const stripes = Array.from({ length: 10 }, (_, i) => `<i style="background:${i % 2 ? '#f5eee3' : c.awning}"></i>`).join('');
  const safe = name.replace(/[<>&]/g, '');
  return `<div class="pv-sign" style="background:${c.sign};color:${txt}"><b>${safe}</b><small>IJSSALON</small></div>
    <div class="pv-awning">${stripes}</div>
    <div class="pv-front"><span class="pv-win"></span><span class="pv-apron" style="background:${c.staff}"></span><span class="pv-door"></span></div>`;
}
// hoofddeksels: gratis basis, een paar extra's voor sprinkels
const HATS = [
  ['none', 0],
  ['chef', 0],
  ['cap', 0],
  ['sunhat', 0],
  ['beanie', 0],
  ['bandana', 0],
  ['beret', 0],
  ['bucket', 0],
  ['waffle', 6],
  ['tophat', 10],
];
// ruimere kleurkeuze
const SKINS = [0xf6dcc6, 0xf2d3b9, 0xe6b997, 0xd9a882, 0xcf9a74, 0xb88160, 0xa8714e, 0x8d5c3e, 0x7a4f35, 0x5c3a27];
const HAIRS = [0x1e1816, 0x2b2220, 0x4a3325, 0x6e4a30, 0x9a6a3e, 0xb8864e, 0xc9a46c, 0xd9c7a3, 0x8c8a86, 0xe9e2d6, 0x5a2f22, 0xb8433a, 0x7d6b8f, 0x6f8fa6];
const TOPCOLS = [0xf4efe6, 0x7f9f8c, 0x4f6b5a, 0xc4705a, 0xb8433a, 0xe9a6a0, 0x46566e, 0x2f3e55, 0x6f8fa6, 0xd8c7a8, 0xc99a42, 0xe0c35a, 0x9b8aa8, 0x7d6b8f, 0x8a6f5a, 0x5c4a3e, 0x2e2e33, 0xe9e2d6];
const BOTTOMCOLS = [0x2e2e33, 0x3d4452, 0x2f3e55, 0x6c7a8c, 0x5c4a3e, 0x8a6f5a, 0xb9ac93, 0x4f5a48, 0x7f9f8c, 0xb8433a];
const HATCOLS = [0xc4705a, 0xb8433a, 0x7f9f8c, 0x2f3e55, 0xc99a42, 0xe9e2d6, 0x2e2e33, 0x9b8aa8];
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export const defaultAvatar = () => ({
  hat: 'chef',
  hatColor: 0xc4705a,
  skin: AVATAR_OPTIONS.SKIN[1],
  hair: AVATAR_OPTIONS.HAIR[1],
  hairStyle: 'short',
  figure: 'recht',
  top: 0xf4efe6,
  bottom: 0x2e2e33,
  skirt: false,
  sleeveLong: true,
  pattern: '',
  extra: '',
});

/** Live 3D-voorbeeld van een poppetje dat langzaam draait. */
function preview(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio));
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe6f6ff, 0xf3d6b4, 1.6));
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.2);
  sun.position.set(3, 6, 5);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  // ruim kader: hoofddeksel en schoenen altijd in beeld
  cam.position.set(0, 1.75, 7.2);
  cam.lookAt(0, 1.3, 0);
  let person = null;
  let raf = 0;
  let a = 0.4;
  const resize = () => {
    const w = canvas.clientWidth || 200,
      h = canvas.clientHeight || 240;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  };
  const loop = () => {
    raf = requestAnimationFrame(loop);
    a += 0.008;
    if (person) {
      person.root.rotation.y = Math.sin(a) * 0.6;
      person.update?.(1 / 60);
    }
    r.render(scene, cam);
  };
  resize();
  loop();
  return {
    set(av, hat) {
      if (person) scene.remove(person.root);
      const h = av.hat ? (av.hat === 'none' ? undefined : av.hat) : (hat ?? 'chef');
      person = new Person({ ...avatarOpts(av), hat: h, hatColor: av.hatColor, apron: 0x3a2e28, scale: 1.2 });
      person.pose = 'idle';
      scene.add(person.root);
    },
    dispose() {
      cancelAnimationFrame(raf);
      r.dispose();
    },
  };
}

/** Kiezer voor het poppetje (gebruikt in het startscherm en in Stijl). */
export function avatarEditor(host, G, { onChange } = {}) {
  const av = { ...defaultAvatar(), ...(G.avatar || {}) };
  G.avatarOwned = G.avatarOwned || {};
  const own = (k, price) => !price || G.avatarOwned[k];
  host.innerHTML = `<div class="av-wrap"><canvas class="av-prev"></canvas><div class="av-tabs" role="tablist">${AV_TABS.map((k) => `<button class="av-tab" data-tab="${k}">${t('av.tab.' + k)}</button>`).join('')}</div><div class="av-opts"></div></div>`;
  let tab = 'face';
  host.querySelectorAll('.av-tab').forEach((b) =>
    b.addEventListener('click', () => {
      tab = b.dataset.tab;
      render();
    }),
  );
  const pv = preview(host.querySelector('.av-prev'));
  const opts = host.querySelector('.av-opts');
  const row = (label, items, kind = 'chips') => `<div class="av-row"><small>${label}</small><div class="av-items ${kind}">${items}</div></div>`;
  const sw = (key, val, col, on) => `<button class="av-sw ${on ? 'on' : ''}" data-k="${key}" data-v="${val}" style="background:${col}" aria-label="${key}"></button>`;
  const chip = (key, val, label, price, on) =>
    `<button class="av-chip ${on ? 'on' : ''} ${own(key + ':' + val, price) ? '' : 'paid'}" data-k="${key}" data-v="${val}" data-p="${price}">${label}${own(key + ':' + val, price) ? '' : ` <em>${price}✦</em>`}</button>`;
  function render() {
    host.querySelectorAll('.av-tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    const hatColor = ['cap', 'beanie', 'bandana', 'bucket', 'beret'].includes(av.hat) ? row(t('av.hatColor'), HATCOLS.map((c) => sw('hatColor', c, hex(c), av.hatColor === c)).join(''), 'sws') : '';
    const T = {
      face: () => row(t('av.skin'), SKINS.map((c) => sw('skin', c, hex(c), av.skin === c)).join(''), 'sws') + row(t('av.figure'), FIGURES.map((f) => chip('figure', f, t('av.fig.' + f), 0, av.figure === f)).join(''), 'chips'),
      hair: () => row(t('av.hair'), HAIRSTYLES.map(([h, p]) => chip('hairStyle', h, t('av.hs.' + h), p, av.hairStyle === h)).join(''), 'chips') + row(t('av.hairColor'), HAIRS.map((c) => sw('hair', c, hex(c), av.hair === c)).join(''), 'sws'),
      clothes: () =>
        row(t('av.top'), TOPCOLS.map((c) => sw('top', c, hex(c), av.top === c)).join(''), 'sws') +
        row(t('av.print'), PATTERNS.map(([pt, p]) => chip('pattern', pt, t('av.pt.' + (pt || 'none')), p, av.pattern === pt)).join(''), 'chips') +
        row(t('av.bottom'), [chip('skirt', '0', t('av.trousers'), 0, !av.skirt), chip('skirt', '1', t('av.skirt'), 0, av.skirt)].join(''), 'chips') +
        row(t('av.bottomColor'), BOTTOMCOLS.map((c) => sw('bottom', c, hex(c), av.bottom === c)).join(''), 'sws'),
      extra: () => row(t('av.hat'), HATS.map(([h, p]) => chip('hat', h, t('av.hat.' + h), p, av.hat === h)).join(''), 'chips') + hatColor + row(t('av.extra'), EXTRAS.map(([e, p]) => chip('extra', e, t('av.ex.' + (e || 'none')), p, av.extra === e)).join(''), 'chips'),
    };
    opts.innerHTML = T[tab]();
    opts.querySelectorAll('[data-k]').forEach((b) =>
      b.addEventListener('click', () => {
        const k = b.dataset.k;
        let v = b.dataset.v;
        const price = +(b.dataset.p || 0);
        if (price && !G.avatarOwned[k + ':' + v]) {
          if ((G.sprinkles || 0) < price) {
            b.classList.add('nope');
            setTimeout(() => b.classList.remove('nope'), 400);
            onChange?.('need');
            return;
          }
          G.sprinkles -= price;
          G.avatarOwned[k + ':' + v] = true;
        }
        if (k === 'skirt') v = v === '1';
        else if (['skin', 'hair', 'top', 'bottom', 'hatColor'].includes(k)) v = +v;
        av[k] = v;
        G.avatar = { ...av };
        pv.set(av);
        render();
        onChange?.('ok');
      }),
    );
  }
  pv.set(av);
  render();
  return { avatar: av, dispose: () => pv.dispose() };
}

/** Startscherm voor nieuwe spelers. Resolvet als de speler op "Beginnen" tikt. */
export function startScreen(G, cosmetics) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.id = 'start';
    document.body.appendChild(el);
    let step = 0;
    let combo = G.brand?.combo || 'aardbei';
    let name = G.brand?.name || 'Zoet';
    const c0 = COMBOS.find((x) => x.id === combo) || COMBOS[0];
    const toHex = (n) => (typeof n === 'number' ? hex(n) : n);
    let colors = {
      awning: toHex(G.brand?.colors?.awning) || c0.sw[0],
      sign: toHex(G.brand?.colors?.sign) || c0.sw[1],
      staff: toHex(G.brand?.colors?.staff) || c0.sw[2] || c0.sw[0],
    };
    let editor = null;
    function finish() {
      const c = COMBOS.find((x) => x.id === combo) || COMBOS[0];
      G.brand = {
        name: (name || 'Zoet').trim().slice(0, 16) || 'Zoet',
        combo,
        colors: { awning: parseInt(colors.awning.slice(1), 16), sign: parseInt(colors.sign.slice(1), 16), staff: parseInt(colors.staff.slice(1), 16) },
      };
      for (const slot of ['awning', 'sign', 'staff']) {
        G.cosmetics.owned[c[slot]] = true;
        G.cosmetics.equipped[slot] = c[slot];
      }
      G.onboarded = true;
      editor?.dispose();
      el.classList.add('out');
      setTimeout(() => el.remove(), 400);
      resolve();
    }
    function render() {
      editor?.dispose();
      editor = null;
      if (step === 0) {
        const cardHtml = `<div class="st-card">
          <small class="st-step">1 / 2</small>
          <h1>${t('st.title')}</h1>
          <p>${t('st.nameText')}</p>
          <label class="st-label">${t('st.name')}<input id="st-name" maxlength="16" value="${name.replace(/"/g, '')}" autocomplete="off"></label>
          <div class="st-preview" id="st-prev"></div>
          <div class="st-label">${t('st.quick')}</div>
          <div class="st-combos">${COMBOS.map((c) => `<button class="st-combo" data-c="${c.id}" aria-label="${c.id}"><i style="background:${c.sw[0]}"></i><i style="background:${c.sw[1]}"></i><i style="background:${c.sw[2] || c.sw[0]}"></i></button>`).join('')}</div>
          ${['awning', 'sign', 'staff']
            .map(
              (slot) => `<div class="st-label">${t('st.col.' + slot)}</div><div class="st-pal" data-slot="${slot}">${PALETTE.map((c) => `<button class="av-sw" data-col="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}<label class="st-free" aria-label="${t('st.free')}"><input type="color" data-free="${slot}" value="${colors[slot]}"><span>＋</span></label></div>`,
            )
            .join('')}
          <button class="buy can st-next">${t('st.next')}</button>
        </div>`;
        el.innerHTML = cardHtml;
        const inp = el.querySelector('#st-name');
        const refresh = () => {
          el.querySelector('#st-prev').innerHTML = previewHtml(name || 'Zoet', colors);
          el.querySelectorAll('.st-pal').forEach((pal) => pal.querySelectorAll('[data-col]').forEach((b) => b.classList.toggle('on', b.dataset.col.toLowerCase() === colors[pal.dataset.slot].toLowerCase())));
          el.querySelectorAll('[data-free]').forEach((i) => (i.value = colors[i.dataset.free]));
        };
        refresh();
        inp.addEventListener('input', () => {
          name = inp.value;
          refresh();
        });
        el.querySelectorAll('[data-c]').forEach((b) =>
          b.addEventListener('click', () => {
            const c = COMBOS.find((x) => x.id === b.dataset.c);
            combo = c.id;
            colors = { awning: c.sw[0], sign: c.sw[1], staff: c.sw[2] || c.sw[0] };
            refresh();
          }),
        );
        el.querySelectorAll('.st-pal').forEach((pal) =>
          pal.querySelectorAll('[data-col]').forEach((b) =>
            b.addEventListener('click', () => {
              colors[pal.dataset.slot] = b.dataset.col;
              refresh();
            }),
          ),
        );
        el.querySelectorAll('[data-free]').forEach((i) =>
          i.addEventListener('input', () => {
            colors[i.dataset.free] = i.value;
            refresh();
          }),
        );
        el.querySelector('.st-next').addEventListener('click', () => {
          step = 1;
          render();
        });
      } else {
        el.innerHTML = `<div class="st-card wide">
          <small class="st-step">2 / 2</small>
          <h1>${t('st.youTitle')}</h1>
          <p>${t('st.youText')}</p>
          <div id="st-av"></div>
          <div class="st-btns"><button class="st-back">${t('st.back')}</button><button class="buy can st-go">${t('st.go')}</button></div>
        </div>`;
        editor = avatarEditor(el.querySelector('#st-av'), G);
        el.querySelector('.st-back').addEventListener('click', () => ((step = 0), render()));
        el.querySelector('.st-go').addEventListener('click', finish);
      }
    }
    void cosmetics;
    render();
  });
}
