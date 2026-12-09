const frames = document.querySelectorAll('[data-frame]');
const moments = [
  ['Monitoring', 'The sandwich is on the board. No dip has occurred.'],
  ['Alert 1', '“Dipped in egg.” The first dip fulfills the notification condition.'],
  ['Hold', 'The piece is still soaking. The same dip receives only one alert.'],
  ['Hold', 'The piece has been lifted out. The system waits for another dip.'],
  ['Alert 2', '“Dipped again.” A new dip calls for another alert.']
];
for (const frame of frames) {
  frame.addEventListener('click', () => {
    for (const other of frames) other.setAttribute('aria-pressed', String(frame === other));
    const [decision, explanation] = moments[Number(frame.dataset.frame)];
    document.getElementById('decision').textContent = decision;
    document.getElementById('explanation').textContent = explanation;
  });
}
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
