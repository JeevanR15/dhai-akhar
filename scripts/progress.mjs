// Counts the ticks in ROADMAP.md and rewrites the progress block at the top.
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'ROADMAP.md', START = '<!-- progress:start -->', END = '<!-- progress:end -->';
let md = readFileSync(file, 'utf8');
const body = md.slice(md.indexOf(END) + END.length);
const days = [];
let next = null;
for (const line of body.split('\n')) {
  const day = line.match(/^## (Day \d.*)$/);
  if (day) days.push({ name: day[1], done: 0, all: 0 });
  else if (line.startsWith('## ')) days.push(null);
  const tick = line.match(/^\s*- \[([ xX])\] (.*)$/), now = days.at(-1);
  if (!tick || !now) continue;
  now.all++;
  if (tick[1] !== ' ') now.done++;
  else next ??= tick[2];
}
const real = days.filter(Boolean), sum = k => real.reduce((n, d) => n + d[k], 0);
const bar = d => '█'.repeat(Math.round(d.done / d.all * 10)).padEnd(10, '░');
const block = [START, `**Progress: ${sum('done')} of ${sum('all')} steps done**`, '',
  '| Day | Done | |', '|---|---|---|',
  ...real.map(d => `| ${d.name} | ${d.done} of ${d.all} | ${bar(d)} |`), '',
  `**Next step:** ${next ?? 'everything is ticked'}`, END].join('\n');
md = md.slice(0, md.indexOf(START)) + block + body;
writeFileSync(file, md);
console.log(`${sum('done')} of ${sum('all')} steps done. Next: ${next ?? 'nothing left'}`);
