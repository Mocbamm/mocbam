import { storefrontLoader } from "@/lib/image-sizes";
import { getImageProps } from "next/image";
import { isContentMediaUrl } from "@/lib/content-media";
import {
  heroMediaSources,
  storefrontImageSource,
} from "@/lib/storefront-media";
import type { SiteContent } from "@/lib/types";
import { ContentVisual } from "./content";
import StoreImage from "./image";

// Match by immutable upload ID, so an admin edit takes effect without a rebuild.
function builtBanner(src: string) {
  if (!storefrontLoader(src)) return;
  const file = src.slice("/api/media/".length) + ".avif";
  if (process.env.BUILT_BANNERS?.split(",").includes(file))
    return `/built-banners/${file}`;
}

export function HeroMedia({
  desktop,
  mobile,
  priority = true,
}: {
  desktop: SiteContent;
  mobile: SiteContent;
  priority?: boolean;
}) {
  if (desktop.content === "none") return null;
  const sources = heroMediaSources(desktop.content, mobile.content);
  const desktopShade =
    sources.desktop !== "/images/verdant/hero.webp"
      ? " store-hero-desktop-shade"
      : "";
  const mobileShade =
    sources.mobile !== "/images/verdant/hero-mobile.webp"
      ? " store-hero-mobile-shade"
      : "";
  if (
    isContentMediaUrl(sources.desktop, "image") &&
    isContentMediaUrl(sources.mobile, "image")
  ) {
    const phoneBanner = builtBanner(sources.mobile);
    const desktopBanner = builtBanner(sources.desktop);
    // Phones get the resized, compressed copies too; a bare srcSet here sent
    // them the original upload (2.4 MB for the current banner).
    const mobileImage = getImageProps({
      src: storefrontImageSource(sources.mobile),
      loader: storefrontLoader(sources.mobile),
      alt: "",
      fill: true,
      sizes: "96vw",
    }).props;
    return (
      <picture className={`store-home-hero-media${desktopShade}${mobileShade}`}>
        {phoneBanner && (
          <source
            type="image/avif"
            media="(max-width: 640px)"
            srcSet={phoneBanner}
          />
        )}
        <source
          media="(max-width: 640px)"
          srcSet={mobileImage.srcSet}
          sizes={mobileImage.sizes}
        />
        {desktopBanner && <source type="image/avif" srcSet={desktopBanner} />}
        <StoreImage
          defer={false}
          src={sources.desktop}
          alt={desktop.title}
          fill
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "low"}
          sizes="(max-width: 1440px) 96vw, 1392px"
          className="object-cover"
        />
      </picture>
    );
  }
  return (
    <>
      <div
        className={`store-home-hero-media store-hero-desktop${desktopShade}`}
      >
        <ContentVisual
          url={sources.desktop}
          alt={desktop.title}
          fallbackSrc="/images/verdant/hero.webp"
          sizes="(max-width: 1440px) 96vw, 1392px"
        />
      </div>
      <div className={`store-home-hero-media store-hero-mobile${mobileShade}`}>
        <ContentVisual
          url={sources.mobile}
          alt={mobile.content === "none" ? desktop.title : mobile.title}
          fallbackSrc="/images/verdant/hero-mobile.webp"
          sizes="96vw"
        />
      </div>
    </>
  );
}
