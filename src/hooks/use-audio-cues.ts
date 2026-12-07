import { useCallback, useEffect, useRef } from 'react';
import { BASE } from '@/lib/vulcan';

export function useAudioCues(audioEnabled: boolean) {
  const engineRef = useRef<HTMLAudioElement | null>(null);
  const energyRef = useRef<HTMLAudioElement | null>(null);
  const enabledRef = useRef(audioEnabled);

  useEffect(() => {
    enabledRef.current = audioEnabled;
    if (engineRef.current) engineRef.current.muted = !audioEnabled;
    if (energyRef.current) energyRef.current.muted = !audioEnabled;
  }, [audioEnabled]);

  useEffect(() => {
    const engine = new Audio(`${BASE}media/audio/engine_roar.wav`);
    engine.preload = 'auto';
    engine.volume = 0.96;
    engine.muted = !enabledRef.current;
    const energy = new Audio(`${BASE}media/audio/energy_cut.wav`);
    energy.preload = 'auto';
    energy.volume = 0.82;
    energy.muted = !enabledRef.current;
    engineRef.current = engine;
    energyRef.current = energy;
    return () => {
      engine.pause();
      energy.pause();
      engineRef.current = null;
      energyRef.current = null;
    };
  }, []);

  const playEngine = useCallback(() => {
    if (!enabledRef.current) return;
    const audio = engineRef.current;
    if (!audio) return;
    if (!audio.paused && audio.currentTime < 0.35) return;
    try {
      audio.currentTime = 0;
      void audio.play().catch(() => undefined);
    } catch {
      // 浏览器拒绝播放时保持静默。
    }
  }, []);

  const playEnergyCut = useCallback(() => {
    if (!enabledRef.current) return;
    const audio = energyRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      void audio.play().catch(() => undefined);
    } catch {
      // 同上。
    }
  }, []);

  return { playEngine, playEnergyCut };
}
