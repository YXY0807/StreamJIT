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

function selectFrame(index) {
  current = index;
  const image = frames[index].querySelector('img');
  frames.forEach((frame, i) => frame.setAttribute('aria-pressed', String(i === index)));
  shot.src = image.src;
  shot.alt = image.alt;
  decisionLabel.textContent = moments[index][0];
  decisionLabel.classList.toggle('quiet', index !== 1 && index !== 4);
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

const breakdowns = {
  events: { unit: 'requests', parts: [['No event', 173], ['One event', 369], ['Two or more', 232]] },
  delivery: { unit: 'requests', parts: [['First occurrence', 499], ['Every occurrence', 275]] },
  scenes: { unit: 'videos across 11 scene categories', parts: [['Sports', 252], ['Home & craft', 130], ['Leisure & media', 125]] }
};
const breakdownSelect = document.getElementById('composition-select');
function renderComposition() {
  const { unit, parts } = breakdowns[breakdownSelect.value];
  const total = parts.reduce((sum, [, count]) => sum + count, 0);
  const caption = document.createElement('small');
  caption.textContent = total + ' ' + unit + ' · train and test combined';
  const bar = document.createElement('div');
  bar.className = 'composition-bar';
  bar.setAttribute('aria-hidden', 'true');
  const list = document.createElement('ul');
  for (const [name, count] of parts) {
    const segment = document.createElement('i');
    segment.style.flexGrow = count;
    bar.append(segment);
    const row = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = name;
    const value = document.createElement('strong');
    value.textContent = count + ' · ' + (count * 100 / total).toFixed(1) + '%';
    row.append(label, value);
    list.append(row);
  }
  document.getElementById('composition-chart').replaceChildren(caption, bar, list);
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
