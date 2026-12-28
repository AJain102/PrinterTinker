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
  const [shown, setShown] = useState<string>(photos[0]?.src ?? 'model');
  // The one before stays underneath while the new one prints over it.
  const [before, setBefore] = useState<string>();
  const show = (next: string) => {
    if (next === shown) return;
    setBefore(shown);
    setShown(next);
  };
  // A wide picture that has to be seen whole gets a wide frame, and so does a 3D model on its own.
  const wide = !photos.length || photos[0].whole;
  const isPhoto = photos.some((p) => p.src === shown);
  const visible = photos.filter((p) => p.src === shown || (isPhoto && p.src === before)).sort((a) => (a.src === shown ? 1 : -1));
  const thumb = 'relative size-16 shrink-0 overflow-hidden rounded-[2px] bg-sky outline-offset-2 aria-pressed:outline-3 aria-pressed:outline-blue lg:size-20';

  return (
    // Wide screens: thumbnails down the side, and a tall frame because the photos are tall.
    <div className={wide ? 'lg:flex lg:flex-row-reverse lg:gap-4' : 'lg:flex lg:h-[clamp(28rem,calc(100svh-11rem),42.5rem)] lg:flex-row-reverse lg:gap-4'}>
      <div className={`relative w-full overflow-hidden rounded-[2px] bg-sky max-lg:max-h-[calc(100svh-9rem)] max-lg:min-h-56 lg:min-w-0 lg:flex-1 ${wide ? 'aspect-[4/3] lg:self-start' : 'aspect-[4/5] lg:aspect-auto'}`}>
        {visible.map((photo) => (
          <div key={photo.src} className={`sheet bg-sky ${before && photo.src === shown ? 'sheet-print' : ''}`} aria-hidden={photo.src !== shown || undefined}>
            <img
              src={photo.src}
              srcSet={`${photo.small} 640w, ${photo.src} 1400w`}
              sizes="(min-width: 1024px) 45vw, 100vw"
              alt={photo.alt}
              style={{ objectPosition: photo.pos }}
              className={`absolute inset-0 h-full w-full ${isDrawing(photo) ? 'bg-paper object-contain p-6 lg:p-10' : photo.whole ? 'object-contain' : 'object-cover'}`}
            />
          </div>
        ))}
        {shown === 'video' && video && (
          <video key="video" src={video.src} poster={video.poster} aria-label={video.alt} autoPlay muted loop playsInline controls className="absolute inset-0 h-full w-full bg-ink object-contain" />
        )}
        {shown === 'model' && model && <ModelViewer {...model} name={name} />}
      </div>
      {photos.length + Number(!!video) + Number(!!model) > 1 && <div className="-m-1 mt-2 flex gap-2.5 overflow-x-auto p-1.5 lg:mt-0 lg:-m-1.5 lg:flex-col lg:overflow-x-visible lg:overflow-y-auto" role="group" aria-label="Photos and models">
        {model && (
          <button className={`${thumb} font-semibold`} aria-pressed={shown === 'model'} aria-label="3D model" onClick={() => show('model')}>
            3D
          </button>
        )}
        {video && (
          <button className={thumb} aria-pressed={shown === 'video'} aria-label="Play the video" onClick={() => show('video')}>
            <img src={video.poster} alt="" className="h-full w-full object-cover" />
            <span className="absolute inset-0 m-auto grid size-7 place-items-center rounded-full bg-paper"><svg viewBox="0 0 10 10" className="size-2.5"><path d="M2 0v10l8-5z" /></svg></span>
          </button>
        )}
        {photos.map((p, i) => (
          <button key={p.src} className={thumb} aria-pressed={shown === p.src} aria-label={`Photo ${i + 1}`} onClick={() => show(p.src)}>
            <img src={p.small} alt="" style={{ objectPosition: p.pos }} className="h-full w-full object-cover" />
          </button>
        ))}
      </div>}
    </div>
  );
}
