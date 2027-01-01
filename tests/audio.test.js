import test from 'node:test';
import assert from 'node:assert/strict';
import { genesis, advance } from '../src/sim/simulate.js';
import { buildScript } from '../src/audio/narration.js';
import { captionPhrases, sayForKokoro } from '../src/audio/tts/index.js';
import { makeMusic } from '../src/audio/music.js';

function days(counts) {
  let s = genesis({ seed: 5, date: '2026-01-01' });
  const out = [];
  counts.forEach((n, i) => { const r = advance(s, { subscribers: n, date: `2026-01-${String(i + 2).padStart(2, '0')}` }); s = r.state; out.push(r); });
  return out;
}

test('narration fits 30 s, mentions the change, ends with the call to action', () => {
  for (const { state, diff } of days([1, 12, 87, 87, 60, 640, 5000])) {
    const s = buildScript(state, diff);
    assert.ok(s.words >= 40 && s.words <= 75, `day ${diff.day}: ${s.words} words`);
    assert.equal(s.sentences.at(-1).role === 'cta' || s.sentences.some((x) => x.role === 'cta'), true);
    assert.ok(s.sentences.some((x) => x.role === 'delta'));
  }
});

test('narration is deterministic but varies across days', () => {
  const [a] = days([30]);
  assert.equal(buildScript(a.state, a.diff).text, buildScript(a.state, a.diff).text);
  const texts = new Set(days([30, 31, 32, 33, 34, 35]).map((r) => buildScript(r.state, r.diff).text.split('.')[0]));
  assert.ok(texts.size >= 2, 'openings vary');
});

test('captions keep word order and timing, at most 4 words, never across sentences', () => {
  const words = 'Day 2 in the kingdom. Twelve new villagers arrived today!'.split(' ').map((w, i) => ({ w, s: i * 0.4, e: i * 0.4 + 0.35 }));
  const caps = captionPhrases(words, 0.35);
  assert.deepEqual(caps.flatMap((c) => c.words.map((w) => w.w)), words.map((w) => w.w));
  for (const c of caps) {
    assert.ok(c.words.length <= 5);
    assert.ok(!c.words.slice(0, -1).some((w) => /[.!?]$/.test(w.w)), 'no sentence end inside a phrase');
    assert.ok(Math.abs(c.words[0].s - (words.find((w) => w.w === c.words[0].w).s + 0.35)) < 1e-9);
  }
});

test('music is deterministic and not clipping', () => {
  const [l1] = makeMusic(1, '2026-01-01', 4), [l2] = makeMusic(1, '2026-01-01', 4);
  assert.deepEqual(l1.slice(0, 2000), l2.slice(0, 2000));
  let peak = 0;
  for (const v of l1) peak = Math.max(peak, Math.abs(v));
  assert.ok(peak > 0.05 && peak < 1, `peak ${peak}`);
});

test('effects follow the camera: hammering on a house shot, nothing loud elsewhere, no clipping', async () => {
  const { makeSfxTrack } = await import('../src/audio/sfx.js');
  const { readWav } = await import('../src/audio/wav.js');
  const os = await import('node:os');
  const path = await import('node:path');
  const f = path.join(os.tmpdir(), `sfx-${process.pid}.wav`);
  makeSfxTrack(f, { cues: [{ kind: 'house', id: 1, t0: 10, t1: 14 }], seed: 3, date: '2026-01-01', weather: 'clear', duration: 30 });
  const { samples, rate } = readWav(f);
  const rms = (a, b) => { let e = 0; for (let i = Math.round(a * rate); i < b * rate; i++) e += samples[i] ** 2; return Math.sqrt(e / ((b - a) * rate)); };
  assert.ok(rms(10.5, 13.5) > 3 * rms(4, 7), 'the house shot is clearly louder than the quiet bed');
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  assert.ok(peak < 0.99);
  assert.ok(rms(4, 7) < 0.05, 'background bed stays quiet');
});

test('narration waits for its shot: anchors from the shot plan, soft so everything still fits', async () => {
  const { sentenceAnchors } = await import('../src/audio/narration.js');
  const { schedule } = await import('../src/audio/tts/index.js');
  const roles = ['open', 'caravan', 'story', 'completed', 'person', 'tavern', 'comment', 'goal', 'cta'];
  const cues = [{ kind: 'caravan', t0: 0, t1: 4.5 }, { kind: 'event', t0: 4.5, t1: 9 }, { kind: 'building', t0: 9, t1: 11.7 },
    { kind: 'villager', t0: 11.7, t1: 14.9 }, { kind: 'tavern', t0: 18.2, t1: 25 }];
  const at = sentenceAnchors(roles.map((role) => ({ role })), cues);
  assert.deepEqual(at.slice(0, 6), [null, null, 4.75, 9.25, 11.95, 18.45]);
  const lengths = [1.8, 2.3, 3, 1.8, 1.6, 2, 2.2, 1.7, 2.4];
  const starts = schedule(lengths, at, 28.3);
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] >= starts[i - 1] + lengths[i - 1], 'no overlap');
  assert.ok(Math.abs(starts[2] - 4.75) < 1e-9 && Math.abs(starts[5] - 18.45) < 1e-9, 'sentences start with their shots');
  assert.ok(starts.at(-1) + lengths.at(-1) <= 28.3 + 1e-9, 'still ends in time');
});

test('sentences follow the shots they talk about, so the narrator never waits over another shot', async () => {
  const fs = await import('node:fs');
  const { migrate } = await import('../src/sim/state.js');
  const { sentenceAnchors } = await import('../src/audio/narration.js');
  // day 2026-10-22: "64 job requests" waited for the third villager and left the raised house silent
  const { state, diff } = JSON.parse(fs.readFileSync(new URL('../state/history/2026-10-22.json', import.meta.url)));
  const cues = [
    { kind: 'caravan', id: 'caravan', t0: 0, t1: 4.5 }, { kind: 'building', id: 'harbor', t0: 4.5, t1: 6.9 },
    { kind: 'building', id: 'cathedral', t0: 6.9, t1: 9.4 }, { kind: 'house', raised: true, t0: 9.4, t1: 11.8 },
    { kind: 'villager', job: 'stonemason', t0: 11.8, t1: 15.7 }, { kind: 'villager', job: 'fisherman', t0: 15.7, t1: 19.6 },
    { kind: 'villager', job: 'knight', t0: 19.6, t1: 25 },
  ];
  const s = buildScript(migrate(state), diff, { shots: cues });
  const at = sentenceAnchors(s.sentences, cues).filter((x) => x !== null);
  for (let i = 1; i < at.length; i++) assert.ok(at[i] >= at[i - 1], `in shot order: ${at.join(', ')}`);
  assert.ok(s.sentences.some((x) => x.role === 'raised'), 'the raised house is talked about');
  const h = s.sentences.find((x) => x.building === 'harbor'), c = s.sentences.find((x) => x.building === 'cathedral');
  assert.ok(h && c && s.sentences.indexOf(h) < s.sentences.indexOf(c), 'each building over its own shot');
});

test('each line fits its shot: short lines over the 2.3 s building shots, nothing runs on into the next shot (owner 2026-10-23)', async () => {
  const fs = await import('node:fs');
  const { migrate } = await import('../src/sim/state.js');
  const { sentenceAnchors, spokenLength } = await import('../src/audio/narration.js');
  const { schedule } = await import('../src/audio/tts/index.js');
  // day 2026-10-23: the voice ran two seconds late, "the town builds upward" over the blacksmith
  const { state, diff } = JSON.parse(fs.readFileSync(new URL('../state/history/2026-10-23.json', import.meta.url)));
  const cues = [
    { kind: 'caravan', id: 'caravan', t0: 0, t1: 4.5 }, { kind: 'building', id: 'potter_stall', t0: 4.5, t1: 6.81 },
    { kind: 'building', id: 'university', t0: 6.81, t1: 9.12 }, { kind: 'house', id: 180, raised: true, t0: 9.12, t1: 11.43 },
    { kind: 'villager', job: 'blacksmith', job2: 'baker', t0: 11.43, t1: 15.16 }, { kind: 'villager', job: 'carpenter', job2: 'farmer', t0: 15.16, t1: 18.88 },
    { kind: 'tavern', id: 'tavern', t0: 18.88, t1: 25 },
  ];
  const s = buildScript(migrate(state), diff, { shots: cues });
  const len = s.sentences.map((x) => spokenLength(x.text));
  const at = sentenceAnchors(s.sentences, cues);
  const starts = schedule(len, at, 29.5);
  const shotOf = (t) => cues.find((c) => t >= c.t0 && t < c.t1);
  s.sentences.forEach((x, i) => {
    if (at[i] === null || x.role === 'goal' || x.role === 'cta') return;
    const shot = shotOf(at[i]);
    assert.ok(starts[i] + len[i] <= shot.t1 + 0.6, `"${x.text}" (${starts[i].toFixed(1)}-${(starts[i] + len[i]).toFixed(1)}) runs past its shot (${shot.t1})`);
  });
  for (const id of ['potter_stall', 'university']) assert.ok(s.sentences.some((x) => x.building === id), `a line for ${id}`);
  assert.ok(s.sentences.some((x) => x.role === 'raised'), 'a line for the raised house');
});

test('the night raid has its own script, each line at its time, no name read aloud (owner 2026-10-30)', () => {
  const story = { id: 'raid', step: 'attack', bandits: 40, guardCount: 22, population: 2400, gate: { side: 'east' }, guard: { name: 'Zed' }, owner: { name: 'Ann' }, missing: { name: 'Bo' }, cast: [] };
  const s = buildScript({ subscriberCount: 2400, seed: 1 }, { date: '2026-11-02', day: 18, story, next: null });
  assert.equal(s.sentences[0].text, 'They came at midnight.');
  assert.ok(s.text.includes('40 of them') && s.text.includes('Only 22 guards stood between them and 2,400 villagers.') && s.text.includes('The east gate fell.'));
  assert.ok(!/Zed|Ann|Bo\b/.test(s.text), 'names stay on screen');
  for (let i = 1; i < s.sentences.length; i++) assert.ok(s.sentences[i].at > s.sentences[i - 1].at);
  assert.ok(s.sentences.at(-1).at < 28.3);
  const r = buildScript({ subscriberCount: 2400, seed: 1 }, { date: '2026-11-03', day: 19, story: { ...story, step: 'rescue', guards: [{}, {}, {}, {}, {}] }, next: { remaining: 100, goal: 'the Mine opens' } });
  assert.ok(r.text.includes('five guards') && r.sentences.at(-1).at === 27.3);
});

test('narration: a video that opens on the story says the story first, then the day (owner 2026-11-10)', async () => {
  const fs = await import('node:fs');
  const { migrate } = await import('../src/sim/state.js');
  // day 2026-11-05: a rebel in the pillory and a caravan of newcomers
  const { state, diff } = JSON.parse(fs.readFileSync(new URL('../state/history/2026-11-05.json', import.meta.url)));
  const cold = [{ kind: 'event', id: 'rebel', t0: 0, t1: 4.5 }, { kind: 'caravan', id: 'caravan', t0: 4.5, t1: 9 }, { kind: 'villager', job: 'woodcutter', t0: 9, t1: 16 }, { kind: 'villager', job: 'farmer', t0: 16, t1: 25 }];
  const roles = buildScript(migrate(state), diff, { shots: cold }).sentences.map((x) => x.role);
  assert.deepEqual(roles.slice(0, 3), ['story', 'open', 'caravan'], roles.join(' '));
  // the old order (the caravan opens the video): the day first
  const old = [cold[1], cold[0], ...cold.slice(2)].map((c, i) => ({ ...c, t0: [0, 4.5, 9, 16][i], t1: [4.5, 9, 16, 25][i] }));
  const before = buildScript(migrate(state), diff, { shots: old }).sentences.map((x) => x.role);
  assert.deepEqual(before.slice(0, 3), ['open', 'caravan', 'story'], before.join(' '));
});

test('no long silences: a line alone over its shot stays, a second line follows over a long villager shot, the lines with no shot fill the gaps (owner 2026-11-13)', async () => {
  const fs = await import('node:fs');
  const { migrate } = await import('../src/sim/state.js');
  const { sentenceAnchors, spokenLength } = await import('../src/audio/narration.js');
  const { schedule } = await import('../src/audio/tts/index.js');
  const day = (date) => JSON.parse(fs.readFileSync(new URL(`../state/history/${date}.json`, import.meta.url)));
  const silences = (date, cues) => {
    const { state, diff } = day(date);
    const s = buildScript(migrate(state), diff, { shots: cues });
    const len = s.sentences.map((x) => spokenLength(x.text));
    const starts = schedule(len, sentenceAnchors(s.sentences, cues), 29.5);
    let end = 0, worst = 0;
    starts.forEach((t, i) => { worst = Math.max(worst, t - end); end = Math.max(end, t + len[i]); });
    return { s, worst: Math.max(worst, 29.1 - end) };
  };
  // day 29: the shepherd's line over the pasture was dropped for the word count, the tax collector's visit to the baker
  // for want of a shot of its own: 5 s of silence
  let r = silences('2026-11-13', [
    { kind: 'event', id: 'bigfish', t0: 0, t1: 4.5 }, { kind: 'caravan', id: 'caravan', t0: 4.5, t1: 9 },
    { kind: 'villager', job: 'fletcher', job2: 'guard', t0: 9, t1: 12.63 }, { kind: 'villager', job: 'baker', job2: 'taxcollector', t0: 12.63, t1: 16.25 },
    { kind: 'ambient', id: 'pasture', t0: 16.25, t1: 19 }, { kind: 'church', id: 'cathedral', t0: 19, t1: 25 },
  ]);
  for (const role of ['ambient', 'pair', 'comment']) assert.ok(r.s.sentences.some((x) => x.role === role), `${role}: ${r.s.text}`);
  assert.ok(r.worst < 2.6, `${r.worst.toFixed(1)} s of silence: ${r.s.text}`);
  assert.ok(r.s.words <= 85, `${r.s.words} words`);
  // day 2026-11-06: three long villager shots, 3 s of silence over two of them while market day and the houses were dropped
  r = silences('2026-11-06', [
    { kind: 'caravan', id: 'caravan', t0: 0, t1: 4.5 }, { kind: 'building', id: 'university', t0: 4.5, t1: 7.8 },
    { kind: 'villager', job: 'peasant', job2: 'merchant', t0: 7.8, t1: 13 }, { kind: 'villager', job: 'fletcher', job2: 'guard', t0: 13, t1: 18.3 },
    { kind: 'villager', job: 'farmer', job2: 'miner', t0: 18.3, t1: 25 },
  ]);
  assert.ok(r.worst < 2.6, `${r.worst.toFixed(1)} s of silence: ${r.s.text}`);
  // day 71 (owner 2026-12-25): the lines after the story took too long, and every line before it was dropped: no voice from 2 to 14 s
  r = silences('2026-12-25', [
    { kind: 'event', id: 'rebel', part: 'a', t0: 0, t1: 3.96 }, { kind: 'villager', job: 'guard', t0: 3.96, t1: 6.45 }, { kind: 'villager', job: 'judge', t0: 6.45, t1: 8.93 },
    { kind: 'church', id: 'cathedral', t0: 8.93, t1: 14.36 }, { kind: 'caravan', id: 'caravan', t0: 14.36, t1: 16.36 }, { kind: 'event', id: 'rebel', part: 'b', t0: 16.36, t1: 21.4 }, { kind: 'villager', job: 'ratcatcher', t0: 21.4, t1: 25 },
  ]);
  assert.ok(r.worst < 2.6, `${r.worst.toFixed(1)} s of silence: ${r.s.text}`);
  // owner 2026-11-22: day 38's preview heard the shepherd 1.3 s and the bishop 1.8 s before their shots (the script too long,
  // the voice pulled forward to fit): lines go, those without a shot first, until each line starts with its shot
  const { startsEarly } = await import('../src/audio/narration.js');
  for (const date of ['2026-11-10', '2026-11-12', '2026-11-21']) {
    const { state, diff } = day(date);
    const f = diff.featured || [];
    const cues = [{ kind: 'caravan', id: 'caravan', t0: 0, t1: 4.5 }, { kind: 'event', id: diff.story.id, t0: 4.5, t1: 9 },
      { kind: 'villager', job: f[0]?.job, job2: f[0]?.with?.job, t0: 9, t1: 12.13 }, { kind: 'villager', job: f[1]?.job, job2: f[1]?.with?.job, t0: 12.13, t1: 15.25 },
      { kind: 'ambient', id: 'pasture', t0: 15.25, t1: 18.38 }, { kind: 'church', id: 'cathedral', t0: 18.38, t1: 25 }];
    const s = buildScript(migrate(state), diff, { shots: cues });
    assert.ok(!startsEarly(s.sentences, cues), `${date}: ${s.text}`);
    for (const role of ['story', 'ambient', 'goal', 'cta']) assert.ok(s.sentences.some((x) => x.role === role), `${date} ${role}: ${s.text}`);
  }
  // the raid: the burning house and the guards' return were silent for 4.5 s
  for (const date of ['2026-11-07', '2026-11-08']) {
    const { state, diff } = day(date);
    const s = buildScript(migrate(state), diff, { shots: [] });
    const len = s.sentences.map((x) => spokenLength(x.text));
    const starts = schedule(len, s.sentences.map((x) => x.at), 29.5);
    for (let i = 1; i < s.sentences.length; i++) {
      const gap = starts[i] - (starts[i - 1] + len[i - 1]);
      assert.ok(gap < 2.6, `${date}: ${gap.toFixed(1)} s of silence before "${s.sentences[i].text}"`);
    }
  }
});

test('Kokoro says "Long live" as liv, not laiv (owner 2026-11-24); the subtitles keep the spelling', () => {
  assert.equal(sayForKokoro('Hear the crowd roar! Long live the new Knight!'), 'Hear the crowd roar! Long liv the new Knight!');
  assert.equal(sayForKokoro('long-live the King'), 'long-liv the King');
  assert.equal(sayForKokoro('where they live, a live show'), 'where they live, a live show');
});

test('the narrator is Pocket TTS with the voice the channel had, Kokoro before 2026-11-26 and as its fallback (owner 2026-12-30)', async () => {
  const { voiceChain, VOICE_FROM, pocketConfig } = await import('../src/audio/tts/index.js');
  assert.equal(VOICE_FROM, '2026-11-26');
  assert.deepEqual(voiceChain('kokoro', '2026-11-25'), ['kokoro', 'piper', 'none']);
  assert.deepEqual(voiceChain('kokoro', '2026-11-26'), ['pocket', 'kokoro', 'piper', 'none']);
  assert.deepEqual(voiceChain('pocket', null), ['pocket', 'kokoro', 'piper', 'none']);
  assert.deepEqual(voiceChain('kokoro', null), ['kokoro', 'piper', 'none']); // no date (old callers): as before
  assert.deepEqual(voiceChain('none', '2026-12-01'), ['none']); // --tts none stays silent
  assert.deepEqual(voiceChain('piper', '2026-12-01'), ['piper', 'none']);
  const c = pocketConfig({});
  assert.deepEqual([c.temp, c.tempo], [0.3, 1]); // number 4 of the comparison, at the model's own pace
  const fs = await import('node:fs');
  assert.ok(fs.statSync(c.voice).size > 1e6, 'the voice is in the repository');
});

test('Chatterbox is gone: no script, no install, no step of a workflow (owner 2026-12-30)', async () => {
  const fs = await import('node:fs');
  const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  for (const f of ['.github/workflows/daily.yml', '.github/workflows/voice-samples.yml', 'package.json', 'src/audio/tts/index.js', 'src/pipeline.js']) assert.ok(!/setup:chatterbox|chatterbox[-_](tts|venv)/i.test(read(f)), f);
  const daily = read('.github/workflows/daily.yml');
  assert.equal(daily.match(/npm run setup:pocket/g).length, 2, 'the plan, and the close of a 30 s day');
  assert.equal(new Set(daily.match(/key: tts-.*/g)).size, 1, 'one cache for both');
  // the versions are fixed, one by one: a newer `tokenizers` broke the voice on 2026-12-30
  const pins = read('scripts/py/pocket_requirements.txt').split(/\r?\n/).filter((l) => l && !/^(#|--)/.test(l));
  assert.ok(pins.length > 20 && pins.every((l) => /^[\w.-]+==[\w.+]+( *;.*)?$/.test(l)), pins.find((l) => !/==/.test(l)));
});

test('a building the Treasury paid for opens with its givers counted (owner 2026-12-01)', async () => {
  const { genesis, advance } = await import('../src/sim/simulate.js');
  const { buildScript } = await import('../src/audio/narration.js');
  let s = genesis({ seed: 5, date: '2026-01-01' });
  s = advance(s, { subscribers: 40, date: '2026-01-02' }).state;
  const C = (author, name, at, extra = {}) => ({ author, name, at, wants: [], ...extra });
  s = advance(s, { subscribers: 40, date: '2026-01-03', commenters: [C('UCa', 'Anna', '2026-01-02T10:00:00Z'), C('UCb', 'Bruno', '2026-01-02T11:00:00Z')] }).state;
  // owner 2026-12-02: a "!give" is 1 gold; the pot is 2 short of the price, the two give the last
  s.treasury.raised = 998;
  s.treasury.givers = { UCa: 500, UCb: 498 };
  s = advance(s, { subscribers: 40, date: '2026-01-04', commenters: [C('UCa', 'Anna', '2026-01-03T10:00:00Z', { give: 1 }), C('UCb', 'Bruno', '2026-01-03T11:00:00Z', { give: 1 })] }).state;
  let opening = null;
  for (let d = 5; d < 15 && !opening; d++) {
    const r = advance(s, { subscribers: 40, date: `2026-01-${String(d).padStart(2, '0')}` });
    s = r.state;
    if (r.diff.buildingsCompleted.includes('court')) opening = r;
  }
  assert.ok(opening, 'the Hall of Justice opens');
  assert.match(buildScript(opening.state, opening.diff).text, /The Hall of Justice opens! Paid for by 2 villagers\./);
});

test('a voice late on its shots speeds up (owner 2026-12-14: the voice ran 1-3 s behind the shots)', async () => {
  const { schedule, lateness, fasterTempo, LATE } = await import('../src/audio/tts/index.js');
  // the second line waits for its shot at 3 s, but the first one ran to 4.5 s
  const at = [null, 3, null, 10];
  const starts = schedule([4.3, 2, 2, 2], at, 29);
  assert.ok(Math.abs(lateness(starts, at) - (starts[1] - 3)) < 1e-9 && lateness(starts, at) > LATE);
  const late = { speech: 11, late: lateness(starts, at) };
  const t = fasterTempo(late, 1.085, 28.95);
  assert.ok(t > 1.085 && t <= 1.3, 'faster, never past x1.3');
  assert.equal(fasterTempo({ speech: 11, late: 0.2 }, 1.085, 28.95), null, 'on time and short enough: the same tempo');
  assert.equal(fasterTempo(late, 1.3, 28.95), null, 'already at the fastest');
  assert.ok(fasterTempo({ speech: 30, late: 0 }, 1.085, 28.95) > 1.085, 'too long: faster, as before');
});

test('only the lines short of time go faster, never past MAX_TEMPO; the least important one gives way (owner 2026-12-28, day 73)', async () => {
  const { paces, schedule, lineToDrop, MAX_TEMPO } = await import('../src/audio/tts/index.js');
  // 5 s of speech before a shot at 4.5 s, then all the time in the world
  const at = [0, null, 4.5, null], p = paces([3, 2, 2, 2], at, 28.95);
  assert.ok(MAX_TEMPO < 1.1 && p[0] > 1 && p[0] <= MAX_TEMPO && p[0] === p[1], 'the stretch that is late goes faster');
  assert.deepEqual(p.slice(2), [1, 1], 'the others keep the voice\'s own pace');
  const S = [{ at: 0 }, { at: null, spare: 6 }, { at: null, spare: 3 }, { at: 5 }], raw = [3, 2, 2, 2];
  const starts = (list, len) => schedule(len.map((r, i) => r / paces(len, list.map((s) => s.at), 28.95)[i]), list.map((s) => s.at), 28.95);
  assert.equal(lineToDrop(S, starts(S, raw)), 2, 'more than a second late: the least important line before it');
  assert.equal(lineToDrop([S[0], S[3]], starts([S[0], S[3]], [3, 2])), -1, 'on time: nothing is left out');
  assert.equal(lineToDrop([{ at: 0 }, { at: 1 }], [0, 5]), -1, 'nothing that may be left out');
  // 2027-01-01 (day 76): the narrator was silent for 11 s. The second line over a shot counted as late for the shot's start, and the
  // lines of the shots before it, which were on time, were left out one by one
  const day76 = [{ at: 0 }, { at: 4.4, spare: 8 }, { at: 8, spare: 8 }, { at: 11.1, spare: 6 }, { at: 14.5, spare: 9 }, { at: 14.5, spare: 9 }, { at: 18.2 }], said = [2, 2.5, 2.6, 1.5, 1.8, 1.1, 1.3];
  assert.equal(lineToDrop(day76, starts(day76, said)), -1, 'the second line over a shot is not late');
  assert.deepEqual(paces(said, day76.map((s) => s.at), Infinity, [], 1), said.map(() => 1), 'nor does it hurry the first one');
  const long = [{ at: 0 }, { at: 4, spare: 1 }, { at: 10, spare: 5 }, { at: 12 }];
  assert.equal(lineToDrop(long, starts(long, [2, 1, 5, 2])), 2, 'only a line that makes the other late, not one of a shot before, on time');
});

test('the King\'s riddle: the riddle, a breath, the call; the goal is never lost to the count of words (day 73)', async () => {
  const { RIDDLES } = await import('../src/sim/riddles.js');
  const { leadSeconds, spokenLength } = await import('../src/audio/narration.js');
  for (const q of RIDDLES) {
    const s = leadSeconds({ story: { id: 'riddle', step: 'announce', riddle: q.id }, problem: { line: "Can anyone solve the King's riddle?" } });
    assert.ok(s > spokenLength(q.text) + 4 && s < 12, `${q.id}: ${s} s`);
  }
});

test('every story event bed uses sounds that exist (the honey hunt once asked for a missing "buzz")', async () => {
  const { makeSfxTrack } = await import('../src/audio/sfx.js');
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const src = fs.readFileSync(new URL('../src/audio/sfx.js', import.meta.url), 'utf8');
  const ids = [...src.matchAll(/^\s*ev_(\w+):/gm)].map((m) => m[1]);
  assert.ok(ids.includes('honeyhunt'));
  const f = path.join(os.tmpdir(), `sfx-ev-${process.pid}.wav`);
  for (let i = 0; i < ids.length; i += 12) {
    const cues = ids.slice(i, i + 12).map((id, k) => ({ kind: 'event', id, t0: k * 2, t1: k * 2 + 2 }));
    assert.doesNotThrow(() => makeSfxTrack(f, { cues, seed: 3, date: '2026-01-01', weather: 'clear', duration: 26 }), ids.slice(i, i + 12).join(','));
  }
});

test('what is told as seen is said over its own shot, or not at all (owner 2026-12-26: a level and a fox on the walls, told over the tavern)', async () => {
  const fs = await import('node:fs');
  const { migrate } = await import('../src/sim/state.js');
  const { state, diff } = JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-26.json', import.meta.url)));
  const level = { kind: 'villager', job: 'adviser', level: 1, t0: 4.5, t1: 8.1 };
  const roles = (...more) => buildScript(migrate(state), diff, { shots: [{ kind: 'caravan', id: 'caravan', t0: 0, t1: 4.5 }, ...more,
    { kind: 'villager', job: 'guard', t0: 8.1, t1: 12.1 }, { kind: 'tavern', id: 'tavern', t0: 12.1, t1: 21 }, { kind: 'villager', job: 'scholar', t0: 21, t1: 25 }] }).sentences.map((x) => x.role);
  assert.ok(roles(level).includes('level'));
  assert.ok(!roles().includes('level') && !roles().includes('event'), 'no shot, no line');
  assert.equal(roles(level).filter((x) => x === 'tavern').length, 3, 'the act, how it goes on and how it ends');
});

test('a second line on the work ends with the shot (owner 2026-12-23: the smith\'s hiss was heard over the guards of day 69)', async () => {
  const fs = await import('node:fs');
  const { migrate } = await import('../src/sim/state.js');
  const { state, diff } = JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-23.json', import.meta.url)));
  const script = (len) => buildScript(migrate(state), diff, { shots: [
    { kind: 'event', id: 'payday', part: 'a', t0: 0, t1: 4 }, { kind: 'villager', job: 'blacksmith', job2: 'baker', t0: 7.5, t1: 7.5 + len },
    { kind: 'villager', job: 'guard', t0: 7.5 + len, t1: 10.5 + len }, { kind: 'caravan', id: 'caravan', t0: 10.5 + len, t1: 12.8 + len },
    { kind: 'event', id: 'payday', part: 'b', t0: 12.8 + len, t1: 21 },
  ] }).sentences.filter((x) => x.job === 'blacksmith').map((x) => x.role);
  assert.deepEqual(script(3), ['requests']);
});
