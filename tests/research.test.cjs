const { test } = require('node:test');
const assert = require('node:assert/strict');
const { tracks, protocol, getTrack, getRelatedTracks } = require('../.test-dist/research.js');

test('every research node has a unique ID, position, and existing narrative', () => {
  assert.equal(tracks.length, 4);
  assert.equal(new Set(tracks.map(track => track.id)).size, tracks.length);
  assert.equal(new Set(tracks.map(track => track.position.join(':'))).size, tracks.length);
  for (const track of tracks) {
    assert.equal(getTrack(track.id), track);
    assert.ok(track.description.length > 20);
    assert.equal(track.position.length, 3);
    assert.ok(track.position.every(Number.isFinite));
    assert.ok(track.topics.length >= 3);
  }
});

test('research links are reciprocal and always resolve to other catalog nodes', () => {
  for (const track of tracks) {
    const related = getRelatedTracks(track.id);
    assert.ok(related.length > 0);
    for (const next of related) {
      assert.notEqual(next.id, track.id);
      assert.ok(tracks.includes(next));
      assert.ok(getRelatedTracks(next.id).some(back => back.id === track.id));
    }
  }
});

test('retained protocol values include explicit concept or unverified provenance', () => {
  assert.equal(protocol.length, 4);
  for (const metric of protocol) assert.match(metric.caption, /概念|示例/);
  assert.deepEqual(protocol.map(metric => metric.value), ['ZK-POS', '128,420 TPS', '256', '−99.8%']);
});
