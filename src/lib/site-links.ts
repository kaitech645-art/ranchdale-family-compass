// Navigation stays on the current host. Vite prefixes imported assets itself.
export const SHOP_URL = sitePath("/uniforms");
export const STAFF_LOGIN_URL = sitePath("/staff/login");
export function assetUrl(asset: { url: string }) { return asset.url; }
export function sitePath(path: string, base = import.meta.env.BASE_URL) {
  return `${base.replace(/\/?$/, "/")}${path.replace(/^\//, "")}`;
}
/** Call from browser event handlers, not during SSR. */
export function authReturnUrl(path: string, origin: string, base = import.meta.env.BASE_URL) {
  return new URL(sitePath(path, base), origin).href;
}
