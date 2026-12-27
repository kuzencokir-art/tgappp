const tg = window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const grid = document.getElementById('binary-grid');
const fileInput = document.getElementById('fileInput');

const COLS = 50;
const THRESHOLD = 110;

const offCanvas = document.createElement('canvas');
const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const img = new Image();
  img.onload = () => renderImageToBinary(img);
  img.src = URL.createObjectURL(file);
});

function renderImageToBinary(img) {
  const aspect = img.height / img.width;
  const rows = Math.round(COLS * aspect * 1.6);

  offCanvas.width = COLS;
  offCanvas.height = rows;

  offCtx.drawImage(img, 0, 0, COLS, rows);
  const data = offCtx.getImageData(0, 0, COLS, rows).data;

  grid.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
  grid.style.gridTemplateRows = `repeat(${rows}, 1fr)`;

  const cellSize = Math.min(
    (window.innerWidth - 20) / COLS,
    (window.innerHeight - 80) / rows
  );
  grid.style.fontSize = `${cellSize}px`;

  let html = '';

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = (y * COLS + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      const brightness = 0.299 * r + 0.587 * g + 0.114 * b;

      if (a < 40 || brightness < 20) {
        html += `<span style="color:transparent">0</span>`;
      } else {
        const bit = brightness > THRESHOLD ? '1' : '0';
        const color = `rgb(${Math.min(255, r + 30)}, ${Math.min(255, g + 30)}, ${Math.min(255, b + 30)})`;
        html += `<span style="color:${color}">${bit}</span>`;
      }
    }
  }

  grid.innerHTML = html;
}
