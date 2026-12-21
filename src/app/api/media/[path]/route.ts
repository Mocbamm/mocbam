import { imageWidths, variantPath } from "@/lib/image-sizes";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { apiError, databaseError, HttpError } from "@/lib/http";
import { createServiceSupabase } from "@/lib/supabase/admin";
import { contentBlocks, parseContentMedia } from "@/lib/content-media";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string }> },
) {
  try {
    const { path } = await params;
    if (!/^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$/.test(path))
      throw new HttpError(404, "Không tìm thấy tệp.");
    const size = new URL(request.url).searchParams.get("w");
    const width = Number(size);
    if (
      size !== null &&
      (!imageWidths.includes(width) ||
        String(width) !== size ||
        /\.(mp4|webm)$/.test(path))
    )
      throw new HttpError(400, "Kích thước ảnh không hợp lệ.");
    const db = createServiceSupabase();
    const url = `/api/media/${path}`;
    // PostgREST cannot parse JSON containment inside an or() tree, so the
    // variant lookup runs as its own query. The value is passed as a JSON
    // string: supabase-js would turn an array into a Postgres array literal.
    const [products, variants, posts, content] = await Promise.all([
      db
        .from("products")
        .select("id")
        .or(`image_url.eq.${url},video_url.eq.${url},image_urls.cs.{${url}}`)
        .eq("active", true)
        .limit(1),
      db
        .from("products")
        .select("id")
        .contains(
          "variants",
          JSON.stringify([{ image_url: url, active: true }]),
        )
        .eq("active", true)
        .limit(1),
      db
        .from("posts")
        .select("id,image_url,video_url,content")
        .or(`image_url.eq.${url},video_url.eq.${url},content.like.%${url}%`)
        .eq("published", true)
        .limit(100),
      db
        .from("site_content")
        .select("key,content")
        .like("content", `%${url}%`)
        .limit(100),
    ]);
    if (products.error) throw databaseError(products.error);
    if (variants.error) throw databaseError(variants.error);
    if (posts.error) throw databaseError(posts.error);
    if (content.error) throw databaseError(content.error);
    const containsMedia = (text: string) =>
      contentBlocks(text).some(
        (block) => parseContentMedia(block)?.url === url,
      );
    const published = Boolean(
      products.data?.length ||
        variants.data?.length ||
        posts.data?.some(
          (post) =>
            post.image_url === url ||
            post.video_url === url ||
            containsMedia(post.content || ""),
        ) ||
        content.data?.some(
          (entry) =>
            entry.content === url || containsMedia(entry.content || ""),
        ),
    );
    if (!published && !(await isAdmin(await getCurrentUser())))
      throw new HttpError(404, "Không tìm thấy ảnh.");
    const bucket = db.storage.from("products");
    if (width && published) {
      const variant = await bucket.download(variantPath(path, width));
      if (variant.data && !variant.error) {
        return new Response(variant.data, {
          headers: {
            "Content-Type": "image/webp",
            "X-Content-Type-Options": "nosniff",
            // UUIDs are never reused. Bound stale visibility after unpublishing.
            "Cache-Control": "public, max-age=3600",
            "Vercel-CDN-Cache-Control": "public, s-maxage=86400",
          },
        });
      }
    }
    const { data, error } = await bucket.download(path);
    if (error || !data) throw new HttpError(404, "Không tìm thấy ảnh.");
    const headers = new Headers({
      "Content-Type": data.type,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
    });
    const range = request.headers.get("range");
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) {
        headers.set("Content-Range", `bytes */${data.size}`);
        return new Response(null, { status: 416, headers });
      }
      const start = match[1]
        ? Number(match[1])
        : Math.max(0, data.size - Number(match[2]));
      const end =
        match[1] && match[2]
          ? Math.min(Number(match[2]), data.size - 1)
          : data.size - 1;
      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < 0 ||
        start > end ||
        start >= data.size
      ) {
        headers.set("Content-Range", `bytes */${data.size}`);
        return new Response(null, { status: 416, headers });
      }
      headers.set("Content-Range", `bytes ${start}-${end}/${data.size}`);
      headers.set("Content-Length", String(end - start + 1));
      return new Response(data.slice(start, end + 1), { status: 206, headers });
    }
    headers.set("Content-Length", String(data.size));
    return new Response(data, { headers });
  } catch (error) {
    return apiError(error);
  }
}
