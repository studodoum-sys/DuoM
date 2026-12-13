"use client";

import { useState } from "react";

// A YouTube video that loads only when played: until then a picture stored on DuoM, so opening the docs sends nothing to
// YouTube and sets no cookie. Played from youtube-nocookie.com (privacy page, section 8).
export function Video({ id, poster, title, by, play }: { id: string; poster: string; title: string; by: string; play: string }) {
  const [on, setOn] = useState(false);
  return (
    <figure>
      <div className="relative aspect-video w-full overflow-hidden rounded-card bg-surface">
        {on ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button type="button" onClick={() => setOn(true)} aria-label={`${play}: ${title}`} className="absolute inset-0 text-left">
            <img src={poster} alt="" width={1280} height={720} loading="lazy" className="h-full w-full object-cover" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/0" />
            <svg viewBox="0 0 24 24" fill="white" aria-hidden className="absolute left-1/2 top-1/2 size-14 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] sm:size-20">
              <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
            </svg>
            <span className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
              <span className="block truncate text-[15px] font-semibold text-white sm:text-[17px]">{title}</span>
              <span className="block text-[13px] text-white/70">{by}</span>
            </span>
          </button>
        )}
      </div>
    </figure>
  );
}
