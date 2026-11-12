import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Shirt } from "lucide-react";

import { Navbar } from "@/components/site/Navbar";
import { FloatingWhatsApp, Footer } from "@/components/site/NewsContact";
import { WhatsAppIcon } from "@/components/site/primitives";
import { Button } from "@/components/ui/button";
import { school } from "@/lib/site-content";
import { whatsappLink } from "@/lib/whatsapp";

const title = "Uniform Shop — Ranchdale Academy | Lusaka";
const description =
  "Order Ranchdale Academy school uniforms. Contact the school on WhatsApp or by phone for sizes and availability.";

export const Route = createFileRoute("/uniforms")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Uniforms,
});

function Uniforms() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-5 pb-20 pt-28 sm:px-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-deep hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>
        <div className="mt-6 rounded-3xl bg-card p-6 shadow-soft sm:p-10">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-warm-gradient text-accent-foreground">
            <Shirt className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-3xl font-black sm:text-5xl">Uniform Shop</h1>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            To order {school.name} uniforms, contact the school on WhatsApp or by phone and we will help you with
            sizes and availability.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="whatsapp" size="xl">
              <a
                href={whatsappLink("Hello Ranchdale Academy, I would like to order school uniforms.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppIcon /> Chat on WhatsApp
              </a>
            </Button>
            <Button asChild variant="cta" size="xl">
              <a href={school.phoneHref}>Call {school.phoneDisplay}</a>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
      <FloatingWhatsApp />
    </>
  );
}
