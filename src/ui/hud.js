// De HUD: geld, doelenbalk, panelen (vitrine, personeel, manager), welkom-terug, meldingen. DOM + GSAP.
import gsap from "gsap";
import { CONFIG } from "../config.js";
import * as eco from "../game/economy.js";
import * as CREW from "../game/crew.js";
import * as goals from "../game/goals.js";
import * as store from "../game/store.js";
import { decorEffects } from "../game/decor.js";
import * as platform from "../platform/index.js";
import { bus } from "../bus.js";
import { t, money, short, amount, dateText } from "../i18n.js";
import { INGREDIENTS } from "../game/metadata.js";
import { empireHtml } from './empire.js';
import * as ST from "../game/staff.js";

export const ICON = {
  coin: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#D6A548" stroke="#2F2A26" stroke-width="3.5"/><circle cx="20" cy="20" r="10" fill="none" stroke="#E9A13B" stroke-width="3"/><path d="M14 13a9 9 0 0 1 6-3" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/></svg>`,
  soundOn: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12h5l7-6v20l-7-6H5z" fill="#2F2A26"/><path d="M21 11a7 7 0 0 1 0 10M24.5 7.5a12 12 0 0 1 0 17" stroke="#2F2A26" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  soundOff: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12h5l7-6v20l-7-6H5z" fill="#2F2A26"/><path d="M21 12l7 8M28 12l-7 8" stroke="#2F2A26" stroke-width="3" stroke-linecap="round"/></svg>`,
  person: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="14" r="7.5" fill="#F7D2B6" stroke="#2F2A26" stroke-width="3"/><path d="M12.5 12a7.5 7.5 0 0 1 15 0z" fill="#CF7A62" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M7 36c0-8 6-13 13-13s13 5 13 13z" fill="#8FB5A6" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><rect x="15" y="25" width="10" height="11" rx="2" fill="#F5EEE3" stroke="#2F2A26" stroke-width="2.5"/></svg>`,
  boot: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 8h12v14l10 4v8H8V22z" fill="#CF7A62" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M6 30h28" stroke="#2F2A26" stroke-width="3" stroke-linecap="round"/><path d="M2 14h6M0 20h7" stroke="#8FB5A6" stroke-width="3" stroke-linecap="round"/></svg>`,
  stack: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 36 20 22 26 36z" fill="#E9A955" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="18" r="6" fill="#CF7A62" stroke="#2F2A26" stroke-width="3"/><circle cx="20" cy="10" r="5" fill="#FFF1C9" stroke="#2F2A26" stroke-width="3"/><circle cx="20" cy="4" r="3.5" fill="#A7BF9C" stroke="#2F2A26" stroke-width="2.5"/></svg>`,
  tie: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="11" r="7" fill="#F7D2B6" stroke="#2F2A26" stroke-width="3"/><path d="M6 37c0-9 6-14 14-14s14 5 14 14z" fill="#2F2A26"/><path d="M17 23h6l-1 4 2 9-4 3-4-3 2-9z" fill="#CF7A62" stroke="#fff" stroke-width="1.5"/></svg>`,
  megaphone: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 16h6l16-9v26l-16-9H6z" fill="#CF7A62" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M12 24l3 10h5l-3-10" fill="#F5EEE3" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M32 14c2 3 2 9 0 12" stroke="#2F2A26" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  clock: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="#fff" stroke="#2F2A26" stroke-width="3.5"/><path d="M20 11v10l7 4" stroke="#2F2A26" stroke-width="3.5" stroke-linecap="round" fill="none"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#2F2A26" stroke-width="3.2" stroke-linecap="round"/></svg>`,
  arrow: `<svg viewBox="0 0 48 60" aria-hidden="true"><path d="M24 56 6 30h11V4h14v26h11z" fill="#F5EEE3" stroke="#2F2A26" stroke-width="4" stroke-linejoin="round"/></svg>`,
  star: (on) =>
    `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="${on ? "#D6A548" : "#E9DCC7"}" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/></svg>`,
  sprinkle: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#CF7A62" stroke="#2F2A26" stroke-width="3.5"/><path d="M12 14l5 2M23 11l2 5M14 24l2 5M24 22l5 2M19 19l1 1" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,
};

/** Klein icoontje voor een ingrediënt (gekleurd bolletje met glans). */
export function ingIcon(id) {
  const c = INGREDIENTS.find((x) => x.id === id)?.color ?? "#ccc";
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="14" fill="${c}" stroke="#2F2A26" stroke-width="3.5"/><circle cx="15" cy="16" r="4" fill="#fff" opacity=".7"/></svg>`;
}

const hexCss = (c) => "#" + c.toString(16).padStart(6, "0");

export function createHud(state, audio) {
  const root = document.getElementById("hud");
  root.innerHTML = `
    <div class="top">
      <div class="money" id="money-pill"><span class="coin">${ICON.coin}</span><span class="money-col"><b id="money">${amount(state.money)}</b><small id="money-rate"></small></span></div>
      <div class="top-right">
        <div class="pill small" id="sprinkle-pill" hidden><span class="ic">${ICON.sprinkle}</span><b id="sprinkles">0</b></div>
        <button class="round-btn" id="mute" aria-label=""></button>
      </div>
    </div>
    <button class="goal" id="goal">
      <span class="goal-stars" id="goal-stars"></span>
      <span class="goal-main">
        <span class="goal-chapter" id="goal-chapter"></span>
        <span class="goal-text" id="goal-text"></span>
        <span class="goal-prog"><span class="goal-bar"><i id="goal-fill"></i></span><em class="goal-count" id="goal-count"></em></span>
      </span>
      <span class="goal-reward" id="goal-reward"></span>
    </button>
    <div class="hint" id="hint" hidden></div>
    <div class="status-row" id="status-row">
      <button class="rating" id="rating"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 34S6 25 6 15a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 10-14 19-14 19z" fill="#E07A6E" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/></svg><b id="rating-v"></b><span id="weather-ic"></span></button>
      <span class="status-gap"></span>
      <button class="attract" id="attract" hidden>${ICON.megaphone}<b id="attract-p"></b></button>
    </div>
    <div class="turbo" id="turbo" hidden>${ICON.boot}<b id="turbo-t"></b></div>
    <div class="combo" id="combo" hidden><b id="combo-x"></b><span>${t("hud.combo")}</span><i><em id="combo-bar"></em></i></div>
    <nav class="nav" id="nav"></nav>
    <div class="stick" id="stick" hidden><span class="stick-knob" id="stick-knob"></span></div>
    <div class="pointer" id="pointer" hidden><span class="ring"></span><span class="arrow">${ICON.arrow}</span></div>
    <div class="scrim" id="scrim" hidden></div>
    <section class="sheet" id="sheet" hidden role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <button class="sheet-close" id="sheet-close" aria-label="${t("sheet.close")}">${ICON.close}</button>
      <div class="sheet-head">
        <span class="swatch" id="sheet-swatch"></span>
        <div><h2 id="sheet-title"></h2><p id="sheet-sub"></p></div>
      </div>
      <div class="sheet-tabs" id="sheet-tabs" hidden></div>
      <div id="sheet-body"></div>
      <button class="buy" id="sheet-buy"></button>
    </section>
    <div class="modal" id="modal" hidden role="dialog" aria-modal="true"></div>
    <div class="toasts" id="toasts"></div>
  `;

  const $ = (id) => document.getElementById(id);
  const moneyEl = $("money");
  const shown = { v: state.money };
  let world = null;
  let sheet = null; // { kind: 'vitrine' | 'staff' | 'office' | custom, id? }
  let buyChoice = 1;

  /* ---------------- geld ---------------- */
  function renderMoney() {
    moneyEl.textContent = amount(shown.v);
  }
  let refreshT = 0;
  bus.on("money", (v, delta, src) => {
    if (src === "build") {
      gsap.killTweensOf(shown);
      shown.v = v;
      renderMoney();
    } else {
      // elke verkoop: de geldbalk veert even op (niet bij grote bedragen tegelijk, die hebben hun eigen moment)
      if (delta > 0 && src !== 'offline' && performance.now() - (renderMoney.lastPulse || 0) > 350) {
        renderMoney.lastPulse = performance.now();
        gsap.fromTo("#money-pill .coin", { scale: 1.25, rotate: -12 }, { scale: 1, rotate: 0, duration: 0.45, ease: "back.out(3)" });
      }
      gsap.to(shown, {
        v,
        duration: delta > 0 ? 0.6 : 0.3,
        ease: "power2.out",
        onUpdate: renderMoney,
        overwrite: true,
      });
      if (delta < 0)
        gsap.fromTo(
          "#money-pill",
          { x: -4 },
          { x: 0, duration: 0.35, ease: "elastic.out(1,0.3)" },
        );
    }
    const now = performance.now();
    if (now - refreshT > 120 || src !== "build") {
      refreshT = now;
      refresh();
    }
  });

  function flyCoins(from, n, to = "#money-pill .coin") {
    const target = root.querySelector(to).getBoundingClientRect();
    const tx = target.left + target.width / 2,
      ty = target.top + target.height / 2;
    for (let i = 0; i < n; i++) {
      const c = document.createElement("span");
      c.className = "fly-coin";
      c.innerHTML = ICON.coin;
      root.appendChild(c);
      const sx = from.x + (Math.random() - 0.5) * 50,
        sy = from.y + (Math.random() - 0.5) * 30;
      gsap.set(c, { x: sx - 14, y: sy - 14, scale: 0.4 });
      const tl = gsap.timeline({
        delay: i * 0.045,
        onComplete: () => c.remove(),
      });
      tl.to(c, {
        scale: 1,
        y: sy - 60 - Math.random() * 40,
        duration: 0.22,
        ease: "power2.out",
      })
        .to(c, { x: tx - 14, duration: 0.5, ease: "power1.in" }, 0.22)
        .to(c, { y: ty - 14, duration: 0.5, ease: "power2.in" }, 0.22)
        .to(c, { scale: 0.6, duration: 0.15 }, 0.6)
        .add(() => {
          if (i === n - 1)
            gsap.fromTo(
              "#money-pill",
              { scale: 1.12 },
              { scale: 1, duration: 0.4, ease: "elastic.out(1,0.4)" },
            );
        });
    }
  }

  /* ---------------- geluid ---------------- */
  function renderMute() {
    $("mute").innerHTML = state.muted ? ICON.soundOff : ICON.soundOn;
    $("mute").setAttribute(
      "aria-label",
      state.muted ? t("hud.soundOff") : t("hud.soundOn"),
    );
  }
  $("mute").addEventListener("click", () => {
    audio.setMuted(!state.muted);
    renderMute();
    if (!state.muted) audio.play("tap");
  });
  renderMute();

  /* ---------------- doelenbalk (A6) ---------------- */
  let goalWasDone = false;
  function goalText(g) {
    const fid = (i) => t("flavor." + CONFIG.flavors[i]?.id);
    const b = (id) =>
      t("build." + (eco.buildDef(id)?.kind === "flavor" ? "flavor" : id), {
        flavor: fid(eco.buildDef(id)?.flavorIndex ?? 0),
      });
    switch (g.t) {
      case "selfServe":
        return t("goal.selfServe", { n: g.n });
      case "serve":
        return t("goal.serve", { n: short(g.n) });
      case "sell":
        return t("goal.sell", { n: g.n, flavor: fid(g.f) });
      case "build":
        return t("goal.build", { what: b(g.id) });
      case "level":
        return t("goal.level", { flavor: fid(g.f), n: g.n });
      case "hire":
        return t("goal.hire", { n: g.n });
      case "crea":
        return t("goal.crea", { n: g.n });
      case "terrace":
        return t("goal.terrace", { n: g.n });
      case "clean":
        return t("goal.clean", { n: g.n });
      case "staffUpg":
        return t("goal.staffUpg." + g.id, { n: g.n });
      case "manager":
        return t("goal.manager", { n: g.n });
      case "earn":
        return t("goal.earn", { amount: money(g.n * CONFIG.mult) });
      case "stat":
        return t("goal.stat." + g.key, { n: g.n });
      case "counters":
        return t("goal.counters", { n: g.n });
      case "mkt":
        return t("goal.mkt", { what: t("mkt." + g.id).toLowerCase() });
      case "menu":
        return t("goal.menu", { what: t("menu." + g.id).toLowerCase() });
      case "rating":
        return t("goal.rating", { n: g.n });
    }
    return "";
  }
  function rewardHtml(r) {
    const parts = [];
    if (r.money)
      parts.push(`<span class="rw">${ICON.coin}${short(r.money)}</span>`);
    if (r.ing)
      for (const [k, v] of Object.entries(r.ing))
        parts.push(`<span class="rw">${ingIcon(k)}${v}</span>`);
    if (r.sprinkles)
      parts.push(`<span class="rw">${ICON.sprinkle}${r.sprinkles}</span>`);
    return parts.join("");
  }
  function renderGoal() {
    // zolang de zaak nog dicht is: geen doelbalk (de gids wijst de weg, één ding tegelijk)
    $("goal").hidden = state.opened === false;
    const g = goals.currentGoal(state);
    const stars = goals.starsOf(state);
    $("goal-stars").innerHTML = [1, 2, 3]
      .map((i) => ICON.star(i <= stars))
      .join("");
    if (!g) {
      $("goal-text").textContent = t("goal.allDone");
      $("goal-fill").style.width = "100%";
      $("goal-count").textContent = "";
      $("goal-reward").innerHTML = "";
      $("goal").classList.remove("done");
      return;
    }
    const ch = goals.chapterOf(state);
    $("goal-chapter").textContent =
      t("chapter.label", { n: ch.index + 1, name: t("chapter." + ch.key) }) +
      ` · ${state.goal - ch.from + 1}/${ch.to - ch.from}`;
    const p = goals.goalProgress(state, g);
    const done = p.cur >= p.target;
    $("goal-text").textContent = goalText(g);
    if (p.save && !done) {
      // sparen voor een bouwdoel: € nu / € nodig (of: wordt gebouwd)
      $("goal-fill").style.width = (p.save.busy ? 100 : Math.min(100, (p.save.have / Math.max(1, p.save.need)) * 100)) + "%";
      $("goal-count").textContent = p.save.busy ? t("goal.building") : `${money(p.save.have)} / ${money(p.save.need)}`;
    } else {
      $("goal-fill").style.width = Math.min(100, (p.cur / p.target) * 100) + "%";
      $("goal-count").textContent =
        p.target > 1
          ? `${short(Math.min(p.cur, p.target))} / ${short(p.target)}`
          : "";
    }
    $("goal-reward").innerHTML = done
      ? `<b class="claim">${t("goal.claim")}</b>`
      : rewardHtml(goals.rewardOf(g));
    $("goal").classList.toggle("done", done);
    if (done && !goalWasDone) {
      audio.play("order");
      gsap.fromTo(
        "#goal",
        { scale: 0.94 },
        { scale: 1, duration: 0.6, ease: "elastic.out(1,0.4)" },
      );
    }
    goalWasDone = done;
    // uitleg gaat nu via Sanne (features.js)
    $("hint").hidden = true;
  }
  // hoofdstukregel: laat zien waar je naartoe werkt (Fiens imperium)
  $("goal-chapter").addEventListener("click", (e) => {
    e.stopPropagation();
    audio.play("tap");
    openModal(empireHtml(state, goals));
  });
  $("goal").addEventListener("click", () => {
    if (!goals.goalDone(state)) {
      gsap.fromTo(
        "#goal",
        { x: -5 },
        { x: 0, duration: 0.4, ease: "elastic.out(1,0.3)" },
      );
      return;
    }
    const r = $("goal").getBoundingClientRect();
    const rw = goals.claimGoal(state);
    if (!rw) return;
    audio.play("upgrade");
    flyCoins({ x: r.left + r.width * 0.8, y: r.top + r.height / 2 }, 10);
    if (rw.ing) toast(t("toast.ingredients"));
    renderGoal();
  });
  bus.on("shopOpened", () => renderGoal());
  bus.on("goal", (n, r, newStars) => {
    if (newStars) celebrateStars(newStars);
  });
  bus.on("playerServed", () => eco.setTutorial(state, 2));

  /* ---------------- combo ---------------- */
  let comboTween = null;
  bus.on("combo", (n, mult) => {
    const el = $("combo");
    if (n < 2) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    $("combo-x").textContent = "×" + mult.toFixed(1).replace(".", ",");
    gsap.fromTo(
      el,
      { scale: 1.35 },
      { scale: 1, duration: 0.4, ease: "back.out(3)" },
    );
    comboTween?.kill();
    comboTween = gsap.fromTo(
      "#combo-bar",
      { width: "100%" },
      {
        width: "0%",
        duration: CONFIG.combo.window,
        ease: "none",
        onComplete: () => (el.hidden = true),
      },
    );
    if (n >= 3) audio.play("tick");
  });

  function chapterDone(ch) {
    // hoofdstuk af: Fiens imperium krijgt weer een stukje kleur terug
    openModal(empireHtml(state, goals, { title: t("chapter." + ch.key) + " ✓", intro: t("emp.chapterDone") + ` <b>${ICON.sprinkle} +5</b>` }));
    audio.play("hire");
  }

  function celebrateStars(n) {
    if (!CONFIG.showStars) return; // sterren/prestige staan uit (uitbreiden komt ervoor in de plaats)
    openModal(`
      <div class="modal-card stars-card">
        <div class="big-stars">${[1, 2, 3].map((i) => `<span class="${i <= n ? "on" : ""}">${ICON.star(i <= n)}</span>`).join("")}</div>
        <h2>${t(n === 3 ? "stars.complete" : "stars.title", { n })}</h2>
        <p>${t(n === 3 ? "stars.completeText" : "stars.text", { loc: t("loc." + CONFIG.loc.id) })}</p>
        <button class="buy can" data-close>${t("stars.ok")}</button>
      </div>`);
    gsap.from(".big-stars span.on", {
      scale: 0,
      rotate: -90,
      duration: 0.6,
      stagger: 0.15,
      ease: "back.out(2.5)",
    });
    audio.play("hire");
  }

  /* ---------------- panelen ---------------- */
  let openedAt = 0;
  // tabbladen bovenin een paneel (voor gegroepeerde knoppen zoals "Vandaag")
  let pendingTabs = null;
  function setTabs(tabs, active, onPick) {
    pendingTabs = tabs ? { tabs, active, onPick } : null;
  }
  function renderTabs() {
    const el = $("sheet-tabs");
    const pt = pendingTabs;
    pendingTabs = null;
    el.hidden = !pt;
    if (!pt) return (el.innerHTML = "");
    el.innerHTML = pt.tabs.map((x) => `<button data-tab="${x.id}" aria-pressed="${x.id === pt.active}">${x.label}${x.dot ? '<i class="tab-dot"></i>' : ""}</button>`).join("");
    el.querySelectorAll("[data-tab]").forEach((b) =>
      b.addEventListener("click", () => {
        if (b.dataset.tab === pt.active) return;
        audio.play("tap");
        pt.onPick(b.dataset.tab);
      }),
    );
  }
  function openSheet(s) {
    const wasOpen = !!sheet && !$("sheet").hidden;
    sheet = s;
    openedAt = performance.now();
    renderTabs();
    renderSheet();
    $("sheet").hidden = false;
    $("scrim").hidden = false;
    if (wasOpen) return;
    gsap.fromTo(
      "#sheet",
      { yPercent: 110 },
      { yPercent: 0, duration: 0.4, ease: "back.out(1.2)" },
    );
    gsap.fromTo("#scrim", { opacity: 0 }, { opacity: 1, duration: 0.25 });
  }
  const openVitrine = (id) => openSheet({ kind: "vitrine", id });
  function closeSheet() {
    if (!sheet) return;
    document.body.classList.remove('tut-settings');
    sheet = null;
    gsap.to("#sheet", {
      yPercent: 110,
      duration: 0.25,
      ease: "power2.in",
      onComplete: () => ($("sheet").hidden = true),
    });
    gsap.to("#scrim", {
      opacity: 0,
      duration: 0.25,
      onComplete: () => ($("scrim").hidden = true),
    });
  }
  $("sheet-close").addEventListener("click", closeSheet);
  $("scrim").addEventListener("click", () => performance.now() - openedAt > 450 && closeSheet());
  // omlaag vegen over de kop van het paneel = sluiten
  {
    let sy = null;
    const head = document.querySelector("#sheet .sheet-head");
    head.addEventListener("pointerdown", (e) => (sy = e.clientY));
    window.addEventListener("pointerup", (e) => {
      if (sy != null && e.clientY - sy > 60) closeSheet();
      sy = null;
    });
  }

  function renderSheet() {
    if (!sheet) return;
    if (sheet.kind === "vitrine") return renderVitrine(sheet.id);
    if (sheet.kind === "staff") return renderStaff();
    if (sheet.kind === "office") return renderOffice();
    if (sheet.kind === "marketing") return renderMarketing();
    if (sheet.kind === "menu") return renderMenu();
    if (sheet.kind === "construction") return renderConstruction();
    if (sheet.kind === "rating") return renderRating();
    if (sheet.render)
      return sheet.render($("sheet-body"), { $, closeSheet, refresh });
  }

  function setHead(title, sub, swatchCss, iconHtml = "") {
    $("sheet-title").textContent = title;
    $("sheet-sub").textContent = sub;
    $("sheet-swatch").style.background = swatchCss;
    $("sheet-swatch").innerHTML = iconHtml;
  }

  function fmtLeft(ms) {
    const sec = Math.ceil(ms / 1000);
    const h = Math.floor(sec / 3600),
      m = Math.floor((sec % 3600) / 60),
      ss = sec % 60;
    return h ? `${h}u ${String(m).padStart(2, "0")}m` : `${m}:${String(ss).padStart(2, "0")}`;
  }
  function renderVitrine(id) {
    const f = eco.flavorDef(id);
    const st = state.flavors[id];
    const name = t("flavor." + id);
    setHead(name, "", hexCss(f.color));
    const buy = $("sheet-buy");
    buy.hidden = false;
    if (!st.unlocked) {
      $("sheet-sub").textContent = t("sheet.newFlavor");
      const b = eco.buildForFlavor(id);
      const left = b
        ? Math.ceil(b.cost - eco.buildPaid(state, b.id))
        : f.unlockCost;
      const avail = b ? eco.buildAvailable(state, b) : true;
      $("sheet-body").innerHTML =
        `<p class="sheet-text">${avail ? t("sheet.lockedText", { flavor: name }) : t("sheet.lockedLater")}</p>
        <div class="stats"><div><span>${t("sheet.price")}</span><b>${money(eco.priceAtLevel(id, 1, state))}</b></div></div>`;
      buy.innerHTML = `<span>${t("sheet.goto")}</span><b>${money(left)}</b>`;
      buy.disabled = !avail;
      buy.classList.toggle("can", avail);
      buy.dataset.action = "goto";
      return;
    }
    const lvl = st.level;
    const max = eco.isMaxLevel(state, id);
    const n = max ? 0 : eco.upgradeAmount(state, id, buyChoice);
    const to = lvl + n;
    $("sheet-sub").textContent =
      t("sheet.level", { n: lvl }) + " / " + CONFIG.vitrine.maxLevel;
    const s1 = eco.scoopTimeAtLevel(lvl).toFixed(2).replace(".", ",");
    const s2 = eco.scoopTimeAtLevel(to).toFixed(2).replace(".", ",");
    const ms = eco.nextMilestone(lvl);
    const prevMs = [0, ...CONFIG.vitrine.milestones]
      .filter((m) => m <= lvl)
      .pop();
    const pct = ms ? ((lvl - prevMs) / (ms - prevMs)) * 100 : 100;
    const rec = eco.recipeOf(state, id);
    const tubs = eco.tubsOf(state, id);
    const recMax = eco.isMaxRecipe(state, id);
    const tubMax = eco.isMaxTubs(state, id);
    const recCost = eco.recipeCost(state, id);
    const tubCost = eco.tubCost(state, id);
    const recBtn = recMax
      ? `<p class="vc-note">${t("vit.recipeMax")}</p>`
      : eco.recipeReady(state, id)
        ? `<button class="vc-buy ${state.money >= recCost ? "can" : ""}" data-act="recipe"><span>${t("vit.recipeBuy")}</span><b>${money(recCost)}</b></button>`
        : `<p class="vc-note lock">${t("vit.recipeNeed", { n: eco.recipeNeedLevel(state, id) })}</p>`;
    const tubBtn = tubMax
      ? `<p class="vc-note">${t("vit.tubsMax")}</p>`
      : `<button class="vc-buy ${state.money >= tubCost ? "can" : ""}" data-act="tub"><span>${t("vit.tubBuy")}</span><b>${money(tubCost)}</b></button>`;
    const tubDots = Array.from({ length: CONFIG.vitrine.tubsMax }, (_, k) => `<i class="${k < tubs ? "on" : ""}" style="${k < tubs ? `background:${hexCss(f.color)}` : ""}"></i>`).join("");
    $("sheet-body").innerHTML = `
      <div class="vit-card">
        <div class="vc-head"><b>${t("vit.recipe")}</b><span>${rec} / ${CONFIG.vitrine.recipeMax}</span></div>
        <div class="vc-row"><span>${t("sheet.price")}</span><b>${money(eco.priceOf(state, id))}${recMax ? "" : ` <em>→ ${money(eco.priceAtRecipe(id, rec + 1, state))}</em>`}</b></div>
        ${recBtn}
      </div>
      <div class="vit-card">
        <div class="vc-head"><b>${t("vit.tubs")}</b><span>${tubs} / ${CONFIG.vitrine.tubsMax}</span></div>
        <div class="vc-tubs">${tubDots}</div>
        <p class="vc-eff">${t("vit.tubEff", { c: Math.round(CONFIG.vitrine.tubCustomers * 100), d: Math.round(CONFIG.vitrine.tubDouble * 100) })}</p>
        ${tubBtn}
      </div>
      <div class="vit-card">
        <div class="vc-head"><b>${t("vit.speed")}</b><span>${t("sheet.level", { n: lvl })} / ${CONFIG.vitrine.maxLevel}</span></div>
        <div class="milestone">
          <div class="ms-bar"><i style="width:${pct.toFixed(1)}%"></i></div>
          <span>${ms ? t("vit.msNext", { n: ms }) : t("sheet.allMilestones")}</span>
        </div>
        <div class="vc-row"><span>${t("sheet.speed")}</span><b>${t("sheet.seconds", { n: s1 })}${max ? "" : ` <em>→ ${t("sheet.seconds", { n: s2 })}</em>`}</b></div>
        <div class="seg" role="group" aria-label="${t("sheet.buyAmount")}">
          ${[1, 10, "max"].map((c) => `<button data-buy="${c}" aria-pressed="${buyChoice === c}">${c === "max" ? t("buy.max") : "×" + c}</button>`).join("")}
        </div>
      </div>`;
    $("sheet-body")
      .querySelectorAll("[data-act]")
      .forEach((b) =>
        b.addEventListener("click", () => {
          const ok = b.dataset.act === "tub" ? eco.buyTub(state, id) : eco.buyRecipe(state, id);
          if (ok) {
            audio.play("upgrade");
            toast(b.dataset.act === "tub" ? t("vit.tubDone", { flavor: name, n: eco.tubsOf(state, id) }) : t("vit.recipeDone", { flavor: name, p: money(eco.priceOf(state, id)) }));
            renderSheet();
          } else {
            audio.play("nope");
            gsap.fromTo(b, { x: -8 }, { x: 0, duration: 0.4, ease: "elastic.out(1,0.2)" });
            toast(t("toast.notEnough"));
          }
        }),
      );
    $("sheet-body")
      .querySelectorAll("[data-buy]")
      .forEach((b) =>
        b.addEventListener("click", () => {
          buyChoice = b.dataset.buy === "max" ? "max" : +b.dataset.buy;
          audio.play("tap");
          renderSheet();
        }),
      );
    const gate = eco.gatePending(state, id);
    if (gate) {
      // mijlpaal: eerst de vitrine laten verbouwen door een ambachtsman
      const key = eco.gateKey(id, gate);
      const busy = state.construction?.[key];
      const mins = Math.round(eco.GATE_SECONDS[gate] / 60);
      $("sheet-body").insertAdjacentHTML(
        "afterbegin",
        `<p class="sheet-text gate-note">${busy ? t("gate.busy", { n: gate }) : t("gate.text", { n: gate, t: mins >= 60 ? t("gate.hours", { h: Math.round(mins / 60) }) : t("gate.mins", { m: mins }) })}</p>`,
      );
      if (busy) {
        buy.innerHTML = `<span>${t("gate.view")}</span><b>${fmtLeft(eco.constructionLeft(state, key))}</b>`;
        buy.dataset.action = "gateView";
        buy.dataset.key = key;
        buy.disabled = false;
        buy.classList.add("can");
      } else {
        const gc = eco.gateCost(state, id);
        buy.innerHTML = `<span>${t("gate.start", { n: gate })}</span><b>${money(gc)}</b>`;
        buy.dataset.action = "gate";
        buy.disabled = false;
        buy.classList.toggle("can", state.money >= gc && eco.crewFree(state));
      }
    } else if (max) {
      buy.innerHTML = `<span>${t("sheet.max")}</span>`;
      buy.disabled = true;
      buy.classList.remove("can");
    } else {
      const cost = eco.upgradeCostN(state, id, n);
      buy.innerHTML = `<span>${t("sheet.upgradeN", { n })}</span><b>${money(cost)}</b>`;
      buy.disabled = false;
      buy.classList.toggle("can", state.money >= cost);
      buy.dataset.action = "upgrade";
      buy.dataset.n = n;
    }
  }

  // rij met icoon, titel, uitleg en koopknop
  function row({ icon, title, sub, cost, action, done, doneText }) {
    const can = !done && cost != null && state.money >= cost;
    return `<div class="row">
      <span class="row-ic">${icon}</span>
      <span class="row-txt"><b>${title}</b><small>${sub}</small></span>
      ${done ? `<span class="row-done">${doneText ?? "✓"}</span>` : `<button class="row-buy ${can ? "can" : ""}" data-act="${action}">${money(cost)}</button>`}
    </div>`;
  }

  function renderStaff() {
    setHead(t("staff.title"), t("staff.sub"), "#FFF0C8", ICON.person);
    $("sheet-buy").hidden = true;
    const hc = eco.hireCost(state);
    const sp = eco.upgLevel(state, "speed"),
      ca = eco.upgLevel(state, "capacity");
    // je team: naam, talent, niveau en ervaring; trainen maakt ze beter
    const team = Array.from({ length: state.workers }, (_, i) => {
      const st = ST.staffOf(state, i);
      const tc = ST.trainCost(state, i);
      const pct = st.lvl >= ST.MAX_LVL ? 100 : Math.round(((st.xp || 0) / ST.xpNeed(st.lvl)) * 100);
      return `<div class="sf-card"><span class="sf-ic">${ST.TRAITS[st.trait]?.icon || "🙂"}</span><span class="sf-txt"><b>${st.name} <small>${t("staff.lvl", { n: st.lvl })}</small></b><small>${t("trait." + st.trait)}: ${t("trait." + st.trait + ".sub", { p: Math.round(ST.traitPower(state, i, Object.keys(ST.TRAITS[st.trait]).find((k) => k !== "icon")) * (st.trait === "sterk" ? 1 : 100)) })}</small><i class="sf-xp"><b style="width:${pct}%"></b></i></span>${
        tc == null ? `<span class="row-done">${t("staff.max")}</span>` : `<button class="row-buy ${state.money >= tc ? "can" : ""}" data-train="${i}"><small>${t("staff.train")}</small>${money(tc)}</button>`
      }</div>`;
    }).join("");
    const cands =
      hc == null
        ? `<p class="sheet-text small">${t("staff.full")}</p>`
        : !eco.canHire(state)
          ? `<p class="sheet-text small">${t("staff.needRoom")}</p>`
          : `<div class="sf-cands">${ST.candidates(state)
              .map(
                (c, k) =>
                  `<div class="sf-cand"><span class="sf-ic big">${ST.TRAITS[c.trait].icon}</span><b>${c.name}</b><small>${t("trait." + c.trait)}${c.lvl > 1 ? " · " + t("staff.lvl", { n: c.lvl }) : ""}</small><em>${t("trait." + c.trait + ".short")}</em><button class="row-buy ${state.money >= hc ? "can" : ""}" data-cand="${k}">${money(hc)}</button></div>`,
              )
              .join("")}</div>`;
    $("sheet-body").innerHTML = `${state.workers ? `<h3 class="sub-h">${t("staff.team")}</h3><div class="sf-team">${team}</div>` : ""}
      <h3 class="sub-h">${t("staff.hire")} <small>(${state.workers}/${eco.maxWorkers()})</small></h3>${cands}
      <div class="rows">
      ${row({ icon: ICON.boot, title: t("staff.speed", { n: sp }), sub: t("staff.speedSub", { p: Math.round(CONFIG.staff.upgrades.speed.scoopPerLevel * 100) }), cost: eco.upgCost(state, "speed"), action: "speed", done: eco.upgCost(state, "speed") == null, doneText: t("staff.max") })}
      ${row({ icon: ICON.stack, title: t("staff.capacity", { n: eco.playerCapacity(state) }), sub: t("staff.capacitySub", { w: eco.workerCapacity(state) }), cost: eco.upgCost(state, "capacity"), action: "capacity", done: eco.upgCost(state, "capacity") == null, doneText: t("staff.max") })}
    </div>${renderRoles()}`;
    bindRows();
    const body = $("sheet-body");
    body.querySelectorAll("[data-cand]").forEach((b) =>
      b.addEventListener("click", () => {
        if (ST.hireCandidate(state, +b.dataset.cand)) {
          audio.play("hire");
          toast(t("toast.hired"));
          renderStaff();
        } else {
          audio.play("nope");
          toast(t("toast.notEnough"));
        }
      }),
    );
    body.querySelectorAll("[data-train]").forEach((b) =>
      b.addEventListener("click", () => {
        if (ST.train(state, +b.dataset.train)) {
          audio.play("upgrade");
          renderStaff();
        } else {
          audio.play("nope");
          toast(t("toast.notEnough"));
        }
      }),
    );
    $("sheet-body")
      .querySelectorAll("[data-role]")
      .forEach((b) =>
        b.addEventListener("click", () => {
          const [i, r] = b.dataset.role.split(":");
          if (eco.setRole(state, +i, r)) {
            audio.play("tap");
            renderStaff();
          }
        }),
      );
  }

  function renderRoles() {
    if (!state.workers) return "";
    const rows = Array.from({ length: state.workers }, (_, i) => {
      const cur = eco.roleOf(state, i);
      return `<div class="role-row"><b>${ST.staffOf(state, i).name}</b><span class="role-chips">${eco.ROLE_IDS.map((r) => `<button class="chip ${r === cur ? "on" : ""}" data-role="${i}:${r}">${t("role." + r)}</button>`).join("")}</span></div>`;
    }).join("");
    const cur = Array.from({ length: state.workers }, (_, i) =>
      eco.roleOf(state, i),
    );
    const warn =
      cur.includes("serve") && !cur.includes("scoop") && !cur.includes("all")
        ? `<p class="sheet-text small">${t("role.warnScoop")}</p>`
        : "";
    return `<h3 class="sub-h">${t("role.title")}</h3><p class="sheet-text small">${t("role.text")}</p><div class="roles">${rows}</div>${warn}
      <p class="sheet-text small">${t("role.legend", { s: Math.round((CONFIG.staff.roles.scoop.scoopMult - 1) * 100), w: Math.round((CONFIG.staff.roles.serve.walkMult - 1) * 100), c: Math.round(CONFIG.staff.roles.cash.upsell * 100) })}</p>`;
  }

  /* ---- menukaart ---- */
  const MENU_ICON = {
    coupe: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 17q12 14 24 0z" fill="#DFF4FF" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M20 27v7M14 35h12" stroke="#2F2A26" stroke-width="3" stroke-linecap="round"/><circle cx="15" cy="15" r="5" fill="#CF7A62" stroke="#2F2A26" stroke-width="2.5"/><circle cx="25" cy="15" r="5" fill="#A7BF9C" stroke="#2F2A26" stroke-width="2.5"/></svg>`,
    shake: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M11 12h18l-3 24H14z" fill="#E8B4A6" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M23 12l5-9" stroke="#2F2A26" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="11" r="5" fill="#fff" stroke="#2F2A26" stroke-width="2.5"/></svg>`,
    wafel: `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="20" width="28" height="13" rx="3" fill="#E9A955" stroke="#2F2A26" stroke-width="3"/><path d="M13 21v11M20 21v11M27 21v11M7 26h26" stroke="#2F2A26" stroke-width="2"/><circle cx="20" cy="15" r="7" fill="#FFF1C9" stroke="#2F2A26" stroke-width="2.5"/></svg>`,
    bolbom: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 20q14 16 28 0z" fill="#DFF4FF" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><circle cx="13" cy="18" r="5" fill="#CF7A62" stroke="#2F2A26" stroke-width="2.5"/><circle cx="27" cy="18" r="5" fill="#A7BF9C" stroke="#2F2A26" stroke-width="2.5"/><circle cx="20" cy="13" r="6" fill="#2F2A26"/><circle cx="20" cy="5" r="3" fill="#E8465F" stroke="#2F2A26" stroke-width="2"/></svg>`,
  };
  function renderMenu() {
    setHead(t("menu.title"), t("menu.sub"), "#F5EEE3", MENU_ICON.coupe);
    $("sheet-buy").hidden = true;
    const rows = eco.MENU_IDS.map((id) => {
      const it = CONFIG.menu.items[id];
      const lvl = eco.menuLevel(state, id);
      const avail = eco.menuAvailable(state, id);
      const cost = eco.menuCost(state, id);
      const sub = !avail
        ? it.needs && !eco.isBuilt(state, it.needs)
          ? t("menu.needsBuild", { what: t("menu.build." + it.needs) })
          : t("menu.needs", { what: t("menu." + it.after) })
        : lvl
          ? t("menu.price", { p: money(eco.menuPrice(state, id)), l: lvl })
          : t("menu.new", { p: money(eco.menuPrice(state, id)) });
      const right = !avail
        ? ""
        : cost == null
          ? `<span class="row-done small">${t("staff.max")}</span>`
          : `<button class="row-buy ${state.money >= cost ? "can" : ""}" data-act="menu:${id}">${lvl ? "" : "+ "}${money(cost)}</button>`;
      return `<div class="row ${avail ? "" : "locked"}"><span class="row-ic">${MENU_ICON[id]}</span><span class="row-txt"><b>${t("menu." + id)}</b><small>${sub}</small></span>${right}</div>`;
    }).join("");
    $("sheet-body").innerHTML =
      `<p class="sheet-text">${t("menu.text")}</p><div class="rows">${rows}</div>`;
    bindRows();
  }

  /* ---- verbouwing (bouwtijd) ---- */
  /** Naam van een klus (gebouw, terras-onderdeel of vitrine-verbouwing). */
  function jobName(key) {
    const vm = /^vit\.(.+)\.(\d+)$/.exec(key);
    if (vm) return t("gate.jobName", { f: t("flavor." + vm[1]), n: vm[2] });
    if (key.startsWith("terras.")) return t("terras." + key.slice(7));
    return t("build." + key);
  }
  function renderConstruction() {
    const id = sheet.id;
    const left = eco.constructionLeft(state, id);
    if (!eco.underConstruction(state, id)) return closeSheet();
    setHead(t("build.title", { what: jobName(id) }), t("build.sub"), "#E9E0D2", ICON.clock);
    $("sheet-buy").hidden = true;
    const job = state.crewJob?.[id];
    const total = CREW.jobTotal(state, id) || left || 1;
    const pct = Math.max(0, Math.min(100, Math.round((1 - left / total) * 100)));
    const phase = CREW.jobPhase(state, id);
    const who = job?.who ? t("crew." + job.who) : null;
    const adOk = store.adsLeft(state.G, "speed") > 0;
    const sk = eco.skipCost(state, id);
    const fam = CREW.familyOfDay();
    const famOk = CREW.familyReady(state.G);
    const status = phase === "delivery" ? t("crew.delivering") : who ? t("crew.working", { who, trade: t("crew.trade." + CREW.craft(job.who).trade) }) : t("build.text");
    $("sheet-body").innerHTML =
      `<div class="build-timer"><b>${fmtLeft(left)}</b><i><em style="width:${pct}%"></em></i></div>
      <p class="sheet-text">${status}</p>
      <div class="rows">
        ${famOk ? `<div class="row"><span class="row-ic">🫶</span><span class="row-txt"><b>${t("fam.help", { who: t("fam." + fam.id) })}</b><small>${t("fam.line." + fam.id)}</small></span><button class="row-buy can" data-speed="fam">${t("fam.free")}</button></div>` : ""}
        <div class="row"><span class="row-ic">${ICON.boot}</span><span class="row-txt"><b>${t("build.ad")}</b><small>${t("build.adSub")}</small></span>${adOk ? `<button class="row-buy can ad" data-speed="ad">${store.noAds(state.G) ? t("shop.free") : "▶ " + t("shop.watch")}</button>` : `<span class="row-done small">${t("shop.tomorrow")}</span>`}</div>
        <div class="row"><span class="row-ic">${ICON.sprinkle}</span><span class="row-txt"><b>${t("build.skip")}</b><small>${t("build.skipSub")}</small></span><button class="row-buy ${state.G.sprinkles >= sk ? "can" : ""}" data-speed="skip">${sk ? sk + " " + ICON.sprinkle : t("shop.free")}</button></div>
      </div>`;
    $("sheet-body")
      .querySelector('[data-speed="fam"]')
      ?.addEventListener("click", () => {
        if (CREW.useFamily(state, id)) {
          audio.play("hire");
          toast(t("fam.thanks", { who: t("fam." + fam.id) }));
          eco.tickConstruction(state);
        }
        if (sheet?.kind === "construction") renderConstruction();
      });
    $("sheet-body")
      .querySelector('[data-speed="ad"]')
      ?.addEventListener("click", () =>
        watchAd("speed", () => {
          eco.speedUp(state, id, 30 * 60 * 1000);
          audio.play("hire");
          toast(t("build.faster"));
          if (sheet?.kind === "construction") renderConstruction();
        }),
      );
    $("sheet-body")
      .querySelector('[data-speed="skip"]')
      ?.addEventListener("click", () => {
        if (eco.skipWithSprinkles(state, id)) audio.play("upgrade");
        else {
          audio.play("nope");
          toast(t("build.noSprinkles"));
        }
        if (sheet?.kind === "construction") renderConstruction();
      });
  }
  setInterval(
    () =>
      sheet?.kind === "construction" &&
      $("sheet") &&
      !$("sheet").hidden &&
      renderConstruction(),
    1000,
  );

  /* ---- beoordeling ---- */
  const WEATHER_IC = { heat: "☀️", rain: "🌧️", none: "" };
  function renderRating() {
    const r = state.rating ?? CONFIG.rating.start;
    setHead(
      t("rating.title"),
      t("rating.sub", {
        r: r.toFixed(1).replace(".", ","),
        p: Math.round(eco.ratingCrowd(state) * 100),
      }),
      "#F5EEE3",
      ICON.star(true),
    );
    $("sheet-buy").hidden = true;
    const parts = eco.ratingParts(state);
    const bars = Object.entries(parts)
      .map(
        ([k, v]) =>
          `<div class="rate-row"><span>${t("rating." + k)}</span><i><em style="width:${Math.round(v * 100)}%"></em></i><b>${Math.round(v * 5 * 10) / 10}</b></div>`,
      )
      .join("");
    // drie gastenreviews: de zwakste onderdelen eerst
    const sorted = Object.entries(parts).sort((a, b) => a[1] - b[1]);
    const reviews = sorted
      .slice(0, 3)
      .map(([k, v], i) => {
        const good = v > 0.75;
        const stars = good ? (v > 0.9 ? 5 : 4) : v > 0.5 ? 3 : v > 0.25 ? 2 : 1;
        return `<div class="review"><span class="rev-stars">${"★".repeat(stars)}${"☆".repeat(5 - stars)}</span><p>“${t("review." + k + (good ? ".good" : ".bad"))}”</p><small>${t("review.name" + i)}</small></div>`;
      })
      .join("");
    $("sheet-body").innerHTML =
      `<div class="rate-big">${"★".repeat(Math.round(r))}<span>${"★".repeat(5 - Math.round(r))}</span></div>
      <div class="rate-bars">${bars}</div>
      <h3 class="sub-h">${t("rating.reviews")}</h3>${reviews}
      <p class="sheet-text small">${t("rating.tip")}</p>`;
  }
  $("rating").addEventListener("click", () => openSheet({ kind: "rating" }));
  function renderRatingChip() {
    $("rating-v").textContent =
      (state.rating ?? CONFIG.rating.start).toFixed(1).replace(".", ",") +
      "  ✿ " +
      decorEffects(state).sfeer;
    $("weather-ic").textContent =
      WEATHER_IC[world?.specials?.weather ?? "none"] || "";
  }

  function renderMarketing() {
    setHead(
      t("mkt.title"),
      t("mkt.sub", { p: Math.round((world?.street.attraction() ?? 0) * 100) }),
      "#2E3B33",
      ICON.megaphone,
    );
    $("sheet-buy").hidden = true;
    const items = Object.keys(CONFIG.marketing.items)
      .map((id) =>
        row({
          icon: ICON.megaphone,
          title:
            t("mkt." + id) + ` (${eco.mktLevel(state, id)}/${eco.mktMax(id)})`,
          sub: t("mkt." + id + ".sub", {
            p: Math.round(CONFIG.marketing.items[id].per * 100),
          }),
          cost: eco.mktCost(state, id),
          action: "mkt:" + id,
          done: eco.mktCost(state, id) == null,
          doneText: t("staff.max"),
        }),
      )
      .join("");
    const camps = Object.entries(CONFIG.marketing.campaigns)
      .map(([id, c]) => {
        const avail = eco.campaignAvailable(state, id);
        const active = eco.campaignActive(state, id);
        const ready = eco.campaignReady(state, id);
        const left = Math.ceil(
          ((state.campaigns?.[id]?.until || 0) - Date.now()) / 1000,
        );
        const wait = Math.ceil(
          ((state.campaigns?.[id]?.readyAt || 0) - Date.now()) / 60000,
        );
        const sub = !avail
          ? t("mkt.needs", { what: t("mkt." + c.after) })
          : active
            ? t("mkt.active", { s: left })
            : t("mkt.camp.sub", {
                p: Math.round(c.boost * 100),
                m: Math.round(c.seconds / 60),
              });
        const right =
          !avail || active || !ready
            ? `<span class="row-done small">${active ? "✓" : !avail ? "" : t("shop.wait", { m: wait })}</span>`
            : `<button class="row-buy ${state.money >= eco.campaignCost(id) ? "can" : ""}" data-act="camp:${id}">${money(eco.campaignCost(id))}</button>`;
        return `<div class="row"><span class="row-ic">${ICON.megaphone}</span><span class="row-txt"><b>${t("mkt.camp." + id)}</b><small>${sub}</small></span>${right}</div>`;
      })
      .join("");
    const lost = state.stats.lostCustomers || 0;
    $("sheet-body").innerHTML =
      `<p class="sheet-text">${t("mkt.text")}</p>${lost ? `<p class="sheet-text small">${t("mkt.lost", { n: lost })}</p>` : ""}
      <h3 class="sub-h">${t("mkt.campaigns")}</h3><div class="rows">${camps}</div>
      <h3 class="sub-h">${t("mkt.fixed")}</h3><div class="rows">${items}</div>`;
    bindRows();
  }

  function renderOffice() {
    setHead(
      t("office.title"),
      t("office.sub", { n: state.managerLvl }),
      "#D8F0F7",
      ICON.tie,
    );
    $("sheet-buy").hidden = true;
    const c = eco.managerUpgradeCost(state);
    const nextLvl = state.managerLvl + 1;
    const capNext = CONFIG.manager.capHours[nextLvl - 1];
    $("sheet-body").innerHTML = `
      <p class="sheet-text">${t("office.text")}</p>
      <div class="stats">
        <div><span>${t("office.cap")}</span><b>${t("office.hours", { n: eco.managerCapHours(state) })}${c != null ? ` <em>→ ${t("office.hours", { n: capNext + eco.starLevel(state.G, "offline") })}</em>` : ""}</b></div>
        <div><span>${t("office.eff")}</span><b>${Math.round(eco.managerEfficiency(state) * 100)}%${c != null ? ` <em>→ ${Math.round(CONFIG.manager.efficiency[nextLvl - 1] * 100)}%</em>` : ""}</b></div>
      </div>
      <div class="rows">${row({ icon: ICON.clock, title: t("office.upgrade"), sub: t("office.upgradeSub"), cost: c, action: "manager", done: c == null, doneText: t("staff.max") })}</div>`;
    bindRows();
  }

  function bindRows() {
    $("sheet-body")
      .querySelectorAll("[data-act]")
      .forEach((b) =>
        b.addEventListener("click", () => {
          const a = b.dataset.act;
          const ok = a.startsWith("menu:")
            ? eco.buyMenu(state, a.slice(5))
            : a.startsWith("mkt:")
              ? eco.buyMarketing(state, a.slice(4))
              : a.startsWith("camp:")
                ? eco.startCampaign(state, a.slice(5))
                : a === "hire"
                  ? eco.hireWorker(state)
                  : a === "manager"
                    ? eco.upgradeManager(state)
                    : eco.buyStaffUpgrade(state, a);
          if (ok) {
            audio.play(a === "hire" ? "hire" : "upgrade");
            if (a === "hire") toast(t("toast.hired"));
            renderSheet();
          } else {
            audio.play("nope");
            gsap.fromTo(
              b,
              { x: -6 },
              { x: 0, duration: 0.4, ease: "elastic.out(1,0.2)" },
            );
            toast(t("toast.notEnough"));
          }
        }),
      );
  }

  $("sheet-buy").addEventListener("click", () => {
    if (sheet?.kind !== "vitrine") return;
    const id = sheet.id;
    const name = t("flavor." + id);
    if ($("sheet-buy").dataset.action === "gateView") {
      openSheet({ kind: "construction", id: $("sheet-buy").dataset.key });
      return;
    }
    if ($("sheet-buy").dataset.action === "gate") {
      const r = eco.startVitGate(state, id);
      if (r === true) {
        audio.play("hire");
        toast(t("gate.started"));
        renderSheet();
      } else {
        audio.play("nope");
        toast(r === "busy" ? t("crew.allBusy") : t("toast.notEnough"));
      }
      return;
    }
    if ($("sheet-buy").dataset.action === "goto") {
      const b = eco.buildForFlavor(id);
      closeSheet();
      if (b) bus.emit("gotoBuild", b.id);
      audio.play("tap");
      return;
    }
    const ok = eco.upgradeFlavor(state, id, +$("sheet-buy").dataset.n || 1);
    if (ok) {
      toast(t("toast.upgraded", { flavor: name, n: state.flavors[id].level }));
      gsap.fromTo(
        "#sheet-buy",
        { scale: 0.92 },
        { scale: 1, duration: 0.5, ease: "elastic.out(1,0.4)" },
      );
      renderSheet();
    } else {
      audio.play("nope");
      gsap.fromTo(
        "#sheet-buy",
        { x: -8 },
        { x: 0, duration: 0.4, ease: "elastic.out(1,0.2)" },
      );
      toast(t("toast.notEnough"));
    }
  });

  /* ---------------- modaal venster ---------------- */
  function openModal(html, onClose) {
    const m = $("modal");
    m.innerHTML = html;
    m.hidden = false;
    gsap.fromTo(
      m.firstElementChild,
      { scale: 0.7, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.8)" },
    );
    const close = () => {
      gsap.to(m.firstElementChild, {
        scale: 0.85,
        opacity: 0,
        duration: 0.2,
        onComplete: () => (m.hidden = true),
      });
      onClose?.();
    };
    m.querySelectorAll("[data-close]").forEach((b) =>
      b.addEventListener("click", close),
    );
    // tik naast de kaart: standaardknop (bijv. ophalen) of gewoon sluiten
    m.onclick = (e) => {
      if (e.target !== m || m.hidden) return;
      const def = m.querySelector("[data-default]");
      if (def) def.click();
      else close();
    };
    return { el: m, close };
  }

  /** Welkom terug met offline-opbrengst (A5). x2 is een plaatshouder voor een vrijwillige beloningsvideo. */
  function welcomeBack(res, onClaim) {
    const hours = Math.floor(res.seconds / 3600),
      mins = Math.floor((res.seconds % 3600) / 60);
    const away = hours
      ? t("welcome.hm", { h: hours, m: mins })
      : t("welcome.m", { m: Math.max(1, mins) });
    // De Grachtkrant: wat er gebeurde terwijl je weg was
    const flavs = Object.keys(state.flavors || {}).filter((id) => state.flavors[id]?.unlocked);
    const best = flavs.sort((a, b) => (state.servedBy?.[b] || 0) - (state.servedBy?.[a] || 0))[0];
    const avg = flavs.length ? flavs.reduce((a, id) => a + eco.priceOf(state, id), 0) / flavs.length : 1;
    const guests = Math.max(1, Math.round(res.amount / Math.max(0.5, avg)));
    const shopName = state.G.brand?.name || "Zoet";
    const day = dateText(new Date(), { weekday: "long", day: "numeric", month: "long" });
    const m = openModal(`
      <div class="modal-card welcome paper">
        <div class="np-head"><span>${day}</span><b>${t("np.name")}</b><span>${t("np.price")}</span></div>
        <h2 class="np-title">${t("np.headline", { shop: shopName, n: guests })}</h2>
        <div class="np-cols">
          <p>${t("np.body", { away, shop: shopName })}${res.capped ? " " + t("welcome.capped") : ""}</p>
          <p>${best ? t("np.best", { f: t("flavor." + best) }) : ""} ${t("np.rating", { r: (state.rating ?? 4).toFixed(1).replace(".", ",") })}</p>
        </div>
        <div class="np-funny"><small>${t("np.alsoNews")}</small><p>${(() => {
          const list = t("np.funny").split("|");
          return list[Math.floor(Math.random() * list.length)].replace("{shop}", shopName);
        })()}</p></div>
        <div class="np-earn"><small>${t("np.earned")}</small><div class="welcome-amount">${money(res.amount)}</div></div>
        ${res.done?.length ? `<div class="wb-done"><small>${t("job.whileAway")}</small>${res.done.map((id) => `<span>✓ ${t("job." + id)}</span>`).join("")}</div>` : ""}
        <button class="buy can" id="wb-double"><span>${t("welcome.double")}</span><b>${money(res.amount * 2)}</b></button>
        <small class="later">${t("welcome.videoLater")}</small>
        <button class="buy" id="wb-claim" data-default><span>${t("welcome.claim")}</span><b>${money(res.amount)}</b></button>
      </div>`);
    gsap.fromTo(".paper", { rotate: -6, scale: 0.8 }, { rotate: 0, scale: 1, duration: 0.6, ease: "back.out(1.8)" });
    const claim = (mult) => {
      const r = $("wb-claim").getBoundingClientRect();
      onClaim(res.amount * mult);
      flyCoins({ x: r.left + r.width / 2, y: r.top }, 12);
      audio.play("cash");
      m.close();
    };
    $("wb-double").addEventListener("click", () =>
      watchAd("offline", () => claim(2)),
    );
    $("wb-claim").addEventListener("click", () => claim(1));
  }

  /* ---------------- reclamefilmpje (plaatshouder) ---------------- */
  // In de app komt hier een echte beloningsvideo (AdMob). Met "geen reclame" krijg je de beloning direct.
  function watchAd(kind, onReward) {
    store.ensureStore(state.G);
    if (store.adsLeft(state.G, kind) <= 0) {
      toast(t("ad.limit"));
      return false;
    }
    store.countAd(state.G, kind);
    if (store.noAds(state.G)) {
      onReward();
      return true;
    }
    // in de app: echte video via de platformlaag; in de browser: de nepvideo hieronder
    platform
      .showRewarded(() => fakeAd())
      .then((ok) => (ok ? onReward() : toast(t("ad.failed"))));
    return true;
  }
  function fakeAd() {
    return new Promise((resolve) => {
      const ov = document.createElement("div");
      ov.className = "ad-overlay";
      ov.innerHTML = `<div class="ad-box"><small>${t("ad.label")}</small><b>${t("ad.title")}</b><span class="ad-count">3</span><p>${t("ad.text")}</p></div>`;
      document.body.appendChild(ov);
      let n = 3;
      const iv = setInterval(() => {
        n--;
        ov.querySelector(".ad-count").textContent = n;
        if (n <= 0) {
          clearInterval(iv);
          ov.remove();
          resolve(true);
        }
      }, 800);
    });
  }

  /* ---------------- meldingen ---------------- */
  // Meldingen: hooguit 2 tegelijk, de rest in een wachtrij; dezelfde melding wordt samengevoegd (×2).
  const toastQ = [];
  const toastLive = [];
  function toast(msg) {
    const same = toastLive.find((x) => x.msg === msg) || toastQ.find((x) => x.msg === msg);
    if (same) {
      same.n++;
      if (same.el) {
        same.el.textContent = `${msg} ×${same.n}`;
        gsap.fromTo(same.el, { scale: 1.06 }, { scale: 1, duration: 0.3 });
        same.until = Math.max(same.until, performance.now() + 1500);
      }
      return;
    }
    toastQ.push({ msg, n: 1 });
    if (toastQ.length > 6) toastQ.shift();
    pumpToasts();
  }
  function pumpToasts() {
    while (toastLive.length < 2 && toastQ.length) {
      const it = toastQ.shift();
      const el = document.createElement("div");
      el.className = "toast";
      el.textContent = it.n > 1 ? `${it.msg} ×${it.n}` : it.msg;
      $("toasts").appendChild(el);
      it.el = el;
      it.until = performance.now() + 2500;
      toastLive.push(it);
      gsap.fromTo(el, { y: -16, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" });
      const tick = () => {
        if (performance.now() < it.until) return setTimeout(tick, 250);
        gsap.to(el, {
          opacity: 0,
          y: -10,
          duration: 0.3,
          onComplete: () => {
            el.remove();
            toastLive.splice(toastLive.indexOf(it), 1);
            pumpToasts();
          },
        });
      };
      setTimeout(tick, 2500);
    }
  }

  /* ---------------- joystick ---------------- */
  function showStick(origin, cur) {
    const el = $("stick");
    el.hidden = false;
    el.style.transform = `translate(${origin.x}px, ${origin.y}px)`;
    const dx = cur.x - origin.x,
      dy = cur.y - origin.y;
    const len = Math.hypot(dx, dy),
      k = Math.min(1, 46 / Math.max(len, 1));
    $("stick-knob").style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  }
  function hideStick() {
    $("stick").hidden = true;
  }

  /* ---------------- wijzer naar het doel ---------------- */
  function updatePointer() {
    const g = goals.currentGoal(state);
    let target = null;
    if (g && world && !goals.goalDone(state) && state.goalsClaimed < 12)
      target = world.goalTarget(g);
    const ptr = $("pointer");
    if (target && !sheet && $("modal").hidden) {
      ptr.hidden = false;
      ptr.style.transform = `translate(${target.x}px, ${target.y}px)`;
    } else ptr.hidden = true;
  }

  function refresh() {
    if (sheet) renderSheet();
    $("sprinkle-pill").hidden = !state.G.sprinkles && !state.G.tutDone;
    $("sprinkles").textContent = short(state.G.sprinkles);
  }
  refresh();
  renderGoal();

  $("attract").addEventListener("click", () =>
    openSheet({ kind: "marketing" }),
  );
  function renderAttract() {
    if (!world?.street || !eco.isBuilt(state, "board"))
      return ($("attract").hidden = true);
    $("attract").hidden = false;
    $("attract-p").textContent =
      Math.round(world.street.attraction() * 100) + "%";
  }
  bus.on("lostCustomer", () =>
    gsap.fromTo(
      "#attract",
      { x: -5 },
      { x: 0, duration: 0.4, ease: "elastic.out(1,0.2)" },
    ),
  );

  function renderTurbo() {
    const left = (state.G.turboUntil || 0) - Date.now();
    $("turbo").hidden = left <= 0;
    if (left > 0)
      $("turbo-t").textContent =
        `×2 ${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}`;
  }

  let goalT = 0;
  return {
    attachWorld(w) {
      world = w;
    },
    sheetKind: () => sheet?.kind ?? null,
    flyCoins,
    openVitrine,
    openStaff: () => openSheet({ kind: "staff" }),
    openOffice: () => openSheet({ kind: "office" }),
    openMarketing: () => openSheet({ kind: "marketing" }),
    openMenu: () => openSheet({ kind: "menu" }),
    openConstruction: (id) => openSheet({ kind: "construction", id }),
    chapterDone,
    watchAd,
    openSheet,
    setTabs,
    closeSheet,
    openModal,
    welcomeBack,
    showStick,
    hideStick,
    toast,
    refresh,
    nav: $("nav"),
    update(dt) {
      goalT -= dt;
      if (goalT <= 0) {
        goalT = 0.2;
        renderGoal();
        renderTurbo();
        renderAttract();
        renderRatingChip();
        $("money-rate").textContent =
          state.incomeRate > 0.001
            ? money((state.incomeRate || 0) * 60) + t("hud.perMin")
            : "";
      }
      updatePointer();
    },
  };
}
