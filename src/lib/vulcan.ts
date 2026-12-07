// EXPORTS: Form, ClipKey, PlanStep, IClip, IFormMeta, BASE, FORM_ORDER, FORM_META, CLIPS, VIDEO_KEYS, planSteps
export const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '') + '/';

export type Form = 'CAR' | 'MECH' | 'SWORD' | 'GUN';
export type ClipKey = 'car_to_mech' | 'mech_to_car' | 'mech_sword' | 'mech_gun';
export type PosterForm = 'CAR' | 'MECH';

export type PlanStep =
  | { kind: 'clip'; key: ClipKey }
  | { kind: 'poster'; form: PosterForm }
  | { kind: 'flash' };

export interface IClip {
  key: ClipKey;
  src: string;
  from: Form;
  to: Form;
}

export interface IFormMeta {
  label: string;
  gesture: string;
  gestureCode: string;
}

export const FORM_ORDER: readonly Form[] = ['CAR', 'MECH', 'SWORD', 'GUN'];

export const FORM_META: Record<Form, IFormMeta> = {
  CAR: { label: '超跑', gesture: '握拳', gestureCode: 'FIST' },
  MECH: { label: '机甲', gesture: '张掌', gestureCode: 'OPEN PALM' },
  SWORD: { label: '烈焰巨剑', gesture: '剑指', gestureCode: 'SWORD HAND' },
  GUN: { label: '等离子重炮', gesture: '指枪', gestureCode: 'FINGER GUN' },
};

export const CLIPS: Record<ClipKey, IClip> = {
  car_to_mech: {
    key: 'car_to_mech',
    src: `${BASE}media/videos/car_to_mech.mp4`,
    from: 'CAR',
    to: 'MECH',
  },
  mech_to_car: {
    key: 'mech_to_car',
    src: `${BASE}media/videos/mech_to_car.mp4`,
    from: 'MECH',
    to: 'CAR',
  },
  mech_sword: {
    key: 'mech_sword',
    src: `${BASE}media/videos/mech_sword.mp4`,
    from: 'MECH',
    to: 'SWORD',
  },
  mech_gun: {
    key: 'mech_gun',
    src: `${BASE}media/videos/mech_gun.mp4`,
    from: 'MECH',
    to: 'GUN',
  },
};

export const VIDEO_KEYS: readonly ClipKey[] = ['car_to_mech', 'mech_to_car', 'mech_sword', 'mech_gun'];

export const POSTER_SRC: Record<PosterForm, string> = {
  CAR: `${BASE}media/images/car-poster.png`,
  MECH: `${BASE}media/images/mech-poster.png`,
};

/**
 * 跨形态路径固定收敛到 MECH 中枢。宝剑 / 重炮离场不再倒放，
 * 改用 0.3 秒能量闪切；目标为机甲时直接落到机甲定格。
 */
export function planSteps(from: Form, to: Form): PlanStep[] {
  if (from === to) {
    if (from === 'SWORD') return [{ kind: 'flash' }, { kind: 'clip', key: 'mech_sword' }];
    if (from === 'GUN') return [{ kind: 'flash' }, { kind: 'clip', key: 'mech_gun' }];
    return [];
  }
  if (from === 'CAR') {
    if (to === 'MECH') return [{ kind: 'clip', key: 'car_to_mech' }];
    if (to === 'SWORD') return [{ kind: 'clip', key: 'car_to_mech' }, { kind: 'clip', key: 'mech_sword' }];
    return [{ kind: 'clip', key: 'car_to_mech' }, { kind: 'clip', key: 'mech_gun' }];
  }
  if (from === 'MECH') {
    if (to === 'CAR') return [{ kind: 'clip', key: 'mech_to_car' }];
    if (to === 'SWORD') return [{ kind: 'clip', key: 'mech_sword' }];
    return [{ kind: 'clip', key: 'mech_gun' }];
  }
  if (to === 'MECH') return [{ kind: 'flash' }, { kind: 'poster', form: 'MECH' }];
  if (to === 'CAR') return [{ kind: 'flash' }, { kind: 'clip', key: 'mech_to_car' }];
  return [{ kind: 'flash' }, { kind: 'clip', key: to === 'SWORD' ? 'mech_sword' : 'mech_gun' }];
}
