// Company name -> LinkedIn page picker, v2 (2 Jan 2027). Source: workers/n8n-company-linkedin/scorer-v2.js in the repo.
// v2 rejects a page whose legal form is from another country and a page that misses the distinctive words of the name.
const companyName = $('Webhook1').first().json.body.input_data;
const results = $json.organic || [];
const opts = {};
const __r = (function () {
const STOPWORDS = [
  'inc','incorporated','corp','corporation','co','company','ltd','limited','llc','lllp',
  'llp','lp','plc','group','holding','holdings','international','worldwide','global',
  'the','and','of','for','private','pvt','pte','pty','trust',
  'gmbh','ag','ug','kg','ohg','se','sa','sas','sarl','sprl','bv','nv','cv','ab','as',
  'aps','oy','oyj','spa','srl','sl','slu','sac','doo','zoo','sp','kft','zrt','dba',
  'ooo','oao','zao','pao','jsc','pjsc','psc','wll','fzco','fze','fzllc','kk','sdn','bhd','tbk',
];
const TRAILING_SUFFIXES = ['corporation','incorporated','limited','holdings','holding',
  'company','group','corp','inc','ltd','llc','plc','gmbh','sarl','sas'];
const ACCEPT_SCORE = 3;
const SLUG_COVERAGE_MIN = 0.35;
const SINGLE_WORD_MIN_RATIO = 0.55;
function normalize(str) { return (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function tokenize(str) {
  const acronymMerged = normalize(str).replace(/\b(?:[a-zA-Z]\.){2,}/g, m => m.replace(/\./g, ''));
  return acronymMerged.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
}
function contentWords(str) { return tokenize(str).filter(w => !STOPWORDS.includes(w) && w.length >= 2); }
function coreOf(str) {
  const tokens = normalize(str || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  let core = tokens.filter(t => !STOPWORDS.includes(t)).join('');
  if (tokens.length === 1) {
    for (const suf of TRAILING_SUFFIXES) {
      if (core.endsWith(suf) && core.length - suf.length >= 4) { core = core.slice(0, -suf.length); break; }
    }
  }
  return core || tokens.join('');
}
function getAcronyms(name) {
  const out = new Set();
  for (const set of [tokenize(name), contentWords(name)]) { if (set.length >= 2) out.add(set.map(w => w[0]).join('')); }
  return [...out].filter(a => a.length >= 2);
}
function matches(word, haystack) {
  if (haystack.includes(word)) return true;
  if (word.length < 6) return false;
  const stem = word.slice(0, Math.max(4, Math.ceil(word.length * 0.7)));
  return haystack.includes(stem);
}
function getSlug(url) { const m = (url || '').match(/linkedin\.com\/company\/([^/?]+)/i); return m ? decodeURIComponent(m[1]) : null; }
const words = contentWords(companyName);
const acronyms = getAcronyms(companyName);
const FORM_FAMILY = { inc:'us', incorporated:'us', corp:'us', corporation:'us', llc:'us', llp:'us', lp:'us',
  ltd:'uk', limited:'uk', plc:'uk', pvt:'in', private:'in', pty:'au', gmbh:'de', ag:'de', kg:'de', ug:'de',
  sa:'fr', sas:'fr', sarl:'fr', bv:'nl', nv:'nl', ab:'se', as:'no', aps:'dk', oy:'fi', oyj:'fi', spa:'it', srl:'it',
  sl:'es', slu:'es', kft:'hu', zrt:'hu', ooo:'ru', sdn:'my', bhd:'my', kk:'jp', tbk:'id',
  /* v2 */ pte:'sg', sro:'cz', as_cz:'cz', spzoo:'pl', sirketi:'tr', lda:'pt', sau:'es', bvba:'be', oü:'ee', ou:'ee' };
function formFamilies(str) {
  /* v2: collapse dotted forms first: a.s. -> as_cz, s.r.o. -> sro, sp. z o.o. -> spzoo, A.S./A.Ş. (Turkish) -> sirketi */
  let n = String(str || '').replace(/\ba\.\s*ş\.?/gi, ' sirketi ').replace(/\bş\s*t\s*i\.?/gi, ' sirketi ');
  n = normalize(n).toLowerCase();
  n = n.replace(/\bsp\.?\s*z\s*o\.?\s*o\.?/g, ' spzoo ').replace(/\bs\.\s*r\.\s*o\.?/g, ' sro ').replace(/\ba\.\s*s\.(?=\s|$)/g, ' as_cz ')
       .replace(/\bltd\.?\s*sti\b/g, ' sirketi ').replace(/\bs\.\s*a\.(?=\s|$)/g, ' sa ').replace(/\bs\.\s*p\.\s*a\.?/g, ' spa ');
  const t = n.split(/[^a-z0-9_]+/).filter(Boolean);
  const f = new Set(); t.forEach(w => { if (FORM_FAMILY[w]) f.add(FORM_FAMILY[w]); });
  if (f.has('in')) f.delete('uk');
  return f;
}
function formsClash(a, b, strict) {
  const fa = formFamilies(a), fb = formFamilies(b);
  /* v2: 'Ltd' / 'Limited' is used worldwide (Chinese 'Co., Ltd', Turkish, Indian), so it proves nothing when rejecting */
  if (strict) { const soft = w => /\b(ltd|limited)\b/i.test(w); if (soft(a)) fa.delete('uk'); if (soft(b)) fb.delete('uk'); }
  if (!fa.size || !fb.size) return false;
  for (const x of fa) if (fb.has(x)) return false;
  return true;
}
function followersOf(s) {
  const m = String(s || '').replace(/,/g, '').match(/([\d.]+)\s*([KM]?)\+?\s*followers/i);
  if (!m) return 0;
  return Math.round(parseFloat(m[1]) * (m[2].toUpperCase() === 'M' ? 1e6 : m[2].toUpperCase() === 'K' ? 1e3 : 1));
}
function scoreResult(r) {
  const slug = getSlug(r.link);
  if (!slug || words.length === 0) return null;
  const slugCore = coreOf(slug);
  const titleCore = coreOf(r.title);
  const snippetCore = normalize(r.snippet || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const titleWords = contentWords(r.title);
  const inTitle = words.filter(w => matches(w, titleCore));
  const titleHead = coreOf(String(r.title || '').split(/\s[|\-\u2013\u2014]\s/)[0]);
  /* v2: a page whose legal form is from another country is another company */
  if (formsClash(companyName, r.title, !opts.retry) || formsClash(companyName, slug.replace(/-/g, ' '), !opts.retry)) return null;
  const out = s => ({ url: r.link, slug, slugCore, score: s, position: r.position ?? 999, title: r.title,
    titleExact: !!titleHead && titleHead === coreOf(companyName) && !formsClash(companyName, r.title), followers: followersOf(r.displayedLink) });
  if (!words.some(w => matches(w, slugCore))) {
    const acro = acronyms.find(a => slugCore === a || slugCore.startsWith(a));
    if (!acro) return null;
    let s = slugCore === acro ? 3 : 1.5;
    if (inTitle.length === words.length) s += 1.5;
    else if (inTitle.length >= 2) s += 1;
    return out(s);
  }
  if (words.length === 1) {
    const w = words[0];
    const ratio = w.length / slugCore.length;
    const sameAsTitle = titleWords.length === 1 && titleWords[0] === w;
    let s = 0;
    if (slugCore === w) s = 4;
    else if (slugCore.startsWith(w) && ratio >= SINGLE_WORD_MIN_RATIO) s = 3;
    else if (slugCore.startsWith(w) && ratio >= SLUG_COVERAGE_MIN && sameAsTitle) s = 3;
    if (s > 0 && titleCore.startsWith(w)) s += 0.5;
    return out(s);
  }
  const inSlug = words.filter(w => matches(w, slugCore));
  /* v2: on a name of 2+ words, the first distinctive word (4+ letters, not generic) must be in the slug or the
     title, and at least half of the words must be in the slug or the title. Stops "ELV Produkt" -> "ELV Products
     Marketing Pte" style picks and "China National Heavy Machinery" -> an unrelated page. */
  const GENERIC = ['china','national','heavy','industry','industries','industrial','technology','technologies','tech','electric','electrical',
    'electronic','electronics','elektronik','systems','system','solutions','services','equipment','engineering','railway','rail','machinery',
    'makine','makina','sanayi','ticaret','trading','manufacturing','products','product','produkt','international','europe','france',
    'germany','deutschland','polska','italia','espana','science','sci','precision','intelligent','display','lighting','parts',
    // legal forms written out, and their abbreviations
    'san','tic','ve','spolka','ograniczona','odpowiedzialnoscia','akcyjna','komandytowa','gesellschaft','beschrankter','haftung',
    'sociedad','anonima','limitada','societa','responsabilita','limitata','societe','anonyme','anonim','sirketi','mbh',
    // cities / provinces that open many Chinese company names
    'beijing','shanghai','shenzhen','guangzhou','chengdu','suzhou','hangzhou','ningbo','wuxi','qingdao','tianjin','nanjing','wuhan','xian',
    'dalian','shenyang','tangshan','taiyuan','zhuzhou','changsha','jinzhou','jiangsu','zhejiang','shandong','hebei','henan','hunan','anhui',
    'fujian','guangdong','sichuan','liaoning','shanxi','shaanxi','jiangxi','hubei'];
  const meaningful = words.filter(w => w.length >= 3).length ? words.filter(w => w.length >= 3) : words;
  const seen = w => matches(w, slugCore) || matches(w, titleCore);
  const distinctive = meaningful.filter(w => !GENERIC.includes(w));
  if (distinctive.length && distinctive.filter(seen).length * 2 < distinctive.length) return null;
  if (meaningful.filter(seen).length * 2 < meaningful.length) return null;
  const coverage = inSlug.reduce((n, w) => n + w.length, 0) / slugCore.length;
  const prefixHit = words.some(w => slugCore.startsWith(w.slice(0, 4)));
  let s = Math.min(inSlug.length, 3) * 1.5;
  if (prefixHit) s += 1;
  if (coverage >= SLUG_COVERAGE_MIN) s += 1;
  if (inTitle.length === words.length) s += 1.5;
  else if (inTitle.length >= 2) s += 1;
  if (s < ACCEPT_SCORE && words.every(w => matches(w, snippetCore))) s += 0.5;
  return out(s);
}
const scored = (results || []).map(scoreResult).filter(Boolean)
  .sort((a, b) => b.score - a.score
    || (b.titleExact === true) - (a.titleExact === true)
    || (a.titleExact && b.titleExact ? (b.followers || 0) - (a.followers || 0) : 0)
    || a.position - b.position);
const seen = new Set();
const candidates = scored.filter(c => !seen.has(c.slug) && seen.add(c.slug));
const winner = candidates.find(c => c.score >= (opts.retry && words.length === 1 ? 4 : ACCEPT_SCORE));
if (!winner) return { bestUrl: 'Not found', matchWords: words, candidates };
return { bestUrl: `https://www.linkedin.com/company/${winner.slug}/`, foundUrl: winner.url, matchScore: winner.score, matchWords: words, candidates, winnerTitle: winner.title };
})();
return [{ json: __r }];
