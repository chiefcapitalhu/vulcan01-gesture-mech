import { useEffect, useRef, useState } from 'react';
import { useAudioCues } from '@/hooks/use-audio-cues';
import { useHandControl } from '@/hooks/use-hand-control';
import { useVideoHub } from '@/hooks/use-video-hub';
import { FORM_ORDER } from '@/lib/vulcan';
import FormDock from './sections/FormDock';
import HandRadar from './sections/HandRadar';
import Hud from './sections/Hud';
import VideoStage from './sections/VideoStage';

export default function HomePage() {
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [pureMode, setPureMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [interfaceError, setInterfaceError] = useState<string | null>(null);
  const blockedRef = useRef(false);
  const introRef = useRef(false);
  const unlockRef = useRef<() => void>(() => undefined);

  const cues = useAudioCues(audioEnabled);
  const hub = useVideoHub({
    audioEnabled,
    onAutoplayBlocked: () => {
      blockedRef.current = true;
      setAudioEnabled(false);
    },
    onEngineIgnition: cues.playEngine,
    onEnergyCut: cues.playEnergyCut,
  });
  const requestForm = hub.requestForm;
  const hand = useHandControl((form) => requestForm(form, 'gesture'));

  useEffect(() => {
    const handleFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handleFullscreen);
    return () => document.removeEventListener('fullscreenchange', handleFullscreen);
  }, []);

  useEffect(() => {
    unlockRef.current = () => {
      if (introRef.current) return;
      introRef.current = true;
      if (blockedRef.current) {
        blockedRef.current = false;
        setAudioEnabled(true);
      }
      hub.revIfCarIdle();
    };
  });

  useEffect(() => {
    const handler = () => unlockRef.current();
    window.addEventListener('pointerdown', handler, { capture: true, once: true });
    window.addEventListener('keydown', handler, { capture: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', handler, { capture: true });
      window.removeEventListener('keydown', handler, { capture: true });
    };
  }, []);

  useEffect(() => {
    const reviveAudio = () => {
      if (!blockedRef.current) return;
      blockedRef.current = false;
      setAudioEnabled(true);
    };
    window.addEventListener('pointerdown', reviveAudio);
    window.addEventListener('keydown', reviveAudio);
    return () => {
      window.removeEventListener('pointerdown', reviveAudio);
      window.removeEventListener('keydown', reviveAudio);
    };
  }, []);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key.toLowerCase() === 'h') {
        event.preventDefault();
        setPureMode((previous) => !previous);
        return;
      }
      const form = FORM_ORDER[Number(event.key) - 1];
      if (form) requestForm(form);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [requestForm]);

  const toggleFullscreen = async () => {
    setInterfaceError(null);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (fullscreenError) {
      setInterfaceError(fullscreenError instanceof Error ? fullscreenError.message : String(fullscreenError));
    }
  };

  return (
    <main className="vulcan-shell">
      <VideoStage
        posterForm={hub.posterForm}
        onReady={hub.markReady}
        onEnded={hub.handleEnded}
        onTimeUpdate={hub.updateEnergy}
        onError={hub.reportVideoError}
      />

      <div className="energy-flash" id="vulcan-energy-flash" aria-hidden="true" />

      <div className="ui-layer" data-pure={pureMode}>
        <Hud
          currentForm={hub.currentForm}
          targetForm={hub.targetForm}
          loadedCount={hub.loadedCount}
          audioEnabled={audioEnabled}
          handStatus={hand.status}
          fullscreen={fullscreen}
          systemError={hub.error ?? hand.error ?? interfaceError}
          onToggleAudio={() => setAudioEnabled((previous) => !previous)}
          onToggleHand={() => {
            if (hand.status === 'active' || hand.status === 'starting') hand.stop();
            else void hand.start();
          }}
          onTogglePure={() => setPureMode((previous) => !previous)}
          onToggleFullscreen={() => void toggleFullscreen()}
        />
        <HandRadar
          registerCamera={hand.registerCamera}
          registerCanvas={hand.registerCanvas}
          status={hand.status}
          error={hand.error}
        />
        <FormDock currentForm={hub.currentForm} targetForm={hub.targetForm} onSelect={requestForm} />
      </div>

      <span className="sr-only" aria-live="polite">当前形态：{hub.currentForm}</span>
    </main>
  );
}
