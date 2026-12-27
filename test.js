import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from './game.js';

test('prediction scoring', () => {
  assert.equal(G.points('0-5', '0-5'), 10);
  assert.equal(G.points('0-5', '6-10'), 3);
  assert.equal(G.points('0-5', '11+'), 0);
});
test('wides do not count as legal balls', () => {
  const b = G.nextBall(null, () => 0.01);
  assert.equal(b.score.runs, 1);
  assert.equal(b.score.overs, '0.0');
});
test('unsupported questions are refused', () => {
  assert.match(G.answer(G.ruleIntent('Who will win?'), [G.nextBall(null)]), /can’t answer/);
});
