import { assetUrl, sitePath, SHOP_URL, STAFF_LOGIN_URL } from "@/lib/site-links";
import { Mail, MapPin, Phone, Shirt } from "lucide-react";

import logoDark from "@/assets/ranchdale-logo-dark-clean.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { navLinks, school } from "@/lib/site-content";
import { whatsappLink } from "@/lib/whatsapp";

import { Reveal, SectionHeading, WhatsAppIcon } from "./primitives";

export function Contact() {
  return (
    <section id="contact" className="pb-20 sm:pb-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading eyebrow="Contact" title="Come and visit us" />
        <div className="grid gap-5 lg:grid-cols-5">
          <Reveal className="flex flex-col gap-3 lg:col-span-2">
            <a
              href={school.mapLinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 rounded-2xl bg-card p-5 shadow-soft hover:shadow-lift"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-deep">
                <MapPin className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-bold">Find us</span>
                <span className="text-sm text-muted-foreground">{school.location}</span>
              </span>
            </a>
            <a href={school.phoneHref} className="flex items-start gap-4 rounded-2xl bg-card p-5 shadow-soft hover:shadow-lift">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-deep">
                <Phone className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-bold">Call us</span>
                <span className="text-sm text-muted-foreground">{school.phoneDisplay}</span>
              </span>
            </a>
            <a
              href={whatsappLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 rounded-2xl bg-card p-5 shadow-soft hover:shadow-lift"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-whatsapp text-whatsapp-foreground">
                <WhatsAppIcon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-bold">WhatsApp</span>
                <span className="text-sm text-muted-foreground">{school.phoneDisplay}</span>
              </span>
            </a>
            <a href={school.emailHref} className="flex items-start gap-4 rounded-2xl bg-card p-5 shadow-soft hover:shadow-lift">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-ink-foreground">
                <Mail className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-bold">Email us</span>
                <span className="break-all text-sm text-muted-foreground">{school.email}</span>
              </span>
            </a>
            <Button asChild variant="whatsapp" size="xl" className="mt-2 w-full">
              <a href={school.whatsappUrl} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon /> Chat on WhatsApp
              </a>
            </Button>
          </Reveal>
          <Reveal delay={120} className="overflow-hidden rounded-3xl border border-border bg-muted shadow-soft lg:col-span-3">
            <iframe
              title="Map showing Ranchdale Academy near Obama, Lusaka"
              src={school.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-80 w-full border-0 lg:h-full lg:min-h-[26rem]"
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-ink text-ink-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-6 md:grid-cols-3">
        <div>
          <img
            src={assetUrl(logoDark)}
            alt="Ranchdale Academy"
            width={715}
            height={380}
            loading="lazy"
            className="w-56 rounded-2xl"
          />
          <p className="mt-3 font-display text-sm italic text-gold">{school.tagline}</p>
        </div>
        <div>
          <h3 className="text-lg font-bold text-gold">Quick links</h3>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {navLinks.map((l) => (
              <li key={l.id}>
                <a href={sitePath(`#${l.id}`)} className="text-ink-muted hover:text-ink-foreground">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <Button asChild variant="cta" size="pill" className="mt-5">
            <a href={SHOP_URL}>
              <Shirt /> Uniform Shop
            </a>
          </Button>
        </div>
        <div>
          <h3 className="text-lg font-bold text-gold">Get in touch</h3>
          <ul className="mt-4 space-y-3 text-sm text-ink-muted">
            <li className="flex gap-3">
              <MapPin className="h-4 w-4 shrink-0 text-primary" /> {school.location}
            </li>
            <li>
              <a href={school.phoneHref} className="flex gap-3 hover:text-ink-foreground">
                <Phone className="h-4 w-4 shrink-0 text-primary" /> {school.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={school.emailHref} className="flex gap-3 break-all hover:text-ink-foreground">
                <Mail className="h-4 w-4 shrink-0 text-primary" /> {school.email}
              </a>
            </li>
          </ul>
          <div className="mt-5 flex gap-3">
            <a
              href={school.emailHref}
              aria-label="Email Ranchdale Academy"
              className="grid h-11 w-11 place-items-center rounded-full border border-ink-line hover:border-gold hover:text-gold"
            >
              <Mail className="h-5 w-5" />
            </a>
            <a
              href={whatsappLink()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with Ranchdale Academy on WhatsApp"
              className="grid h-11 w-11 place-items-center rounded-full border border-ink-line hover:border-gold hover:text-gold"
            >
              <WhatsAppIcon className="h-5 w-5" />
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-ink-line">
        <p className="mx-auto max-w-6xl px-5 py-5 pb-24 text-center text-xs text-ink-muted sm:px-6 sm:pb-5">
          © {year} {school.name}. {school.tagline}.{" "}
          <a href={STAFF_LOGIN_URL} className="underline-offset-2 hover:text-ink-foreground hover:underline">
            Staff login
          </a>
        </p>
      </div>
    </footer>
  );
}

export function FloatingWhatsApp() {
  return (
    <a
      href={whatsappLink("Hello Ranchdale Academy!")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-4 right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-whatsapp-foreground shadow-lift animate-wa-pulse transition-transform hover:scale-105 sm:bottom-6 sm:right-6 sm:h-16 sm:w-16"
    >
      <WhatsAppIcon className="h-7 w-7 sm:h-8 sm:w-8" />
    </a>
  );
}
