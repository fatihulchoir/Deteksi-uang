export const GUIDE = { left: 0.12, top: 0.22, right: 0.12, bottom: 0.22 };

export function guideBox(viewW, viewH, videoW, videoH, pad = 0) {
  const scale = Math.max(viewW / videoW, viewH / videoH);
  const offX = (viewW - videoW * scale) / 2;
  const offY = (viewH - videoH * scale) / 2;
  const padX = pad * viewW, padY = pad * viewH;
  const x1 = GUIDE.left * viewW - padX, x2 = (1 - GUIDE.right) * viewW + padX;
  const y1 = GUIDE.top * viewH - padY, y2 = (1 - GUIDE.bottom) * viewH + padY;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  return [
    clamp((y1 - offY) / scale / videoH),
    clamp((x1 - offX) / scale / videoW),
    clamp((y2 - offY) / scale / videoH),
    clamp((x2 - offX) / scale / videoW),
  ];
}

export function centerBoxes(fractions) {
  return fractions.map((f) => {
    const m = (1 - f) / 2;
    return [m, m, 1 - m, 1 - m];
  });
}

export function pickBest(results, bg) {
  const money = results.filter((r) => r.label !== bg);
  const pool = money.length ? money : results;
  return pool.reduce((a, b) => (b.conf > a.conf ? b : a));
}
