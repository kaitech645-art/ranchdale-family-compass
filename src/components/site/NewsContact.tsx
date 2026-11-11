import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, Megaphone, Phone, Quote } from "lucide-react";

import logoDark from "@/assets/ranchdale-logo-dark-clean.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { navLinks, news, school, testimonials } from "@/lib/site-content";
import { whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

import { FacebookIcon, GlobeDivider, Reveal, SectionHeading, WhatsAppIcon } from "./primitives";

export function News() {
  return (
    <section id="news" className="bg-card py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading eyebrow="News & events" title="What's happening" />
        <div className="grid gap-5 md:grid-cols-3">
          {news.map((n, i) => (
            <Reveal
              as="article"
              delay={i * 100}
              key={n.title}
              className={cn(
                "flex flex-col rounded-3xl p-6 shadow-soft",
                n.highlight ? "bg-warm-gradient text-accent-foreground shadow-cta" : "border border-border bg-background",
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-bold",
                    n.highlight ? "bg-ink/20" : "bg-primary-soft text-primary-deep",
                  )}
                >
                  {n.tag}
                </span>
                {n.highlight && <Megaphone className="h-5 w-5" />}
              </div>
              <h3 className="mt-4 text-xl font-bold leading-snug sm:text-2xl">{n.title}</h3>
              <p className={cn("mt-2 flex-1 text-sm leading-relaxed", !n.highlight && "text-muted-foreground")}>
                {n.text}
              </p>
              <p className={cn("mt-5 flex items-center gap-2 text-xs font-semibold", !n.highlight && "text-gold")}>
                <CalendarDays className="h-4 w-4" /> {n.date}
              </p>
              {n.highlight && (
                <Button asChild variant="glass" size="pill" className="mt-4 w-fit">
                  <a href="#admissions">Start your application</a>
                </Button>
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Testimonials() {
  return (
    <section className="relative overflow-hidden py-20 sm:py-28" aria-labelledby="testimonials-title">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Reveal className="mx-auto mb-10 max-w-2xl text-center">
          <p className="eyebrow text-primary-deep">Parent voices</p>
          <h2 id="testimonials-title" className="mt-3 text-3xl font-bold sm:text-4xl md:text-5xl">
            Trusted by Ranchdale families
          </h2>
        </Reveal>
        <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
          {testimonials.map((t, i) => (
            <Reveal
              delay={i * 100}
              key={t.name}
              className="w-[85%] shrink-0 snap-center rounded-3xl bg-card p-6 shadow-soft md:w-auto"
            >
              <Quote className="h-8 w-8 text-accent" />
              <p className="mt-3 font-display text-lg leading-relaxed">“{t.quote}”</p>
              <div className="mt-5 flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary-soft font-display font-bold text-primary-deep">
                  {t.name.split(" ").pop()?.[0]}
                </span>
                <div className="min-w-0">
                  <p className="font-bold">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.role}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <GlobeDivider className="mt-12" />
      </div>
    </section>
  );
}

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
            <a
              href={school.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 rounded-2xl bg-card p-5 shadow-soft hover:shadow-lift"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-ink-foreground">
                <FacebookIcon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-bold">Facebook</span>
                <span className="text-sm text-muted-foreground">{school.facebookName}</span>
              </span>
            </a>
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
            src={logoDark.url}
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
                <a href={`#${l.id}`} className="text-ink-muted hover:text-ink-foreground">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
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
          </ul>
          <div className="mt-5 flex gap-3">
            <a
              href={school.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Ranchdale Academy on Facebook"
              className="grid h-11 w-11 place-items-center rounded-full border border-ink-line hover:border-gold hover:text-gold"
            >
              <FacebookIcon className="h-5 w-5" />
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
          <Link to="/auth" className="underline-offset-2 hover:text-ink-foreground hover:underline">
            Staff login
          </Link>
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
