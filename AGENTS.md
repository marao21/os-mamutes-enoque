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

- Keep the primary navigation limited to Home, Plano, Bíblia, Oferta, Pecado (21-day prayer checklist), and Devocional because the group does not use rankings.
- Admin-managed content (avisos, vídeos, Pix, devocionais) lives in Supabase tables guarded by RLS via has_role(); admin rights come only from user_roles, never from client storage or hardcoded credentials.
- Custom pages use ordered content_blocks with legacy video/body fallback; show_in_menu controls navigation only, while published and RLS control access.
- Leader-uploaded page images use private Supabase Storage with read access restricted to images referenced by published pages (or administrators), so unpublished content is not publicly readable.
- Built-in tab customization lives in system_pages with has_role-protected writes; the shared Page shell applies rich content, while Home applies ordered section visibility separately so its announcements remain at the top.
- Render public YouTube videos through the shared VideoPlayer/VideoDialog so all content paths have one accessible, orientation-aware viewing experience.
- Keep back navigation in the shared Page header using TanStack history with a Home fallback for direct arrivals, so every tab has consistent navigation.
- Store missions payment content in the existing RLS-protected content_overrides entry and register its public tab in system_pages; this reuses leader editing without changing payment tables.
- Home uses a shared square tile class and one grid across ordered sections and video items so the two-column layout stays consistent.
- Maintain typography in shared CSS size tokens and breakpoint overrides, not viewport-scaled fonts; shared controls allow multiline labels so larger text remains usable.
