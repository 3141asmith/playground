(() => {
  'use strict';

  const {points, fit, sumSquaredResiduals} = window.LeastSquaresModels;
  const best = fit(points);
  const svg = document.getElementById('chart');
  const slopeInput = document.getElementById('slope');
  const interceptInput = document.getElementById('intercept');
  const squaresToggle = document.getElementById('show-squares');
  const plot = {left: 78, right: 930, top: 34, bottom: 398};
  const yScale = {min: 20, max: 100};
  const x = hours => plot.left + hours / 10 * (plot.right - plot.left);
  const y = score => plot.bottom - (score - yScale.min) / (yScale.max - yScale.min) * (plot.bottom - plot.top);
  const scoreAt = (position, min = yScale.min, max = yScale.max) => min + (plot.bottom - position) / (plot.bottom - plot.top) * (max - min);
  const ns = 'http://www.w3.org/2000/svg';
  let drag = null;

  function node(tag, attrs, text) {
    const element = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function renderAxes() {
    svg.querySelector('.axis-layer')?.remove();
    const layer = node('g', {class: 'axis-layer', 'aria-hidden': 'true'});
    for (let score = yScale.min; score <= yScale.max; score += 20) {
      const py = y(score);
      layer.append(
        node('line', {x1: plot.left, x2: plot.right, y1: py, y2: py, class: 'grid-line'}),
        node('text', {x: plot.left - 15, y: py + 4, 'text-anchor': 'end', class: 'tick'}, String(score))
      );
    }
    for (let hours = 0; hours <= 10; hours += 2) {
      const px = x(hours);
      layer.append(
        node('line', {x1: px, x2: px, y1: plot.top, y2: plot.bottom, class: 'grid-line vertical'}),
        node('text', {x: px, y: plot.bottom + 25, 'text-anchor': 'middle', class: 'tick'}, String(hours))
      );
    }
    layer.append(
      node('line', {x1: plot.left, x2: plot.left, y1: plot.top, y2: plot.bottom, class: 'axis-line'}),
      node('line', {x1: plot.left, x2: plot.right, y1: plot.bottom, y2: plot.bottom, class: 'axis-line'}),
      node('text', {x: (plot.left + plot.right) / 2, y: 460, 'text-anchor': 'middle', class: 'axis-label'}, 'Study time (hours)'),
      node('text', {x: 18, y: (plot.top + plot.bottom) / 2, 'text-anchor': 'middle', class: 'axis-label', transform: `rotate(-90 18 ${(plot.top + plot.bottom) / 2})`}, 'Test score')
    );
    svg.append(layer);
  }

  function lineY(line, hours) {
    return line.intercept + line.slope * hours;
  }

  function render() {
    const line = {slope: Number(slopeInput.value), intercept: Number(interceptInput.value)};
    const currentError = sumSquaredResiduals(points, line);
    const bestError = sumSquaredResiduals(points, best);
    const errorGap = Math.max(0, currentError - bestError);
    document.getElementById('slope-value').textContent = line.slope.toFixed(3);
    document.getElementById('intercept-value').textContent = line.intercept.toFixed(3);
    slopeInput.setAttribute('aria-valuetext', `${line.slope.toFixed(3)} score points per study hour`);
    interceptInput.setAttribute('aria-valuetext', `${line.intercept.toFixed(3)} score points`);
    document.getElementById('equation').textContent = `Your line: score = ${line.intercept.toFixed(3)} + ${line.slope.toFixed(3)} × hours`;
    document.getElementById('current-error').textContent = currentError.toFixed(3);
    document.getElementById('best-error').textContent = bestError.toFixed(3);
    document.getElementById('error-gap').textContent = errorGap.toFixed(3);
    document.getElementById('best-equation').textContent = `${best.intercept.toFixed(3)} + ${best.slope.toFixed(3)} × hours`;
    document.getElementById('feedback').textContent = errorGap < 0.0001
      ? 'You are at the least-squares fit to the displayed precision.'
      : `Your line has ${errorGap.toFixed(3)} more squared-error points than the least-squares fit.`;
    drawGraph(line);
  }

  function drawGraph(line) {
    const scores = points.map(point => point.score).concat([
      lineY(line, 0), lineY(line, 10), lineY(best, 0), lineY(best, 10)
    ]);
    yScale.min = Math.floor(Math.min(20, ...scores) / 20) * 20;
    yScale.max = Math.ceil(Math.max(100, ...scores) / 20) * 20;
    renderAxes();
    svg.querySelector('.plot-layer')?.remove();
    const layer = node('g', {class: 'plot-layer'});
    const defs = node('defs', {});
    const clip = node('clipPath', {id: 'plot-clip'});
    clip.append(node('rect', {x: plot.left, y: plot.top, width: plot.right - plot.left, height: plot.bottom - plot.top}));
    defs.append(clip);
    layer.append(defs);

    const clipped = node('g', {'clip-path': 'url(#plot-clip)'});
    if (squaresToggle.checked) {
      for (const point of points) {
        const predicted = lineY(line, point.hours);
        const residual = point.score - predicted;
        const observedY = y(point.score);
        const predictedY = y(predicted);
        const side = Math.abs(observedY - predictedY);
        const pointX = x(point.hours);
        const squareX = pointX + side <= plot.right ? pointX : pointX - side;
        const square = node('rect', {
          x: squareX,
          y: Math.min(observedY, predictedY),
          width: side,
          height: side,
          class: 'residual-square',
          'data-student': point.student
        });
        square.append(node('title', {}, `Student ${point.student}: residual ${residual.toFixed(2)}; squared residual ${(residual ** 2).toFixed(2)}`));
        clipped.append(square);
      }
    }
    for (const point of points) {
      const predicted = lineY(line, point.hours);
      clipped.append(node('line', {
        x1: x(point.hours),
        x2: x(point.hours),
        y1: y(point.score),
        y2: y(predicted),
        class: 'residual-line',
        'data-student': point.student
      }));
    }
    clipped.append(
      node('line', {x1: x(0), y1: y(lineY(best, 0)), x2: x(10), y2: y(lineY(best, 10)), class: 'best-line'}),
      node('line', {x1: x(0), y1: y(lineY(line, 0)), x2: x(10), y2: y(lineY(line, 10)), class: 'current-line', 'data-line': 'body'})
    );
    for (const point of points) {
      clipped.append(node('circle', {cx: x(point.hours), cy: y(point.score), r: 6, class: 'data-point'}));
    }
    layer.append(clipped);
    document.getElementById('square-legend').hidden = !squaresToggle.checked;

    for (const [handle, hours] of [['left', 0], ['right', 10]]) {
      const handleScore = lineY(line, hours);
      layer.append(node('circle', {
        cx: x(hours),
        cy: y(handleScore),
        r: 9,
        class: 'line-handle',
        'data-handle': handle,
        tabindex: '0',
        role: 'slider',
        'aria-label': `${handle === 'left' ? 'Left' : 'Right'} trendline endpoint; use up and down arrow keys to adjust`,
        'aria-valuemin': '0',
        'aria-valuemax': handle === 'left' ? '60' : '160',
        'aria-valuenow': handleScore.toFixed(1),
        'aria-valuetext': `${handle === 'left' ? 'Left' : 'Right'} endpoint at score ${handleScore.toFixed(1)}`
      }));
    }
    svg.append(layer);
  }

  function pointerPosition(event) {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function updateFromPointer(event) {
    if (!drag) return;
    const position = pointerPosition(event);
    const score = scoreAt(position.y, drag.yMin, drag.yMax);
    if (drag.handle === 'body') {
      interceptInput.value = String(clamp(drag.intercept + score - drag.startScore, 0, 60));
    } else if (drag.handle === 'left') {
      const intercept = clamp(score, 0, 60);
      interceptInput.value = String(intercept);
      slopeInput.value = String(clamp((drag.rightScore - intercept) / 10, 0, 10));
    } else {
      slopeInput.value = String(clamp((score - drag.intercept) / 10, 0, 10));
    }
    render();
  }

  function endDrag() {
    if (!drag) return;
    svg.releasePointerCapture?.(drag.pointerId);
    drag = null;
  }

  function fitLine() {
    slopeInput.value = String(best.slope);
    interceptInput.value = String(best.intercept);
    render();
  }

  points.forEach(point => {
    const row = document.createElement('tr');
    for (const value of [`Student ${point.student}`, point.hours, point.score]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    document.getElementById('data-rows').append(row);
  });
  slopeInput.addEventListener('input', render);
  interceptInput.addEventListener('input', render);
  squaresToggle.addEventListener('change', render);
  document.getElementById('fit-button').addEventListener('click', fitLine);
  svg.addEventListener('pointerdown', event => {
    const handle = event.target.closest('[data-handle]');
    const line = event.target.closest('[data-line="body"]');
    if (!handle && !line) return;
    const position = pointerPosition(event);
    const current = {slope: Number(slopeInput.value), intercept: Number(interceptInput.value)};
    drag = {
      pointerId: event.pointerId,
      handle: handle ? handle.dataset.handle : 'body',
      startScore: scoreAt(position.y, yScale.min, yScale.max),
      yMin: yScale.min,
      yMax: yScale.max,
      intercept: current.intercept,
      rightScore: lineY(current, 10)
    };
    svg.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });
  svg.addEventListener('pointermove', updateFromPointer);
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('keydown', event => {
    const handle = event.target.closest('[data-handle]');
    if (!handle || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const delta = event.key === 'ArrowUp' ? 1 : -1;
    const current = {slope: Number(slopeInput.value), intercept: Number(interceptInput.value)};
    if (handle.dataset.handle === 'left') {
      const intercept = clamp(current.intercept + delta, 0, 60);
      interceptInput.value = String(intercept);
      slopeInput.value = String(clamp((lineY(current, 10) - intercept) / 10, 0, 10));
    } else {
      slopeInput.value = String(clamp(current.slope + delta / 10, 0, 10));
    }
    render();
    svg.querySelector(`[data-handle="${handle.dataset.handle}"]`).focus();
  });
})();
