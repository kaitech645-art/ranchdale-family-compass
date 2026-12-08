<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules
- Keep the public school site static and isolate staff administration behind the managed authenticated layout. Why: public content remains code-edited while private school records require authenticated access.
- Dashboard modules use scoped Query options and database RLS; privileged account operations verify Super Admin server-side. Why: hidden navigation is not a security boundary.
- All editable copy, fees, dates and lists live in `src/lib/site-content.ts`; sections in `src/components/site/` read from it. Why: one place to edit content.
- WhatsApp links are built only through `src/lib/whatsapp.ts` (covered by `src/test/whatsapp.test.ts`). Why: one source for the school number and prefilled messages.
- Photos and logo are real image files in `src/assets/` imported by components; the favicon is a real file in `public/`. Why: the site must also work on external hosts (Vercel) that cannot serve Lovable CDN paths.
- Uniform inventory and shop settings are database-backed; sizes and photo paths are stored atomically with each item, with active-only public reads and role-checked staff writes. Why: shop editing must not change the static school site or expose hidden stock.
- Bags remain browser-local; private profiles, children and orders use authenticated server functions and owner-scoped RLS, with price validation in the order RPC. Why: parents cannot expose another family's records or submit client-controlled prices.
- Parent account and order screens are public routes with inline sign-in states; staff order management stays under the managed authenticated layout. Why: browsing remains open while every private operation independently verifies identity.

- Shop staff pages live under the managed authenticated layout at /staff and /staff/settings, with browser uploads to private storage. Why: staff editing remains separate from public shop reads.
- Uniform reporting uses authenticated, RLS-scoped paginated reads and shared pure Lusaka-date aggregations; read-only staff roles never enter inventory/settings mutations. Why: reports include every existing order without granting editing privileges.
- Full-app navigation and auth return links stay on the current origin through site-links; Vercel uses the root base and Nitro Vercel preset. Why: accounts and server functions execute on the chosen host rather than redirecting to Lovable pages.
- Public uploaded-photo signing stays on Lovable through an active-inventory-only service when the external host lacks the managed service key; authenticated storage operations retain user-scoped clients. Why: managed private credentials cannot be exported and hidden files must not become public.
- GitHub Pages remains static-only and cannot host the full app. Why: Pages cannot execute authenticated server functions.
