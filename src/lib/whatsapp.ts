// School WhatsApp number in international format, digits only (+260 972 235 211).
export const SCHOOL_WHATSAPP_NUMBER = "260972235211";
export const SCHOOL_PHONE_DISPLAY = "+260 972 235 211";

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

/** Zambian phone number in wa.me format: "0977 123456" or "+260 97 7123456" -> "260977123456". */
export function toWhatsappNumber(phone: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `260${digits.slice(1)}`;
  if (digits.length === 9) digits = `260${digits}`;
  return /^260\d{9}$/.test(digits) ? digits : null;
}

/** Chat link to any phone (e.g. a guardian), or null when the number is not a valid Zambian mobile. */
export function whatsappLinkTo(phone: string, message?: string): string | null {
  const n = toWhatsappNumber(phone);
  if (!n) return null;
  const base = `https://wa.me/${n}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Share text without choosing a contact first (used for announcements and reminders). */
export function whatsappShareLink(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function shopWhatsappLink(phone: string, message: string): string {
  const number = toWhatsappNumber(phone);
  if (!number) throw new Error('Enter a valid Zambian WhatsApp number.');
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
