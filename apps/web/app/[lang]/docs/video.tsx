"use client";

import { useState } from "react";

// A YouTube video that loads only when played: until then a picture stored on DuoM, so opening the docs sends nothing to
// YouTube and sets no cookie. Played from youtube-nocookie.com (privacy page, section 8).
export function Video({ id, poster, title, by, caption, play }: { id: string; poster: string; title: string; by: string; caption: string; play: string }) {
  const [on, setOn] = useState(false);
  return (
    <figure className="space-y-2">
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
          <button type="button" onClick={() => setOn(true)} aria-label={`${play}: ${title}`} className="group absolute inset-0 text-left">
            <img src={poster} alt="" width={1280} height={720} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/0" />
            <span className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-white text-black shadow-[0_8px_30px_rgba(0,0,0,0.45)] ring-8 ring-white/15 transition-transform group-hover:scale-110 sm:size-[72px]">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="translate-x-[1px]">
                <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" />
              </svg>
            </span>
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-5">
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold text-white sm:text-[17px]">{title}</span>
                <span className="block text-[13px] text-white/70">{by}</span>
              </span>
              <span className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-[12px] font-medium text-white backdrop-blur">{play}</span>
            </span>
          </button>
        )}
      </div>
      <figcaption className="text-[13px] text-muted">{caption}</figcaption>
    </figure>
  );
}
