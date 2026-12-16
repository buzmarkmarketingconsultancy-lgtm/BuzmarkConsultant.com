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

- Primary page headings use the shared `AnimatedWords` reveal so motion stays consistent and respects reduced-motion preferences.
- Public backend URL/publishable key are inlined via `vite.config.ts` `define` fallbacks — hosted builds may lack `.env` (it is gitignored), which otherwise crashes the browser bundle with "Missing Supabase environment variable(s)". Never put private keys there.
- Automatic order documents use one shared jsPDF renderer for client and admin downloads, populated through RLS-protected profile/order reads; print colours come from fixed global document tokens so both views match the uploaded templates.
