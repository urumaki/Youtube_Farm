import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { publish, metadata, MAX_HASHTAGS, HASHTAGS } from '../src/publish/index.js';
import { EPISODE } from '../src/sim/howto.js';
// owner 2026-11-16: a week without hashtags (HASHTAGS false): the titles end without ' #shorts'
const SH = HASHTAGS ? ' #shorts' : '';
import { publishAtFor, videoResource } from '../src/publish/youtube.js';

function mockFetch(calls) {
  return async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const u = String(url);
    if (u.includes('oauth2.googleapis.com/token')) return new Response(JSON.stringify({ access_token: 'AT' }), { status: 200 });
    if (u.includes('uploadType=resumable')) return new Response('', { status: 200, headers: { location: 'https://upload.example/session1' } });
    if (u === 'https://upload.example/session1') return new Response(JSON.stringify({ id: 'vid123', status: { privacyStatus: 'public', uploadStatus: 'uploaded' } }), { status: 200 });
    return new Response('nope', { status: 404 });
  };
}

const quiet = { log() {}, error() {} };

test('at most 5 hashtags per video, none repeated', () => {
  const m = metadata(sample());
  const tags = `${m.title} ${m.description}`.match(/#\w+/g) || [];
  if (!HASHTAGS) assert.deepEqual(tags, [], 'the week without hashtags');
  assert.ok(tags.length <= MAX_HASHTAGS, tags.join(' '));
  assert.equal(new Set(tags.map((t) => t.toLowerCase())).size, tags.length);
});
const sample = () => ({ state: { day: 3, date: '2026-10-16', subscriberCount: 87 }, diff: { delta: 11 } });

test('the title: the day, the new villagers, the kingdom (owner 2026-10-30)', () => {
  assert.equal(metadata(sample()).title, 'Day 3: +11 villagers — 87 in the kingdom' + SH);
  assert.equal(metadata({ ...sample(), diff: { delta: -4 } }).title, 'Day 3: -4 villagers — 87 in the kingdom' + SH);
  assert.ok(metadata(sample()).title.length <= 100, 'YouTube cuts titles at 100 characters');
  // owner 2026-11-17: the count reads the same (rounded to tens): the villagers named today, never +0
  assert.equal(metadata({ ...sample(), diff: { delta: 0, named: [{}, {}, {}] } }).title, 'Day 3: 3 new villagers — 87 in the kingdom' + SH);
  assert.equal(metadata({ ...sample(), diff: { delta: 0, named: [{}] } }).title, 'Day 3: 1 new villager — 87 in the kingdom' + SH);
  assert.equal(metadata({ ...sample(), diff: { delta: 0 } }).title, 'Day 3: 87 in the kingdom' + SH);
});

test('publish uploads to YouTube once per day', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pub-'));
  const video = path.join(dir, 'v.mp4');
  fs.writeFileSync(video, Buffer.alloc(1024));
  const env = { PUBLISH_TARGETS: 'youtube', YT_OAUTH_CLIENT_ID: 'id', YT_OAUTH_CLIENT_SECRET: 'sec', YT_OAUTH_REFRESH_TOKEN: 'rt' };
  const calls = [];
  const r = await publish({ video, ...sample(), env, stateDir: dir, fetchImpl: mockFetch(calls), log: quiet });
  assert.equal(r.youtube, 'vid123');
  const init = calls.find((c) => c.url.includes('uploadType=resumable'));
  const res = JSON.parse(init.init.body);
  assert.equal(/#shorts/.test(res.snippet.title), HASHTAGS);
  assert.equal(res.status.privacyStatus, 'public');
  assert.equal(res.status.selfDeclaredMadeForKids, false);
  assert.equal(init.init.headers.authorization, 'Bearer AT');
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'published.json'), 'utf8'))['2026-10-16_en'].youtube, 'vid123');
  const again = [];
  await publish({ video, ...sample(), env, stateDir: dir, fetchImpl: mockFetch(again), log: quiet });
  assert.equal(again.length, 0, 'second run must not upload again');
});

test('a Short beside the day\'s video has an entry of its own and leaves the day\'s alone', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pub-')), video = path.join(dir, 'v.mp4');
  fs.writeFileSync(video, Buffer.alloc(1024));
  const env = { PUBLISH_TARGETS: 'youtube', YT_OAUTH_CLIENT_ID: 'id', YT_OAUTH_CLIENT_SECRET: 'sec', YT_OAUTH_REFRESH_TOKEN: 'rt', YT_PUBLISH_AT: '21:00' };
  const calls = [], now = new Date('2026-12-28T19:40:00Z'), day = { '2026-10-16_en': { youtube: 'day' } };
  fs.writeFileSync(path.join(dir, 'published.json'), JSON.stringify(day));
  const args = { video, state: sample().state, diff: { howto: EPISODE.kingtalk }, key: 'kingtalk', env, stateDir: dir, log: quiet, now };
  await publish({ ...args, fetchImpl: mockFetch(calls) });
  const body = JSON.parse(calls.find((c) => c.url.includes('uploadType=resumable')).init.body);
  assert.deepEqual([body.status.privacyStatus, body.status.publishAt, body.snippet.title], ['private', '2026-12-28T21:00:00Z', EPISODE.kingtalk.video]);
  assert.ok(!/a villager explains/.test(body.snippet.description));
  const ledger = JSON.parse(fs.readFileSync(path.join(dir, 'published.json'), 'utf8'));
  assert.deepEqual([ledger['2026-10-16_en'], ledger.kingtalk.youtube], [day['2026-10-16_en'], 'vid123']);
  const again = [];
  await publish({ ...args, fetchImpl: mockFetch(again) });
  assert.equal(again.length, 0, 'never twice');
});

test('publish never throws when credentials are missing', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pub-'));
  const video = path.join(dir, 'v.mp4');
  fs.writeFileSync(video, Buffer.alloc(10));
  const r = await publish({ video, ...sample(), env: { PUBLISH_TARGETS: 'youtube' }, stateDir: dir, fetchImpl: mockFetch([]), log: quiet });
  assert.deepEqual(r, {});
  assert.ok(!fs.existsSync(path.join(dir, 'published.json')));
});

test('scheduled publishing time', () => {
  const now = new Date('2026-10-16T06:30:00Z');
  assert.equal(publishAtFor('17:00', now), '2026-10-16T17:00:00Z');
  // owner 2026-12-02: an upload that comes after the day's time (or less than 15 minutes before it) goes public at once,
  // never the next day (the video of 2026-12-01, uploaded at 19:42, waited until 19:00 of 2026-12-02)
  assert.equal(publishAtFor('06:40', now), undefined);
  assert.equal(publishAtFor('19:00', new Date('2026-12-01T19:42:00Z')), undefined);
  assert.equal(publishAtFor('19:00', new Date('2026-12-01T03:20:00Z')), '2026-12-01T19:00:00Z');
  assert.equal(publishAtFor('', now), undefined);
  const r = videoResource({ title: 'x', description: 'y', tags: [], publishAt: '2026-10-16T17:00:00Z' });
  assert.equal(r.status.privacyStatus, 'private');
  assert.equal(r.status.publishAt, '2026-10-16T17:00:00Z');
});

test('the two days of the night raid say what happened in the title (owner 2026-10-30)', () => {
  const day = (step) => metadata({ ...sample(), diff: { ...sample().diff, story: { id: 'raid', step } } }).title;
  assert.equal(day('attack'), 'Day 3: The kingdom was attacked tonight — +11 villagers — 87 in the kingdom' + SH);
  assert.equal(day('rescue'), 'Day 3: The guards brought them home — +11 villagers — 87 in the kingdom' + SH);
  assert.ok(day('attack').length <= 100 && day('rescue').length <= 100);
});

test('the hook starts with the video of 2026-11-23 (owner 2026-11-21); HOOK=1/0 force it in a test render', async () => {
  const { hookOn, HOOK_FROM } = await import('../src/render/hook.js');
  assert.equal(HOOK_FROM, '2026-11-23');
  assert.equal(hookOn('2026-11-22', ''), false); // the last day of the week without hashtags
  assert.equal(hookOn('2026-11-23', ''), true);
  assert.equal(hookOn('2026-12-01', ''), true);
  assert.equal(hookOn('2026-11-20', '1'), true);
  assert.equal(hookOn('2026-12-01', '0'), false);
});

test('the description tells how the gold works; the Treasury decree has its title (owner 2026-12-01)', async () => {
  const { metadata, COINS_LINE } = await import('../src/publish/index.js');
  const m = metadata({ state: { day: 47, subscriberCount: 3210 }, diff: { delta: 0, story: { id: 'treasury' } } });
  assert.ok(m.description.includes(COINS_LINE));
  assert.ok(COINS_LINE.includes('!give') && COINS_LINE.includes('!buy sign') && COINS_LINE.includes('10 gold') && COINS_LINE.includes('!upgrade'));
  assert.ok(m.title.startsWith('Day 47: The Royal Treasury opens '), m.title);
});

test('the Crusade announcement says it in the title and asks the guards to join (owner 2026-12-04)', async () => {
  const { metadata } = await import('../src/publish/index.js');
  const m = metadata({ state: { day: 50, subscriberCount: 3230 }, diff: { delta: 0, named: Array(12).fill({}), story: { id: 'crusade', step: 'announce' } } });
  assert.ok(m.title.startsWith('Day 50: A Crusade tomorrow! Guards: comment !join '), m.title);
  assert.ok(m.title.length <= 100, m.title);
});

test('the description names who made the voice, when it is that voice (Pocket TTS, CC BY 4.0: owner 2026-12-30)', () => {
  const state = { day: 75, subscriberCount: 3300 };
  for (const diff of [{ delta: 3 }, { delta: 0, howto: { title: 'How?', answer: 'So.', tags: '#shorts' } }]) {
    assert.match(metadata({ state, diff, tts: 'pocket' }).description, /Pocket TTS by Kyutai \(CC BY 4\.0\)/);
    for (const tts of ['chatterbox', 'kokoro', undefined]) assert.ok(!/Pocket/.test(metadata({ state, diff, tts }).description), 'said by another voice, or not known by which');
  }
});

test('the titles and descriptions have no emoji (owner 2026-12-04)', async () => {
  const { metadata } = await import('../src/publish/index.js');
  const emoji = /\p{Extended_Pictographic}/u;
  const stories = [['raid', 'attack'], ['raid', 'rescue'], ['joust', 'results'], ['dayinlife'], ['escape'], ['eclipse'], ['brawl'],
    ['ambush', 'ambush'], ['ambush', 'rescue'], ['crusade', 'announce'], ['crusade', 'quest'], ['treasury'], ['football', 'announce'],
    ['football', 'match'], ['guild', 'announce'], ['guild', 'contest'], ['treasure', 'breach'], ['treasure', 'tunnel'], ['treasure', 'gold'],
    ['smugglers', 'watch'], ['smugglers', 'chase']];
  const diffs = [{ delta: 3 }, { delta: 0, timelapse: true }, ...stories.map(([id, step]) => ({ delta: 0, story: { id, step, rounds: [1], winner: 'blue' } }))];
  for (const diff of diffs) {
    const m = metadata({ state: { day: 50, subscriberCount: 3230 }, diff });
    assert.ok(!emoji.test(m.title), m.title);
    assert.ok(!/\s{2}|\s$/.test(m.title), JSON.stringify(m.title));
    assert.ok(!emoji.test(m.description), m.description);
  }
});

test('a day already uploaded is not made again (owner 2026-12-02: the late scheduled run of 2026-12-01)', async () => {
  const { dayDone } = await import('../scripts/day-done.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'daydone-'));
  assert.equal(dayDone('2026-12-02', dir), false); // no ledger yet
  fs.writeFileSync(path.join(dir, 'published.json'), JSON.stringify({ '2026-12-01_en': { youtube: 'IzRt-50-pwc' }, '2026-12-02_en': { replaced: [] } }));
  assert.equal(dayDone('2026-12-01', dir), true);
  assert.equal(dayDone('2026-12-02', dir), false); // simulated but not uploaded: a run may try again
  assert.equal(dayDone('2026-12-03', dir), false);
});

test('a day the owner wants no video for is not made (owner 2026-12-30: state/skip-days.json)', async () => {
  const { dayDone } = await import('../scripts/day-done.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dayskip-'));
  fs.writeFileSync(path.join(dir, 'skip-days.json'), JSON.stringify(['2026-12-30'])); // (with no ledger too)
  assert.equal(dayDone('2026-12-30', dir), true);
  assert.equal(dayDone('2026-12-31', dir), false);
});

// 2027-01-02: YouTube had the whole file but its answer was lost; the next try began a second upload, and the video was up twice
async function uploadTo(answer, attempts = 3) {
  const { uploadVideo } = await import('../src/publish/youtube.js');
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'up-')), 'v.mp4'), sent = [];
  fs.writeFileSync(file, '0123456789');
  const fetchImpl = async (url, { method, headers, body }) => {
    if (method === 'POST') { sent.push('new'); return { ok: true, status: 200, headers: { get: () => `https://up.test/${sent.length}` } }; }
    const range = headers['content-range'] ?? null;
    sent.push(range === 'bytes */10' ? 'asked' : `${range ?? 'whole'}:${Buffer.from(body)}`);
    return answer(sent.length, url);
  };
  return { sent, done: uploadVideo({ file, resource: {}, token: 'AT', fetchImpl, log: quiet, attempts, wait: 0 }) };
}
const uploaded = { ok: true, status: 200, json: async () => ({ id: 'vid1', status: {} }) }, lost = () => { throw new Error('terminated'); };
const status = (code, range) => ({ ok: false, status: code, headers: { get: () => range ?? null }, text: async () => '' });

test('a lost answer does not upload the video twice: the same upload is asked first', async () => {
  const a = await uploadTo((n) => (n === 2 ? lost() : uploaded));
  assert.equal((await a.done).id, 'vid1');
  assert.deepEqual(a.sent, ['new', 'whole:0123456789', 'asked']);
});

test('an upload cut halfway goes on from where it was; one that YouTube no longer knows begins again', async () => {
  const half = await uploadTo((n) => (n === 2 ? lost() : n === 3 ? status(308, 'bytes=0-3') : uploaded));
  assert.equal((await half.done).id, 'vid1');
  assert.deepEqual(half.sent, ['new', 'whole:0123456789', 'asked', 'bytes 4-9/10:456789']);
  const none = await uploadTo((n) => (n === 2 ? status(503) : n === 3 ? status(308) : uploaded));
  await none.done;
  assert.deepEqual(none.sent, ['new', 'whole:0123456789', 'asked', 'bytes 0-9/10:0123456789']);
  const gone = await uploadTo((n) => (n === 2 ? lost() : n === 3 ? status(404) : uploaded));
  await gone.done;
  assert.deepEqual(gone.sent, ['new', 'whole:0123456789', 'asked', 'new', 'whole:0123456789']);
});

test('while YouTube does not say how the upload went, no second one begins', async () => {
  for (const answer of [lost, () => status(503), (n) => (n === 2 ? lost() : status(308, 'bytes=0-9'))]) {
    const a = await uploadTo(answer, 4);
    await assert.rejects(a.done);
    assert.deepEqual(a.sent, ['new', 'whole:0123456789', 'asked', 'asked', 'asked']);
  }
});
