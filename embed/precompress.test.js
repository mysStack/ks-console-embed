const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { gunzipSync } = require('node:zlib');
const test = require('node:test');

test('gzip sidecars preserve original bytes and mtime, including nested assets', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'v3-gzip-'));
  try {
    fs.mkdirSync(path.join(root, 'nested path'));
    const files = ['main.js', 'nested path/locale-zh.json', 'style.css', 'icon.svg'];
    const content = Buffer.from('alpha and beta; '.repeat(300));
    for (const name of files) {
      const file = path.join(root, name);
      fs.writeFileSync(file, content);
      fs.utimesSync(file, 1600000000, 1600000000);
    }
    for (const name of ['small.js', 'already-compressed.woff2', 'source.js.map']) {
      fs.writeFileSync(path.join(root, name), name === 'small.js' ? 'hi' : content);
    }
    execFileSync('sh', [path.join(__dirname, 'precompress.sh'), root]);
    for (const name of files) {
      const file = path.join(root, name);
      assert.deepEqual(fs.readFileSync(file), content);
      assert.deepEqual(gunzipSync(fs.readFileSync(file + '.gz')), content);
      assert.equal(fs.statSync(file + '.gz').mtimeMs, fs.statSync(file).mtimeMs);
    }
    for (const name of ['small.js', 'already-compressed.woff2', 'source.js.map']) {
      assert.equal(fs.existsSync(path.join(root, name + '.gz')), false);
    }
    // Repeatable image build; no .gz.gz files are generated.
    execFileSync('sh', [path.join(__dirname, 'precompress.sh'), root]);
    assert.equal(fs.existsSync(path.join(root, 'main.js.gz.gz')), false);
    assert.deepEqual(gunzipSync(fs.readFileSync(path.join(root, 'main.js.gz'))), content);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
