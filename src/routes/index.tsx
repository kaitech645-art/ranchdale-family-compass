import { createFileRoute } from "@tanstack/react-router";

import { About, Academics, WhyRanchdale } from "@/components/site/AboutAcademics";
import { Admissions } from "@/components/site/Admissions";
import { Gallery } from "@/components/site/Gallery";
import { Hero } from "@/components/site/Hero";
import { Navbar } from "@/components/site/Navbar";
import {
  Contact,
  FloatingWhatsApp,
  Footer,
} from "@/components/site/NewsContact";

const title = "Ranchdale Academy — Where Fluency Meets Excellence | Lusaka";
const description =
  "Ranchdale Academy in the Ranchdale area near Obama, Lusaka, Zambia. Pre-Grade, Lower Primary and Upper Primary education nurturing independent, confident and creative life-long learners.";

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
          telephone: "+260972235211",
          email: "ranchdalea@gmail.com",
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
        <Gallery />
        <Contact />
      </main>
      <Footer />
      <FloatingWhatsApp />
    </>
  );
}
