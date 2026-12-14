const assert = require('node:assert/strict');
const {points, fit, sumSquaredResiduals} = require('../least-squares/models.js');
const best = fit(points);
const bestError = sumSquaredResiduals(points, best);

assert(points.length >= 2);
assert(best.slope > 0);
assert(Math.abs(points.reduce((sum, point) => sum + point.score - (best.intercept + best.slope * point.hours), 0)) < 1e-10);
assert(bestError < sumSquaredResiduals(points, {slope: 3, intercept: 20}));
assert(bestError < sumSquaredResiduals(points, {slope: best.slope + 1, intercept: best.intercept}));
assert.throws(() => fit([{hours: 2, score: 10}]), RangeError);
assert.throws(() => fit([{hours: 2, score: 10}, {hours: 2, score: 12}]), RangeError);
assert.equal(sumSquaredResiduals([{hours: 1, score: 5}], {slope: 2, intercept: 1}), 4);
console.log(`PASS least-squares fit, residual sum, error minimisation and invalid datasets (best SSres ${bestError.toFixed(2)})`);
