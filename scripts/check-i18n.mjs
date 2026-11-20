// Every t('…') text in src has a French and an Arabic entry with the same {placeholders}.
//   node scripts/check-i18n.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = [];
const walk = (dir) =>
  readdirSync(dir).forEach((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.tsx?$/.test(f) && !/[\\/]lib[\\/](fr|ar)\.ts$/.test(p)) files.push(p);
  });
walk('src');

const texts = new Set();
const unescape = (s) => s.replace(/\\'/g, "'");
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)) texts.add(unescape(m[1]));
  for (const m of s.matchAll(/\btn\([^,]+,\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'/g)) {
    texts.add(unescape(m[1]));
    texts.add(unescape(m[2]));
  }
  // texts kept in constants and shown with t(): label / hint fields
  for (const m of s.matchAll(/\b(?:label|hint): '((?:[^'\\]|\\.)*)'/g)) texts.add(unescape(m[1]));
  // lists of texts shown with t(): const QUICK_REASONS = ['…', '…']
  for (const list of s.matchAll(/const [A-Z_]+ = \[('[^\]]*')\]/g)) {
    for (const m of list[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)) texts.add(unescape(m[1]));
  }
  for (const m of s.matchAll(/const OTHER = '([^']+)'/g)) texts.add(m[1]);
}
// the school's usual equipment names, shown with t() in reports
for (const name of ['PCs', 'Projector / smart board', 'Lab benches (physique)', 'Lab benches (SVT)', 'Sports ground / gym', 'Technology workshop']) texts.add(name);
// language names are always shown in their own language
for (const name of ['English', 'Français', 'العربية']) texts.delete(name);

const dict = (lang) => {
  const s = readFileSync(`src/lib/${lang}.ts`, 'utf8');
  return Function(`return ${s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)}`)();
};
const placeholders = (x) => [...x.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();

let problems = 0;
for (const lang of ['fr', 'ar']) {
  const d = dict(lang);
  for (const text of texts) {
    if (!(text in d)) {
      console.log(`${lang}: missing "${text}"`);
      problems++;
    } else if (placeholders(text) !== placeholders(d[text])) {
      console.log(`${lang}: placeholders differ in "${text}"`);
      problems++;
    }
  }
}
console.log(`${texts.size} texts checked, ${problems} problems`);
process.exitCode = problems ? 1 : 0;
