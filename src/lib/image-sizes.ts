import type { ImageLoaderProps } from "next/image";

export const imageWidths = [480, 800, 1200, 1920];

export function variantFolder(path: string) {
  return `webp-v1/${path}`;
}

export function variantPath(path: string, width: number) {
  return `${variantFolder(path)}/${width}.webp`;
}

function uploadedImageLoader({ src, width }: ImageLoaderProps) {
  const size = imageWidths.find((w) => w >= width) ?? imageWidths.at(-1);
  return `${src}?w=${size}`;
}

export function storefrontLoader(src: unknown) {
  return typeof src === "string" &&
    /^\/api\/media\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(src)
    ? uploadedImageLoader
    : undefined;
}
