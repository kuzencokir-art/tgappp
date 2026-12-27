const tg = window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  try { tg.setBackgroundColor('#050505'); } catch (e) {}
}

const grid = document.getElementById('binary-grid');
const IMAGE_SRC = 'pic.jpg?v=' + Date.now();; // имя файла картинки в репозитории

const COLS = 48;            // количество цифр в ширину (40–55)
const FONT_ASPECT = 1.65;   // соотношение высоты символа к ширине
const BIT_THRESHOLD = 0.45; // порог: выше — '1', ниже — '0'

const offCanvas = document.createElement('canvas');
const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });

let loadedImg = null;

const img = new Image();
img.onload = () => {
  loadedImg = img;
  render();
};
img.onerror = () => {
  grid.innerHTML =
    '<div style="color:#fff;padding:20px;font-family:sans-serif">Не найдена картинка pic.jpg</div>';
};
img.src = IMAGE_SRC;

window.addEventListener('resize', () => {
  if (loadedImg) render();
});

function render() {
  const img = loadedImg;
  if (!img) return;

  const aspect = img.height / img.width;
  const rows = Math.max(1, Math.round((COLS * aspect) / FONT_ASPECT));

  offCanvas.width = COLS;
  offCanvas.height = rows;
  offCtx.drawImage(img, 0, 0, COLS, rows);

  const data = offCtx.getImageData(0, 0, COLS, rows).data;
  const count = COLS * rows;

  // Яркость каждого пикселя
  const lums = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const p = i * 4;
    lums[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }

  // Автоконтраст по 2% и 98% перцентилям
  const sorted = Array.from(lums).sort((a, b) => a - b);
  const lo = sorted[Math.floor(count * 0.02)];
  const hi = sorted[Math.floor(count * 0.98)];
  const range = Math.max(hi - lo, 1);

  // Подгоняем сетку под размер экрана
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cellW = Math.min(vw / COLS, vh / (rows * FONT_ASPECT)) * 0.96;
  const cellH = cellW * FONT_ASPECT;

  grid.style.width = `${cellW * COLS}px`;
  grid.style.height = `${cellH * rows}px`;
  grid.style.gridTemplateColumns = `repeat(${COLS}, ${cellW}px)`;
  grid.style.gridTemplateRows = `repeat(${rows}, ${cellH}px)`;
  grid.style.fontSize = `${Math.min(cellW * 1.12, cellH * 0.88)}px`;

  let html = '';

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < COLS; x++) {
      const idx = y * COLS + x;
      const p = idx * 4;

      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const a = data[p + 3];

      if (a < 30) {
        html += `<span style="color:transparent">0</span>`;
        continue;
      }

      const t = Math.max(0, Math.min(1, (lums[idx] - lo) / range));
      const bit = t > BIT_THRESHOLD ? '1' : '0';

      // Сохраняем оттенок (или серый), но поднимаем минимальную яркость,
      // чтобы тёмные участки не пропадали на чёрном фоне
      const targetLum = 65 + t * 190;
      const origLum = Math.max(lums[idx], 20);
      const scale = targetLum / origLum;

      const R = Math.max(65, Math.min(255, Math.round(r * scale)));
      const G = Math.max(65, Math.min(255, Math.round(g * scale)));
      const B = Math.max(65, Math.min(255, Math.round(b * scale)));

      html += `<span style="color:rgb(${R},${G},${B})">${bit}</span>`;
    }
  }

  grid.innerHTML = html;
}
