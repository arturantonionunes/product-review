"use client";

import { ImageOffIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function ProductImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  // The image can fail before hydration attaches onError; catch that case.
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth === 0) {
      setFailed(true);
    }
  }, []);

  return (
    <div className="relative aspect-4/3 overflow-hidden rounded-[calc(var(--radius-3xl)-0.5rem)] bg-secondary">
      {failed ? (
        <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground/70">
          <ImageOffIcon aria-hidden="true" className="size-8" />
          <span className="text-sm">Imagem indisponível</span>
        </div>
      ) : (
        // biome-ignore lint/performance/noImgElement: product images come from arbitrary origins, which next/image would need allow-listed.
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      )}
    </div>
  );
}
