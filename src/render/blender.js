// Blender on the screen of the Q&A Short (owner 2026-12-29): runs scripts/blender/littleman.py with the plan of the shots, once per plan. Blender's
// window stands on the desktop while it draws (a few seconds); only on a PC that has Blender (BLENDER=path, else where Windows installs it).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const find = () => {
  if (process.env.BLENDER) return process.env.BLENDER;
  const dir = 'C:/Program Files/Blender Foundation';
  const v = fs.existsSync(dir) ? fs.readdirSync(dir).sort().reverse().map((d) => path.join(dir, d, 'blender.exe')).find((f) => fs.existsSync(f)) : null;
  if (!v) throw new Error('Blender is not installed here (BLENDER=path of blender.exe)');
  return v;
};

/** The pictures of Blender's window for `shots` (those of planShots) in `dir`: { dir (a file URL), click, alive, mouse: { frame: [x, y, shape] }, view, press }: the button is pressed at `press`, the kingdom is there from `click`. */
export function filmBlender({ shots, dir, log = console }) {
  const out = path.resolve(dir, 'blender'), plan = path.resolve(dir, 'blender-plan.json'), man = path.resolve(dir, 'villager.json'), key = JSON.stringify({ shots: [shots[0]] });
  const code = fs.readFileSync(path.resolve('scripts/blender/littleman.py'), 'utf8'), stamp = path.join(out, 'made-from.json'), made = JSON.stringify([key, code]);
  if (!fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== made) {
    const blender = find();
    fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(plan, key);
    const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: 600000 }); if (r.status !== 0) throw new Error(`${path.basename(cmd)}: ${r.error || r.stderr || r.stdout}`); return r.stdout; };
    run(process.execPath, ['scripts/blender/export-villager.js', man]);
    log.log?.('[blender] the little man is being made');
    run(blender, ['--factory-startup', '--enable-event-simulate', '--python', 'scripts/blender/littleman.py', '--', plan, man, out]);
    // the empty window's grey becomes the glass the kingdom is seen through
    run('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-i', path.join(out, 'empty.png'), '-vf', `format=rgba,split[a][b];[a]colorkey=0x${JSON.parse(fs.readFileSync(path.join(out, 'cursor.json'), 'utf8')).grey}:0.03:0.03[k];[b]split[b1][b2];[b1]crop=iw:32:0:0[top];[b2]crop=iw:27:0:ih-27[low];[k][top]overlay=0:0:format=auto[t];[t][low]overlay=0:H-h:format=auto,format=rgba` /* (the bars on top and at the bottom are never glass) */, path.join(out, 'ui.png')]);
    fs.writeFileSync(stamp, made);
  }
  const { mouse, view, press, click, alive } = JSON.parse(fs.readFileSync(path.join(out, 'cursor.json'), 'utf8'));
  return { dir: pathToFileURL(out).href, mouse, view, press, click, alive };
}
