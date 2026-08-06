const fs = require('fs');
const path = require('path');
const root = path.join(process.cwd(), 'src');
function walk(dir) {
  const res = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === 'node_modules') continue;
      res.push(...walk(fp));
    } else if (/\.(ts|tsx)$/.test(ent.name)) {
      res.push(fp);
    }
  }
  return res;
}
const files = walk(root);
let suspiciousFiles = [];
for (const file of files) {
  const txt = fs.readFileSync(file, 'utf8');
  if (!/\bcolors\b/.test(txt)) continue;
  const hasColorsImport = /import\s+\{[^}]*\bcolors\b[^}]*\}\s+from\s+['"][^'"]+['"]/m.test(txt);
  const hasThemeDestruct = /const\s+\{[^}]*\bcolors\b[^}]*\}\s*=\s*useTheme\(\)/m.test(txt);
  const hasColorsDecl = /\b(?:const|let|var)\s+colors\b/.test(txt);
  const lines = txt.split(/\r?\n/);
  const badLines = [];
  lines.forEach((line, index) => {
    if (/\bcolors\b/.test(line)) {
      const isImport = /import\s+\{[^}]*\bcolors\b[^}]*\}\s+from\s+['"][^'"]+['"]/.test(line);
      const isDecl = /\b(?:const|let|var)\s+colors\b/.test(line);
      const isUseTheme = /const\s+\{[^}]*\bcolors\b[^}]*\}\s*=\s*useTheme\(\)/.test(line);
      if (!isImport && !isDecl && !isUseTheme) badLines.push({ line: index + 1, text: line.trim() });
    }
  });
  if (badLines.length > 0 && !hasColorsImport && !hasThemeDestruct && !hasColorsDecl) {
    suspiciousFiles.push({ file, badLines, hasColorsImport, hasThemeDestruct, hasColorsDecl });
  }
}
console.log(JSON.stringify(suspiciousFiles, null, 2));
