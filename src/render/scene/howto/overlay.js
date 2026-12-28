// The words over a "how it works" Short: the question, the teller's name, what the picture points at, the captions, the call to action. The
// look is the daily overlay's (its CSS), inside the same safe area.
import * as THREE from 'three';
import { CSS, SAFE } from '../overlay.js';
import { JOBS } from '../../../sim/tiers.js';
import { noteSpan, noteSeen } from './kit.js';

const W = 1080, H = 1920, SW = W - SAFE.left - SAFE.right;
const OWN = `
#ov .ask{position:absolute;left:-200px;right:-200px;top:-400px;padding:470px 200px 210px;background:linear-gradient(rgba(10,6,3,.62),rgba(10,6,3,.5) 62%,rgba(10,6,3,0));paint-order:stroke fill;-webkit-text-stroke:10px #1c0f06;text-align:center;font-family:'Cinzel',serif;font-weight:700;font-size:78px;line-height:1.1;text-wrap:balance;color:#ffd35a;text-shadow:0 5px 0 #4a3208,0 0 26px rgba(0,0,0,.9),0 10px 30px rgba(0,0,0,.8)}
#ov .cta{top:560px;left:-200px;right:-200px;padding:100px 0;background:linear-gradient(rgba(10,6,3,0),rgba(10,6,3,.5) 26%,rgba(10,6,3,.5) 74%,rgba(10,6,3,0))}
#ov .note{position:absolute;transform:translate(-50%,-100%);white-space:nowrap;font-family:'Cinzel',serif;font-weight:700;font-size:46px;color:#fff4d6;padding:6px 20px 9px;border-radius:14px;background:rgba(18,12,6,.72);border:2px solid rgba(227,178,60,.85)}
#ov .note.bad{color:#ffb3a1;border-color:#d2563c}
#ov .note.good{color:#c9f2b0;border-color:#79b851}
#ov .note.big{font-size:70px;padding:10px 28px 14px}
#ov .note i{position:absolute;left:50%;top:100%;width:3px;height:26px;background:#e3b23c;transform:translateX(-50%)}
#ov .note.down i{top:auto;bottom:100%}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createHowtoOverlay(root, data) {
  const { title, teller } = data.howto;
  const style = document.createElement('style');
  style.textContent = CSS + OWN;
  document.head.appendChild(style);
  const ov = document.createElement('div');
  ov.id = 'ov';
  ov.innerHTML = `<div class="safe"><div class="ask">${esc(title)}</div>
    <div class="label"><div class="t">${esc(teller.name)}</div><div class="s">${esc(JOBS[teller.job].label)}</div></div>
    <div class="cta"><div class="big">Subscribe<br>to move in</div><div class="btn">SUBSCRIBE</div></div><div class="cap"></div></div>`;
  root.appendChild(ov);
  const $ = (q) => ov.querySelector(q), safe = $('.safe'), ask = $('.ask'), label = $('.label'), cta = $('.cta'), cap = $('.cap');
  const notes = new Map(), v = new THREE.Vector3();
  const place = (el, pos, camera, down) => {
    v.copy(pos).project(camera);
    const x = (v.x * 0.5 + 0.5) * W - SAFE.left, y = (-v.y * 0.5 + 0.5) * H - SAFE.top, hw = el.offsetWidth / 2, h = el.offsetHeight;
    el.style.left = `${Math.min(SW - hw, Math.max(hw, x))}px`;
    el.style.top = `${Math.min(1080, Math.max(h, down ? y + h + 34 : y - 30))}px`; // above the captions
  };
  return {
    update(t, s, u, camera) {
      const first = s.id === 'ask', into = t - s.t0;
      ask.style.opacity = first ? Math.min(1, into * 6 + (s.titled ? 1 : 0.4)) : 0;
      ask.style.fontSize = s.shout ? '104px' : '';
      ask.style.transform = `scale(${1 + 0.06 * Math.max(0, 1 - into * 5)})`;
      const named = s.name && s.id !== 'end';
      label.style.display = named ? 'block' : 'none';
      if (named) { place(label, s.name(u), camera); label.style.opacity = Math.min(1, into * 5); }
      if (s.ctaTop !== undefined) cta.style.top = `${s.ctaTop}px`; // (an ending whose joke lies on the ground keeps the sign above it)
      cta.style.opacity = s.id === 'end' ? Math.max(0, Math.min(1, into * 4, s.ctaTo ? (s.ctaTo(s.line) - u) * (s.t1 - s.t0) * 4 : 1)) : 0; // (`ctaTo`: it gives way to the last joke)
      for (const [, el] of notes) el.style.display = 'none';
      for (const n of s.notes) {
        const [a, b] = noteSpan(n, s.line, s.t1 - s.t0);
        if (u < a || u > b) continue;
        let el = notes.get(n);
        if (!el) {
          el = document.createElement('div');
          el.className = `note ${n.kind || ''}${n.down ? ' down' : ''}${n.big ? ' big' : ''}`;
          el.innerHTML = esc(n.text) + (n.free ? '' : '<i></i>');
          safe.appendChild(el);
          notes.set(n, el);
        }
        const at = s.group.localToWorld((typeof n.pos === 'function' ? n.pos(u) : n.pos).clone());
        if (!noteSeen(v.copy(at).project(camera).x)) continue;
        el.style.display = 'block';
        const k = Math.min(1, ((u - a) * (s.t1 - s.t0)) / 0.18);
        el.style.opacity = k;
        place(el, at, camera, n.down);
        el.style.transform = `translate(-50%,-100%) scale(${0.8 + 0.2 * k})`;
      }
      const c = (data.captions || []).find((p) => t >= p.start && t < p.end + 0.15);
      if (c !== cap._cur) { cap._cur = c; cap.innerHTML = c ? c.words.map((w) => `<span>${esc(w.w)}</span>`).join('') : ''; }
      if (c) [...cap.children].forEach((sp, i) => sp.classList.toggle('on', t >= c.words[i].s && t < c.words[i].e + 0.05));
    },
  };
}
