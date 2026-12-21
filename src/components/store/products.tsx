"use client";
import Image from "./image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Minus,
  ShoppingBag,
  Search,
  SlidersHorizontal,
  ChevronDown,
  X,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { Product, Category } from "@/lib/types";
import { openCartDrawer, useCart } from "@/lib/cart";
import { cartItemKey, productOption } from "@/lib/product-options";
import { trackStoreEvent } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { money } from "./format";
import { useSales } from "./sale-context";
import { salePrice } from "@/lib/sale-price";
import { ProductGallery, productImages } from "./product-media";
import { Prose } from "./content";
import "./catalog.css";

// Original price struck through next to the price after the public voucher.
export function Price({
  productId,
  price,
  className,
  prefix = "",
  live,
  showCode,
}: {
  productId: string;
  price: number;
  className: string;
  prefix?: string;
  live?: boolean;
  showCode?: boolean;
}) {
  const sale = salePrice(useSales(), productId, price);
  return (
    <p className={className} aria-live={live ? "polite" : undefined}>
      {sale ? (
        <>
          <span className="store-price-sale">
            {prefix}
            {money(sale.price)}
          </span>{" "}
          <s className="store-price-was">
            <span className="sr-only">Giá gốc </span>
            {money(price)}
          </s>
          {showCode ? (
            <span className="store-price-code">
              Giá khi dùng mã <strong>{sale.code}</strong> lúc thanh toán
            </span>
          ) : null}
        </>
      ) : (
        <>
          {prefix}
          {money(price)}
        </>
      )}
    </p>
  );
}

export function ProductCard({
  product,
  category,
  eager = false,
}: {
  eager?: boolean;
  product: Product;
  category?: string;
}) {
  const { add } = useCart();
  const router = useRouter();
  const images = productImages(product);
  const [imageIndex, setImageIndex] = useState(0);
  const [swapped, setSwapped] = useState(false);
  const photoHintId = useId();
  const image = (
    <Image
      key={imageIndex}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      data-swapped={swapped || undefined}
      src={images[imageIndex] || product.image_url}
      alt={`${product.name}${images.length > 1 ? ` — ảnh ${imageIndex + 1}` : ""}`}
      fill
      sizes="(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 23vw"
      className="store-product-card-image"
    />
  );
  return (
    <article className="store-product-card">
      <div className="store-product-card-media">
        {images.length > 1 ? (
          <button
            type="button"
            onClick={() => {
              setImageIndex((index) => (index + 1) % images.length);
              setSwapped(true);
            }}
            aria-label={`Xem ảnh tiếp theo của ${product.name}`}
            aria-describedby={photoHintId}
            className="store-product-image-link"
          >
            {image}
          </button>
        ) : (
          <Link
            prefetch={false}
            href={`/san-pham/${product.slug}`}
            aria-label={`Xem chi tiết ${product.name}`}
            className="store-product-image-link"
          >
            {image}
          </Link>
        )}
        <div className="store-product-badges">
          {product.stock < 1 ? (
            <span className="store-product-badge">Tạm hết hàng</span>
          ) : (
            <>
              {product.featured ? (
                <span className="store-product-badge">Nổi bật</span>
              ) : null}
              {product.is_new ? (
                <span className="store-product-badge store-product-badge-new">
                  Mới
                </span>
              ) : null}
            </>
          )}
        </div>
        {images.length > 1 ? (
          <span className="store-product-image-count" aria-live="polite">
            Ảnh {imageIndex + 1}/{images.length}
          </span>
        ) : null}
      </div>
      <div className="store-product-card-copy">
        {category ? (
          <p className="store-product-card-category">{category}</p>
        ) : null}
        <Link
          prefetch={false}
          href={`/san-pham/${product.slug}`}
          className="store-product-card-title"
        >
          {product.name}
        </Link>
        <Price
          className="store-product-card-price"
          productId={product.id}
          price={product.price}
          prefix={product.variants?.length ? "Từ " : ""}
        />
        {images.length > 1 ? (
          <p id={photoHintId} className="store-product-photo-hint">
            Bấm ảnh để xem góc khác
          </p>
        ) : null}
        <div className="store-product-card-actions">
          <button
            type="button"
            disabled={product.stock < 1}
            onClick={() =>
              product.variants?.length
                ? router.push(`/san-pham/${product.slug}`)
                : add(product) && openCartDrawer(cartItemKey(product.id))
            }
            aria-label={`Thêm ${product.name} vào giỏ hàng`}
            className="store-card-button store-card-button-outline"
          >
            {product.variants?.length ? "Chọn mẫu" : "Bỏ giỏ"}
          </button>
          <button
            type="button"
            disabled={product.stock < 1}
            onClick={() => {
              if (product.variants?.length)
                router.push(`/san-pham/${product.slug}`);
              else if (add(product)) router.push("/thanh-toan");
            }}
            aria-label={`Mua ngay ${product.name}`}
            className="store-card-button store-card-button-primary"
          >
            Mua ngay
          </button>
        </div>
      </div>
    </article>
  );
}

type CatalogFilterValues = {
  category: string;
  search: string;
  maximum: number;
};

export function Catalog({
  products,
  categories,
  initialCategory = "",
  initialSearch = "",
}: {
  products: Product[];
  categories: Category[];
  initialCategory?: string;
  initialSearch?: string;
}) {
  const ceiling = Math.max(
    1000000,
    Math.ceil(Math.max(0, ...products.map((p) => p.price)) / 10000) * 10000,
  );
  const [category, setCategory] = useState(initialCategory);
  // Only a category the shopper picks settles in; the first render stays still.
  const [browsed, setBrowsed] = useState(false);
  const [search, setSearch] = useState(initialSearch);
  const [maximum, setMaximum] = useState(ceiling);
  const [sort, setSort] = useState("featured");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draft, setDraft] = useState<CatalogFilterValues>({
    category,
    search,
    maximum,
  });
  const selectedCategory = categories.find((c) => c.slug === category);
  const categoryId = selectedCategory?.id;
  const hasFilters = Boolean(category || search.trim() || maximum < ceiling);
  const filtered = products
    .filter(
      (p) =>
        (!categoryId || p.category_id === categoryId) &&
        p.price <= maximum &&
        `${p.name} ${p.description}`
          .toLocaleLowerCase("vi")
          .includes(search.trim().toLocaleLowerCase("vi")),
    )
    .sort((a, b) =>
      sort === "price-asc"
        ? a.price - b.price
        : sort === "price-desc"
          ? b.price - a.price
          : sort === "newest"
            ? b.created_at.localeCompare(a.created_at)
            : Number(b.featured) - Number(a.featured),
    );
  function resetFilters() {
    setCategory("");
    setBrowsed(true);
    setSearch("");
    setMaximum(ceiling);
    setSort("featured");
  }
  return (
    <section className="store-catalog" aria-label="Danh sách sản phẩm">
      {/* Owner feedback 06/11: no banner, the products come first. */}
      <h1 className="sr-only">{selectedCategory?.name || "Sản phẩm"}</h1>
      <div className="store-catalog-categories" aria-label="Danh mục sản phẩm">
        {[{ slug: "", name: "Tất cả" }, ...categories].map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => {
              setCategory(c.slug);
              setBrowsed(true);
            }}
            aria-pressed={category === c.slug}
            className="store-category-tab"
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="store-catalog-toolbar">
        <DialogPrimitive.Root
          open={filtersOpen}
          onOpenChange={(open) => {
            if (open) setDraft({ category, search, maximum });
            setFiltersOpen(open);
          }}
        >
          <DialogPrimitive.Trigger className="store-mobile-filter-trigger">
            <SlidersHorizontal size={17} /> Bộ lọc
            {hasFilters ? (
              <span
                className="store-filter-dot"
                aria-label="Đang áp dụng bộ lọc"
              />
            ) : null}
          </DialogPrimitive.Trigger>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="store-filter-overlay" />
            <DialogPrimitive.Content className="store-filter-sheet">
              <div className="store-filter-sheet-heading">
                <DialogPrimitive.Title>Bộ lọc sản phẩm</DialogPrimitive.Title>
                <DialogPrimitive.Close aria-label="Đóng bộ lọc">
                  <X size={21} />
                </DialogPrimitive.Close>
              </div>
              <DialogPrimitive.Description className="store-filter-description">
                Tìm một chút Mộc Bàm vừa ý bạn.
              </DialogPrimitive.Description>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  setCategory(draft.category);
                  setBrowsed(true);
                  setSearch(draft.search);
                  setMaximum(draft.maximum);
                  setFiltersOpen(false);
                }}
              >
                <div className="store-filter-sheet-fields">
                  <div className="store-filter-field">
                    <label htmlFor="mobile-product-search">Tìm sản phẩm</label>
                    <Input
                      id="mobile-product-search"
                      value={draft.search}
                      onChange={(event) =>
                        setDraft({ ...draft, search: event.target.value })
                      }
                      placeholder="Tên sản phẩm..."
                    />
                  </div>
                  <div className="store-filter-field">
                    <label htmlFor="mobile-product-category">Danh mục</label>
                    <select
                      id="mobile-product-category"
                      value={draft.category}
                      onChange={(event) =>
                        setDraft({ ...draft, category: event.target.value })
                      }
                    >
                      <option value="">Tất cả sản phẩm</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="store-filter-field">
                    <label htmlFor="mobile-product-price">
                      Giá tối đa · {money(draft.maximum)}
                    </label>
                    <input
                      id="mobile-product-price"
                      type="range"
                      min="0"
                      max={ceiling}
                      step="10000"
                      value={draft.maximum}
                      onChange={(event) =>
                        setDraft({
                          ...draft,
                          maximum: Number(event.target.value),
                        })
                      }
                    />
                    <div className="store-price-range-labels">
                      <span>0đ</span>
                      <span>{money(ceiling)}</span>
                    </div>
                  </div>
                </div>
                <div className="store-filter-sheet-footer">
                  <button
                    type="button"
                    className="store-card-button store-card-button-outline"
                    onClick={() =>
                      setDraft({ category: "", search: "", maximum: ceiling })
                    }
                  >
                    Đặt lại
                  </button>
                  <button
                    type="submit"
                    className="store-card-button store-card-button-primary"
                  >
                    Áp dụng
                  </button>
                </div>
              </form>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
        <div className="store-catalog-desktop-filters">
          <div className="store-catalog-search">
            <label htmlFor="product-search" className="sr-only">
              Tìm sản phẩm
            </label>
            <Search size={17} />
            <Input
              id="product-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm sản phẩm..."
            />
          </div>
          <details className="store-catalog-price-filter">
            <summary>
              Khoảng giá <ChevronDown size={15} />
            </summary>
            <div className="store-catalog-price-popover">
              <label htmlFor="product-price">
                Giá tối đa · {money(maximum)}
              </label>
              <input
                id="product-price"
                type="range"
                min="0"
                max={ceiling}
                step="10000"
                value={maximum}
                onChange={(event) => setMaximum(Number(event.target.value))}
              />
              <div className="store-price-range-labels">
                <span>0đ</span>
                <span>{money(ceiling)}</span>
              </div>
            </div>
          </details>
        </div>
        <p className="store-catalog-count" aria-live="polite">
          {filtered.length} sản phẩm
        </p>
        <div className="store-catalog-sort">
          <label htmlFor="product-sort" className="sr-only">
            Sắp xếp theo
          </label>
          <select
            id="product-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="featured">Gợi ý</option>
            <option value="newest">Mới nhất</option>
            <option value="price-asc">Giá thấp đến cao</option>
            <option value="price-desc">Giá cao đến thấp</option>
          </select>
        </div>
      </div>
      {hasFilters ? (
        <div className="store-active-filters">
          {search.trim() ? <span>Từ khóa: “{search.trim()}”</span> : null}
          {maximum < ceiling ? <span>Đến {money(maximum)}</span> : null}
          <button type="button" onClick={resetFilters}>
            Xóa bộ lọc <X size={13} />
          </button>
        </div>
      ) : null}
      {filtered.length ? (
        <div
          key={category}
          data-browsed={browsed || undefined}
          className="store-product-grid"
        >
          {filtered.map((p, index) => (
            <ProductCard
              key={p.id}
              eager={index < 2}
              product={p}
              category={categories.find((c) => c.id === p.category_id)?.name}
            />
          ))}
        </div>
      ) : (
        <div className="store-catalog-empty">
          <Search size={28} strokeWidth={1.4} />
          <h2>Chưa tìm thấy điều bạn thích</h2>
          <p>Thử một từ khóa khác hoặc nới rộng khoảng giá nhé.</p>
          <button
            type="button"
            className="store-card-button store-card-button-outline"
            onClick={resetFilters}
          >
            Xem tất cả sản phẩm
          </button>
        </div>
      )}
    </section>
  );
}

export function ProductDetails({
  product,
  category,
}: {
  product: Product;
  category?: Category;
}) {
  const [variantImage, setVariantImage] = useState(
    product.variants?.find((variant) => variant.active && variant.stock > 0)
      ?.image_url || "",
  );
  return (
    <div className="store-product-detail-grid">
      <ProductGallery
        key={variantImage || product.id}
        product={product}
        variantImage={variantImage}
      />
      <div className="store-product-purchase-panel">
        {category ? (
          <Link
            className="store-product-detail-category"
            href={`/san-pham?danh-muc=${category.slug}`}
          >
            {category.name}
          </Link>
        ) : null}
        <h1>{product.name}</h1>
        <ProductActions product={product} onVariantChange={setVariantImage} />
      </div>
      {/* Owner brief 19/11: the description runs across the page under the
          photos and purchase panel, centred, with admin formatting. */}
      {product.description ? (
        <div className="store-product-description">
          <Prose content={product.description} />
        </div>
      ) : null}
    </div>
  );
}
export function ProductActions({
  product,
  onVariantChange,
}: {
  product: Product;
  onVariantChange?: (image: string) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [variantId, setVariantId] = useState(
    product.variants?.find((variant) => variant.active && variant.stock > 0)
      ?.id || "",
  );
  const option = productOption(product, variantId || undefined);
  const availableStock = option?.stock || 0;
  const { add } = useCart();
  const router = useRouter();
  const viewed = useRef("");
  useEffect(() => {
    function sendView() {
      if (viewed.current === product.id) return;
      if (
        trackStoreEvent("view_item", {
          currency: "VND",
          value: product.price,
          items: [
            {
              item_id: product.id,
              item_name: product.name,
              price: product.price,
            },
          ],
          content_ids: [product.id],
          content_type: "product",
        })
      )
        viewed.current = product.id;
    }
    sendView();
    window.addEventListener("mocbam:analytics-ready", sendView);
    return () => window.removeEventListener("mocbam:analytics-ready", sendView);
  }, [product]);
  return (
    <div className="store-product-actions">
      <Price
        className="store-product-detail-price"
        productId={product.id}
        price={option?.price ?? product.price}
        live
        showCode
      />
      {product.variants?.length ? (
        <div className="store-product-variant">
          <label
            htmlFor={`variant-${product.id}`}
            className="store-product-control-label"
          >
            Chọn màu / phân loại
          </label>
          <select
            id={`variant-${product.id}`}
            value={variantId}
            onChange={(event) => {
              setVariantId(event.target.value);
              setQuantity(1);
              onVariantChange?.(
                product.variants?.find(
                  (variant) => variant.id === event.target.value,
                )?.image_url || "",
              );
            }}
            className="store-product-variant-select"
          >
            <option value="" disabled>
              Chọn phân loại
            </option>
            {product.variants
              .filter((variant) => variant.active)
              .map((variant) => (
                <option
                  key={variant.id}
                  value={variant.id}
                  disabled={variant.stock < 1}
                >
                  {variant.name} · {money(variant.price)}
                  {variant.stock < 1 ? " · Hết hàng" : ""}
                </option>
              ))}
          </select>
        </div>
      ) : null}
      <div className="store-product-quantity-row">
        <span className="store-product-control-label">Số lượng</span>
        <div className="store-product-quantity">
          <button
            type="button"
            aria-label="Giảm số lượng"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            className="store-product-quantity-button"
          >
            <Minus size={14} />
          </button>
          <span className="store-product-quantity-value">{quantity}</span>
          <button
            type="button"
            aria-label="Tăng số lượng"
            onClick={() =>
              setQuantity((q) => Math.min(10, availableStock, q + 1))
            }
            disabled={quantity >= Math.min(10, availableStock)}
            className="store-product-quantity-button"
          >
            <Plus size={14} />
          </button>
        </div>
        <span className="store-product-stock">
          {availableStock > 0
            ? `Còn ${availableStock} sản phẩm`
            : "Tạm hết hàng"}
        </span>
      </div>
      <div className="store-product-purchase-buttons">
        <Button
          disabled={availableStock < 1}
          onClick={() => {
            if (add(product, quantity, variantId || undefined))
              openCartDrawer(cartItemKey(product.id, variantId || undefined));
          }}
          variant="outline"
          className="store-purchase-button-outline"
        >
          <ShoppingBag size={16} /> Bỏ vào giỏ
        </Button>
        <Button
          disabled={availableStock < 1}
          onClick={() => {
            if (add(product, quantity, variantId || undefined))
              router.push("/thanh-toan");
          }}
          className="store-purchase-button-primary"
        >
          Mua ngay
        </Button>
      </div>
    </div>
  );
}
