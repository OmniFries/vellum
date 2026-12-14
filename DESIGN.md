# Vellum: design system

A broadsheet manuscript on a quiet study desk. Left index rail with stitched edge and ribbon marker, a centred 65ch sheet with a 1px border and stacked-page edges, a whisper-quiet margin bar underneath.

## Roles (every theme sets exactly these five)
`--desk` surrounds the sheet and tints the chrome. `--paper` is the sheet and every drawer or dialog. `--ink` is text. `--accent` marks links, quotation marks, margin notes and selection. `--grain` (0..1) is paper grain opacity. Everything else is derived with `color-mix` in `tokens.css`; chrome text on the desk is picked by luminance in `applyTheme`.

| Theme | Desk | Paper | Ink | Accent |
|---|---|---|---|---|
| Warm Paper | #C4B79B | #F1E8D3 | #2A251F | #7B2634 |
| Leather & Parchment | #4A2C1A | #E5D1A4 | #2B1D10 | #7A3B12 |
| Midnight Ink | #0E1522 | #182030 | #D8DDE6 | #86B3E6 |
| Botanical Study | #34483B | #E1E7D0 | #1E2A22 | #7A4E00 |

No pure white or black anywhere. Custom themes use the same five roles and show live contrast ratios.

## Type
- Titles and headings: Instrument Serif (46px title, 2.3/1.8/1.4em headings).
- Prose: Lora 18px / 1.65, measure exactly 65ch.
- UI: Plus Jakarta Sans 13px. Newsreader is an alternative face in the quote card studio.
- Fonts are self-hosted via Fontsource so PNG export embeds them.

## Forms
- Sheet: 1px `--paper-edge` border, two hairline page-edges beneath, no blur shadow. Static grain layer, `pointer-events: none`, no blend modes.
- Blockquote: hanging opening quote in the margin. Scene break: three lozenges via mask. No side bars.
- Drawers and dialogs are paper sheets, with one offset shadow on overlays only.
- Icons: one authored set, 16px grid, 1.5px stroke.
- Radius: 3px everywhere.

## Motion
One authored moment: the sprint cup drains as time passes and steams while running. Everything else answers a user action (focus fade 420ms, rail and drawer width, typewriter easing). Reduced motion is respected.

## Signature
The sprint cup in the margin bar.
