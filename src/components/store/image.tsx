"use client";

import NextImage, { type ImageProps } from "next/image";
import { storefrontLoader } from "@/lib/image-sizes";
import { useState, useEffect, useRef, type ReactNode } from "react";

import { storefrontImageSource } from "@/lib/storefront-media";

export default function StoreImage({
  src,
  fallbackSrc,
  avifSrc,
  defer = true,
  onError,
  ...props
}: ImageProps & { fallbackSrc?: string; avifSrc?: string; defer?: boolean }) {
  const source = typeof src === "string" ? storefrontImageSource(src) : src;
  const [failedSource, setFailedSource] = useState<ImageProps["src"]>();
  const [failedAvif, setFailedAvif] = useState<string>();
  const resolved =
    fallbackSrc && failedSource === source ? fallbackSrc : source;
  const fallback = (
    <NextImage
      loader={storefrontLoader(resolved)}
      {...props}
      src={resolved}
      onError={(event) => {
        if (avifSrc && event.currentTarget.currentSrc.endsWith(avifSrc))
          setFailedAvif(avifSrc);
        else if (fallbackSrc && failedSource !== source)
          setFailedSource(source);
        onError?.(event);
      }}
    />
  );
  const image =
    avifSrc && failedAvif !== avifSrc && resolved === source ? (
      <picture>
        <source type="image/avif" srcSet={avifSrc} />
        {fallback}
      </picture>
    ) : (
      fallback
    );
  if (
    defer &&
    props.fill &&
    storefrontLoader(resolved) &&
    !props.preload &&
    props.loading !== "eager" &&
    props.fetchPriority !== "high"
  ) {
    return <NearViewport>{image}</NearViewport>;
  }
  return image;
}

// Native lazy loading can fetch every slide in a horizontal carousel.
function NearViewport({ children }: { children: ReactNode }) {
  const marker = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!marker.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "180px 0px" },
    );
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, []);
  return ready ? (
    children
  ) : (
    <>
      <span
        ref={marker}
        className="absolute inset-0 pointer-events-none"
        aria-hidden
      />
      <noscript>{children}</noscript>
    </>
  );
}
