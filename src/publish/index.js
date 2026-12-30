// Publishing the daily video. PUBLISH_TARGETS=youtube uploads it as a Short (see youtube.js);
// otherwise only the title/description metadata is written next to the video.
// Uploads are recorded in state/published.json so a re-run of the same day never uploads twice.
// A failed upload is logged and never fails the daily cycle (the state is already saved).
import fs from 'node:fs';
import path from 'node:path';
import { TRADE_GOLD, BARGAINS, LOOT } from '../sim/happenings.js';
import { versionOf } from '../sim/stories.js';
import { accessToken, publishAtFor, uploadVideo, videoResource } from './youtube.js';

// Owner (2026-10-20): at most 5 hashtags per video, title and description together, none repeated.
// Usual advice for Shorts: #shorts once as the format tag (in the title), then the channel's own tag and a
// few niche ones; the first hashtags of the description show as links above the title.
export const MAX_HASHTAGS = 5;
// Owner 2026-11-16: a week without any hashtag, title and description (the videos from 2026-11-16 to 2026-11-22), to compare
// the views and the share watched to the end with the week before; HASHTAGS = true puts them back. YouTube still knows a Short
// by its shape and length, and the metadata tags (`tags`, never shown) stay.
export const HASHTAGS = false;
const DESCRIPTION_TAGS = '#subscriberkingdom #medieval #citybuilder #castle';
// owner 2026-12-04: the description has no emoji, written as plain lines: what the kingdom is, how to join, then the gold
const INTRO = 'Subscriber Kingdom is a medieval town where every subscriber is one villager. A new day of the kingdom every day.';
const JOIN = 'Subscribe to move in. Comment and a villager takes your name; tell us the job you want (blacksmith, guard, baker...).';
// owner 2026-12-30: the licence of the voice's model asks for its author's name (on the videos that voice speaks in, not on those made before)
export const VOICE_LINE = 'Voice made with Pocket TTS by Kyutai (CC BY 4.0).';
// owner 2026-12-01, the coin shop: how the gold works, on every daily video
export const COINS_LINE = [
  'Gold: you earn 10 gold for each video you comment on, shown on your name tag. Spend it with a comment:',
  '!give: 1 gold a day toward the next building',
  '!buy sign: a sign with your name on your house (60 gold)',
  '!upgrade: the next level of your trade, with new gear on screen (100 gold x the level)',
].join('\n');
// owner 2026-12-19: while a timed event lasts (src/sim/happenings.js), its command
const EVENT_LINE = {
  passing: `!trade: ${TRADE_GOLD} gold from the caravan on our road`,
  traders: `!trade: a bargain with the far traders, ${BARGAINS[0]} to ${BARGAINS.at(-1)} gold`,
  banditcamp: `!fight: help drive the bandits out, ${LOOT} gold if we do`,
};
const hashtags = (text) => (HASHTAGS ? text : text.replace(/\s*#\w+/g, '').trim());

// owner 2026-12-21: the second version of the stories that take the whole video has a title of its own (VERSIONS in stories.js)
const secondTitle = (e) => ({
  football: { match: `A pig in the match, and the ${e.winner === 'blue' ? 'Blues' : 'Reds'} win` }, treasure: { breach: 'Water in the Mine', tunnel: 'A lake under the kingdom', gold: 'The gold at the bottom of the lake' },
  crusade: { quest: 'Someone stole the Golden Apple', home: 'The Crusaders and the cabbage' }, joust: { results: e.rounds ? 'The Grand Joust returns' : null },
}[e.id]?.[e.step] || { dayinlife: 'Late for school', escape: 'The prisoners hid in the barrels', eclipse: 'The town danced in the dark', falconer: 'The falcon stole the sausages', lesson: 'The Founder and the giant goose' }[e.id] || null);

export function metadata(args) {
  const m = withHashtags(args);
  if (args.tts === 'pocket') m.description += `\n\n${VOICE_LINE}`;
  if (args.diff.howto) return m; // (their hashtags are chosen one by one, owner 2026-12-23)
  return { ...m, title: hashtags(m.title), description: hashtags(m.description) };
}

function withHashtags({ state, diff }) {
  const d = diff.delta;
  // owner 2026-11-11: every 30th day the video is the time-lapse of the last 30 days
  if (diff.timelapse) {
    return { title: `Day ${state.day}: 30 days of the kingdom in 30 seconds — ${state.subscriberCount.toLocaleString('en-US')} villagers #shorts`,
      description: `${INTRO}\n\nThirty days of the town growing, in thirty seconds.\n\n${JOIN}\n${DESCRIPTION_TAGS} #timelapse`,
      tags: ['subscriber kingdom', 'medieval', 'kingdom builder', 'castle', 'timelapse', 'shorts'] };
  }
  // owner 2026-12-22: a "how it works" day (src/sim/howto.js): a title of its own, no day number and no count;
  // owner 2026-12-23: a title that makes one curious and hashtags on the subject, 5 at most
  if (diff.howto) {
    const { title, video = title, tags, answer, king, town } = diff.howto;
    // owner 2026-12-28: the King's own Shorts come beside the day's video: nobody explains a trade in them
    if (king || town) return { title: video, description: `${answer}\n\n${INTRO}\n\n${JOIN}\n\n${tags}`, tags: [...tags.replace(/#/g, '').split(' '), 'subscriber kingdom'] };
    return { title: video, description: `${answer}\n\n${INTRO} Today a villager explains how something works; tomorrow the kingdom goes on.\n\n${JOIN}\n\n${tags}`,
      tags: [...tags.replace(/#/g, '').split(' ').filter((t) => !['shorts', 'medieval'].includes(t)), 'how it works', 'middle ages', 'medieval history', 'subscriber kingdom', 'medieval', 'shorts'] };
  }
  const event = diff.happening ? `\n${EVENT_LINE[diff.happening.id]} (${diff.happening.left === 1 ? 'last day' : `${diff.happening.left} days left`})` : '';
  const description = `${INTRO}\n\n${JOIN}\n\n${COINS_LINE}${event}\n${DESCRIPTION_TAGS}`;
  const tags = ['subscriber kingdom', 'medieval', 'kingdom builder', 'castle', 'shorts'];
  // owner 2026-12-18: the day's problem, then the day, no count of villagers (src/sim/problem.js, from 2026-12-19, a 14-day trial)
  if (diff.problem) {
    const { line, join } = diff.problem;
    return { title: `${join ? `${line} Comment !join` : line.replace(/\.$/, '')} — Day ${state.day} #shorts`, description, tags };
  }
  // owner 2026-10-30: back to the day's numbers (the hook-first titles of 2026-10-29 did worse)
  // owner 2026-10-30: the two days of the night raid say what happened first
  const raid = versionOf(diff.story) === 1 && secondTitle(diff.story) ? secondTitle(diff.story)
    : diff.story?.id === 'raid' && diff.story.trap ? { attack: 'The bandits walked into our trap', rescue: 'We caught the bandit chief' }[diff.story.step] || '' // owner 2026-12-21
    : diff.story?.id === 'raid' ? { attack: 'The kingdom was attacked tonight', rescue: 'The guards brought them home' }[diff.story.step] || ''
    : diff.story?.id === 'joust' && diff.story.step === 'results' && diff.story.rounds ? 'The Grand Joust' // owner 2026-11-01
    : diff.story?.id === 'dayinlife' ? 'A day as a Scholar'
    : diff.story?.id === 'escape' ? 'The prisoners escaped!' // owner 2026-11-05
    : diff.story?.id === 'eclipse' ? 'The sun went dark at noon'
    : diff.story?.id === 'brawl' ? 'A brawl broke out in the tavern' // owner 2026-11-17
    : diff.story?.id === 'payday' ? 'The richest villager in the kingdom' // owner 2026-12-22
    // owner 2026-11-13: the ambush in the forest, a cliffhanger, then the rescue
    : diff.story?.id === 'ambush' && diff.story.decoy ? { ambush: 'Six guards hid in the royal cart', rescue: "We found the bandits' den" }[diff.story.step] || '' // owner 2026-12-21
    : diff.story?.id === 'ambush' ? { ambush: 'Bandits attacked the royal cart', rescue: 'The cavalry came just in time' }[diff.story.step] || ''
    // owner 2026-12-04: the call for Crusaders asks for "!join" in the title too; no emoji in any title
    : diff.story?.id === 'crusade' ? { announce: 'A Crusade tomorrow! Guards: comment !join', quest: 'Trapped under the mausoleum', home: 'The Crusaders brought the Golden Apple home' }[diff.story.step] || ''
    : diff.story?.id === 'treasury' ? 'The Royal Treasury opens' // owner 2026-12-01
    : diff.story?.id === 'pardon' ? 'The informant lied to the King' // owner 2026-12-14
    : diff.story?.id === 'island' ? 'We live on an island' // owner 2026-12-22
    : diff.story?.id === 'explore' ? `The Explorers found ${diff.story.name}` // owner 2026-12-19
    : diff.story?.id === 'passing' ? 'A merchant caravan, three days only' : diff.story?.id === 'traders' ? 'Traders from far away' // owner 2026-12-19
    : diff.story?.id === 'banditcamp' ? (diff.story.step !== 'raid' ? 'Bandits by our road' : diff.story.won ? 'We took the bandit camp' : 'The bandits got away')
    : diff.story?.id === 'news' ? (diff.buildingsStarted?.includes('new_docks') ? 'News from the kingdom: the New Docks begin'
      : diff.story.places?.length === 1 ? `News from the ${({ mine: 'Mine', observatory: 'Observatory', harbor: 'Harbor', dock: 'Dock' })[diff.story.places[0].id] || 'kingdom'}` : 'News from the kingdom') // owner 2026-12-08; one place alone 2026-12-11
    // owner 2026-11-23: the four new events
    : diff.story?.id === 'football' ? { announce: 'Mob football tomorrow! Comment !join', match: `${diff.story.winner === 'blue' ? 'Blues' : 'Reds'} win the mob football` }[diff.story.step] || ''
    : diff.story?.id === 'seastorm' ? 'A storm on the water!' : diff.story?.id === 'lastvoyage' ? "The old fisherman's last voyage" // owner 2026-12-14
    : diff.story?.id === 'sleepyguard' ? 'Asleep on watch' : diff.story?.id === 'siege' ? 'An army at the gates!' // owner 2026-12-14
    : diff.story?.id === 'armsschool' ? 'The school of arms' // owner 2026-12-14
    : diff.story?.id === 'dream' ? "The King's nightmare"
    : diff.story?.id === 'oath' ? 'The new guards swear their oath'
    : diff.story?.id === 'lesson' ? 'How our kingdom began' // owner 2026-12-14
    : diff.story?.id === 'falconer' ? 'A day as a Falconer' // owner 2026-12-14
    : diff.story?.id === 'honeyhunt' ? 'A honey hunt in the forest' // owner 2026-12-14
    : diff.story?.id === 'appletheft' ? 'The Golden Apple was stolen!' // owner 2026-12-14
    : diff.story?.id === 'pies' && diff.story.step === 'announce' ? 'Pie eating contest tomorrow! Comment !join' // owner 2026-12-14
    : diff.story?.id === 'guild' ? { announce: 'The King calls the craftsmen', contest: diff.story.champion != null && diff.story.winner === diff.story.champion ? 'Still the Master of the Guild' : 'A new Master of the Guild' }[diff.story.step] || ''
    : diff.story?.id === 'treasure' ? { breach: 'The miners found a secret tunnel', tunnel: 'Trapped under the kingdom', gold: 'Treasure in the Mine!' }[diff.story.step] || ''
    : diff.story?.id === 'smugglers' && diff.story.disguise ? { watch: 'Our guards dressed up as fishermen', chase: 'The smugglers forgot to untie the boat' }[diff.story.step] || '' // owner 2026-12-21
    : diff.story?.id === 'smugglers' ? { watch: 'Smugglers in the harbour at midnight', chase: 'The smugglers ended up in the sea' }[diff.story.step] || '' : '';
  // owner 2026-11-17: YouTube shows the count rounded to tens above 1,000, so a day can read +0 while people came: then the
  // title counts the villagers named today ("3 new villagers"), or leaves the change out when nobody was
  const n = (diff.named || []).length;
  const change = d !== 0 ? `${d > 0 ? '+' : ''}${d} villagers` : n ? `${n} new villager${n === 1 ? '' : 's'}` : '';
  // owner 2026-12-04: no emoji; the day's event, the change and the count apart, with a dash between
  const title = `Day ${state.day}: ${[raid, change, `${state.subscriberCount} in the kingdom`].filter(Boolean).join(' — ')} #shorts`;
  return { title, description, tags };
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; }
}

/** `key`: the video's entry in state/published.json, the day's own (it ends in _en) unless given (a Short that comes beside the day's video). */
export async function publish({ video, state, diff, key = `${state.date}_en`, log = console, env = process.env, stateDir = 'state', fetchImpl = fetch, now = new Date() }) {
  const { tts } = readJson(video.replace(/\.mp4$/, '.json')); // the voice, written next to the video when it was made
  if (!tts) log.log('[publish] the voice of this video is not known: no line about it in the description');
  const meta = metadata({ state, diff, tts });
  fs.writeFileSync(video.replace(/\.mp4$/, '.publish.json'), JSON.stringify({ video, ...meta }, null, 1));
  const targets = (env.PUBLISH_TARGETS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (!targets.length) { log.log('[publish] skipped (PUBLISH_TARGETS not set; metadata written next to the video)'); return {}; }
  const results = {};
  for (const t of targets) {
    if (t !== 'youtube') { log.log(`[publish] target "${t}" is not implemented`); continue; }
    const ledgerFile = path.join(stateDir, 'published.json');
    const ledger = readJson(ledgerFile);
    if (ledger[key]?.youtube) { log.log(`[publish] youtube: ${key} already uploaded (${ledger[key].youtube})`); continue; }
    try {
      const token = await accessToken({ clientId: env.YT_OAUTH_CLIENT_ID, clientSecret: env.YT_OAUTH_CLIENT_SECRET, refreshToken: env.YT_OAUTH_REFRESH_TOKEN, fetchImpl });
      const publishAt = publishAtFor(env.YT_PUBLISH_AT, now);
      const resource = videoResource({ ...meta, privacy: env.YT_PRIVACY || 'public', publishAt });
      const r = await uploadVideo({ file: video, resource, token, fetchImpl, log });
      log.log(`[publish] youtube: https://youtube.com/shorts/${r.id} (${r.privacy}${publishAt ? `, goes public ${publishAt}` : ''})`);
      ledger[key] = { ...ledger[key], youtube: r.id, uploadedAt: now.toISOString() };
      fs.mkdirSync(stateDir, { recursive: true });
      fs.writeFileSync(ledgerFile, JSON.stringify(ledger, null, 1) + '\n');
      results.youtube = r.id;
    } catch (e) {
      log.error(`[publish] youtube upload failed: ${e.message}`);
    }
  }
  return results;
}
