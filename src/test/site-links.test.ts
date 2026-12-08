import { describe, expect, it } from "vitest";
import { assetUrl, authReturnUrl, sitePath, SHOP_URL, STAFF_LOGIN_URL } from "@/lib/site-links";
describe("same-domain hosting", () => {
  it("keeps shop and staff links on the current domain", () => {
    expect(SHOP_URL).toBe("/uniforms"); expect(STAFF_LOGIN_URL).toBe("/staff/login");
  });
  it.each(["/uniforms", "/uniforms/account", "/staff/login", "/staff/reports", "/reset-password"])("keeps %s local", path => {
    expect(sitePath(path, "/")).toBe(path);
  });
  it("preserves Vite's imported image URL", () => {
    expect(assetUrl({url:"/assets/logo-123.png"})).toBe("/assets/logo-123.png");
  });
  it.each(["https://school.vercel.app", "https://school.example.org"])("uses %s for confirmation", origin => {
    expect(authReturnUrl("/uniforms/account", origin, "/")).toBe(`${origin}/uniforms/account`);
  });
  it("uses the current domain for password recovery", () => {
    expect(authReturnUrl("/reset-password", "https://school.vercel.app", "/")).toBe("https://school.vercel.app/reset-password");
  });
  it("supports a configured base without changing host", () => {
    expect(authReturnUrl("/reset-password", "https://school.example.org", "/school/")).toBe("https://school.example.org/school/reset-password");
  });
});
