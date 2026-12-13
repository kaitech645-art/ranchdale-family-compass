import { describe, it, expect } from 'vitest';
import {
  displayAccountContact,
  isPhoneAuthEmail,
  normalizeZambianPhone,
  phoneToAuthEmail,
  resolveParentLoginIdentifier,
  resolveParentSignupAuth,
} from '@/lib/shop/parent-auth';

describe('Parent phone-only account auth helpers', () => {
  it('allows parent signup without an email by normalizing their phone number', () => {
    const local = resolveParentSignupAuth('', '0972235211');
    const spaced = resolveParentSignupAuth('   ', '+260 97 223 5211');

    expect(local).toEqual({
      usesPhoneAuth: true,
      authEmail: '260972235211@phone.ranchdaleacademy.online',
      whatsapp: '+260972235211',
    });
    expect(spaced).toEqual(local);
  });

  it('supports email signup and blocks internal synthetic phone domain spoofing', () => {
    const withEmail = resolveParentSignupAuth(' Parent@Example.com ', '0972235211');
    expect(withEmail).toEqual({
      usesPhoneAuth: false,
      authEmail: 'parent@example.com',
      whatsapp: '+260972235211',
    });

    expect(() =>
      resolveParentSignupAuth('260972235211@phone.ranchdaleacademy.online', '0972235211'),
    ).toThrow('leave email blank');
  });

  it('resolves login identifiers for both email and various Zambian phone formats', () => {
    expect(resolveParentLoginIdentifier('Parent@Example.com')).toEqual({
      usesPhoneAuth: false,
      authEmail: 'parent@example.com',
    });

    const expected = {
      usesPhoneAuth: true,
      authEmail: '260972235211@phone.ranchdaleacademy.online',
    };
    expect(resolveParentLoginIdentifier('0972235211')).toEqual(expected);
    expect(resolveParentLoginIdentifier('097 223 5211')).toEqual(expected);
    expect(resolveParentLoginIdentifier('972235211')).toEqual(expected);
    expect(resolveParentLoginIdentifier('+260972235211')).toEqual(expected);

    expect(() => resolveParentLoginIdentifier('123')).toThrow('valid email address or Zambian phone number');
  });

  it('never displays the internal synthetic phone-auth email on the account page', () => {
    const synthetic = phoneToAuthEmail('0972235211');
    expect(isPhoneAuthEmail(synthetic)).toBe(true);
    expect(displayAccountContact(synthetic, '+260972235211')).toBe('+260972235211');
    expect(displayAccountContact(synthetic)).toBe('+260972235211');
    expect(displayAccountContact('parent@example.com', '+260972235211')).toBe('parent@example.com');
    expect(normalizeZambianPhone('097 223 5211')).toBe('+260972235211');
  });
});
