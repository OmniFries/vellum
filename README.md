# Vellum

A tactile personal writing studio. Vite, React and Tiptap (ProseMirror). Everything stays in your browser's `localStorage`.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/
```

## What is in it
- **Editor.** Tiptap with StarterKit: `Ctrl/Cmd+B`, `I`, `Z`, `Shift+Z`; Markdown input rules (`# `, `> `, `---`, lists, code); smart quotes and dashes; clean paste that strips inline styles.
- **Auto-save.** Debounced to `localStorage`, with a quiet Saved indicator.
- **Themes.** Warm Paper, Leather & Parchment, Midnight Ink, Botanical Study, plus a studio for your own desk, paper, ink, accent and grain, saved locally.
- **Branching drafts.** Main plus any number of named drafts. Side-by-side compare with changed paragraphs and words highlighted, per-paragraph choice, one-click merge. Main is snapshotted before every merge.
- **Typewriter scroll, Focus mode, sprint timer.** `Ctrl/Cmd+Shift+F` toggles Focus; `Esc` leaves. Timer has writing minutes, rest minutes and an optional word goal.
- **Provenance.** Opt-in, local only: active writing time, sessions, revisions, and named snapshots you can restore.
- **Quote cards.** Select text, choose Create quote card, set typeface, paper, ratio and byline, download a PNG.
- **Rhythm drawer.** Word count, reading time, unique vocabulary, average sentence length, sentence rhythm. Export to `.md` and clean `.html`.

`Ctrl/Cmd+\` collapses the index.

Design notes live in `PRODUCT.md` and `DESIGN.md`.
