const fs = require('fs');
const path = require('path');

function walk(dir, files = []) {
  fs.readdirSync(dir).forEach(file => {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) walk(fullPath, files);
    else if (fullPath.endsWith('.jsx') || fullPath.endsWith('.js') || fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) files.push(fullPath);
  });
  return files;
}

const srcFiles = walk(path.join(process.cwd(), 'src'));
const brokenImports = [];

srcFiles.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  // Match `import ... from "..."` and `import("...")`
  const importRegex = /import\s+[^'"]*?['"]([^'"]+)['"]/g;
  let match;
  while ((match = importRegex.exec(content)) !== null) {
    const importPath = match[1];
    if (importPath.startsWith('.')) {
      const dir = path.dirname(file);
      const resolved = path.resolve(dir, importPath);
      // extensions to check
      const exts = ['.jsx', '.js', '.tsx', '.ts', '/index.jsx', '/index.js', '/index.tsx', '/index.ts'];
      let found = false;
      if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        found = true;
      } else {
        for (const ext of exts) {
          if (fs.existsSync(resolved + ext)) {
            found = true;
            break;
          }
        }
      }
      
      if (!found) {
        brokenImports.push({ file: path.relative(process.cwd(), file), import: importPath });
      }
    }
  }
});

console.log(JSON.stringify(brokenImports, null, 2));
