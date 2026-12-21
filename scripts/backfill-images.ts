// node --env-file=.env.local --import tsx scripts/backfill-images.ts [--write]
import { createServiceSupabase } from "../src/lib/supabase/admin";
import { generateVariants } from "../src/lib/image-variants";
import { imageWidths, variantFolder } from "../src/lib/image-sizes";

async function main() {
  const db = createServiceSupabase();
  const bucket = db.storage.from("products");
  const rows = await Promise.all([
    db.from("site_content").select("content"),
    db
      .from("products")
      .select("image_url,image_urls,variants")
      .eq("active", true),
    db.from("posts").select("image_url,content").eq("published", true),
  ]);
  const paths = new Set<string>();
  for (const { data, error } of rows) {
    if (error) throw error;
    for (const match of JSON.stringify(data).matchAll(
      /\/api\/media\/([a-f0-9-]{36}\.(?:jpg|png|webp))/g,
    ))
      paths.add(match[1]);
  }
  console.log(paths.size, "referenced images");
  if (!process.argv.includes("--write")) return;
  let done = 0;
  async function worker() {
    for (;;) {
      const path = paths.values().next().value;
      if (!path) return;
      paths.delete(path);
      try {
        const folder = variantFolder(path);
        const listing = await bucket.list(folder);
        if (listing.error) throw listing.error;
        const widths = imageWidths.filter(
          (w) => !listing.data.some((f) => f.name === w + ".webp"),
        );
        if (widths.length) {
          const file = await bucket.download(path);
          if (file.error) throw file.error;
          await generateVariants(
            db,
            path,
            new Uint8Array(await file.data.arrayBuffer()),
            widths,
          );
        }
        console.log(++done, path, widths.length);
      } catch (error) {
        console.error(path, error instanceof Error ? error.message : "failed");
        process.exitCode = 1;
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
