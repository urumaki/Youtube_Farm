// A hand fix to state/ pushed while the daily run is on is lost: the run writes the next day from the state it began with (2027-01-02).
// The scripts that write state/ by hand ask GitHub first (the public list of the runs, no key).
const RUNS = 'https://api.github.com/repos/urumaki/Youtube_Farm/actions/workflows/daily.yml/runs?per_page=10';

/** true: a daily run is on or waiting; false: none; null: GitHub does not answer. */
export async function runOn(fetchImpl = fetch) {
  try {
    const res = await fetchImpl(RUNS, { headers: { 'user-agent': 'node' }, signal: AbortSignal.timeout(10000) });
    return res.ok ? (await res.json()).workflow_runs.some((r) => r.status !== 'completed') : null;
  } catch { return null; }
}

/** Stops the script while a run is on. */
export async function noRun() {
  const on = await runOn();
  if (on) { console.error('The daily run is on: a fix made now would be lost. Nothing changed; try again once it has finished (then git pull).'); process.exit(1); }
  if (on === null) console.warn('GitHub does not say whether the daily run is on: check it before you push state/.');
}
