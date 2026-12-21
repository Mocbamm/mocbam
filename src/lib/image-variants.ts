import sharp from "sharp";
import type { SupabaseClient } from "@supabase/supabase-js";
import { imageWidths, variantPath } from "./image-sizes";

export async function generateVariants(
  db: SupabaseClient,
  path: string,
  bytes: Uint8Array,
  widths = imageWidths,
) {
  const bucket = db.storage.from("products");
  const input = sharp(bytes, { limitInputPixels: 50_000_000 }).autoOrient();
  // Bound peak memory for large phone photos.
  for (const width of widths) {
    const webp = await input
      .clone()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    const { error } = await bucket.upload(variantPath(path, width), webp, {
      contentType: "image/webp",
      upsert: false,
    });
    if (error) throw error;
  }
}
