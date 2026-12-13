"use client";

import { useState } from "react";

// A YouTube video that loads only when played: until then a picture stored on DuoM, so opening the docs sends nothing to
// YouTube and sets no cookie. Played from youtube-nocookie.com (privacy page, section 8).
export function Video({ id, poster, title, caption, play }: { id: string; poster: string; title: string; caption: string; play: string }) {
  const [on, setOn] = useState(false);
  return (
    <figure className="space-y-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-card bg-surface">
        {on ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button type="button" onClick={() => setOn(true)} aria-label={`${play}: ${title}`} className="group absolute inset-0">
            <img src={poster} alt="" width={480} height={360} loading="lazy" className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100" />
            <span className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-black/75 text-white transition-transform group-hover:scale-105">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <figcaption className="text-[13px] text-muted">{caption}</figcaption>
    </figure>
  );
}
