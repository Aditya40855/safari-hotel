// A photo or video cover from our gallery inside a guide page, linking to its
// own gallery page. Picked by gallery id, so it follows renames and new files.
// scripts/prerender.mjs bakes the items in (data/seasonStories.js lists them);
// a visitor coming from another page loads them from the API. An item deleted
// in Admin simply disappears here.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play } from "lucide-react";
import { HAS_BACKEND, getGalleryItem } from "../lib/api";
import { initialData } from "../lib/initialData";
import { resolveImageSrc } from "./SafeImage";
import { isVideo, itemPath, posterSrc, viewImg } from "../lib/gallery";

const GONE = { gone: true };
const baked = (id) => (initialData("guidePhotos") || []).find((x) => x.id === id) || null;

// Full address of a baked-in photo, for the page's share picture.
export function guideShareImage(id) {
  const it = baked(id);
  return it && !it.gone ? resolveImageSrc(it.image_large || it.image) : undefined;
}

// focus: which part of a tall photo stays visible ("center", "bottom", "50% 70%")
export default function GuidePhoto({ id, alt, caption, focus = "center", eager = false }) {
  const [it, setIt] = useState(() => baked(id));
  useEffect(() => {
    if (it || !HAS_BACKEND) return undefined;
    let alive = true;
    getGalleryItem(id)
      .then((got) => alive && setIt(got?.item || GONE))
      .catch(() => alive && setIt(GONE));
    return () => { alive = false; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!HAS_BACKEND || it?.gone) return null;
  const video = it && isVideo(it);
  const box = "relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-stone-200 sm:aspect-[3/2]";
  return (
    <figure className="my-5">
      {it ? (
        <Link to={itemPath(it)} className={`group ${box}`}>
          <img
            {...(video ? { src: posterSrc(it) } : { ...viewImg(it), sizes: "(max-width: 767px) 72vw, 736px" })}
            alt={alt}
            width={it.width || undefined}
            height={it.height || undefined}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
            style={{ objectPosition: focus }}
          />
          {video && (
            <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-900 shadow-lg transition group-hover:scale-110" aria-hidden="true">
              <Play size={24} className="ml-1" fill="currentColor" />
            </span>
          )}
        </Link>
      ) : (
        <div className={box} />
      )}
      {caption && <figcaption className="mt-2 text-sm text-stone-600">{caption}</figcaption>}
    </figure>
  );
}
