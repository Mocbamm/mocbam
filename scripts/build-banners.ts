import { createHash } from "node:crypto";
// Only use anonymous access. These copies are public for the life of the deployment.
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { publicConfig } from "../src/lib/supabase/config";
import { storefrontLoader } from "../src/lib/image-sizes";

const dir = "public/built-banners";
// Only public editorial slots are eligible. Product and post photos keep
// their publication checks and private storage URLs.
const slots = new Map([
  ["home-hero-media", 1536],
  ["home-hero-mobile-media", 900],
  ["home-hero-slide-2-media", 1536],
  ["home-hero-slide-2-mobile-media", 900],
  ["home-hero-slide-3-media", 1536],
  ["home-hero-slide-3-mobile-media", 900],
  ["home-intro-media", 1080],
  ["home-category-characters-media", 1080],
  ["home-category-beads-media", 1080],
  ["about-media", 1440],
]);
async function buildBanners() {
  await mkdir(dir, { recursive: true });
  for (const file of await readdir(dir)) {
    if (
      /^[a-f0-9-]{36}\.(png|webp|jpg)(?:\.(?:v2|[a-f0-9]{12}))?\.avif(\.webp)?$/.test(
        file,
      )
    )
      await unlink(`${dir}/${file}`);
  }
  const config = publicConfig();
  if (!config) return;
  const db = createClient(config.url, config.key);
  const { data, error } = await db
    .from("site_content")
    .select("key,content")
    .in("key", [...slots.keys()]);
  if (error) throw error;
  const images = new Map<string, number>();
  for (const { key, content } of data) {
    if (storefrontLoader(content))
      images.set(content, Math.max(images.get(content) ?? 0, slots.get(key)!));
  }
  async function encode(content: string, width: number) {
    const path = content.slice("/api/media/".length);
    const original = await db.storage.from("products").download(path);
    if (original.error) throw original.error;
    const bytes = await sharp(Buffer.from(await original.data.arrayBuffer()), {
      limitInputPixels: 50_000_000,
    })
      .autoOrient()
      .resize({
        width,
        withoutEnlargement: true,
      })
      .avif({ quality: 46, effort: 6 })
      .toBuffer();
    const version = createHash("sha256")
      .update(bytes)
      .digest("hex")
      .slice(0, 12);
    const file = `${dir}/${path}.${version}.avif`;
    const preview = await sharp(bytes)
      .resize(12)
      .webp({ quality: 38 })
      .toBuffer();
    await writeFile(file + ".webp", preview);
    await writeFile(file, bytes);
    console.log("Built", path, bytes.length, "bytes");
  }
  // Keep both memory use and simultaneous storage requests bounded.
  const pending = images.entries();
  async function worker() {
    for (const [src, width] of pending) {
      try {
        await encode(src, width);
      } catch {
        console.warn("Using responsive WebP fallback for", src);
      }
    }
  }
  await Promise.all([worker(), worker()]);
}

buildBanners().catch(() => {
  console.warn("Banner build unavailable. Using responsive WebP fallback.");
});
