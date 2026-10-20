# Page editing

- [x] Increase system-wide text sizes and verify public tabs, square cards and menu at mobile/desktop sizes; 7 regression tests pass.
- [x] Refine all Home cards and add editable monthly/annual missions contribution copy; verify layout and Pix copying.
- [x] Add Missões with editable Pix and verify copying and QR display.
- [x] Make Home cards square in two columns and verify desktop/mobile.
- [ ] Verify saving Missões as a leader: external Supabase does not provide an authenticated test session.
- [x] Add and verify a shared back button on all tabs, including direct-link fallback to Home.
- [x] Apply and verify the shared dark video viewer across Home, Manual and custom/system page blocks in portrait and landscape.
- [x] Add leader editing for built-in tabs, including Home section visibility/order and rich content.
- [x] Verify public routes, editor tests and database policies; all 11 tests pass.
- [ ] Verify saving built-in tabs as a leader: external Supabase does not provide an authenticated test session.
- [x] Add ordered images, headings, subtitles, text links and videos to custom pages.
- [x] Allow published pages outside the menu, accessible by links.
- [x] Preserve existing page content and verify public rendering and editor tests.
- [ ] Verify saving and image upload as a leader: external Supabase does not provide an authenticated test session.

# Galeria, Lojinha e Diário da Expedição

- [x] Add /galeria with titled albums (e.g. "Expediativa de 19/10") of image links and YouTube/direct video links; leader editor with mp3tourl.com helper button; Home card and menu item.
- [x] Add /lojinha with leader-managed products (photo link, name, price), WhatsApp button and direct Pix copy; Home card and menu item.
- [x] Rename Devocional to "Diário da Expedição" in defaults, menu, system pages and route head.
- [ ] Verify saving Galeria/Lojinha as a leader: blocked — external Supabase provides no authenticated test session.
