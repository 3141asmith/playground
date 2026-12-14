(() => {
  'use strict';

  const points = [
    {student: 1, hours: 1, score: 37},
    {student: 2, hours: 2, score: 43},
    {student: 3, hours: 3, score: 49},
    {student: 4, hours: 4, score: 52},
    {student: 5, hours: 5, score: 59},
    {student: 6, hours: 6, score: 64},
    {student: 7, hours: 7, score: 67},
    {student: 8, hours: 8, score: 76},
    {student: 9, hours: 9, score: 78}
  ];

  function fit(data) {
    if (data.length < 2) throw new RangeError('At least two data points are required.');
    const meanX = data.reduce((sum, point) => sum + point.hours, 0) / data.length;
    const meanY = data.reduce((sum, point) => sum + point.score, 0) / data.length;
    const variance = data.reduce((sum, point) => sum + (point.hours - meanX) ** 2, 0);
    if (variance === 0) throw new RangeError('Study times must not all be identical.');
    const covariance = data.reduce((sum, point) => sum + (point.hours - meanX) * (point.score - meanY), 0);
    const slope = covariance / variance;
    return {slope, intercept: meanY - slope * meanX};
  }

  function sumSquaredResiduals(data, line) {
    return data.reduce((sum, point) => {
      const residual = point.score - (line.intercept + line.slope * point.hours);
      return sum + residual ** 2;
    }, 0);
  }

  const api = {points, fit, sumSquaredResiduals};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.LeastSquaresModels = api;
})();
