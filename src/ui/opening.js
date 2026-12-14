// Lege start: zodra vitrine en kassa staan, verschijnt er een ballonnetje bij de deur. Tik = zaak open,
// het "Te huur"-bord gaat eraf en de eerste klant komt binnen.
import * as THREE from 'three';
import gsap from 'gsap';
import { bus } from '../bus.js';
import { t } from '../i18n.js';
import { LAYOUT } from '../world/layout.js';

export function createOpening({ state, hud, audio, world }) {
  const btn = document.createElement('button');
  btn.className = 'open-door';
  btn.innerHTML = `<span>🔑</span>${t('open.btn')}`;
  btn.hidden = true;
  document.getElementById('hud').appendChild(btn);
  const ready = () => state.opened === false && state.placed?.vit0 !== false && state.placed?.cnt0 !== false && !world.editor.active && !hud.sheetKind();
  const at = new THREE.Vector3();
  let raf = 0;
  function loop() {
    const show = ready();
    if (show !== !btn.hidden) {
      btn.hidden = !show;
      if (show) gsap.fromTo(btn, { scale: 0.4 }, { scale: 1, duration: 0.5, ease: 'back.out(2)' });
    }
    if (show) {
      at.copy(LAYOUT.door).setY(2.2);
      const p = world.toScreen(at);
      const half = (btn.offsetWidth || 160) / 2 + 10;
      btn.style.left = Math.max(half, Math.min(innerWidth - half, p.x)) + 'px';
      btn.style.top = p.y + 'px';
    }
    if (state.opened === false) raf = requestAnimationFrame(loop);
    else btn.remove();
  }
  btn.addEventListener('click', () => {
    if (!ready()) return;
    state.opened = true;
    btn.hidden = true;
    audio.play('upgrade');
    bus.emit('shopOpened');
    hud.toast(t('open.done'));
    // de eerste klant: een eigen moment (naam, ballon, confetti als hij zijn ijsje heeft)
    setTimeout(() => {
      const name = t('first.names').split(',')[Math.floor(Math.random() * 6)].trim();
      const c = world.sim.spawn(true, { extra: { first: true, firstName: name } });
      if (!c) return;
      hud.toast(t('first.arrives', { name }));
      const shout = setInterval(() => {
        if (state.served > 0 || !c.p.root.parent) return clearInterval(shout);
        world.fx.floatText(c.p.root.position.clone().setY(2.7), t('first.bubble'), '#FFF4E3', 0.42);
      }, 2600);
      const off = bus.on('sold', () => {
        off();
        clearInterval(shout);
        const at = c.p.root.position.clone().setY(2.2);
        world.fx.confetti(at, 50);
        world.fx.heart?.(at.clone().setY(2.6));
        audio.play('clap');
        hud.toast(t('first.done', { name }));
      });
    }, 900);
  });
  if (state.opened === false) loop();
  return { button: btn };
}
