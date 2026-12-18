import './style.css';
import { CONFIG, applyLocation } from './config.js';
import { loadSave, writeSave, clearSave, createRoot, hydrate, wasReset, setCloudHook } from './game/save.js';
import { LOCATIONS, locationById } from './game/locations.js';
import * as eco from './game/economy.js';
import { createAudio } from './audio.js';
import { createWorld } from './world/world.js';
import { loadAssets } from './world/assets.js';
import { createHud } from './ui/hud.js';
import { createMenus } from './ui/menus.js';
import { createScreens } from './ui/screens.js';
import { createFeatures } from './ui/features.js';
import { createNextStep } from './ui/nextstep.js';
import { createSkill } from './ui/skill.js';
import { createJobs } from './ui/jobs.js';
import { createBuildShop } from './ui/buildshop.js';
import { startScreen } from './ui/startscreen.js';
import { intro } from './ui/intro.js';
import { createTutorial, wantsTutorial } from './ui/tutorial.js';
import { createYou } from './ui/you.js';
import { createObjects } from './ui/objects.js';
import { createAtelier } from './ui/atelier.js';
import { createSeason } from './ui/season.js';
import { createSettings } from './ui/settings.js';
import { createBook } from './ui/book.js';
import { createMilestones } from './ui/milestone.js';
import { createWeekly } from './ui/weekly.js';
import { createRoadmap } from './ui/roadmap.js';
import { createOpening } from './ui/opening.js';
import { createPet } from './ui/pet.js';
import { seasonId } from './game/seasons.js';
import * as F from './game/floor.js';
import * as goals from './game/goals.js';
import * as staff from './game/staff.js';
import * as terraceMod from './game/terrace.js';
import * as creaMod from './game/creations.js';
import * as crewMod from './game/crew.js';
import * as longMod from './game/longjobs.js';
import { tickLong } from './game/longjobs.js';
import { createSources } from './game/sources.js';
import { createEditorUi } from './ui/editorUi.js';
import * as store from './game/store.js';
import * as cloud from './platform/cloud.js';
import * as platform from './platform/index.js';
import { runningJobs as crewRunning } from './game/crew.js';
import { createPlayStats } from './game/playstats.js';
import * as meta from './game/meta.js';
import { bus } from './bus.js';
import { t } from './i18n.js';

async function fontsReady() {
  try {
    await Promise.race([
      Promise.all([document.fonts.load('700 64px "Outfit"'), document.fonts.load('600 64px "Outfit"'), document.fonts.load('400 64px "DM Serif Display"'), document.fonts.load('700 64px "ScoopCoin"', '\uE000')]),
      new Promise((r) => setTimeout(r, 1800)),
    ]);
  } catch {
    /* val terug op systeemlettertype */
  }
}

// geen pagina-zoom of -scroll op telefoons (het spel heeft zelf knijpen-zoomen)
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

async function boot() {
  await fontsReady();
  const params = new URLSearchParams(location.search);
  if (params.has('reset')) clearSave();
  const root = loadSave() ?? createRoot();
  const loc = locationById(root.current) ?? LOCATIONS[0];
  root.current = loc.id;
  applyLocation(loc);
  const state = hydrate(root);
  // cloud-save (alleen als hij bij het bouwen is aangezet): elke opslag gaat mee, en een nieuwere cloudversie wordt aangeboden
  if (cloud.cloudEnabled) {
    setCloudHook(cloud.push);
    cloud.pull().then((row) => {
      const at = row?.data?.savedAt || 0;
      if (row && at > (root.savedAt || 0) + 60e3 && confirm(t('cloud.newer'))) {
        try {
          localStorage.setItem(CONFIG.save.key, JSON.stringify(row.data));
          window.__resetting = true;
          location.reload();
        } catch {
          /* negeren */
        }
      }
    });
  }
  // tweede (en latere) zaak: Fien heeft de eerste vitrine en toonbank al neergezet; jij opent de deur
  if (LOCATIONS.indexOf(loc) > 0 && state.opened === false && state.placed?.vit0 === false) state.placed = { vit0: true, cnt0: true };
  // tests en debug: zaak meteen open en ingericht, tenzij je de lege start wilt zien (?tut of ?empty)
  if (params.has('debug') && !params.has('tut') && !params.has('empty') && !state.opened) {
    state.opened = true;
    state.placed = { vit0: true, cnt0: true };
    state.buildPaid.tafel1 = state.buildPaid.tafel1 || 1e9;
  }

  const bar = document.getElementById('loader-bar');
  await loadAssets((k) => bar && (bar.style.width = Math.round(k * 100) + '%'));

  // nieuwe spelers: naam, kleuren en eigen poppetje kiezen (bestaande zaken slaan dit over)
  if (!root.G.onboarded && ((state.stats?.served || 0) > 0 || state.served > 0)) root.G.onboarded = true;
  if (!root.G.onboarded && (!params.has('debug') || params.has('start'))) {
    document.getElementById('loader').style.opacity = '0';
    document.getElementById('loader').style.pointerEvents = 'none';
    // eerst het verhaaltje (over te slaan), dan naam, kleuren en poppetje
    if (!root.G.introSeen && !params.has('nointro')) {
      await intro();
      root.G.introSeen = 1;
    }
    await startScreen(root.G);
    writeSave(root);
  }
  const audio = createAudio(state, { season: seasonId() });
  const hud = createHud(state, audio);
  if (wasReset()) setTimeout(() => hud.toast(t('save.fresh')), 1500);
  let world;
  try {
    world = createWorld(document.getElementById('scene'), state, { audio, hud });
  } catch (e) {
    console.error(e);
    document.getElementById('loader').innerHTML =
      '<div style="max-width:300px;text-align:center;padding:0 20px"><div class="blob"></div>' + t('err.webgl') + '</div>';
    return;
  }
  hud.attachWorld(world);

  // menu's (kaart, sterrenwinkel, ...) en reizen tussen locaties
  bus.on('locationComplete', (id) => {
    if (id.startsWith('event:')) {
      const r = meta.eventComplete(root, id);
      if (r) setTimeout(() => hud.toast(t('event.reward')), 1500);
    } else meta.onLocationComplete(root, id);
  });
  // volgende zaak: na het grand café komt de volgende vrij (gracht → kust → Italiaans plein)
  const PLAYABLE = 3;
  bus.on('built', (id) => {
    const i = LOCATIONS.findIndex((l) => l.id === root.current);
    if (id !== 'grandcafe' || i < 0 || i + 1 >= PLAYABLE) return;
    const next = LOCATIONS[i + 1];
    if (!next || meta.isUnlocked(root, next.id)) return;
    root.G.unlocked.push(next.id);
    bus.emit('locationUnlocked', next.id);
    setTimeout(() => hud.toast(t(next.id === 'strand' ? 'coast.unlocked' : 'piazza.unlocked')), 2500);
  });
  const onTravel = (stars) => {
      writeSave(root);
      const l = document.createElement('div');
      l.id = 'travel';
      if (stars > 0) {
        // prestige-moment: sterren vallen in je teller, eventueel een nieuwe rang
        const after = meta.rankOf(root.G);
        const lifetimeBefore = after.stars - stars;
        const before = meta.RANKS.filter((r) => lifetimeBefore >= r.need).length - 1;
        const up = after.index > before;
        l.className = 'ceremony';
        l.innerHTML = `<div class="sky-bg">${Array.from({ length: 24 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 0.15}s"></i>`).join('')}</div>
          <div class="cer-box"><small>${t('cer.earned')}</small><b class="cer-n">+${stars} ★</b>
          ${up ? `<span class="cer-rank">${t('cer.newRank')}<em>${t('rank.' + after.key)}</em></span>` : `<span class="cer-rank">${t('rank.' + after.key)}</span>`}
          <small>${t('cer.bonus')}</small></div>`;
      } else l.innerHTML = `<div><div class="blob"></div>Op reis…</div>`;
      document.body.appendChild(l);
      setTimeout(() => {
        const u = new URL(location.href);
        u.searchParams.delete('reset');
        location.replace(u.toString());
      }, stars > 0 ? 3200 : 700);
  };
  const menus = createMenus({ root, state, hud, audio, onTravel });
  const screens = createScreens({ root, state, hud, audio, world, menus, onTravel });
  void screens;
  createFeatures({ state, hud, audio, menus });
  store.hookPassXp(root.G);
  createNextStep({ state, hud, audio, world });
  createEditorUi({ state, world, hud, audio, menus });
  createSkill({ state, hud, audio, world });
  createJobs({ state, hud, audio, menus });
  createBuildShop({ state, world, hud, audio, menus });
  bus.on('placed', () => eco.stat(state, 'placed'));
  createYou({ state, hud, audio });
  createObjects({ state, hud, audio, world });
  createAtelier({ state, hud, audio, menus });
  createSeason({ state, hud, audio });
  const playstats = createPlayStats({ state, root, bus });
  createSettings({ state, hud, audio, root, save: () => save(), playstats });
  createBook({ state, hud, audio, menus });
  const milestones = createMilestones({ state, hud, audio, world });
  const weekly = createWeekly({ state, hud, audio });
  const roadmap = createRoadmap({ state, hud, audio });
  const opening = createOpening({ state, hud, audio, world });
  const pet = createPet({ state, hud, audio, world });
  // bouwen en inrichten bovenaan de zijbalk
  for (const id of ['edit', 'build']) menus.buttons[id] && menus.nav?.prepend(menus.buttons[id]);
  createSources({ state, hud, audio });
  // geleide eerste minuten met Fien
  if (wantsTutorial(state, params)) {
    const tut = createTutorial({ state, hud, audio, world, menus });
    setTimeout(() => tut.start(), 900);
    if (params.has('debug')) window.__tut = tut;
  }

  // offline-opbrengst via de manager (A5)
  // terug na een reis: tellen vanaf het moment dat je wegging
  const awaySec = (Date.now() - (state.leftAt || root.savedAt || Date.now())) / 1000;
  state.leftAt = 0;
  const off = eco.offlineEarnings(state, awaySec);
  off.done = tickLong(state);
  if (off.amount <= 0 && off.done.length) setTimeout(() => hud.toast(t('job.doneAway', { n: off.done.length })), 900);
  if (off.amount > 0) setTimeout(() => hud.welcomeBack(off, (amount) => eco.earn(state, amount, 'offline')), 600);

  // inkomsten per seconde meten (voor offline-opbrengst)
  // alleen echte verkoop telt (geen offline-geld, doelen of cadeaus: anders groeit offline als een sneeuwbal)
  let sales = 0;
  bus.on('money', (m, amount, src) => {
    if (amount > 0 && (!src || src === 'tip' || src === 'menu')) sales += amount;
  });
  setInterval(() => {
    state.incomeRate = state.incomeRate * 0.97 + sales * 0.03;
    sales = 0;
  }, 1000);

  // verbouwingen die klaar zijn afronden (ook na terugkomen)
  eco.tickConstruction(state);
  setInterval(() => eco.tickConstruction(state), 1000);

  const save = () => !window.__resetting && writeSave(root);
  setInterval(save, CONFIG.save.intervalSec * 1000);
  addEventListener('visibilitychange', () => document.hidden && save());
  addEventListener('pagehide', save);
  // lokale meldingen (alleen in de app, alleen met toestemming): klussen klaar en "kassa vol"
  document.addEventListener('visibilitychange', () => {
    if (!state.G.notify) return;
    if (document.hidden) {
      for (const j of crewRunning(state)) {
        const name = j.who ? t('crew.' + j.who) : '';
        const keys = ['build.' + j.label, 'bs.bld.' + j.label, 'job.' + j.label];
        const what = j.label ? keys.map((k) => [k, t(k)]).find(([k, v]) => v !== k)?.[1] || '' : '';
        platform.scheduleNotification('job-' + j.key, j.until, t('note.jobDone', { name, what }));
      }
      platform.scheduleNotification('kassa', Date.now() + eco.managerCapHours(state) * 3600e3, t('note.full'));
    } else platform.cancelNotification('kassa');
  });

  if (params.has('debug')) window.__game = { saveNow: () => save(), state, world, root, hud, eco, bus, F, goals, meta, staff, terrace: terraceMod, crea: creaMod, crew: crewMod, long: longMod, milestones, weekly, roadmap, opening, pet };

  let last = performance.now();
  function frame(now) {
    // langzame toestellen: simulatie in kleine stapjes zodat het spel niet vertraagt
    let dt = Math.max(0, Math.min(0.5, (now - last) / 1000));
    const frameDt = dt;
    last = now;
    while (dt > 0.05) {
      world.step(0.05);
      dt -= 0.05;
    }
    world.update(dt, frameDt);
    hud.update(frameDt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const loader = document.getElementById('loader');
  loader.style.transition = 'opacity .35s';
  loader.style.opacity = '0';
  loader.style.pointerEvents = 'none';
  setTimeout(() => loader.remove(), 400);

  // offline spelen (PWA). In een omgeving zonder service workers gebeurt er gewoon niets.
  if (import.meta.env.PROD && 'serviceWorker' in navigator && !window.__NO_SW__) {
    import('virtual:pwa-register')
      .then(({ registerSW }) => registerSW({ immediate: true }))
      .catch(() => {});
  }
}

boot();
