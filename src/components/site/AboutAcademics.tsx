import { assetUrl } from "@/lib/site-links";
import {
  Baby,
  BookOpenText,
  Bus,
  Compass,
  GraduationCap,
  Monitor,
  NotebookPen,
  PenLine,
  School,
  Target,
  Utensils,
} from "lucide-react";

import prayerPhoto from "@/assets/morning-prayer-classroom.jpg.asset.json";
import framePhoto from "@/assets/back-to-school-frame.jpg.asset.json";
import { about, academics, compulsoryPrograms, optionalServices } from "@/lib/site-content";

import { GlobeDivider, Reveal, SectionHeading } from "./primitives";

export function About() {
  return (
    <section id="about" className="relative overflow-hidden py-20 sm:py-28">
      <div className="pointer-events-none absolute -right-40 top-10 h-96 w-96 rounded-full bg-globe-lines opacity-70" />
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal className="relative order-2 lg:order-1">
            <div className="grid grid-cols-5 gap-3">
              <img
                src={assetUrl(framePhoto)}
                alt="Smiling Ranchdale pupil holding a Back to School photo frame"
                width={715}
                height={950}
                loading="lazy"
                className="col-span-3 aspect-[3/4] w-full rounded-3xl object-cover shadow-lift"
              />
              <div className="col-span-2 flex flex-col gap-3 pt-10">
                <img
                  src={assetUrl(prayerPhoto)}
                  alt="Learners in a quiet moment of morning prayer"
                  width={715}
                  height={536}
                  loading="lazy"
                  className="aspect-square w-full rounded-3xl object-cover shadow-soft"
                />
                <div className="rounded-3xl bg-leaf-gradient p-4 text-primary-foreground shadow-soft">
                  <p className="font-display text-lg font-black leading-tight">Where Fluency Meets Excellence</p>
                </div>
              </div>
            </div>
          </Reveal>

          <div className="order-1 lg:order-2">
            <SectionHeading
              align="left"
              eyebrow="About us"
              title={
                <>
                  A school that feels like <span className="text-primary">home</span>
                </>
              }
              intro={about.story}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Reveal className="rounded-2xl bg-card p-5 shadow-soft">
                <Target className="h-6 w-6 text-accent" />
                <h3 className="mt-3 text-xl font-bold">Our mission</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{about.mission}</p>
              </Reveal>
              <Reveal delay={100} className="rounded-2xl bg-card p-5 shadow-soft">
                <Compass className="h-6 w-6 text-primary" />
                <h3 className="mt-3 text-xl font-bold">Our vision</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{about.vision}</p>
              </Reveal>
            </div>
          </div>
        </div>

        <div className="mt-16">
          <GlobeDivider />
          <h3 className="mt-4 text-center text-2xl font-bold">Our core values</h3>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {about.values.map((v, i) => (
              <Reveal as="li" delay={i * 80} key={v.title} className="rounded-2xl border border-gold/30 bg-gold-soft/60 p-5 text-center">
                <p className="font-display text-lg font-bold text-primary-deep">{v.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{v.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const levelIcons = [Baby, School, GraduationCap] as const;
const levelTints = [
  "bg-accent-soft text-accent-deep",
  "bg-primary-soft text-primary-deep",
  "bg-gold-soft text-secondary-foreground",
];

export function Academics() {
  return (
    <section id="academics" className="bg-card py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading
          eyebrow="Programs"
          title="What we offer"
          intro="Pre-Grade, Lower Primary and Upper Primary education at Ranchdale Academy."
        />
        <div className="grid gap-5 md:grid-cols-3">
          {academics.map((a, i) => {
            const Icon = levelIcons[i % 3] ?? School;
            return (
              <Reveal
                as="article"
                delay={i * 100}
                key={a.level}
                className="group relative overflow-hidden rounded-3xl border border-border bg-background p-6 shadow-soft transition-shadow hover:shadow-lift sm:p-7"
              >
                <div className={`grid h-14 w-14 place-items-center rounded-2xl ${levelTints[i % 3]}`}>
                  <Icon className="h-7 w-7" />
                </div>
                <p className="mt-5 eyebrow text-gold">{a.ages}</p>
                <h3 className="mt-1 text-2xl font-bold">{a.level}</h3>
                <p className="mt-3 leading-relaxed text-muted-foreground">{a.text}</p>
                <span className="absolute -bottom-10 -right-10 h-28 w-28 rounded-full bg-globe-lines opacity-60 transition-transform duration-500 group-hover:scale-125" />
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const programIcons = {
  homework: NotebookPen,
  ict: Monitor,
  reading: BookOpenText,
  handwriting: PenLine,
  lunch: Utensils,
  transport: Bus,
} as const;

export function WhyRanchdale() {
  return (
    <section id="programs" className="relative overflow-hidden bg-ink py-20 sm:py-28">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-globe-lines opacity-40" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading
          tone="dark"
          eyebrow="Compulsory programs"
          title={
            <>
              Part of every <span className="italic text-accent">Ranchdale</span> day
            </>
          }
        />
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {compulsoryPrograms.map((w, i) => {
            const Icon = programIcons[w.icon];
            return (
              <Reveal
                as="li"
                delay={i * 70}
                key={w.title}
                className="rounded-3xl border border-ink-line bg-ink-line/30 p-4 transition-colors hover:border-gold/60 sm:p-6"
              >
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-warm-gradient text-accent-foreground">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold leading-snug text-ink-foreground sm:text-xl">{w.title}</h3>
              </Reveal>
            );
          })}
        </ul>

        <h3 className="mt-14 text-center eyebrow text-gold">Optional complementary services</h3>
        <ul className="mx-auto mt-5 grid max-w-md grid-cols-2 gap-3">
          {optionalServices.map((w) => {
            const Icon = programIcons[w.icon];
            return (
              <li key={w.title} className="flex items-center gap-3 rounded-2xl border border-ink-line p-4 text-ink-foreground">
                <Icon className="h-6 w-6 shrink-0 text-gold" />
                <span className="font-bold">{w.title}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
