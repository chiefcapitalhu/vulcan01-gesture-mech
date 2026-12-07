export type HandStatus = 'off' | 'starting' | 'active' | 'error';

interface HandRadarProps {
  registerCamera: (element: HTMLVideoElement | null) => void;
  registerCanvas: (element: HTMLCanvasElement | null) => void;
  status: HandStatus;
  error: string | null;
}

const STATUS_LABEL: Record<HandStatus, string> = {
  off: 'STANDBY',
  starting: 'CALIBRATING',
  active: 'TRACKING',
  error: 'OFFLINE',
};

export default function HandRadar({
  registerCamera,
  registerCanvas,
  status,
  error,
}: HandRadarProps) {
  return (
    <aside className="hand-radar" aria-label="手部骨骼雷达">
      <video ref={registerCamera} className="camera-feed-offstage" playsInline muted aria-hidden="true" />
      <div className="radar-heading">
        <span>HAND RADAR</span>
        <span className="radar-status" data-status={status}>{STATUS_LABEL[status]}</span>
      </div>
      <div className="radar-field">
        <canvas ref={registerCanvas} width={600} height={340} />
        {status !== 'active' && <span className="radar-empty">21 POINT SKELETAL LINK</span>}
      </div>
      <div className="radar-readout">
        <span id="hand-radar-readout">{error ?? '等待手势'}</span>
        <span>LOCK</span>
      </div>
      <div className="lock-track" aria-label="手势防误触锁定进度">
        <span id="hand-radar-lock" style={{ width: '0%' }} />
      </div>
    </aside>
  );
}
