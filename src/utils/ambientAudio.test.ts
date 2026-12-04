import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AMBIENT_TRACKS,
  formatTrackClock,
  getAdjacentTrackIndex,
} from './ambientAudio.ts';

test('AMBIENT_TRACKS and playlist navigation wrap seamlessly', () => {
  assert.ok(AMBIENT_TRACKS.length >= 5);
  assert.equal(getAdjacentTrackIndex(0, -1, 5), 4);
  assert.equal(getAdjacentTrackIndex(4, 1, 5), 0);
  assert.equal(getAdjacentTrackIndex(2, 1, 5), 3);
  assert.equal(formatTrackClock(0), '0:00');
  assert.equal(formatTrackClock(195), '3:15');
});
