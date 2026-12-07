import type { NormalizedLandmark } from '../../public/vendor/mediapipe/vision';

const CONNECTIONS: readonly [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

let radarColor = '';

export function drawHandRadar(canvas: HTMLCanvasElement, points: NormalizedLandmark[] | null) {
  const context = canvas.getContext('2d');
  if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (!points || points.length !== 21) return;

  if (!radarColor) {
    radarColor = getComputedStyle(canvas).getPropertyValue('--primary').trim() || 'hsl(20 100% 58%)';
  }

  const projected = points.map((point) => ({
    x: (1 - point.x) * canvas.width,
    y: point.y * canvas.height,
  }));

  context.save();
  context.strokeStyle = radarColor;
  context.fillStyle = radarColor;
  context.shadowColor = radarColor;
  context.lineCap = 'round';
  context.lineJoin = 'round';

  context.globalAlpha = 0.48;
  context.shadowBlur = 5;
  context.lineWidth = 2;
  context.beginPath();
  CONNECTIONS.forEach(([start, end]) => {
    context.moveTo(projected[start].x, projected[start].y);
    context.lineTo(projected[end].x, projected[end].y);
  });
  context.stroke();

  context.globalAlpha = 0.96;
  context.shadowBlur = 12;
  projected.forEach((point, index) => {
    context.beginPath();
    context.arc(point.x, point.y, index === 0 ? 5 : 3.5, 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
}
