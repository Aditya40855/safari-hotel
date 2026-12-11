import React from "react";
import ImageUploader from "../../components/ImageUploader";
import { resolveImageSrc } from "../../components/SafeImage";

// Photos of a safari / hotel: the first one is the main photo (cards, page top,
// Google and WhatsApp previews). Upload more, remove, or pick the main one.
export default function PhotoList({ images, onChange }) {
  const move = (from, to) => {
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  return (
    <div>
      {images.length > 0 ? (
        <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((src, i) => (
            <li key={`${src}-${i}`} className="overflow-hidden rounded-lg border bg-gray-50">
              <div className="relative">
                <img src={resolveImageSrc(src)} alt="" className="h-28 w-full object-cover" />
                {i === 0 && (
                  <span className="absolute left-1.5 top-1.5 rounded bg-orange-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
                    Main photo
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1.5 text-xs">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => move(i, i - 1)}
                    disabled={i === 0}
                    aria-label="Move left"
                    className="rounded border px-2 py-1 disabled:opacity-30"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, i + 1)}
                    disabled={i === images.length - 1}
                    aria-label="Move right"
                    className="rounded border px-2 py-1 disabled:opacity-30"
                  >
                    →
                  </button>
                </div>
                {i > 0 && (
                  <button type="button" onClick={() => move(i, 0)} className="rounded border px-2 py-1 font-semibold">
                    Make main
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onChange(images.filter((_, j) => j !== i))}
                  className="ml-auto rounded border border-red-200 px-2 py-1 font-semibold text-red-600"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 rounded border border-dashed p-4 text-center text-sm text-gray-500">No photos yet.</p>
      )}
      <ImageUploader onUploadSuccess={(url) => onChange([...images, url])} />
      <p className="mt-2 text-xs text-gray-500">Photos are resized automatically. The first photo is the main one.</p>
    </div>
  );
}
