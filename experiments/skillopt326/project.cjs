// Offline only. The caller keeps the source and labels outside Target's workspace.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');

function project(bytes, split, id) {
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    '440adccba342f6b1535d457b709ecb4043b467b86824c708f1a2046d6375057a');
  const rows = JSON.parse(bytes).filter(row => row.split === split && row.id === id);
  assert.equal(rows.length, 1);
  const { path, spec, context, body } = rows[0];
  return { path, spec, context, body };
}

if (require.main === module) {
  const bytes = fs.readFileSync(process.argv[2]);
  for (const { split, id } of JSON.parse(bytes)) {
    assert.deepEqual(Object.keys(project(bytes, split, id)), ['path', 'spec', 'context', 'body']);
  }
  assert.throws(() => project(bytes, 'practice', 'c1'));
  assert.throws(() => project(Buffer.from('[]'), 'comparison', 'c1'));
  console.log('28 projections and two rejection checks passed');
}

module.exports = { project };

