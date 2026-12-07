import { Image } from '@/components/ui/image';
import { CLIPS, POSTER_SRC, VIDEO_KEYS } from '@/lib/vulcan';
import type { ClipKey, PosterForm } from '@/lib/vulcan';

const POSTER_KEYS: readonly PosterForm[] = ['CAR', 'MECH'];

interface VideoStageProps {
  posterForm: PosterForm;
  onReady: (key: ClipKey) => void;
  onEnded: (key: ClipKey) => void;
  onTimeUpdate: (key: ClipKey) => void;
  onError: (key: ClipKey) => void;
}

export default function VideoStage({
  posterForm,
  onReady,
  onEnded,
  onTimeUpdate,
  onError,
}: VideoStageProps) {
  return (
    <section className="video-stage" aria-label="VULCAN-01 四形态实时舞台">
      {POSTER_KEYS.map((form) => (
        <Image
          key={form}
          src={POSTER_SRC[form]}
          alt=""
          loading="eager"
          className="stage-poster"
          data-visible={posterForm === form}
          draggable={false}
        />
      ))}
      {VIDEO_KEYS.map((key) => (
        <video
          key={key}
          className="stage-video"
          data-clip={key}
          src={CLIPS[key].src}
          preload="auto"
          playsInline
          disableRemotePlayback
          onLoadedData={() => onReady(key)}
          onCanPlay={() => onReady(key)}
          onEnded={() => onEnded(key)}
          onTimeUpdate={() => onTimeUpdate(key)}
          onError={() => onError(key)}
        />
      ))}
    </section>
  );
}
