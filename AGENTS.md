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
- Static, front-end only site: no backend, database or auth. Why: the school edits content directly in code.
- All editable copy, fees, dates and lists live in `src/lib/site-content.ts`; sections in `src/components/site/` read from it. Why: one place to edit content.
- WhatsApp links are built only through `src/lib/whatsapp.ts` (covered by `src/test/whatsapp.test.ts`). Why: one source for the school number and prefilled messages.
- Photos and logo are CDN asset pointers in `src/assets/*.asset.json`; the favicon is a real file in `public/`. Why: keep the repo light.
