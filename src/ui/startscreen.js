// Startscherm: naam van je ijssalon, kleurencombinatie en je eigen poppetje.
// Ook later te openen via Stijl ("Jij"): extra kapsels, prints en accessoires koop je met sprinkels.
import * as THREE from 'three';
import { t } from '../i18n.js';
import { Person, avatarOpts, AVATAR_OPTIONS } from '../world/characters.js';

export const COMBOS = [
  { id: 'aardbei', awning: 'awning.aardbei', sign: 'sign.aardbei', staff: 'staff.aardbei', sw: ['#c4705a', '#f5eee3'] },
  { id: 'munt', awning: 'awning.mint', sign: 'sign.groen', staff: 'staff.mint', sw: ['#7f9f8c', '#4f6b5a'] },
  { id: 'bosbes', awning: 'awning.bosbes', sign: 'sign.navy', staff: 'staff.bosbes', sw: ['#7d6b8f', '#2f3e55'] },
  { id: 'mango', awning: 'awning.mango', sign: 'sign.goud', staff: 'staff.mango', sw: ['#c99a42', '#c9973b'] },
  { id: 'choco', awning: 'awning.choco', sign: 'sign.aardbei', staff: 'staff.aardbei', sw: ['#6b4a36', '#c4705a'] },
  { id: 'salie', awning: 'awning.mint', sign: 'sign.navy', staff: 'staff.mint', sw: ['#7f9f8c', '#2f3e55'] },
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
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export const defaultAvatar = () => ({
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
  cam.position.set(0, 1.5, 5.4);
  cam.lookAt(0, 1.05, 0);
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
      person = new Person({ ...avatarOpts(av), hat: hat ?? 'chef', apron: 0x3a2e28, scale: 1.2 });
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
  host.innerHTML = `<div class="av-wrap"><canvas class="av-prev"></canvas><div class="av-opts"></div></div>`;
  const pv = preview(host.querySelector('.av-prev'));
  const opts = host.querySelector('.av-opts');
  const row = (label, items) => `<div class="av-row"><small>${label}</small><div class="av-items">${items}</div></div>`;
  const sw = (key, val, col, on) => `<button class="av-sw ${on ? 'on' : ''}" data-k="${key}" data-v="${val}" style="background:${col}" aria-label="${key}"></button>`;
  const chip = (key, val, label, price, on) =>
    `<button class="av-chip ${on ? 'on' : ''} ${own(key + ':' + val, price) ? '' : 'paid'}" data-k="${key}" data-v="${val}" data-p="${price}">${label}${own(key + ':' + val, price) ? '' : ` <em>${price}✦</em>`}</button>`;
  function render() {
    opts.innerHTML =
      row(t('av.skin'), AVATAR_OPTIONS.SKIN.map((c) => sw('skin', c, hex(c), av.skin === c)).join('')) +
      row(t('av.figure'), FIGURES.map((f) => chip('figure', f, t('av.fig.' + f), 0, av.figure === f)).join('')) +
      row(t('av.hair'), HAIRSTYLES.map(([h, p]) => chip('hairStyle', h, t('av.hs.' + h), p, av.hairStyle === h)).join('')) +
      row(t('av.hairColor'), AVATAR_OPTIONS.HAIR.map((c) => sw('hair', c, hex(c), av.hair === c)).join('')) +
      row(t('av.top'), [0xf4efe6, ...AVATAR_OPTIONS.TOPS].map((c) => sw('top', c, hex(c), av.top === c)).join('')) +
      row(t('av.print'), PATTERNS.map(([pt, p]) => chip('pattern', pt, t('av.pt.' + (pt || 'none')), p, av.pattern === pt)).join('')) +
      row(t('av.bottom'), [chip('skirt', '0', t('av.trousers'), 0, !av.skirt), chip('skirt', '1', t('av.skirt'), 0, av.skirt)].join('') + AVATAR_OPTIONS.BOTTOMS.map((c) => sw('bottom', c, hex(c), av.bottom === c)).join('')) +
      row(t('av.extra'), EXTRAS.map(([e, p]) => chip('extra', e, t('av.ex.' + (e || 'none')), p, av.extra === e)).join(''));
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
        else if (['skin', 'hair', 'top', 'bottom'].includes(k)) v = +v;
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
    let editor = null;
    function finish() {
      const c = COMBOS.find((x) => x.id === combo) || COMBOS[0];
      G.brand = { name: (name || 'Zoet').trim().slice(0, 16) || 'Zoet', combo };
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
        el.innerHTML = `<div class="st-card">
          <small class="st-step">1 / 2</small>
          <h1>${t('st.title')}</h1>
          <p>${t('st.nameText')}</p>
          <label class="st-label">${t('st.name')}<input id="st-name" maxlength="16" value="${name.replace(/"/g, '')}" autocomplete="off"></label>
          <div class="st-label">${t('st.colors')}</div>
          <div class="st-combos">${COMBOS.map((c) => `<button class="st-combo ${c.id === combo ? 'on' : ''}" data-c="${c.id}" aria-label="${c.id}"><i style="background:${c.sw[0]}"></i><i style="background:${c.sw[1]}"></i></button>`).join('')}</div>
          <div class="st-sign" style="--a:${(COMBOS.find((c) => c.id === combo) || COMBOS[0]).sw[1]}"><b id="st-signname">${name}</b><small>IJSSALON</small></div>
          <button class="buy can st-next">${t('st.next')}</button>
        </div>`;
        const inp = el.querySelector('#st-name');
        inp.addEventListener('input', () => {
          name = inp.value;
          el.querySelector('#st-signname').textContent = name || 'Zoet';
        });
        el.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => ((combo = b.dataset.c), render())));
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
