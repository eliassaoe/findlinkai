// The name sent to the second Google search: legal forms and brackets removed (v2).
const FORMS = ['gmbh','ag','ug','kg','ohg','mbh','co','se','sa','sas','sasu','sarl','sprl','bv','bvba','nv','cv','ab','as','aps','oy','oyj','spa',
  'srl','sl','slu','sau','sac','doo','kft','zrt','ooo','oao','zao','pao','jsc','pjsc','llc','inc','ltd','limited','plc','corp','corporation',
  'pvt','pte','pty','holding','holdings','group','lda','sirketi','anonim','tic','san','ve','sti','kk','bhd','sdn','tbk','incl','company'];
function stripForms(name) {
  let n = String(name || '').replace(/\([^)]*\)/g, ' ');
  n = n.replace(/\bsp\.?\s*z\s*o\.?\s*o\.?/gi, ' ').replace(/\bs\.\s*r\.\s*o\.?/gi, ' ').replace(/\b[as]\.\s*[sşa]\.(?=\s|$|,)/gi, ' ')
       .replace(/\bs\.\s*p\.\s*a\.?/gi, ' ').replace(/\be\.\s*v\.?/gi, ' ').replace(/\bu\.\s/gi, ' ');
  const toks = n.split(/[\s,&|/]+/).filter(Boolean);
  const keep = toks.filter(t => !FORMS.includes(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.\-]/g, '')));
  return keep.join(' ').replace(/\s+/g, ' ').replace(/[\s.,-]+$/, '').trim();
}
module.exports = { stripForms };
