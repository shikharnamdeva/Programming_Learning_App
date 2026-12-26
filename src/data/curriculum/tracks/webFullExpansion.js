/**
 * HTML & CSS Complete Curriculum Expansion — Brings HTML & CSS to 5 Published Units / 10 Published Levels (100 unique questions)
 * Original educational content grounded in MDN Web Docs & W3C WCAG 2.2 specifications.
 */

export const WEB_FULL_EXPANSION_LEVELS = [
  // Unit 1 (Beginner) — Level 2: Media, Tables, Links, Meta & SEO
  {
    id: 'web_level_01_media',
    unitId: 'web_unit_01',
    languageId: 'html-css',
    unitOrder: 2,
    stage: 'beginner',
    status: 'published',
    title: 'HTML5 Media, Tables, External Links & Document Metadata',
    subtitle: 'Responsive <picture>/srcset, accessible <table> headers (scope), rel="noopener noreferrer", and SEO meta tags',
    topic: 'Complete HTML5 Semantics & SEO',
    subtopics: ['srcset & loading="lazy"', 'Accessible <table> / <th>', 'rel="noopener noreferrer"', 'Open Graph & Viewport Meta'],
    estimatedMinutes: 15,
    references: ['https://developer.mozilla.org/en-US/docs/Web/HTML/Element/table', 'https://developer.mozilla.org/en-US/docs/Learn/HTML/Multimedia_and_embedding/Responsive_images'],
    objectives: [
      'Author accessible data tables using `<thead>`, `<tbody>`, `<th scope="col">`, and `<caption>`.',
      'Secure external `target="_blank"` links and optimize images with `loading="lazy"`, `alt`, and intrinsic dimensions.',
    ],
    concepts: [
      {
        heading: 'Responsive Images, Security & Accessible Tables',
        body: 'Always include `<meta name="viewport" content="width=device-width, initial-scale=1.0">` so mobile browsers match CSS pixels properly. Provide meaningful `alt` text on informative images (`alt=""` on purely decorative images) and explicit `width`/`height` to prevent Cumulative Layout Shift (CLS).',
        code: `<a href="https://developer.mozilla.org" target="_blank" rel="noopener noreferrer">MDN Docs</a>
<img src="banner.webp" alt="CodeQuest Arena" width="800" height="450" loading="lazy" />`,
      },
    ],
    realWorldApplication: 'High-ranking SaaS marketing pages and accessible government portals rely on semantic tables, viewport meta tags, and lazy-loaded responsive images.',
    questions: [
      { id: 'web_med_q01', type: 'mcq', difficulty: 'easy', prompt: 'Which `<meta>` tag ensures mobile browsers render at device width instead of zooming out a 980px desktop canvas?', options: ['<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1.0">', '<meta http-equiv="refresh">', '<meta name="author">'], correctIndex: 1, hint: 'Contains `width=device-width`.', explanation: 'The viewport meta tag aligns CSS layout width with the mobile screen width.' },
      { id: 'web_med_q02', type: 'mcq', difficulty: 'easy', prompt: 'What `alt` attribute should a purely decorative background divider image use for screen-reader accessibility?', options: ['alt="image"', 'alt="" (empty alt string so screen readers skip it)', 'Omit the `alt` attribute completely', 'alt="decorative_divider_final.png"'], correctIndex: 1, hint: 'Empty `alt=""` hides decorative images from assistive tech.', explanation: 'Omitting `alt` makes screen readers read the raw filename; `alt=""` marks it decorative.' },
      { id: 'web_med_q03', type: 'true_false', difficulty: 'easy', prompt: 'Adding `rel="noopener noreferrer"` to external `target="_blank"` links protects against reverse-tabnabbing and unnecessary referrer leakage.', correctBoolean: true, hint: 'Standard web security practice on external links.', explanation: 'True! `noopener` prevents `window.opener` hijacking and `noreferrer` omits the `Referer` header.' },
      { id: 'web_med_q04', type: 'fill_blank', difficulty: 'easy', prompt: 'Which HTML `<img>` attribute defers offscreen image downloads natively until the user scrolls near them? `loading="____"`', acceptedAnswers: ['lazy'], caseInsensitive: false, hint: 'Opposite of `eager`.', explanation: '`loading="lazy"` reduces initial mobile bandwidth and speeds up LCP.' },
      { id: 'web_med_q05', type: 'mcq', difficulty: 'medium', prompt: 'Which HTML element defines the heading cell of a table column for screen readers?', options: ['<td>', '<th scope="col">', '<header>', '<col-title>'], correctIndex: 1, hint: 'Combine `<th>` with `scope`.', explanation: '`<th scope="col">` programmatically associates column headers with cells.' },
      { id: 'web_med_q06', type: 'mcq', difficulty: 'medium', prompt: 'Why should HTML heading levels follow sequential hierarchy (`<h1>` → `<h2>` → `<h3>`) rather than skipping from `<h1>` to `<h5>` just for smaller font size?', options: ['Screen-reader users navigate page outlines by heading levels; style size via CSS instead', 'Browsers crash on `<h5>`', 'Google blocks CSS', 'Only one `<h2>` is allowed'], correctIndex: 0, hint: 'Separate document semantics from visual typography.', explanation: 'Headings describe outline structure; use CSS classes to pick font sizes.' },
      { id: 'web_med_q07', type: 'find_error', difficulty: 'easy', prompt: 'Identify the accessibility flaw on this clickable action element:', codeSnippet: `<div onclick="submitQuiz()">Submit</div>`, options: ['A `<div>` is not keyboard-focusable (`Tab`/`Enter`/`Space`) or announced as a button — use `<button type="button">`!', '`onclick` cannot call functions', 'Text must be uppercase', 'Missing `id`'], correctIndex: 0, hint: 'Native `<button>` provides keyboard + screen-reader semantics free!', explanation: 'Always use `<button>` for interactive actions instead of `<div onclick>`.' },
      { id: 'web_med_q08', type: 'mcq', difficulty: 'easy', prompt: 'Which element provides an accessible caption directly attached to a `<table>`?', options: ['<label>', '<caption>', '<summary>', '<legend>'], correctIndex: 1, hint: 'First child inside `<table>`.', explanation: '`<caption>` gives a table an accessible name announced by screen readers.' },
      { id: 'web_med_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange an accessible table header structure:', blocks: [{ id: 'b1', code: '<table>' }, { id: 'b2', code: '  <caption>Top Coders</caption>' }, { id: 'b3', code: '  <thead><tr><th scope="col">Rank</th></tr></thead>' }, { id: 'b4', code: '</table>' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Open `<table>`, `<caption>`, `<thead>`, close.', explanation: 'Valid semantic accessible table header.' },
      { id: 'web_med_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the security attribute on an external blank-target link:', codeSnippet: `<a href="https://mdn.dev" target="_blank" rel="open">Docs</a>`, acceptedFixes: ['<a href="https://mdn.dev" target="_blank" rel="noopener noreferrer">Docs</a>'], hint: 'Use `rel="noopener noreferrer"`.', explanation: 'Prevents `window.opener` access and referrer leakage.' },
    ],
  },

  // Unit 2 (Intermediate) — Level 2: Pseudo-Classes, Form Focus & Visual Hierarchy
  {
    id: 'web_level_02_states',
    unitId: 'web_unit_02',
    languageId: 'html-css',
    unitOrder: 2,
    stage: 'intermediate',
    status: 'published',
    title: 'Pseudo-Classes, :focus-visible, Color Contrast & Layering',
    subtitle: ':focus-visible keyboard rings, stacking contexts (z-index), WCAG AA contrast, and dark-mode color-scheme',
    topic: 'Interactive States & Visual Contrast',
    subtopics: [':focus-visible vs :focus', 'Stacking Contexts & z-index', 'WCAG AA Contrast (4.5:1)', 'color-scheme: dark'],
    estimatedMinutes: 18,
    references: ['https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible', 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html'],
    objectives: [
      'Preserve crisp keyboard navigation outlines with `:focus-visible` (never remove outlines with `outline: none` without a replacement!).',
      'Debug `z-index` issues by identifying properties (`transform`, `opacity < 1`, `position: fixed`) that create new stacking contexts.',
    ],
    concepts: [
      {
        heading: '`:focus-visible`, WCAG Contrast & Stacking Contexts',
        body: 'WCAG AA requires at least **4.5:1** contrast for normal body text (`3:1` for large headings and UI icons). Use `:focus-visible` so keyboard Tab users always get a clear focus ring while mouse clicks stay clean. And remember: `z-index: 9999` only competes inside its OWN stacking context!',
        code: `button:focus-visible {
  outline: 2px solid #22d3ee;
  outline-offset: 2px;
}`,
      },
    ],
    realWorldApplication: 'Accessible enterprise dashboards and design-system libraries (Radix UI, Tailwind UI) standardize `:focus-visible` rings and WCAG AA token pairs.',
    questions: [
      { id: 'web_st_q01', type: 'mcq', difficulty: 'easy', prompt: 'What minimum color-contrast ratio does WCAG 2.2 AA require for normal-sized body text against its background?', options: ['2:1', '4.5:1', '10:1', '1.2:1'], correctIndex: 1, hint: '3:1 applies to large text; normal text requires higher.', explanation: 'WCAG AA mandates 4.5:1 for normal text and 3:1 for large text.' },
      { id: 'web_st_q02', type: 'mcq', difficulty: 'medium', prompt: 'Why is `:focus-visible` generally preferred over `:focus` for styling keyboard focus rings?', options: ['It shows prominent focus rings for keyboard navigation while avoiding noisy rings after pointer mouse clicks', 'It disables keyboard navigation', 'It only works in Safari', 'It hides buttons'], correctIndex: 0, hint: 'Improves accessibility AND visual polish simultaneously.', explanation: '`:focus-visible` applies heuristics matching user input modality.' },
      { id: 'web_st_q03', type: 'true_false', difficulty: 'easy', prompt: 'Setting `outline: none;` globally on all interactive buttons without providing an alternative focus indicator breaks keyboard accessibility.', correctBoolean: true, hint: 'Keyboard users lose track of where focus currently is!', explanation: 'True! Always keep or replace focus indicators with clear visible styles.' },
      { id: 'web_st_q04', type: 'fill_blank', difficulty: 'easy', prompt: 'Which CSS property tells browsers to render native scrollbars and form controls in dark mode automatically? `____: dark;`', acceptedAnswers: ['color-scheme'], caseInsensitive: false, hint: 'Two hyphenated words starting with `color`.', explanation: '`color-scheme: dark;` themes native inputs, date pickers, and scrollbars.' },
      { id: 'web_st_q05', type: 'mcq', difficulty: 'medium', prompt: 'Which CSS property creates a brand new **stacking context** (trapping child `z-index` values inside it)?', options: ['color: white', 'transform: translateZ(0) (or isolation: isolate)', 'font-weight: bold', 'text-align: center'], correctIndex: 1, hint: '`isolation: isolate` is designed specifically for clean stacking contexts!', explanation: '`transform`, `opacity < 1`, `filter`, and `isolation: isolate` create new stacking contexts.' },
      { id: 'web_st_q06', type: 'mcq', difficulty: 'medium', prompt: 'Which CSS pseudo-class styles a parent card only when it contains a focused child input?', options: [':parent', ':focus-within', ':child-focus', ':active'], correctIndex: 1, hint: 'Name ends with `-within`.', explanation: '`:focus-within` matches any ancestor whose subtree currently holds focus.' },
      { id: 'web_st_q07', type: 'find_error', difficulty: 'medium', prompt: 'Why does `z-index: 999;` appear to do nothing on a plain `<div>`?', codeSnippet: `.modal { z-index: 999; } /* position defaults to static! */`, options: ['`z-index` only applies to positioned elements (`relative`, `absolute`, `fixed`, `sticky`) or Flex/Grid children — not `position: static`!', '`999` is too large', 'Missing `px` unit', 'Modals must use `<table>`'], correctIndex: 0, hint: 'Add `position: relative` or `position: fixed`.', explanation: 'On normal-flow `position: static` boxes, `z-index` is ignored.' },
      { id: 'web_st_q08', type: 'mcq', difficulty: 'easy', prompt: 'Which CSS selector styles the placeholder hint text inside an `<input>`?', options: ['::placeholder', ':hint', '::text', ':empty'], correctIndex: 0, hint: 'Double-colon pseudo-element.', explanation: '`input::placeholder` customizes placeholder typography/color.' },
      { id: 'web_st_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange a clean accessible `:focus-visible` outline rule:', blocks: [{ id: 'b1', code: 'button:focus-visible {' }, { id: 'b2', code: '  outline: 2px solid #7c3aed;' }, { id: 'b3', code: '  outline-offset: 2px;' }, { id: 'b4', code: '}' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Selector, outline, offset, close.', explanation: 'Provides crisp keyboard focus offset cleanly from the button border.' },
      { id: 'web_st_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the stacking-context isolation property spelling:', codeSnippet: `isolate: isolation;`, acceptedFixes: ['isolation: isolate;'], hint: 'Property name is `isolation`, value is `isolate`.', explanation: '`isolation: isolate;` establishes a clean stacking context with zero visual side effects.' },
    ],
  },

  // Unit 3 (Intermediate) — Level 2: Positioning, Sticky Headers & Overflow
  {
    id: 'web_level_03_sticky',
    unitId: 'web_unit_03',
    languageId: 'html-css',
    unitOrder: 2,
    stage: 'intermediate',
    status: 'published',
    title: 'Sticky Headers, Aspect Ratio, Scroll Snap & Overflow Hygiene',
    subtitle: 'position: sticky pitfalls, overflow: clip vs hidden, object-fit: cover, and CSS scroll-padding-top',
    topic: 'Practical Web Layout Engineering',
    subtopics: ['position: sticky & overflow', 'overflow: clip vs hidden', 'object-fit: cover', 'scroll-padding-top'],
    estimatedMinutes: 17,
    references: ['https://developer.mozilla.org/en-US/docs/Web/CSS/position#sticky'],
    objectives: [
      'Prevent `overflow: hidden` ancestors from breaking `position: sticky` headers by preferring `overflow: clip`.',
      'Crop profile avatars and video thumbnails cleanly without distortion using `object-fit: cover`.',
    ],
    concepts: [
      {
        heading: 'Why `position: sticky` Sometimes Stops Working',
        body: 'If an ancestor wrapper has `overflow: hidden`, `auto`, or `scroll`, `position: sticky` attaches to THAT box rather than the viewport! Modern CSS solves this with `overflow-x: clip`, which prevents horizontal page overflow WITHOUT breaking sticky sidebars or headers.',
        code: `header.top-nav {
  position: sticky;
  top: 0;
  z-index: 20;
}`,
      },
    ],
    realWorldApplication: 'Sticky navigation bars, floating table-of-contents sidebars, and crisp circular avatar crops (`object-fit: cover`) rely on these layout techniques.',
    questions: [
      { id: 'web_stk_q01', type: 'mcq', difficulty: 'medium', prompt: 'Which CSS declaration keeps an image filling a square avatar box cleanly without stretching or squashing?', options: ['object-fit: fill', 'object-fit: cover', 'image-stretch: none', 'background: stretch'], correctIndex: 1, hint: 'Crops excess edges proportionally while filling 100% of the frame.', explanation: '`object-fit: cover` maintains aspect ratio and fills the frame cleanly.' },
      { id: 'web_stk_q02', type: 'mcq', difficulty: 'medium', prompt: 'Why does `overflow-x: clip` work better than `overflow-x: hidden` on a layout wrapper containing a `position: sticky` sidebar?', options: ['`overflow: clip` prevents visual horizontal overflow without creating a scroll container, keeping `position: sticky` working!', '`clip` makes fonts sharper', '`hidden` disables Flexbox', 'They are identical'], correctIndex: 0, hint: 'Sticky breaks inside `overflow: hidden` ancestors!', explanation: '`overflow-x: clip` clips overflowing paint without converting the box into a scroll container.' },
      { id: 'web_stk_q03', type: 'true_false', difficulty: 'easy', prompt: 'A `position: sticky` element must specify at least one inset offset (`top`, `right`, `bottom`, or `left`) to activate sticking behavior.', correctBoolean: true, hint: 'Commonly `top: 0;`.', explanation: 'True! Without an offset like `top: 0`, sticky behaves like `relative`.' },
      { id: 'web_stk_q04', type: 'fill_blank', difficulty: 'easy', prompt: 'Which property keeps in-page anchor jumps (`#section`) from hiding underneath a 64px sticky navbar? `____: 64px;`', acceptedAnswers: ['scroll-padding-top', 'scroll-margin-top'], caseInsensitive: false, hint: 'Starts with `scroll-padding-` or `scroll-margin-`.', explanation: '`scroll-padding-top` (on `html`) offsets anchor scrolling cleanly below sticky headers.' },
      { id: 'web_stk_q05', type: 'mcq', difficulty: 'easy', prompt: 'Which CSS property stops a long URL or token inside a code card from forcing horizontal page scrolling?', options: ['overflow-x: auto (on `<pre>`) or overflow-wrap: anywhere', 'font-style: italic', 'display: inline', 'float: left'], correctIndex: 0, hint: 'Let `<pre>` scroll internally instead of widening the page.', explanation: 'Internal `<pre>` scrollbars and `overflow-wrap` protect mobile viewport width.' },
      { id: 'web_stk_q06', type: 'mcq', difficulty: 'easy', prompt: 'What does `aspect-ratio: 1 / 1;` enforce on a profile picture container?', options: ['Forces height to match width in a crisp square ratio', 'Sets opacity to 1', 'Doubles image resolution', 'Rotates 90°'], correctIndex: 0, hint: 'Works for `16 / 9` video embeds too!', explanation: '`aspect-ratio` computes height automatically from width without layout shift.' },
      { id: 'web_stk_q07', type: 'find_error', difficulty: 'easy', prompt: 'Why is this circular avatar squished into an oval on wide photos?', codeSnippet: `<img src="wide.jpg" class="w-20 h-20 rounded-full" />`, options: ['Missing `object-fit: cover` (`object-cover` in Tailwind), so the wide image distorts into the 1:1 square', 'Missing `border`', 'PNG is required', 'Wrong `alt`'], correctIndex: 0, hint: 'Add `object-cover`!', explanation: '`object-cover` crops proportionally rather than stretching.' },
      { id: 'web_stk_q08', type: 'mcq', difficulty: 'medium', prompt: 'In modern CSS, which dynamic viewport unit avoids mobile browser address-bar height jumps?', options: ['100vh', '100dvh', '100px', '100em'], correctIndex: 1, hint: '`d` stands for dynamic.', explanation: '`100dvh` adapts dynamically as mobile Safari/Chrome chrome expands or collapses.' },
      { id: 'web_stk_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange rules for a crisp circular avatar image:', blocks: [{ id: 'b1', code: '.avatar-img {' }, { id: 'b2', code: '  aspect-ratio: 1 / 1;' }, { id: 'b3', code: '  object-fit: cover; border-radius: 9999px;' }, { id: 'b4', code: '}' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Selector, square ratio, cover crop + full radius, close.', explanation: 'Guarantees crisp circular framing regardless of source dimensions.' },
      { id: 'web_stk_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the sticky header offset so it pins cleanly to the top edge of the viewport:', codeSnippet: `.nav { position: sticky; /* missing top inset! */ }`, acceptedFixes: ['.nav { position: sticky; top: 0; }'], hint: 'Add `top: 0;`.', explanation: '`top: 0;` activates sticky pinning at the top edge.' },
    ],
  },

  // Unit 5 (Advanced — now PUBLISHED!) — Subgrid, View Transitions & Design Systems
  {
    id: 'web_level_05_subgrid',
    unitId: 'web_unit_05',
    languageId: 'html-css',
    unitOrder: 1,
    stage: 'advanced',
    status: 'published',
    isUnitAssessment: true,
    title: 'CSS Subgrid, @layer Cascade, View Transitions & Design Systems',
    subtitle: 'Aligning nested card rows with subgrid, CSS @layer architecture, View Transitions API, and RTL logical properties',
    topic: 'Modern CSS Design Systems',
    subtopics: ['grid-template-rows: subgrid', '@layer Cascade Control', 'Logical Properties (margin-inline)', 'Design Tokens & Accessibility'],
    estimatedMinutes: 22,
    references: ['https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout/Subgrid', 'https://developer.mozilla.org/en-US/docs/Web/CSS/@layer'],
    objectives: [
      'Align headings, descriptions, and footer CTA buttons across sibling cards using CSS `subgrid`.',
      'Replace directional `margin-left`/`padding-right` with internationalization-friendly logical properties (`margin-inline-start`).',
      'Control stylesheet priority cleanly across reset, components, and utilities using `@layer`.',
    ],
    concepts: [
      {
        heading: 'CSS `subgrid`, `@layer` & Logical Properties',
        body: 'In multi-card grids, mismatched paragraph lengths normally misalign sibling footer buttons! Declaring `grid-template-rows: subgrid;` on a card spanning multiple parent tracks lets titles, bodies, and action buttons align horizontally across the entire row. `@layer base, components, utilities;` eliminates `!important` wars.',
        code: `@layer base, components, utilities;
@layer components {
  .card {
    padding-inline: 1.25rem;
    padding-block: 1rem;
  }
}`,
      },
    ],
    realWorldApplication: 'Tailwind v4, Shopify Polaris, and Stripe dashboards rely on `@layer`, logical spacing properties, and `subgrid` alignment.',
    questions: [
      { id: 'web_sub_q01', type: 'mcq', difficulty: 'medium', prompt: 'What problem does CSS `grid-template-rows: subgrid;` solve inside a row of cards?', options: ['Adds drop shadows', 'Allows nested card children (title, body, footer CTA) to align onto the parent grid’s exact shared row tracks across sibling cards', 'Encrypts HTML', 'Replaces Flexbox entirely'], correctIndex: 1, hint: 'Perfect horizontal baseline alignment across sibling cards of varying text length!', explanation: '`subgrid` shares parent grid tracks with nested child elements.' },
      { id: 'web_sub_q02', type: 'mcq', difficulty: 'medium', prompt: 'In `@layer reset, base, utilities;`, which unlayered normal CSS rule wins specificity ties against layered rules?', options: ['`@layer reset` always wins', 'Normal (unlayered) CSS overrides ALL `@layer` blocks regardless of selector specificity!', '`@layer utilities` beats unlayered', 'Order has no effect'], correctIndex: 1, hint: 'Wait — that’s why design systems wrap resets AND utilities cleanly inside `@layer`!', explanation: 'Unlayered rules sit above all declared cascade layers for non-`!important` declarations.' },
      { id: 'web_sub_q03', type: 'true_false', difficulty: 'easy', prompt: 'CSS logical properties like `margin-inline-start` and `padding-block` automatically adapt when a document switches between LTR (English) and RTL (Arabic/Hebrew) writing directions.', correctBoolean: true, hint: 'Replaces hardcoded left/right physical directions.', explanation: 'True! Logical properties follow the inline/block flow axes automatically.' },
      { id: 'web_sub_q04', type: 'fill_blank', difficulty: 'easy', prompt: 'Which CSS logical shorthand sets both left AND right padding simultaneously (in horizontal writing modes)? `____: 1rem;`', acceptedAnswers: ['padding-inline'], caseInsensitive: false, hint: 'Horizontal axis is `inline`; vertical is `block`.', explanation: '`padding-inline` maps to inline-start and inline-end padding.' },
      { id: 'web_sub_q05', type: 'mcq', difficulty: 'medium', prompt: 'Which browser API enables smooth cross-fade / shared-element transitions between DOM states or SPA route navigations?', options: ['document.startViewTransition()', 'window.print()', 'localStorage.animate()', 'navigator.vibrate()'], correctIndex: 0, hint: 'Standard progressive enhancement API.', explanation: 'The View Transitions API captures old/new DOM snapshots and animates smoothly on the compositor.' },
      { id: 'web_sub_q06', type: 'multiple_select', difficulty: 'medium', prompt: 'Which properties are core pillars of an accessible, maintainable CSS design system?', options: ['Semantic `:root` custom property tokens (`--color-surface`)', 'Consistent spacing and fluid `clamp()` typography scales', 'Hardcoding `!important` on every utility class', 'Honoring `prefers-reduced-motion` and `prefers-color-scheme`'], correctIndices: [0, 1, 3], hint: 'Avoid `!important` sprawl via `@layer` and clear specificity.', explanation: 'Semantic tokens, fluid scales, and OS accessibility queries keep UI systems maintainable.' },
      { id: 'web_sub_q07', type: 'find_error', difficulty: 'medium', prompt: 'Why does `margin-left: 12px` break visual symmetry on RTL (`dir="rtl"`) layouts?', codeSnippet: `.icon { margin-left: 12px; }`, options: ['`margin-left` is a physical direction; replace with logical `margin-inline-start: 12px` so it flips automatically in RTL!', 'Icons cannot have margins', 'Units must be `em`', 'Syntax error'], correctIndex: 0, hint: 'Switch physical `left`/`right` to logical `inline-start`/`inline-end`.', explanation: 'Logical properties mirror layouts automatically for RTL languages.' },
      { id: 'web_sub_q08', type: 'mcq', difficulty: 'easy', prompt: 'In Tailwind CSS, which class corresponds to `padding-inline: 1rem` (`16px` left & right)?', options: ['py-4', 'px-4', 'pt-4', 'm-4'], correctIndex: 1, hint: '`x` = horizontal inline axis.', explanation: '`px-4` applies `1rem` horizontal (`padding-inline`) padding.' },
      { id: 'web_sub_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange the cascade layer order from lowest priority (`reset`) to highest (`utilities`):', blocks: [{ id: 'b1', code: '@layer reset, base, components, utilities;' }, { id: 'b2', code: '@layer reset { * { box-sizing: border-box; } }' }, { id: 'b3', code: '@layer utilities { .hidden { display: none; } }' }], correctOrder: ['b1', 'b2', 'b3'], hint: 'Declare layer order first, then lower layers, then higher utilities.', explanation: 'Establishes predictable cascade ordering without `!important`.' },
      { id: 'web_sub_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the physical vertical margin shorthand to its logical CSS block equivalent:', codeSnippet: `margin-top-bottom: 1rem;`, acceptedFixes: ['margin-block: 1rem;'], hint: 'Vertical axis shorthand is `margin-block`.', explanation: '`margin-block: 1rem;` sets both block-start and block-end margins cleanly.' },
    ],
  },
];
