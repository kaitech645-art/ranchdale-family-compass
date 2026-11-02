// School WhatsApp number in international format, digits only (+260 97 3374422).
export const SCHOOL_WHATSAPP_NUMBER = "260973374422";

export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${SCHOOL_WHATSAPP_NUMBER}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export interface EnquiryDetails {
  childName: string;
  grade: string;
  parentName: string;
  phone: string;
}

export function buildEnquiryMessage(d: EnquiryDetails): string {
  return [
    "Hello Ranchdale Academy, I would like to enquire about admission.",
    "",
    `Child's name: ${d.childName.trim()}`,
    `Grade applying for: ${d.grade.trim()}`,
    `Parent's name: ${d.parentName.trim()}`,
    `Phone: ${d.phone.trim()}`,
  ].join("\n");
}

export function enquiryWhatsappLink(d: EnquiryDetails): string {
  return whatsappLink(buildEnquiryMessage(d));
}
