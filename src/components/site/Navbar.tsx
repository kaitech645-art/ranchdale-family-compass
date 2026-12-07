import { assetUrl, sitePath, SHOP_URL } from "@/lib/site-links";
import { useEffect, useState } from "react";
import { Menu, Shirt, X } from "lucide-react";

import emblem from "@/assets/ranchdale-emblem.png.asset.json";
import { Button } from "@/components/ui/button";
import { navLinks } from "@/lib/site-content";
import { whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

import { WhatsAppIcon } from "./primitives";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled || open
          ? "bg-background/95 shadow-soft backdrop-blur"
          : "bg-background/80 backdrop-blur-sm",
      )}
    >
      <nav className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6 lg:flex lg:justify-between">
        <a href={sitePath("#top")} className="flex min-w-0 items-center gap-2.5" onClick={() => setOpen(false)}>
          <img
            src={assetUrl(emblem)}
            alt="Ranchdale Academy logo"
            width={241}
            height={205}
            className="h-11 w-auto shrink-0"
          />
          <span className="min-w-0 leading-none">
            <span className="block truncate font-display text-lg font-black tracking-wide text-primary-deep">
              RANCHDALE
            </span>
            <span className="mt-0.5 block text-[0.6rem] font-bold tracking-[0.5em] text-gold">
              ACADEMY
            </span>
          </span>
        </a>

        <ul className="hidden items-center gap-1 lg:flex">
          {navLinks.map((l) => (
            <li key={l.id}>
              <a
                href={sitePath(`#${l.id}`)}
                className="rounded-full px-3 py-2 text-sm font-semibold text-foreground/80 transition-colors hover:bg-primary-soft hover:text-primary-deep"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <a
            href={SHOP_URL}
            className="inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-primary/40 px-3 text-sm font-bold text-primary-deep hover:bg-primary-soft"
          >
            <Shirt className="h-4 w-4" /> <span className="sr-only sm:not-sr-only">Uniform Shop</span>
          </a>
          <Button asChild variant="cta" size="pill" className="hidden sm:inline-flex">
            <a href={sitePath("#admissions")}>Apply Now</a>
          </Button>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="grid h-11 w-11 place-items-center rounded-full bg-primary-soft text-primary-deep lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      <div
        className={cn(
          "overflow-hidden border-t border-border bg-background transition-[max-height] duration-300 lg:hidden",
          open ? "max-h-[calc(100dvh-4rem)]" : "max-h-0 border-transparent",
        )}
      >
        <ul className="flex flex-col gap-1 px-4 pb-6 pt-4">
          {navLinks.map((l) => (
            <li key={l.id}>
              <a
                href={sitePath(`#${l.id}`)}
                onClick={() => setOpen(false)}
                className="block rounded-xl px-4 py-3 font-display text-lg font-semibold text-foreground hover:bg-primary-soft"
              >
                {l.label}
              </a>
            </li>
          ))}
          <li className="mt-3 grid grid-cols-2 gap-2">
            <Button asChild variant="cta" size="pill">
              <a href={sitePath("#admissions")} onClick={() => setOpen(false)}>
                Apply Now
              </a>
            </Button>
            <Button asChild variant="whatsapp" size="pill">
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon /> WhatsApp
              </a>
            </Button>
          </li>
        </ul>
      </div>
    </header>
  );
}
