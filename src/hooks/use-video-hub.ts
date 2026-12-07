import { useCallback, useEffect, useRef, useState } from 'react';
import { CLIPS, planSteps } from '@/lib/vulcan';
import type { ClipKey, Form, PlanStep, PosterForm } from '@/lib/vulcan';

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

interface VideoHubOptions {
  audioEnabled: boolean;
  onAutoplayBlocked: () => void;
  onEngineIgnition: () => void;
  onEnergyCut: () => void;
}

function waitUntilMoving(video: HTMLVideoElement) {
  return new Promise<void>((resolve) => {
    const deadline = performance.now() + 320;
    const poll = () => {
      if (video.currentTime > 0.018 || performance.now() > deadline) {
        resolve();
        return;
      }
      window.setTimeout(poll, 24);
    };
    poll();
  });
}

function waitForLoaded(video: HTMLVideoElement) {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      video.removeEventListener('loadeddata', handleLoad);
      video.removeEventListener('error', handleError);
    };
    const handleLoad = () => { cleanup(); resolve(); };
    const handleError = () => { cleanup(); reject(new Error(`本地视频读取失败：${video.src}`)); };
    video.addEventListener('loadeddata', handleLoad, { once: true });
    video.addEventListener('error', handleError, { once: true });
  });
}

function resetVideo(video: HTMLVideoElement) {
  video.pause();
  if (video.currentTime > 0.001) {
    try {
      video.currentTime = 0;
    } catch {
      // 视频尚未完成 seek 时忽略，下一次播放前会再次归零。
    }
  }
}

export function useVideoHub({
  audioEnabled,
  onAutoplayBlocked,
  onEngineIgnition,
  onEnergyCut,
}: VideoHubOptions) {
  const videosRef = useRef<Partial<Record<ClipKey, HTMLVideoElement>>>({});

  const currentFormRef = useRef<Form>('CAR');
  const busyRef = useRef(false);
  const queuedRef = useRef<Form | null>(null);
  const targetRef = useRef<Form | null>(null);
  const visibleRef = useRef<ClipKey | null>(null);
  const playingRef = useRef<ClipKey | null>(null);
  const zRef = useRef(10);
  const endWaitersRef = useRef(new Map<ClipKey, () => void>());
  const audioRef = useRef(audioEnabled);
  const loadedSetRef = useRef<Set<ClipKey>>(new Set());

  const engineCallbackRef = useRef(onEngineIgnition);
  const energyCallbackRef = useRef(onEnergyCut);
  const autoplayCallbackRef = useRef(onAutoplayBlocked);

  const [currentForm, setCurrentForm] = useState<Form>('CAR');
  const [posterForm, setPosterForm] = useState<PosterForm>('CAR');
  const [targetForm, setTargetForm] = useState<Form | null>(null);
  const [loadedCount, setLoadedCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    engineCallbackRef.current = onEngineIgnition;
    energyCallbackRef.current = onEnergyCut;
    autoplayCallbackRef.current = onAutoplayBlocked;
  }, [onEngineIgnition, onEnergyCut, onAutoplayBlocked]);

  useEffect(() => {
    audioRef.current = audioEnabled;
    const visible = playingRef.current;
    Object.entries(videosRef.current).forEach(([key, video]) => {
      if (!video) return;
      video.muted = !audioEnabled || key !== visible;
    });
  }, [audioEnabled]);

  const writeEnergy = (percent: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    const fill = document.getElementById('vulcan-energy-fill');
    const text = document.getElementById('vulcan-energy-text');
    if (fill) fill.style.width = `${clamped}%`;
    if (text) text.textContent = `${clamped.toString().padStart(3, '0')}%`;
  };

  const commitForm = (form: Form) => {
    currentFormRef.current = form;
    setCurrentForm(form);
    setPosterForm(form === 'CAR' ? 'CAR' : 'MECH');
    writeEnergy(100);
  };

  const registerVideo = useCallback((key: ClipKey, element: HTMLVideoElement | null) => {
    if (!element) return;
    if (videosRef.current[key] === element) return;
    videosRef.current[key] = element;
    element.muted = true;
    element.playsInline = true;
  }, []);

  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLVideoElement>('video[data-clip]');
    nodes.forEach((node) => {
      const key = node.dataset.clip as ClipKey | undefined;
      if (!key || !(key in CLIPS)) return;
      registerVideo(key, node);
    });
  }, [registerVideo]);

  const markReady = useCallback((key: ClipKey) => {
    if (loadedSetRef.current.has(key)) return;
    loadedSetRef.current.add(key);
    setLoadedCount(loadedSetRef.current.size);
  }, []);

  const flashElement = () => document.getElementById('vulcan-energy-flash');

  const clearFlash = () => {
    const element = flashElement();
    if (element) element.dataset.on = 'false';
  };

  const hideVideo = (key: ClipKey) => {
    const video = videosRef.current[key];
    if (!video) return;
    video.style.opacity = '0';
    video.muted = true;
    resetVideo(video);
    window.setTimeout(() => {
      if (visibleRef.current !== key) resetVideo(video);
    }, 90);
  };

  const hideAllVideos = () => {
    (Object.keys(videosRef.current) as ClipKey[]).forEach((key) => {
      const video = videosRef.current[key];
      if (!video) return;
      video.style.opacity = '0';
      video.muted = true;
      resetVideo(video);
    });
    visibleRef.current = null;
    playingRef.current = null;
  };

  const waitEnded = (key: ClipKey) => new Promise<void>((resolve) => {
    const video = videosRef.current[key];
    const fallback = Number.isFinite(video?.duration) ? (video?.duration ?? 5) * 1000 + 1400 : 7000;
    const timer = window.setTimeout(() => {
      endWaitersRef.current.delete(key);
      resolve();
    }, fallback);
    endWaitersRef.current.set(key, () => {
      window.clearTimeout(timer);
      resolve();
    });
  });

  const flashOn = async () => {
    const element = flashElement();
    if (element) element.dataset.on = 'true';
    energyCallbackRef.current();
    await sleep(90);
  };

  const flashOff = async () => {
    const element = flashElement();
    if (element) element.dataset.on = 'false';
    await sleep(175);
  };

  const startClip = async (key: ClipKey, instant: boolean) => {
    const video = videosRef.current[key];
    if (!video) throw new Error(`视频元素未注册：${key}`);
    const previousKey = visibleRef.current;
    const previous = previousKey ? videosRef.current[previousKey] : undefined;

    video.pause();
    await waitForLoaded(video);
    if (video.currentTime > 0.001) {
      await new Promise<void>((resolve) => {
        const onSeeked = () => {
          window.clearTimeout(timer);
          resolve();
        };
        const timer = window.setTimeout(() => {
          video.removeEventListener('seeked', onSeeked);
          resolve();
        }, 320);
        video.addEventListener('seeked', onSeeked, { once: true });
        video.currentTime = 0;
      });
    }

    video.style.zIndex = String(++zRef.current);
    video.muted = !audioRef.current;
    if (previousKey && previousKey !== key) {
      const previousVideo = videosRef.current[previousKey];
      if (previousVideo) previousVideo.muted = true;
    }

    try {
      await video.play();
    } catch (playError) {
      video.muted = true;
      try {
        await video.play();
      } catch {
        throw playError;
      }
      autoplayCallbackRef.current();
    }

    await waitUntilMoving(video);
    writeEnergy(0);

    if (instant) {
      video.style.transition = 'none';
      video.style.opacity = '1';
      void video.offsetWidth;
      video.style.transition = '';
      playingRef.current = key;
      visibleRef.current = key;
      if (previous && previousKey && previousKey !== key) hideVideo(previousKey);
      return;
    }

    video.style.opacity = '1';
    await sleep(125);
    if (previous && previousKey && previousKey !== key) hideVideo(previousKey);
    playingRef.current = key;
    visibleRef.current = key;
  };

  function handleEnded(key: ClipKey) {
    if (playingRef.current === key) writeEnergy(100);
    const waiter = endWaitersRef.current.get(key);
    if (waiter) {
      endWaitersRef.current.delete(key);
      waiter();
    }
  }

  async function executePlan(plan: PlanStep[], requestedTarget: Form) {
    if (!plan.length) return;
    busyRef.current = true;
    targetRef.current = requestedTarget;
    setTargetForm(requestedTarget);
    setError(null);

    try {
      let flashArmed = false;
      for (const step of plan) {
        if (step.kind === 'flash') {
          if (!flashArmed) {
            flashArmed = true;
            await flashOn();
          }
          continue;
        }
        if (step.kind === 'poster') {
          hideAllVideos();
          commitForm(step.form);
          if (flashArmed) {
            flashArmed = false;
            await flashOff();
          }
          continue;
        }
        await startClip(step.key, flashArmed);
        if (flashArmed) {
          flashArmed = false;
          await flashOff();
        }
        await waitEnded(step.key);
        commitForm(CLIPS[step.key].to);
        if (step.key === 'mech_to_car') engineCallbackRef.current();
      }
    } catch (playbackError) {
      clearFlash();
      const blockedByPolicy = playbackError instanceof DOMException && playbackError.name === 'NotAllowedError';
      if (!blockedByPolicy) {
        setError(playbackError instanceof Error ? playbackError.message : String(playbackError));
      }
      hideAllVideos();
      commitForm(currentFormRef.current);
    } finally {
      clearFlash();
      busyRef.current = false;
      targetRef.current = null;
      setTargetForm(null);
      const queued = queuedRef.current;
      queuedRef.current = null;
      if (queued && queued !== currentFormRef.current) {
        const nextPlan = planSteps(currentFormRef.current, queued);
        if (nextPlan.length) void executePlan(nextPlan, queued);
      }
    }
  }

  const requestForm = (target: Form, source: 'ui' | 'gesture' = 'ui') => {
    if (busyRef.current) {
      queuedRef.current = target;
      return;
    }
    const current = currentFormRef.current;
    if (target === current) {
      if (target === 'CAR') {
        engineCallbackRef.current();
        return;
      }
      if (target === 'SWORD' || target === 'GUN') {
        if (source === 'gesture') return;
        void executePlan(
          [{ kind: 'flash' }, { kind: 'clip', key: target === 'SWORD' ? 'mech_sword' : 'mech_gun' }],
          target,
        );
      }
      return;
    }
    const plan = planSteps(current, target);
    if (plan.length) void executePlan(plan, target);
  };

  const revIfCarIdle = () => {
    if (currentFormRef.current === 'CAR' && !busyRef.current) engineCallbackRef.current();
  };

  const updateEnergy = (key: ClipKey) => {
    if (playingRef.current !== key || busyRef.current === false) return;
    const video = videosRef.current[key];
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    writeEnergy((video.currentTime / video.duration) * 100);
  };

  const reportVideoError = (key: ClipKey) => {
    setError(`本地视频读取失败：${CLIPS[key].src}`);
  };

  return {
    currentForm,
    posterForm,
    targetForm,
    loadedCount,
    error,
    markReady,
    requestForm,
    revIfCarIdle,
    updateEnergy,
    handleEnded,
    reportVideoError,
  };
}
