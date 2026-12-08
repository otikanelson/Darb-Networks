const fs = require('fs');
const path = require('path');

// Fix Babel lru-cache issue
const babelFile = path.join(__dirname, '..', 'node_modules', '@babel', 'helper-compilation-targets', 'lib', 'index.js');
try {
  let content = fs.readFileSync(babelFile, 'utf8');
  if (!content.includes('_lruCacheModule')) {
    const oldImport = 'var _lruCache = require("lru-cache");';
    const newImport = 'var _lruCacheModule = require("lru-cache");\nvar _lruCache = _lruCacheModule.LRUCache || _lruCacheModule.default || _lruCacheModule;';
    content = content.replace(oldImport, newImport);
    fs.writeFileSync(babelFile, content);
  }
} catch (e) {
  // Ignore errors
}

// Fix lucide-react exports for Vite
const lucideFile = path.join(__dirname, '..', 'node_modules', 'lucide-react', 'package.json');
try {
  let lucideJson = JSON.parse(fs.readFileSync(lucideFile, 'utf8'));
  if (lucideJson.exports && lucideJson.exports['.']) {
    const main = lucideJson.exports['.'];
    // Ensure types is listed first for proper resolution
    if (!main.types) {
      main.types = './dist/lucide-react.d.ts';
      fs.writeFileSync(lucideFile, JSON.stringify(lucideJson, null, 2));
    }
  }
} catch (e) {
  // Ignore errors
}

// Make vite executable
try {
  fs.chmodSync(path.join(__dirname, '..', 'node_modules', '.bin', 'vite'), 0o755);
} catch (e) {
  // Ignore errors
}
