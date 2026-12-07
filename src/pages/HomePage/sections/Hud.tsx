import { Button } from '@/components/ui/button';
import { FORM_META } from '@/lib/vulcan';
import type { Form } from '@/lib/vulcan';
import { Eye, Hand, Maximize, Minimize, Volume2, VolumeX } from 'lucide-react';
import type { HandStatus } from './HandRadar';

interface HudProps {
  currentForm: Form;
  targetForm: Form | null;
  loadedCount: number;
  audioEnabled: boolean;
  handStatus: HandStatus;
  fullscreen: boolean;
  systemError: string | null;
  onToggleAudio: () => void;
  onToggleHand: () => void;
  onTogglePure: () => void;
  onToggleFullscreen: () => void;
}

export default function Hud({
  currentForm,
  targetForm,
  loadedCount,
  audioEnabled,
  handStatus,
  fullscreen,
  systemError,
  onToggleAudio,
  onToggleHand,
  onTogglePure,
  onToggleFullscreen,
}: HudProps) {
  const handActive = handStatus === 'active' || handStatus === 'starting';
  return (
    <>
      <header className="identity-panel">
        <span className="hud-eyebrow">VULCAN-01 / FORM CONTROL</span>
        <div className="form-identity">
          <strong>{currentForm}</strong>
          <span>{FORM_META[currentForm].label}</span>
        </div>
        <div className="energy-row">
          <span>ENERGY</span>
          <span id="vulcan-energy-text">100%</span>
        </div>
        <div className="energy-track"><span id="vulcan-energy-fill" style={{ width: '100%' }} /></div>
        <div className="system-readout">
          <span>FRAME BUFFER {loadedCount}/4</span>
          <span>{targetForm ? `MECH LINK -> ${targetForm}` : 'FORM STABLE'}</span>
        </div>
      </header>

      <div className="control-panel" aria-label="系统控制">
        <Button type="button" variant="ghost" size="sm" className="hud-button" onClick={onToggleHand} aria-pressed={handActive}>
          <Hand />{handActive ? '关闭体感手势' : '开启体感手势'}
        </Button>
        <Button type="button" variant="ghost" size="sm" className="hud-button" onClick={onToggleAudio} aria-pressed={audioEnabled}>
          {audioEnabled ? <Volume2 /> : <VolumeX />}原片音效
        </Button>
        <Button type="button" variant="ghost" size="sm" className="hud-button" onClick={onTogglePure}>
          <Eye />纯净模式 <kbd>H</kbd>
        </Button>
        <Button type="button" variant="ghost" size="sm" className="hud-button" onClick={onToggleFullscreen}>
          {fullscreen ? <Minimize /> : <Maximize />}{fullscreen ? '退出全屏' : '全屏'}
        </Button>
      </div>

      {systemError && <div className="system-message" role="alert">{systemError}</div>}
    </>
  );
}
