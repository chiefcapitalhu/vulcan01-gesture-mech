import { useCallback, useEffect, useRef, useState } from 'react';
import type { HandLandmarker } from '../../public/vendor/mediapipe/vision';
import { classifyGesture } from '@/lib/gesture';
import { drawHandRadar } from '@/lib/radar-draw';
import { BASE, FORM_META } from '@/lib/vulcan';
import type { Form } from '@/lib/vulcan';
import type { HandStatus } from '@/pages/HomePage/sections/HandRadar';

type VisionModule = typeof import('../../public/vendor/mediapipe/vision');

const HOLD_DURATION = 200;
const GRACE_DURATION = 170;
const INFERENCE_INTERVAL = 58;

export function useHandControl(onForm: (form: Form) => void) {
  const cameraRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const sessionRef = useRef(0);
  const startingRef = useRef(false);

  const candidateRef = useRef<Form | null>(null);
  const candidateSinceRef = useRef(0);
  const missingSinceRef = useRef(0);
  const latchedRef = useRef<Form | null>(null);
  const lastTriggerRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const lastInferenceRef = useRef(0);
  const onFormRef = useRef(onForm);

  const [status, setStatus] = useState<HandStatus>('off');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onFormRef.current = onForm;
  }, [onForm]);

  useEffect(() => () => {
    sessionRef.current += 1;
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    landmarkerRef.current?.close();
  }, []);

  const writeReadout = (text: string) => {
    const node = document.getElementById('hand-radar-readout');
    if (node) node.textContent = text;
  };

  const writeProgress = (value: number) => {
    const node = document.getElementById('hand-radar-lock');
    if (node) node.style.width = `${Math.max(0, Math.min(1, value)) * 100}%`;
  };

  const resetLock = () => {
    candidateRef.current = null;
    candidateSinceRef.current = 0;
    missingSinceRef.current = 0;
    latchedRef.current = null;
    writeProgress(0);
    writeReadout('等待手势');
  };

  const stop = () => {
    sessionRef.current += 1;
    startingRef.current = false;
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    if (cameraRef.current) {
      cameraRef.current.pause();
      cameraRef.current.srcObject = null;
    }
    if (canvasRef.current) drawHandRadar(canvasRef.current, null);
    resetLock();
    setError(null);
    setStatus('off');
  };

  const updateGestureLock = (form: Form | null, now: number) => {
    if (!form) {
      if (!candidateRef.current) {
        writeProgress(0);
        writeReadout('等待手势');
        return;
      }
      if (!missingSinceRef.current) {
        missingSinceRef.current = now;
        return;
      }
      if (now - missingSinceRef.current > GRACE_DURATION) resetLock();
      return;
    }

    missingSinceRef.current = 0;
    if (latchedRef.current === form) return;

    if (candidateRef.current !== form) {
      candidateRef.current = form;
      candidateSinceRef.current = now;
      latchedRef.current = null;
      writeProgress(0);
      writeReadout(`${FORM_META[form].gesture} / ${form}`);
      return;
    }

    const progress = Math.min(1, (now - candidateSinceRef.current) / HOLD_DURATION);
    writeProgress(progress);
    if (progress < 1) {
      writeReadout(`${FORM_META[form].gesture} / ${form}`);
      return;
    }

    if (now - lastTriggerRef.current < HOLD_DURATION) return;
    latchedRef.current = form;
    lastTriggerRef.current = now;
    writeReadout(`${FORM_META[form].gesture} / 已锁定`);
    onFormRef.current(form);
  };

  const start = async () => {
    if (startingRef.current || streamRef.current) return;
    const session = ++sessionRef.current;
    startingRef.current = true;
    setStatus('starting');
    setError(null);
    writeReadout('正在加载本地识别模型');
    writeProgress(0);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('当前浏览器不支持摄像头访问，请使用最新版 Chrome、Edge 或 Safari。');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      if (session !== sessionRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const camera = cameraRef.current;
      if (!camera) throw new Error('摄像头输入组件尚未就绪。');
      camera.srcObject = stream;
      await camera.play();
      if (session !== sessionRef.current) return;

      const vision = await import(/* @vite-ignore */ `${BASE}vendor/mediapipe/vision_bundle.mjs`) as VisionModule;
      if (session !== sessionRef.current) return;
      const fileset = await vision.FilesetResolver.forVisionTasks(`${BASE}vendor/mediapipe/wasm`);
      if (session !== sessionRef.current) return;
      const landmarker = await vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: `${BASE}vendor/mediapipe/hand_landmarker.task`,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.55,
      });
      if (session !== sessionRef.current) {
        landmarker.close();
        return;
      }
      landmarkerRef.current = landmarker;

      setStatus('active');
      writeReadout('等待手势');
      startingRef.current = false;

      const detect = (now: number) => {
        if (session !== sessionRef.current) return;
        const currentCamera = cameraRef.current;
        const currentLandmarker = landmarkerRef.current;
        if (!currentCamera || !currentLandmarker) return;

        if (
          currentCamera.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
          && currentCamera.currentTime !== lastVideoTimeRef.current
          && now - lastInferenceRef.current >= INFERENCE_INTERVAL
        ) {
          try {
            const result = currentLandmarker.detectForVideo(currentCamera, now);
            const points = result.landmarks[0] ?? null;
            if (canvasRef.current) drawHandRadar(canvasRef.current, points);
            updateGestureLock(points ? classifyGesture(points) : null, now);
            lastVideoTimeRef.current = currentCamera.currentTime;
            lastInferenceRef.current = now;
          } catch (detectionError) {
            stop();
            setStatus('error');
            setError(detectionError instanceof Error ? detectionError.message : String(detectionError));
            return;
          }
        }
        frameRef.current = requestAnimationFrame(detect);
      };
      frameRef.current = requestAnimationFrame(detect);
    } catch (startError) {
      if (session !== sessionRef.current) return;
      stop();
      setStatus('error');
      setError(startError instanceof Error ? startError.message : String(startError));
    }
  };

  const registerCamera = useCallback((element: HTMLVideoElement | null) => {
    cameraRef.current = element;
  }, []);

  const registerCanvas = useCallback((element: HTMLCanvasElement | null) => {
    canvasRef.current = element;
  }, []);

  return { registerCamera, registerCanvas, status, error, start, stop };
}
