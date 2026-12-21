import { storefrontLoader } from "./image-sizes";

// Match by immutable upload ID, so an admin edit takes effect without a rebuild.
export function builtBanner(src: string) {
  if (!storefrontLoader(src)) return;
  const prefix = src.slice("/api/media/".length) + ".";
  const previews: Record<string, string> = JSON.parse(
    process.env.BUILT_BANNERS || "{}",
  );
  const file = Object.keys(previews).find((name) => name.startsWith(prefix));
  if (file)
    return {
      url: `/built-banners/${file}`,
      preview: `url(data:image/webp;base64,${previews[file]})`,
    };
}
