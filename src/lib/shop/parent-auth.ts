import { z } from 'zod';
import { toWhatsappNumber } from '@/lib/whatsapp';

export const PHONE_AUTH_EMAIL_DOMAIN = 'phone.ranchdaleacademy.online';

const emailSchema = z.string().trim().email('Enter a valid email address.');

export function isPhoneAuthEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase().endsWith(`@${PHONE_AUTH_EMAIL_DOMAIN}`);
}

export function normalizeZambianPhone(phone: string): string {
  const digits = toWhatsappNumber(phone);
  if (!digits) {
    throw new Error('Enter a valid Zambian phone number (e.g. 0972235211).');
  }
  return `+${digits}`;
}

export function phoneToAuthEmail(phone: string): string {
  const digits = toWhatsappNumber(phone);
  if (!digits) {
    throw new Error('Enter a valid Zambian phone number (e.g. 0972235211).');
  }
  return `${digits}@${PHONE_AUTH_EMAIL_DOMAIN}`;
}

export function resolveParentSignupAuth(emailInput: string, phoneInput: string): {
  usesPhoneAuth: boolean;
  authEmail: string;
  whatsapp: string;
} {
  const whatsapp = normalizeZambianPhone(phoneInput);
  const trimmedEmail = emailInput.trim();
  if (!trimmedEmail) {
    return {
      usesPhoneAuth: true,
      authEmail: phoneToAuthEmail(whatsapp),
      whatsapp,
    };
  }

  const parsedEmail = emailSchema.parse(trimmedEmail).toLowerCase();
  if (isPhoneAuthEmail(parsedEmail)) {
    throw new Error('Enter your personal email address, or leave email blank to use your phone number.');
  }

  return {
    usesPhoneAuth: false,
    authEmail: parsedEmail,
    whatsapp,
  };
}

export function resolveParentLoginIdentifier(identifierInput: string): {
  usesPhoneAuth: boolean;
  authEmail: string;
} {
  const trimmed = identifierInput.trim();
  if (!trimmed) {
    throw new Error('Enter your email address or phone number.');
  }

  if (trimmed.includes('@')) {
    const parsedEmail = emailSchema.parse(trimmed).toLowerCase();
    return {
      usesPhoneAuth: isPhoneAuthEmail(parsedEmail),
      authEmail: parsedEmail,
    };
  }

  const digits = toWhatsappNumber(trimmed);
  if (!digits) {
    throw new Error('Enter a valid email address or Zambian phone number (e.g. 0972235211).');
  }

  return {
    usesPhoneAuth: true,
    authEmail: phoneToAuthEmail(digits),
  };
}

export function displayAccountContact(userEmail: string, whatsapp?: string): string {
  if (userEmail && !isPhoneAuthEmail(userEmail)) {
    return userEmail;
  }
  if (whatsapp) return whatsapp;
  if (isPhoneAuthEmail(userEmail)) {
    const digits = userEmail.split('@')[0] ?? '';
    return digits ? `+${digits}` : '';
  }
  return '';
}
