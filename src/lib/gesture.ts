import type { NormalizedLandmark } from '../../public/vendor/mediapipe/vision';
import type { Form } from './vulcan';

const FINGERS = {
  index: [5, 6, 8],
  middle: [9, 10, 12],
  ring: [13, 14, 16],
  pinky: [17, 18, 20],
} as const;

function jointAngle(a: NormalizedLandmark, b: NormalizedLandmark, c: NormalizedLandmark) {
  const ab = { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  const cb = { x: c.x - b.x, y: c.y - b.y, z: c.z - b.z };
  const dot = ab.x * cb.x + ab.y * cb.y + ab.z * cb.z;
  const denominator = Math.hypot(ab.x, ab.y, ab.z) * Math.hypot(cb.x, cb.y, cb.z);
  if (denominator === 0) return 0;
  return (Math.acos(Math.min(1, Math.max(-1, dot / denominator))) * 180) / Math.PI;
}

function isExtended(points: NormalizedLandmark[], joints: readonly [number, number, number]) {
  const [mcp, pip, tip] = joints;
  const angle = jointAngle(points[mcp], points[pip], points[tip]);
  const tipDistance = Math.hypot(points[tip].x - points[0].x, points[tip].y - points[0].y);
  const pipDistance = Math.hypot(points[pip].x - points[0].x, points[pip].y - points[0].y);
  return angle > 128 && tipDistance > pipDistance * 0.98;
}

export function classifyGesture(points: NormalizedLandmark[]): Form | null {
  if (points.length !== 21) return null;

  const index = isExtended(points, FINGERS.index);
  const middle = isExtended(points, FINGERS.middle);
  const ring = isExtended(points, FINGERS.ring);
  const pinky = isExtended(points, FINGERS.pinky);
  const extendedCount = [index, middle, ring, pinky].filter(Boolean).length;

  if (index && !middle && !ring && !pinky) return 'GUN';
  if (index && middle && !ring && !pinky) return 'SWORD';
  if (extendedCount >= 3) return 'MECH';
  if (extendedCount === 0) return 'CAR';
  return null;
}
