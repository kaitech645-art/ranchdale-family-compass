import { useCallback, useEffect, useState } from "react";

const KEY = "ra-admin-theme";

/** Applies the navy staff-dashboard theme to <html> while mounted; returns a light/dark toggle. */
export function useAdminTheme(options: { forceLight?: boolean } = {}) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    if (options.forceLight) return;
    const stored = window.localStorage.getItem(KEY);
    setDark(stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, [options.forceLight]);

  useEffect(() => {
    const el = document.documentElement;
    el.classList.add("admin-theme");
    return () => el.classList.remove("admin-theme", "dark");
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark && !options.forceLight);
  }, [dark, options.forceLight]);

  const toggle = useCallback(() => {
    setDark((d) => {
      window.localStorage.setItem(KEY, d ? "light" : "dark");
      return !d;
    });
  }, []);

  return { dark, toggle };
}
