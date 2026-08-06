const fs = require('fs');
const path = require('path');
const root = path.join(process.cwd(), 'src');
function walk(dir) {
  const res = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, ent.name);
    if (ent.isDirectory()) res.push(...walk(fp));
    else if (/\.(ts|tsx)$/.test(ent.name)) res.push(fp);
  }
  return res;
}
const files = walk(root);
for (const file of files) {
  const txt = fs.readFileSync(file, 'utf8');
  if (!/\bcolors\b/.test(txt)) continue;
  const hasColorsImport = /import\s+\{[^}]*\bcolors\b[^}]*\}\s+from\s+['"][^'"]+['"]/m.test(txt);
  const hasUseThemeImport = /import\s+\{[^}]*\buseTheme\b[^}]*\}\s+from\s+['"][^'"]+['"]/m.test(txt);
  const hasColorsDecl = /\b(?:const|let|var)\s+colors\b/.test(txt);
  const hasUseThemeDestruct = /\bconst\s+\{[^}]*\bcolors\b[^}]*\}\s*=\s*useTheme\(\)/m.test(txt);
  if (!hasColorsImport && !hasColorsDecl && !hasUseThemeDestruct) {
    console.log('FILE', file);
    console.log('  hasColorsImport', hasColorsImport, 'hasUseThemeImport', hasUseThemeImport, 'hasColorsDecl', hasColorsDecl, 'hasUseThemeDestruct', hasUseThemeDestruct);
    const lines = txt.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (/\bcolors\b/.test(line)) {
        console.log(`${index + 1}: ${line}`);
      }
    });
    console.log('----');
  }
}
