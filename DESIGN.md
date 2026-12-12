# FinSage design system (locked)

Hallmark redesign, full depth, brand kept. Every page reads this file; pages share theme, type and accent and differ only in composition. Source of truth for values: `src/tokens.css` (Hallmark tokens, light + `.dark`) and the shadcn HSL tokens in `src/index.css` (same brand, used by `bg-background`, `text-primary`, etc.).

## Brand

- **Paper** mineral `--color-paper` / `bg-background`; wells `--color-paper-2` / `bg-secondary`, `--color-paper-3` / `bg-muted`.
- **Ink** `--color-ink` / `text-foreground`; secondary text `--color-muted` / `text-muted-foreground`.
- **Field** deep navy `--color-field` (hero, auth panel, one band per page at most), text on it `--color-field-ink`, `--color-field-muted`.
- **Signal** citron `--color-accent`, ink on it `--color-accent-ink`. The one thing to notice on a screen (Von Restorff): the primary action on the field, the current step, the series a chart argues from. Never a fill for decoration.
- **Seal** brand blue `--color-seal` / `bg-primary`: the primary action on paper, links, the active nav item, focus ring (`--color-focus` / `ring-ring`).
- **Loss** coral `--color-loss` / `text-destructive`: losses, errors, destructive actions. Never red and green as the only signal: pair with a sign (+/−) or a word.
- **Type** Sora display (`font-display`, weight 600, tracking -0.035em), Manrope body (`font-body`), two families only. Body 16px minimum. Figures that compare: `tabular-nums`.
- **Radius** 12px cards (`rounded-xl`), controls `rounded-lg`/`rounded-xl`, pills `rounded-full`. One radius per nesting level.

## Floor (never waived)

1. Colour and font only through tokens or the Tailwind theme names (`bg-background`, `text-primary`, `border-border`, `bg-[var(--color-field)]`). No hex/rgb/hsl literals, no default palette classes (`bg-blue-500`, `text-green-600`, `bg-white`, `text-gray-*`).
2. Never `transition-all` / `transition: all`. Never animate width, height, top or left. Animate `transform` and `opacity` only (framer-motion `x`, `y`, `scale`, `opacity`; `height: 'auto'` is banned).
3. No italic accent word inside a heading; a heading is one weight, one colour.
4. `overflow-x: clip`, never `hidden` on page wrappers for overflow; never `100vw`.
5. Every interactive element has a visible `:focus-visible` ring (`focus-visible:ring-2 focus-visible:ring-ring`), instant.
6. Every animation respects `prefers-reduced-motion` (`useReducedMotion()` or `motion-safe:`); content visible without JS animation.
7. Never an invented metric, testimonial, logo or count. Sample data reads as a sample.
8. No eyebrows, no tracked capitals or `uppercase` labels: labels, captions, table heads and tags are the body face a step smaller, sentence case, untracked.
9. No middle-dot meta strings, no decorative status dots, no emoji as icons, no purple-to-blue gradient, no card inside a card, no glass / backdrop-blur panels, no glow shadows.
10. Copy: curly quotes and apostrophes (’ “ ”), a real ellipsis (…), no em or en dashes in copy (comma, colon, full stop or parentheses). Terms, disclaimers and the "educational, not financial advice" wording are never reworded.

## App screens (everything behind sign-in)

The tool disappears into the task. No hero, no marketing sections, no reveal on load.

- **Shell** is the existing Header + BottomNav; do not restructure navigation.
- **Lead with the object** the screen is known by (the holdings table, the debt payoff ledger, the goal track, the report), not a greeting above four stat cards.
- **Density:** controls 32 to 40px tall with a 44px hit target (Fitts); tables before cards; one container recipe: `mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-16`.
- **Surface ladder:** whitespace, then a hairline (`border-border`), then a tinted well (`bg-secondary`), then a card (border or shadow, never both). Never a card inside a card or white cards on a tinted page.
- **Type scale** fixed at app sizes: page title `text-2xl sm:text-3xl font-display font-semibold`, section title `text-lg font-semibold`, body `text-sm`/`text-base`, meta `text-xs`/`text-sm text-muted-foreground`.
- **Colour restraint:** the accent marks the primary action, the current selection and state, nothing else.
- **Stats:** a figure and its label in `tabular-nums`; no icon tiles, no gradients, no trend arrow nobody measured. Siblings part with hairlines.
- **Every data region has four states** where the app already has the logic: loading (skeleton shaped like the content, cross-fading to it), empty (what belongs here, why it matters, one action), error (what broke, what to do, a retry), full. States the code has no logic for are listed in your report, never invented.
- **Hick / Miller:** one primary action per screen region; lists of choices chunked (about 5 to 7 visible), longer sets grouped or disclosed.
- **Goal-gradient:** multi-step flows (risk quiz, profile completion, investment journey) show progress as a real step indicator (`n of m` plus a bar), driven by existing state.
- **Doherty:** every action acknowledges within 100ms (pressed state, inline spinner after 150ms on the button itself, optimistic text) and never shows success before the request resolves.
- **Peak-end:** the end of a flow (plan saved, debt plan computed, quiz done) gets one clear, calm confirmation and the next step.

## Motion (state, never decoration)

Durations `--dur-micro` 120ms (press, tick, colour), `--dur-short` 220ms (hover, menu, tooltip), `--dur-long` 420ms (modal, drawer, disclosure). Easing `cubic-bezier(0.16, 1, 0.3, 1)` for arrivals. Patterns to use where the screen already has the behaviour:

- **Skeleton transition:** skeleton fades out (opacity) as content fades in with a 4 to 8px rise.
- **Progress indicators:** determinate bars use `transform: scaleX()` on an inner bar, not width.
- **Input feedback:** focus ring instant; invalid fields get `aria-invalid`, a coral border and the message below in reserved space; a short 120ms shake (`x`) only on submit failure, and never under reduced motion.
- **Hold to confirm:** an existing destructive action (delete a holding, goal, debt or plan) may use press-and-hold 900ms with a `scaleX` fill as an alternative to its existing confirm; keyboard users get the existing confirm path. Only where a delete already exists.
- **Swipe actions:** only on mobile list rows that already have an action; always also reachable by a visible button.
- **Empty-state transition:** the empty state cross-fades when the first item appears.
- **Theme switching:** the toggle swaps icon with a 220ms rotate+fade.
- No particles, parallax, infinite decorative loops, pulsing dots or bounce.

## Do not touch without the lead's approval

`src/tokens.css`, `src/base.css`, `src/index.css`, `tailwind.config.ts`, `src/components/ui/*` (shadcn primitives), `src/components/layout/Header.tsx`, `src/components/layout/Footer.tsx`, routes in `src/App.tsx`, any hook in `src/hooks/*`, services, Supabase code, tests.

## Wiring rule

Keep every link, route, form field `name`/`id`, handler, query key, data call and `aria-*`. Edit markup and classes inside the component that owns them. Never move logic, rename props or delete a component tree. Never reword terms, disclaimers or consent text.

## Checks before handing back

- `npx tsc --noEmit -p tsconfig.app.json`
- `npm run lint` (0 errors)
- `node ~/.claude/skills/hallmark/scripts/sloplint.mjs <your files> --genre editorial --scope app` (public pages: drop `--scope app`): 0 FAIL, every REFLEX fixed or justified.
