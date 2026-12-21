import { builtBanner } from "@/lib/built-banner";
import Link from "next/link";
import { HandHeart, HeartHandshake, Sprout } from "lucide-react";
import {
  getCardProducts,
  getCategories,
  getPostCards,
  getSettings,
  isConfigured,
} from "@/lib/catalog";
import { ContactForm } from "@/components/store/contact";
import { SocialIcons } from "@/components/store/social";
import { GiftWishes } from "@/components/store/gift-wishes";
import { ProductCard } from "@/components/store/products";
import { StoreCarousel } from "@/components/store/carousel";
import { BlogCard } from "@/components/store/blog";
import { PromotionBanner } from "@/components/store/promotions";
import { getPublicPromotions } from "@/lib/promotions";
import { getPageContent } from "@/lib/site-content-server";
import { ContentVisual, Prose } from "@/components/store/content";
import { HeroMedia } from "@/components/store/hero-media";
import { HeroSlideshow } from "@/components/store/hero-slideshow";
import { JsonLd } from "@/components/store/json-ld";
import { organizationJsonLd, pageMetadata, siteDescription } from "@/lib/seo";

// Only the public homepage is prerendered. Admin writes invalidate it, and
// periodic regeneration covers time-based promotions and changing stock.
export const dynamic = "force-static";
export const revalidate = 30;

export const metadata = pageMetadata({
  title: "Mộc Bàm – Phụ kiện handmade từ thiên nhiên",
  absoluteTitle: true,
  description: siteDescription,
  path: "/",
});

export default async function HomePage() {
  const [products, categories, posts, content, settings, promotions] =
    await Promise.all([
      getCardProducts(),
      getCategories(),
      getPostCards(),
      getPageContent("home"),
      getSettings(),
      getPublicPromotions(),
    ]);
  const heroMedia = content["home-hero-media"];
  const intro = content["home-intro"];
  const introMedia = content["home-intro-media"];
  // Owner feedback 11/10: the banner is an image slideshow with only the two
  // buttons on top. Slides set to “none” are skipped.
  // Owner feedback 26/11: each slide carries its own upright phone photo.
  const heroSlides = [
    { desktop: heroMedia, mobile: content["home-hero-mobile-media"] },
    {
      desktop: content["home-hero-slide-2-media"],
      mobile: content["home-hero-slide-2-mobile-media"],
    },
    {
      desktop: content["home-hero-slide-3-media"],
      mobile: content["home-hero-slide-3-mobile-media"],
    },
  ].filter((slide) => slide.desktop.content !== "none");
  const featured = [...products].sort(
    (a, b) => Number(b.featured) - Number(a.featured),
  );
  // Keep all eight products available in the carousel, ordered by the owner's flags.
  const categoryMedia: Record<
    string,
    { key: string; copyKey: string; image: string }
  > = {
    "nhan-vat": {
      key: "home-category-characters-media",
      copyKey: "home-category-characters",
      image: "/images/verdant/rabbit-photo.webp",
    },
    chuoi: {
      key: "home-category-beads-media",
      copyKey: "home-category-beads",
      image: "/images/verdant/bracelet-photo.webp",
    },
  };
  return (
    <>
      <JsonLd data={organizationJsonLd(settings)} />
      <section
        className="store-container store-home-campaign"
        aria-labelledby="home-title"
      >
        <h1 id="home-title" className="sr-only">
          Mộc Bàm: Nét mộc - Tâm an
        </h1>
        <div
          className={`store-home-hero${heroSlides.length ? "" : " store-home-hero-text"}`}
        >
          {heroSlides.length ? (
            <HeroSlideshow
              labels={heroSlides.map((slide) => slide.desktop.title)}
            >
              {heroSlides.map((slide, index) => (
                <HeroMedia
                  key={slide.desktop.key}
                  desktop={slide.desktop}
                  mobile={slide.mobile}
                  priority={index === 0}
                />
              ))}
            </HeroSlideshow>
          ) : null}
          <div className="store-home-hero-actions">
            <Link href="/san-pham" className="store-button store-button-light">
              Tìm điều nhỏ xinh
            </Link>
            <Link
              prefetch={false}
              href="/chung-toi"
              className="store-button store-button-light-outline"
            >
              Chuyện nhà Mộc Bàm
            </Link>
          </div>
        </div>
      </section>
      {/* Owner brief 19/11: the story comes right after the banner. */}
      <section
        className="store-container store-home-story"
        aria-labelledby="home-story-title"
      >
        <div className="store-story-panel">
          {introMedia.content !== "none" ? (
            <div className="store-story-media">
              <ContentVisual
                url={
                  /^\/images\/product-0[1-8]\.svg$/.test(introMedia.content)
                    ? "/images/story.svg"
                    : introMedia.content
                }
                avifSrc={builtBanner(introMedia.content)?.url}
                alt={introMedia.title}
                fallbackSrc="/images/verdant/story.webp"
                sizes="(max-width: 1099px) 95vw, 50vw"
              />
            </div>
          ) : null}
          <div className="store-story-copy">
            <p className="store-eyebrow">{intro.content}</p>
            <h2 id="home-story-title">{intro.title}</h2>
            <Link
              prefetch={false}
              href="/chung-toi"
              className="store-button store-button-light-outline"
            >
              Hiểu hơn về Mộc Bàm
            </Link>
          </div>
        </div>
      </section>
      <section
        className="store-container store-home-categories"
        aria-labelledby="home-categories-title"
      >
        <h2 id="home-categories-title" className="store-section-heading">
          Một hạt đậu, hai cách bình an
        </h2>
        <div className="store-category-banners">
          {categories.map((category) => {
            const media = categoryMedia[category.slug];
            const entry = media ? content[media.key] : undefined;
            const copy = media ? content[media.copyKey] : undefined;
            const label = copy?.title || category.name;
            const image =
              entry?.content && entry.content !== "none"
                ? entry.content
                : media?.image ||
                  products.find(
                    (product) => product.category_id === category.id,
                  )?.image_url ||
                  "/images/verdant/rabbit-photo.webp";
            return (
              <Link
                key={category.id}
                href={`/san-pham?danh-muc=${encodeURIComponent(category.slug)}`}
                className="store-category-banner"
              >
                <div className="store-category-banner-media">
                  <ContentVisual
                    url={image}
                    avifSrc={builtBanner(image)?.url}
                    alt={entry?.title || category.name}
                    fallbackSrc={media?.image}
                    sizes="(max-width: 768px) 95vw, 48vw"
                    controls={false}
                  />
                </div>
                <div className="store-category-banner-copy">
                  {copy?.content ? <p>{copy.content}</p> : null}
                  <h3>{label}</h3>
                  <span className="store-button store-button-primary">
                    Khám phá
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
      <section
        className="store-benefits store-container"
        aria-label="Những điều Mộc Bàm trân trọng"
      >
        {/* Owner brief 19/11: fixed wording for the three values. */}
        {[
          {
            icon: HandHeart,
            title: "Gửi gắm sự bình yên",
            text: "Tỉ mỉ trong từng chi tiết, dịu dàng trong từng nét nhỏ.",
          },
          {
            icon: Sprout,
            title: "Vẻ đẹp của an nhiên",
            text: "Mỗi hạt bàm bàm mở ra một góc nhỏ bình yên.",
          },
          {
            icon: HeartHandshake,
            title: "Đồng hành cùng bạn",
            text: "Mang đến những lựa chọn giúp không gian thêm thư thái.",
          },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="store-benefit">
            <span>
              <Icon size={30} strokeWidth={1.3} />
            </span>
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </section>
      <GiftWishes />
      <PromotionBanner promotions={promotions} products={products} />
      <section className="store-container store-home-products">
        <StoreCarousel
          label="Sản phẩm Mộc Bàm"
          itemCount={featured.length}
          heading={
            <div>
              <p className="store-eyebrow">
                {content["home-featured"].content}
              </p>
              <h2 className="store-section-heading">
                {content["home-featured"].title}
              </h2>
            </div>
          }
          action={
            <Link href="/san-pham" className="store-text-link">
              Xem tất cả
            </Link>
          }
          itemClassName="w-[calc((100%_-_14px)/2)] md:w-[calc((100%_-_48px)/3)] lg:w-[calc((100%_-_72px)/4)]"
        >
          {featured.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              category={
                categories.find(
                  (category) => category.id === product.category_id,
                )?.name
              }
            />
          ))}
        </StoreCarousel>
      </section>
      <section className="store-container store-home-journal">
        <StoreCarousel
          label="Nhật ký Mộc Bàm"
          itemCount={posts.length}
          heading={
            <div>
              <p className="store-eyebrow">{content["home-journal"].content}</p>
              <h2 className="store-section-heading">
                {content["home-journal"].title}
              </h2>
            </div>
          }
          action={
            <Link href="/blog" className="store-text-link">
              Đọc thêm
            </Link>
          }
          itemClassName="w-full md:w-[calc((100%_-_24px)/2)]"
        >
          {posts.map((post) => (
            <BlogCard key={post.id} post={post} compact />
          ))}
        </StoreCarousel>
      </section>
      <section className="store-container store-home-contact">
        <div>
          <p className="store-eyebrow">Có điều muốn tâm sự?</p>
          <h2 className="store-section-heading">
            {content["home-contact"].title}
          </h2>
          <Prose content={content["home-contact"].content} />
          <SocialIcons settings={settings} />
        </div>
        <ContactForm configured={isConfigured()} />
      </section>
    </>
  );
}
