#!/usr/bin/env node
// One step of the daily run as GitHub makes it (src/steps.js); `npm run daily` does the whole day at once.
//   node scripts/step.js plan [--subs N] [--trial]     the day worked out, its voice and soundtrack, in .cache/job/
//   node scripts/step.js frames <k>                    part k (0-5) of the frames
//   node scripts/step.js close [--trial]               parts joined and checked, state saved, video published
// --trial: the video is made, nothing is saved in state/ and nothing is published.
import { loadEnv } from './env.js';
import { parseArgs } from '../src/pipeline.js';
import { planStep, framesStep, closeStep } from '../src/steps.js';

loadEnv();
try {
  const [step, ...rest] = process.argv.slice(2);
  const k = step === 'frames' ? Number(rest.shift()) : null;
  const args = { ...parseArgs(rest.filter((a) => a !== '--trial')), trial: rest.includes('--trial') };
  if (step === 'plan') await planStep(args);
  else if (step === 'frames' && Number.isInteger(k)) await framesStep(k);
  else if (step === 'close') await closeStep(args);
  else throw new Error('usage: node scripts/step.js plan | frames <k> | close [--trial]');
} catch (e) {
  console.error('[step] failed:', e.stack || e);
  process.exit(1);
}
