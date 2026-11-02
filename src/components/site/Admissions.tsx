import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { admissionSteps, fees, grades, school, terms } from "@/lib/site-content";
import { enquiryWhatsappLink, whatsappLink, type EnquiryDetails } from "@/lib/whatsapp";

import { Reveal, SectionHeading, WhatsAppIcon } from "./primitives";

const inputClass =
  "h-12 w-full rounded-xl border border-input bg-background px-4 text-base text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25";

export function Admissions() {
  const [form, setForm] = useState<EnquiryDetails>({
    childName: "",
    grade: "",
    parentName: "",
    phone: "",
  });

  const update = (k: keyof EnquiryDetails) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    window.open(enquiryWhatsappLink(form), "_blank", "noopener,noreferrer");
  };

  return (
    <section id="admissions" className="relative overflow-hidden py-20 sm:py-28">
      <div className="pointer-events-none absolute -right-48 bottom-0 h-[28rem] w-[28rem] rounded-full bg-globe-lines opacity-60" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading
          eyebrow="Admissions"
          title="Joining Ranchdale is easy"
          intro="Four simple steps to welcome your child into our school family."
        />

        <ol className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {admissionSteps.map((s, i) => (
            <Reveal as="li" delay={i * 90} key={s.title} className="relative rounded-3xl bg-card p-5 shadow-soft">
              <span className="font-display text-4xl font-black text-accent/90">0{i + 1}</span>
              <h3 className="mt-2 text-xl font-bold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </Reveal>
          ))}
        </ol>

        <div className="mt-10 flex justify-center">
          <Button asChild variant="whatsapp" size="xl" className="w-full max-w-md sm:w-auto">
            <a
              href={whatsappLink("Hello Ranchdale Academy, I would like to apply for my child.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon /> Apply on WhatsApp
            </a>
          </Button>
        </div>

        <Reveal className="mx-auto mt-14 max-w-2xl overflow-hidden rounded-3xl border border-border bg-card shadow-lift">
          <div className="bg-leaf-gradient px-6 py-5 text-primary-foreground">
            <h3 className="text-2xl font-bold">Quick enquiry</h3>
            <p className="mt-1 text-sm opacity-90">
              Fill this in and tap send — WhatsApp will open with your message ready.
            </p>
          </div>
          <form onSubmit={onSubmit} className="grid gap-4 p-6 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-semibold">
              Child's name
              <input
                required
                autoComplete="off"
                className={inputClass}
                placeholder="e.g. Mwila Banda"
                value={form.childName}
                onChange={(e) => update("childName")(e.target.value)}
              />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold">
              Grade applying for
              <select
                required
                className={inputClass}
                value={form.grade}
                onChange={(e) => update("grade")(e.target.value)}
              >
                <option value="" disabled>
                  Choose a grade
                </option>
                {grades.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-semibold">
              Parent's name
              <input
                required
                autoComplete="name"
                className={inputClass}
                placeholder="Your full name"
                value={form.parentName}
                onChange={(e) => update("parentName")(e.target.value)}
              />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold">
              Phone number
              <input
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                className={inputClass}
                placeholder="e.g. 097 1234567"
                value={form.phone}
                onChange={(e) => update("phone")(e.target.value)}
              />
            </label>
            <Button type="submit" variant="cta" size="xl" className="mt-2 sm:col-span-2">
              <Send /> Send enquiry on WhatsApp
            </Button>
            <p className="text-center text-xs text-muted-foreground sm:col-span-2">
              Your details are not stored on this website. They go straight to our WhatsApp {school.phoneDisplay}.
            </p>
          </form>
        </Reveal>
      </div>
    </section>
  );
}

export function Fees() {
  return (
    <section id="fees" className="bg-card py-20 sm:py-28">
      <div className="mx-auto max-w-5xl px-5 sm:px-6">
        <SectionHeading
          eyebrow="Fees & term dates"
          title="Clear, honest fees"
          intro="Amounts shown per term in Zambian Kwacha. Contact us for sibling discounts and payment plans."
        />

        <Reveal className="overflow-hidden rounded-3xl border border-border bg-background shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm sm:text-base">
              <caption className="sr-only">School fees per term</caption>
              <thead className="bg-ink text-ink-foreground">
                <tr>
                  <th scope="col" className="px-3 py-3 font-display font-bold sm:px-5 sm:py-4">Level</th>
                  <th scope="col" className="px-3 py-3 font-display font-bold sm:px-5 sm:py-4">Tuition / term</th>
                  <th scope="col" className="px-3 py-3 font-display font-bold sm:px-5 sm:py-4">Registration</th>
                </tr>
              </thead>
              <tbody>
                {fees.map((f) => (
                  <tr key={f.level} className="border-t border-border odd:bg-muted/50">
                    <th scope="row" className="px-3 py-3 font-semibold sm:px-5 sm:py-4">{f.level}</th>
                    <td className="whitespace-nowrap px-3 py-3 font-bold text-primary-deep sm:px-5 sm:py-4">{f.tuition}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted-foreground sm:px-5 sm:py-4">{f.registration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {terms.map((t, i) => (
            <Reveal key={t.term} delay={i * 80} className="rounded-2xl border border-gold/40 bg-gold-soft/60 p-5">
              <p className="eyebrow text-secondary-foreground">{t.term}</p>
              <p className="mt-1 font-display text-lg font-bold">{t.dates}</p>
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Fees and dates are indicative and may change. Please confirm with the school office.
        </p>
      </div>
    </section>
  );
}
