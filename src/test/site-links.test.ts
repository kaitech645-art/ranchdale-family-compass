import { describe, expect, it } from "vitest";
import { hostedPageUrl, SHOP_URL, STAFF_LOGIN_URL } from "@/lib/site-links";

const base = "/ranchdale-family-compass/";
const origin = "https://ranchdale-family-compass.lovable.app";

describe("GitHub Pages hosting boundaries", () => {
  it("keeps the school home on GitHub Pages", () => {
    expect(hostedPageUrl(base, "", "#admissions", base)).toBeNull();
    expect(hostedPageUrl(base.slice(0, -1), "", "", base)).toBeNull();
  });
  it.each(["uniforms", "uniforms/account", "uniforms/checkout", "uniforms/orders/example", "staff", "staff/login", "staff/reports", "reset-password"])("forwards %s to the published app", path => {
    expect(hostedPageUrl(`${base}${path}`, "", "", base)).toBe(`${origin}/${path}`);
  });
  it("preserves return-link parameters and fragments", () => {
    expect(hostedPageUrl(`${base}reset-password`, "?flow=recovery", "#type=recovery", base)).toBe(`${origin}/reset-password?flow=recovery#type=recovery`);
  });
  it("does not redirect on Lovable hosting or outside the repository path", () => {
    expect(hostedPageUrl("/staff", "", "", "/")).toBeNull();
    expect(hostedPageUrl("/different-repository/staff", "", "", base)).toBeNull();
    expect(hostedPageUrl("/ranchdale-family-compass-other/staff", "", "", base)).toBeNull();
  });
  it("uses the published shop and staff login destinations", () => {
    expect(SHOP_URL).toBe(`${origin}/uniforms`);
    expect(STAFF_LOGIN_URL).toBe(`${origin}/staff/login`);
  });
});