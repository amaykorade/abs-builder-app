// Writes render/out/gallery.html: every demo clip, ✓ next to its ✗ mistake clip, for reviewing renders.
import { writeFileSync } from 'node:fs';
import { EXERCISES } from '../src/lib/exercises.ts';
import { WRONG } from '../src/lib/figure.ts';

const isPlank = (e) => /plank/.test(e.id);
const order = [...EXERCISES.filter(isPlank), ...EXERCISES.filter((e) => !isPlank(e))];
const clip = (file, badge, caption) => `
    <figure><div class="v"><video src="../../assets/demos/${file}.mp4" autoplay loop muted playsinline></video><span class="b ${badge}">${badge === 'ok' ? '✓' : '✗'}</span></div>
    <figcaption>${caption}</figcaption></figure>`;
const rows = order.map((e) => `
  <section><h2>${e.name} <small>${e.focus} · level ${e.level}</small></h2><div class="row">${clip(e.id, 'ok', 'Right form')}${
    WRONG[e.id] ? clip(`${e.id}-wrong`, 'bad', WRONG[e.id].mistake) : '<p class="none">No mistake clip (tempo mistakes don’t show in a loop)</p>'}</div></section>`).join('');
writeFileSync(new URL('./out/gallery.html', import.meta.url), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Abs Builder demo clips</title>
<style>
body{background:#0B0B0F;color:#F5F5F7;font:15px system-ui,sans-serif;margin:0;padding:16px;max-width:1100px;margin:auto}
h1{font-size:22px}h2{font-size:17px;margin:24px 0 8px}small{color:#9A9AA8;font-weight:400}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}
figure{margin:0}.v{position:relative;border-radius:14px;overflow:hidden;background:#16161D}video{width:100%;display:block}
.b{position:absolute;top:8px;right:8px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:700}
.ok{background:#C6FF3D;color:#0B0B0F}.bad{background:#FF5A5F;color:#fff}
figcaption{color:#9A9AA8;margin-top:6px}.none{color:#9A9AA8;align-self:center}
</style>
<h1>Demo clips (${order.length} exercises, ${Object.keys(WRONG).length} mistake clips)</h1>${rows}
`);
