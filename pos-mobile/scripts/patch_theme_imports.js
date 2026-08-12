const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'src');

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
      continue;
    }
    if (!/\.(ts|tsx|js|jsx)$/.test(entry.name)) continue;
    let content = fs.readFileSync(fullPath, 'utf8');
    const original = content;
    content = content
      .replace(/from ['\"]\.\.\/theme\/colors['\"]/g, 'from "../styles/colors"')
      .replace(/from ['\"]\.\.\/theme\/typography['\"]/g, 'from "../styles/typography"')
      .replace(/from ['\"]\.\.\/theme\/theme['\"]/g, 'from "../styles/colors"')
      .replace(/from ['\"]\.\.\/\.\.\/theme\/colors['\"]/g, 'from "../../styles/colors"')
      .replace(/from ['\"]\.\.\/\.\.\/theme\/typography['\"]/g, 'from "../../styles/typography"')
      .replace(/from ['\"]\.\.\/\.\.\/theme\/theme['\"]/g, 'from "../../styles/colors"');
    if (content !== original) {
      fs.writeFileSync(fullPath, content, 'utf8');
      console.log('patched', fullPath);
    }
  }
}

walk(root);
