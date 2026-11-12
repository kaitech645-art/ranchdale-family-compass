import { describe, expect, it } from "vitest";

import { enquiryWhatsappLink, whatsappLink } from "@/lib/whatsapp";

describe("WhatsApp links", () => {
  it("opens a chat with the school number +260 972 235 211", () => {
    expect(whatsappLink()).toBe("https://wa.me/260972235211");
  });

  it("pre-fills the enquiry form details in the message", () => {
    const url = new URL(
      enquiryWhatsappLink({
        childName: "Mwila Banda",
        grade: "Grade 3",
        parentName: "Chanda Banda",
        phone: "0977 123456",
      }),
    );
    expect(url.origin + url.pathname).toBe("https://wa.me/260972235211");
    const text = url.searchParams.get("text") ?? "";
    expect(text).toContain("Child's name: Mwila Banda");
    expect(text).toContain("Grade applying for: Grade 3");
    expect(text).toContain("Parent's name: Chanda Banda");
    expect(text).toContain("Phone: 0977 123456");
  });
});
