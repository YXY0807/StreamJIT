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

const diagram = document.querySelector('.diagram-zoom');
const diagramImage = diagram.querySelector('img');
const lens = diagram.querySelector('.diagram-lens');
lens.style.backgroundImage = 'url("' + diagramImage.src + '")';
diagram.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !lens.offsetWidth) return;
  const image = diagramImage.getBoundingClientRect();
  const x = event.clientX - image.left;
  const y = event.clientY - image.top;
  if (x < 0 || y < 0 || x > image.width || y > image.height) {
    diagram.classList.remove('is-inspecting');
    return;
  }
  const radius = lens.offsetWidth / 2;
  const zoom = 2.5;
  const left = Math.min(diagram.clientWidth - 2 * radius, Math.max(0, diagramImage.offsetLeft + x - radius));
  const top = Math.min(diagram.clientHeight - 2 * radius, Math.max(0, diagramImage.offsetTop + y - radius));
  lens.style.transform = 'translate(' + left + 'px,' + top + 'px)';
  lens.style.backgroundSize = image.width * zoom + 'px ' + image.height * zoom + 'px';
  lens.style.backgroundPosition = (radius - x * zoom) + 'px ' + (radius - y * zoom) + 'px';
  diagram.classList.add('is-inspecting');
});
diagram.addEventListener('pointerleave', () => diagram.classList.remove('is-inspecting'));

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

const catchTimes = [27, 29, 54, 55, 63, 66];
const catchSeek = document.getElementById('catch-seek');
const modeButtons = Array.from(document.querySelectorAll('[data-mode]'));
let requestMode = 'each';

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
  modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === requestMode)));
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
