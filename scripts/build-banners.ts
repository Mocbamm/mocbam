import { createHash } from "node:crypto";
// Only use anonymous access. These copies are public for the life of the deployment.
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { publicConfig } from "../src/lib/supabase/config";
import { storefrontLoader } from "../src/lib/image-sizes";

const dir = "public/built-banners";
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
    .in("key", ["home-hero-media", "home-hero-mobile-media"]);
  if (error) throw error;
  for (const { key, content } of data) {
    if (!storefrontLoader(content)) continue;
    const path = content.slice("/api/media/".length);
    const original = await db.storage.from("products").download(path);
    if (original.error) throw original.error;
    const bytes = await sharp(Buffer.from(await original.data.arrayBuffer()), {
      limitInputPixels: 50_000_000,
    })
      .autoOrient()
      .resize({
        width: key === "home-hero-media" ? 1536 : 900,
        withoutEnlargement: true,
      })
      .avif({ quality: 46, effort: 7 })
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
    console.log("Built", key, bytes.length, "bytes");
  }
}

buildBanners().catch(() => {
  console.warn("Banner build unavailable. Using responsive WebP fallback.");
});
