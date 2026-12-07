import { assetUrl, SHOP_URL } from "@/lib/site-links";
import { ArrowDown, Shirt, Sparkles } from "lucide-react";

import heroPhoto from "@/assets/pupils-writing-classroom.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { levelsLine, school } from "@/lib/site-content";
import { whatsappLink } from "@/lib/whatsapp";

import { WhatsAppIcon } from "./primitives";

export function Hero() {
  return (
    <section id="top" className="relative isolate overflow-hidden bg-ink pt-16">
      <img
        src={assetUrl(heroPhoto)}
        alt="Ranchdale Academy pupils in green uniforms writing in their exercise books"
        width={715}
        height={402}
        fetchPriority="high"
        className="absolute inset-0 -z-10 h-full w-full object-cover object-[60%_center]"
      />
      <div className="absolute inset-0 -z-10 bg-hero-overlay" />

      <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-6xl flex-col justify-end px-5 pb-14 pt-24 sm:px-6 sm:pb-20 md:min-h-[42rem]">
        <p className="inline-flex w-fit items-center gap-2 rounded-full bg-accent px-3.5 py-1.5 text-xs font-bold text-accent-foreground shadow-cta">
          <Sparkles className="h-3.5 w-3.5" /> {levelsLine}
        </p>
        <h1 className="mt-5 max-w-3xl text-[2.6rem] font-black leading-[1.02] text-ink-foreground sm:text-6xl md:text-7xl">
          Where <span className="italic text-gold">Fluency</span> Meets Excellence
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-foreground/90 sm:text-lg">
          {school.name} nurtures independent, confident and creative life-long learners in a safe,
          protective and enabling environment — {school.location}.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild variant="cta" size="xl">
            <a href="#admissions">Apply Now</a>
          </Button>
          <Button asChild variant="whatsapp" size="xl">
            <a href={whatsappLink("Hello Ranchdale Academy, I'd like to know more about the school.")} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon /> Chat on WhatsApp
            </a>
          </Button>
          <Button asChild variant="glass" size="xl">
            <a href={SHOP_URL}>
              <Shirt /> Uniform Shop
            </a>
          </Button>
        </div>
        <a
          href="#about"
          className="mt-10 hidden w-fit items-center gap-2 text-sm font-semibold text-ink-foreground/80 hover:text-ink-foreground sm:inline-flex"
        >
          <ArrowDown className="h-4 w-4 animate-bounce" /> Discover Ranchdale
        </a>
      </div>
    </section>
  );
}
