# FinSage design system: Dose (locked)

Every screen reads this file. Screens share one theme, one type system and one set of controls; they differ only in composition. Source of truth for values: `src/tokens.css` (OKLCH tokens, light in `:root`, night in `.dark`). The shadcn HSL triplets in `src/index.css` are computed from those values; if a token changes, both change together.

**Dose** is warm morning paper, green-black ink, translucent tinted plastic and one pharmacy green. Exact and unhurried: it lives at a kitchen table, not in a clinic. Money is set like a pharmacy label: IBM Plex Mono, tabular.

## Modes

- **Light is the default.** Night is opt-in through `ThemeToggle` (`ThemeContext` puts `.dark` on `<html>`, saves to `user_preferences` when signed in, and always mirrors to `localStorage.theme` so `index.html` applies it before first paint). Never follow the OS setting.
- Every token below has a night value; contrast holds in both modes. Use `dark:` variants only for something the tokens cannot express (almost never).

## Tokens and their Tailwind names

| Role | CSS token (OKLCH, light / night) | Tailwind | HSL var |
| --- | --- | --- | --- |
| Paper (page) | `--color-paper` 97.6% 0.011 88 / 14% 0.01 170 | `bg-background` | `--background` |
| Ink (text) | `--color-ink` 21% 0.025 170 / 95% 0.01 160 | `text-foreground` | `--foreground` |
| Surface (cards, menus, inputs) | `--color-surface` 99.2% 0.006 88 / 19% 0.013 168 | `bg-card`, `bg-popover` | `--card`, `--popover` |
| Tinted well | `--color-paper-2` 96.5% 0.02 160 / 17.5% 0.014 165 | `bg-secondary` | `--secondary` |
| Track, skeleton | `--color-paper-3` 93% 0.036 160 / 21% 0.018 165 | `bg-muted` | `--muted` |
| Quiet text | `--color-muted` 49% 0.024 165 / 72% 0.02 162 | `text-muted-foreground` | `--muted-foreground` |
| Hover surface (neutral, never green) | `--color-hover` 93.5% 0.008 95 / 25% 0.01 165 | `bg-accent` | `--accent` |
| Hairline | `--color-rule` 86.5% 0.022 140 / 31% 0.018 150 | `border-border` | `--border` |
| Field edge (3:1) | `--color-field-edge` 56% 0.02 165 / 54% 0.02 162 | `border-input` | `--input` |
| **Signal** (pharmacy green) | `--color-signal` 50% 0.13 160 / 70% 0.11 160 | `bg-primary`, `bg-signal`, `text-signal` | `--primary`, `--signal` |
| Signal deep (hover, rims) | `--color-signal-deep` 42% 0.11 162 / 62% 0.1 162 | `bg-signal-deep` | `--signal-deep` |
| Mint (current item fill) | `--color-signal-soft` 88% 0.08 160 / 80% 0.07 160, text `--color-on-soft` | `bg-signal-soft text-signal-on-soft` | `--signal-soft`, `--on-soft` |
| Ink on signal | `--color-signal-ink` | `text-primary-foreground` | `--primary-foreground` |
| Focus ring | `--color-focus` 45% 0.14 160 / 74% 0.12 160 | `outline-ring`, `ring-ring` | `--ring` |
| **Gain** (teal) | `--color-gain` 45% 0.085 195 / 78% 0.085 195; tint `--color-gain-soft` | `text-gain`, `bg-gain-soft` | `--gain`, `--gain-soft` |
| **Loss** (red-orange) | `--color-loss` 51% 0.15 48 / 77% 0.12 50; tint `--color-loss-soft` | `text-loss`, `bg-loss-soft` | `--loss`, `--loss-soft` |
| **Error** (crimson) | `--color-error` 48% 0.185 22 / 72% 0.15 22; tint `--color-error-soft` | `text-error`, `bg-error-soft`, `border-error`, `destructive` | `--error`, `--destructive` |
| Compartment: investments | `--p-investments` 87% 0.048 210 / 40% 0.05 210 | `bg-compartment-investments` | `--investments` |
| Compartment: goals | `--p-goals` 91.5% 0.064 98 / 40% 0.05 98 | `bg-compartment-goals` | `--goals` |
| Compartment: debt | `--p-debt` 84% 0.045 270 / 40% 0.045 270 | `bg-compartment-debt` | `--debt` |
| Data: investments, goals, debt | `--d-investments` 52% 0.09 225, `--d-goals` 60% 0.115 78, `--d-debt` 50% 0.12 285; lighter at night | `bg-data-investments`, `bg-data-goals`, `bg-data-debt` | |
| Ink band (one statement band a page) | `--color-field`, `-field-ink`, `-field-muted`, `-field-rule`, `-field-accent` | `bg-[var(--color-field)]` | |

Measured contrast (WCAG, light / night): ink on paper 16.4 / 17.2; muted on paper 5.8 / 8.1; signal-ink on signal 5.4 / 7.5; gain on its tint 6.1 / 7.9; loss on its tint 5.2 / 7.3; error on its tint 6.3 / 6.1; field edge on surface 4.5 / 3.7; focus on paper 6.2 / 9.1.

Legacy names (`--color-accent`, `--color-seal*`, `--color-accent-hover`, `--color-success`, Tailwind `success`, `warning`, `info`) still resolve to Dose roles so unrebuilt pages work. **Do not use them in new work.**

Radii: `rounded-control` 10px (buttons, inputs, menu items), `rounded-card` 14px (cards, dialogs, menus), `rounded-pill`. Durations: `duration-micro` 120ms, `duration-short` 220ms, `duration-long` 420ms; easing `ease-dose` (`cubic-bezier(0.16, 1, 0.3, 1)`).

## Colour roles (the rule screens are reviewed against)

- **Signal green does three jobs only:** the primary action (one per screen region), the current nav item, the focus ring. Never a link colour, an icon tint, a badge, a chart series by default, a gain, or decoration.
- **Gain / loss** are for figures that moved. Always with ▲/▼, a sign and words for screen readers: use `<DeltaPill />`. Never colour alone; never green-signal for a gain.
- **Error** is for invalid input, failed requests and destructive actions. Always with an icon and the word "Error:": use `<FieldError />`. Loss is not error and error is not loss.
- **Compartment tints** say which part of the plan a thing belongs to (identity). Never a state, never a warning. Each has one stronger **data shade** (`bg-data-*`, at least 3:1 on a card) for that part’s bars and chart fills. Allocation uses five steps of the investments shade, then one neutral.
- Links are ink, underlined; the underline turns green on hover.

## Type

- **Display:** Schibsted Grotesk 700 (`font-display`), tracking -0.03em, sentence case. Page titles and section titles only.
- **Body:** Instrument Sans 400 and 500 (`font-body`, also the default `font-sans`). 16px body; labels and meta `text-sm`. `font-semibold`/`font-bold` render as 500: use `font-medium`.
- **Figures and money:** IBM Plex Mono 500 (`font-figure`, which also turns on `tnum` and `lnum`). Every rupee amount, quantity, percentage and date in a table or stat uses `font-figure`, at 14px (`text-sm`) or larger. Never in a heading, a tab or a button label.
- **₹:** each stack carries a Noto Sans subset of only ₹ (U+20B9) right after its first face, so ₹ never falls to a system font. Verified with Chrome `CSS.getPlatformFontsForNode`: ₹ in body text renders in Noto Sans; in `font-figure` and in a DeltaPill in IBM Plex Mono; in a heading in Schibsted Grotesk. Format money with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`.

## Components (in `src/components/ui`)

### Button

`<Button variant size loading asChild>`

| variant | look | use |
| --- | --- | --- |
| `default` | green moulded plastic: 1px rim, 3px under-rim, glint; sinks 3px on press (transform only) | the one primary action of a region |
| `secondary` | clear plastic, same mould | every other action that deserves a button |
| `outline` | hairline border on surface, neutral | toolbars, filters, dense rows |
| `ghost` | text only, neutral hover | icon buttons, menus, nav-like actions |
| `destructive` | clear plastic with `--error` text, error tint on hover | delete/remove. Copy is the screen's job: "Delete goal…" with an ellipsis when a confirm follows |
| `link` | ink text, underline turns green on hover | inline actions |

| size | height | notes |
| --- | --- | --- |
| `default` | 44px | app default |
| `sm` | 40px | a 44px hit area from `::after` |
| `lg` | 52px | landing and full-width form submits |
| `icon` | 44 × 44 | always give it an `aria-label` |

Disabled: `opacity .55`, `cursor: not-allowed` and the native `disabled` attribute (or `aria-disabled="true"` when it must stay focusable). **Loading:** `<Button loading>Saving…</Button>` sets `disabled` and `aria-busy`, and shows an inline spinner only once the request has run past 150ms; it spins only when motion is allowed. Not available with `asChild`. Never show success before the request resolves.

### DeltaPill

```tsx
<DeltaPill value={197.06} percent={175.98} />   // ▲ +₹197.06 (+175.98%) teal on teal tint
<DeltaPill value={-1250} />                      // ▼ −₹1,250.00 red-orange on its tint
<DeltaPill value={3.4} format="percent" />       // ▲ +3.40%
```

Props: `value` (required; sign decides direction, 0 shows a neutral "no change"), `percent?`, `format?: 'currency' | 'percent' | 'number'` (default currency, INR), `fractionDigits?` (default 2), plus span attributes. Renders an SVG arrow (aria-hidden), an sr-only "up"/"down", the sign (true minus) and the figure in IBM Plex Mono 500, 14px, tabular.

### FieldError and the field pattern

```tsx
<Label htmlFor="amount">Monthly amount</Label>
<Input id="amount" name="amount" inputMode="decimal" aria-invalid={!!error} aria-describedby={error ? 'amount-error' : 'amount-help'} />
{error ? <FieldError id="amount-error">{error}</FieldError> : <p id="amount-help" className="min-h-5 text-sm text-muted-foreground">Whole rupees, for example ₹500.</p>}
```

`FieldError` renders an alert icon, "Error:" and the message in `--error` (nothing when it has no children). Inputs with `aria-invalid="true"` get the error border automatically. shadcn `FormMessage` already uses `FieldError`. Messages say what broke and what to do; on a failed submit, focus the first invalid field.

### AIDisclosure

`<AIDisclosure />` renders the fixed line "Summary written by AI. Educational, not financial advice." Place it directly below every AI-written surface (market summary, AI answers, AI notes). Never reword it; `className` only for colour on the ink band.

### Other primitives

Input, Select trigger and Textarea: 44px (textarea 96px min), 16px text on mobile, a constant 1px field-edge border, inset focus outline. Tabs triggers 44px. Switch and Checkbox carry 44px hit areas. Dropdown and Select items are at least 40px tall. Dialog and Sheet close buttons are 44 × 44. Badges are neutral by default (`gain`/`loss` variants exist); a badge is never signal green. Cards: `rounded-card border bg-card`, no shadow.

### Material classes (in `src/index.css`)

`dose-plastic` (+ `--investments`, `--goals`, `--debt`) for a tinted tray or chip, `dose-label` and `dose-label__stub` for a pharmacy label (mono, tear-off stub), `dose-stamp` for a confirmation stamp (the green double ring, rotated 2deg) naming the time, e.g. "Plan saved at 14:32". Use the stamp only after a real save resolved. Inside the app keep them flat: a `dose-label` takes `shadow-none border` there (its lifted shadow is for the landing), and never put a `dose-plastic` inside a card, except the 40px `PartIcon` chip beside a card’s heading. A page may lead with one tray, such as the dashboard’s next step.

## Shared app components

- `InstrumentSearch` (`src/components/investments`): the only way to pick a stock, ETF or fund. A labelled combobox; results show a name, a type and a plain exchange name. Never show a stored code (`.NS`, `MF:`, `OWN:`): use `symbolLine` or `holdingLabel` from `src/lib/symbols.ts`.
- `GoalQuestionCard` (`src/components/goals`): one question at a time on a flat card, answers as secondary buttons, "Not now" and "Don’t ask again" below a rule. Focus moves to the next question after an answer. A button that changes a goal says what it changes.
- Form dialogs: `<DialogContent sections>` with `DialogBody` and `DialogFooter`. Only the body scrolls, so the main button is always visible. Every button pair goes through `DialogFooter` or `AlertDialogFooter`: Cancel (secondary) first, the main action last. On phones they share the row; dialogs keep a 16px margin.
- Button placement: a page header holds one main action, full width on phones and natural width from `sm`. Saves in forms sit on the right from `sm`. Row actions (edit, remove) live in one options menu, never as loose icons.
- `MarketsCard` (`src/components/dashboard`): one card below the person’s own money, with the last close (`MarketView`) and the briefing (`MarketNewsPanel`) as tabs. The last close appears only once figures exist, and always names the day and the source. Sector bars run left or right of zero and repeat what the `DeltaPill` says, so they are hidden from screen readers.
- `NextStepCard` (`src/components/dashboard`): at most one prompt, chosen by `src/lib/nextStep.ts` from the person’s own figures: a payment due within five days, then the open goal question, then the debt with the highest rate. Absent when there is nothing to say.
- `AmountField` (`src/components/ui`): a number to type or slide. The page always holds the last usable value, so results never go blank while someone types.
- `StockInsightsDialog` (`src/components/investments`): opened from the holding’s options menu, only for NSE stocks. One fact per ruled row; a row without data is left out, never shown as zero. When figures are missing or cannot be trusted, one plain sentence says why.
- `ConfirmRemoveDialog` (`src/components`): asks before an investment, debt or goal is removed. Names the item, offers "Keep it", and stays open if removing fails.
- History entries: a plain title, then a bulleted list of that day's changes. Never show internal action names or raw data.

## Shell (do not rebuild in screens)

- `Header` (`src/styles/header.css`, `useHeaderPieces.ts`): three pieces of clear glass, 64px tall in all, lined up with the page column. **Brand**; **pages** (signed in: Dashboard, the three plan parts in their own tints with shared walls, Calculators, Reports; from 768 to 1279px the last two sit behind More; signed out: Features, About, Contact); **account** (alerts, theme, avatar menu with Profile, Settings, History and Sign out; or Sign in and Get started). From `md` the pieces dock together past 96px of scroll and part again below 40px. The fill slides to the current page over 420ms, and an ink line marks it, so the tint still only says which part. Over an `.lp-band` the glass turns dark. Get started turns green once the page’s own `data-main-action` has scrolled away. All header text is ink, never muted, because the glass is clear. Skip link to `#main-content`: every page’s `<main>` keeps `id="main-content"`.
- `BottomNav` (signed in, below `md`): Home, Invest, Goals, Debt, More (Calculators, Reports, History, Profile, Settings and the theme in a sheet); each tab at least 56px tall and 44px wide; the current tab is marked by the signal. It adds its own height to the end of every page, so pages need no bottom padding for it.
- `Footer`: colophon; links are 36px rows on touch and 28px for a mouse, so it stays short. There is no search: every page is one step away in the menu.
- `PageTransition`: arrival only, opacity plus a 6px rise over 220ms, a plain fade under reduced motion.

## Flat app rule

Everything behind sign-in is flat: **no** fibre grain (`feTurbulence`), **no** `backdrop-filter` except the header’s three pieces, **no** blurred glows or pooled light, **no** 3D tilt or perspective, no gradients beyond the plastic glint on buttons and trays. Elevation is a hairline or a surface step. Grain, window light and the tilted compartments live only on the landing's first screen, and only on devices that pass the reduced-data check (`prefers-reduced-motion`, `prefers-reduced-data`, Save-Data and `navigator.deviceMemory <= 4` all get the flat, still version).

## Targets (Fitts)

Every interactive control is at least 44 × 44 CSS px: buttons, links in nav and lists, icon buttons, tabs, menu triggers, switches and checkboxes (hit areas may come from `::after`), table row actions. Short text links in lists take `min-h-11 min-w-11`. An inline link inside a sentence is the one exception. On phones, inputs use 16px text so iOS does not zoom.

## Motion

- Animate `transform` and `opacity` only. Never `transition-all`, never width, height, top or left (framer-motion: `x`, `y`, `scale`, `opacity`; no `height: 'auto'`).
- Durations: 120ms (press, tick, colour), 220ms (hover, menu, tooltip, tab), 420ms (dialog, drawer, disclosure). Arrivals ease out; exits at 60 to 75% of the enter.
- Press: plastic sinks 3px; other controls 1px. Focus rings appear instantly, never animate.
- Every animation has a `prefers-reduced-motion` path (`motion-safe:`, `useReducedMotion()`); content is visible without it. No loops other than the spinner; no parallax, bounce or pulsing dots.
- Allowed where the screen already has the behaviour: skeleton cross-fading to content, `scaleX` progress bars, one 120ms shake on a failed submit (never under reduced motion), the label stamp landing on a real save.

### Moments (the only motion beyond the rules above)

- **Money map** (`src/components/landing/MoneyMap.tsx`, home page): assembles once, shows each part once, then rests. Choosing a part changes the label. In the pinned run it goes from separate parts to one joined plan.
- **Globe** (`src/components/landing/MarketGlobe.tsx`, home page, capable devices only): its own file, fetched when on screen. Fills its column and keeps turning, once in 48 seconds, with a pause button; drag to spin it. Nothing is drawn while it is off screen. The one 3D object and the one loop.
- **Theme change** (`ThemeToggle`): the new theme opens in a circle from the switch, 520ms.
- **Figures** (`AnimatedFigure`): net position counts up once per visit, over 700ms, then only from the old value to a new one. A figure that answers something the person just changed (calculators, the debt plan) moves in 300ms or less. All end on the exact formatted value.
- **Bars** (`dose-fill` in `src/index.css`): tracks fill once on arrival, 700ms. Chart lines may move to new values in 300ms or less.
- **Reordering**: holdings and debts slide to their new places over 300ms.
- **Goal reached**: the amount added lifts off the bar, the row comes into view, and the `dose-stamp` lands in place of the Add box. After that it is simply there.

Behind sign-in nothing loops or tilts, and only the header is glass. The globe’s pause symbol is the one other place for glass: a clear circle that shows only while it is pointed at, focused or just pressed. All of it is still under reduced motion.

## Every data region has four states

1. **Loading:** a skeleton in the shape of the content (`bg-muted` bars), cross-fading to it.
2. **Empty:** what belongs here, why it matters, one action (a `dose-plastic` tray suits it).
3. **Error:** what broke, what to do, a retry; with an icon and "Error:", never colour alone.
4. **Full.**

Draw the states the code has logic for; list the ones it lacks in your hand-back, never invent them.

## Wiring rule

Keep every link, route, form field `name`/`id`, handler, query key, data call and `aria-*` attribute. Edit markup and classes in the component that owns them. Never move logic, rename props or delete a component tree. **Never reword disclaimers, terms, consent text or the "educational, not financial advice" lines.** Never invent a figure, testimonial or count; sample data reads as a sample.

## Copy

Sentence case everywhere, no tracked capitals or eyebrows, curly quotes and apostrophes, a real ellipsis, no em or en dashes in copy. Buttons say the verb ("Add a goal", "Save plan").

## Do not touch (foundation team only)

`src/tokens.css`, `src/base.css`, `src/index.css`, `tailwind.config.ts`, `index.html`, `src/components/ui/*`, `src/components/layout/*`, `src/components/Brand.tsx`, `src/components/ThemeToggle.tsx`, `src/components/PageTransition.tsx`, `src/contexts/ThemeContext.tsx` (and the other contexts), `src/hooks/*`, `src/services/*`, `src/integrations/supabase/*` and `supabase/`, `tests/`, `src/App.tsx`. `src/styles/landing.css` and `src/styles/pages.css` are shared by several screens: prefer Tailwind classes in your own TSX; if a screen needs its own CSS, add `src/styles/<screen>.css`.

## Checks before handing back

- `npx tsc --noEmit -p tsconfig.app.json`
- `npm run lint` (0 errors)
- `npm run test:regression`
- `npm run build`
- `NODE_PATH="$(npm root -g)" node ~/.claude/skills/hallmark/scripts/sloplint.mjs <your files> --genre editorial --scope app` (public pages: drop `--scope app`; add `--render --url http://localhost:5174/<route>` with the dev server running): 0 FAIL, every REFLEX fixed or justified.
- Look at your screen at 375 and 1280 in light and night.
