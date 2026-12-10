const frames = Array.from(document.querySelectorAll('[data-frame]'));
const moments = [
  ['Monitoring', 'The system watches for the first dip.'],
  ['Alert 1', 'The first dip triggers a notification.'],
  ['Hold', 'Still soaking. No repeat notification.'],
  ['Hold', 'Lifted out. The system waits for a new dip.'],
  ['Alert 2', 'A new dip triggers a second notification.']
];
const shot = document.getElementById('active-shot');
const decisionLabel = document.getElementById('decision');
const play = document.getElementById('play');
const playLabel = document.getElementById('play-label');
let current = 1;
let timer = null;
let sequenceStarted = false;
let demoVisible = false;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const titleButton = document.getElementById('jit-title');
const motionControl = document.getElementById('motion-control');
const walker = document.querySelector('.patrol-walker');
let pausedByReader = false;
function syncMotion() {
  const paused = reducedMotion.matches || pausedByReader;
  document.documentElement.classList.toggle('motion-paused', paused || document.hidden);
  titleButton.disabled = reducedMotion.matches;
  motionControl.hidden = reducedMotion.matches;
  const label = paused ? 'Resume decorative motion' : 'Pause decorative motion';
  for (const control of [titleButton, motionControl]) {
    control.setAttribute('aria-label', label);
    control.title = label;
  }
  motionControl.firstElementChild.textContent = paused ? '▶' : 'Ⅱ';
}
function toggleMotion() {
  pausedByReader = !pausedByReader;
  syncMotion();
}
titleButton.addEventListener('click', toggleMotion);
motionControl.addEventListener('click', toggleMotion);
reducedMotion.addEventListener('change', syncMotion);
document.addEventListener('visibilitychange', syncMotion);
syncMotion();

function selectFrame(index) {
  current = index;
  const image = frames[index].querySelector('img');
  frames.forEach((frame, i) => frame.setAttribute('aria-pressed', String(i === index)));
  shot.src = image.src;
  shot.alt = image.alt;
  decisionLabel.textContent = moments[index][0];
  const alert = index === 1 || index === 4;
  decisionLabel.classList.toggle('quiet', !alert);
  walker.classList.toggle('is-alert', alert);
  document.getElementById('shot-number').textContent = String(index + 1).padStart(2, '0') + ' / 05';
  document.getElementById('explanation').textContent = moments[index][1];
}

function stopPlayback() {
  clearInterval(timer);
  timer = null;
  playLabel.textContent = current === frames.length - 1 ? 'Replay sequence' : 'Play sequence';
  play.querySelector('.play-icon').textContent = '▶';
}

function startPlayback() {
  if (!sequenceStarted || current === frames.length - 1) selectFrame(0);
  sequenceStarted = true;
  playLabel.textContent = 'Pause';
  play.querySelector('.play-icon').textContent = 'Ⅱ';
  timer = setInterval(() => {
    selectFrame(current + 1);
    if (current === frames.length - 1) stopPlayback();
  }, 1850);
}

frames.forEach((frame, index) => frame.addEventListener('click', () => {
  sequenceStarted = true;
  selectFrame(index);
  stopPlayback();
}));

play.hidden = false;
play.addEventListener('click', () => {
  if (timer === null) startPlayback();
  else stopPlayback();
});

function syncAutoplay() {
  if (document.hidden || !demoVisible) {
    if (timer !== null) stopPlayback();
  } else if (!sequenceStarted && !reducedMotion.matches && !document.querySelector('dialog[open]')) {
    startPlayback();
  }
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    demoVisible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
    syncAutoplay();
  }, { threshold: [0, 0.35] });
  observer.observe(document.querySelector('.demo'));
  document.addEventListener('visibilitychange', syncAutoplay);
} else {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopPlayback();
  });
}
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) stopPlayback();
  else syncAutoplay();
});

const stage = document.querySelector('.stage');
stage.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return;
  const bounds = stage.getBoundingClientRect();
  const index = Math.min(frames.length - 1, Math.max(0, Math.floor((event.clientX - bounds.left) / bounds.width * frames.length)));
  if (index === current && timer === null) return;
  sequenceStarted = true;
  selectFrame(index);
  stopPlayback();
});

const copy = document.getElementById('copy');
let resetCopy;
copy.addEventListener('click', async () => {
  clearTimeout(resetCopy);
  const bib = document.getElementById('bib');
  try {
    await navigator.clipboard.writeText(bib.textContent);
    copy.textContent = 'Copied';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(bib);
    selection.removeAllRanges();
    selection.addRange(range);
    copy.textContent = 'Selected for copying';
  }
  resetCopy = setTimeout(() => { copy.textContent = 'Copy BibTeX'; }, 2500);
});

const sceneGroups = [
  { name: 'Sports', color: '#515d90', shades: ['#535f97', '#6876a8', '#8995bb', '#a8b4d2'],
    parts: [['Ball, combat & target', 91], ['Athletics & gymnastics', 76], ['Water, snow & ice', 55], ['Fitness & riding', 30]] },
  { name: 'Home & craft', color: '#ab654e', shades: ['#b97559', '#d89a7b', '#e7b89e'],
    parts: [['Housework, repair & crafts', 72], ['Cooking & eating', 37], ['Self-care', 21]] },
  { name: 'Leisure & media', color: '#397873', shades: ['#488681', '#64a099', '#87b5ab', '#a6c9bc'],
    parts: [['Games & leisure', 46], ['Dance & music', 34], ['Animals & pets', 27], ['Media', 18]] }
];
const requestBreakdowns = {
  events: [['No event', 173], ['One event', 369], ['Two or more', 232]],
  delivery: [['First occurrence', 499], ['Every occurrence', 275]]
};
const chartHost = document.getElementById('composition-chart');
const breakdownSelect = document.getElementById('composition-select');
const countParts = parts => parts.reduce((sum, [, count]) => sum + count, 0);

function svgNode(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

function ringSlice(start, end, inner, outer) {
  const point = (angle, radius) => [120 + Math.sin(angle) * radius, 120 - Math.cos(angle) * radius].join(' ');
  const large = end - start > Math.PI ? 1 : 0;
  return 'M ' + point(start, outer) + ' A ' + outer + ' ' + outer + ' 0 ' + large + ' 1 ' + point(end, outer) +
    ' L ' + point(end, inner) + ' A ' + inner + ' ' + inner + ' 0 ' + large + ' 0 ' + point(start, inner) + ' Z';
}

function renderScenes() {
  const total = sceneGroups.reduce((sum, group) => sum + countParts(group.parts), 0);
  const plot = document.createElement('div');
  plot.className = 'scene-plot';
  const wheel = svgNode('svg', { viewBox: '0 0 240 240', 'aria-hidden': 'true' });
  const value = svgNode('text', { x: 120, y: 123, class: 'wheel-value' });
  const unit = svgNode('text', { x: 120, y: 140, class: 'wheel-unit' });
  unit.textContent = 'VIDEOS';
  const legend = document.createElement('div');
  legend.className = 'scene-legend';
  const heading = document.createElement('p');
  heading.textContent = '11 categories · 3 scene groups';
  legend.append(heading);
  const readout = document.createElement('p');
  readout.className = 'scene-readout';
  let selected = null;
  const groups = [];
  function showSelection() {
    value.textContent = selected ? selected.count : total;
    readout.textContent = selected ? selected.name + ' · ' + (selected.count / total * 100).toFixed(1) + '% of videos'
      : 'Select a group to explore its categories.';
    for (const group of groups) {
      group.layer.classList.toggle('muted-group', Boolean(selected && selected !== group));
      group.button.setAttribute('aria-expanded', String(selected === group));
      group.list.hidden = selected !== group;
    }
  }
  let offset = 0;
  sceneGroups.forEach(({ name, color, shades, parts }, i) => {
    const count = countParts(parts);
    const layer = svgNode('g', {});
    const button = document.createElement('button');
    button.type = 'button';
    button.style.setProperty('--group-color', color);
    const label = document.createElement('span');
    label.textContent = name;
    const n = document.createElement('b');
    n.textContent = count;
    button.append(label, n);
    const list = document.createElement('ul');
    list.id = 'scene-parts-' + i;
    button.setAttribute('aria-controls', list.id);
    const group = { name, count, layer, button, list };
    groups.push(group);
    function selectGroup() {
      selected = selected === group ? null : group;
      showSelection();
    }
    button.addEventListener('click', selectGroup);
    layer.addEventListener('click', selectGroup);
    layer.addEventListener('pointerleave', showSelection);
    function slice(label, size, start, inner, outer, fill) {
      const scale = Math.PI * 2 / total;
      const path = svgNode('path', { d: ringSlice(start * scale, (start + size) * scale, inner, outer), fill });
      path.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse') return;
        value.textContent = size;
        readout.textContent = label + ' · ' + (size / total * 100).toFixed(1) + '% of videos';
      });
      layer.append(path);
    }
    slice(name, count, offset, 56, 83, color);
    parts.forEach(([label, size], j) => {
      slice(label, size, offset, 85, 113, shades[j]);
      const row = document.createElement('li');
      const countLabel = document.createElement('b');
      countLabel.textContent = size;
      row.append(label, countLabel);
      list.append(row);
      offset += size;
    });
    wheel.append(layer);
    legend.append(button, list);
  });
  wheel.append(value, unit);
  plot.append(wheel, legend);
  chartHost.replaceChildren(plot, readout);
  showSelection();
}

function renderRequests(parts) {
  const palette = ['#515d90', '#be8063', '#47867f'];
  const total = countParts(parts);
  const grid = svgNode('svg', { viewBox: '0 0 258 108', class: 'request-dots', 'aria-hidden': 'true' });
  const list = document.createElement('ul');
  list.className = 'request-legend';
  let index = 0;
  parts.forEach(([label, count], i) => {
    const group = svgNode('g', { fill: palette[i] });
    for (let j = 0; j < count; j++, index++) {
      group.append(svgNode('circle', { cx: (index % 43) * 6 + 3, cy: Math.floor(index / 43) * 6 + 3, r: 2.2 }));
    }
    grid.append(group);
    const row = document.createElement('li');
    row.style.setProperty('--group-color', palette[i]);
    const number = document.createElement('strong');
    number.textContent = count + ' · ' + (count / total * 100).toFixed(1) + '%';
    row.append(label, number);
    list.append(row);
  });
  const note = document.createElement('p');
  note.className = 'scene-readout';
  note.textContent = 'One dot per request · ' + total + ' requests across train and test';
  chartHost.replaceChildren(grid, list, note);
}
function renderComposition() {
  if (breakdownSelect.value === 'scenes') renderScenes();
  else renderRequests(requestBreakdowns[breakdownSelect.value]);
}
breakdownSelect.addEventListener('change', renderComposition);
renderComposition();

const catchTimes = [27, 29, 54, 55, 63, 66];
const catchSeek = document.getElementById('catch-seek');
const modeButtons = Array.from(document.querySelectorAll('[data-mode]'));
let requestMode = 'each';

const timeButtons = Array.from(document.querySelectorAll('[data-time]'));
timeButtons.forEach(button => button.addEventListener('click', () => {
  catchSeek.value = catchTimes.indexOf(Number(button.dataset.time));
  renderCatch();
}));

function renderCatch() {
  const index = Number(catchSeek.value);
  const time = catchTimes[index];
  const catches = Math.floor((index + 1) / 2);
  const isCatch = index % 2 === 1;
  const count = requestMode === 'none' ? 0 : requestMode === 'once' ? Math.min(1, catches) : catches;
  const deliver = isCatch && (requestMode === 'each' || (requestMode === 'once' && catches === 1));
  let feedback = 'Waiting for the next catch.';
  if (requestMode === 'none') feedback = 'The requested event is absent. Stay silent.';
  else if (deliver) feedback = 'Notify on catch ' + catches + '.';
  else if (requestMode === 'once' && catches > 0) feedback = 'First catch already reported. Stay silent.';
  const frameDescription = isCatch ? 'frisbee catch ' + catches : 'before frisbee catch ' + (catches + 1);
  const image = document.getElementById('catch-shot');
  image.src = 'assets/catch-' + (index + 1) + '.webp';
  image.alt = 'Dog in the field at ' + time + ' seconds, ' + frameDescription;
  catchSeek.setAttribute('aria-valuetext', time + ' seconds, ' + frameDescription);
  document.getElementById('catch-time').textContent = time + ' s';
  document.getElementById('catch-count').textContent = count + (count === 1 ? ' alert' : ' alerts');
  document.getElementById('catch-feedback').textContent = feedback;
  document.querySelector('.lab-response').classList.toggle('deliver', deliver);
  timeButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.time) === time)));
  modeButtons.forEach(button => {
    const selected = button.dataset.mode === requestMode;
    button.setAttribute('aria-pressed', String(selected));
    const cells = button.closest('tr').cells;
    timeButtons.forEach((timeButton, i) => {
      cells[i + 1].classList.toggle('current-event', selected && Number(timeButton.dataset.time) === time);
    });
  });
}
modeButtons.forEach(button => button.addEventListener('click', () => {
  requestMode = button.dataset.mode;
  renderCatch();
}));
catchSeek.addEventListener('input', renderCatch);
renderCatch();

const metrics = {
  latency: { column: 1, max: 2, label: 'Mean delivery latency · lower is better' },
  wait: { column: 2, max: 2, label: 'Median post-decision wait · lower is better' }
};
const metricButtons = Array.from(document.querySelectorAll('[data-metric]'));
const chart = document.getElementById('metric-chart');
function showMetric(key) {
  const metric = metrics[key];
  const heading = document.createElement('p');
  heading.className = 'chart-label';
  heading.textContent = metric.label;
  chart.replaceChildren(heading);
  document.querySelectorAll('.mode-table tbody tr').forEach(row => {
    const entry = document.createElement('div');
    entry.className = 'chart-row' + (row.classList.contains('ours') ? ' full' : '');
    const label = document.createElement('span');
    label.textContent = row.cells[0].textContent;
    const value = document.createElement('strong');
    value.textContent = row.cells[metric.column].textContent;
    const track = document.createElement('div');
    track.className = 'track';
    track.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('i');
    bar.style.width = (parseFloat(value.textContent) / metric.max * 100) + '%';
    track.append(bar);
    entry.append(label, value, track);
    chart.append(entry);
  });
  metricButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.metric === key)));
}
metricButtons.forEach(button => button.addEventListener('click', () => showMetric(button.dataset.metric)));
showMetric(document.querySelector('[data-metric][aria-pressed=true]').dataset.metric);

const figureView = document.getElementById('figure-view');
document.querySelectorAll('[data-enlarge]').forEach(link => link.addEventListener('click', event => {
  if (!figureView.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const image = document.getElementById('figure-image');
  image.src = link.href;
  image.alt = link.querySelector('img')?.alt || link.dataset.description;
  document.getElementById('figure-caption').textContent = link.closest('figure')?.querySelector('figcaption')?.textContent || link.dataset.description;
  if (timer !== null) stopPlayback();
  figureView.showModal();
}));
figureView.addEventListener('click', event => {
  if (event.target !== figureView) return;
  const bounds = figureView.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) figureView.close();
});
