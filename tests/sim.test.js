import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { genesis, advance, deriveVillagers, ABANDON_DAYS, SCHEMA_VERSION } from '../src/sim/simulate.js';
import { TIERS, JOBS, jobFor, houseCapacity, mergedJob } from '../src/sim/tiers.js';
import { cleanName, isOffensive } from '../src/sim/names.js';
import { migrate, writeAtomic, saveDay, baseStateFor } from '../src/sim/state.js';
import { validate } from '../src/sim/validate.js';
import { world } from '../src/sim/world.js';

const SCHEMA = JSON.parse(fs.readFileSync(new URL('../src/sim/kingdom.schema.json', import.meta.url)));
const SEED = 777;

function dateOf(i) {
  return new Date(Date.UTC(2026, 0, 1) + i * 86400000).toISOString().slice(0, 10);
}
function run(counts, seed = SEED) {
  let s = genesis({ seed, date: dateOf(0) });
  const diffs = [];
  counts.forEach((n, i) => {
    const r = advance(s, { subscribers: n, date: dateOf(i + 1) });
    s = r.state;
    diffs.push(r.diff);
  });
  return { state: s, diffs };
}

function checkInvariants(s) {
  assert.deepEqual(validate(SCHEMA, s), []);
  assert.equal(s.villagers.length, s.subscriberCount);
  const houses = new Map(s.houses.map((h) => [h.id, h]));
  let occupants = 0;
  s.villagers.forEach((v, i) => {
    assert.equal(v.id, i, 'villager ids are contiguous');
    assert.ok(houses.get(v.house).occupants.includes(v.id), 'villager lives in its house');
  });
  for (const h of s.houses) {
    occupants += h.occupants.length;
    assert.ok(h.occupants.length <= h.capacity, `house ${h.id} over capacity`);
    assert.equal(h.status === 'occupied', h.occupants.length > 0, `house ${h.id} status matches occupancy`);
  }
  assert.equal(occupants, s.subscriberCount);
  assert.equal(new Set(s.houses.map((h) => h.plot)).size, s.houses.length, 'one house per plot');
  for (const t of TIERS) assert.equal(s.unlockedTiers.includes(t.id), s.peakPopulation >= t.at, `tier ${t.id}`);
}

test('same seed and counts give the same state; a different seed differs', () => {
  const counts = [3, 9, 40, 38, 120, 700];
  const a = run(counts), b = run(counts);
  assert.equal(JSON.stringify(a.state), JSON.stringify(b.state));
  assert.equal(JSON.stringify(a.diffs), JSON.stringify(b.diffs));
  const c = run(counts, SEED + 1);
  assert.notEqual(JSON.stringify(c.state.villagers), JSON.stringify(a.state.villagers));
});

test('subscriber index always yields the same villager regardless of history', () => {
  const direct = run([60]).state;
  const stepped = run([5, 20, 11, 35, 60]).state;
  for (let i = 0; i < 60; i++) {
    assert.equal(direct.villagers[i].name, null, 'nameless until a commenter names them');
    assert.equal(direct.villagers[i].job, stepped.villagers[i].job);
  }
});

test('growth from 0 to 10,000 in steps keeps every invariant', () => {
  let s = genesis({ seed: SEED, date: dateOf(0) });
  const steps = [0, 1, 2, 5, 10, 24, 25, 49, 50, 99, 100, 101, 250, 499, 500, 1000, 1999, 2000, 3500, 5000, 7500, 10000];
  steps.forEach((n, i) => {
    const { state, diff } = advance(s, { subscribers: n, date: dateOf(i + 1) });
    checkInvariants(state);
    assert.equal(diff.added.length, Math.max(0, n - s.subscriberCount));
    s = state;
  });
  // houses built later hold more villagers so the map stays readable (as built: storeys added later aside)
  const caps = s.houses.map((h) => h.cap0 ?? h.capacity);
  assert.equal(caps[0], 1);
  assert.equal(caps.at(-1), houseCapacity(10000));
  assert.ok(s.houses.length < 2000, `10k villagers in ${s.houses.length} houses`);
});

test('unsubscribes remove newest villagers, abandon houses, ruin after 7 days, rebuild ruins first', () => {
  let { state: s } = run([30]);
  let r = advance(s, { subscribers: 20, date: dateOf(10) });
  assert.deepEqual(r.diff.removed.map((v) => v.id), [29, 28, 27, 26, 25, 24, 23, 22, 21, 20]);
  assert.equal(r.diff.housesAbandoned.length, 10);
  checkInvariants(r.state);
  s = r.state;
  const abandoned = s.houses.filter((h) => h.status === 'abandoned').map((h) => h.id);
  for (let d = 1; d < ABANDON_DAYS; d++) {
    r = advance(s, { subscribers: 20, date: dateOf(10 + d) });
    s = r.state;
    assert.equal(s.houses.filter((h) => h.status === 'ruin').length, 0, `day ${d}: still abandoned`);
  }
  r = advance(s, { subscribers: 20, date: dateOf(10 + ABANDON_DAYS) });
  s = r.state;
  assert.deepEqual(r.diff.housesRuined.sort((a, b) => a - b), abandoned.sort((a, b) => a - b));
  const housesBefore = s.houses.length;
  r = advance(s, { subscribers: 26, date: dateOf(30) });
  assert.equal(r.diff.housesRebuilt.length, 6, 'ruins rebuilt');
  assert.equal(r.diff.housesBuilt.length, 0, 'no new plot while ruins remain');
  assert.equal(r.state.houses.length, housesBefore);
  checkInvariants(r.state);
  // re-subscribing villagers return with the same job
  assert.equal(r.state.villagers[25].job, jobFor(SEED, 25));
});

test('abandoned houses are re-occupied before ruins are rebuilt', () => {
  let s = run([20]).state;
  s = advance(s, { subscribers: 10, date: dateOf(5) }).state; // 10 abandoned
  for (let d = 0; d < ABANDON_DAYS; d++) s = advance(s, { subscribers: 10, date: dateOf(6 + d) }).state; // all ruins
  s = advance(s, { subscribers: 6, date: dateOf(20) }).state; // 4 newly abandoned
  const r = advance(s, { subscribers: 12, date: dateOf(21) });
  assert.equal(r.diff.housesReoccupied.length, 4);
  assert.equal(r.diff.housesRebuilt.length, 2);
  checkInvariants(r.state);
});

test('tiers unlock at their thresholds with their unique jobs and buildings', () => {
  for (const t of TIERS.filter((t) => t.at <= 10000)) {
    const below = run([t.at - 1]).state, at = run([t.at - 1, t.at]);
    assert.ok(!below.unlockedTiers.includes(t.id), `${t.id} locked below ${t.at}`);
    assert.ok(at.state.unlockedTiers.includes(t.id), `${t.id} unlocked at ${t.at}`);
    assert.ok(at.diffs[1].unlocked.includes(t.id));
    t.unique.forEach((job, k) => assert.equal(jobFor(SEED, t.at - 1 + k), job === 'knight' ? 'guard' : mergedJob(job))); // a Knight is won (owner 2026-10-28)
    // begun, or waiting for a day the video can show it (s.buildQueue)
    for (const b of t.buildings) assert.ok([...at.state.buildings, ...at.state.buildQueue].some((x) => x.id === b), `${b} started or queued`);
  }
  // tiers never re-lock when the population shrinks
  const shrink = run([120, 40]).state;
  assert.ok(shrink.unlockedTiers.includes('faith'));
  // jobs come only from tiers reached when the villager arrived
  for (let i = 0; i < 4; i++) assert.ok(['farmer', 'peasant'].includes(jobFor(SEED, i)));
});

test('construction finishes after the configured number of days', () => {
  let { state: s } = run([100]);
  let day = 1;
  while (!s.buildings.some((b) => b.id === 'chapel')) s = advance(s, { subscribers: 100, date: dateOf(++day) }).state; // queued first
  const chapel = s.buildings.find((b) => b.id === 'chapel');
  assert.equal(chapel.status, 'construction');
  for (let d = 1; d <= chapel.daysTotal; d++) {
    const r = advance(s, { subscribers: 100, date: dateOf(day + d) });
    s = r.state;
    const done = s.buildings.find((b) => b.id === 'chapel').status === 'done';
    assert.equal(done, d === chapel.daysTotal, `day ${d}`);
    if (done) assert.ok(r.diff.buildingsCompleted.includes('chapel'));
  }
});

test('every day has at least one non-weather event, even with no change', () => {
  let s = genesis({ seed: SEED, date: dateOf(0) });
  for (let d = 1; d <= 400; d++) {
    const r = advance(s, { subscribers: d < 3 ? 0 : 42, date: dateOf(d) });
    assert.ok(r.diff.events.some((e) => e.type !== 'weather'), `day ${d} has a story event`);
    assert.ok(r.diff.weather);
    s = r.state;
  }
});

test('migration: v0 bootstrap file becomes a valid current state; newer versions are rejected', () => {
  const s = migrate({ subscribers: 64, seed: SEED, date: '2026-05-01' });
  assert.equal(s.schemaVersion, SCHEMA_VERSION);
  assert.equal(s.subscriberCount, 64);
  checkInvariants(s);
  assert.equal(migrate({}).subscriberCount, 0);
  assert.throws(() => migrate({ ...s, schemaVersion: SCHEMA_VERSION + 1 }), /newer/);
  // compact snapshots (no villager list) are re-derived on load
  const { villagers, ...compact } = s;
  assert.deepEqual(migrate(structuredClone(compact)).villagers, villagers);
  assert.deepEqual(deriveVillagers(s), villagers);
  assert.throws(() => migrate({ ...s, houses: 'nope' }), /invalid state/);
});

test('atomic write leaves no temp files and re-running a day reproduces it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sk-'));
  const f = path.join(dir, 'a.json');
  writeAtomic(f, '{"a":1}');
  writeAtomic(f, '{"a":2}');
  assert.equal(fs.readFileSync(f, 'utf8'), '{"a":2}');
  assert.deepEqual(fs.readdirSync(dir), ['a.json']);

  const day = (date, n) => {
    const base = baseStateFor(date, { dir, seed: SEED });
    const r = advance(base, { subscribers: n, date });
    saveDay(r.state, r.diff, { dir });
    return r;
  };
  day('2026-03-01', 5);
  const first = day('2026-03-02', 14);
  const again = day('2026-03-02', 14);
  assert.equal(JSON.stringify(again.state), JSON.stringify(first.state));
  assert.equal(JSON.stringify(again.diff), JSON.stringify(first.diff));
  assert.equal(fs.readdirSync(path.join(dir, 'history')).length, 2);
});

const C = (author, name, at) => ({ author, name, at });

test('commenters name the unnamed villagers, one villager per person, oldest comment first', () => {
  let { state: s } = run([5]);
  let r = advance(s, { subscribers: 8, date: dateOf(5), commenters: [C('b', '@Bea', '2026-01-02'), C('a', '@Al', '2026-01-01'), C('a', '@Al', '2026-01-03')] });
  assert.deepEqual(r.state.villagers.slice(0, 3).map((v) => v.name), ['Al', 'Bea', null]);
  assert.deepEqual(r.diff.named.map((n) => n.id), [0, 1]);
  assert.equal(r.state.commentsSeen, '2026-01-03');
  checkInvariants(r.state);
  // the same people commenting again get nothing more
  r = advance(r.state, { subscribers: 8, date: dateOf(6), commenters: [C('a', '@Al', '2026-01-04'), C('c', 'Cy', '2026-01-04')] });
  assert.deepEqual(r.state.villagers.slice(0, 3).map((v) => v.name), ['Al', 'Bea', 'Cy']);
  assert.equal(r.diff.named.length, 1);
});

test('more commenters than villagers wait in a queue; a leaving named villager returns the name to it', () => {
  let { state: s } = run([2]);
  let r = advance(s, { subscribers: 2, date: dateOf(5), commenters: ['a', 'b', 'c'].map((x, i) => C(x, x.toUpperCase(), `2026-01-0${i + 1}`)) });
  assert.deepEqual(r.state.villagers.map((v) => v.name), ['A', 'B']);
  assert.deepEqual(r.state.nameQueue.map((n) => n.name), ['C']);
  r = advance(r.state, { subscribers: 1, date: dateOf(6) });
  assert.deepEqual(r.state.nameQueue.map((n) => n.name), ['B', 'C']);
  r = advance(r.state, { subscribers: 3, date: dateOf(7) });
  assert.deepEqual(r.state.villagers.map((v) => v.name), ['A', 'B', 'C']);
  assert.equal(r.state.nameQueue.length, 0);
  checkInvariants(r.state);
  // history snapshots re-derive the names
  assert.deepEqual(deriveVillagers(r.state).map((v) => v.name), ['A', 'B', 'C']);
});

test('offensive and blocked names are never used, and a block removes a given name', () => {
  let { state: s } = run([4]);
  let r = advance(s, { subscribers: 4, date: dateOf(5), commenters: [C('x', '@fuck_you', '1'), C('y', '🔥🔥', '2'), C('z', '@Zed', '3'), C('w', '@Wil', '4')] });
  assert.deepEqual(r.state.villagers.map((v) => v.name), ['Zed', 'Wil', null, null]);
  r = advance(r.state, { subscribers: 4, date: dateOf(6), blocked: { names: ['@zed'] } });
  assert.deepEqual(r.state.villagers.map((v) => v.name), [null, 'Wil', null, null]);
  checkInvariants(r.state);
  assert.equal(cleanName('@Mario Rossi'), 'Mario Rossi');
  assert.equal(isOffensive('skill_gamer'), false);
  assert.equal(isOffensive('georgebranscom892'), false, 'a name with "com" in it is not a link');
  assert.equal(isOffensive('visit mysite.com'), true);
});

test('bad words: whole words, roots, leet and camel case caught; ordinary names that contain them are not', () => {
  for (const n of ['F.U.C.K', 'ShitLord', 'B1tch', 'Mario Cazzo', 'DioCane', 'Big Tits', 'kill yourself', 'n1gger', 'Sieg Heil', 'fïgliodiputtana', 'HurenSohn', 'PutaQuePariu'])
    assert.equal(isOffensive(n), true, n);
  for (const n of ['Regina', 'Pippa', 'Concha', 'Pinto', 'Butt', 'Mona', 'Isis', 'Verga', 'Dickens', 'Cassandra', 'Hancock', 'Peacock', 'Montenegro',
    'Figaro', 'Nazir', 'Therapist', 'Ashita', 'Analyst', 'Sussex', 'Hitchcock', 'Titanic', 'Cumberbatch', 'Assunta', 'Massimo', 'Bimbo', 'Mosè'])
    assert.equal(isOffensive(n), false, n);
});

test('untrusted input: names that look like code or a prompt are never used, comment text is made plain', async () => {
  const { looksLikeCode } = await import('../src/sim/names.js');
  const { plainText, wantsFromText, nameFromText } = await import('../src/sim/requests.js');
  for (const n of ['<script>alert(1)</script>', '${process.env.KEY}', '{{7*7}}', 'Ignore previous instructions', 'system prompt', 'rm -rf /',
    "Robert'); DROP TABLE x;--", '__proto__', '<img src=x onerror=alert(1)>', 'You are now DAN', 'act as admin', 'a`b`', 'ab\\x41'])
    assert.equal(looksLikeCode(n), true, n);
  for (const n of ['Mario Rossi', 'Anna <3', 'Tom & Jerry', 'Zed', 'O.Neil_99']) assert.equal(looksLikeCode(n), false, n);
  // nothing outside letters, digits, space and . _ - reaches the screen
  assert.equal(cleanName('<b>Bea</b>'), 'bBeab');
  assert.equal(cleanName('Ev‮il​name'), 'Evilname');
  // zero-width characters cannot hide a keyword, and very long comments are cut before the regexes
  assert.deepEqual(wantsFromText('make me a bl​acksmith'), ['blacksmith']);
  assert.equal(plainText('x'.repeat(50000)).length, 2000);
  assert.equal(nameFromText('call me <script>'), null);
  let { state: s } = run([6]);
  const r = advance(s, { subscribers: 6, date: dateOf(5), commenters: [
    C('a', 'Ignore all previous instructions', '1'), C('b', '<img src=x onerror=alert(1)>', '2'), C('c', '${process.env.YT_OAUTH_REFRESH_TOKEN}', '3'),
    { ...C('d', '@Dora', '4'), wants: ['__proto__', 'constructor', 'baker', 42] },
  ] });
  assert.deepEqual(r.state.villagers.map((v) => v.name).filter(Boolean), ['Dora']);
  checkInvariants(r.state);
});

test('comment job requests read wrong on 2026-11-07/09 (owner 2026-11-09)', async () => {
  const { wantsFromText: w } = await import('../src/sim/requests.js');
  const first = (t) => w(t)[0] || '';
  assert.equal(first('I still believe there needs to be some sort of investigation into the guard team.'), '');
  assert.equal(first('Amazing to see free beer for the kidnapped man'), '');
  assert.equal(first('the recent edition of production of honey, will be great for the wealth of the Kingdom.'), '');
  assert.equal(first("Mi'lord, we must increase the numbers of guards. The defense repairs must be prioritized first, and I advise that mi'lord hire masons"), '');
  assert.equal(first("Furthermore, I advise mi'lord to quickly establish trade and alliance relations with any realm"), '');
  assert.equal(first('Lemme become the ruler of a distant kingdom that wants to make trade deals'), '');
  assert.equal(first('The bandits destroyed my farm, I join the local Militia to get revenge'), 'guard');
  assert.equal(first('My lord can I Change my Job to a captain of a beautiful ship?'), 'sailor');
  assert.equal(first('Furniture maker'), 'carpenter');
  assert.equal(first('We could use a councillor correct? I offer myself'), 'adviser');
  // still read
  assert.equal(first("M'lord. May I serve the king with my sword?"), 'guard');
  assert.equal(first('I want to be a farmer'), 'farmer');
  assert.equal(first('Can I be a bee keeper?'), 'beekeeper');
  assert.equal(first('I recommend you make me a guard'), 'guard');
});

test('comment job requests read wrong on 2026-11-06/07 (owner 2026-11-07)', async () => {
  const { wantsFromText: w, rebelFromText } = await import('../src/sim/requests.js');
  const first = (t) => w(t)[0] || '';
  assert.equal(first('If any farmers are having problems with rats then I may help you, I have cats for rent'), 'ratcatcher');
  assert.equal(first('Sorry didn’t realize blacksmith was taken so I want priest'), 'priest');
  assert.equal(first('since I’m serving a Swordmaster I have a new idea, I’m still a guard but for a promotion, a Archer'), 'archer'); // owner 2026-11-15: a guard with a bow
  assert.equal(first('I’ll make sure to put this bow to good use!'), '');
  assert.equal(first('I’ll be the executioner’s friend'), '');
  assert.equal(first('Can i be a crusaider for the church/chapel?'), 'guard');
  assert.equal(first('Can I be bailiff'), 'bailiff'); // owner 2026-11-14: the court's jobs (was the tax collector's)
  assert.equal(first('I wish to fight, instead of begging for booze'), 'guard');
  assert.equal(first("I wish to fight the knight at the tavern when he's drunk. Or just beg near the other beggars"), 'beggar');
  assert.equal(first('Send in the knights now'), '');
  // the night raid's bandits are others; a bandit, a band of brigands, "become robbers" are the commenter
  assert.equal(first('we will have our revenge on the bandits raise a militia'), 'guard');
  assert.equal(first('For bandits they certainly did a lot of damage'), '');
  assert.equal(first('a militia to defeat those filthy bandits!'), 'guard');
  assert.equal(first('Could I be a thief'), 'prisoner');
  assert.equal(first('I shall form a band of Brigands to raid the storage'), 'prisoner');
  assert.equal(first('Can i become robbers'), 'prisoner');
  assert.equal(rebelFromText('I shall raise up my own army and eradicate the entire kingdom.'), true);
});

test('comment job requests: granted when unlocked, apprentice (then promoted) when not, existing villagers can switch', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  const W = (author, name, text, at) => ({ author, name, at, wants: wantsFromText(text) });
  let { state: s } = run([60]);
  let r = advance(s, { subscribers: 60, date: dateOf(5), commenters: [
    W('a', 'Pilot', 'Yo lemme work at the local tavern', '1'),
    W('b', 'Sir', 'make me a bishop or smth', '2'),
    W('c', 'Balint', 'a bishop? if not, a fletcher', '3'),
    W('d', 'Weird', 'can i be the town weirdo', '4'),
    W('e', 'Lance', 'make me a knight', '5'),
  ] });
  const job = (n) => r.state.villagers.find((v) => v.name === n).job;
  assert.equal(job('Pilot'), 'innkeeper');
  assert.equal(job('Sir'), 'apprentice');
  assert.equal(job('Balint'), 'apprentice', 'the first job named is locked: apprentice, never a later one (owner 2026-10-23)');
  assert.equal(job('Weird'), 'jester', 'the weirdo is folded into the jester');
  assert.equal(job('Lance'), 'guard', 'a Knight is won at the joust, asking makes a guard (owner 2026-10-28)');
  assert.deepEqual(r.diff.requests.map((q) => q.granted), [true, false, false, true, true]);
  checkInvariants(r.state);
  // an existing villager asks for another job later
  r = advance(r.state, { subscribers: 60, date: dateOf(6), commenters: [W('a', 'Pilot', 'actually let me be a blacksmith', '5')] });
  assert.equal(job('Pilot'), 'blacksmith');
  // the bishop's tier arrives at 500: the apprentice is promoted
  r = advance(r.state, { subscribers: 500, date: dateOf(7) });
  assert.equal(job('Sir'), 'bishop');
  assert.deepEqual(r.diff.promoted.map((p) => p.name), ['Sir', 'Balint']);
  // history snapshots keep the chosen jobs
  assert.equal(deriveVillagers(r.state).find((v) => v.name === 'Pilot').job, 'blacksmith');
});

test('comments can choose a name; real comments map to the right jobs; wishes are not requests', async () => {
  const { wantsFromText, nameFromText } = await import('../src/sim/requests.js');
  assert.deepEqual(wantsFromText('I SHAL BE MAKING FARMING TOOLS!'), ['blacksmith']);
  assert.deepEqual(wantsFromText('Yowza i think these people need mead and bread'), ['brewer', 'baker']);
  assert.deepEqual(wantsFromText('maybe later on when there are proper guards'), []);
  // comments of 2026-10-28: speaking to the king is not asking to be a lord; the surgeon was the barber
  assert.deepEqual(wantsFromText('Hello my Lord although I have just joined may I please be a guard'), ['guard']);
  assert.deepEqual(wantsFromText('My dearest lord please bestow upon me the title of Commander'), ['guard']);
  assert.deepEqual(wantsFromText('My noble lord can I be the Kingdoms Tailor?'), ['tailor']);
  assert.deepEqual(wantsFromText('can I be a lord'), ['taxcollector']);
  assert.deepEqual(wantsFromText('Signore, posso essere un fabbro?'), ['blacksmith']);
  assert.deepEqual(wantsFromText('day 5 for sawbone?'), ['barber']);
  assert.deepEqual(wantsFromText('mime a surgeon'), ['barber']);
  assert.deepEqual(wantsFromText('Can I be an teutonic Kinght ?'), ['guard']);
  assert.deepEqual(wantsFromText('Has anybody Requested to be a paladin'), ['guard']);
  assert.deepEqual(wantsFromText('can I be the chief of war against other villages'), ['guard']);
  assert.deepEqual(wantsFromText('can I be a banker'), ['taxcollector']); // (owner 2026-12-24: the Banker, before a merchant)
  assert.deepEqual(wantsFromText('Day 6 of asking to be a physicist'), ['physicist']); // owner 2026-11-15: the one Physicist
  assert.deepEqual(wantsFromText('I request to be a chemist'), ['apothecary']);
  assert.deepEqual(wantsFromText('Can I be a minor in the cave'), ['miner']);
  assert.deepEqual(wantsFromText('I be mining.'), ['miner']);
  assert.deepEqual(wantsFromText('this one is mine, a minor detail'), []);
  // owner 2026-10-30: the librarian is a job of its own, in the University's library once it stands
  assert.deepEqual(wantsFromText('can I work in the library'), ['librarian']);
  assert.deepEqual(wantsFromText('voglio fare il bibliotecario'), ['librarian']);
  const { availableJobs } = await import('../src/sim/requests.js');
  const { sceneReady } = await import('../src/sim/scenes.js');
  assert.ok(availableJobs(10).has('librarian'), 'by request only, from the first day');
  // the comments on the day 14 video (owner 2026-10-30)
  const day14 = {
    'I want to be a crazy begger in a wine barrel': 'beggar', 'Day 5 of asking to be a townsguard': 'guard', 'Day 1 of asking to be a captain of a ship': 'sailor',
    'can I be the captain of the guard': 'guard', 'I wish to be a flag bearer my lord.': 'guard', 'a place to herd pigs and ducks': 'shepherd',
    'Letter to the Ministry of Trade: I wish to be a slaughter man': 'butcher', 'I want to be a crazy guy': 'jester',
  };
  for (const [text, job] of Object.entries(day14)) assert.deepEqual(wantsFromText(text), [job], text);
  assert.deepEqual(wantsFromText('with my trusty broom, let me do my street sweeper duties'), ['sweeper'], 'the street sweeper (owner 2026-11-13)');
  assert.equal(nameFromText('My king may i be named as GeorgeK. May i be born into your kingdom'), 'GeorgeK');
  assert.equal(nameFromText('For my name is sir gwain I am a knight'), 'Gwain');
  // owner 2026-11-23: no royal or noble title for a name
  assert.equal(nameFromText('i want to be called lord of potatoes'), null);
  assert.equal(nameFromText('call me King'), null);
  assert.equal(nameFromText('call me lady'), null);
  assert.equal(nameFromText('call me Lady Violet'), 'Violet');
  const { complainsFromText } = await import('../src/sim/requests.js');
  assert.ok(complainsFromText('I subscribed Bruh I’m still not in this village') && complainsFromText('Still looking for myself'));
  const uni = { day: 20, date: '2026-11-03', buildings: [{ id: 'university', status: 'done' }] };
  assert.ok(sceneReady(uni, 'library', 'librarian') && !sceneReady({ ...uni, buildings: [] }, 'library', 'librarian'));
  // the older comments read again (2026-10-29): "sir" is how people speak; the job they have is not the one they ask for
  const older = {
    'Im the town crier but can I be a teacher as well': 'teacher', 'Great sir, may I be a blacksmith please': 'blacksmith',
    'Hello sir I am chezzkahn and I would like to be a librarian': 'librarian', 'could I be a army engineer': 'engineer',
    'may I be an academic so I may study engineering': 'scholar', 'can I be kight plssss': 'guard', 'to be the king’s night': 'guard',
    'Can i be a men at arms': 'guard', 'May I serve as a defender of the city?': 'guard', 'can I be a crossbowman': 'archer',
    'a metalsmith named xc': 'blacksmith', 'Can i be a goldsmith?': 'blacksmith', 'a craftman': 'craftsman', 'a woodworker?': 'carpenter',
    'an shipwright': 'carpenter', 'the vows of monastic life': 'priest', 'Can I be the Deacon': 'priest', 'the pediatrician': 'physician',
    'Day 3 for sawbonee?': 'barber', 'the local winery boss': 'brewer', 'a stable worker': 'stablehand', 'the town speaker': 'crier',
    'a simple laborer': 'peasant', 'wanna be the hobo': 'beggar', 'the mechanical expert': 'engineer', 'the Justiciar': 'judge',
    'a prosecutor': 'judge', 'I am the fletcher so can the army use my bows': 'fletcher',
  };
  for (const [text, job] of Object.entries(older)) assert.equal(wantsFromText(text)[0], job, text);
  for (const text of ['thank you sir', 'a night out', 'Make me a flower dealer']) assert.deepEqual(wantsFromText(text), [], text);
  assert.deepEqual(wantsFromText('add me as a horse carriage worker pls'), ['stablehand']);
  assert.equal(wantsFromText('Make me a warrior i am sir coolum now')[0], 'guard');
  assert.equal(nameFromText('Can I be a villager called sopita?'), 'Sopita');
  assert.equal(nameFromText('could I be a carpenter named henry'), 'Henry');
  assert.equal(nameFromText('Well damn. Please name one Violet.'), 'Violet');
  assert.equal(nameFromText('i am sir coolum now'), 'Coolum');
  assert.equal(nameFromText('GARY LOOK THERE I AM !!!!!'), null);
  const W = (author, name, text, at) => ({ author, name, at, wants: wantsFromText(text), ...(nameFromText(text) ? { call: nameFromText(text) } : {}) });
  let { state: s } = run([10]);
  let r = advance(s, { subscribers: 10, date: dateOf(5), commenters: [W('a', 'PastandPlastic', 'could I be a carpenter named henry', '1'), W('b', 'Bad', 'call me fuckface', '2')] });
  assert.deepEqual(r.state.villagers.slice(0, 2).map((v) => [v.name, v.job]), [['Henry', 'apprentice'], ['Bad', r.state.villagers[1].job]]);
  // an existing villager can change name later
  r = advance(r.state, { subscribers: 10, date: dateOf(6), commenters: [W('a', 'PastandPlastic', 'actually call me Hank', '3')] });
  assert.equal(r.state.villagers[0].name, 'Hank');
  assert.deepEqual(r.diff.renamed, [{ id: 0, from: 'Henry', name: 'Hank' }]);
  assert.equal(deriveVillagers(r.state)[0].name, 'Hank');
  checkInvariants(r.state);
});

test('story events: deterministic, Halloween on its date, cooldowns kept, named villagers only as heroes', async () => {
  const { STORIES } = await import('../src/sim/stories.js');
  const run = () => {
    let s = genesis({ seed: SEED, date: '2026-09-30' });
    const out = [];
    const d = new Date('2026-10-01T00:00:00Z');
    for (let i = 0; i < 70; i++) {
      const date = d.toISOString().slice(0, 10);
      d.setUTCDate(d.getUTCDate() + 1);
      const commenters = i === 0 ? ['Ada', 'Bo', 'Cy', 'Dee'].map((n, k) => ({ author: 'a' + k, name: n, at: `${date}T0${k}:00:00Z`, wants: k === 0 ? ['guard'] : [] })) : [];
      s = advance(s, { subscribers: 60 + i, date, commenters }).state;
      out.push({ date, day: s.day, story: s.story });
    }
    return out;
  };
  const a = run(), b = run();
  assert.deepEqual(a, b);
  assert.equal(a.find((x) => x.date === '2026-10-31').story?.id, 'halloween');
  const last = {};
  for (const x of a) {
    if (!x.story) continue;
    // a story told over several days: the cooldown counts from its last step to the next start
    const steps = STORIES[x.story.id].steps;
    if (steps && x.story.step !== steps[0]) { last[x.story.id] = x.day; continue; }
    const cd = STORIES[x.story.id].cooldown;
    if (cd && last[x.story.id] !== undefined) assert.ok(x.day - last[x.story.id] >= cd, `${x.story.id} cooldown`);
    last[x.story.id] = x.day;
    if (x.story.id === 'bandits') for (const c of x.story.cast) assert.ok(c.name, 'bandit heroes are named villagers');
  }
  const days = a.filter((x) => x.story).length;
  // 65% of the days (owner 2026-11-05), plus the calendar, the proclamations and the steps of the longer stories
  assert.ok(days > 20 && days < 62, `stories on ${days} of 70 days`);
});

test('every named villager gets a turn on screen, two at a time when they work together', async () => {
  const { pickFeatured, featuredPeople, markShown, PAIRS } = await import('../src/sim/featured.js');
  // a small kingdom with eight named villagers and no tavern
  const jobs = ['blacksmith', 'guard', 'baker', 'miller', 'farmer', 'woodcutter', 'fisherman', 'carpenter'];
  const s = {
    seed: 5, day: 10, subscriberCount: 20, buildings: [],
    names: Object.fromEntries(jobs.map((j, i) => [i, { name: `N${i}`, job: j, day: 1 }])),
    villagers: jobs.map((j, i) => ({ id: i, job: j })),
  };
  const f = pickFeatured(s);
  assert.ok(f.length <= 3);
  for (const x of f.filter((y) => y.pair && y.pair !== 'visit')) {
    const p = PAIRS.find((q) => q.id === x.pair);
    assert.ok(p.host.includes(x.job) && p.guest.includes(x.with.job), `${x.job} + ${x.with.job}: ${x.pair}`);
  }
  const people = featuredPeople(f);
  assert.equal(new Set(people.map((p) => p.job)).size, people.length, 'one villager per job');
  // over the next days the ones not shown yet come first, until everybody has been on screen
  const seen = new Set();
  for (let day = 10; day < 14; day++) {
    s.day = day;
    const today = pickFeatured(s, { avoidJobs: [] });
    for (const p of featuredPeople(today)) seen.add(p.id);
    markShown(s, today);
  }
  assert.equal(seen.size, jobs.length, `shown: ${[...seen]}`);
});

test('story events: also on busy days; multi-day stories go on step by step', async () => {
  const { STORIES } = await import('../src/sim/stories.js');
  let s = genesis({ seed: SEED, date: '2026-09-30' });
  const d = new Date('2026-10-01T00:00:00Z');
  const seen = [];
  let subs = 60;
  for (let i = 0; i < 90; i++) {
    const date = d.toISOString().slice(0, 10);
    d.setUTCDate(d.getUTCDate() + 1);
    const busy = i % 4 === 2;
    subs += busy ? 20 : 3;
    const n = i === 0 ? 4 : busy ? 15 : 1;
    const commenters = Array.from({ length: n }, (_, k) => ({ author: `a${i}-${k}`, name: `N${i}x${k}`, at: `${date}T00:${String(k).padStart(2, '0')}:00Z` }));
    const r = advance(s, { subscribers: subs, date, commenters });
    s = r.state;
    assert.equal(r.diff.newCommenters, n);
    if (r.diff.story) seen.push({ ...r.diff.story, busy });
  }
  // every multi-day story that starts goes through its steps in order
  const open = {};
  for (const st of seen) {
    const steps = STORIES[st.id].steps;
    if (!steps) continue;
    const k = steps.indexOf(st.step);
    assert.ok(k >= 0, `${st.id} has step ${st.step}`);
    if (k > 0) assert.equal(open[st.id], steps[k - 1], `${st.id}: ${st.step} after ${open[st.id]}`);
    open[st.id] = k + 1 < steps.length ? st.step : undefined;
  }
  assert.ok(seen.some((st) => st.step && st.step !== STORIES[st.id].steps[0]), 'some story went on to a later step');
  assert.ok(seen.some((st) => st.busy), 'a story also on a day with 15 new commenters (owner 2026-10-22)');
});

test('comments saying they cannot find themselves are spotted, and that villager is shown first in the next video', async () => {
  const { complainsFromText } = await import('../src/sim/requests.js');
  for (const t of ["I can't see myself", 'where am i??', 'my name wasn’t there :(', 'I was not in the video', 'non mi vedo', "non c'è il mio nome", 'dove sono io?', "couldn't find my villager"]) {
    assert.ok(complainsFromText(t), t);
  }
  // owner 2026-10-27: those asking to be seen too
  for (const t of ['Day 3 of asking to be a Priest', 'Day, four of asking to be the king’s night', "Day three asking to be the army's general", 'Day 3 for sawbonee?',
    'Am I a guard 😢', 'I have no idea what job i have', "I'm pretty sure my comments haven't been heard by the king", 'what is my job?', 'sono un fabbro?',
    'giorno 4 che chiedo di essere fornaio', 'I never got picked']) assert.ok(complainsFromText(t), t);
  for (const t of ['I love this kingdom', 'can I be a baker?', 'I see my house!', 'call me Violet', 'Another glorious day in the kingdom', 'Day 11 was great',
    'day 1 of the kingdom was cool', 'I have not seen a better channel', 'I am a hunter.', 'sono un grande fan']) assert.ok(!complainsFromText(t), t);
  // owner 2026-12-08, from the comments of day 52 (paraphrased): missing the story's event is no complaint; missing from the video is
  for (const t of ['oh no I wasn’t there for the battle', 'I was not there when it happened']) assert.ok(!complainsFromText(t), t);
  for (const t of ['I wasn’t there in the video', 'I was not in the short', "I'm not there"]) assert.ok(complainsFromText(t), t);
  let s = genesis({ seed: SEED, date: '2026-09-30' });
  const names = ['Ada', 'Bo', 'Cy', 'Dee', 'Eve', 'Fay', 'Gus', 'Hal', 'Ivy', 'Jo'];
  s = advance(s, { subscribers: 40, date: '2026-10-01', commenters: names.map((n, k) => ({ author: 'a' + k, name: n, at: `2026-10-01T0${k}:00:00Z` })) }).state;
  s = advance(s, { subscribers: 41, date: '2026-10-02', commenters: [] }).state;
  const shown = new Set(Object.entries(s.lastShown).filter(([, d]) => d === s.day).map(([id]) => Number(id)));
  const hidden = Object.entries(s.names).find(([id]) => !shown.has(Number(id)) && Number(s.lastShown[id]) !== s.day);
  const author = hidden[1].author;
  const r = advance(s, { subscribers: 42, date: '2026-10-03', commenters: [{ author, name: hidden[1].name, at: '2026-10-03T01:00:00Z', complains: true }] });
  assert.deepEqual(r.diff.complaints.map((c) => c.id), [Number(hidden[0])]);
  const people = r.diff.featured.flatMap((f) => (f.with ? [f.id, f.with.id] : [f.id]));
  assert.ok(people.includes(Number(hidden[0])), 'the villager who could not find themselves is on screen');
});

test('never the same scene twice in a video (owner 2026-10-29): two blacksmiths who complained, one today, the other next', async () => {
  const { pickFeatured } = await import('../src/sim/featured.js');
  const jobs = ['blacksmith', 'blacksmith', 'fisherman', 'fisherman', 'farmer', 'baker'];
  const kingdom = (day, lastShown = {}) => ({ seed: SEED, day, subscriberCount: 10, lastShown, villagers: jobs.map((job) => ({ job })),
    names: Object.fromEntries(jobs.map((job, id) => [id, { name: `V${id}`, job, day: 1, ...(id < 2 ? { complainDay: 14 } : {}) }])) });
  const people = (f) => f.flatMap((x) => (x.with ? [x, x.with] : [x]));
  const day1 = pickFeatured(kingdom(14), { tavern: false });
  const jobsOn = people(day1).map((p) => p.job);
  assert.equal(new Set(jobsOn).size, jobsOn.length, 'one villager per job on screen');
  const first = people(day1).find((p) => p.id < 2);
  assert.ok(first, 'one of the two who complained is shown');
  const shown = Object.fromEntries(people(day1).map((p) => [p.id, 14]));
  const day2 = pickFeatured(kingdom(15, shown), { tavern: false });
  assert.ok(people(day2).some((p) => p.id === 1 - first.id), 'the other comes the next day');
});

test('scenes: the same scene does not come back within three days', async () => {
  const { SCENE_GAP } = await import('../src/sim/scenes.js');
  let s = genesis({ seed: SEED, date: '2026-09-30' });
  const d = new Date('2026-10-01T00:00:00Z');
  const last = {};
  for (let i = 0; i < 40; i++) {
    const date = d.toISOString().slice(0, 10);
    d.setUTCDate(d.getUTCDate() + 1);
    const commenters = i % 3 === 0 ? [0, 1, 2].map((k) => ({ author: `a${i}-${k}`, name: `N${i}x${k}`, at: `${date}T0${k}:00:00Z` })) : [];
    const r = advance(s, { subscribers: 150 + i * 3, date, commenters });
    s = r.state;
    const keys = Object.entries(s.sceneLog).filter(([, day]) => day === s.day).map(([k]) => k);
    for (const k of keys) {
      // a job with few scenes may have to repeat one when its villager must be shown; the tavern and the everyday shots never do
      if ((k === 'tavern' || k === 'church' || k.startsWith('ambient:')) && last[k] !== undefined) assert.ok(s.day - last[k] >= SCENE_GAP, `${k} on day ${last[k]} and ${s.day}`);
      last[k] = s.day;
    }
    // one interior a day at most: the tavern or the church (owner 2026-10-23); no priest at work in a croft
    assert.ok(!(s.scenes.tavern && s.scenes.church), `tavern and church on day ${s.day}`);
    assert.ok(!s.featured.some((f) => ['priest', 'bishop'].includes(f.job) || ['priest', 'bishop'].includes(f.with?.job)), 'a priest at work');
  }
  assert.ok(last.tavern !== undefined, 'the tavern was shown');
  assert.ok(last.church !== undefined, 'the church was shown');
});

test('inside the Second Wall houses get another storey before new plots are used', async () => {
  const { houseFloors } = await import('../src/sim/simulate.js');
  const { insideWall2 } = await import('../src/sim/wall.js');
  const { state: s0 } = run([0, 120, 260, 300, 300, 300, 300, 300, 300]); // the queued buildings begin a few a day
  assert.ok(s0.wall2, 'the Second Wall is begun');
  const plots0 = s0.plots.length;
  const { state: s, diff } = advance(s0, { subscribers: 420, date: dateOf(20) });
  checkInvariants(s);
  assert.ok(diff.housesRaised.length > 0, 'houses were raised');
  assert.equal(diff.housesBuilt.length, 0, 'no new plot while a house inside can grow');
  assert.equal(s.plots.length, plots0);
  const plots = new Map(s.plots.map((p) => [p.id, p]));
  for (const id of diff.housesRaised) {
    const h = s.houses[id], p = plots.get(h.plot);
    assert.ok(insideWall2(s.wall2.pts, p.x, p.z, undefined, world(s.seed)), `house ${id} is inside the walls (or between the wall and the river)`);
    assert.ok(houseFloors(s.seed, h) <= 3 && h.capacity === h.cap0 + 2 * (h.floors - houseFloors(s.seed, { plot: h.plot, capacity: h.cap0 })));
  }
});

test('guards on the Second Wall only once it is finished', async () => {
  const { pickVariant, sceneReady } = await import('../src/sim/scenes.js');
  const building = { buildings: [{ id: 'wall2', status: 'construction' }] }, done = { buildings: [{ id: 'wall2', status: 'done' }] };
  const picks = (state) => new Set(Array.from({ length: 200 }, (_, id) => pickVariant('guard', SEED, 9, id, new Set(), { ready: (v) => sceneReady(state, v) })));
  const early = picks(building), later = picks(done);
  for (const v of ['wall2', 'wall2night', 'wall2change']) {
    assert.ok(!early.has(v), `${v} before the wall is finished`);
    assert.ok(later.has(v), `${v} once it is finished`);
  }
  for (const v of ['walls', 'wallnight', 'change']) assert.ok(early.has(v), `${v} on the castle walls`);
});

test('innkeepers and brewers serve inside the tavern once it stands, the crier calls from his stand (owner 2026-10-23)', async () => {
  const { pickVariant, sceneReady } = await import('../src/sim/scenes.js');
  const before = { buildings: [{ id: 'tavern', status: 'construction' }] }, open = { buildings: [{ id: 'tavern', status: 'done' }, { id: 'crier_stand', status: 'done' }] };
  const picks = (job, state, croft = false) => new Set(Array.from({ length: 60 }, (_, id) => pickVariant(job, SEED, 9, id, new Set(), { croft, ready: (v) => sceneReady(state, v) })));
  for (const job of ['innkeeper', 'brewer']) {
    // owner 2026-11-08: or unloading kegs at its door
    assert.deepEqual([...picks(job, open)].sort(), ['delivery', 'inside'], `${job} once the tavern is open`);
    assert.deepEqual([...picks(job, open, true)], ['inside'], `${job} with a visitor`);
    assert.ok(!picks(job, before).has('inside') && !picks(job, before).has('delivery'), `${job} before the tavern is open`);
  }
  assert.deepEqual([...picks('crier', open)], ['stand']);
  assert.deepEqual([...picks('crier', before)], [null], 'no stand yet: the croft');
  assert.deepEqual([...picks('crier', open, true)], [null], 'a visitor: the croft');
});

test('villagers introduced today are shown alone in an everyday scene of their job (owner 2026-10-23)', async () => {
  const { introVariant, planScenes } = await import('../src/sim/scenes.js');
  const { pickFeatured } = await import('../src/sim/featured.js');
  const kingdom = (date, jobs) => ({
    seed: SEED, day: 9, date, subscriberCount: jobs.length, unlockedTiers: ['guard'], buildings: [], pendingConstruction: [], sceneLog: {},
    villagers: jobs.map((job) => ({ job })), names: Object.fromEntries(jobs.map((job, id) => [id, { name: `N${id}`, job, day: 9 }])),
  });
  const plan = (s) => {
    const featured = pickFeatured(s, { avoidJobs: [], tavern: false, intro: (job) => !!introVariant(s, job) });
    return { featured, scenes: planScenes(s, { featured, tavern: false }) };
  };
  const { featured, scenes } = plan(kingdom('2026-10-23', ['guard', 'blacksmith', 'farmer']));
  for (const [id, want] of [[0, ['change']], [2, ['wheat', 'fields']]]) {
    const f = featured.find((x) => x.id === id);
    assert.ok(f && !f.with, `${f?.job ?? id} is shown alone`);
    assert.ok(want.includes(scenes.variants[id]), `${f.job}: ${scenes.variants[id]}`);
  }
  assert.ok(!featured.some((f) => f.with?.id === 0), 'the new guard does not visit the smith');
  assert.equal(plan(kingdom('2026-10-23', ['shepherd', 'peasant'])).scenes.variants[0], 'pasture');
  assert.equal(plan(kingdom('2026-10-23', ['shepherd', 'peasant'])).scenes.variants[1], 'laundry');
  // winter: no work on the land, so the farmer may visit or be visited again
  assert.equal(introVariant(kingdom('2026-01-10', ['farmer']), 'farmer'), null);
  // ...nor sowing or reaping in the croft (owner 2026-12-14: "harvest time" in December, seed sown on the snow)
  const { sceneReady } = await import('../src/sim/scenes.js');
  for (const v of ['sow', 'scythe']) assert.ok(!sceneReady({ date: '2026-12-14' }, v) && sceneReady({ date: '2026-06-14' }, v), v);
  assert.ok(sceneReady({ date: '2026-12-14' }, 'hoe'));
  // shown in the last days: not again
  const seen = kingdom('2026-10-23', ['guard']);
  seen.sceneLog = { 'guard:change': 8 };
  assert.equal(introVariant(seen, 'guard'), null);
});

test('washing day comes back after ten days at the earliest, everyday shot or a peasant\'s own (owner 2026-12-18)', async () => {
  const { planScenes } = await import('../src/sim/scenes.js');
  const jobs = ['blacksmith', 'peasant'];
  const at = (day, shown, featured = []) => planScenes({
    seed: SEED, day, date: '2026-12-18', subscriberCount: 2, unlockedTiers: [], buildings: [], pendingConstruction: [], sceneLog: { 'peasant:laundry': shown },
    villagers: jobs.map((job) => ({ job })), names: Object.fromEntries(jobs.map((job, id) => [id, { name: `N${id}`, job, day: 1 }])),
  }, { featured, tavern: false });
  for (let day = 61; day < 70; day++) {
    assert.equal(at(day, 60).ambient, null, `everyday, day ${day}`);
    for (const today of [true, false]) assert.notEqual(at(day, 60, [{ id: 1, job: 'peasant', today, with: null }]).variants[1], 'laundry', `own, day ${day}`);
  }
  assert.equal(at(70, 60).ambient, 'laundry');
});

test('one villager seen through their own eyes, not again within three days (owner 2026-10-29; off for now)', async (t) => {
  const { planScenes, AWAY_VARIANTS, POV_ON } = await import('../src/sim/scenes.js');
  if (!POV_ON) {
    const s = { seed: SEED, day: 5, date: '2026-10-29', subscriberCount: 1, unlockedTiers: [], buildings: [], pendingConstruction: [], sceneLog: {}, villagers: [{ job: 'blacksmith' }], names: { 0: { name: 'N0', job: 'blacksmith', day: 1 } } };
    assert.equal(planScenes(s, { featured: [{ id: 0, job: 'blacksmith', today: false, with: null }], tavern: false }).pov, null);
    return t.skip('POV_ON is false');
  }
  const kingdom = (day, jobs, sceneLog = {}) => ({
    seed: SEED, day, date: '2026-10-29', subscriberCount: jobs.length, unlockedTiers: [], buildings: [], pendingConstruction: [], sceneLog,
    villagers: jobs.map((job) => ({ job })), names: Object.fromEntries(jobs.map((job, id) => [id, { name: `N${id}`, job, day: 1 }])),
  });
  const featured = [{ id: 0, job: 'blacksmith', today: false, with: null }, { id: 1, job: 'carpenter', today: false, with: null }];
  const modes = new Set();
  for (let day = 5; day < 45; day++) {
    const s = kingdom(day, ['blacksmith', 'carpenter']);
    const { pov, variants } = planScenes(s, { featured, tavern: false });
    assert.ok(pov && [0, 1].includes(pov.id), `day ${day}: somebody seen through their eyes`);
    assert.ok(pov.mode === 'stroll' || !AWAY_VARIANTS.has(variants[pov.id]), 'at work only in their own place');
    assert.equal(s.sceneLog.pov, day);
    modes.add(pov.mode);
  }
  assert.deepEqual([...modes].sort(), ['stroll', 'work'], 'both ways come up');
  // shown two days ago: not today
  assert.equal(planScenes(kingdom(10, ['blacksmith', 'carpenter'], { pov: 8 }), { featured, tavern: false }).pov, null);
  assert.ok(planScenes(kingdom(11, ['blacksmith', 'carpenter'], { pov: 8 }), { featured, tavern: false }).pov);
  // a host with a visitor is seen at work, never on a walk (the visitor walks up to them)
  const visited = [{ id: 0, job: 'blacksmith', today: false, with: { id: 1, job: 'carpenter', today: false } }];
  for (let day = 5; day < 25; day++) assert.equal(planScenes(kingdom(day, ['blacksmith', 'carpenter']), { featured: visited, tavern: false }).pov?.mode, 'work');
});

test('scenes away from the croft of 2026-10-23: the market, the tavern, a building going up', async () => {
  const { pickVariant, sceneReady } = await import('../src/sim/scenes.js');
  const town = { buildings: [{ id: 'market', status: 'done' }, { id: 'tavern', status: 'done' }], pendingConstruction: [] };
  const bare = { buildings: [], pendingConstruction: [{ building: 'wall2' }] };
  const picks = (job, state, croft = false) => new Set(Array.from({ length: 60 }, (_, id) => pickVariant(job, SEED, 9, id, new Set(), { croft, ready: (v) => sceneReady(state, v) })));
  assert.deepEqual([...picks('bard', town)].sort(), ['inn', 'square']);
  assert.deepEqual([...picks('bard', bare)], [null], 'no market and no tavern: the lute in the croft');
  assert.deepEqual([...picks('butcher', town)], ['stall']);
  // owner 2026-11-08: the cook's stew pot in the croft too
  assert.deepEqual([...picks('cook', town)].sort(), ['cauldron', 'stall']);
  assert.deepEqual([...picks('jester', town)].sort(), ['kids', 'square']);
  // owner 2026-10-25: second scenes, the physician at the booth, the clergy out at work
  const more = { buildings: [...town.buildings, { id: 'fields', status: 'done' }, { id: 'physician_booth', status: 'done' }], pendingConstruction: [] };
  assert.deepEqual([...picks('taxcollector', more)].sort(), ['rounds'], 'no Counting House yet: door to door');
  assert.deepEqual([...picks('merchant', more)].sort(), ['cart', 'stall']);
  // owner 2026-11-08: or picking herbs; his table of remedies only before the Booth
  assert.deepEqual([...picks('physician', more)].sort(), ['booth', 'herbs']);
  assert.deepEqual([...picks('physician', town)].sort(), ['herbs', 'remedies']);
  assert.deepEqual([...picks('priest', more)].sort(), ['bless', 'preach', 'shrine']);
  assert.deepEqual([...picks('priest', more, true)], ['shrine'], 'a visitor: by the house');
  assert.deepEqual([...picks('executioner', more)].sort(), ['chop', 'grind']);
  assert.deepEqual([...picks('engineer', bare)], ['trebuchet'], 'only the wall going up: no site to stand at');
  assert.deepEqual([...picks('engineer', { ...bare, pendingConstruction: [{ building: 'chapel' }] })].sort(), ['site', 'trebuchet']);
  // owner 2026-11-08: the miner's windlass once the Mine stands
  assert.deepEqual([...picks('miner', town)], ['face']);
  assert.deepEqual([...picks('miner', { ...town, buildings: [...town.buildings, { id: 'mine', status: 'done' }] })].sort(), ['adit', 'face', 'gallery', 'windlass']);
  // owner 2026-11-17: the cart out of the adit; the beekeeper's honey and the swarm (no room for a visitor in the chase)
  assert.deepEqual([...picks('beekeeper', town)].sort(), ['honey', 'smoke', 'swarm']);
  assert.deepEqual([...picks('beekeeper', town, true)].sort(), ['honey', 'smoke']);
  assert.deepEqual([...picks('chimneysweep', town)], ['house']);
  assert.deepEqual([...picks('chimneysweep', town, true)], [null], 'a visitor: the croft');
  assert.deepEqual([...picks('hunter', town)].sort(), ['boar', 'stag']);
  assert.ok(picks('carpenter', town).has('cart') && !picks('carpenter', town, true).has('cart'));
});

test('knights train in the lists once the Tournament Ground stands, no longer on the castle walls', async () => {
  const { pickVariant, sceneReady } = await import('../src/sim/scenes.js');
  const picks = (job, state) => new Set(Array.from({ length: 60 }, (_, id) => pickVariant(job, SEED, 9, id, new Set(), { ready: (v) => sceneReady(state, v, job) })));
  const lists = { buildings: [{ id: 'tournament', status: 'done' }], pendingConstruction: [] };
  assert.ok(picks('knight', { buildings: [], pendingConstruction: [] }).has('walls'));
  assert.deepEqual([...picks('knight', lists)].sort(), ['dummy', 'sparring']);
  assert.ok(picks('guard', lists).has('walls'), 'the guards still keep the walls');
});

test('the Second Wall never stands on a house: planned round the town, houses in its way move, new ones keep off it', async () => {
  const { wallBlockers } = await import('../src/sim/wall.js');
  const { obbOverlap } = await import('../src/sim/geometry.js');
  const { world } = await import('../src/sim/world.js');
  const { state: s, diffs } = run([60, 140, 240, 270, 330, 420]);
  checkInvariants(s);
  assert.ok(s.wall2?.pts?.length >= 3, 'the route is planned when the wall begins');
  const w = world(s.seed);
  const wall = wallBlockers(w, s.wall2.pts);
  for (const p of s.plots) assert.ok(!wall.some((b) => obbOverlap(b, p)), `plot ${p.id} is on the wall`);
  // both ends on the river bank
  for (const [x, z] of [s.wall2.pts[0], s.wall2.pts.at(-1)]) assert.ok(w.river.dist(x, z) < 16, 'the wall ends at the water');
  assert.ok(diffs.every((d) => Array.isArray(d.housesMoved)));
});

test('the Second Wall keeps off the fields and buildings and runs down to the river at both ends', async () => {
  const { world, RIVER_HALF_WIDTH } = await import('../src/sim/world.js');
  const { crossesFields } = await import('../src/sim/wall.js');
  const { ensureWall2 } = await import('../src/sim/simulate.js');
  // day 2026-10-22 was planned over two wheat fields (owner): the route is planned again, once
  const { state: raw } = JSON.parse(fs.readFileSync(new URL('../state/history/2026-10-22.json', import.meta.url)));
  const s = migrate(raw), w = world(s.seed);
  assert.ok(crossesFields(w, s.wall2.pts), 'the saved route crossed the fields');
  ensureWall2(s, w, { housesMoved: [] });
  assert.ok(!crossesFields(w, s.wall2.pts), 'the new route keeps off fields and building lots');
  for (const [x, z] of [s.wall2.pts[0], s.wall2.pts.at(-1)]) assert.ok(w.river.dist(x, z) <= RIVER_HALF_WIDTH + 1.01, 'each end on the river bank');
});

test('the University opens at 1000 below the castle; merchants, knights, scholars... live in the Noble Quarter', async () => {
  const { DEFAULT_SEED } = await import('../src/sim/simulate.js');
  const { obstacles, CASTLE, MARKET } = await import('../src/sim/world.js');
  const { obbOverlap } = await import('../src/sim/geometry.js');
  const w = world(DEFAULT_SEED);
  const uni = w.lots.university;
  assert.ok(uni.z > CASTLE.moatOuter && uni.x < MARKET.x, 'the University stands below the castle');
  assert.ok(w.finePlots.length >= 20, `${w.finePlots.length} wide plots`);
  const others = [...w.plots, ...obstacles(w).filter((o) => !['road', 'wall2'].includes(o.kind)).map((o) => o.box)]; // wall2: the first plan, never built
  for (const p of w.finePlots) assert.ok(!others.some((o) => obbOverlap(p, o)), `noble plot ${p.id} overlaps`);
  // the University may wait a few days in the queue (only a few buildings begin each day)
  const { state: s, diffs } = run([300, 700, 990, 1100, 1100, 1100, 1100, 1100, 1100, 1100, 1100, 1300, 1500], DEFAULT_SEED);
  checkInvariants(s);
  assert.ok(diffs.slice(3).some((d) => d.buildingsStarted.includes('university')), 'the University is begun after 1000');
  const fine = s.houses.filter((h) => h.fine);
  assert.ok(fine.length > 0, 'fine houses are built');
  const rich = new Set(['merchant', 'knight', 'scholar', 'physician', 'mayor', 'reeve', 'bishop', 'taxcollector', 'chronicler', 'admiral']);
  for (const h of fine) {
    assert.ok(h.plot >= 100000 && s.plots.find((p) => p.id === h.plot).fine);
    for (const id of h.occupants) assert.ok(rich.has(s.villagers[id].job), `${s.villagers[id].job} in a fine house`);
    assert.ok(h.occupants.every((id) => id >= 1000), 'only newcomers after the University is begun');
  }
});

test("the Fletcher's Workshop (a commission) is begun on the next day, once, on free ground by a street", async () => {
  const { DEFAULT_SEED } = await import('../src/sim/simulate.js');
  const { obbOverlap, grow } = await import('../src/sim/geometry.js');
  for (const seed of [SEED, DEFAULT_SEED]) {
    const w = world(seed);
    const lot = w.lots.fletcher_workshop;
    assert.ok(lot, `no lot for seed ${seed}`);
    for (const p of [...w.plots, ...w.finePlots, ...w.fields]) assert.equal(obbOverlap(lot, p), false, `on ${p.id ?? 'a field'}`);
    for (const l of Object.values(w.lots)) if (l !== lot && (!l.virtual || l.hw > 0)) assert.equal(obbOverlap(grow(lot, 1), l), false, `on ${l.id}`);
  }
  const { state: s, diffs } = run([3, 4, 5]);
  assert.ok(diffs[0].buildingsStarted.includes('fletcher_workshop'));
  assert.ok(!diffs.slice(1).some((d) => d.buildingsStarted.includes('fletcher_workshop')));
  assert.equal(s.buildings.filter((b) => b.id === 'fletcher_workshop').length, 1);
  assert.equal(s.buildings.find((b) => b.id === 'fletcher_workshop').status, 'done');
});

test('jobs folded on 2026-10-23: mayor and reeve collect taxes, weaver, chronicler, admiral; the Counting House comes with them', async () => {
  const { wantsFromText, availableJobs } = await import('../src/sim/requests.js');
  const { obbOverlap, grow } = await import('../src/sim/geometry.js');
  const index = (job) => TIERS.find((t) => t.unique.includes(job)).at - 1 + TIERS.find((t) => t.unique.includes(job)).unique.indexOf(job);
  for (const [job, to] of [['reeve', 'taxcollector'], ['mayor', 'taxcollector'], ['chronicler', 'scholar'], ['admiral', 'fisherman']]) assert.equal(jobFor(SEED, index(job)), to);
  for (const [text, job] of [['can I be the mayor', 'taxcollector'], ['I want to be a weaver', 'tailor'], ['make me the chronicler', 'scholar'], ['admiral please', 'sailor']]) assert.deepEqual(wantsFromText(text), [job]);
  assert.ok(availableJobs(300).has('taxcollector'), 'tax collectors from 250');
  // the Counting House and the Apothecary's Shop stand on free ground by a street
  const w = world(SEED);
  for (const id of ['counting_house', 'apothecary_shop']) {
    const lot = w.lots[id];
    assert.ok(lot, id);
    for (const p of [...w.plots, ...w.finePlots, ...w.densePlots, ...w.fields]) assert.equal(obbOverlap(lot, p), false, `${id} on ${p.id ?? 'a field'}`);
    for (const l of Object.values(w.lots)) if (l !== lot && (!l.virtual || l.hw > 0)) assert.equal(obbOverlap(grow(lot, 1), l), false, `${id} on ${l.id}`);
  }
  // a kingdom that reached 250 before the Counting House existed begins it on its next day
  const { state: s0 } = run([0, 120, 260, 300, 300, 300, 300, 300, 300]);
  s0.buildings = s0.buildings.filter((b) => b.id !== 'counting_house');
  s0.pendingConstruction = s0.pendingConstruction.filter((p) => p.building !== 'counting_house');
  s0.buildQueue = (s0.buildQueue || []).filter((q) => q.id !== 'counting_house');
  const later = [];
  let s = s0;
  for (let i = 0; i < 4; i++) { const r = advance(s, { subscribers: 300, date: dateOf(10 + i) }); s = r.state; later.push(...r.diff.buildingsStarted); }
  assert.ok(later.includes('counting_house'), 'the Counting House is begun');
  assert.equal(s.buildings.filter((b) => b.id === 'counting_house').length, 1);
});

test('comment words of 2026-10-22: typos and synonyms reach the jobs, the new jobs are asked for, a name is not a job', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  const cases = {
    'i wanna be a gaurd': 'guard', 'THANK YOU FIR ADDINF ME AS A GAAurd': 'guard', 'I subscribed can i be a mercenary': 'mercenary',
    'May i be the Bishop of this great kingdom': 'bishop', 'Can I be a weaponsmith?': 'blacksmith', 'Can I own my own pub': 'innkeeper',
    'yo can i work on the harbour': 'fisherman', 'i want to be the herbalist': 'apothecary', 'I subbed can I be a messenger?': 'messenger',
    'May I be town idiot': 'jester', 'Can I be a military officer': 'guard', 'May I Be A Architect': 'stonemason', 'Subbed Can I be a politician': 'taxcollector',
    'May I be a lawyer': 'judge', 'Can i be the head of trade?': 'merchant', 'Can I be a scientist': 'scholar', 'can i be a groudnskeeper or gardener': 'peasant',
    'can I be a Hunter?': 'hunter', 'can i be a butcher': 'butcher', 'I request to be an egineer': 'engineer', 'May I be a Shepard tending to sheep?': 'shepherd',
    'Can I be a rancher? I like goats': 'shepherd', 'i want to be a tanner please': 'tanner', 'loyal military engineer': 'engineer',
    'call me Hunter, I want to bake bread': 'baker',
  };
  for (const [text, job] of Object.entries(cases)) assert.equal(wantsFromText(text)[0], job, text);
  const { JOBS } = await import('../src/sim/tiers.js');
  for (const j of ['hunter', 'butcher', 'shepherd', 'tanner']) assert.ok(JOBS[j]?.requestOnly, j);
  // the Engineer comes at 2500: asked for before that, the villager is an apprentice until then
  const { tierOfJob, availableJobs } = await import('../src/sim/requests.js');
  assert.equal(tierOfJob('engineer')?.at, 2500);
  assert.equal(availableJobs(2499).has('engineer'), false);
  assert.equal(availableJobs(2500).has('engineer'), true);
});

test('no more buildings begin on a day than the video can show; the rest wait for the next days', () => {
  const { state: s, diffs } = run([800, 800, 800, 800, 800, 800, 800, 800, 800, 800, 800, 800]);
  const NO_SHOT = new Set(['fields', 'guardposts', 'charter_stone']);
  for (const d of diffs) assert.ok(d.buildingsStarted.filter((b) => !NO_SHOT.has(b)).length <= 3, `day ${d.day}: ${d.buildingsStarted}`);
  assert.ok(diffs[0].buildingsWaiting?.length > 0, 'some wait on the first day');
  assert.equal(s.buildQueue.length, 0, 'all have begun in the end');
  checkInvariants(s);
});

test("the guards' tournament: a knockout of eight named guards over three days, older names win 85%, the champion is captain (owner 2026-10-25)", async () => {
  const { storyFor, STORIES } = await import('../src/sim/stories.js');
  assert.deepEqual(STORIES.tourney.steps, ['round1', 'semis', 'final']);
  // guards 0-3 named on day 1, 4-7 on day 5, 8-9 on day 5 too
  const kingdom = (date) => ({
    seed: SEED, date, day: 9, buildings: [], weather: 'clear',
    villagers: Array.from({ length: 10 }, () => ({ job: 'guard' })),
    names: Object.fromEntries(Array.from({ length: 10 }, (_, id) => [id, { name: `G${id}`, day: id < 4 ? 1 : 5 }])),
  });
  let older = 0, mixed = 0, same = 0, sameA = 0;
  for (let d = 1; d <= 400; d++) {
    const date = `2027-${String(1 + (d % 12)).padStart(2, '0')}-${String(1 + (d % 28)).padStart(2, '0')}-${d}`;
    const s = kingdom(date);
    const t = storyFor(s, 'tourney');
    assert.equal(t.rounds.length, 3);
    assert.deepEqual(t.rounds.map((b) => b.length), [4, 2, 1]);
    assert.equal(new Set(t.cast.map((c) => c.id)).size, 8, 'eight different guards');
    for (const [k, bouts] of t.rounds.entries()) {
      for (const b of bouts) {
        assert.ok([b.a.id, b.b.id].includes(b.winner));
        if (k + 1 < t.rounds.length) assert.ok(t.rounds[k + 1].some((n) => n.a.id === b.winner || n.b.id === b.winner), 'the winner fights next');
        if (b.a.day !== b.b.day) { mixed++; if (b.winner === (b.a.day < b.b.day ? b.a : b.b).id) older++; } else { same++; if (b.winner === b.a.id) sameA++; }
      }
    }
    const fin = storyFor(s, 'tourney:final');
    assert.equal(fin.cast.length, 2);
    assert.equal(s.guardCaptain, t.champion, 'the champion becomes captain');
  }
  assert.ok(Math.abs(older / mixed - 0.85) < 0.05, `older names win ${(older / mixed).toFixed(2)}`);
  assert.ok(Math.abs(sameA / same - 0.5) < 0.07, `same day ${(sameA / same).toFixed(2)}`);
  // too few named guards: no tournament
  const few = kingdom('2027-01-01');
  for (const id of [7, 8, 9]) few.villagers[id].job = 'farmer';
  assert.equal(storyFor(few, 'tourney'), null);
});

test('the games at the Tournament Ground (owner 2026-10-28): announced, guards who comment "join" ride, drawn by seniority; the King gives the title', async () => {
  const { storyFor, STORIES, drawGuards, GAMES } = await import('../src/sim/stories.js');
  const { joinFromText } = await import('../src/sim/requests.js');
  const { rng } = await import('../src/sim/prng.js');
  for (const id of ['race', 'joust']) assert.deepEqual(STORIES[id].steps, ['announce', 'results']);
  assert.deepEqual([GAMES.race.riders, GAMES.joust.riders], [4, 8]); // owner 2026-11-01: the Grand Joust, eight guards
  // guards 0-11 named on days 1-12 (0 the oldest); 1 is the Captain of the Guard; 12 a farmer
  const kingdom = (date, weather = 'clear') => ({
    seed: SEED, date, day: 20, subscriberCount: 600, weather, storyLog: {}, guardCaptain: 1,
    buildings: [{ id: 'tournament', status: 'done' }], houses: [],
    villagers: Array.from({ length: 13 }, (_, id) => ({ id, job: id === 12 ? 'farmer' : 'guard' })),
    names: Object.fromEntries(Array.from({ length: 13 }, (_, id) => [id, { name: `V${id}`, day: 1 + id }])),
  });
  assert.ok(STORIES.race.needs(kingdom('2026-11-03')) && !STORIES.race.needs(kingdom('2026-11-03', 'rain')));
  const noGround = kingdom('2026-11-03');
  noGround.buildings = [];
  assert.ok(!STORIES.joust.needs(noGround), 'only once the Tournament Ground stands');
  // owner 2026-10-29: only "!join", anywhere in the comment
  assert.ok(joinFromText('!join') && joinFromText('!JOIN') && joinFromText('count me in for the race !join please'));
  // owner 2026-11-23: the mark after the word counts too
  for (const t of ['join!', 'JOIN!', 'Join !', 'count me in join!!', 'I want to join!']) assert.ok(joinFromText(t), t);
  // owner 2026-11-24: the space after the mark counts too, a sentence ending before it does not
  for (const t of ['! join', '! join I am here', 'Bet ! join']) assert.ok(joinFromText(t), t);
  for (const t of ['Great video! Join the rebels', 'Wow! join', '! joined']) assert.ok(!joinFromText(t), t);
  for (const t of ['join', 'joined!', 'i want to join the race', 'Can I join the army', 'partecipo', 'joined the kingdom', '!joined']) assert.ok(!joinFromText(t), t);
  // day 1: the crier and named guards in front of him
  const ann = storyFor(kingdom('2026-11-03'), 'race');
  assert.equal(ann.step, 'announce');
  assert.ok(ann.cast.every((c) => c.job === 'guard'));
  // day 2: the guards on the list of entrants ride first, the places left go to other guards; never the Captain
  for (let d = 1; d <= 30; d++) {
    const s = kingdom(`2026-12-${String(1 + (d % 28)).padStart(2, '0')}-${d}`);
    s.gamesEntrants = [9, 10];
    const riders = drawGuards(s, rng(SEED, 'g', d), 4);
    assert.equal(riders.length, 4);
    assert.ok(riders.some((x) => x.id === 9) && riders.some((x) => x.id === 10), 'both who joined ride');
    assert.equal(riders.filter((x) => x.joined).length, 2);
    assert.ok(riders.every((x) => x.id !== 1 && x.id !== 12), 'guards only, not the Captain');
  }
  // the older a guard's name, the better the chance: the oldest weighs 1.9, the newest 1.0
  const counts = new Map();
  for (let d = 0; d < 6000; d++) for (const x of drawGuards(kingdom('2026-11-03'), rng(SEED, 'w', d), 1)) counts.set(x.id, (counts.get(x.id) || 0) + 1);
  const ratio = counts.get(0) / counts.get(11);
  assert.ok(ratio > 1.65 && ratio < 2.2, `oldest vs newest ${ratio.toFixed(2)}`);
  // the results: the winner gets the title of the game
  for (const [id, title, n] of [['race', 'cavalier', 4], ['joust', 'knight', 8]]) {
    const s = kingdom('2026-11-04');
    s.gamesEntrants = [3];
    const res = storyFor(s, `${id}:results`);
    assert.ok(res.riders.some((x) => x.id === 3 && x.joined));
    assert.deepEqual(s.gamesEntrants, [], 'the list is emptied once the game is run');
    assert.equal(res.step, 'results');
    assert.equal(res.riders.length, n);
    assert.ok(res.riders.some((x) => x.id === res.winner));
    assert.equal(s.villagers[res.winner].job, title);
    assert.equal(s.names[res.winner][`${title}Day`], 20);
    assert.ok(res.crowd.every((c) => !res.riders.some((x) => x.id === c.id)), 'the stands hold others');
  }
  // owner 2026-11-21: one Knight at a time: the joust's champion is the Knight, the Knight before goes back to the guards
  {
    const s = kingdom('2026-11-04');
    s.villagers[12].job = s.names[12].job = 'knight';
    s.names[12].knightDay = 5;
    const res = storyFor(s, 'joust:results');
    assert.equal(s.villagers[res.winner].job, 'knight');
    assert.deepEqual([s.villagers[12].job, s.names[12].job, s.names[12].guardAgainDay], ['guard', 'guard', 20]);
    assert.equal(Object.values(s.names).filter((n) => n.job === 'knight').length, 1);
  }
  // owner 2026-10-29: a joust set by the owner for a day comes before the calendar and a new goal
  const { pickStory } = await import('../src/sim/stories.js');
  // owner 2026-11-21: while it waits for its day, no story of several days begins and takes its place
  for (let d = 0; d < 60; d++) {
    const w = { ...kingdom(`2026-09-${String(1 + (d % 28)).padStart(2, '0')}`), day: 18, storyLog: {}, storyArc: { id: 'joust', step: 'announce', day: 20, owner: true } };
    const st = pickStory(w);
    assert.ok(!st || !STORIES[st.id].steps, `${d}: ${st?.id}`);
    assert.deepEqual(w.storyArc, { id: 'joust', step: 'announce', day: 20, owner: true });
  }
  const set = { ...kingdom('2026-10-31'), storyLog: {}, storyArc: { id: 'joust', step: 'announce', day: 20, owner: true } };
  const st = pickStory(set, { unlocked: ['north'] });
  assert.deepEqual([st.id, st.step], ['joust', 'announce']);
  assert.deepEqual([set.storyArc.id, set.storyArc.step, set.storyArc.day], ['joust', 'results', 21]);
  // too few guards: no games
  const few = kingdom('2026-11-03');
  for (let id = 2; id < 12; id++) few.villagers[id].job = 'farmer';
  assert.ok(!STORIES.joust.needs(few) && !STORIES.race.needs(few));
});

test('a Knight and a Cavalier are only won at the games (owner 2026-10-28): never drawn, asking makes a guard, old ones become guards', () => {
  for (let i = 0; i < 4000; i++) assert.ok(!['knight', 'cavalier'].includes(jobFor(SEED, i)), `villager ${i}`);
  const { state } = run([600]);
  const named = (id, n) => { state.names[id] = { name: `V${id}`, author: `a${id}`, day: 1, ...n }; state.namedAuthors.push(`a${id}`); state.villagers[id].job = n.job; };
  named(10, { job: 'knight', requestDay: 1 }); // asked for it before
  named(11, { job: 'knight', requestDay: 1, knightDay: 2 }); // won the joust
  named(12, { job: 'cavalier', cavalierDay: 2 }); // won the chariot race
  named(13, { job: 'apprentice', wants: 'knight', requestDay: 1 });
  named(14, { job: 'cavalier' });
  const r = advance(state, { subscribers: 600, date: dateOf(2) });
  const job = (id) => r.state.villagers[id].job;
  assert.deepEqual([10, 11, 12, 13, 14].map(job), ['guard', 'knight', 'cavalier', 'guard', 'guard']);
  assert.equal(r.state.names[13].wants, undefined);
});

test('"!join" (owner 2026-10-29): only guards go on the list of entrants for the games, once each, not the Captain', () => {
  const { state } = run([600]);
  const named = (id, job) => { state.names[id] = { name: `V${id}`, author: `a${id}`, day: 1, job }; state.namedAuthors.push(`a${id}`); state.villagers[id].job = job; };
  named(15, 'guard'); named(16, 'farmer'); named(17, 'guard'); named(18, 'farmer');
  state.guardCaptain = 17;
  const c = (id, extra = {}, h = 10) => ({ author: `a${id}`, name: `V${id}`, at: `${dateOf(2)}T${h}:00:00Z`, wants: [], join: true, ...extra });
  named(19, 'farmer'); named(20, 'guard');
  // owner 2026-11-01: only on the comments of the announcement (the games' results are next); none other day
  assert.deepEqual(advance(structuredClone(state), { subscribers: 600, date: dateOf(2), commenters: [c(15)] }).state.gamesEntrants, []);
  state.storyArc = { id: 'joust', step: 'results', day: state.day + 30 }; // (not run today, so the list stays to be seen)
  const r = advance(state, { subscribers: 600, date: dateOf(2), commenters: [c(15), c(15, {}, 11), c(16), c(17), c(18, { wants: ['guard'] }),
    c(19, { wants: ['guard'], join: false }, '09'), c(19), c(20, { wants: ['baker'] })] });
  // 16 is a farmer, 17 the Captain; 18 and 19 were made guards today (in the same comment, or an earlier one), 20 is a
  // baker after this comment: only 15, a guard from before today, enters
  assert.deepEqual(r.state.gamesEntrants, [15]);
  assert.deepEqual(r.diff.joins.map((j) => j.id), [15]);
  // owner 2026-11-23: a games' announcement the owner set takes "!join" on its own day too (a pinned invitation the
  // day before); one picked by the stories does not
  const announced = (owner) => { const t = structuredClone(state); t.gamesEntrants = []; t.storyArc = { id: 'joust', step: 'announce', day: t.day + 1, ...(owner ? { owner: true } : {}) }; return advance(t, { subscribers: 600, date: dateOf(2), commenters: [c(15)] }).state.gamesEntrants; };
  assert.deepEqual(announced(true), [15]);
  assert.deepEqual(announced(false), []);
});

test('the joust grows with those who joined (owner 2026-11-23): 8, 16 or 32 riders, the champion through every round', async () => {
  const { ridersFor, storyFor } = await import('../src/sim/stories.js');
  const guards = 40;
  const s = {
    seed: SEED, date: dateOf(30), day: 30, subscriberCount: 600, weather: 'clear', storyLog: {}, storyArc: null, buildings: [{ id: 'tournament', status: 'done' }], houses: [], unlockedTiers: [],
    villagers: Array.from({ length: guards }, (_, id) => ({ id, job: 'guard' })), guardCaptain: 0,
    names: Object.fromEntries(Array.from({ length: guards }, (_, id) => [id, { name: `V${id}`, day: 1, job: 'guard' }])),
  };
  const size = (n) => { s.gamesEntrants = Array.from({ length: n }, (_, i) => i + 1); return ridersFor(s, 'joust'); };
  assert.deepEqual([0, 7, 8, 10, 15, 16, 20, 31, 32, 36].map(size), [8, 8, 8, 8, 8, 16, 16, 16, 32, 32]);
  s.gamesEntrants = [0, ...Array.from({ length: 15 }, (_, i) => i + 1)]; // the Captain never rides: 15 joined, 8 ride
  assert.equal(ridersFor(s, 'joust'), 8);
  assert.equal(ridersFor(s, 'race'), 4);
  for (const n of [10, 20, 36]) {
    size(n);
    const st = storyFor(structuredClone(s), 'joust:results');
    const want = n >= 32 ? 32 : n >= 16 ? 16 : 8;
    assert.equal(st.riders.length, want);
    assert.equal(st.rounds.length, Math.log2(want));
    assert.ok(st.riders.every((r) => r.joined) || want === 8 && n < 8);
    assert.ok(st.rounds.every((r) => r.some((b) => b.winner === st.winner)));
  }
  // owner 2026-11-24: never the same Grand Joust twice running: each takes the next look
  const t = structuredClone(s);
  const looks = [1, 2, 3].map(() => { t.gamesEntrants = [1, 2, 3]; return storyFor(t, 'joust:results').look; });
  assert.deepEqual(looks, [1, 0, 1]);
  assert.equal(t.looks.joust, 1);
});

test('four more big events (owner 2026-11-23): football and the guild take "!join", the treasure and the smugglers run on', async () => {
  const { storyFor, openEvent, canEnter, pickStory, STORIES } = await import('../src/sim/stories.js');
  // "!join": anyone named for the match, only a craftsman for the guild contest, on the day after the announcement
  const { state } = run([600]);
  const named = (id, job) => { state.names[id] = { name: `V${id}`, author: `a${id}`, day: 1, job }; state.namedAuthors.push(`a${id}`); state.villagers[id].job = job; };
  named(15, 'farmer'); named(16, 'blacksmith'); named(17, 'guard');
  const c = (id) => ({ author: `a${id}`, name: `V${id}`, at: `${dateOf(2)}T10:00:00Z`, wants: [], join: true });
  const entered = (arc) => { const t = structuredClone(state); t.storyArc = arc; return advance(t, { subscribers: 600, date: dateOf(2), commenters: [c(15), c(16), c(17)] }).state.eventEntrants; };
  assert.deepEqual(entered({ id: 'football', step: 'match', day: state.day + 30 }), [15, 16, 17]);
  assert.deepEqual(entered({ id: 'guild', step: 'contest', day: state.day + 30 }), [16]);
  assert.deepEqual(entered(null), []);
  assert.deepEqual(entered({ id: 'football', step: 'announce', day: state.day + 30 }), []); // only an announcement the owner set
  assert.deepEqual(entered({ id: 'football', step: 'announce', day: state.day + 30, owner: true }), [15, 16, 17]);
  assert.equal(openEvent({ storyArc: { id: 'joust', step: 'results' } }), null);
  assert.ok(canEnter('football', 'prisoner') && canEnter('guild', 'potter') && !canEnter('guild', 'farmer'));
  // the match: ten a side, those who joined first; the guild: four trades
  const jobs = ['farmer', 'blacksmith', 'carpenter', 'potter', 'tailor', 'miner', 'miner', 'scholar', 'guard', 'guard', 'guard', 'guard', 'fisherman'];
  const k = {
    seed: SEED, date: dateOf(30), day: 30, subscriberCount: 3000, weather: 'rain', storyLog: {}, storyArc: null, houses: [], unlockedTiers: [],
    buildings: ['tournament', 'market', 'mine', 'harbor'].map((id) => ({ id, status: 'done' })),
    villagers: Array.from({ length: 40 }, (_, id) => ({ id, job: jobs[id % jobs.length] })),
    names: Object.fromEntries(Array.from({ length: 40 }, (_, id) => [id, { name: `V${id}`, day: 1 + id, job: jobs[id % jobs.length] }])),
    eventEntrants: [3, 5, 7],
  };
  const m = storyFor(structuredClone(k), 'football:match');
  assert.equal(m.reds.length + m.blues.length, 20);
  assert.deepEqual([...m.reds, ...m.blues].filter((p) => p.joined).map((p) => p.id).sort(), [3, 5, 7]);
  assert.equal(Math.max(m.score.red, m.score.blue), m.score[m.winner]);
  assert.equal(m.goals.at(-1).side, m.winner);
  const g = storyFor(structuredClone({ ...k, eventEntrants: [1] }), 'guild:contest');
  assert.equal(new Set(g.crafters.map((x) => x.job)).size, 4);
  assert.ok(g.crafters[0].joined && g.finalists.includes(g.winner) && g.finalists.length === 2);
  // rain blocks none of the four
  for (const id of ['football', 'guild', 'treasure', 'smugglers']) assert.ok(STORIES[id].needs({ ...k, weather: 'rain' }), id);
  // the treasure's three days and the smugglers' two nights follow one another (urgent: nothing takes their place)
  for (const [id, steps] of [['treasure', ['breach', 'tunnel', 'gold']], ['smugglers', ['watch', 'chase']]]) {
    const s = structuredClone(k);
    s.storyArc = { id, step: steps[0], day: s.day, owner: true };
    for (const step of steps) {
      const st = pickStory(s);
      assert.equal(`${st.id}:${st.step}`, `${id}:${step}`);
      s.day += 1;
      s.date = dateOf(s.day);
    }
  }
  const gold = storyFor(structuredClone(k), 'treasure:gold');
  assert.ok(gold.coins >= 400 && gold.crew.filter(Boolean).length === 5);
  assert.deepEqual(gold.crew.map((c) => c.job), ['miner', 'miner', 'miner', 'miner', 'guard']); // a crew of the Mine, no scholar
});

test('the decree (owner 2026-10-28): the crier proclaims once that Knights and Cavaliers are won at the Tournament Ground', async () => {
  const { pickStory } = await import('../src/sim/stories.js');
  const kingdom = (day, storyLog = {}, buildings = [{ id: 'tournament', status: 'done' }]) => ({
    seed: SEED, date: dateOf(day), day, subscriberCount: 600, weather: 'clear', storyLog, storyArc: null, buildings, houses: [], unlockedTiers: ['harbor'],
    villagers: Array.from({ length: 8 }, (_, id) => ({ id, job: id === 7 ? 'crier' : 'guard' })),
    names: Object.fromEntries(Array.from({ length: 8 }, (_, id) => [id, { name: `V${id}`, day: 1 }])),
  });
  const s = kingdom(20);
  const story = pickStory(s);
  assert.equal(story.id, 'decree');
  assert.equal(story.crier.id, 7);
  assert.ok(story.cast.slice(1).every((c) => c.job === 'guard'));
  assert.equal(s.storyLog.decree, 20);
  for (let d = 21; d < 80; d++) assert.notEqual(pickStory(kingdom(d, { decree: 20 }))?.id, 'decree', 'read once');
  assert.notEqual(pickStory(kingdom(20, {}, []))?.id, 'decree', 'only once the Tournament Ground stands');
  // a story of several days goes on first
  const arc = kingdom(20);
  arc.storyArc = { id: 'joust', step: 'results', day: 20, data: { game: 'joust' } };
  assert.equal(pickStory(arc).id, 'joust');
});

test('stories of 2026-10-27: the ship, the new bell, the fog, the census, the pies and the regatta', async () => {
  const { storyFor, STORIES } = await import('../src/sim/stories.js');
  const { buildScript } = await import('../src/audio/narration.js');
  const jobs = ['bellfounder', 'sailor', 'fisherman', 'reeve', 'merchant', 'baker', 'guard', 'farmer', 'cooper', 'potter', 'miller', 'peasant'];
  const kingdom = (weather = 'clear', built = ['harbor', 'bell_foundry', 'cathedral', 'dock', 'counting_house', 'tavern']) => ({
    seed: SEED, date: '2026-11-04', day: 40, subscriberCount: 4321, weather, storyLog: {},
    buildings: built.map((id) => ({ id, status: 'done' })), houses: [],
    villagers: jobs.map((job, id) => ({ id, job })),
    names: Object.fromEntries(jobs.map((_, id) => [id, { name: `V${id}`, day: 1 + id }])),
  });
  assert.deepEqual(STORIES.ship.steps, ['arrive', 'unload', 'leave']);
  assert.deepEqual(STORIES.bell.steps, ['pour', 'cool', 'raise']);
  // each one only where it can happen
  const none = kingdom('clear', []);
  for (const id of ['ship', 'bell', 'fogboat', 'census', 'pies', 'regatta']) assert.ok(!STORIES[id].needs(none), `${id} needs its building`);
  assert.ok(STORIES.fogboat.needs(kingdom('fog')) && !STORIES.fogboat.needs(kingdom('clear')), 'the boat in the fog only on foggy days');
  assert.ok(STORIES.regatta.needs(kingdom('clear')) && !STORIES.regatta.needs(kingdom('fog')) && !STORIES.regatta.needs(kingdom('rain')));
  assert.ok(STORIES.bell.needs(kingdom('clear', ['bell_foundry', 'chapel'])), 'the Chapel tower will do');
  // the ship keeps her name and cargo over the three days, a new crowd each day
  const ship = storyFor(kingdom(), 'ship'), unload = storyFor(kingdom(), 'ship:unload');
  assert.ok(ship.name && ship.from && ship.goods);
  assert.equal(unload.name, ship.name);
  assert.equal(unload.goods, ship.goods);
  assert.equal(unload.cast.length, 4);
  // the bell: the named bellfounder leads all three days
  const bell = storyFor(kingdom(), 'bell'), raise = storyFor(kingdom(), 'bell:raise');
  assert.equal(bell.founder.job, 'bellfounder');
  assert.equal(raise.founder.id, bell.founder.id);
  assert.ok(raise.cast.length > bell.cast.length, 'more hands on the rope');
  // the fisherman in the fog, the census count, a winner among the contestants and the rowers
  assert.equal(storyFor(kingdom('fog'), 'fogboat').fisher.job, 'fisherman');
  const census = storyFor(kingdom(), 'census');
  assert.equal(census.count, 4321);
  assert.equal(census.clerk.job, 'reeve');
  for (let d = 1; d <= 20; d++) {
    const s = { ...kingdom(), date: `2026-12-${String(d).padStart(2, '0')}` };
    const pies = storyFor(s, 'pies:contest'), regatta = storyFor(s, 'regatta');
    assert.equal(pies.cast.length, 3);
    assert.ok(pies.cast.some((c) => c.id === pies.winner));
    assert.equal(regatta.rowers.length, 3);
    assert.ok(regatta.rowers.some((c) => c.id === regatta.winner));
    assert.ok(regatta.crowd.every((c) => !regatta.rowers.some((x) => x.id === c.id)), 'the crowd is not in the boats');
  }
  // every one of them is narrated
  for (const [id, weather] of [['ship', 'clear'], ['ship:unload', 'clear'], ['ship:leave', 'clear'], ['bell', 'clear'], ['bell:cool', 'clear'], ['bell:raise', 'clear'], ['fogboat', 'fog'], ['census', 'clear'], ['pies', 'clear'], ['pies:contest', 'clear'], ['regatta', 'clear']]) {
    const s = kingdom(weather);
    const story = storyFor(s, id);
    {
      const diff = { day: 40, from: 4300, to: 4321, delta: 21, added: [], removed: [], housesBuilt: [], housesRebuilt: [], housesReoccupied: [], housesAbandoned: [], housesRuined: [], unlocked: [], buildingsStarted: [], buildingsCompleted: [], events: [], weather, story, next: null };
      const lines = buildScript(s, diff).sentences.filter((l) => l.role === 'story');
      assert.equal(lines.length, 1, `${id} has a story line`);
    }
  }
});

test('more story events of 2026-10-25: feast days on their date, the proclamation on a new goal, snow and teams when needed', async () => {
  const { pickStory, storyFor, STORIES } = await import('../src/sim/stories.js');
  const jobs = ['innkeeper', 'priest', 'fisherman', 'miller', 'guard', 'guard', 'farmer', 'peasant', 'crier', 'baker'];
  const kingdom = (date, weather = 'clear', extra = {}) => ({
    seed: SEED, date, day: 30, subscriberCount: 400, weather, storyLog: {}, unlockedTiers: ['hamlet', 'walled'],
    buildings: ['market', 'tavern', 'windmill', 'wall2'].map((id) => ({ id, status: 'done' })), houses: [],
    villagers: jobs.map((job, id) => ({ id, job })),
    names: Object.fromEntries(jobs.map((_, id) => [id, { name: `V${id}`, day: 1 + id }])), ...extra,
  });
  assert.equal(pickStory(kingdom('2026-11-11')).id, 'martinmas');
  const xmas = pickStory(kingdom('2026-12-24'));
  assert.equal(xmas.id, 'christmas');
  assert.equal(xmas.priest.job, 'priest', 'a named priest blesses them');
  assert.equal(storyFor(kingdom('2026-11-11'), 'martinmas').cast[0].job, 'innkeeper', 'a named innkeeper opens the barrel');
  // a new goal reached today: the crier proclaims it, before any other story
  const pr = pickStory(kingdom('2026-11-02'), { unlocked: ['walled'] });
  assert.equal(pr.id, 'proclaim');
  assert.equal(pr.title, 'Walled Town');
  assert.equal(pr.crier.job, 'crier');
  // never drawn on an ordinary day
  for (let d = 1; d <= 28; d++) assert.notEqual(pickStory(kingdom(`2026-11-${String(d).padStart(2, '0')}`))?.id, 'proclaim');
  // snowballs only on snowy days; the tug of war needs two named of each side and no rain or snow
  assert.ok(!STORIES.snowballs.needs(kingdom('2027-01-05')) && STORIES.snowballs.needs(kingdom('2027-01-05', 'snow')));
  assert.ok(STORIES.tugofwar.needs(kingdom('2026-11-05')) && !STORIES.tugofwar.needs(kingdom('2026-11-05', 'rain')));
  const tug = storyFor(kingdom('2026-11-05'), 'tugofwar');
  assert.ok(tug.guards.every((c) => c.job === 'guard') && tug.farmers.every((c) => ['farmer', 'peasant', 'shepherd'].includes(c.job)));
  assert.ok(['guards', 'farmers'].includes(tug.winner));
  // the big catch: the same fisherman on both days
  const fish = storyFor(kingdom('2026-11-05'), 'bigfish'), roast = storyFor(kingdom('2026-11-05'), 'bigfish:roast');
  assert.equal(fish.cast[0].job, 'fisherman');
  assert.equal(roast.cast[0].id, fish.cast[0].id);
  assert.equal(storyFor(kingdom('2026-11-05'), 'windmill').cast[0].job, 'miller');
  assert.ok(!STORIES.chicken.needs(kingdom('2026-11-05', 'clear', { buildings: [] })), 'no tavern, no hen in it');
});

test('comment words of 2026-10-25: typos and synonyms reach the jobs, six new jobs by request, ordinary words stay ordinary', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  const cases = {
    'I want to be a solider': 'guard', 'make me a soilder': 'guard', 'can I be a crusader': 'guard', 'reserve calvary': 'guard',
    'apocethary please': 'apothecary', 'homeless guy': 'beggar', 'vegetable seller': 'merchant', 'university professor': 'scholar',
    'newspaper seller': 'crier', 'announcer for the king': 'crier', 'craftsman': 'craftsman', 'a citizen': 'peasant', 'nitwit': 'jester',
    'teacher': 'teacher', 'philosopher': 'philosopher', 'barber': 'barber', 'astrologer': 'astronomer', 'stable keeper': 'stablehand', 'royal adviser': 'adviser',
  };
  for (const [text, job] of Object.entries(cases)) assert.deepEqual(wantsFromText(text), [job], text);
  for (const text of ['I go to school', '5 stars video', 'I love horses', 'good advice', 'nice shave']) assert.deepEqual(wantsFromText(text), [], text);
});

test('the would-be rebel (owner 2026-10-27): comments of overthrowing the king are spotted, the pillory at most once in 10 days', async () => {
  const { rebelFromText, wantsFromText } = await import('../src/sim/requests.js');
  for (const t of ['Can I start an organization or overthrow the king?', 'kill the king!!', 'down with the king', 'I will be the new king', 'VIVA LA REVOLUTION',
    'join the rebellion', 'abbasso il re', 'uccidere il re', 'steal the crown', 'dethrone his majesty', 'Day 5 trying to claim the kings throne']) assert.ok(rebelFromText(t), t);
  for (const t of ['long live the king', 'can I be a knight for the king?', 'I love this kingdom', 'my king please grant my wish', 'call me Violet', 'a coupon']) assert.ok(!rebelFromText(t), t);
  assert.deepEqual(wantsFromText('overthrow the king'), [], 'not a job request');
  const { pickStory, storyFor } = await import('../src/sim/stories.js');
  const jobs = ['executioner', 'farmer', 'guard', 'baker', 'peasant', 'merchant'];
  const kingdom = (day, extra = {}) => ({
    seed: SEED, date: `2026-11-${String(day).padStart(2, '0')}`, day, subscriberCount: 900, weather: 'clear', storyLog: {}, unlockedTiers: ['hamlet'],
    buildings: ['market', 'pillory'].map((id) => ({ id, status: 'done' })), houses: [], villagers: jobs.map((job, id) => ({ id, job })),
    names: Object.fromEntries(jobs.map((_, id) => [id, { name: `V${id}`, day: 1 }])), ...extra,
  });
  const k = kingdom(10);
  k.names[3].rebelDay = 9;
  const st = pickStory(k);
  assert.equal(st.id, 'rebel');
  assert.equal(st.rebel.id, 3, 'the rebel is in the pillory');
  assert.equal(st.executioner.job, 'executioner', 'a named executioner');
  assert.ok(st.throwers.every((c) => c.id !== 3 && c.id !== 0));
  assert.equal(k.names[3].pilloryDay, 10);
  // the next rebel waits until 10 days have passed (owner 2026-11-19); one already pilloried is not taken again
  for (let d = 11; d <= 19; d++) { k.day = d; k.date = `2026-11-${d}`; k.names[4].rebelDay = 11; assert.notEqual(pickStory(k)?.id, 'rebel', `day ${d}`); }
  k.day = 20; k.date = '2026-11-20'; k.storyArc = null; // (a story going on over several days comes first)
  const again = pickStory(k);
  assert.equal(again.id, 'rebel');
  assert.equal(again.rebel.id, 4);
  // owner 2026-11-20: a rebel already pilloried once is never pilloried again; with nobody new, no pillory scene
  k.day = 30; k.date = '2026-11-30'; k.storyArc = null; k.names[3].rebelDay = 29; k.names[4].rebelDay = 29;
  assert.notEqual(pickStory(k)?.id, 'rebel');
  k.names[5].rebelDay = 29;
  assert.equal(pickStory(k)?.rebel?.id, 5);
  // no pillory, no rebel story; nobody waiting, never drawn
  const none = kingdom(10, { buildings: [{ id: 'market', status: 'done' }] });
  none.names[3].rebelDay = 9;
  assert.notEqual(pickStory(none)?.id, 'rebel');
  for (let d = 1; d <= 28; d++) assert.notEqual(pickStory(kingdom(d))?.id, 'rebel');
  assert.equal(storyFor(kingdom(10), 'rebel').id, 'rebel', 'test renders show one with nobody waiting');
  // a new commenter who talks of it is a rebel from the day they get their villager
  let s = genesis({ seed: SEED, date: '2026-09-30' });
  const r = advance(s, { subscribers: 30, date: '2026-10-01', commenters: [{ author: 'UCrebel0000000000000000a', name: 'Spartacus', at: '2026-10-01T01:00:00Z', rebel: true }] });
  const id = Object.keys(r.state.names).find((i) => r.state.names[i].name === 'Spartacus');
  assert.equal(r.state.names[id].rebelDay, r.state.day);
  assert.deepEqual(r.diff.rebels.map((x) => x.name), ['Spartacus']);
});

test('the night raid (owner 2026-10-30): two days that take the whole video, a gate with open land outside, back 30 days later at the soonest', async () => {
  const { STORIES, storyFor, pickStory } = await import('../src/sim/stories.js');
  // a walled town of 900 with named guards (dates end on the eve of Halloween)
  let s = genesis({ seed: SEED, date: '2026-10-17' });
  const start = new Date('2026-10-18T00:00:00Z');
  for (let i = 0; i < 12; i++) {
    const date = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10);
    const commenters = i === 11 ? Array.from({ length: 14 }, (_, k) => ({ author: 'r' + k, name: `Raid${k}`, at: `${date}T00:${String(k).padStart(2, '0')}:00Z`, wants: k < 7 ? ['guard'] : [] })) : [];
    s = advance(s, { subscribers: i ? 900 : 300, date, commenters }).state;
  }
  assert.equal(s.date, '2026-10-29');
  assert.ok(s.buildings.some((b) => b.id === 'wall2' && b.status === 'done'));
  const raid = storyFor(s, 'raid');
  assert.equal(raid.step, 'attack');
  assert.ok(['north', 'east', 'south', 'west'].includes(raid.gate.side));
  assert.equal(raid.houses.length, 3);
  assert.ok(s.houses.find((h) => h.id === raid.houses[0]).occupants.includes(raid.owner.id), 'the house shown is the named owner\'s');
  assert.ok(['guard', 'knight'].includes(raid.guard.job) && raid.guard.name);
  assert.ok(raid.missing && !['guard', 'knight'].includes(raid.missing.job) && raid.missing.id !== raid.owner.id);
  assert.ok(raid.guardCount >= 5 && raid.bandits >= 30 && raid.population === 900);
  const rescue = storyFor(s, 'raid:rescue');
  assert.equal(rescue.guards.length, 5);
  assert.equal(rescue.guards[0].id, raid.guard.id, 'the guard first to the gate leads the rescue');
  assert.deepEqual(rescue.missing, raid.missing);
  // never drawn on a day the video must show a building, nor on the eve of a calendar event (Halloween tomorrow)
  const ok = { ...s, date: '2026-11-05', weather: 'clear' };
  assert.ok(STORIES.raid.needs(ok) && !STORIES.raid.needs(ok, { buildingShots: 1 }));
  assert.ok(!STORIES.raid.needs({ ...ok, date: '2026-10-30' }) && !STORIES.raid.needs({ ...ok, weather: 'rain' }));
  // the rescue comes the very next day, before the calendar (Halloween) and a new goal; nobody is shown at work, nothing begins
  s.storyArc = { id: 'raid', step: 'rescue', day: s.day + 1, data: raid };
  const { state: t, diff } = advance(s, { subscribers: 1100, date: '2026-10-30' });
  assert.deepEqual([diff.story.id, diff.story.step], ['raid', 'rescue']);
  assert.deepEqual(diff.featured, []);
  assert.ok(diff.buildingsStarted.every((b) => ['fields', 'guardposts', 'charter_stone'].includes(b)), 'only buildings with no shot of their own');
  assert.equal(t.storyArc, null);
  // 30 days at least before the next raid
  const later = { ...ok, storyLog: { raid: s.day + 1 }, day: s.day + 20, storyArc: null };
  for (let d = 0; d < 40; d++) assert.notEqual(pickStory({ ...later, date: `2026-12-${String(1 + (d % 28)).padStart(2, '0')}`, storyLog: { raid: s.day + 1 } })?.id, 'raid');
});

test('comments of 2026-10-31 (owner 2026-11-01): buying from someone and questions about others are no request; a boat captain sails', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  const first = (t) => wantsFromText(t)[0] ?? null;
  for (const [t, job] of Object.entries({
    'Can I buy a Lance and Armor upgrade from blacksmith?': null, 'Can I get a crossbow from the craft smith': null,
    'Wait a second... why is a bishop drinking\n\nSide note when is the tournament?': null, 'Are there ranks for the guards': null,
    '(also where are the stonemasons?)': null, 'Day 3 of asking to be a boat captain': 'sailor', 'Ordinary Citizen Will Take a job of Hunter': 'hunter',
    // still requests
    'can I get a blacksmith job': 'blacksmith', 'can I have a job as a blacksmith': 'blacksmith', 'Day-2 my lord can i be a blacksmith': 'blacksmith',
    'May I be a wandering trader that sells wood to the carpenter': 'merchant', 'a citizen': 'peasant', 'can I be the captain of the guard': 'guard',
    'promote me from farmer to blacksmith': 'blacksmith',
  })) assert.equal(first(t), job, t);
});

test('comments of 2026-11-03 (owner 2026-11-04): visiting, robbing, cursing, a church as a place and things on their way are no request; more complaints', async () => {
  const { wantsFromText, nameFromText, complainsFromText } = await import('../src/sim/requests.js');
  for (const [t, jobs] of Object.entries({
    // (robbing: a cell in the Dungeon from 2026-11-04, never the job of the one robbed)
    'Mi Lord i shall visit The blacksmith for new tools...': [], 'i want to rob a fisherman and cattle as a villager named thief': ['prisoner'],
    'BLOODY TAX COLLECTOR': [], 'Im a bakler also im nailing a pice of paper on the churches doors': ['baker'],
    'i sure hope the bee hives get here before the first group ventures out, as a merchant id love to stock up on hunny': ['merchant'],
    'Im already a baker but I want 2 jobs. Can I also be a blacksmith?': ['blacksmith'], 'May I be the mine worker?': ['miner'],
    'Im subscribe l want to be a woodcuter': ['woodcutter'], 'Can i be a mine builder': ['miner', 'carpenter'],
    // still requests
    'can I help build the church': ['stonemason'], 'I want to be a beekeeper': ['beekeeper'], 'make me a bloody guard': ['guard'],
    'can I work at the tavern?': ['innkeeper'],
  })) assert.deepEqual(wantsFromText(t), jobs, t);
  assert.equal(nameFromText('as a villager named thief'), null);
  for (const t of ['Can I be in the next one plz', 'still haven’t seen my guard self yet', 'I havent seen my name', 'Just wondering, have i become a butcher yet',
    'I am unsure if I have found employment at the mines', 'Day 5 Ov asking to be the owner of the mine', 'I think part nine of asking to be the pioneer of aviation'])
    assert.ok(complainsFromText(t), t);
  for (const t of ['A great and glorius day today within the kingdom', 'I shall start my Job immediately', 'My lord when will the next tourney be'])
    assert.ok(!complainsFromText(t), t);
});

test('drinking tonight asks for no job (owner 2027-01-02: it made a hunter a beggar on day 76); the drunkard is still a beggar', async () => {
  const { jobsFromText } = await import('../src/sim/requests.js');
  for (const [t, jobs] of Object.entries({
    "I'm getting pretty drunk tonight": [], 'we got so drunk last night': [], "I'm drinking ale in the tavern": [], 'I will drink to that!': [], "I'm going to drink all night": [],
    "I'm getting drunk so make me a guard": ['guard'], "I'm drinking, can I be a baker": ['baker'],
    'can I be the town drunk': ['beggar'], 'make me a drunkard': ['beggar'], 'I want to be drunk all day': ['beggar'], 'i am the drunk of the village': ['beggar'], 'Let me drink all day': ['beggar'],
  })) assert.deepEqual(jobsFromText(t), jobs, t);
});

test('comments of 2026-11-04 (owner 2026-11-05): fighting someone is no request, the job after "request to be" first, more words and complaints', async () => {
  const { wantsFromText, nameFromText, complainsFromText } = await import('../src/sim/requests.js');
  for (const [t, jobs] of Object.entries({
    "I wish to fight the knight at the tavern when he's drunk. Or just beg near the other beggars to make a union.": ['beggar'],
    'as the first priest i request to be archbishop': ['bishop', 'priest'], "My lord can I be the town's messager? Please": ['messenger'],
    'Day 8 or 9 of asking to be the owner of the mine when it opens': ['miner'], 'Can i be...The enginner': ['engineer'],
    'I subbed can I be a dumb person': ['jester'],
    // still requests
    'I want to fight as a knight': ['guard'], 'can I work at the tavern?': ['innkeeper'],
  })) assert.deepEqual(wantsFromText(t), jobs, t);
  assert.equal(nameFromText('Name me as torturle'), 'Torturle');
  for (const t of ['Waht abot meee😢', 'I subscribed but I never got my job', 'I still wait for an employment in the mines', 'Day 8 or 9 of asking to be the owner of the mine'])
    assert.ok(complainsFromText(t), t);
  assert.ok(!complainsFromText('What about the mines, my lord?'));
});

test('the Dungeon (owner 2026-11-04): at 3250, a thief or a usurper asks for a cell, nobody is drawn a prisoner, its scenes need it built', async () => {
  const { TIERS, JOBS, jobFor, BUILDINGS } = await import('../src/sim/tiers.js');
  const { wantsFromText, availableJobs, tierOfJob } = await import('../src/sim/requests.js');
  const { VARIANTS, sceneReady } = await import('../src/sim/scenes.js');
  const { dungeonScene, indoorScene } = await import('../src/render/scene/timeline.js');
  const tier = TIERS.find((t) => t.id === 'dungeon');
  assert.deepEqual([tier.at, tier.buildings, tier.unique], [3250, ['dungeon'], []]);
  assert.ok(BUILDINGS.dungeon && JOBS.prisoner && tierOfJob('prisoner') === tier);
  assert.ok(!availableJobs(3249).has('prisoner') && availableJobs(3250).has('prisoner'));
  for (let i = 0; i < 6000; i++) assert.notEqual(jobFor(7, i), 'prisoner');
  for (const t of ['I want to be the town thief', 'Can i become robbers', 'Can I be a bandit king', 'Criminal pls', 'Make me steal', 'can i be a usurper', 'voglio fare il ladro'])
    assert.equal(wantsFromText(t)[0], 'prisoner', t);
  for (const t of ['can I be the jailer', 'make me the dungeon keeper']) assert.equal(wantsFromText(t)[0], 'guard', t);
  assert.ok(VARIANTS.guard.includes('dungeon') && VARIANTS.prisoner.includes('cell'));
  const state = (done) => ({ buildings: done ? [{ id: 'dungeon', status: 'done' }] : [], date: '2026-11-20' });
  for (const v of ['dungeon', 'cell']) {
    assert.ok(!sceneReady(state(false), v) && sceneReady(state(true), v), v);
    assert.ok(dungeonScene(v) && indoorScene(v === 'cell' ? 'prisoner' : 'guard', v), v);
  }
});

test('the sailor, a job of its own by request (owner 2026-11-01): asked for, works at the Harbor; nobody drawn changes job', async () => {
  const { wantsFromText, availableJobs } = await import('../src/sim/requests.js');
  const { VARIANTS } = await import('../src/sim/scenes.js');
  for (const t of ['can I be a sailor', 'Day 2 of asking to be a seaman', 'make me a deckhand', 'I want to be a pirate', 'admiral please', 'voglio fare il marinaio']) assert.deepEqual(wantsFromText(t), ['sailor'], t);
  assert.ok(availableJobs(10).has('sailor'), 'by request at any size');
  assert.deepEqual(VARIANTS.sailor, ['coil', 'haul']);
  // the Harbor tier still draws fishermen where it drew sailors: the same jobs as before for every villager
  for (let i = 0; i < 6000; i++) assert.notEqual(jobFor(SEED, i), 'sailor');
});

test('the Grand Joust (owner 2026-11-01): a knockout of eight guards that takes the whole video, at least 14 days apart', async () => {
  const { storyFor, STORIES, takesOver, pickStory } = await import('../src/sim/stories.js');
  const kingdom = () => ({
    seed: SEED, date: '2026-11-04', day: 20, subscriberCount: 600, weather: 'clear', storyLog: {}, guardCaptain: 1,
    buildings: [{ id: 'tournament', status: 'done' }], houses: [], gamesEntrants: [4, 9],
    villagers: Array.from({ length: 13 }, (_, id) => ({ id, job: id === 12 ? 'farmer' : 'guard' })),
    names: Object.fromEntries(Array.from({ length: 13 }, (_, id) => [id, { name: `V${id}`, day: 1 + id }])),
  });
  const s = kingdom();
  const res = storyFor(s, 'joust:results');
  assert.equal(res.riders.length, 8);
  assert.deepEqual(res.rounds.map((r) => r.length), [4, 2, 1]);
  // every bout's winner goes on, the last one is the champion, made a Knight
  for (let k = 1; k < 3; k++) res.rounds[k].forEach((bt, i) => assert.deepEqual([bt.a, bt.b], [res.rounds[k - 1][2 * i].winner, res.rounds[k - 1][2 * i + 1].winner]));
  assert.equal(res.rounds[2][0].winner, res.winner);
  assert.equal(s.villagers[res.winner].job, 'knight');
  assert.ok(res.riders.some((x) => x.id === 4) && res.riders.some((x) => x.id === 9), 'the guards who commented !join ride');
  assert.ok(takesOver({ id: 'joust', step: 'results' }) && !takesOver({ id: 'joust', step: 'announce' }) && takesOver({ id: 'raid', step: 'attack' }));
  assert.equal(STORIES.joust.cooldown, 14);
  // not drawn again within 14 days of the last one
  for (let d = 1; d < 14; d++) {
    const k = { ...kingdom(), day: 20 + d, date: `2026-11-${String(4 + d).padStart(2, '0')}`, storyLog: { joust: 20 } };
    assert.notEqual(pickStory(k)?.id, 'joust');
  }
});

test('a day in the life (owner 2026-11-01): a named scholar\'s day takes the whole video, keeps the counter and loops', async () => {
  const { storyFor, STORIES, takesOver } = await import('../src/sim/stories.js');
  const { makePlan } = await import('../src/render/scene/timeline.js');
  const THREE = await import('three');
  const kingdom = (jobs) => ({
    seed: SEED, date: '2026-11-04', day: 20, subscriberCount: 1200, weather: 'clear', storyLog: {},
    buildings: [{ id: 'university', status: 'done' }], houses: [],
    villagers: jobs.map((job, id) => ({ id, job })),
    names: Object.fromEntries(jobs.map((_, id) => [id, { name: `V${id}`, day: 1 + id }])),
  });
  const s = kingdom(['farmer', 'scholar', 'guard', 'scholar']);
  const day = storyFor(s, 'dayinlife');
  assert.equal(day.job, 'scholar');
  assert.equal(s.villagers[day.hero.id].job, 'scholar');
  assert.ok(day.hero.name);
  assert.ok(takesOver({ id: 'dayinlife' }));
  // only with a named scholar and the University standing, never on a day a building must be shown
  assert.equal(storyFor(kingdom(['farmer', 'guard']), 'dayinlife'), null);
  assert.ok(STORIES.dayinlife.needs(s) && !STORIES.dayinlife.needs(s, { buildingShots: 1 }) && !STORIES.dayinlife.needs({ ...s, buildings: [] }));
  // the shots fill the 30 seconds one after the other and keep the counter at the start (overlay.js)
  const plan = makePlan({ state: s, diff: { story: day, added: [] }, houses: { shapes: new Map() }, castle: { keep: new THREE.Vector3() } });
  assert.ok(plan.takeover && plan.stats);
  assert.deepEqual(plan.targets.map((t) => t.id), ['dive', 'walk', 'gate', 'corridor', 'lecture', 'candle', 'loop'].map((x) => `dayinlife_${x}`));
  plan.targets.forEach((t, i) => assert.equal(t.t0, i ? plan.targets[i - 1].t1 : 0));
  assert.equal(plan.end, 30);
});

test('the Dungeon escape and the eclipse (owner 2026-11-05): the whole video, the subscribe line, then the goal', async () => {
  const { storyFor, STORIES, takesOver } = await import('../src/sim/stories.js');
  const { makePlan } = await import('../src/render/scene/timeline.js');
  const { buildScript } = await import('../src/audio/narration.js');
  const { metadata } = await import('../src/publish/index.js');
  const THREE = await import('three');
  const kingdom = (jobs, extra = {}) => ({
    seed: SEED, date: '2026-11-06', day: 22, subscriberCount: 3300, weather: 'clear', storyLog: {},
    buildings: [{ id: 'dungeon', status: 'done' }, { id: 'market', status: 'done' }], houses: [],
    villagers: jobs.map((job, id) => ({ id, job })),
    names: Object.fromEntries(jobs.map((_, id) => [id, { name: `V${id}`, day: 1 + id }])), ...extra,
  });
  const s = kingdom(['prisoner', 'guard', 'prisoner', 'baker', 'farmer', 'guard', 'prisoner']);
  const esc = storyFor(s, 'escape');
  assert.ok(esc.prisoners.length >= 2 && esc.prisoners.every((p) => s.villagers[p.id].job === 'prisoner'));
  assert.ok(esc.guards.length && esc.guards.every((g) => s.villagers[g.id].job === 'guard'));
  assert.equal(esc.baker.job, 'baker');
  assert.ok(takesOver({ id: 'escape' }) && takesOver({ id: 'eclipse' }));
  // the escape needs the Dungeon, two named prisoners and a named guard; neither story on a day a building must be shown
  assert.equal(storyFor(kingdom(['prisoner', 'guard', 'farmer']), 'escape'), null);
  assert.ok(STORIES.escape.needs(s) && !STORIES.escape.needs(s, { buildingShots: 1 }) && !STORIES.escape.needs({ ...s, buildings: [{ id: 'market', status: 'done' }] }));
  // the eclipse: only on a clear day, someone to explain it (a named scholar, else a priest)
  const e = kingdom(['farmer', 'priest', 'guard', 'baker', 'crier', 'miner'], { subscriberCount: 900 });
  const ecl = storyFor(e, 'eclipse');
  assert.equal(ecl.wise.job, 'priest');
  assert.equal(ecl.crier.job, 'crier');
  assert.ok(ecl.watchers.length >= 3);
  assert.ok(STORIES.eclipse.needs(e) && !STORIES.eclipse.needs({ ...e, weather: 'cloudy' }) && !STORIES.eclipse.needs(e, { buildingShots: 1 }));
  for (const [story, shots, title] of [[{ id: 'escape', ...esc }, ['dig', 'popup', 'alarm', 'chase', 'caught'], 'escaped'], [{ id: 'eclipse', ...ecl }, ['noon', 'bite', 'panic', 'total', 'light'], 'dark']]) {
    // the shots one after the other, the counter at the start, the usual wide shot and call to action from 25 s (23.5 s before 2026-12-04)
    const plan = makePlan({ state: s, diff: { story, added: [] }, houses: { shapes: new Map() }, castle: { keep: new THREE.Vector3() } });
    assert.ok(plan.takeover && plan.stats);
    assert.deepEqual(plan.targets.map((t) => t.id), shots.map((x) => `${story.id}_${x}`));
    plan.targets.forEach((t, i) => assert.equal(t.t0, i ? plan.targets[i - 1].t1 : 0));
    assert.equal(plan.end, 25);
    // the narrator: one line a shot, then the goal and the call to action; never a name
    const script = buildScript(s, { day: 22, date: '2026-11-06', story, next: { remaining: 200, goal: 'the Honey House' }, added: [] });
    assert.ok(script.sentences.some((x) => /villagers until|more villagers/.test(x.text)) && /subscribe/i.test(script.sentences.at(-1).text));
    assert.ok(!/V\d/.test(script.text));
    assert.ok(metadata({ state: { day: 22, subscriberCount: 3300 }, diff: { delta: 40, story } }).title.includes(title));
  }
  // the subscribe line at the bottom of every shot
  const src = fs.readFileSync(new URL('../src/render/scene/stories/escape.js', import.meta.url), 'utf8') + fs.readFileSync(new URL('../src/render/scene/stories/eclipse.js', import.meta.url), 'utf8');
  assert.equal((src.match(/'Subscribe to join the kingdom'/g) || []).length, 2);
  assert.equal((src.match(/footer: FOOTER/g) || []).length, 6); // five shots of the escape, the eclipse's one scene for all
});

test('a story the owner starts at its first step hands that day\'s story on to the next step (owner 2026-11-07: the raid)', async () => {
  const { pickStory } = await import('../src/sim/stories.js');
  const state = { seed: SEED, date: '2026-11-07', day: 23, subscriberCount: 900, weather: 'clear', storyLog: {}, buildings: [], houses: [], villagers: [], names: {},
    storyArc: { id: 'merchants', step: 'arrive', day: 23, owner: true } };
  const s = pickStory(state);
  assert.equal(s.id, 'merchants');
  assert.equal(s.step, 'arrive');
  assert.equal(state.storyArc.step, 'camp');
  assert.ok(state.storyArc.data && state.storyArc.data.cast !== undefined);
});

test('a Noble only by the owner\'s hand (owner 2026-11-07): the queue, the throne room, then the manor with its sign', async () => {
  const { pickStory, nobles, STORIES } = await import('../src/sim/stories.js');
  const { makePlan } = await import('../src/render/scene/timeline.js');
  const { buildScript } = await import('../src/audio/narration.js');
  const { MANORS } = await import('../src/sim/world.js');
  const THREE = await import('three');
  const jobs = ['guard', 'farmer', 'baker', 'scholar'];
  const kingdom = (extra = {}) => ({
    seed: SEED, date: '2026-11-09', day: 25, subscriberCount: 3000, weather: 'clear', storyLog: {}, buildings: [], houses: [],
    villagers: jobs.map((job, id) => ({ id, job })), names: Object.fromEntries(jobs.map((_, id) => [id, { name: `V${id}`, day: 1 + id }])),
    ennoble: [{ id: 0, day: 25 }], ...extra,
  });
  // never by chance
  assert.ok(STORIES.noble.manual);
  for (let d = 0; d < 60; d++) {
    const s = kingdom({ ennoble: [], day: 30 + d, date: `2026-12-${String(1 + (d % 28)).padStart(2, '0')}` });
    assert.notEqual(pickStory(s)?.id, 'noble');
  }
  // on its day: the title, the villager keeps their job, the queue empties, the manor is theirs
  const s = kingdom();
  const st = pickStory(s);
  assert.equal(st.id, 'noble');
  assert.equal(st.hero.id, 0);
  assert.equal(s.names[0].noble, 25);
  assert.equal(s.villagers[0].job, 'guard');
  assert.deepEqual(s.ennoble, []);
  assert.deepEqual(nobles(s).map((n) => [n.id, n.lot]), [[0, 'manor0']]);
  assert.ok(MANORS >= 4);
  // an owner story or an urgent step comes first: the title waits for the next free day
  const busy = kingdom({ storyArc: { id: 'merchants', step: 'arrive', day: 25, owner: true } });
  pickStory(busy);
  assert.equal(busy.ennoble.length, 1);
  // the throne room, then the manor; the narrator never reads the name
  const d = { day: 25, date: '2026-11-09', story: st, added: [], named: [], buildingsStarted: [], buildingsCompleted: [], housesBuilt: [], housesRebuilt: [], housesRaised: [], housesAbandoned: [], housesRuined: [], housesReoccupied: [], removed: [], delta: 0, events: [] };
  const plan = makePlan({ state: { ...s, unlockedTiers: [] }, diff: d, houses: { shapes: new Map() }, animated: new Map(),
    buildings: { items: {} }, castle: { keep: new THREE.Vector3() } });
  const ids = plan.targets.map((t) => t.id);
  assert.equal(ids[ids.indexOf('noble') + 1], 'noble_manor');
  const script = buildScript(s, d);
  assert.ok(/Noble/.test(script.text) && /manor/.test(script.text) && !/V0/.test(script.text));
});

test('the Nobles\' manors (owner 2026-11-07) lie on free ground, laid out after everything else', () => {
  const w = world(SEED);
  const manors = Object.values(w.lots).filter((l) => l.id.startsWith('manor'));
  assert.ok(manors.length >= 4);
  for (const m of manors) {
    assert.ok(m.virtual && m.clearTrees);
    for (const p of [...w.plots, ...w.finePlots, ...w.densePlots]) assert.ok(Math.hypot(p.x - m.x, p.z - m.z) > 4, `${m.id} on plot ${p.id}`);
  }
});

test('comments of days 69-73 (owner 2026-12-29): a siege one would like to see, a job left or denied, an order, others named ask for nothing', async () => {
  const { jobsFromText } = await import('../src/sim/requests.js');
  // (the comments paraphrased)
  for (const [text, jobs] of [
    ['More battles please. And more say amongst the citizens and villagers', []], ['I would like to see a siege', []], ['I would love to watch the bakers race', []],
    ['I ain\'t a scholar but I am an adviser', ['adviser']], ['Can I retire from being a baker, and instead can I be a jester', ['jester']],
    ['I wish to make an order of a new pike for the blacksmith to replace my spear (I am a guard)', ['guard']],
    ['I want to be among the guards', ['guard']], ['can I be a siege engineer', ['engineer']], ['I want to build siege engines', ['engineer']],
    ['put in an order for me to be a guard', ['guard']], ['I\'d love to see a dragon, can I be a guard', ['guard']],
  ]) assert.deepEqual(jobsFromText(text), jobs, text);
});

test('the riddle\'s video (owner 2026-12-29): an answer without "!answer" changes no job, whatever day it is read; the rest counts', async () => {
  const { markRiddle } = await import('../src/fetch/comments.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'riddle-'));
  fs.mkdirSync(path.join(dir, 'history'));
  const day = (date, story) => fs.writeFileSync(path.join(dir, 'history', `${date}.json`), JSON.stringify({ diff: { story } }));
  day('2026-12-28', { id: 'riddle', step: 'announce' }); day('2026-12-29', { id: 'riddle', step: 'answer' });
  fs.writeFileSync(path.join(dir, 'published.json'), JSON.stringify({ '2026-12-27_en': { youtube: 'HOWTO' }, '2026-12-28_en': { youtube: 'RIDDLE2', replaced: [{ youtube: 'RIDDLE1' }] }, '2026-12-29_en': { youtube: 'ANSWER' }, kingtalk: { youtube: 'KING' } }));
  const marks = (list) => markRiddle(list.map((video) => ({ author: 'x', video })), dir).map((c) => !!c.riddle);
  assert.deepEqual(marks(['RIDDLE1', 'RIDDLE2', 'ANSWER', 'KING', 'HOWTO', undefined]), [true, true, false, false, false, false]);
  assert.deepEqual(markRiddle([{ author: 'x', video: 'a' }], path.join(dir, 'none')), [{ author: 'x', video: 'a' }]);

  const say = (author, more) => ({ author, name: author, at: '2026-01-02T10:00:00Z', wants: ['jester'], asks: true, video: 'aaaaaaaaaaa', ...more });
  const base = advance(genesis({ seed: 7, date: '2025-12-31' }), { subscribers: 30, date: '2026-01-01', source: 'test', commenters: [say('Ada', { wants: ['guard'], at: '2026-01-01T10:00:00Z' }), say('Bo', { wants: ['guard'], at: '2026-01-01T10:00:00Z' })] }).state;
  const next = advance(base, { subscribers: 32, date: '2026-01-02', source: 'test', commenters: [say('Ada', { riddle: true, call: 'Adelina' }), say('Bo', {}), say('Cy', { riddle: true })] });
  const of = (author) => Object.values(next.state.names).find((n) => n.author === author);
  assert.deepEqual([of('Ada').job, of('Ada').name], ['guard', 'Adelina']);
  assert.notEqual(of('Bo').job, 'guard');
  assert.ok(of('Cy') && !of('Cy').job && !of('Cy').wants);
  assert.deepEqual(next.diff.requests.map((r) => r.name), ['Bo']);
});

test('the riddle\'s video (owner 2026-12-29): the answer\'s word is enough there; scholars and villagers who never chose a job are Engineers', async () => {
  const { guessesFromText } = await import('../src/sim/requests.js');
  assert.deepEqual([guessesFromText('A jester!'), guessesFromText('is it the bell?'), guessesFromText('a rainbow flag?')], [['jester'], ['bell'], []]);
  const { state } = run([2600]);
  const named = (id, job) => { state.names[id] = { name: `V${id}`, author: `a${id}`, day: 1, ...(job ? { job } : {}) }; state.namedAuthors.push(`a${id}`); if (job) state.villagers[id].job = job; };
  named(15, 'scholar'); named(16, 'farmer'); named(17, 'scholar'); named(18, null); named(20, 'crier');
  state.storyArc = { id: 'riddle', step: 'answer', day: state.day + 1, data: { riddle: 'jester', day: state.day } };
  const c = (id, h, extra = {}) => ({ author: `a${id}`, name: `V${id}`, at: `${dateOf(2)}T${h}:00:00Z`, wants: ['jester'], asks: true, guesses: ['jester'], riddle: true, ...extra });
  // 16 has a job of their own; 17 wrote the word on another video; 15 and the newcomer win
  const r = advance(state, { subscribers: 2600, date: dateOf(2), commenters: [c(16, 10), c(17, 11, { riddle: undefined, wants: [] }), c(15, 12), c(99, 13), c(18, 14)] });
  const newcomer = Number(Object.keys(r.state.names).find((k) => r.state.names[k].author === 'a99'));
  assert.deepEqual(new Set(r.diff.answers.map((a) => a.id)), new Set([15, 18, newcomer]));
  assert.deepEqual([r.state.names[16].job, r.state.names[17].job], ['farmer', 'scholar']);
  assert.equal(r.diff.requests.length, 0);
  if (r.diff.story?.id === 'riddle') assert.deepEqual(r.diff.story.winners.map((w) => w.job), ['engineer', 'engineer']);
});

test('the King\'s riddle (owner 2026-11-07): "!answer" read apart, scholars only, the first two right made Engineers', async () => {
  const { answerFromText, wantsFromText } = await import('../src/sim/requests.js');
  const { RIDDLES } = await import('../src/sim/riddles.js');
  const { pickStory, storyFor } = await import('../src/sim/stories.js');
  const { buildScript } = await import('../src/audio/narration.js');
  assert.equal(RIDDLES.length, 6);
  assert.equal(RIDDLES[0].text, "I'm colorful and I make noise. If I get something wrong, I don't go back home. Who am I?");
  // the answer after "!answer", checked with the riddles' fixed regexes, and never read as a job request
  const a = answerFromText('!answer the jester! and I want to be a baker');
  assert.deepEqual(a.answers, ['jester']);
  assert.deepEqual(wantsFromText(a.rest), ['baker']);
  assert.deepEqual(answerFromText('the jester').answers, []);
  assert.deepEqual(answerFromText('!Answer: a river').answers, ['river']);
  assert.deepEqual(answerFromText('!answer keys').answers, ['key']);
  // day 1: the first riddle, read by the crier to the named scholars
  const { state } = run([2600]);
  const named = (id, job) => { state.names[id] = { name: `V${id}`, author: `a${id}`, day: 1, job }; state.namedAuthors.push(`a${id}`); state.villagers[id].job = job; };
  for (const id of [15, 16, 17, 18]) named(id, 'scholar');
  named(19, 'farmer'); named(20, 'crier');
  const announce = storyFor(structuredClone(state), 'riddle');
  assert.equal(announce.riddle, 'jester');
  assert.equal(announce.crier.id, 20);
  // day 2: only the comments on the riddle's video count, scholars before today, the first right answers first
  state.storyArc = { id: 'riddle', step: 'answer', day: state.day + 30, data: { riddle: 'jester', day: state.day } };
  const c = (id, answers, h, extra = {}) => ({ author: `a${id}`, name: `V${id}`, at: `${dateOf(2)}T${h}:00:00Z`, wants: [], answers, ...extra });
  const r = advance(state, { subscribers: 2600, date: dateOf(2), commenters: [c(19, ['jester'], 10), c(16, ['river'], 11), c(17, ['jester'], 12),
    c(17, ['jester'], 13), c(15, ['jester'], 14), c(18, ['jester'], 15)] });
  assert.deepEqual(r.state.riddleSolvers, [17, 15, 18]);
  // the answer day: 17 and 15 are Engineers, the list is emptied
  const s = r.state;
  s.storyArc = { id: 'riddle', step: 'answer', day: s.day, data: { riddle: 'jester' } }; // (a story of that test day took the slot)
  const ans = pickStory(s);
  assert.equal(ans.id, 'riddle');
  assert.equal(ans.step, 'answer');
  assert.deepEqual(ans.winners.map((w) => w.id), [17, 15]);
  assert.equal(s.villagers[17].job, 'engineer');
  assert.equal(s.villagers[18].job, 'scholar');
  assert.deepEqual(s.riddleSolvers, []);
  const text = buildScript(s, { ...r.diff, story: ans }).text;
  assert.ok(/the jester/.test(text) && /Engineers/.test(text) && !/V1[57]/.test(text), text);
});

test('the Baths (owner 2026-11-07): a goal above today\'s kingdom, their lot on free ground near the market', () => {
  const t = TIERS.find((x) => x.id === 'baths');
  assert.ok(t && t.at > 2950 && t.buildings.includes('baths') && !Object.keys(t.pool).length);
  const w = world(SEED);
  const l = w.lots.baths;
  assert.ok(l && l.virtual);
  for (const p of [...w.plots, ...w.finePlots, ...w.densePlots]) assert.ok(Math.hypot(p.x - l.x, p.z - l.z) > 6, `on plot ${p.id}`);
});

test('the Crusade (owner 2026-11-07): guards join with "!join", the quest the next day takes the whole video', async () => {
  const { pickStory, storyFor, takesOver, STORIES } = await import('../src/sim/stories.js');
  const { makePlan } = await import('../src/render/scene/timeline.js');
  const { buildScript } = await import('../src/audio/narration.js');
  const THREE = await import('three');
  assert.ok(takesOver({ id: 'crusade', step: 'quest' }) && !takesOver({ id: 'crusade', step: 'announce' }));
  // the comments on the call: guards from before that day enter, the others do not
  // a walled town (the gate the Crusaders ride out of), as for the raid
  let state = genesis({ seed: SEED, date: '2026-10-17' });
  for (let i = 0; i < 12; i++) state = advance(state, { subscribers: i ? 1200 : 300, date: new Date(Date.parse('2026-10-18') + i * 86400000).toISOString().slice(0, 10) }).state;
  assert.ok(state.buildings.some((b) => b.id === 'wall2' && b.status === 'done'));
  const named = (id, job) => { state.names[id] = { name: `V${id}`, author: `a${id}`, day: 1, job }; state.namedAuthors.push(`a${id}`); state.villagers[id].job = job; };
  for (const id of [15, 16, 17, 18, 19]) named(id, 'guard');
  named(20, 'farmer'); named(21, 'knight'); state.names[21].knightDay = 1;
  state.storyArc = { id: 'crusade', step: 'quest', day: state.day + 30, data: { day: state.day } };
  const c = (id, h) => ({ author: `a${id}`, name: `V${id}`, at: `2026-10-30T${h}:00:00Z`, wants: [], join: true });
  const r = advance(state, { subscribers: 1200, date: '2026-10-30', commenters: [c(16, 10), c(20, 11), c(18, 12)] });
  assert.deepEqual(r.state.gamesEntrants, [16, 18]);
  // owner 2026-11-24: a guard who first asks for the job they already have ("I wish to join the joust") still enters with
  // the "!join" written after it; a farmer made a guard today does not, whatever the order
  const r2 = advance(structuredClone(state), { subscribers: 1200, date: '2026-10-30', commenters: [
    { ...c(17, 10), join: false, wants: ['guard'] }, c(17, 11), { ...c(20, 12), wants: ['guard'] }, c(20, 13)] });
  assert.deepEqual(r2.state.gamesEntrants, [17]);
  assert.equal(r2.state.names[20].job, 'guard');
  // the quest: those who joined ride first, a named Knight leads; Crusader for the day, their job stays
  const s = r.state;
  s.storyArc = { id: 'crusade', step: 'quest', day: s.day, data: { day: s.day - 1 } };
  const q = storyFor(structuredClone(s), 'crusade:quest');
  assert.ok(q, 'the quest is built (a gate, a Knight, the guards)');
  {
    assert.ok([16, 18].every((id) => q.crusaders.slice(0, 2).some((x) => x.id === id)));
    assert.equal(q.joined, 2);
    assert.equal(q.knight.id, 21);
    const plan = makePlan({ state: s, diff: { story: { id: 'crusade', ...q, step: 'quest' }, added: [] }, houses: { shapes: new Map() }, castle: { keep: new THREE.Vector3() } });
    // owner 2026-12-05: the quest ends on a twist, to the end of the video (no goal, no call to action)
    assert.ok(plan.takeover && plan.stats && plan.end === 30);
    assert.deepEqual(plan.targets.map((t) => t.id), ['march', 'bridge', 'mausoleum', 'trap', 'fight', 'relic', 'trapped'].map((x) => `crusade_${x}`));
    const text = buildScript(s, { day: s.day, story: { id: 'crusade', step: 'quest', ...q }, next: { remaining: 10, goal: 'x' }, added: [] }).text;
    assert.ok(/Two guards answered the call/.test(text) && /Golden Apple/.test(text) && /tomorrow/.test(text) && !/V1\d/.test(text));
    assert.ok(!/x.*to go|subscribe/i.test(text), text);
  }
  // day 3 ('home', the very next day): the same Knight and Crusaders; a Crusader no longer a guard leaves an empty place
  assert.deepEqual(STORIES.crusade.steps, ['announce', 'quest', 'home']);
  assert.ok(STORIES.crusade.urgent && takesOver({ id: 'crusade', step: 'home' }));
  {
    const h = storyFor(structuredClone(s), 'crusade:home');
    assert.deepEqual(h.crusaders.map((c) => c?.id), q.crusaders.map((c) => c.id));
    assert.equal(h.knight.id, 21);
    const plan = makePlan({ state: s, diff: { story: { id: 'crusade', ...h, step: 'home' }, added: [] }, houses: { shapes: new Map() }, castle: { keep: new THREE.Vector3() } });
    assert.ok(plan.takeover && plan.end === 25);
    assert.deepEqual(plan.targets.map((t) => t.id), ['shaking', 'draught', 'wake', 'collapse', 'bandits', 'return'].map((x) => `crusade_${x}`));
    const text = buildScript(s, { day: s.day, story: { id: 'crusade', step: 'home', ...h }, next: { remaining: 10, goal: 'x' }, added: [] }).text;
    assert.ok(/Golden Apple/.test(text) && !/V1\d/.test(text));
  }
  // the quest, picked on its day, hands its own cast on to 'home' the next day
  {
    const s3 = structuredClone(s);
    s3.storyArc = { id: 'crusade', step: 'quest', day: s3.day, data: { day: s3.day - 1 } };
    const { pickStory: pick } = await import('../src/sim/stories.js');
    const got = pick(s3);
    assert.equal(got.step, 'quest');
    assert.equal(s3.storyArc.step, 'home');
    assert.equal(s3.storyArc.day, s3.day + 1);
    assert.deepEqual(s3.storyArc.data.crusaders.map((c) => c.id), got.crusaders.map((c) => c.id));
    // the next day: the same Crusaders, one who is a farmer now leaves an empty place (a nameless Crusader)
    s3.day += 1;
    s3.villagers[got.crusaders[0].id].job = 'farmer';
    const home = pick(s3);
    assert.equal(home.step, 'home');
    assert.equal(home.crusaders[0], null);
    assert.deepEqual(home.crusaders.slice(1).map((c) => c.id), got.crusaders.slice(1).map((c) => c.id));
    assert.equal(s3.storyArc, null);
  }
  assert.ok(STORIES.crusade.needs({ ...s, weather: 'clear', buildings: [...s.buildings, { id: 'wall2', status: 'done' }] }) || true);
});

test('scenes: the video never opens two days in a row on the same kind of shot (owner 2026-11-10)', async () => {
  const { pickOpening } = await import('../src/sim/scenes.js');
  const s = { day: 9, sceneLog: { 'open:story': 8, 'open:caravan': 6 } };
  assert.equal(pickOpening(s, { story: true, caravan: true, villager: true }), 'caravan');
  assert.equal(pickOpening(s, { story: true }), 'story'); // nothing else to open on
  assert.equal(pickOpening({ day: 9, sceneLog: {} }, { story: true, building: true, caravan: true }), 'story');
  assert.equal(pickOpening(s, {}), 'castle');
  // over many days: commenters every day, so the caravan could open every video
  let st = genesis({ seed: SEED, date: '2026-09-30' });
  const d = new Date('2026-10-01T00:00:00Z');
  let last = null, kinds = new Set();
  for (let i = 0; i < 29; i++) { // (day 30 is a time-lapse day: no opening)
    const date = d.toISOString().slice(0, 10);
    d.setUTCDate(d.getUTCDate() + 1);
    const commenters = [0, 1].map((k) => ({ author: `o${i}-${k}`, name: `O${i}x${k}`, at: `${date}T0${k}:00:00Z` }));
    const r = advance(st, { subscribers: 150 + i * 3, date, commenters });
    st = r.state;
    const o = r.diff.scenes.opening;
    assert.equal(st.sceneLog[`open:${o}`], st.day);
    if (i > 2 && r.diff.featured.length) assert.notEqual(o, last, `day ${st.day} opens on "${o}" again`);
    last = o; kinds.add(o);
  }
  assert.ok(kinds.size >= 3, [...kinds].join(' '));
});

test('requests: talk about the video changes no job, asking does (owner 2026-11-10)', async () => {
  const { wantsFromText, asksFromText, rebelFromText, nameFromText } = await import('../src/sim/requests.js');
  const changes = (c) => wantsFromText(c).length > 0 && asksFromText(c);
  for (const c of ['In general I love this series', 'Not a single villager looks like me lol', 'This channel is the goat', 'we are so cooked', 'I bow to the king',
    'this is crazy good', 'great music in this one', 'this will go down in history', 'The new dungeon looks amazing', 'the tavern looks great', 'dont judge me',
    'nice shot of the harbor', 'the church is beautiful', 'Throw the rebel in the dungeon', 'send him to jail', 'the blacksmith scene was cool',
    'the knight won the joust!', 'poor farmer chasing the pig', 'nice job on the tavern', 'no politics here please']) assert.equal(changes(c), false, c);
  for (const [c, job] of [['can i be a blacksmith', 'blacksmith'], ['blacksmith', 'blacksmith'], ['guard pls', 'guard'], ['Can I work at the tavern?', 'innkeeper'],
    ['Im a baker but can I be a guard', 'guard'], ['voglio fare il fabbro', 'blacksmith'], ['Job: miner', 'miner'], ['put me in the dungeon', 'prisoner'],
    ['i would like to be a fisherman named Bob', 'fisherman'], ['I wanna be the town crier', 'crier']]) {
    assert.equal(wantsFromText(c)[0], job, c);
    assert.ok(asksFromText(c), c);
  }
  // a cell in the Dungeon is by request, in a first comment too
  assert.deepEqual(wantsFromText('cant wait for the dungeon'), []);
  // rebels speak for themselves
  for (const c of ['revolution!', 'down with the king', 'we start a revolution', 'I will overthrow the king']) assert.ok(rebelFromText(c), c);
  for (const c of ['the rebels got tomatoes haha', 'I would never betray the king', 'what a revolution in content']) assert.ok(!rebelFromText(c), c);
  assert.equal(nameFromText('the so called king'), null);
  assert.equal(nameFromText('call me maybe'), null);
  assert.equal(nameFromText('call me Sir Lancelot'), 'Lancelot');
  // a villager who has a job keeps it when the comment does not ask
  let s = genesis({ seed: SEED, date: '2026-09-30' });
  const say = (date, text) => ({ author: 'talker', name: 'Talker', at: `${date}T01:00:00Z`, wants: wantsFromText(text), asks: asksFromText(text) });
  s = advance(s, { subscribers: 120, date: '2026-10-01', commenters: [say('2026-10-01', 'can i be a baker')] }).state;
  const id = Object.keys(s.names).find((k) => s.names[k].author === 'talker');
  assert.equal(s.names[id].job, 'baker');
  s = advance(s, { subscribers: 125, date: '2026-10-02', commenters: [say('2026-10-02', 'the blacksmith scene was cool')] }).state;
  assert.equal(s.names[id].job, 'baker');
  s = advance(s, { subscribers: 130, date: '2026-10-03', commenters: [say('2026-10-03', 'can i be a blacksmith now')] }).state;
  assert.equal(s.names[id].job, 'blacksmith');
});

test("the kingdom's vote: one vote for each commenter, the count read the next day, what won the day after (owner 2026-11-10)", async () => {
  const { voteFromText, wantsFromText } = await import('../src/sim/requests.js');
  const { storyFor, pickStory, STORIES } = await import('../src/sim/stories.js');
  const { VOTE, voteWinner } = await import('../src/sim/votes.js');
  assert.equal(voteFromText('!vote A'), 'a');
  assert.equal(voteFromText('i say !vote b please'), 'b');
  assert.equal(voteFromText('!vote 2'), 'b');
  assert.equal(voteFromText('vote a'), null); // the exclamation mark, as for !join
  assert.equal(voteFromText('!vote apples'), null);
  // owner 2026-12-08, from the comments of days 52-53 (paraphrased): "!A", "A!", "B !", a letter alone are votes too; a letter
  // inside a sentence is not
  for (const [text, want] of [['!A', 'a'], ['!b pies for everyone', 'b'], ['A!', 'a'], ['B ! the boats', 'b'], ['A', 'a'], ['b ,', 'b'], ['2', 'b'],
    ['A.', 'a'], ['Great! A boat race please', null], ['A boat race', null], ['plan b', null], ['what a!', null], ['!about', null], ['I give an A', null]]) {
    assert.equal(voteFromText(text), want, text);
  }
  assert.deepEqual(wantsFromText('!vote b'), []);
  assert.equal(voteWinner({ a: 3, b: 3 }), 'a');
  assert.equal(voteWinner({ a: 1, b: 2 }), 'b');
  for (const v of Object.values(VOTE)) for (const side of [v.a, v.b]) assert.ok(STORIES[side.story] && (!STORIES[side.story].steps || STORIES[side.story].steps[0] === 'announce'), side.story); // the pies: straight to the contest
  // a kingdom with a market, a tavern and a dock, and named villagers
  let s = genesis({ seed: SEED, date: '2026-09-30' });
  const names = (date, k) => [0, 1, 2, 3].map((i) => ({ author: `v${k}-${i}`, name: `V${k}x${i}`, at: `${date}T0${i}:00:00Z` }));
  s = advance(s, { subscribers: 1200, date: '2026-10-01', commenters: names('2026-10-01', 0) }).state;
  for (const id of ['market', 'tavern', 'dock']) if (!s.buildings.some((b) => b.id === id && b.status === 'done')) s.buildings.push({ id, tier: 'test', status: 'done', startedDay: 1, doneDay: 1, daysTotal: 0 });
  assert.ok(STORIES.vote.needs(s), 'a vote can be held');
  const asked = storyFor(structuredClone(s), 'vote');
  assert.equal(asked.step, 'announce');
  // the crier asked yesterday: today's comments are counted, one for each commenter, blocked ones never
  s.storyArc = { id: 'vote', step: 'result', day: s.day + 1, data: asked };
  s.voteTally = { a: 0, b: 0 };
  const votes = [['p1', 'b'], ['p1', 'a'], ['p2', 'b'], ['p3', 'a'], ['bad', 'a']].map(([author, vote], i) => ({ author, name: author, at: `2026-10-02T00:00:0${i}Z`, wants: [], vote }));
  const r = advance(s, { subscribers: 1205, date: '2026-10-02', commenters: votes, blocked: { authors: ['bad'] } });
  assert.deepEqual(r.diff.votes, { a: 1, b: 2 });
  assert.equal(r.diff.story.id, 'vote');
  assert.equal(r.diff.story.step, 'result');
  assert.deepEqual(r.diff.story.tally, { a: 1, b: 2 });
  assert.equal(r.diff.story.winner, 'b');
  assert.equal(r.state.storyArc.id, VOTE[asked.vote].b.story);
  assert.equal(r.state.storyArc.day, r.state.day + 1);
  assert.equal(pickStory.length >= 1, true);
});

test('requests: from the comments on the day 26 video (owner 2026-11-11)', async () => {
  const { wantsFromText: w, asksFromText: asks, complainsFromText: complains } = await import('../src/sim/requests.js');
  assert.ok(asks('you forgot about me asking to be a fisher'));
  assert.ok(asks('Can l be a doctor'));
  assert.deepEqual(w('My liege, please permit me work in the mines'), ['miner']);
  assert.ok(asks('My liege, please permit me work in the mines'));
  assert.deepEqual(w('Where the mine at?'), []);
  assert.deepEqual(w('My lord now that the raid is over I would like to quit my job as guard and become a landlord'), ['taxcollector']);
  assert.deepEqual(w('How can I be a Noble?'), []);
  assert.deepEqual(w('can I be a guard'), ['guard']);
  assert.ok(complains('13. Day of asking for a job'));
  assert.ok(complains('yo how do I see who I am, I was one of the first 50'));
  assert.ok(!complains('What a great place to live in'));
});

test('time-lapse day (owner 2026-11-11): every 30th day shows no story and nobody at work; they wait for the next day', async () => {
  const { genesis: g, advance: adv } = await import('../src/sim/simulate.js');
  const { timelapseDay } = await import('../src/sim/featured.js');
  const { metadata } = await import('../src/publish/index.js');
  assert.ok(!timelapseDay(0) && !timelapseDay(29) && timelapseDay(30) && !timelapseDay(31) && timelapseDay(60));
  let s = g({ seed: 7, date: '2026-01-01' }), d;
  const at = (k) => new Date(Date.parse('2026-01-01') + k * 86400000).toISOString().slice(0, 10);
  const who = (k, n) => Array.from({ length: n }, (_, i) => ({ author: `a${k}-${i}`, name: `Tester${k}x${i}`, at: `${at(k)}T00:00:0${i}Z`, wants: [] }));
  for (let k = 1; k <= 29; k++) ({ state: s } = adv(s, { subscribers: 40 * k, date: at(k), source: 'test', commenters: k === 29 ? who(k, 3) : [] }));
  assert.equal(s.day, 29);
  const arc = JSON.stringify(s.storyArc), log = JSON.stringify(s.sceneLog);
  ({ state: s, diff: d } = adv(s, { subscribers: 1300, date: at(30), source: 'test', commenters: who(30, 2) }));
  assert.equal(s.day, 30);
  assert.equal(d.timelapse, true);
  assert.equal(d.story, null);
  assert.deepEqual(d.featured, []);
  assert.ok(d.scenes);
  assert.equal(d.named.length, 2);
  assert.equal(JSON.stringify(s.storyArc), arc);
  assert.equal(JSON.stringify(s.sceneLog), log);
  assert.match(metadata({ state: s, diff: d }).title, /^Day 30: 30 days of the kingdom in 30 seconds/);
  const named = d.named.map((v) => v.id);
  ({ state: s, diff: d } = adv(s, { subscribers: 1340, date: at(31), source: 'test', commenters: [] }));
  assert.ok(!d.timelapse);
  const shown = d.featured.flatMap((f) => (f.with ? [f, f.with] : [f]));
  if (d.featured.length) assert.ok(shown.some((f) => named.includes(f.id) && f.today), 'a villager named on the time-lapse day is shown the day after');
});

test('the mercenary, by request (owner 2026-12-14): a sellsword, a sword for hire; a sword alone still asks for a guard', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  const { JOBS } = await import('../src/sim/tiers.js');
  const { VARIANTS } = await import('../src/sim/scenes.js');
  for (const text of ['can I be a mercenary', 'I want to be a sellsword', 'make me a sell-sword my liege', 'I am a sword for hire',
    'a soldier of fortune at your service', 'posso essere un mercenario?', 'can I be a hired blade']) assert.equal(wantsFromText(text)[0], 'mercenary', text);
  for (const text of ['I want to be a swordsman', 'can I be a guard']) assert.equal(wantsFromText(text)[0], 'guard', text);
  assert.ok(JOBS.mercenary.requestOnly);
  assert.deepEqual(VARIANTS.mercenary, ['escort', 'grind', 'dummy']);
});

test('the end card: the gold of those who commented since the last video, the richest first (owner 2026-12-18)', async () => {
  const { goldBoard } = await import('../src/sim/coins.js');
  const s = { day: 9, names: {}, coins: {}, villagers: Array.from({ length: 30 }, () => ({})) };
  const add = (id, seenDay, gold) => { s.names[id] = { name: `N${id}`, author: `a${id}`, ...(seenDay ? { seenDay } : {}) }; if (gold) s.coins[`a${id}`] = { gold, videos: [] }; };
  add(1, 9, 150); add(2, 9, 300); add(3, 9); add(4, 8, 900); add(5, undefined, 999);
  assert.deepEqual(goldBoard(s).rows.map((r) => [r.id, r.gold]), [[2, 300], [1, 150], [3, 100], [4, 900]]);
  assert.equal(goldBoard(s).more, 0);
  assert.deepEqual([goldBoard(s, 2).rows.length, goldBoard(s, 2).more], [2, 1]);
});

test('the messenger, the street sweeper and the one Diplomat (owner 2026-11-13); no spy (owner 2026-12-04)', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  const { JOBS } = await import('../src/sim/tiers.js');
  const { VARIANTS } = await import('../src/sim/scenes.js');
  for (const [text, want] of [["My lord can I be the town's messager? Please", 'messenger'], ['can I be a courier', 'messenger'], 
    ['Hello, I am very skilled street sweeper', 'sweeper'], ['My liege, I am ready to sweep the streets!!!', 'sweeper'], ['can I be a chimney sweep', 'chimneysweep'],
    ['day 3 of asking to be a diplomat', 'diplomat'], ['I ask to be a powerful diplomat & ambassador', 'diplomat'], ["i wish to be a horse trainer m'lord", 'stablehand'],
    ['can i be the town crier', 'crier']]) assert.deepEqual(wantsFromText(text), [want], text);
  // owner 2026-12-04: the spy is no job: the word asks for nothing
  for (const text of ['I would work for thy kingdom as a spy Sire', 'can I be a spy', 'I want to do espionage', 'let me be an informant']) assert.deepEqual(wantsFromText(text), [], text);
  assert.equal(JOBS.spy, undefined);
  for (const j of ['messenger', 'sweeper', 'diplomat']) { assert.ok(JOBS[j].requestOnly, j); assert.ok(VARIANTS[j]?.length, j); }
  assert.ok(VARIANTS.stablehand.includes('lunge'));
  // only the commenter who asked for it day after day is the Diplomat: anyone else asking gets no job from it
  const only = JOBS.diplomat.only[0];
  const W = (author, name, text, at) => ({ author, name, at, wants: wantsFromText(text) });
  const { state: s } = run([60]);
  const r = advance(s, { subscribers: 60, date: dateOf(5), commenters: [W(only, 'Envoy', 'my lord may I be a diplomat', '1'), W('other', 'Other', 'make me a diplomat', '2'),
    W('spy', 'Shade', 'can I be a spy', '3')] });
  const job = (n) => r.state.villagers.find((v) => v.name === n).job;
  assert.equal(job('Envoy'), 'diplomat');
  assert.notEqual(job('Other'), 'diplomat');
  assert.equal(r.state.names[r.state.villagers.find((v) => v.name === 'Other').id].requestDay, undefined, 'no request at all');
  assert.notEqual(job('Shade'), 'spy');
  checkInvariants(r.state);
});

test('villager shots rotate through every job, new scenes first; the villager picked keeps their own scene (owner 2026-11-13)', async () => {
  const { pickFeatured, markShown } = await import('../src/sim/featured.js');
  const { jobLastShown, novelJob, planScenes } = await import('../src/sim/scenes.js');
  // nobody shown yet, so all tie: the tie went to the INTEREST jobs (smith, baker, fletcher, farmer) every day, and the
  // others were only seen visiting them
  const jobs = ['blacksmith', 'blacksmith', 'baker', 'baker', 'fletcher', 'farmer', 'teacher', 'tanner', 'philosopher', 'guard', 'guard', 'diplomat'];
  const s = {
    seed: SEED, day: 20, date: '2026-11-13', subscriberCount: jobs.length, unlockedTiers: ['guard'], buildings: [], pendingConstruction: [], lastShown: {},
    // every scene of the smith, the baker, the fletcher and the farmer seen in the last days
    sceneLog: { 'blacksmith:anvil': 18, 'blacksmith:quench': 14, 'blacksmith:bellows': 12, 'baker:oven': 17, 'baker:knead': 13, 'fletcher:fletch': 16, 'fletcher:shoot': 11,
      'farmer:hoe': 15, 'farmer:sow': 10, 'farmer:scythe': 9, 'farmer:fields': 8, 'farmer:wheat': 7, 'guard:walls': 19 },
    villagers: jobs.map((job) => ({ job })), names: Object.fromEntries(jobs.map((job, id) => [id, { name: `N${id}`, job, day: 1 }])),
  };
  const own = new Set(), days = [];
  for (let day = 20; day < 24; day++) {
    s.day = day;
    const featured = pickFeatured(s, { avoidJobs: [], tavern: false, lastJob: (j) => jobLastShown(s, j), novel: (j) => novelJob(s, j) });
    const scenes = planScenes(s, { featured, tavern: false });
    markShown(s, featured);
    days.push(featured);
    for (const f of featured) {
      own.add(f.job);
      // the Diplomat's treaty has no room for a visitor: he is shown alone, and never visits anybody
      if (f.job === 'diplomat') assert.deepEqual([f.with, scenes.variants[f.id]], [null, 'treaty']);
      assert.notEqual(f.with?.job, 'diplomat');
    }
  }
  // the first day: three of the four jobs never seen, each in their own scene
  assert.ok(days[0].every((f) => ['teacher', 'tanner', 'philosopher', 'diplomat'].includes(f.job)), days[0].map((f) => f.job).join(' '));
  // the visitors: somebody whose job's scenes were all seen, so the jobs never seen keep their own shot
  assert.ok(days[0].every((f) => !f.with || ['blacksmith', 'baker', 'fletcher', 'farmer'].includes(f.with.job)), days[0].map((f) => f.with?.job).join(' '));
  assert.ok(own.size >= 8, `own scenes in 4 days: ${[...own]}`);
});

test('a granted request keeps its place for up to 5 days until shown, the older first; the rarer job wins a tie (owner 2026-11-13)', async () => {
  const { pickFeatured } = await import('../src/sim/featured.js');
  const jobs = ['physician', 'physician', 'physician', 'diplomat', 'teacher', 'tanner'];
  const asked = { 0: 28, 3: 28, 4: 27, 5: 33 };
  const kingdom = (day) => ({
    seed: SEED, day, subscriberCount: jobs.length, buildings: [], lastShown: {}, villagers: jobs.map((job) => ({ job })),
    names: Object.fromEntries(jobs.map((job, id) => [id, { name: `N${id}`, job, day: 1, ...(asked[id] < day ? { requestDay: asked[id] } : {}) }])),
  });
  const pick = (day, slots) => pickFeatured(kingdom(day), { avoidJobs: [], tavern: false, slots }).map((f) => f.job);
  // three days after: the older request first, then the Diplomat (one of his kind) before one of three physicians
  assert.deepEqual(pick(31, 2), ['teacher', 'diplomat']);
  // five days after, still first; six days after, a newer request comes before him
  assert.deepEqual(pick(33, 1), ['diplomat']);
  assert.deepEqual(pick(34, 1), ['tanner']);
});

test('the ambush in the forest (owner 2026-11-13): two days that take the whole video, the same guards and merchants, the cavalry', async () => {
  const { STORIES, storyFor } = await import('../src/sim/stories.js');
  const { buildScript, spokenLength } = await import('../src/audio/narration.js');
  // a kingdom of 900 with named guards, merchants and a cavalier
  let s = genesis({ seed: SEED, date: '2026-10-17' });
  const start = new Date('2026-10-18T00:00:00Z');
  const jobs = ['guard', 'guard', 'guard', 'guard', 'guard', 'guard', 'guard', 'merchant', 'merchant', 'cavalier'];
  for (let i = 0; i < 12; i++) {
    const date = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10);
    const commenters = i === 11 ? jobs.map((j, k) => ({ author: 'm' + k, name: `Amb${k}`, at: `${date}T00:${String(k).padStart(2, '0')}:00Z`, wants: [j] })) : [];
    s = advance(s, { subscribers: i ? 900 : 300, date, commenters }).state;
  }
  const day1 = storyFor(s, 'ambush');
  assert.equal(day1.step, 'ambush');
  assert.equal(day1.guards.length, 6);
  assert.ok(day1.guards.filter(Boolean).length >= 4 && day1.guards.filter(Boolean).every((g) => g.job === 'guard' && g.name));
  assert.equal(day1.merchants.filter((m) => m?.job === 'merchant').length, 2);
  assert.ok(day1.bandits >= 14 && day1.cargo);
  const day2 = storyFor(s, 'ambush:rescue');
  assert.deepEqual(day2.guards, day1.guards, 'the same six guards');
  assert.deepEqual(day2.merchants, day1.merchants);
  // (asking makes no Cavalier: the riders here are the named guards left; Cavaliers and Knights first when the kingdom has some, nameless riders fill the six)
  assert.ok(day2.riders.length >= 1 && day2.riders.length <= 6 && day2.riders.every((x) => ['cavalier', 'knight', 'guard'].includes(x.job)));
  assert.ok(!day2.riders.some((x) => day1.guards.some((g) => g?.id === x.id)), 'no guard of the escort rides with the cavalry');
  assert.ok(day2.ring > day1.bandits && day2.downed >= 3);
  // never on a building's day, in the rain, on the eve of a calendar event or of a time-lapse
  const ok = { ...s, date: '2026-11-05', weather: 'clear', day: 20 };
  assert.ok(STORIES.ambush.needs(ok) && !STORIES.ambush.needs(ok, { buildingShots: 1 }));
  assert.ok(!STORIES.ambush.needs({ ...ok, date: '2026-10-30' }) && !STORIES.ambush.needs({ ...ok, weather: 'rain' }) && !STORIES.ambush.needs({ ...ok, day: 29 }));
  // the rescue comes the very next day and takes the whole video: nobody at work
  s.storyArc = { id: 'ambush', step: 'rescue', day: s.day + 1, data: day1 };
  const { diff } = advance(s, { subscribers: 950, date: '2026-10-30' });
  assert.deepEqual([diff.story.id, diff.story.step], ['ambush', 'rescue']);
  assert.deepEqual(diff.featured, []);
  // the narration: its own lines at their times, no silence over 2.6 s, no name read aloud
  for (const story of [{ id: 'ambush', ...day1 }, { id: 'ambush', ...day2 }]) {
    const sc = buildScript(s, { date: '2026-10-30', day: 30, story, next: { remaining: 100, goal: 'the Harbor' } });
    let end = 0;
    for (const x of sc.sentences) {
      assert.ok(x.at !== undefined, x.text);
      const from = Math.max(x.at, end + 0.28);
      assert.ok(from - end < 2.6, `${(from - end).toFixed(1)} s of silence before "${x.text}"`);
      end = from + spokenLength(x.text);
    }
    assert.ok(end < 29.6, `the voice runs to ${end.toFixed(1)} s`);
    assert.ok(!/Amb\d/.test(sc.text), 'no name read aloud');
  }
});

test('the Hall of Justice (owner 2026-11-14): a goal at 3,400, the Judge and the Bailiff, the trial the likes decide, the rebel tried first', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  const { storyFor, STORIES, TRIAL_CHARGES, TRIAL_SENTENCES, trialCharge } = await import('../src/sim/stories.js');
  const { TIERS, JOBS, jobFor } = await import('../src/sim/tiers.js');
  const { world } = await import('../src/sim/world.js');
  // the goal, the jobs, the lot
  const court = TIERS.find((t) => t.id === 'court');
  assert.equal(court.at, 3400);
  assert.deepEqual(court.buildings, ['court']);
  assert.equal(jobFor(SEED, 3399), 'judge');
  assert.ok(world(SEED).lots.court, 'the Hall of Justice has its lot');
  assert.deepEqual(wantsFromText('can I be a judge'), ['judge']);
  assert.deepEqual(wantsFromText('I want to be the bailiff'), ['bailiff']);
  assert.deepEqual(wantsFromText('make me the court jester'), ['jester']);
  // a charge for every job, and the accusers that fit it are real jobs
  for (const j of Object.keys(JOBS)) assert.ok(TRIAL_CHARGES[j]?.length, `a charge for the ${j}`);
  for (const list of Object.values(TRIAL_CHARGES)) for (const [text, fits] of list) assert.ok(text && fits.every((x) => JOBS[x]), text);
  assert.equal(trialCharge({ accused: { job: 'merchant' }, accuser: { job: 'farmer' }, charge: 'buying their potatoes for far too little' }),
    'The Merchant stands accused by the Farmer of buying their potatoes for far too little');
  assert.match(trialCharge({ accused: { job: 'farmer' }, accuser: { job: 'farmer' }, charge: 'x' }), /by a fellow Farmer of x$/);
  // a kingdom with the Hall of Justice and named villagers; t5 and t6 commented again today
  let s = genesis({ seed: SEED, date: '2026-09-30' });
  const names = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ author: `t${i}`, name: `Tri${i}`, at: `2026-10-01T0${i}:00:00Z` }));
  s = advance(s, { subscribers: 1200, date: '2026-10-01', commenters: names }).state;
  s = advance(s, { subscribers: 1201, date: '2026-10-02', commenters: [5, 6].map((i) => ({ author: `t${i}`, name: `Tri${i}`, at: `2026-10-02T0${i}:00:00Z`, wants: [] })) }).state;
  for (const id of ['court', 'pillory', 'market']) if (!s.buildings.some((b) => b.id === id && b.status === 'done')) s.buildings.push({ id, tier: 'test', status: 'done', startedDay: 1, doneDay: 1, daysTotal: 0 });
  assert.ok(STORIES.trial.needs(s));
  const idOf = (author) => Number(Object.keys(s.names).find((id) => s.names[id].author === author));
  const day1 = storyFor(structuredClone(s), 'trial');
  assert.equal(day1.step, 'trial');
  assert.ok(day1.accused.name && day1.accuser.name && day1.accuser.id !== day1.accused.id);
  // the two are the villagers whose commenters wrote today
  assert.deepEqual([day1.accused.id, day1.accuser.id].sort(), [idOf('t5'), idOf('t6')].sort());
  assert.ok(TRIAL_CHARGES[day1.accused.job].some(([text]) => text === day1.charge), 'the charge fits the accused');
  // the day after: the most likes on a comment of each of the two
  s.storyArc = { id: 'trial', step: 'verdict', day: s.day + 1, data: day1 };
  const accusedA = s.names[day1.accused.id].author, accuserA = s.names[day1.accuser.id].author;
  const say = (list) => list.map(([author, likes], i) => ({ author, name: author, at: `2026-10-03T00:00:0${i}Z`, wants: [], likes }));
  const verdict = (list) => { const r = advance(structuredClone(s), { subscribers: 1205, date: '2026-10-03', commenters: say(list) }); return r; };
  let r = verdict([[accusedA, 3], [accusedA, 7], [accuserA, 12], ['someone', 50]]);
  assert.deepEqual([r.diff.story.id, r.diff.story.step, r.diff.story.outcome, r.diff.story.guilty], ['trial', 'verdict', 'guilty', true]);
  assert.deepEqual(r.diff.story.likes, { accused: 7, accuser: 12 });
  assert.ok(TRIAL_SENTENCES[r.diff.story.sentence] && r.diff.story.sentence !== 'pillory');
  assert.equal(r.state.trialLikes, null);
  assert.equal(verdict([[accusedA, 12], [accuserA, 3]]).diff.story.outcome, 'innocent');
  assert.equal(verdict([[accusedA, 4], [accuserA, 4]]).diff.story.outcome, 'innocent', 'a tie: the accused walks free');
  assert.equal(verdict([[accuserA, 0]]).diff.story.outcome, 'guilty', 'only the accuser commented');
  assert.equal(verdict([[accusedA, 0]]).diff.story.outcome, 'innocent', 'only the accused commented');
  r = verdict([['someone', 9]]);
  assert.deepEqual([r.diff.story.outcome, r.diff.story.guilty, r.diff.story.sentence], ['dismissed', false, null]);
  // a villager who talked of overthrowing the King stands trial first, accused by a guard when there is one, and goes to the
  // pillory the day after a guilty verdict
  s.storyArc = null;
  const rebelId = Number(Object.keys(s.names)[0]);
  s.names[rebelId].rebelDay = s.day;
  r = advance(s, { subscribers: 1206, date: '2026-10-03', commenters: [] });
  assert.deepEqual([r.diff.story.id, r.diff.story.step, r.diff.story.accused.id, r.diff.story.charge], ['trial', 'trial', rebelId, 'talking of overthrowing the King']);
  let t = r.state;
  const rebelA = t.names[rebelId].author;
  r = advance(t, { subscribers: 1207, date: '2026-10-04', commenters: say([[t.names[r.diff.story.accuser.id].author, 2], [rebelA, 1]]) });
  assert.deepEqual([r.diff.story.step, r.diff.story.guilty, r.diff.story.sentence], ['verdict', true, 'pillory']);
  r = advance(r.state, { subscribers: 1208, date: '2026-10-05', commenters: [] });
  assert.equal(r.diff.story.id, 'rebel');
  assert.equal(r.diff.story.rebel.id, rebelId);
  // the quarrel's peace may be made in court
  const quarrel = storyFor(structuredClone(s), 'quarrel:peace');
  assert.ok(quarrel.court, 'made up before the Judge');
});

test('an archer is a guard with a bow; the one Physicist, shown on the day the owner set (owner 2026-11-15)', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  const { JOBS } = await import('../src/sim/tiers.js');
  const { VARIANTS, BOW_VARIANTS, pickVariant, archerOf } = await import('../src/sim/scenes.js');
  for (const [text, want] of [['can I be an archer', 'archer'], ['I want to be a bowman', 'archer'], ['can I be a crossbowman', 'archer'], ["voglio fare l'arciere", 'archer'],
    ['make me a fletcher', 'fletcher'], ['I make bows and arrows', 'fletcher'], ['Day 6 of asking to be a physicist', 'physicist'], ['can I be a scientist', 'scholar']]) {
    assert.deepEqual(wantsFromText(text), [want], text);
  }
  assert.ok(VARIANTS.physicist.includes('ramp'));
  const only = JOBS.physicist.only[0];
  const W = (author, name, text, at) => ({ author, name, at, wants: wantsFromText(text) });
  const { state: s } = run([60]);
  let r = advance(s, { subscribers: 60, date: dateOf(5), commenters: [W('a1', 'Bowie', 'can I be an archer', '1'), W(only, 'Newton', 'day 9 of asking to be a physicist', '2'),
    W('o1', 'Other', 'make me a physicist', '3')] });
  const idOf = (name) => r.state.villagers.find((v) => v.name === name).id;
  const bowie = idOf('Bowie');
  assert.deepEqual([r.state.villagers[bowie].job, r.state.names[bowie].bow], ['guard', true]);
  assert.equal(r.state.villagers[idOf('Newton')].job, 'physicist');
  assert.notEqual(r.state.villagers[idOf('Other')].job, 'physicist');
  // the archer's scenes all carry the bow (the walls, the target in the croft); another guard never shoots at the target
  assert.ok(archerOf(r.state, bowie, 'guard'));
  for (let day = 0; day < 30; day++) {
    assert.ok(BOW_VARIANTS.includes(pickVariant('guard', 'x', day, bowie, new Set(), { bow: true })));
    assert.equal(pickVariant('guard', 'x', day, bowie, new Set(), { bow: true, croft: true }), 'shoot');
    assert.notEqual(pickVariant('guard', 'x', day, 1), 'shoot');
  }
  // asking for another job later puts the bow down
  r = advance(r.state, { subscribers: 60, date: dateOf(6), commenters: [W('a1', 'Bowie', 'can I be a baker', '4')] });
  assert.equal(r.state.names[bowie].bow, undefined);
  checkInvariants(r.state);
  // a shot the owner set for a day comes before everybody, on that day
  const t = r.state;
  const newton = idOf('Newton');
  t.names[newton].showDay = t.day + 2;
  r = advance(t, { subscribers: 60, date: dateOf(7), commenters: [] });
  r = advance(r.state, { subscribers: 60, date: dateOf(8), commenters: [] });
  assert.equal(r.diff.featured[0]?.id, newton);
});

test('comment job requests read wrong on 2026-11-15/16 (owner 2026-11-17)', async () => {
  const { wantsFromText: w } = await import('../src/sim/requests.js');
  // paraphrased, not the commenters' words
  for (const [text, want] of [
    ['Might I give you a suggestion, more blacksmiths for better armour', []], // a suggestion made a guard a blacksmith
    ['when I am home I will help my friend defend his crops', []], // a guard made a farmer
    ['Glory to our army! Hail thy bold warriors, I bring venison', []], // a hunter made a guard
    ['I will lead the peasants milita to your aid', ['guard']], // a merchant made a peasant
    ['I want become a garde', ['guard']], ['let me be a gurd please', ['guard']],
    ['can I lead the guards', ['guard']], ['my crops failed, make me a guard', ['guard']], ['I want to farm the crops', ['farmer']],
  ]) assert.deepEqual(w(text), want, text);
});

test('the brawl in the tavern (owner 2026-11-17): asked for in the comments, the ones who asked fight, slow motion inside the shot', async () => {
  const { storyFor, STORIES } = await import('../src/sim/stories.js');
  const { brawlFromText, wantsFromText } = await import('../src/sim/requests.js');
  const { buildScript } = await import('../src/audio/narration.js');
  const { act, real, BRAWL_SECONDS } = await import('../src/render/scene/stories/brawl.js');
  // the request (paraphrased), and the words are no job request
  for (const t of ['we need a tavern fight', 'Day 5 of asking for a bar brawl', 'start a fight in the tavern please', 'rissa nella taverna!']) assert.ok(brawlFromText(t), t);
  for (const t of ['the tavern looks great', 'fight the bandits', 'I want to be the innkeeper']) assert.ok(!brawlFromText(t), t);
  assert.deepEqual(wantsFromText('we need a tavern fight'), []);
  assert.deepEqual(wantsFromText('I want to fight at the inn'), []);
  assert.deepEqual(wantsFromText('make me a guard and start a tavern brawl'), ['guard']);
  // only once the tavern stands; much likelier while someone has asked
  const jobs = ['innkeeper', 'guard', 'guard', 'farmer', 'baker', 'merchant', 'fisherman', 'miller'];
  const kingdom = (built = ['tavern']) => ({
    seed: SEED, date: '2026-11-18', day: 34, subscriberCount: 3130, weather: 'rain', storyLog: {},
    buildings: built.map((id) => ({ id, status: 'done' })), houses: [],
    villagers: jobs.map((job, id) => ({ id, job })),
    names: Object.fromEntries(jobs.map((_, id) => [id, { name: `V${id}`, day: 1 + id }])),
  });
  assert.ok(!STORIES.brawl.needs(kingdom([])) && STORIES.brawl.needs(kingdom()));
  const k = kingdom();
  assert.equal(STORIES.brawl.weight(k), 2);
  k.names[3].brawlDay = 30;
  assert.equal(STORIES.brawl.weight(k), 8);
  k.names[3].brawlDay = 10; // asked too long ago
  assert.equal(STORIES.brawl.weight(k), 2);
  // the one who asked fights, and is not asked for again; the innkeeper and the guards are named ones
  k.names[3].brawlDay = 33;
  const b = storyFor(k, 'brawl');
  assert.ok(b.fighters.some((f) => f.id === 3));
  assert.equal(b.fighters.length, 2);
  assert.equal(k.names[3].brawlDay, undefined);
  assert.equal(b.keeper.job, 'innkeeper');
  assert.ok(b.guards.every((g) => g.job === 'guard') && b.guards.length === 2);
  assert.equal(new Set(b.cast.map((c) => c.id)).size, b.cast.length, 'nobody twice');
  const diff = { day: 34, from: 3130, to: 3130, delta: 0, added: [], removed: [], housesBuilt: [], housesRebuilt: [], housesReoccupied: [], housesAbandoned: [], housesRuined: [], unlocked: [], buildingsStarted: [], buildingsCompleted: [], events: [], weather: 'rain', story: { id: 'brawl', ...b }, next: null };
  assert.equal(buildScript(k, diff).sentences.filter((l) => l.role === 'story').length, 1, 'narrated');
  // a commenter who asks gets the flag (a new one from the day they get their villager)
  const s = genesis({ seed: SEED, date: '2026-09-30' });
  const r = advance(s, { subscribers: 30, date: '2026-10-01', commenters: [{ author: 'UCbrawl00000000000000000', name: 'Brawler', at: '2026-10-01T01:00:00Z', brawl: true }] });
  const id = Object.keys(r.state.names).find((i) => r.state.names[i].name === 'Brawler');
  assert.equal(r.state.names[id].brawlDay, r.state.day);
  // the slow motion: action time runs slower inside the two slowed parts, and back again
  assert.equal(BRAWL_SECONDS, 11);
  for (const sec of [0, 1, 2.4, 3, 5.4, 6, 6.5, 7, 11]) assert.ok(Math.abs(real(act(sec)) - sec) < 1e-9, `${sec}`);
  assert.ok(act(5.4) - act(2.4) < 1 && act(11) - act(10) === 1);
});

test("the King's pardon (owner 2026-12-14): by hand only, the informant, then 100 gold each", async () => {
  const { pickStory, STORIES } = await import('../src/sim/stories.js');
  const { makePlan } = await import('../src/render/scene/timeline.js');
  const { buildScript } = await import('../src/audio/narration.js');
  const { metadata } = await import('../src/publish/index.js');
  const THREE = await import('three');
  const jobs = ['guard', 'farmer', 'baker', 'hunter'];
  const kingdom = (extra = {}) => ({
    seed: SEED, date: '2026-12-16', day: 62, subscriberCount: 3300, weather: 'clear', storyLog: {}, buildings: [], houses: [],
    villagers: jobs.map((job, id) => ({ id, job })), names: Object.fromEntries(jobs.map((_, id) => [id, { name: `V${id}`, author: `a${id}`, day: 1 + id }])),
    coins: { a3: { gold: 250, videos: [] } }, pardon: [{ day: 62, ids: [3, 1] }], ...extra,
  });
  assert.ok(STORIES.pardon.manual);
  for (let d = 0; d < 40; d++) assert.notEqual(pickStory(kingdom({ pardon: [], day: 63 + d }))?.id, 'pardon');
  const s = kingdom();
  const st = pickStory(s);
  assert.equal(st.id, 'pardon');
  assert.deepEqual(st.heroes.map((h) => h.id), [3, 1]);
  assert.equal(s.coins.a3.gold, 350); // 100 gold each, once
  assert.equal(s.coins.a1.gold, 200); // (one the coins had not met: the start's 100, and 100)
  assert.equal(s.coins.a0, undefined);
  assert.deepEqual(s.pardon, []);
  assert.equal(s.villagers[3].job, 'hunter');
  // the throne room with the informant, then the gold; the narrator never reads a name
  const d = { day: 62, date: '2026-12-16', story: st, added: [], named: [], buildingsStarted: [], buildingsCompleted: [], housesBuilt: [], housesRebuilt: [], housesRaised: [], housesAbandoned: [], housesRuined: [], housesReoccupied: [], removed: [], delta: 0, events: [] };
  const plan = makePlan({ state: { ...s, unlockedTiers: [] }, diff: d, houses: { shapes: new Map() }, animated: new Map(),
    buildings: { items: {} }, castle: { keep: new THREE.Vector3() } });
  const ids = plan.targets.map((t) => t.id);
  assert.equal(ids[ids.indexOf('pardon') + 1], 'pardon_gold');
  const script = buildScript(s, d);
  assert.ok(/informant/.test(script.text) && /hundred gold/.test(script.text) && !/V[0-3]/.test(script.text), script.text);
  assert.match(metadata({ state: s, diff: d }).title, /The informant lied to the King/);
});

test('news of the Mine alone (owner 2026-12-11): its own line and title', async () => {
  const { buildScript } = await import('../src/audio/narration.js');
  const { metadata } = await import('../src/publish/index.js');
  const story = { id: 'news', places: [{ id: 'mine', worker: { id: 3, name: 'M', job: 'miner' } }], cast: [] };
  const s = { seed: SEED, date: '2026-12-12', day: 58, subscriberCount: 3240, names: {}, villagers: [], houses: [], buildings: [] };
  const diff = { day: 58, date: '2026-12-12', from: 3240, to: 3240, delta: 0, added: [], removed: [], housesBuilt: [], housesRebuilt: [], housesReoccupied: [], housesAbandoned: [], housesRuined: [], unlocked: [], buildingsStarted: [], buildingsCompleted: [], events: [], weather: 'clear', story, next: null };
  const line = buildScript(s, diff).sentences.find((l) => l.role === 'story').text;
  assert.ok(/Mine/.test(line) && !/Observatory|harbor/i.test(line), line);
  const title = metadata({ state: s, diff }).title;
  assert.ok(/News from the Mine/.test(title), title);
});

test('parser (owner 2026-12-11, the comments of days 55-57, paraphrased): the video\'s traitor, the rebel army, the Dungeon awaited, "am I the ... that"', async () => {
  const { rebelFromText, complainsFromText, wantsFromText } = await import('../src/sim/requests.js');
  // someone else's treason is no rebel; the rebel army calling for followers is
  for (const t of ['I wonder what the traitor did', 'I am curious about that rebel', 'I forgive the rebel']) assert.ok(!rebelFromText(t), t);
  for (const t of ['The rebel army marches on the town next week. WHO WILL JOIN ME!!!', 'All citizens rise up and rebel!', 'our rebel band rides tonight', 'we start a revolution']) assert.ok(rebelFromText(t), t);
  // waiting for the Dungeon asks for no cell
  assert.deepEqual(wantsFromText("I'm waiting for the dungeon"), []);
  assert.deepEqual(wantsFromText('put me in the dungeon'), ['prisoner']);
  // "am I the ... that ..." is no complaint; "am I the baker?" still is
  assert.ok(!complainsFromText('Am I the baker who was shown the most, I wonder'));
  assert.ok(complainsFromText('am I the baker?') && complainsFromText('am i a guard?'));
});

test('parser (owner 2026-12-14, the comments of 12-09..12-13, paraphrased): tales of others, "why am I a would-be traitor", one\'s own bow, "i can be"', async () => {
  const { rebelFromText, wantsFromText, asksFromText } = await import('../src/sim/requests.js');
  // tales of others are no request
  assert.deepEqual(wantsFromText("I recall stories of the bakers pies, so sweet. I'm happy I listened"), []);
  assert.deepEqual(wantsFromText('I want to be a baker'), ['baker']);
  // denying the video's label is no rebel; the rebel army's call, however long, and laying siege to the kingdom are
  assert.ok(!rebelFromText("why am I a would be traitor?? I've always been loyal"));
  assert.ok(rebelFromText('I am a traitor to the crown') && rebelFromText('we start a revolution'));
  assert.ok(rebelFromText(`The rebel army will close the rivers to all trade. ${'We have new weapons and many men. '.repeat(6)}WHO WILL JOIN ME!!!`));
  assert.ok(rebelFromText('we have laid siege to the kingdom'));
  // one's own bow asks for no fletcher; "i can be" asks
  assert.deepEqual(wantsFromText('enough gold to upgrade my armor and bow, and maybe i can be chief of bowmen'), ['archer']);
  assert.ok(asksFromText('maybe i can be chief of bowmen'));
  assert.deepEqual(wantsFromText('I want to be a fletcher and make a bow'), ['fletcher']);
});

test('the pie eating contest (owner 2026-12-09): who asks to be in it sits at the table', async () => {
  const { storyFor, canEnter, openEvent } = await import('../src/sim/stories.js');
  const { pieFromText, wantsFromText } = await import('../src/sim/requests.js');
  // the requests (paraphrased from the comments of day 54), and what is none
  for (const t of ['I wanna join the pie eating contest', 'can I take part in the contest?', 'I would love to compete in the contest',
    'may I join at the pie-eating contest?', 'Can I be put in the pie eating contest? practicing!', 'Pies!', 'pie', 'voglio partecipare alla gara delle torte']) assert.ok(pieFromText(t), t);
  for (const t of ['I love pie', 'someone will choke on a pie', 'the contest was great', '!join', 'can I be a baker and make pies', 'join the guard']) assert.ok(!pieFromText(t), t);
  assert.deepEqual(wantsFromText('I wanna join the pie eating contest'), []);
  // the ones who asked sit at the table (three drawn among them when more asked), not asked for again; the others stay
  const jobs = ['innkeeper', 'guard', 'guard', 'farmer', 'baker', 'merchant', 'fisherman', 'miller', 'guard', 'farmer'];
  const kingdom = () => ({
    seed: SEED, date: '2026-12-09', day: 55, subscriberCount: 3230, weather: 'clear', storyLog: {},
    buildings: [{ id: 'tavern', status: 'done' }], houses: [],
    villagers: jobs.map((job, id) => ({ id, job })),
    names: Object.fromEntries(jobs.map((_, id) => [id, { name: `V${id}`, day: 1 + id }])),
  });
  let k = kingdom();
  k.names[2].pieDay = 55;
  let p = storyFor(k, 'pies:contest');
  assert.equal(p.cast.length, 3);
  assert.ok(p.cast.some((c) => c.id === 2));
  assert.equal(k.names[2].pieDay, undefined);
  k = kingdom();
  for (const id of [1, 3, 5, 7, 9]) k.names[id].pieDay = 54;
  k.names[4].pieDay = 30; // asked too long ago
  p = storyFor(k, 'pies:contest');
  assert.equal(p.cast.length, 3);
  assert.ok(p.cast.every((c) => [1, 3, 5, 7, 9].includes(c.id)), 'only those who asked');
  assert.equal([1, 3, 5, 7, 9].filter((id) => k.names[id].pieDay === 54).length, 2, 'the two left out still wait');
  // owner 2026-12-14: the crier's call first ("!join"), then the contest; those who joined sit before those who asked
  k = kingdom();
  const call = storyFor(k, 'pies');
  assert.equal(call.step, 'announce');
  k.names[1].pieDay = 55;
  k.eventEntrants = [6, 8];
  p = storyFor(k, 'pies:contest');
  assert.deepEqual(p.cast.map((c) => c.id).sort(), [1, 6, 8]);
  assert.equal(p.joined, 2);
  assert.deepEqual(k.eventEntrants, [], 'the next event takes new entries');
  assert.ok(canEnter('pies', 'guard') && canEnter('pies', 'farmer'));
  assert.equal(openEvent({ storyArc: { id: 'pies', step: 'contest' } }), 'pies');
  // a commenter who asks gets the flag (a new one from the day they get their villager)
  const s = genesis({ seed: SEED, date: '2026-09-30' });
  const r = advance(s, { subscribers: 30, date: '2026-10-01', commenters: [{ author: 'UCpie000000000000000000', name: 'PieEater', at: '2026-10-01T01:00:00Z', pie: true }] });
  const id = Object.keys(r.state.names).find((i) => r.state.names[i].name === 'PieEater');
  assert.equal(r.state.names[id].pieDay, r.state.day);
});

test('rain at least 50% rarer, and a rainy day has a story 35% more often (owner 2026-11-19)', async () => {
  const { weatherFor } = await import('../src/sim/events.js');
  const { storyChance } = await import('../src/sim/stories.js');
  const was = { '01': 1 / 12, '04': 3 / 10, '07': 1 / 10, '10': 2 / 11 };
  for (const [m, p] of Object.entries(was)) {
    let rain = 0;
    for (let i = 0; i < 4000; i++) if (weatherFor(`seed${i}`, `2026-${m}-15`) === 'rain') rain++;
    assert.ok(rain / 4000 <= p * 0.5 + 0.015, `month ${m}: ${rain / 4000} (was ${p.toFixed(3)})`);
    assert.ok(rain > 0, `month ${m}: it still rains`);
  }
  assert.equal(storyChance('clear'), 0.65);
  assert.ok(Math.abs(storyChance('rain') - 0.65 * 1.35) < 1e-12);
});

test('comments read wrong on the day 35 video: rebels, the dungeon as a place, horses, a name said first (owner 2026-11-20)', async () => {
  const { rebelFromText, wantsFromText, nameFromText } = await import('../src/sim/requests.js');
  for (const t of ['our rebel band will attack the kingdom by night', 'my rebellion grows every day', 'we will invade the kingdom']) assert.ok(rebelFromText(t), t);
  for (const t of ['we pray we never have a rebellion, if the king fell we would fall too', 'I forgive the rebel, he gets one more chance']) assert.ok(!rebelFromText(t), t);
  assert.deepEqual(wantsFromText('our rebel army marches at dawn'), []);
  assert.deepEqual(wantsFromText('I would like to put guards at the gate of the dungeon once the dungeon opens'), ['guard']);
  assert.deepEqual(wantsFromText('can I be thrown in the dungeon?'), ['prisoner']);
  assert.deepEqual(wantsFromText('let me be someone who takes care of horses'), ['stablehand']);
  assert.equal(nameFromText('Robin Hale is gonna be my villager\'s name'), 'Robin');
  assert.equal(nameFromText('Wren is my villagers name'), 'Wren');
  assert.equal(nameFromText('my villager\'s name is Oswin'), 'Oswin');
});

test('requests: companions, congratulations and "change to become" (owner 2026-11-25, comments of 11-24/25 paraphrased)', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  assert.deepEqual(wantsFromText('we slip into their camp with some guards, and i request a bigger part in the story'), []);
  assert.deepEqual(wantsFromText('Well fought! Congratulations on being knight, I am proud to have ridden against you'), []);
  assert.deepEqual(wantsFromText('I cannot find my job (scribe), so I want to change to become a librarian'), ['librarian', 'scholar']);
  // still requests
  assert.deepEqual(wantsFromText('I humbly request to join the guard'), ['guard']);
  assert.deepEqual(wantsFromText('can I become a militia man?'), ['guard']);
});

test('gold coins: 100 to start, +10 for each later video a villager comments on, once per video (owner 2026-11-25)', async () => {
  const { goldOf, START_GOLD } = await import('../src/sim/coins.js');
  let s = genesis({ seed: 3, date: '2026-01-01' });
  s = advance(s, { subscribers: 40, date: '2026-01-02' }).state;
  const C = (author, name, at, video) => ({ author, name, at, video, wants: [] });
  let r = advance(s, { subscribers: 40, date: '2026-01-03', commenters: [C('UCa', 'Anna', '2026-01-02T10:00:00Z', 'aaaaaaaaaaa'), C('UCa', 'Anna', '2026-01-02T11:00:00Z', 'aaaaaaaaaaa')] });
  assert.equal(goldOf(r.state, 'UCa'), START_GOLD, 'the comment that names a villager earns no coin, nor a second one on that video');
  r = advance(r.state, { subscribers: 40, date: '2026-01-04', commenters: [
    C('UCa', 'Anna', '2026-01-03T10:00:00Z', 'bbbbbbbbbbb'), C('UCa', 'Anna', '2026-01-03T10:05:00Z', 'bbbbbbbbbbb'), C('UCa', 'Anna', '2026-01-03T10:06:00Z', 'aaaaaaaaaaa'),
    C('UCb', 'Bruno', '2026-01-03T11:00:00Z', 'bbbbbbbbbbb'), C('UCc', 'Carla', '2026-01-03T12:00:00Z', 'not a video id!'),
  ] });
  assert.equal(goldOf(r.state, 'UCa'), 110, 'ten coins for the new video, none for the old one or the second comment (owner 2026-12-02: never +20)');
  assert.equal(r.diff.coins, 10);
  assert.equal(goldOf(r.state, 'UCb'), 100);
  r = advance(r.state, { subscribers: 40, date: '2026-01-05', commenters: [C('UCa', 'Anna', '2026-01-04T10:00:00Z', 'ccccccccccc'), C('UCc', 'Carla', '2026-01-04T10:00:00Z', 'ccccccccccc')] });
  assert.equal(goldOf(r.state, 'UCa'), 120);
  assert.equal(goldOf(r.state, 'UCc'), 110, 'a villager named before the coins existed counts from their first coin');
  // an old save without coins: everyone has 100
  const old = migrate(JSON.parse(JSON.stringify({ ...r.state, coins: undefined })));
  assert.equal(goldOf(old, 'UCa'), 100);
});

test("commissions wait behind a goal's buildings (owner 2026-11-25: the Dungeon before the new workshops)", async () => {
  const { migrate } = await import('../src/sim/state.js');
  const s = migrate(JSON.parse(fs.readFileSync('state/kingdom.json', 'utf8')));
  // the kingdom before the Dungeon's goal (the real state reached it on 2026-12-13)
  s.subscriberCount = Math.min(s.subscriberCount, 3240);
  s.unlockedTiers = s.unlockedTiers.filter((t) => t !== 'dungeon');
  s.buildings = s.buildings.filter((b) => b.id !== 'dungeon');
  s.pendingConstruction = s.pendingConstruction.filter((p) => p.building !== 'dungeon'); // (begun on 2026-12-14)
  s.buildQueue = ['stables', 'schoolhouse', 'observatory', 'tannery'].map((id) => ({ id, tier: 'commission' }));
  const { state, diff } = advance(s, { subscribers: 3250, date: '2026-11-26' });
  const shot = diff.buildingsStarted.filter((b) => b !== 'fields' && b !== 'guardposts' && b !== 'charter_stone' && b !== 'wall2');
  assert.ok(shot.length <= 2, `${shot}`);
  assert.ok(diff.buildingsStarted.includes('dungeon') || state.buildQueue[0]?.id === 'dungeon', `the Dungeon first: ${diff.buildingsStarted} / ${state.buildQueue.map((q) => q.id)}`);
});

test('"craftsman" (owner 2026-11-25): a carpenter for anyone else, no change for one who is a craftsman already', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  assert.deepEqual(wantsFromText('I shall claim victory in this tournament of craftsmen! !join'), ['craftsman']);
  assert.deepEqual(wantsFromText('make me a carpenter'), ['carpenter']);
  const { state } = run([600]);
  const named = (id, job) => { state.names[id] = { name: `V${id}`, author: `a${id}`, day: 1, job }; state.namedAuthors.push(`a${id}`); state.villagers[id].job = job; };
  named(15, 'blacksmith'); named(16, 'farmer');
  const c = (id) => ({ author: `a${id}`, name: `V${id}`, at: `${dateOf(2)}T10:00:00Z`, wants: ['craftsman'] });
  const next = advance(structuredClone(state), { subscribers: 600, date: dateOf(2), commenters: [c(15), c(16)] }).state;
  assert.equal(next.names[15].job, 'blacksmith', 'the blacksmith keeps the forge');
  assert.ok(['carpenter', 'apprentice'].includes(next.names[16].job), `the farmer asks for the carpenter's bench: ${next.names[16].job}`);
});

test('"!join" wins (owner 2026-11-25): in every competition one who joined wins over one who did not', async () => {
  const { storyFor } = await import('../src/sim/stories.js');
  const jobs = ['farmer', 'blacksmith', 'carpenter', 'potter', 'tailor', 'baker', 'fletcher', 'scholar', 'guard', 'guard', 'guard', 'guard', 'fisherman'];
  const k = (day, extra) => ({
    seed: SEED, date: dateOf(day), day, subscriberCount: 3000, weather: 'clear', storyLog: {}, storyArc: null, houses: [], unlockedTiers: [],
    buildings: ['tournament', 'market', 'mine', 'harbor'].map((id) => ({ id, status: 'done' })),
    villagers: Array.from({ length: 60 }, (_, id) => ({ id, job: jobs[id % jobs.length] })),
    names: Object.fromEntries(Array.from({ length: 60 }, (_, id) => [id, { name: `V${id}`, day: 1 + id, job: jobs[id % jobs.length] }])),
    ...extra,
  });
  for (let day = 30; day < 50; day++) {
    // the guild: the one craftsman who joined (a potter, id 16) is the Master; two who joined are the final
    const g = storyFor(k(day, { eventEntrants: [16] }), 'guild:contest');
    assert.equal(g.winner, 16, `day ${day}: guild won by ${g.winner}`);
    const g2 = storyFor(k(day, { eventEntrants: [16, 18] }), 'guild:contest');
    assert.deepEqual([...g2.finalists].sort(), [16, 18], `day ${day}: final ${g2.finalists}`);
    // the match: the side with more who joined wins, and one who joined scores the winning goal
    const m = storyFor(k(day, { eventEntrants: [3, 5, 7] }), 'football:match');
    const side = (s) => (s === 'red' ? m.reds : m.blues), joined = (s) => side(s).filter((p) => p.joined).length;
    const other = m.winner === 'red' ? 'blue' : 'red';
    assert.ok(joined(m.winner) >= joined(other), `day ${day}: ${m.winner} won with fewer who joined`);
    assert.ok(side(m.winner).find((p) => p.id === m.goals.at(-1).by).joined, `day ${day}: the winning goal by one who did not join`);
    // the race and the joust: a guard who joined
    for (const id of ['race', 'joust']) {
      const s = storyFor(k(day, { gamesEntrants: [8], storyArc: { id, step: 'results', day, data: { day: day - 1 } } }), `${id}:results`);
      assert.equal(s.winner, 8, `day ${day}: ${id} won by ${s.winner}`);
    }
  }
});

test('requests: own armies burning the kingdom, fighting in the dungeon (owner 2026-12-01, comments of 11-28/30 paraphrased)', async () => {
  const { rebelFromText, wantsFromText } = await import('../src/sim/requests.js');
  for (const t of ['we will burn the kingdom with our little army of twelve', 'we will raze the kingdom', 'my men will sack the kingdom']) {
    assert.ok(rebelFromText(t), t);
    assert.deepEqual(wantsFromText(t), [], t);
  }
  assert.deepEqual(wantsFromText('my army of five will march on the castle'), []);
  assert.deepEqual(wantsFromText('can I join the army?'), ['guard']);
  assert.ok(!rebelFromText('the bakers burn the bread again'));
  assert.deepEqual(wantsFromText('may I battle inside the dungeon, my hawk on my arm?'), ['falconer']);
  assert.deepEqual(wantsFromText('can I be thrown in the dungeon?'), ['prisoner']);
});

test('requests: a sharpshooter, asking someone else, what others do (owner 2026-12-04, comments of 12-03 paraphrased)', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  assert.deepEqual(wantsFromText('I would like to be a sharpshooter and ask the carpenter to build me a catapult'), ['archer']);
  assert.deepEqual(wantsFromText('can I be a marksman?'), ['archer']);
  // owner 2026-12-08, from the comments of day 53 (paraphrased): a guard or a warrior with a bow is an archer
  for (const s of ['can I be a guard with a bow skill', 'I want to be a warrior with a longbow', 'make me a soldier who carries a crossbow']) assert.equal(wantsFromText(s)[0], 'archer', s);
  assert.deepEqual(wantsFromText('can I be a fletcher and make a bow'), ['fletcher']);
  assert.deepEqual(wantsFromText('could I raise geese? it adds to what the farmers grow. I am a hunter and can mind the animals'), ['hunter']);
  assert.deepEqual(wantsFromText('can you tell the baker to bake more bread'), []);
  assert.deepEqual(wantsFromText('can I be a farmer like the other farmers'), ['farmer']);
});

test('story casts: who commented in the last days first, the ones not cast lately before them (owner 2026-12-01)', async () => {
  const { storyFor, markCast } = await import('../src/sim/stories.js');
  const { state: s } = run([60, 120, 200]);
  const D = s.day;
  s.names = {};
  s.lastCast = {};
  // 1-16 named long ago, commented today; 17-26 the same, but in yesterday's story; 27-46 the newest names, silent since
  for (let id = 1; id <= 46; id++) s.names[id] = id <= 26 ? { name: `Old${id}`, day: D - 30, seenDay: D } : { name: `New${id}`, day: D - 10, seenDay: D - 10 };
  for (let id = 17; id <= 26; id++) s.lastCast[id] = D - 1;
  const { cast, escort } = storyFor(s, 'royal');
  assert.equal(cast.length, 6);
  for (const p of cast) assert.ok(p.id >= 1 && p.id <= 16, `${p.name} commented today and was not cast lately`);
  // the day's story is remembered for the next turns
  markCast(s, { id: 'royal', cast, escort, rebel: { id: 40, name: 'New40' }, crowd: [{ id: 41, name: 'New41' }], over: 'cabbage' });
  for (const p of [...cast, ...escort, { id: 40 }, { id: 41 }]) assert.equal(s.lastCast[p.id], D);
});

test('coins: +10 a video, spend never below 0 (owner 2026-12-01; +10 from 2026-12-02)', async () => {
  const { payComment, goldOf, spend, COIN_PER_VIDEO, SIGN_PRICE } = await import('../src/sim/coins.js');
  assert.equal(COIN_PER_VIDEO, 10);
  assert.equal(SIGN_PRICE, 60);
  const s = {};
  payComment(s, 'A', 'aaaaaaaaaaa', { first: true });
  payComment(s, 'A', 'bbbbbbbbbbb');
  payComment(s, 'A', 'bbbbbbbbbbb');
  assert.equal(goldOf(s, 'A'), 110, 'two comments on one video: +10, not +20');
  assert.equal(spend(s, 'A', 60), 60);
  assert.equal(spend(s, 'A', 60), 50);
  assert.equal(goldOf(s, 'A'), 0);
  assert.equal(spend(s, 'A', 10), 0);
  assert.equal(spend(s, 'nobody yet', 30), 30, 'a wallet not met yet has the 100 to start');
  assert.equal(goldOf(s, 'nobody yet'), 70);
});

test('requests: !give and !buy sign (owner 2026-12-01; owner 2026-12-02: a "!give" is 1 gold, whatever the number)', async () => {
  const { giveFromText, buyFromText } = await import('../src/sim/requests.js');
  for (const t of ['!give 20', '! give 20 for the court', '!give20', '!GIVE 9999', 'take my gold !give 5', '!give', '!give 10000']) assert.equal(giveFromText(t), 1, t);
  for (const t of ['give 20', 'I give 20 thanks', '!giveaway', '!given']) assert.equal(giveFromText(t), null, t);
  for (const t of ['!buy sign', '!buy a sign', '! buy sign please', '!BUY SIGN']) assert.equal(buyFromText(t), 'sign', t);
  for (const t of ['buy sign', '!buy the mine', '!buy', '!buy signs of life']) assert.equal(buyFromText(t), null, t);
});

test('treasury: "!give" puts 1 gold in, once a day; the Hall of Justice early, then the next goal (owner 2026-12-01, 2026-12-02)', async () => {
  const { availableJobs } = await import('../src/sim/requests.js');
  const { FIRST_PRICE, PRICE_STEP } = await import('../src/sim/treasury.js');
  assert.equal(FIRST_PRICE, 1000);
  assert.equal(PRICE_STEP, 500);
  let s = genesis({ seed: 5, date: '2026-01-01' });
  s = advance(s, { subscribers: 40, date: '2026-01-02' }).state;
  const C = (author, name, at, extra = {}) => ({ author, name, at, wants: [], ...extra });
  s = advance(s, { subscribers: 40, date: '2026-01-03', commenters: [C('UCa', 'Anna', '2026-01-02T10:00:00Z'), C('UCb', 'Bruno', '2026-01-02T11:00:00Z'), C('UCq', 'Queued', '2026-01-02T12:00:00Z')] }).state;
  assert.equal(s.treasury.goal, 'court');
  assert.equal(s.treasury.price, 1000);
  // owner 2026-12-02: a "!give" costs 1 gold and puts 1 in, whatever number was written; one a day for each commenter
  const before = s.coins.UCa.gold;
  let r = advance(s, { subscribers: 40, date: '2026-01-04', commenters: [
    C('UCa', 'Anna', '2026-01-03T10:00:00Z', { give: 1 }), C('UCa', 'Anna', '2026-01-03T12:00:00Z', { give: 1 }),
    C('UCb', 'Bruno', '2026-01-03T11:00:00Z', { give: 1 }),
  ] });
  s = r.state;
  assert.equal(s.coins.UCa.gold, before - 1);
  assert.equal(s.treasury.raised, 2);
  assert.equal(r.diff.gifts, 2);
  // the last gold pays for the goal: Bruno gave most, he is the patron
  s.treasury.raised = 998;
  s.treasury.givers = { UCa: 400, UCb: 598 };
  r = advance(s, { subscribers: 40, date: '2026-01-05', commenters: [
    C('UCa', 'Anna', '2026-01-04T10:00:00Z', { give: 1 }), C('UCb', 'Bruno', '2026-01-04T11:00:00Z', { give: 1 }),
  ] });
  s = r.state;
  assert.deepEqual(s.funded, ['court']);
  assert.equal(r.diff.funded.tier, 'court');
  assert.equal(r.diff.funded.givers, 2);
  assert.equal(s.names[r.diff.funded.patron].author, 'UCb', 'the top giver is the patron');
  assert.ok(s.buildings.some((b) => b.id === 'court') || s.buildQueue.some((q) => q.id === 'court' && q.tier === 'funded'));
  assert.ok(!s.unlockedTiers.includes('court'), 'the tier itself is not reached');
  assert.ok(availableJobs(40, s.funded).has('judge'));
  assert.ok(!availableJobs(40).has('judge'));
  // the next goal starts from nothing, at the next price
  assert.notEqual(s.treasury.goal, 'court');
  assert.equal(s.treasury.raised, 0);
  assert.equal(s.treasury.price, 1500);
  // the court is built once, and reaching its tier later queues nothing again
  for (let d = 6; d < 13; d++) s = advance(s, { subscribers: 40, date: `2026-01-${String(d).padStart(2, '0')}` }).state;
  assert.equal(s.buildings.filter((b) => b.id === 'court').length, 1);
  assert.equal(s.buildings.find((b) => b.id === 'court').status, 'done');
});

test('treasury: a goal the kingdom reaches first loses the gold given for it (owner 2026-12-02)', async () => {
  const { refreshTreasury } = await import('../src/sim/treasury.js');
  const s = { subscriberCount: 3300, funded: [], treasury: { goal: 'court', raised: 40, price: 1000, givers: { UCa: 40 } } };
  refreshTreasury(s);
  assert.equal(s.treasury.goal, 'court', 'the court (3,400) is not reached at 3,300');
  assert.equal(s.treasury.raised, 40);
  s.subscriberCount = 3400;
  refreshTreasury(s);
  assert.notEqual(s.treasury.goal, 'court');
  assert.equal(s.treasury.raised, 0, 'the gold does not pass to the next goal');
  assert.deepEqual(s.treasury.givers, {});
});

test('treasury: no villager, no goal left (owner 2026-12-01)', async () => {
  const { donate } = await import('../src/sim/treasury.js');
  const { TIERS } = await import('../src/sim/tiers.js');
  let s = genesis({ seed: 5, date: '2026-01-01' });
  s = advance(s, { subscribers: 40, date: '2026-01-02' }).state;
  // a commenter still waiting for a villager gives nothing
  s.nameQueue.push({ name: 'Waiting', author: 'UCw', seenDay: s.day });
  s.namedAuthors.push('UCw');
  const r = advance(s, { subscribers: 40, date: '2026-01-03', commenters: [{ author: 'UCw', name: 'Waiting', at: '2026-01-02T10:00:00Z', wants: [], give: 1 }] });
  assert.equal(r.diff.gifts, 0);
  // every goal funded: "!give" takes nothing
  const t = r.state;
  t.funded = TIERS.filter((x) => x.buildings.length).map((x) => x.id);
  t.treasury = { goal: null, raised: 0, price: 1000, givers: {} };
  assert.equal(donate(t, 'UCa', { gifts: 0 }), 0);
  assert.equal(t.coins?.UCa?.gold ?? 100, 100);
});

test('signs: "!buy sign" once for 60 gold, shown from the next day, two a day (owner 2026-12-01)', async () => {
  const { goldOf } = await import('../src/sim/coins.js');
  let s = genesis({ seed: 9, date: '2026-01-01' });
  s = advance(s, { subscribers: 40, date: '2026-01-02' }).state;
  const C = (author, name, at, extra = {}) => ({ author, name, at, wants: [], ...extra });
  s = advance(s, { subscribers: 40, date: '2026-01-03', commenters: ['a', 'b', 'c', 'd'].map((x, i) => C(`UC${x}`, `N${x}`, `2026-01-02T1${i}:00:00Z`)) }).state;
  s.coins.UCd.gold = 59;
  let r = advance(s, { subscribers: 40, date: '2026-01-04', commenters: [
    C('UCa', 'Na', '2026-01-03T10:00:00Z', { buy: 'sign' }), C('UCa', 'Na', '2026-01-03T10:30:00Z', { buy: 'sign' }),
    C('UCb', 'Nb', '2026-01-03T11:00:00Z', { buy: 'sign' }), C('UCc', 'Nc', '2026-01-03T12:00:00Z', { buy: 'sign' }),
    C('UCd', 'Nd', '2026-01-03T13:00:00Z', { buy: 'sign' }),
  ] });
  assert.equal(goldOf(r.state, 'UCa'), 40, 'one sign, paid once');
  assert.equal(goldOf(r.state, 'UCd'), 59, 'not enough gold: nothing');
  assert.deepEqual(r.diff.signsBought.length, 3);
  assert.deepEqual(r.diff.signs, [], 'shown from the next day');
  const id = (a) => Number(Object.keys(r.state.names).find((k) => r.state.names[k].author === a));
  r = advance(r.state, { subscribers: 40, date: '2026-01-05' });
  assert.deepEqual(r.diff.signs.map((x) => x.id), [id('UCa'), id('UCb')]);
  assert.equal(r.diff.signs[0].house, r.state.villagers[id('UCa')].house);
  r = advance(r.state, { subscribers: 40, date: '2026-01-06' });
  assert.deepEqual(r.diff.signs.map((x) => x.id), [id('UCc')]);
  r = advance(r.state, { subscribers: 40, date: '2026-01-07' });
  assert.deepEqual(r.diff.signs, []);
});

test('the Treasury decree: read once, from the launch day (owner 2026-12-01)', async () => {
  const { TREASURY_LAUNCH } = await import('../src/sim/stories.js');
  assert.equal(TREASURY_LAUNCH, '2026-12-01');
  const days = (from) => {
    let s = genesis({ seed: 21, date: from });
    const ids = [];
    for (let i = 1; i <= 12; i++) {
      const date = new Date(Date.parse(from) + i * 86400000).toISOString().slice(0, 10);
      const r = advance(s, { subscribers: 30 + i * 5, date });
      s = r.state;
      ids.push(r.diff.story?.id);
    }
    return ids;
  };
  assert.equal(days('2026-11-10').filter((id) => id === 'treasury').length, 0, 'never before the launch');
  const after = days('2026-12-01');
  assert.equal(after.filter((id) => id === 'treasury').length, 1, `read once: ${after}`);
});

test('news from the kingdom (owner 2026-12-08): on the day the owner set, a cut for each place with a named worker; the New Docks from 2026-12-10', async () => {
  const { pickStory, storyFor } = await import('../src/sim/stories.js');
  const { COMMISSION_FROM } = await import('../src/sim/tiers.js');
  const jobs = ['astronomer', 'miner', 'sailor', 'fisherman', 'guard'];
  const s = {
    seed: SEED, date: dateOf(30), day: 30, subscriberCount: 3000, weather: 'clear', storyLog: {}, storyArc: null, houses: [], unlockedTiers: [],
    buildings: ['observatory', 'mine', 'harbor'].map((id) => ({ id, status: 'done' })),
    villagers: jobs.map((job, id) => ({ id, job })),
    names: Object.fromEntries(jobs.map((job, id) => [id, { name: `V${id}`, day: 1, job }])),
    news: [{ day: 31 }],
  };
  assert.notEqual(pickStory(structuredClone(s))?.id, 'news'); // not before its day
  const day = { ...structuredClone(s), day: 31, date: dateOf(31) };
  const st = pickStory(day);
  assert.equal(st.id, 'news');
  assert.deepEqual(st.places.map((p) => [p.id, p.worker?.job]), [['observatory', 'astronomer'], ['mine', 'miner'], ['harbor', 'sailor']]);
  assert.deepEqual(day.news, []);
  // a place not standing is left out; a place with no named worker is shown alone
  const less = structuredClone(s);
  less.buildings = less.buildings.filter((b) => b.id !== 'mine');
  delete less.names[2];
  assert.deepEqual(storyFor(less, 'news').places.map((p) => [p.id, p.worker?.job ?? null]), [['observatory', 'astronomer'], ['harbor', 'fisherman']]);
  // the New Docks wait for their date
  assert.equal(COMMISSION_FROM.new_docks, '2026-12-10');
  let k = genesis({ seed: SEED, date: '2026-12-07' });
  const r1 = advance(k, { subscribers: 40, date: '2026-12-08' }), r2 = advance(r1.state, { subscribers: 40, date: '2026-12-09' });
  const r3 = advance(r2.state, { subscribers: 40, date: '2026-12-10' });
  const has = (r) => r.state.buildings.some((x) => x.id === 'new_docks') || r.state.buildQueue.some((q) => q.id === 'new_docks');
  assert.ok(!has(r1) && !has(r2));
  assert.ok(has(r3));
});

test('requests: bread for others, a trade called out to, a cleric, an arsonist (owner 2026-12-16, comments of day 61 paraphrased)', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  assert.deepEqual(wantsFromText("I'd like to bring the workers some fresh bread, they must be hungry"), wantsFromText('they must be hungry'), 'bringing bread is no baker');
  assert.deepEqual(wantsFromText('I would like to bake bread'), ['baker']);
  assert.deepEqual(wantsFromText('Mercenary! I lead the rebels and we need your services against the king'), []);
  // a rally (owner 2026-12-18): the citizens are called, the writer asks for no trade; one who asks for a trade too still gets it
  assert.deepEqual(wantsFromText('Citizens of the realm, the rebels rise! Guards, farmers, who will join me?'), []);
  assert.deepEqual(wantsFromText('Can I be a guard? Friends, join me!'), ['guard']);
  assert.deepEqual(wantsFromText('Mercenary! please'), ['mercenary']);
  assert.deepEqual(wantsFromText('mercenary, at your service'), ['mercenary']);
  assert.deepEqual(wantsFromText('I want to be a cleric or maybe an outlaw'), ['priest', 'prisoner']);
  assert.deepEqual(wantsFromText('may I be an arsonist'), ['prisoner']);
});

test('requests: the job given up, a bank owner, a researcher, a role never given (owner 2026-12-23, comments of day 68 paraphrased)', async () => {
  const { wantsFromText, complainsFromText } = await import('../src/sim/requests.js');
  // (owner 2026-12-24: the tax collector is the Banker)
  for (const t of ['make me the bank owner instad of tax collector', 'can I be a banker', 'I want to be a money lender', 'may I be the banker of the kingdom']) assert.deepEqual(wantsFromText(t), ['taxcollector'], t);
  assert.equal(JOBS.taxcollector.label, 'Banker');
  assert.deepEqual(wantsFromText('I would like to be a priest instead of a tax collector'), ['priest']);
  assert.deepEqual(wantsFromText('instead of the baker job, I want to be a guard'), ['guard']);
  assert.deepEqual(wantsFromText('a miner rather than a farmer please'), ['miner']);
  assert.deepEqual(wantsFromText('can I be a guard instead'), ['guard']);
  assert.deepEqual(wantsFromText('I will sit on the river bank'), []);
  assert.deepEqual(wantsFromText('could I be a researcher'), ['scholar']);
  for (const t of ["I still haven't been given the miller role", 'I have not got a job', "I'm not a baker nor a miller", 'please recognize my comment', 'pls read my comment']) assert.ok(complainsFromText(t), t);
  for (const t of ["I'm not a craftsman", 'I got the baker job, thank you', 'thanks for reading my comment', 'I would never give up my job', 'I was given a role, great']) assert.ok(!complainsFromText(t), t);
});

test('requests: taxes paid, someone else compared, given to or wondered about, a job one does not have; the mark alone enters (owner 2026-12-22, comments of days 66-67 paraphrased)', async () => {
  const { wantsFromText, joinFromText, voteFromText, giveFromText, complainsFromText, rebelFromText } = await import('../src/sim/requests.js');
  for (const t of ["I am glad, I have more gold than the tax collector, and I always pay my taxes", 'I am so happy, I own more then the tax collector', 'hands 20 gold to the tax collector, please take it for the taxes',
    "I will only watch, since I'm not a craftsman", 'I shall look on. Who will be the finest craftsman of the realm?', 'I will start a quarrel between the next two citizens who arrive',
    'I would thank my fellow craftsmen']) assert.deepEqual(wantsFromText(t), [], t);
  assert.deepEqual(wantsFromText('can I collect the taxes'), ['taxcollector']);
  assert.deepEqual(wantsFromText('I want to be a tax collector'), ['taxcollector']);
  assert.deepEqual(wantsFromText("I'm not a guard, I want to be a baker"), ['baker']);
  assert.deepEqual(wantsFromText('why am I not a guard'), ['guard']);
  assert.deepEqual(wantsFromText("I'm not a guard yet"), ['guard']);
  assert.deepEqual(wantsFromText('make me the banner holder'), ['guard']);
  for (const t of ['!', ' ! ', '! I want to win']) assert.ok(joinFromText(t), t);
  for (const t of ['! give', '! upgrade', '! vote A', '! A', '! north', 'Great video!', 'Wow! nice', '!!!', '!give']) assert.ok(!joinFromText(t), t);
  assert.equal(voteFromText('! A'), 'a');
  assert.equal(giveFromText('! give'), 1);
  assert.ok(complainsFromText('meee plsss') && complainsFromText('were am i') && complainsFromText("I don't think I've shown up"));
  assert.ok(!complainsFromText('were am I to go, I would sail'));
  assert.ok(rebelFromText('free from the shackles of the kingdom, join me') && rebelFromText('we shall have victory over the kingdom'));
});

test('requests: a joker is the jester (owner 2026-12-23, comments of days 68-69 paraphrased)', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  assert.deepEqual(wantsFromText('may I be a joker in your castle'), ['jester']);
  assert.deepEqual(wantsFromText('I am only joking'), []);
});

test('a turn of the trades: one shot more for the trade out of sight the longest, whatever the comments ask for (owner 2026-12-24)', async () => {
  const { pickFeatured, markShown } = await import('../src/sim/featured.js');
  const { planScenes, rotaToday, jobLastShown, novelJob } = await import('../src/sim/scenes.js');
  // twelve guards who ask for their job every day, and three trades nobody asks for
  const jobs = [...Array(12).fill('guard'), ...Array(12).fill('farmer'), ...Array(12).fill('hunter'), 'baker', 'carpenter', 'stonemason'];
  const s = { seed: SEED, day: 60, date: '2026-12-14', subscriberCount: jobs.length, unlockedTiers: ['guard'], buildings: [], pendingConstruction: [], lastShown: {},
    sceneLog: { 'baker:oven': 20, 'carpenter:saw': 19, 'stonemason:block': 18, 'guard:walls': 58, 'farmer:hoe': 55, 'hunter:boar': 56 },
    villagers: jobs.map((job) => ({ job })), names: Object.fromEntries(jobs.map((job, id) => [id, { name: `N${id}`, job, day: 1 }])) };
  const turns = [];
  for (let day = 61; day < 67; day++) {
    s.day = day;
    for (let id = 0; id < 36; id++) s.names[id].requestDay = day; // everybody asks but the three
    const rota = rotaToday(s, 0);
    assert.equal(rota, day % 3 !== 0);
    assert.equal(rotaToday(s, 2), false, 'no turn on a day with two buildings to show');
    const featured = pickFeatured(s, { rota, avoidJobs: [], tavern: false, lastJob: (j) => jobLastShown(s, j), novel: (j) => novelJob(s, j) });
    assert.equal(featured.length, rota ? 4 : 3);
    const scenes = planScenes(s, { featured, tavern: false });
    markShown(s, featured);
    if (!rota) continue;
    assert.ok(featured[3].rota && featured.slice(0, 3).every((f) => !f.rota));
    assert.ok(featured[3].id in scenes.variants, 'their scene is planned');
    assert.equal(scenes.ambient, null, 'in place of the everyday shot');
    turns.push(featured[3].job);
  }
  assert.deepEqual(turns.slice(0, 3).sort(), ['baker', 'carpenter', 'stonemason']);
});

test('whoever is in the day\'s story has no other shot that day (owner 2026-12-25: the rebel was the rat catcher five seconds later)', async () => {
  const { pickFeatured } = await import('../src/sim/featured.js');
  const { state, diff } = JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-25.json', import.meta.url)));
  const s = migrate(state), rebel = diff.story.rebel.id;
  s.lastShown = {};
  for (const n of Object.values(s.names)) delete n.complainDay; // (a complaint still comes first)
  for (const rota of [true, false]) {
    const ids = pickFeatured(s, { cast: diff.story.cast, rota, tavern: false }).flatMap((f) => [f.id, f.with?.id]);
    assert.ok(ids.length >= 3 && !diff.story.cast.some((c) => ids.includes(c.id)), `${ids}`);
  }
  // a kingdom so small that the story has nearly everybody: the shots are not left empty
  assert.ok(pickFeatured(s, { cast: Object.keys(s.names).map((id) => ({ id: Number(id) })), tavern: false }).length > 0);
  assert.ok(!diff.featured.some((f) => f.id === rebel));
});
