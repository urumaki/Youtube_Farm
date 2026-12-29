// DOM overlay (counter, labels, captions, goal, CTA). Everything stays inside the platform safe zone:
// no key text in the top 220 px, the bottom 380 px or the right 160 px of the 1080x1920 frame.
import { tagClass, tagOrder, tagSpot } from './group.js';
import * as THREE from 'three';
import { JOBS } from '../../sim/tiers.js';
import { START_GOLD, COIN_PER_VIDEO, SIGN_PRICE, goldBoard } from '../../sim/coins.js';
import { TRADE_GOLD, BARGAINS, FIGHT_STRENGTH } from '../../sim/happenings.js';
import { EXPLORER_MILES } from '../../sim/explore.js';
import { levelPrice } from '../../sim/levels.js';
import { PROBLEM_SECONDS } from '../../sim/problem.js';

// (the daily coin card, owner 2026-12-01, where viewers left the video, near 0:23: its seconds are evaluate's `card`)

export const SAFE = { top: 220, bottom: 380, right: 160, left: 60 };
const W = 1080, H = 1920;

export const CSS = `
#ov{position:absolute;inset:0;pointer-events:none;font-family:'Inter',sans-serif;color:#fff;overflow:hidden}
#ov .safe{position:absolute;left:${SAFE.left}px;top:${SAFE.top}px;width:${W - SAFE.left - SAFE.right}px;height:${H - SAFE.top - SAFE.bottom}px}
#ov .counter{position:absolute;left:0;right:0;top:40px;text-align:center;transition:none}
#ov .crown{font-family:'Cinzel',serif;font-weight:700;font-size:40px;letter-spacing:6px;color:#e3b23c;text-shadow:0 3px 10px rgba(0,0,0,.8)}
#ov .num{font-family:'Cinzel',serif;font-weight:700;font-size:150px;line-height:1;color:#fff4d6;text-shadow:0 6px 0 #6b4a12,0 10px 30px rgba(0,0,0,.75)}
#ov .unit{font-family:'Cinzel',serif;font-weight:700;font-size:46px;letter-spacing:4px;color:#fff;text-shadow:0 3px 12px rgba(0,0,0,.85)}
#ov .delta{display:inline-block;margin-top:18px;padding:10px 30px;border-radius:40px;font-weight:800;font-size:56px;background:rgba(18,29,71,.82);border:3px solid #e3b23c;box-shadow:0 8px 24px rgba(0,0,0,.4)}
#ov .delta.down{background:rgba(90,18,30,.85)}
#ov .label{position:absolute;transform:translate(-50%,-100%);padding:12px 22px 14px;border-radius:18px;background:rgba(18,29,71,.86);border:3px solid #e3b23c;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.45);text-align:center}
#ov .label .t{font-family:'Cinzel',serif;font-weight:700;font-size:36px;color:#fff4d6}
#ov .label .s{font-weight:700;font-size:28px;color:#e3b23c;letter-spacing:1px;text-transform:uppercase}
#ov .label.loss{background:rgba(70,18,26,.88);border-color:#c9a0a0}
#ov .label .more{font-weight:700;font-size:24px;color:#cfd8ff}
#ov .label .prog{position:relative;margin:10px auto 2px;width:320px;height:34px;border-radius:17px;background:rgba(0,0,0,.5);border:2px solid #e3b23c;overflow:hidden}
#ov .label .prog i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#b8862a,#ffe08a)}
#ov .label .prog b{position:relative;display:block;font-weight:800;font-size:24px;line-height:34px;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.95)}
#ov .tag{position:absolute;transform:translate(-50%,-100%);padding:4px 10px 5px;border-radius:12px;background:rgba(18,29,71,.82);border:2px solid #e3b23c;white-space:nowrap;text-align:center;line-height:1.05}
#ov .tag.fit{box-sizing:border-box;overflow:hidden}#ov .tag.fit .t{text-overflow:ellipsis;overflow:hidden}
#ov .tag .t{font-family:'Cinzel',serif;font-weight:700;font-size:22px;color:#fff4d6}
#ov .tag .s{font-weight:700;font-size:14px;color:#e3b23c;letter-spacing:1px;text-transform:uppercase}
#ov .tag.near .t{font-size:34px}
#ov .tag.near .s{font-size:22px}
#ov .tag.small{padding:3px 7px 4px;border-radius:10px}#ov .tag.small .t{font-size:18px}#ov .tag.small .s{font-size:11px}
/* owner 2026-11-25: the villager's gold coins (src/sim/coins.js) after the job: a coin and the number */
#ov .gold{display:inline-flex;align-items:center;gap:.25em;margin-left:.55em;color:#ffe08a;letter-spacing:0;text-shadow:0 1px 3px rgba(0,0,0,.8)}
#ov .gold i{display:inline-block;width:1.05em;height:1.05em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6c2 0 14%,#ffd24a 30%,#d79a16 68%,#8a5a07 100%);box-shadow:inset 0 0 0 .09em #9a6a0c,inset 0 0 0 .2em #ffd65e,0 1px 2px rgba(0,0,0,.6)}
#ov .banner{position:absolute;left:0;right:0;top:46px;text-align:center;font-family:'Cinzel',serif;font-weight:700;font-size:48px;color:#fff4d6;text-shadow:0 4px 0 #6b4a12,0 6px 20px rgba(0,0,0,.8)}
/* a banner of two lines (the timed events, owner 2026-12-19: what to comment, then for how long): the first large and gold */
#ov .banner.call{white-space:pre-line;line-height:1.12}
#ov .banner.call::first-line{font-size:76px;color:#ffd35a}
#ov .pin{position:absolute;width:4px;background:#e3b23c;transform:translateX(-50%)}
#ov .goal{position:absolute;left:20px;right:20px;top:330px;text-align:center;font-weight:800;font-size:48px;line-height:1.2;text-shadow:0 3px 14px rgba(0,0,0,.9)}
#ov .goal b{color:#e3b23c}
#ov .coins{position:absolute;left:30px;right:30px;bottom:270px;padding:20px 24px;border-radius:28px;background:rgba(28,18,8,.86);border:3px solid rgba(255,214,94,.55);text-align:center;font-weight:800;font-size:36px;line-height:1.25;text-shadow:0 3px 10px rgba(0,0,0,.9);opacity:0}
#ov .coins>div{margin:8px 0}
#ov .coins b{color:#ffe08a}
#ov .coins .bar{height:16px;margin:12px 40px 4px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden}#ov .coins .bar i{display:block;height:100%;background:linear-gradient(90deg,#d79a16,#ffe08a)}
#ov .bar{margin:22px auto 0;width:640px;height:22px;border-radius:12px;background:rgba(0,0,0,.45);border:2px solid rgba(255,255,255,.6);overflow:hidden}
#ov .bar i{display:block;height:100%;background:linear-gradient(90deg,#b8862a,#ffe08a)}
#ov .cta{position:absolute;left:0;right:0;top:380px;text-align:center}
#ov .cta .big{font-family:'Cinzel',serif;font-weight:700;font-size:74px;line-height:1.1;color:#fff4d6;text-shadow:0 5px 0 #6b4a12,0 8px 26px rgba(0,0,0,.8)}
#ov .cta .cmt{margin-top:26px;font-weight:800;font-size:40px;color:#fff4d6;text-shadow:0 3px 12px rgba(0,0,0,.9)}
#ov .cta .btn{display:inline-block;margin-top:34px;padding:22px 54px;border-radius:60px;background:#c4302b;font-weight:800;font-size:52px;letter-spacing:2px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
#ov .credits{position:absolute;left:0;right:0;top:640px;height:510px;overflow:hidden;-webkit-mask-image:linear-gradient(transparent,#000 12%,#000 88%,transparent)}
#ov .credits .roll{position:absolute;left:0;right:0;top:0;display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));row-gap:8px;text-align:center}
#ov .credits .h.more{padding:14px 0 0;font-size:24px;letter-spacing:1px;text-transform:none}
#ov .credits .h{grid-column:1/-1;padding:28px 0 8px;font-weight:800;font-size:26px;letter-spacing:3px;color:#e3b23c;text-transform:uppercase;text-shadow:0 2px 8px rgba(0,0,0,.9)}
#ov .credits .n{display:flex;align-items:center;justify-content:center;font-family:'Cinzel',serif;font-weight:700;font-size:var(--fs);line-height:1.1;color:#fff4d6;white-space:nowrap;min-width:0;padding:0 8px;text-shadow:0 2px 0 #3a2a0a,0 3px 10px rgba(0,0,0,.9)}
#ov .credits .n b{font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis}
#ov .credits .n .gold{flex:none;font-family:'Inter',sans-serif;font-weight:800;font-size:.95em}
#ov .day{position:absolute;left:0;top:0;font-weight:700;font-size:30px;color:#fff;opacity:.92;text-shadow:0 2px 8px rgba(0,0,0,.9)}
#ov .cap{position:absolute;left:0;right:0;bottom:30px;text-align:center}
#ov .bracket{position:absolute;left:0;top:120px;width:860px;height:520px}
#ov .bracket .bx{position:absolute;width:200px;height:46px;background:#e4e4e4;color:#1a1a1a;font-weight:800;font-size:22px;line-height:46px;padding:0 6px 0 17px;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;box-shadow:0 3px 10px rgba(0,0,0,.35)}
#ov .bracket .bx::before{content:'';position:absolute;left:0;top:0;bottom:0;width:11px;background:#1c1c1c}
#ov .bracket .bx.up::before{background:#22c02c}
#ov .bracket .bx.now{outline:4px solid #e3b23c}
#ov .bracket .bx.out{opacity:.55}
#ov .bracket .ttl{position:absolute;right:0;top:-6px;font-family:'Cinzel',serif;font-weight:700;font-size:44px;line-height:1;color:#fff4d6;text-align:right;text-shadow:0 3px 0 #6b4a12,0 5px 16px rgba(0,0,0,.85);padding-right:22px;border-right:10px solid #22c02c}
#ov .foot{position:absolute;left:0;right:0;bottom:64px;padding:0 60px;line-height:1.25;text-align:center;font-weight:800;font-size:38px;letter-spacing:1px;color:#fff4d6;text-shadow:0 2px 0 #000,0 3px 12px rgba(0,0,0,.95)}
#ov .foot.high{bottom:192px} /* a longer Short speaks over every shot: above two lines of captions */
#ov .foot.quote{bottom:26px;padding:0 10px;font-size:47px;line-height:1.22;letter-spacing:0;text-wrap:balance}
#ov .cap span{display:inline-block;margin:0 8px;font-weight:900;font-size:64px;line-height:1.15;color:#fff;text-shadow:0 0 6px #000,0 4px 0 #000,0 6px 18px rgba(0,0,0,.9);paint-order:stroke fill;-webkit-text-stroke:2px #000}
#ov .cap span.on{color:#ffd35a}
#ov .premise{position:absolute;left:-20px;right:-20px;top:-170px;text-align:center}
#ov .premise span{display:inline-block;padding:12px 30px 14px;border-radius:16px;background:rgba(18,29,71,.88);border:4px solid #e3b23c;box-shadow:0 10px 30px rgba(0,0,0,.5);font-family:'Cinzel',serif;font-weight:700;font-size:52px;line-height:1.05;color:#fff4d6;text-shadow:0 3px 0 #6b4a12}
#ov .premise span b{color:#ffd35a}
#ov .problem{position:absolute;left:0;right:0;top:20px;text-align:center;font-weight:900;font-size:92px;line-height:1.08;text-transform:uppercase;color:#ffd35a;text-wrap:balance;paint-order:stroke fill;-webkit-text-stroke:16px #120a06;text-shadow:0 8px 0 #120a06,0 12px 34px rgba(0,0,0,.9);opacity:0}
#ov .you{position:absolute;transform:translate(-50%,-100%);text-align:center;white-space:nowrap}
#ov .you .q{display:inline-block;padding:10px 26px 12px;border-radius:40px;background:#c4302b;border:4px solid #fff4d6;font-weight:900;font-size:54px;letter-spacing:1px;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.5)}
#ov .you .arr{width:0;height:0;margin:-2px auto 0;border-left:22px solid transparent;border-right:22px solid transparent;border-top:30px solid #fff4d6}
#ov .tag.me,#ov .label.me{border-color:#ffd35a;box-shadow:0 0 0 4px #c4302b,0 0 30px 8px rgba(255,211,90,.85)}
`;

const STR = { villagers: 'VILLAGERS', villager: 'VILLAGER', day: 'Day', more: (n) => `+${n} more homes`, until: (n, g) => `<b>${n}</b> more villager${n === 1 ? '' : 's'} until <b>${g}</b>`, cta1: 'Subscribe to', cta2: 'become a villager', btn: 'SUBSCRIBE', cmt: 'Comment to name a villager', credits: 'Gold of those who commented', others: (n) => `and ${n} more`, realm: 'SUBSCRIBER KINGDOM', weather: { clear: 'Clear skies', cloudy: 'Cloudy', fog: 'Fog', rain: 'Rain', snow: 'Snow' }, none: 'No change today' };

/** `fit`: a tag of the group, never wider than its place. */
export const tagLook = (cls, fit) => (fit ? `${cls} fit` : cls);
/** The caption on screen at `t`: until a moment after its last word, or until the cut (`cuts`: the seconds where a shot begins) if it is over by then. */
export const captionAt = (captions, t, cuts = []) => captions.find((p) => t >= p.start && t < p.end + 0.15 && !cuts.some((c) => t >= c && p.start < c - 0.1 && p.end < c + 0.35));

export function createOverlay(root, data) {
  const cuts = (data.times?.shots || []).map((s) => s.t0);
  const s = STR;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ov = document.createElement('div');
  ov.id = 'ov';
  ov.innerHTML = `<div class="safe">
    <div class="day"></div>
    <div class="counter"><div class="crown">${s.realm}</div><div class="num">0</div><div class="unit"></div><div class="delta"></div></div>
    <div class="goal"></div>
    <div class="coins"></div>
    <div class="banner"></div>
    <div class="credits"><div class="roll"></div></div>
    <div class="cta"><div class="big">${s.cta1}<br>${s.cta2}</div><div class="btn">${s.btn}</div><div class="cmt">${s.cmt}</div></div>
    <div class="bracket"></div>
    <div class="foot"></div>
    <div class="cap"></div>
    <div class="premise"><span>1 SUBSCRIBER = <b>1 VILLAGER</b></span></div>
    <div class="problem"></div>
    <div class="you"><div class="q">IS THIS YOU?</div><div class="arr"></div></div>
  </div>`;
  root.appendChild(ov);
  const $ = (q) => ov.querySelector(q);
  const banner = $('.banner'), foot = $('.foot'), bracket = $('.bracket'), premise = $('.premise'), you = $('.you');
  // owner 2026-12-18: the first seconds show the day's problem alone (src/sim/problem.js): no counter, no premise, no question, no day
  const problem = $('.problem');
  problem.textContent = data.diff.problem?.line || '';
  let bracketKey = null;
  const tagEls = [];
  const counter = $('.counter'), num = $('.num'), unit = $('.unit'), delta = $('.delta'), goal = $('.goal'), cta = $('.cta'), cap = $('.cap'), day = $('.day');
  const diff = data.diff;
  const pop = data.state.subscriberCount;
  day.textContent = `${s.day} ${data.state.day} · ${s.weather[diff.weather] || ''}`;
  unit.textContent = pop === 1 ? s.villager : s.villagers;
  const d = diff.delta;
  // owner 2026-11-17: the public count moves in tens above 1,000; on a day it reads the same, the villagers named today
  const named = (diff.named || []).length;
  delta.textContent = d > 0 ? `+${d.toLocaleString('en-US')} ${d === 1 ? 'villager!' : 'villagers!'}` : d < 0 ? `${d.toLocaleString('en-US')} villagers` : named ? `${named} new ${named === 1 ? 'villager!' : 'villagers!'}` : s.none;
  if (d < 0) delta.classList.add('down');
  if (diff.next) {
    const frac = Math.max(0.03, Math.min(1, pop / diff.next.at));
    goal.innerHTML = `${s.until(diff.next.remaining.toLocaleString('en-US'), data.goalText || diff.next.goal)}<div class="bar"><i style="width:${(frac * 100).toFixed(1)}%"></i></div>`;
  }
  // owner 2026-12-01, the coin shop: how gold is earned and spent, and the Treasury's pot (diff.treasury, src/sim/treasury.js).
  // Every day a short card near 0:23 (ev.card); on the day of the Treasury's decree its three lines come one by one
  // over the crier's shot.
  const coins = $('.coins'), tr = diff.treasury, ev0 = diff.happening;
  const coinLines = [
    `<span class="gold" style="margin:0"><i></i></span> <b>+${COIN_PER_VIDEO} gold</b> a video you comment on`,
    ...(tr ? [`Treasury <b>${tr.raised.toLocaleString('en-US')} / ${tr.price.toLocaleString('en-US')}</b>: ${esc(tr.label)}<div class="bar"><i style="width:${Math.min(100, (100 * tr.raised) / tr.price).toFixed(1)}%"></i></div>`] : []),
    // owner 2026-12-19: the Explorers' miles (src/sim/explore.js), only once the map exists (diff.explore)
    ...(diff.explore ? [`Map: <b>${Math.min(diff.explore.miles, diff.explore.price)}/${diff.explore.price} miles</b> · 1 each, Explorers ${EXPLORER_MILES}`] : []),
    // owner 2026-12-19: the timed event the comments work on (src/sim/happenings.js), with the days left
    ...(ev0 ? [`${esc(ev0.label)}: <b>${ev0.left === 1 ? 'last day' : `${ev0.left} days left`}</b> · ${ev0.act === 'fight' ? `<b>${ev0.strength}/${ev0.need}</b> strength, <b>!fight</b> adds ${FIGHT_STRENGTH}` : `<b>!trade</b>: ${ev0.id === 'passing' ? `+${TRADE_GOLD}` : `${BARGAINS[0]} to ${BARGAINS.at(-1)}`} gold`}`] : []),
    ...(ev0 ? [] : [`Comment <b>!give</b> (1) · <b>!buy sign</b> (${SIGN_PRICE})`]), // (its place goes to the event while one is on: seven rows are too many for 3.4 s)
    // owner 2026-12-04: "!upgrade" alone said nothing; what it does and what it costs (src/sim/levels.js levelPrice)
    `<b>!upgrade</b> (${levelPrice(1)} gold × level): your villager levels up, with new gear on screen`,
  ];
  coins.innerHTML = coinLines.map((l) => `<div>${l}</div>`).join('');
  const coinRows = [...coins.children];
  const decreeDay = diff.story?.id === 'treasury';
  if (decreeDay) coins.style.bottom = '20px'; // (under the open chest, not over it)
  // end card: a short, still card during the wide shot. Owner 2026-12-18: the gold of the villagers whose commenters wrote
  // since the last video, the richest first (before: the newest villagers); those with no room are counted in one line.
  const credits = $('.credits'), roll = $('.roll');
  // owner 2026-11-25: each name tag shows the villager's gold (by name; a name two villagers share shows none)
  const goldBy = new Map(), twice = new Set();
  for (const n of Object.values(data.state.names || {})) {
    if (goldBy.has(n.name)) twice.add(n.name);
    goldBy.set(n.name, data.state.coins?.[n.author]?.gold ?? START_GOLD);
  }
  const gold = (title) => (goldBy.has(title) && !twice.has(title) ? `<span class="gold"><i></i>${goldBy.get(title)}</span>` : '');
  const board = goldBoard(data.state), people = board.rows;
  const cols = people.length > 9 ? 2 : 1;
  roll.style.setProperty('--cols', cols);
  roll.style.setProperty('--fs', '27px');
  roll.innerHTML = people.length ? `<div class="h">${s.credits}</div>` + people.map((p) => `<div class="n"><b>${esc(p.name)}</b><span class="gold"><i></i>${p.gold.toLocaleString('en-US')}</span></div>`).join('')
    + (board.more ? `<div class="h more">${s.others(board.more.toLocaleString('en-US'))}</div>` : '') : '';
  const labelEls = new Map();
  // how far a building is: yesterday's share and today's (owner 2026-10-29: a percentage bar over the building going up)
  const buildSpan = (id) => {
    const bd = data.state.buildings?.find((b) => b.id === id);
    if (!bd) return null;
    const total = bd.daysTotal || 0;
    const left = bd.status === 'done' ? 0 : data.state.pendingConstruction?.find((p) => p.building === id)?.daysLeft ?? 0;
    const to = total ? Math.min(1, Math.max(0, 1 - left / total)) : 1;
    return { from: Math.max(0, to - (total ? 1 / total : 0)), to };
  };
  const v = new THREE.Vector3();

  return {
    update(t, ev, camera) {
      // the raid's own shots (ev.takeover) open without the counter; a villager's day keeps it (ev.stats)
      const asks = !!diff.problem && t < PROBLEM_SECONDS;
      problem.style.opacity = asks ? Math.min(1, (PROBLEM_SECONDS - t) * 6) : 0; // whole from the first frame (the cover of the Short)
      const hook = !diff.problem && t < 2.2 && (!ev.takeover || ev.stats), wide = ev.section === 'wide', ctaOn = ev.section === 'cta';
      counter.style.opacity = hook || wide ? 1 : 0;
      day.style.opacity = asks || (ev.takeover && !ev.stats) ? 0 : '';
      counter.style.transform = `scale(${hook ? 0.92 + 0.08 * Math.min(1, t / 0.4) : 0.8}) translateY(${wide ? -10 : 0}px)`;
      counter.style.transformOrigin = '50% 0';
      const shown = hook ? Math.round(diff.from + (pop - diff.from) * Math.min(1, t / 1.2)) : pop;
      num.textContent = shown.toLocaleString('en-US');
      delta.style.display = hook ? 'inline-block' : 'none';
      goal.style.opacity = wide && diff.next ? Math.min(1, (t - ev.clock.update + 0.1) * 3) : 0; // the narrator says it from 24.5 s
      goal.style.top = '420px';
      credits.style.opacity = wide && people.length ? Math.min(1, (t - ev.clock.update - 0.5) * 3, (ev.clock.wide - 0.1 - t) * 4) : 0;
      cta.style.opacity = ctaOn ? Math.min(1, (t - ev.clock.wide) * 4) : 0;
      if (decreeDay) {
        const on = ev.active?.kind === 'event' && ev.active.story?.id === 'treasury';
        const u = on ? ev.activeU ?? 0 : 0;
        coins.style.opacity = on ? Math.min(1, (u - 0.2) * 8, (0.98 - u) * 12) : 0;
        coinRows.forEach((r, i) => { r.style.opacity = on ? Math.max(0, Math.min(1, (u - 0.22 - 0.2 * i) * 8)) : 0; });
      } else {
        coins.style.opacity = ev.takeover || wide || ctaOn ? 0 : Math.max(0, Math.min(1, (t - Math.max(ev.card[0], ev.cardFrom ?? 0)) * 4, (ev.card[1] - t) * 4));
      }
      // labels for the active target, projected and clamped to the safe zone
      for (const [, el] of labelEls) el.style.display = 'none';
      const tg = ev.active;
      // after a flight the villager is tiny until the camera has landed in front of them
      const u0 = tg?.labelFrom ?? (tg?.kind === 'villager' && !tg.cut && !tg.cutIn ? 0.4 : 0.12);
      // a shot of two villagers has a second label, for the guest, once they have walked in
      // a building going up keeps its big label over the builders' name tags (owner 2026-10-24)
      const site = tg?.kind === 'building';
      // (the Dungeon's shot, owner 2026-11-04: the villager's big label and the other prisoners' tags)
      const bigLabels = tg && (!tg.labels || site || tg.keepLabel) ? [[tg, tg.label, tg.labelPos, u0], [tg.label2, tg.label2, tg.labelPos2, Math.max(u0, 0.22)]].filter((l) => l[1]) : [];
      // owner 2026-12-14, from a critic's look at the last 10 videos: no name over the counter in the opening (the top 430 px
      // of the safe area) nor over the banner ("Level 1: ..." was covered by the villager's name tag): the highest a label's
      // top edge may go; never over the day and the weather either ("Day 58 · Clear skies" under a tag, 12-12)
      const bannerOn = !!(tg?.labels && tg.banner && !hook && !asks) && !(tg.tagFrom && ev.activeU < tg.tagFrom);
      banner.textContent = bannerOn ? tg.banner : '';
      banner.classList.toggle('call', tg?.call || banner.textContent.includes('\n')); // (`call`: a caption of a timed event with one line only)
      const floor = Math.max(day.offsetTop + day.offsetHeight + 10, hook ? 430 : 0, asks ? problem.offsetTop + problem.offsetHeight + 16 : 0, bannerOn ? banner.offsetTop + banner.offsetHeight + 12 : 0);
      let first = null;
      for (const [key, label, pos, from] of bigLabels) {
        if (!(ev.activeU > from && ev.activeU < 0.97)) continue;
        let el = labelEls.get(key);
        if (!el) {
          el = document.createElement('div');
          el.className = 'label' + (tg.kind === 'loss' ? ' loss' : '');
          el.innerHTML = `<div class="t">${esc(label.title)}</div>${label.sub || gold(label.title) ? `<div class="s">${esc(label.sub || '')}${gold(label.title)}</div>` : ''}${key === tg && tg.extra ? `<div class="more">${s.more(tg.extra)}</div>` : ''}`;
          if (key === tg && site && (el.span = buildSpan(tg.id))) el.insertAdjacentHTML('beforeend', '<div class="prog"><i></i><b></b></div>');
          ov.querySelector('.safe').appendChild(el);
          labelEls.set(key, el);
        }
        (pos ? v.copy(pos) : v.copy(tg.pos).add(new THREE.Vector3(0, 3, 0))).project(camera);
        const x = (v.x * 0.5 + 0.5) * W - SAFE.left, y = (-v.y * 0.5 + 0.5) * H - SAFE.top;
        el.style.display = 'block';
        if (el.span) {
          // the bar fills from yesterday's share to today's while the building goes up in the shot
          const p = el.span.from + (el.span.to - el.span.from) * (ev.progress.get('b' + tg.id) ?? 1);
          el.querySelector('.prog i').style.width = `${(p * 100).toFixed(1)}%`;
          el.querySelector('.prog b').textContent = `${Math.round(p * 100)}%`;
          if (tg.completed) el.querySelector('.s').textContent = p > 0.995 ? label.sub : 'Final touches'; // (owner 2026-12-16: "Completed!" over a bar at 60%)
        }
        const wEl = el.offsetWidth, hEl = el.offsetHeight;
        const sw = W - SAFE.left - SAFE.right, sh = H - SAFE.top - SAFE.bottom;
        const cx = Math.min(sw - wEl / 2, Math.max(wEl / 2, x));
        // (day 73, 2026-12-28: the name covered the pennant that had just been bought) in the shot of a level the name stands low, clear of the new piece
        let cy = tg.levelUp ? sh - 150 : Math.min(sh - 260, Math.max(hEl + floor, y - 30));
        // the two labels never cover each other: the second one moves below the first
        if (first && Math.abs(first.x - cx) < (first.w + wEl) / 2 && Math.abs(first.y - cy) < hEl + 6) cy = first.y + hEl + 8;
        first ??= { x: cx, y: cy, w: wEl, h: hEl };
        el.style.left = `${cx}px`; el.style.top = `${cy}px`;
        el.style.opacity = Math.min(1, (ev.activeU - from) * 8, (0.97 - ev.activeU) * 12);
        // the name label pops in with a small overshoot
        const k = Math.min(1, (ev.activeU - from) * 6);
        const pop = k >= 1 ? 1 : 0.55 + 0.45 * (1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
        el.style.transformOrigin = '50% 100%';
        el.style.transform = `translate(-50%,-100%) scale(${pop.toFixed(3)})`;
      }
      // many small name tags (the caravan): nearest first, hidden when they would overlap
      for (const el of tagEls) el.style.display = 'none';
      banner.style.opacity = 0;
      // the Grand Joust's bracket (owner 2026-11-01): over the riders lined up and at the end; in a bout, as it begins (the
      // pair about to ride outlined) and again once the loser is down (the round decided, the champion's new place
      // outlined), so it stays up across the cut from one round to the next and can be read (owner's second look)
      const bk0 = tg?.bracket, u = ev.activeU;
      const late = !!bk0?.end && u >= bk0.end.from;
      const step = bk0?.steps?.filter((x) => u >= x.from).at(-1); // the line-up of 16 or 32: the first rounds decided in turn
      const bk = bk0 && (late ? { ...bk0, ...bk0.end } : step ? { ...bk0, ...step } : bk0);
      const key = bk ? JSON.stringify([bk.decided, bk.current, bk.champion, bk.mode]) : null;
      if (key !== bracketKey) { bracketKey = key; bracket.innerHTML = bk ? bracketHTML(bk) : ''; }
      bracket.style.opacity = !bk || asks ? 0 : bk.mode === 'big' || bk.mode === 'roster' ? Math.max(0, Math.min(1, (u - 0.05) * 8, (0.97 - u) * 12))
        : late ? Math.max(0, Math.min(1, (u - bk.from) * 10, (0.995 - u) * 40)) : Math.max(0, Math.min(1, u * 40, (0.3 - u) * 10));
      foot.textContent = tg?.footer || '';
      // owner 2026-12-28 (day 73: the riddle was printed under the captions that read it out): it stands large in their place, from the first frame
      foot.classList.toggle('high', !!data.times && !tg?.quote);
      foot.classList.toggle('quote', !!tg?.quote);
      foot.style.opacity = tg?.footer ? Math.max(0, Math.min(1, tg.quote ? 1 : (ev.activeU - 0.05) * 6, ((tg.quote ? 1 : 0.97) - ev.activeU) * (tg.quote ? 40 : 12))) : 0; // (the riddle stays to the cut: it faded as they were asked to answer)
      // the builders' tags wait for the flight into the shot to end
      const row = tg?.kind === 'group'; // (its tags stay from cut to cut: each is read for 1.5 s, group.js)
      const tagFrom = site ? 0.3 : row ? 0.01 : tg?.tagFrom ?? 0.08, tagTo = row ? 0.99 : 0.97;
      if (tg && tg.labels && ev.activeU > tagFrom && ev.activeU < tagTo) {
        // when the caravan opens the video, the banner waits for the counter to leave the top of the frame
        banner.style.opacity = hook || asks ? 0 : Math.max(0, Math.min(1, (ev.activeU - 0.08) * 6, (t - 2.2) * 6, (0.97 - ev.activeU) * 12));
        const sw = W - SAFE.left - SAFE.right, sh = H - SAFE.top - SAFE.bottom;
        const placed = [];
        // the caravan (owner 2026-10-23: more names): smaller tags, and the ones that would overlap take turns, so
        // that every newcomer's tag shows for a while; the turn changes a few times in the shot
        // the church (owner 2026-10-23) too: many names in the pews
        // and the tavern (owner 2026-10-23: more names at the tables)
        // and story events with many named people (owner 2026-10-25: the guards, the escort, the bucket chain are named too)
        const caravan = tg.kind === 'caravan' || tg.kind === 'church' || tg.kind === 'tavern' || (tg.kind === 'event' && tg.labels.length > 4);
        const n = tg.labels.length, turns = caravan ? Math.min(6, Math.max(1, Math.ceil(n / 11))) : 1;
        const turn = Math.min(turns - 1, Math.floor(((ev.activeU - 0.08) / 0.89) * turns));
        const lead = Math.round((turn * n) / turns); // the first newcomer whose tag comes first this turn
        const items = tg.labels.map((lb, i) => {
          v.copy(lb.pos).project(camera);
          return { lb, x: (v.x * 0.5 + 0.5) * W - SAFE.left, y: (-v.y * 0.5 + 0.5) * H - SAFE.top, z: v.z, rank: (i - lead + n) % n };
        }).filter((it) => !it.lb.hidden && it.z < 1 && it.x > -40 && it.x < sw + 40 && it.y > 130 && it.y < sh - 200).sort((a, b) => (row ? tagOrder(a, b, sw) : (caravan ? a.rank - b.rank : 0) || a.z - b.z));
        items.forEach((it, i) => {
          let el = tagEls[i];
          if (!el) { el = document.createElement('div'); ov.querySelector('.safe').appendChild(el); tagEls[i] = el; }
          el.className = tagLook(row ? tagClass(it.lb.title, tg.room, it.lb.sub || '') : caravan ? (tg.kind === 'caravan' && n <= 3 ? 'tag near' : 'tag small') : tg.story?.id === 'riddle' && it.lb.sub === 'Now an Engineer!' ? 'tag near' : 'tag', row); // (the riddle's winners: their moment)
          el.innerHTML = `<div class="t">${esc(it.lb.title)}</div><div class="s">${esc(it.lb.sub || '')}${gold(it.lb.title)}</div>`;
          el.style.display = 'block';
          el.style.maxWidth = row ? `${tg.room}px` : '';
          const wEl = el.offsetWidth, hEl = el.offsetHeight;
          const cx = row ? tagSpot(it.x, wEl, sw) : Math.min(sw - wEl / 2, Math.max(wEl / 2, it.x));
          if (cx === null || it.y - hEl < floor) { el.style.display = 'none'; return; }
          // no name over the coin card (owner 2026-12-16: the cathedral's tags hid it)
          if (coins.style.opacity > 0 && it.y > coins.offsetTop - 8 && it.y - hEl < coins.offsetTop + coins.offsetHeight && Math.abs(cx - coins.offsetLeft - coins.offsetWidth / 2) < (coins.offsetWidth + wEl) / 2) { el.style.display = 'none'; return; }
          if (placed.some((p) => Math.abs(p.x - cx) < (p.w + wEl) / 2 - 6 && Math.abs(p.y - it.y) < hEl - 4)) { el.style.display = 'none'; return; }
          if (first && Math.abs(first.x - cx) < (first.w + wEl) / 2 && it.y > first.y - first.h - 4 && it.y - hEl < first.y + 4) { el.style.display = 'none'; return; }
          placed.push({ x: cx, y: it.y, w: wEl });
          el.style.left = `${cx}px`; el.style.top = `${it.y}px`;
          el.style.opacity = row ? 1 : Math.min(1, (ev.activeU - tagFrom) * 6, (0.97 - ev.activeU) * 12);
        });
      }
      // the hook (src/render/hook.js, from 2026-11-23): the idea of the channel at the top of the frame, and "IS THIS YOU?"
      // over the name nearest the middle of the opening shot
      const hookOn = !!data.hook && hook && !diff.problem;
      // owner 2026-11-21: the line at the top of the frame, above the counter, for the whole first scene
      const firstEnd = ev.firstEnd ?? 2.2;
      premise.style.opacity = data.hook && !diff.problem && t < firstEnd && (!ev.takeover || ev.stats) ? Math.max(0, Math.min(1, t / 0.15, (firstEnd - t) * 6)) : 0;
      // (the tags' class is set again every frame, so the enlarged one is found by its transform, not by .me)
      for (const el of ov.querySelectorAll('.me')) el.classList.remove('me');
      for (const el of tagEls) el.style.transform = '';
      you.style.opacity = 0;
      if (hookOn) {
        // only a villager's name (never a building's label), below the counter (top 430 px of the safe area)
        const FREE = 430 + you.offsetHeight;
        const below = (el) => el.style.display === 'block' && parseFloat(el.style.top) - el.offsetHeight > FREE;
        const shownTags = tagEls.filter(below);
        const big = tg?.kind === 'villager' ? [...labelEls.values()].find(below) : null;
        const sw = W - SAFE.left - SAFE.right;
        // the tag nearest the middle of the frame, else the big label
        const me = big || shownTags.sort((a, b) => Math.abs(parseFloat(a.style.left) - sw / 2) - Math.abs(parseFloat(b.style.left) - sw / 2))[0];
        if (me) {
          me.classList.add('me');
          me.style.transform = `translate(-50%,-100%) scale(${big ? 1.1 : 1.6})`;
          me.style.transformOrigin = '50% 100%';
          const x = parseFloat(me.style.left), yTop = parseFloat(me.style.top) - me.offsetHeight * (big ? 1.1 : 1.6);
          you.style.left = `${Math.min(sw - you.offsetWidth / 2, Math.max(you.offsetWidth / 2, x))}px`;
          you.style.top = `${yTop - 6}px`;
          you.style.opacity = Math.min(1, (t - 0.25) * 6, (2.2 - t) * 6, Number(me.style.opacity || 1));
          // the other names under the question are hidden while it shows
          const ux = parseFloat(you.style.left), uy = parseFloat(you.style.top), uw = you.offsetWidth / 2 + 10, uh = you.offsetHeight + 10;
          for (const el of tagEls) {
            if (el === me || el.style.display !== 'block') continue;
            const ex = parseFloat(el.style.left), ey = parseFloat(el.style.top), ew = el.offsetWidth / 2;
            if (Math.abs(ex - ux) < uw + ew && ey > uy - uh && ey - el.offsetHeight < uy + 10) el.style.display = 'none';
          }
        }
      }
      // captions: the current phrase, the spoken word highlighted
      const c = captionAt(data.captions || [], t, cuts);
      cap.style.opacity = asks || tg?.quote ? 0 : ''; // the line is already on screen
      if (c !== cap._cur) {
        cap._cur = c;
        cap.innerHTML = c ? c.words.map((w) => `<span>${esc(w.w)}</span>`).join('') : '';
      }
      if (c) [...cap.children].forEach((sp, i) => sp.classList.toggle('on', t >= c.words[i].s && t < c.words[i].e + 0.05));
    },
  };
}

/**
 * The bracket of the Grand Joust as HTML: the eight riders on the left, each round's winners to the right as far as it is
 * decided, the champion and a cup at the end; lines join each pair to the one who went on. No backdrop (owner 2026-11-01).
 */
function bracketHTML(b) {
  if (b.mode === 'roster') return rosterHTML(b);
  // as wide as the safe area (860), the boxes as tall and the names as big as fit (owner's second look: readable)
  const BW = 200, BH = 46, X = [0, 220, 440, 660], TOP = 60, GAP = 58;
  const ys = [Array.from({ length: 8 }, (_, i) => TOP + i * GAP)];
  for (let k = 1; k <= 3; k++) ys.push(ys[k - 1].filter((_, i) => i % 2 === 0).map((y, i) => (y + ys[k - 1][2 * i + 1]) / 2));
  const cols = [b.rounds[0].flatMap((bt) => [bt.a, bt.b])];
  b.rounds.forEach((r, k) => cols.push(k < b.decided ? r.map((bt) => bt.winner) : r.map(() => null)));
  // who went on from each column (their box gets the green bar), who is out
  const wentOn = (k, id) => k < b.decided && b.rounds[k].some((bt) => bt.winner === id);
  const out = (k, id) => k < b.decided && b.rounds[k].some((bt) => (bt.a === id || bt.b === id) && bt.winner !== id);
  let html = '', lines = '';
  cols.forEach((col, k) => col.forEach((id, i) => {
    const y = ys[k][i];
    const cls = ['bx', id !== null && (wentOn(k, id) || (k === 3 && b.champion)) ? 'up' : '', id !== null && out(k, id) ? 'out' : '', id !== null && b.current?.includes(id) && k === (b.decided) ? 'now' : ''].filter(Boolean).join(' ');
    const name = id === null ? '' : b.names[id] || '';
    html += `<div class="${cls}" style="left:${X[k]}px;top:${y}px;font-size:${name.length > 15 ? 16 : name.length > 12 ? 18 : 21}px">${esc(name)}</div>`;
    if (k < 3 && i % 2 === 0) {
      const y1 = y + BH / 2, y2 = ys[k][i + 1] + BH / 2, xm = X[k] + BW + 16, yn = ys[k + 1][i / 2] + BH / 2;
      lines += `<polyline points="${X[k] + BW},${y1} ${xm},${y1} ${xm},${y2} ${X[k] + BW},${y2}" /><polyline points="${xm},${yn} ${X[k + 1]},${yn}" />`;
    }
  }));
  const cup = b.champion ? `<svg style="position:absolute;left:${X[3] + 55}px;top:${ys[3][0] + 60}px" width="90" height="100" viewBox="0 0 80 90"><path d="M18 6h44v18c0 16-10 28-22 28S18 40 18 24z" fill="#e3b23c" stroke="#6b4a12" stroke-width="3"/><path d="M18 12H6c0 14 6 20 14 20M62 12h12c0 14-6 20-14 20" fill="none" stroke="#e3b23c" stroke-width="5"/><rect x="34" y="52" width="12" height="14" fill="#e3b23c"/><rect x="22" y="66" width="36" height="12" rx="2" fill="#e3b23c" stroke="#6b4a12" stroke-width="3"/></svg>` : '';
  return `<svg style="position:absolute;left:0;top:0" width="860" height="520"><g fill="none" stroke="#f4f0e6" stroke-width="3" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.8))">${lines}</g></svg>`
    + (b.mode === 'big' ? '<div class="ttl">THE GRAND<br>JOUST</div>' : '') + html + cup;
}

/**
 * The riders of a joust of 16 or 32 (owner 2026-11-23): their names in columns of eight, each bout's pair one above the
 * other; as the first rounds are decided the losers fade and the ones still in get the green bar.
 */
function rosterHTML(b) {
  const ids = b.rounds[0].flatMap((bt) => [bt.a, bt.b]);
  const cols = Math.ceil(ids.length / 8), X = [0, 220, 440, 660], TOP = cols > 2 ? 130 : 60, GAP = 54;
  const isOut = (id) => b.rounds.slice(0, b.decided).some((r) => r.some((bt) => (bt.a === id || bt.b === id) && bt.winner !== id));
  let html = '';
  ids.forEach((id, i) => {
    const name = b.names[id] || '';
    const cls = ['bx', b.decided && !isOut(id) ? 'up' : '', isOut(id) ? 'out' : ''].filter(Boolean).join(' ');
    const y = TOP + (i % 8) * GAP + Math.floor((i % 8) / 2) * 8;
    html += `<div class="${cls}" style="left:${X[Math.floor(i / 8)]}px;top:${y}px;font-size:${name.length > 15 ? 16 : name.length > 12 ? 18 : 21}px">${esc(name)}</div>`;
  });
  const left = ids.length >> b.decided;
  const count = `<div class="ttl" style="top:${TOP + 8 * GAP + 40}px;font-size:34px">${ids.length} RIDERS${b.decided ? ` &middot; ${left} LEFT` : ''}</div>`;
  return '<div class="ttl">THE GRAND<br>JOUST</div>' + count + html;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
