// Links and asset URLs that must work both on Lovable hosting and on GitHub Pages
// (where the site lives under a repo path such as /repo-name/).
const LOVABLE_ORIGIN = "https://ranchdale-family-compass.lovable.app";

/** Address of the uniform shop (always on Lovable hosting, which runs its accounts and orders). */
export const SHOP_URL = `${LOVABLE_ORIGIN}/uniforms`;
export const STAFF_LOGIN_URL = `${LOVABLE_ORIGIN}/auth`;

const onGithubPages = import.meta.env.BASE_URL !== "/";

/** CDN asset URLs are served by Lovable hosting; point at it absolutely when hosted elsewhere. */
export function assetUrl(asset: { url: string }) {
  return onGithubPages && asset.url.startsWith("/") ? `${LOVABLE_ORIGIN}${asset.url}` : asset.url;
}

/** Path inside this site, prefixed with the base path ("/" or "/repo-name/"). */
export function sitePath(path: string) {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;
}
