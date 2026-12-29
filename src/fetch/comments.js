// Commenters for villager names: public comment threads on the channel's videos (YouTube Data API v3,
// commentThreads.list with the same API key as the subscriber count). Never throws.
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_HANDLE } from './youtube.js';
import { VIDEO_RE } from '../sim/coins.js';
import { asksFromText, voteFromText, jobsFromText, nameFromText, complainsFromText, rebelFromText, brawlFromText, pieFromText, joinFromText, giveFromText, buyFromText, upgradeFromText, headingFromText, deedsFromText, answerFromText, guessesFromText, plainText } from '../sim/requests.js';

const API = 'https://www.googleapis.com/youtube/v3';
// Everything in a comment is untrusted: the author id and time are checked for their shape, the display name
// is cut short here and cleaned in names.js, the text only goes through plainText() and the keyword regexes.
const AUTHOR_RE = /^[A-Za-z0-9_-]{1,64}$/;
const TIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

async function getJson(url, fetchImpl) {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${url.pathname.split('/').pop()} HTTP ${res.status}`);
  return res.json();
}

/**
 * Marks (`riddle: true`) the comments on the video in which the King asks his riddle (owner 2026-12-29: many answer without "!answer", and
 * "A jester!" made a scholar a jester): simulate.js reads no job request in them, on whatever day they are read, only the word of
 * the answer (`guesses`). The video's id, and
 * those it replaced, are in published.json under the day whose story is the riddle; the last `days` videos are looked at.
 */
export function markRiddle(commenters, dir = 'state', days = 14) {
  const read = (...f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, ...f), 'utf8')); } catch { return null; } };
  const ledger = Object.entries(read('published.json') || {}).filter(([k]) => /^\d{4}-\d{2}-\d{2}_en$/.test(k)).sort((a, b) => b[0].localeCompare(a[0])).slice(0, days);
  const ids = new Set();
  for (const [key, e] of ledger) {
    const story = read('history', `${key.slice(0, 10)}.json`)?.diff?.story;
    if (story?.id === 'riddle' && story.step === 'announce') for (const x of [e, ...(e.replaced || [])]) if (x.youtube) ids.add(x.youtube);
  }
  return commenters.map((c) => (c.video && ids.has(c.video) ? { ...c, riddle: true } : c));
}

/**
 * Commenters since `since` (ISO time), oldest first: [{ author, name, at, wants, call?, complains? }] (wants:
 * requested jobs, call: the name they asked for, complains: they could not find themselves in the video, brawl: they ask for a fight in the tavern, pie: they ask to be in the pie eating contest, rebel: they talk of
 * overthrowing the king, join: they enter the games at the Tournament Ground).
 * Only top-level comments count; the channel's own comments are skipped. At most `pages` x 100 threads.
 */
export async function fetchCommenters({ apiKey, handle = DEFAULT_HANDLE, channelId, since = null, pages = 5, fetchImpl = fetch, log = console }) {
  try {
    if (!apiKey) throw new Error('YOUTUBE_API_KEY is not set');
    if (!channelId) {
      const u = new URL(`${API}/channels`);
      u.search = new URLSearchParams({ part: 'id', forHandle: handle, key: apiKey });
      channelId = (await getJson(u, fetchImpl)).items?.[0]?.id;
      if (!channelId) throw new Error(`channel ${handle} not found`);
    }
    const out = [];
    let pageToken = '';
    for (let p = 0; p < pages; p++) {
      const u = new URL(`${API}/commentThreads`);
      u.search = new URLSearchParams({ part: 'snippet', allThreadsRelatedToChannelId: channelId, order: 'time', maxResults: '100', textFormat: 'plainText', key: apiKey, ...(pageToken ? { pageToken } : {}) });
      const body = await getJson(u, fetchImpl);
      let older = false;
      for (const th of body.items || []) {
        const c = th.snippet?.topLevelComment?.snippet;
        if (!c) continue;
        const at = c.publishedAt;
        if (typeof at !== 'string' || !TIME_RE.test(at)) continue;
        if (since && at <= since) { older = true; continue; }
        const author = c.authorChannelId?.value;
        if (typeof author !== 'string' || !AUTHOR_RE.test(author) || author === channelId) continue;
        // the text is only scanned for a job request and a chosen name here, and never kept
        // an answer to the King's riddle ("!answer the jester", owner 2026-11-07) is read apart and taken out of the text first
        const { rest, answers } = answerFromText(plainText(c.textOriginal ?? c.textDisplay)), guesses = guessesFromText(c.textOriginal ?? c.textDisplay);
        const { rest: text, trade, fight } = deedsFromText(rest); // owner 2026-12-19: the timed events' commands, taken out as the answer is
        const call = nameFromText(text);
        const complains = complainsFromText(text), rebel = rebelFromText(text), brawl = brawlFromText(text), pie = pieFromText(text), join = joinFromText(text), vote = voteFromText(text);
        // owner 2026-12-01, the coin shop: only the number given and the item bought are kept
        const give = giveFromText(text), buy = buyFromText(text), upgrade = upgradeFromText(text); // owner 2026-12-02: trade levels
        const heading = headingFromText(text); // owner 2026-12-19: the direction the Explorers are asked to walk
        // owner 2026-11-14: the comment's likes (a number YouTube gives with it), for the trial's verdict (stories.js `trial`)
        const likes = Number.isSafeInteger(c.likeCount) && c.likeCount >= 0 ? c.likeCount : 0;
        // owner 2026-11-25: the video the comment is on (its id only), for the gold coins (src/sim/coins.js)
        const video = typeof th.snippet?.videoId === 'string' && VIDEO_RE.test(th.snippet.videoId) ? th.snippet.videoId : null;
        out.push({ author, name: String(c.authorDisplayName ?? '').slice(0, 100), at, likes, ...(video ? { video } : {}), wants: jobsFromText(rest), asks: asksFromText(text), ...(call ? { call } : {}), ...(complains ? { complains } : {}), ...(rebel ? { rebel } : {}), ...(brawl ? { brawl } : {}), ...(pie ? { pie } : {}), ...(join ? { join } : {}), ...(vote ? { vote } : {}), ...(give ? { give } : {}), ...(buy ? { buy } : {}), ...(upgrade ? { upgrade } : {}), ...(heading ? { heading } : {}), ...(trade ? { trade } : {}), ...(fight ? { fight } : {}), ...(answers.length ? { answers } : {}), ...(guesses.length ? { guesses } : {}) });
      }
      pageToken = body.nextPageToken;
      if (older || !pageToken) break;
    }
    return out.sort((a, b) => a.at.localeCompare(b.at));
  } catch (e) {
    log.log(`[names] could not read comments: ${e.message}`);
    return [];
  }
}
