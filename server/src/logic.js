const BUCKETS = ['0-5', '6-10', '11+'];

function bucketOf(runs) {
  return runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+';
}

// 10 for the right bucket, 3 for a neighbouring bucket, else 0
function pointsFor(predicted, actual) {
  const d = Math.abs(BUCKETS.indexOf(predicted) - BUCKETS.indexOf(actual));
  return d === 0 ? 10 : d === 1 ? 3 : 0;
}

// commentary guard: every digit in the AI line must come from the ball data
function numbersOk(text, b) {
  const allowed = new Set([b.runs, b.over + 1, b.ball_in_over, b.extra_runs].map(String));
  return (text.match(/\d+/g) || []).every((n) => allowed.has(n));
}

function legalOvers(legal) {
  return `${Math.floor(legal / 6)}.${legal % 6}`;
}

function runRate(runs, legal) {
  return legal ? Number(((runs * 6) / legal).toFixed(2)) : 0;
}

module.exports = { BUCKETS, bucketOf, pointsFor, numbersOk, legalOvers, runRate };