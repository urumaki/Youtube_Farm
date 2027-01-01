// YouTube upload (Data API v3, videos.insert, resumable). Credentials come only from environment
// variables: YT_OAUTH_CLIENT_ID, YT_OAUTH_CLIENT_SECRET, YT_OAUTH_REFRESH_TOKEN (scope youtube.upload).
// A 1080x1920 clip of 30 s is classified as a Short by YouTube automatically.
import fs from 'node:fs';

export async function accessToken({ clientId, clientSecret, refreshToken, fetchImpl = fetch }) {
  if (!clientId || !clientSecret || !refreshToken) throw new Error('YT_OAUTH_CLIENT_ID / YT_OAUTH_CLIENT_SECRET / YT_OAUTH_REFRESH_TOKEN not set');
  const res = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`oauth token HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()).access_token;
}

/**
 * Today's "HH:MM" (UTC) as RFC 3339 when it is at least 15 minutes after `now`; otherwise undefined: the video goes
 * public at once (owner 2026-12-02: a late upload never waits until the next day).
 */
export function publishAtFor(hhmm, now = new Date()) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
  if (!m) return undefined;
  const t = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), +m[1], +m[2]));
  if (t - now < 15 * 60 * 1000) return undefined;
  return t.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function videoResource({ title, description, tags, privacy = 'public', publishAt }) {
  const status = { privacyStatus: publishAt ? 'private' : privacy, selfDeclaredMadeForKids: false, embeddable: true };
  if (publishAt) status.publishAt = publishAt;
  return {
    snippet: { title: title.slice(0, 100), description: description.slice(0, 5000), tags, categoryId: '24', defaultLanguage: 'en', defaultAudioLanguage: 'en' },
    status,
  };
}

/**
 * Upload one MP4. Returns the video id. Retries transient (5xx / network) errors: YouTube is asked first how far that same upload got
 * (2027-01-02: the answer was lost after the whole file, a second upload began and the video was up twice).
 */
export async function uploadVideo({ file, resource, token, fetchImpl = fetch, log = console, attempts = 4, wait = 2000 }) {
  const bytes = fs.readFileSync(file), total = bytes.length;
  const failed = async (what, res) => Object.assign(new Error(`${what} HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`), { fatal: res.status >= 400 && res.status < 500 });
  const put = (url, headers, body, timeout) => fetchImpl(url, { method: 'PUT', headers, body, signal: AbortSignal.timeout(timeout) });
  let lastErr, location;
  for (let i = 0; i < attempts; i++) {
    if (i) await new Promise((r) => setTimeout(r, wait * 2 ** i));
    try {
      let from = 0, res = null, range = {};
      if (location) {
        const asked = await put(location, { 'content-range': `bytes */${total}`, 'content-length': '0' }, undefined, 30000);
        if (asked.ok) res = asked;
        else if (asked.status === 308) { // not finished: `range` is what has arrived
          from = Number(/-(\d+)$/.exec(asked.headers.get('range') || '')?.[1] ?? -1) + 1;
          if (from >= total) throw new Error('upload: all sent, not confirmed yet');
          range = { 'content-range': `bytes ${from}-${total - 1}/${total}` };
        } else if (asked.status === 404 || asked.status === 410) location = null; // YouTube no longer knows that upload: a new one
        else throw await failed('upload status', asked);
      }
      if (!location) {
        const init = await fetchImpl('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
          method: 'POST',
          headers: {
            authorization: `Bearer ${token}`,
            'content-type': 'application/json; charset=UTF-8',
            'x-upload-content-type': 'video/mp4',
            'x-upload-content-length': String(total),
          },
          body: JSON.stringify(resource),
          signal: AbortSignal.timeout(30000),
        });
        if (!init.ok) throw await failed('videos.insert init', init);
        location = init.headers.get('location');
        if (!location) throw new Error('videos.insert: no upload URL returned');
      }
      res ??= await put(location, { 'content-type': 'video/mp4', 'content-length': String(total - from), ...range }, bytes.subarray(from), 15 * 60 * 1000);
      if (!res.ok) throw await failed('upload', res);
      const body = await res.json();
      if (!body.id) throw new Error('upload: response without video id');
      return { id: body.id, privacy: body.status?.privacyStatus, uploadStatus: body.status?.uploadStatus };
    } catch (e) {
      lastErr = e;
      if (e.fatal) break;
      log.log(`[youtube] attempt ${i + 1} failed: ${e.message}`);
    }
  }
  throw lastErr;
}
