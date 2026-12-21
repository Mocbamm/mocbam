import { CartProvider } from "@/lib/cart";
import { getCardProducts, getSettings } from "@/lib/catalog";
import { StoreHeader, StoreFooter } from "@/components/store/chrome";
import { FaqChat } from "@/components/store/faq-chat";
import { isConfigured } from "@/lib/supabase/config";
import { getPublicPromotions } from "@/lib/promotions";
import { toShopSale } from "@/lib/sale-price";
import { SaleProvider } from "@/components/store/sale-context";
import "./storefront.css";
import "./storefront-pages.css";
export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [products, settings, promotions] = await Promise.all([
    getCardProducts(),
    getSettings(),
    // A voucher hiccup must never take the whole storefront down.
    getPublicPromotions().catch(() => []),
  ]);
  return (
    <SaleProvider sales={promotions.map(toShopSale)}>
      <CartProvider products={products}>
        <div className="storefront">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-card focus:p-3"
          >
            Đến nội dung chính
          </a>
          <StoreHeader />
          <main id="main-content">{children}</main>
          <StoreFooter settings={settings} />
          <FaqChat
            configured={isConfigured()}
            shopHours={settings.shop_hours}
          />
        </div>
      </CartProvider>
    </SaleProvider>
  );
}
