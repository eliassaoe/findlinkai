// node compare.js <serp.json> <testset.json> : old (v1, one query) vs new (v2 + retry without legal forms)
const fs = require('fs');
const v1 = require('./scorer-v1.js'), v2 = require('./scorer-v2.js');
const { stripForms } = require('./retry.js');
const serp = JSON.parse(fs.readFileSync(process.argv[2]));
const test = JSON.parse(fs.readFileSync(process.argv[3]));
const byQ = {};
for (const it of serp) { const q = it.searchQuery && it.searchQuery.term; if (q) byQ[q.trim()] = (it.organicResults || []).map((r, i) => ({ link: r.url, title: r.title, snippet: r.description, displayedLink: r.displayedUrl, position: i + 1 })); }
const rows = [];
for (const [name, group] of test) {
  const q1 = byQ[(name + ' site:linkedin.com/company').trim()];
  if (!q1) { rows.push({ name, group, skip: 'no serp' }); continue; }
  const a = v1.score(name, q1).bestUrl;
  let b = v2.score(name, q1).bestUrl, via = 'q1';
  const alt = stripForms(name);
  if (b === 'Not found' && alt && alt !== name) { const q2 = byQ[(alt + ' site:linkedin.com/company').trim()]; if (q2) { const r2 = v2.score(name, q2, { retry: true }); b = r2.bestUrl; via = 'q2'; } else via = 'q2-missing'; }
  rows.push({ name, group, old: a.replace('https://www.linkedin.com/company/', ''), new: b.replace('https://www.linkedin.com/company/', ''), via });
}
console.log(JSON.stringify(rows, null, 0).replace(/},{/g, '},\n{'));
