// One of our own gallery videos (not YouTube). Only its cover picture loads
// until someone presses play; phones then get the smaller file.
// The <video> itself is in the page from the start, so Google can find the file.
import React, { useRef, useState } from "react";
import { Play } from "lucide-react";
import { posterSrc, videoSources } from "../lib/gallery";

export default function GalleryVideo({ it, autoPlay = false, sized = false, className = "", wrapClassName = "relative mx-auto w-fit max-w-full" }) {
  const video = useRef(null);
  const [started, setStarted] = useState(autoPlay);
  return (
    <div className={wrapClassName}>
      <video
        ref={video}
        poster={posterSrc(it)}
        controls
        autoPlay={autoPlay}
        playsInline
        preload="none"
        onPlay={() => setStarted(true)}
        width={sized ? it.width || undefined : undefined}
        height={sized ? it.height || undefined : undefined}
        className={className}
      >
        {videoSources(it).map((s) => <source key={s.src} {...s} />)}
        <track kind="captions" />
      </video>
      {!started && (
        <button
          type="button"
          onClick={() => video.current?.play()?.catch(() => {})}
          aria-label={`Play video: ${it.title}`}
          className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-900 shadow-lg transition hover:scale-110"
        >
          <Play size={28} className="ml-1" fill="currentColor" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
