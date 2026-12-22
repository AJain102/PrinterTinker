import { useState } from 'react';
import type { Photo } from '../lib/projects';
import ModelViewer from './ModelViewer';

export interface Media {
  photos: (Photo & { small: string })[];
  video?: { src: string; poster: string; alt: string };
  model?: { src: string; color: string; up?: 'y' };
}

/** CAD screenshots are small and on a plain background, so they are shown whole. */
const isDrawing = (photo: Photo) => photo.src.includes('-cad');

/** One large frame, with a thumbnail for each photo, the video and the 3D model. */
export default function MediaSwitcher({ name, photos, video, model }: Media & { name: string }) {
  const [shown, setShown] = useState<string>(photos[0].src);
  // The one before stays underneath while the new one prints over it.
  const [before, setBefore] = useState<string>();
  const show = (next: string) => {
    if (next === shown) return;
    setBefore(shown);
    setShown(next);
  };
  const isPhoto = photos.some((p) => p.src === shown);
  const visible = photos.filter((p) => p.src === shown || (isPhoto && p.src === before)).sort((a) => (a.src === shown ? 1 : -1));
  const thumb = 'relative h-14 w-14 shrink-0 overflow-hidden border border-ink aria-pressed:border-4 aria-pressed:border-pla lg:h-16 lg:w-16';

  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {visible.map((photo) => (
          <div key={photo.src} className={`sheet bg-paper ${before && photo.src === shown ? 'sheet-print' : ''}`} aria-hidden={photo.src !== shown || undefined}>
            <img
              src={photo.src}
              srcSet={`${photo.small} 640w, ${photo.src} 1400w`}
              sizes="(min-width: 1024px) 58vw, 100vw"
              alt={photo.alt}
              style={{ objectPosition: photo.pos }}
              className={`absolute inset-0 h-full w-full ${isDrawing(photo) ? 'object-contain p-6 lg:p-16' : 'object-cover'}`}
            />
          </div>
        ))}
        {shown === 'video' && video && (
          <video key="video" src={video.src} poster={video.poster} aria-label={video.alt} autoPlay muted loop playsInline controls className="absolute inset-0 h-full w-full bg-ink object-contain" />
        )}
        {shown === 'model' && model && <ModelViewer {...model} name={name} />}
      </div>
      <div className="flex gap-2 overflow-x-auto border-t border-ink p-3" role="group" aria-label="Photos and models">
        {model && (
          <button className={`${thumb} fill text-sm font-semibold`} aria-pressed={shown === 'model'} onClick={() => show('model')}>
            3D
          </button>
        )}
        {video && (
          <button className={thumb} aria-pressed={shown === 'video'} aria-label="Play the video" onClick={() => show('video')}>
            <img src={video.poster} alt="" className="h-full w-full object-cover" />
            <span className="absolute inset-0 m-auto grid size-6 place-items-center bg-paper"><svg viewBox="0 0 10 10" className="size-2.5"><path d="M2 0v10l8-5z" /></svg></span>
          </button>
        )}
        {photos.map((p, i) => (
          <button key={p.src} className={thumb} aria-pressed={shown === p.src} aria-label={`Photo ${i + 1}`} onClick={() => show(p.src)}>
            <img src={p.small} alt="" style={{ objectPosition: p.pos }} className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
