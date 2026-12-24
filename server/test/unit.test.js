const test = require('node:test');
const assert = require('node:assert/strict');
const { bucketOf, pointsFor, numbersOk, legalOvers, runRate } = require('../src/logic');
const { blocklistHit } = require('../src/ai');

test('bucketOf puts runs in the right bucket at the boundaries', () => {
  assert.equal(bucketOf(0), '0-5');
  assert.equal(bucketOf(5), '0-5');
  assert.equal(bucketOf(6), '6-10');
  assert.equal(bucketOf(10), '6-10');
  assert.equal(bucketOf(11), '11+');
  assert.equal(bucketOf(36), '11+');
});

test('pointsFor gives 10 exact, 3 neighbouring, 0 otherwise', () => {
  assert.equal(pointsFor('6-10', '6-10'), 10);
  assert.equal(pointsFor('0-5', '6-10'), 3);
  assert.equal(pointsFor('11+', '6-10'), 3);
  assert.equal(pointsFor('0-5', '11+'), 0);
  assert.equal(pointsFor('11+', '0-5'), 0);
});

test('overs count legal balls only', () => {
  assert.equal(legalOvers(0), '0.0');
  assert.equal(legalOvers(6), '1.0');
  assert.equal(legalOvers(53), '8.5');
});

test('run rate is runs per over, and 0 with no balls', () => {
  assert.equal(runRate(86, 53), 9.74);
  assert.equal(runRate(12, 6), 12);
  assert.equal(runRate(0, 0), 0);
});

const ball = { runs: 4, over: 2, ball_in_over: 3, extra_runs: 0 };

test('commentary guard accepts lines using only numbers from the ball', () => {
  assert.equal(numbersOk('Cracked away for four', ball), true);
  assert.equal(numbersOk('4 runs in over 3', ball), true);
});

test('commentary guard rejects invented numbers', () => {
  assert.equal(numbersOk('Kohli reaches 50 with that shot', ball), false);
  assert.equal(numbersOk('That is his 7th boundary', ball), false);
});

test('moderation blocks abuse, including disguised and spaced-out words', () => {
  assert.equal(blocklistHit('you are a f u c k i n g idiot'), true);
  assert.equal(blocklistHit('what a sh1t over'), true);
  assert.equal(blocklistHit('he is a bastard'), true);
});

test('moderation does not block normal cricket talk', () => {
  assert.equal(blocklistHit('What a shot by Kohli!'), false);
  assert.equal(blocklistHit('this hit was massive'), false);
  assert.equal(blocklistHit('Terrible bowling, they should drop him'), false);
});