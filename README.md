# Ranchdale Family Compass

Build a modern, mobile-first STATIC website for Ranchdale Academy, a school in the Ranchdale area near Obama, Lusaka, Zambia. Tagline: "Where Fluency Meets Excellence."



IMPORTANT: This is a static, front-end only site. No backend, no database, no login, no admin dashboard. All content is written directly into the code so it can be edited later.



BRAND (from the logo)

- Logo: a green wireframe globe, two orange silhouettes of children facing each other and holding glowing learning icons, sitting on an open book shaped like a gold bowl. Below it, "RANCHDALE" in bold green serif capitals and "ACADEMY" in wide-spaced gold letters. I will upload the logo; use it in the navbar and footer.

- Colors: leaf green #5B9A3C (primary), warm orange #E8731A (buttons and accents), gold #B8943A (secondary details), deep charcoal #1E2220 (dark sections and text), warm off-white #FAF8F3 (backgrounds).

- Style: warm, trustworthy and joyful but professional. Rounded corners, soft shadows, generous spacing. Bold serif headings matching the logo wordmark, clean sans-serif body text. Subtle globe-line and book motifs as section dividers.



SECTIONS (single scrolling page with a sticky navbar)

1. Hero: headline "Where Fluency Meets Excellence", short subtext about nurturing confident, fluent learners, and two buttons: "Apply Now" (orange, scrolls to Admissions) and "Chat on WhatsApp" (green).

2. About: school story, mission, vision and core values (placeholder text).

3. Academics: cards for [Pre-school / Primary / Secondary, adjust later] with a short description each.

4. Why Ranchdale: 4-6 icon cards (qualified teachers, small class sizes, modern facilities, safe environment, strong English fluency, extracurriculars).

5. Admissions: 4-step process (Enquire, Visit, Apply, Enrol) with a big "Apply on WhatsApp" button. No form that saves data. Instead, include a simple enquiry form (child's name, grade, parent's name, phone) that on submit opens WhatsApp with the details pre-filled as a message to +260 97 3374422.

6. Fees and term dates: clean table with placeholder amounts in Kwacha (K).

7. Gallery: photo grid with a lightbox, using placeholder images I will replace.

8. News and events: 3 static announcement cards, including "Admissions now open."

9. Parent testimonials (placeholders).

10. Contact: Ranchdale area near Obama, Lusaka, Zambia; phone +260 97 3374422; embedded Google Map; Facebook link to "Ranchdale Academy".

11. Footer: logo, quick links, contact details, social links.



EXTRAS

- Floating WhatsApp button on every screen (wa.me/260973374422)

- Fully responsive, designed for small Android phones first (most visitors come from Facebook on mobile)

- Fast loading, optimized images, smooth scroll animations

- SEO basics: title, meta description, Open Graph image using the logo

- Sticky navbar that collapses into a hamburger menu on mobile

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://ranchdale-family-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/dbdd618e-1c1b-4e90-9c38-175ab3a63c99).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## GitHub Pages deployment

School website: https://kaitech645-art.github.io/ranchdale-family-compass/

In GitHub, open **Settings → Pages → Build and deployment → Source → GitHub Actions**. Then open **Actions → Deploy to GitHub Pages → Run workflow** on `main`. Future pushes to `main` deploy automatically.

The workflow sets `BASE_PATH=/ranchdale-family-compass/`, builds the TanStack SPA shell into `dist/client`, copies `_shell.html` to `index.html` and `404.html`, and uploads only `dist/client` (not the server output or repository). GitHub's 404 fallback renders deep links, although GitHub still returns HTTP 404 for missing static files.

GitHub Pages hosts the static school website only. Uniform Shop and Staff login open https://ranchdale-family-compass.lovable.app/uniforms and https://ranchdale-family-compass.lovable.app/staff/login. Direct shop, account, orders, password-reset and staff paths under the repository prefix forward to their matching published-app paths before loading private data. Query strings and fragments are preserved for auth return links; they must never be logged.

Keep the Lovable app published: it runs accounts, orders, reports and image delivery. Changing allowed authentication URLs does not make GitHub Pages capable of running these services.

### Authentication URLs — manual setting required

Current Site URL: `https://ranchdale-family-compass.lovable.app`. The GitHub address was not in the allowed redirect list when checked. There is no agent tool for changing that list.

In Lovable, open **More → Users → Auth settings → Advanced**. To allow email return links through GitHub, add `https://kaitech645-art.github.io/ranchdale-family-compass/**` under **Redirect URLs**, preserving the existing Lovable entries. The requested Site URL value is `https://kaitech645-art.github.io/ranchdale-family-compass/`, but keeping the published Lovable Site URL is recommended for this split-host setup. Sign-up confirmations and password resets already specify their published-app return addresses explicitly; login and private account operations take place on Lovable, not on GitHub Pages.

### Repository credential audit

No literal private credentials were detected in the tracked working-tree files. The managed `.env` contains only a public publishable database key, public endpoint and project identifiers; these are not private credentials. Server code references secret environment-variable names without embedding their values. This audit does not certify earlier commits or external GitHub settings.

Never commit service-role/secret database keys, database passwords, `LOVABLE_API_KEY`, third-party private API keys, signing/encryption keys, webhook secrets, account passwords, access/refresh tokens, browser sessions or private account/order exports. Keep private values in Lovable's secret store or the appropriate host's protected secret settings; the managed `.env` must continue to contain public config only.

Sync check 9 Dec
