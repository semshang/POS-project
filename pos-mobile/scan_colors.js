const fs = require('fs');
const path = require('path');
const root = path.join(process.cwd(), 'src');
function walk(dir) {
  const res = [];
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, name.name);
    if (name.isDirectory()) res.push(...walk(fp));
    else if (/\.tsx?$/.test(name.name)) res.push(fp);
  }
  return res;
}
const importRegex = /import\s+\{\s*colors\s*\}\s+from\s+['\"][^\"\"]+['\"]/;
const useThemeRegex = /const\s+\{\s*colors\s*\}\s*=\s*useTheme\(\)/;
const constColorsRegex = /const\s+colors\s*=/;
const files = walk(root);
const probs = [];
for (const file of files) {
  const txt = fs.readFileSync(file, 'utf8');
  if (txt.includes('colors.')) {
    if (importRegex.test(txt) || useThemeRegex.test(txt) || constColorsRegex.test(txt)) continue;
    probs.push(file);
  }
}
console.log(probs.length);
for (const p of probs) console.log(p);
