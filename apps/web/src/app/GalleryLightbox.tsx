"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

type GalleryItem = {
  readonly src: string;
  readonly alt: string;
};

export function GalleryLightbox({ images }: { images: readonly GalleryItem[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight")
        setActiveIndex((idx) => (idx === null ? null : (idx + 1) % images.length));
      if (event.key === "ArrowLeft")
        setActiveIndex((idx) => (idx === null ? null : (idx - 1 + images.length) % images.length));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, images.length]);

  const active = activeIndex !== null ? images[activeIndex] : null;

  return (
    <>
      <div className="snow-gallery">
        {images.map((image, index) => (
          <figure
            key={image.src}
            className={index === 0 ? "snow-gallery-feature" : ""}
          >
            <button
              type="button"
              className="gallery-tile-btn"
              onClick={() => setActiveIndex(index)}
              aria-label={`View larger photo: ${image.alt}`}
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes={
                  index === 0
                    ? "(max-width: 800px) 100vw, 58vw"
                    : "(max-width: 800px) 100vw, 30vw"
                }
              />
            </button>
          </figure>
        ))}
      </div>

      {active && activeIndex !== null
        ? createPortal(
            <div
              className="gb-lightbox-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Property photo viewer"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setActiveIndex(null);
              }}
            >
              <div className="gb-lightbox-stage">
                <header className="gb-lightbox-header">
                  <span>
                    {activeIndex + 1} / {images.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Close photo viewer"
                    onClick={() => setActiveIndex(null)}
                  >
                    ×
                  </button>
                </header>
                <div className="gb-lightbox-frame">
                  <button
                    type="button"
                    className="gb-lightbox-nav"
                    aria-label="Previous photo"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + images.length) % images.length)
                    }
                  >
                    ‹
                  </button>
                  <div className="gb-lightbox-img">
                    <Image
                      src={active.src}
                      alt={active.alt}
                      fill
                      sizes="92vw"
                      style={{ objectFit: "contain" }}
                    />
                  </div>
                  <button
                    type="button"
                    className="gb-lightbox-nav"
                    aria-label="Next photo"
                    onClick={() => setActiveIndex((activeIndex + 1) % images.length)}
                  >
                    ›
                  </button>
                </div>
                <p className="gb-lightbox-caption">{active.alt}</p>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
