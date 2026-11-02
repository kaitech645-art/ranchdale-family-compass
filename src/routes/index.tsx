import { createFileRoute } from "@tanstack/react-router";

import { About, Academics, WhyRanchdale } from "@/components/site/AboutAcademics";
import { Admissions, Fees } from "@/components/site/Admissions";
import { Gallery } from "@/components/site/Gallery";
import { Hero } from "@/components/site/Hero";
import { Navbar } from "@/components/site/Navbar";
import {
  Contact,
  FloatingWhatsApp,
  Footer,
  News,
  Testimonials,
} from "@/components/site/NewsContact";

const title = "Ranchdale Academy — Where Fluency Meets Excellence | Lusaka";
const description =
  "Ranchdale Academy in the Ranchdale area near Obama, Lusaka, Zambia. Pre-school, primary and secondary education that nurtures confident, fluent learners. Admissions open.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: "/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "School",
          name: "Ranchdale Academy",
          slogan: "Where Fluency Meets Excellence",
          telephone: "+260973374422",
          address: {
            "@type": "PostalAddress",
            streetAddress: "Ranchdale area, near Obama",
            addressLocality: "Lusaka",
            addressCountry: "ZM",
          },
        }),
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <About />
        <Academics />
        <WhyRanchdale />
        <Admissions />
        <Fees />
        <Gallery />
        <News />
        <Testimonials />
        <Contact />
      </main>
      <Footer />
      <FloatingWhatsApp />
    </>
  );
}
