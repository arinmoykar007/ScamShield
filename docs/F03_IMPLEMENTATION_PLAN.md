# F03 implementation plan

## Scope and decisions

The owner approved the sequence below. F03.1 prepares documentation only. File names, APIs, tool choices and checkpoints are proposals for separate implementation approval. Phase A (F03.1–F03.5) is complete and approved. The temporary foundation showcase replaces the starter interface. F03.6 through F03.8 are complete and approved. Phase B is complete. F03.9 through F03.11 are complete and approved. Phase C is complete. F03.12 through F03.15 are complete and approved. Phase D is complete. F03.16–F03.18 received final approval. F03 is complete with 18/18 tasks (100%) and all six phases A–F approved. The [final audit](F03_FINAL_AUDIT.md) assigns open checks to production phases. F04 is ready to start and has not begun. F03 builds reusable presentation and interaction patterns. The application shell starts in F04 and feature pages follow later.

Use the [design index](design-system/README.md), [JSON reference](design-system/DESIGN_TOKENS.json), [component guide](design-system/COMPONENT_DIMENSIONS.md) and [verification log](design-system/VERIFICATION.md) together. Board IDs below refer to the [original Figma design](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1). This plan uses local evidence. The protected JSON flag `approvedForImplementation` remains false. See the [progress log](DEVELOPMENT_PROGRESS.md) for the approved foundation scope and browser evidence.

## Approved sequence and acceptance criteria

Read each row with the common technical, visual and accessibility checks below. A task is ready for review when its deliverables exist, its required checks pass and evidence and exceptions are recorded. A deferred integration stays open against its named later task. Never record a deferred check as passed. Larger families may be split into separately approved batches without changing these IDs.

### Phase A — Design System Foundation

| Approved task | Objective and deliverable | Prerequisites and references | Acceptance checks and exclusions |
| --- | --- | --- | --- |
| F03.1 — Implementation Planning & Readiness | Agree boundaries and deliver this plan, folder guide, status and README correction. | Approved F02 checkpoint, all guides and F03 brief. | Compare Git, hashes, dependencies and roadmap. Preserve all pending visual checks. Submit four documents for approval without runtime changes. |
| F03.2 — Brand Colours & Semantic Tokens | Expose primitive colours and semantic roles in tokens/colors.css. | F03.1 approval, Colours board 5:124 and JSON colour records. | Compare 87 values, alpha and 55 direct edges. Reject cycles and verify both navigation chains. Prepare contrast pairs for F03.5. No page-specific risk choices. |
| F03.3 — Typography & Multilingual Fonts | Define 21 style mappings and local face declarations for approved files. | F03.2, Typography 9:125, approved font sources and rights. | Match all families, weights, axes, line heights and tracking. Verify glyph samples in an approved fixture or carry browser checks to F03.5. No global defaults or metric replacement. |
| F03.4 — Spacing, Grids, Borders & Dimensions | Produce dimensions.css and layout.css with scales and grid references. | F03.3, Layout 11:127, spacing and border guides. | Check 39 literals, 22 layout records and 11 bindings. Recalculate grid and focus widths. Reserve visual reflow proof for integration. No hardcoded page widths. |
| F03.5 — Global CSS & Tailwind Theme | Integrate theme and globals at the existing entry point. Deliver a browser fixture for the foundation. | F03.2–F03.4, Vite, Tailwind, type and effects guides. | Check production CSS, aliases, font loading, script samples, contrast, focus and six widths. Close deferred foundation checks before promoting styles. No routes or product shell. |

### Phase B — Brand Assets & Interactive Controls (complete and approved)

| Approved task | Objective and deliverable | Prerequisites and references | Acceptance checks and exclusions |
| --- | --- | --- | --- |
| F03.6 — Logos, Icons & Illustrations | Deliver an asset manifest and accessible brand, icon and illustration renderers. | F03.5, boards 3:8, 7:70 and 11:128, approved exports, Lucide. | Check view boxes, aspect ratios and asset imports. Compare light, dark and monochrome uses and accessible names. No redrawing or unapproved substitutes. |
| F03.7 — Buttons & Button Variants | Build Button and IconButton with typed states and examples. | F03.5–F03.6, board 14:556, merge contract, component test harness. | Reconcile all 252 combinations. Test keyboard activation, refs, loading, disabled clicks and icon labels. Compare focus and sizes. No feature actions. |
| F03.8 — Input Fields & Form Components | Deliver labelled fields, selection, feedback, OTP and upload controls in reviewed batches. | F03.7, board 17:2727, native inputs and optional Hook Form, resolvers and Zod adapters. | Account for 18 families. Test controlled and uncontrolled values, error associations, tab order, masking, localized growth and queued versus uploading progress. No real uploads or authentication. |

### Phase C — Core ScamShield Components

| Approved task | Objective and deliverable | Prerequisites and references | Acceptance checks and exclusions |
| --- | --- | --- | --- |
| F03.9 — Cards & Content Components | Implemented 18 families and 66 cards with shared indicators. Approved after final screenshot review. | F03.7–F03.8 and card references on 33:13591. | Check heading structure, action callbacks, full-width buttons and translated height. The board and listed families total 66 cards, correcting the original estimate of 67. No detection logic. |
| F03.10 — Risk Indicators & Status Components | Implemented six families and 48 indicators first for F03.9. Approved after final screenshot review. | Shared presentation model, board 33:13591, colour guide and approved state meanings. | Test unknown separately from low, readable scores, text and icon cues, contrast and slot fit. High uses orange. Thresholds are presentation only. Invalid scores stay unavailable. |
| F03.11 — Navigation Components | Approved after final visual review. The 20 reusable families cover 102 configurations and the temporary AppShell family adds four, for 106 total. | F03.7–F03.10, board 17:6583 and supplied link destinations or callbacks. | Test active semantics, collapsed names, tab order and focus bounds. Keep the navigation disclosure mechanism scoped to these controls. Broader overlay work remains in F03.14. No router tree or F04 shell. |

### Phase D — Data Display & Feedback

| Approved task | Objective and deliverable | Prerequisites and references | Acceptance checks and exclusions |
| --- | --- | --- | --- |
| F03.12 — Tables, Filters & Pagination | Implemented nine families and 19 configurations with typed rows, filters, sorting and pagination. Approved after technical and visual review. | F03.7–F03.11, board 43:17967 and layout guide. | Test sort headers, page limits, keyboard scrolling and narrow containers. Inspect row children, padding and focus shifts. No fetching or persistent filters. |
| F03.13 — Charts & Data Visualization | Implemented eight families and 13 configurations with Recharts, text equivalents and shared data states. Approved after technical and visual review. | F03.12, Recharts and charts on 43:17967. | Check data mapping, empty inputs, resizing, readable ticks, keyboard access to values and highest-bar styling. All bars retain the source blue, including ties. No real analytics. |
| F03.14 — Modals, Dropdowns & Notifications | Implemented seven families and 22 configurations with the existing dropdowns and menus. Technically and visually approved. | F03.7–F03.13, overlays on 52:18061 and navigation examples. | Exercise portal placement, dismissal, Escape, focus return, modal containment and announcements. Close deferred overlay evidence. No notification service. |
| F03.15 — Shared States & Skeletons | Implemented four families and 13 configurations, including shared skeleton lines and indeterminate progress. Technically and visually approved. | F03.9–F03.14, board 55:18188 and corresponding table and chart states. | Test retry callbacks and transitions. Verify busy semantics, single announcements, reduced motion and stable bounds. No service orchestration. |

### Phase E — Layout & Component Showcase

| Approved task | Objective and deliverable | Prerequisites and references | Acceptance checks and exclusions |
| --- | --- | --- | --- |
| F03.16 — Reusable Layout Primitives | Approved nine primitives including containers, stacks, rows, grid, card groups, headings, sections, authentication panels and scrollable content. | F03.5–F03.15, layout 11:127 and navigation 17:6583. | Test nested sizing, both sidebar widths, zoom, source order and localized wrapping. Confirm no page overflow. No application shell or mobile layout. |
| F03.17 — Design System Showcase & Interaction Testing | Approved development-only compositions with sample heading language, state and maximum width controls. | F03.6–F03.16, mapped reference nodes and browser harness. | Run interactions and screenshot comparisons, check accessibility and prove production exclusion. Resolve all deferred integrations. No public route or real scans. |

### Phase F — Final Verification

| Approved task | Objective and deliverable | Prerequisites and references | Acceptance checks and exclusions |
| --- | --- | --- | --- |
| F03.18 — Final Design System Audit & Approval | [Final audit](F03_FINAL_AUDIT.md) approved after review of three screenshots, 11 collections, six desktop widths and 778 passing tests across runs. | F03.1–F03.17, verification guide, original frames and reviewed evidence. | Rerun technical gates and the 20 checks per applicable case. Require resolved failures or explicit scoped design decisions, no untested required cases and owner sign-off. No F04 work or automatic token approval. |

## Order and reuse

Use composition to keep later work out of earlier tasks. The combined F03.9 and F03.10 scope uses the real shared indicators in fictional examples. The owner confirmed 114 configurations. F03.15 shares the matching DataState skeleton lines. Card skeletons retain their separate shapes. Navigation supplies trigger refs, open state, IDs and change callbacks. F03.14 connects the shared surfaces and tests focus restoration. Use native selects or test field contracts until the custom popup is available. Tables and charts accept state content until F03.15. Keep incomplete examples out of production. F03.16 consolidates repeated layout patterns without forcing earlier components to import future modules.

## Token architecture

Use reviewed, manually maintained mappings with deterministic names and a source comparison in each batch. The project JSON splits collections, nests samples, and mixes verified records with observations and pending proposals. Explicit allowlists make these boundaries reviewable. Defer a generator until repeated revisions justify maintaining a schema adapter. Never infer a binding from matching values.

### Source to CSS

Keep the exact source name, stable ID, direct target, resolved value, unit and proposed property together in the review evidence. Convert a lowercase-to-uppercase boundary to a hyphen, lowercase the name, replace each slash with a hyphen and preserve existing hyphens and digits. Use the category prefixes below. Reject unexpected characters and duplicate outputs before accepting additions. Reverse lookup uses the recorded source ID.

| Source | Proposed mapping | Verification |
| --- | --- | --- |
| [Colours](design-system/COLORS.md) | Prefix both palettes with `--ss-color-`. Examples include `--ss-color-slate-900`, `--ss-color-brand-navy` and `--ss-color-action-primary-default`. | Keep 32 literal HEX values with alpha 1. Express each of 55 semantic targets through a direct `var()` reference. |
| [Typography](design-system/TYPOGRAPHY.md) | Strip only the leading `ScamShield/`, prefix `--ss-type-`, append one of `-family`, `-weight`, `-size`, `-line-height`, `-tracking`. | Each of 21 styles yields five properties. Keep size and leading in px and weight unitless. Divide source percentage by 100 for em tracking, e.g. −2% becomes −0.02em. Preserve the source percentage in evidence. |
| [Dimensions](design-system/SPACING_AND_LAYOUT.md) | Prefix `--ss-` to space, radius, size and navigation paths. Examples include `--ss-space-24`, `--ss-radius-default` and `--ss-size-control-default`. | Read spacing, radii, borders and dimensions once each. All 39 values use px including zero. |
| Layout | Prefix `--ss-layout-`, e.g. `--ss-layout-sidebar-expanded-width`. | Keep 11 literal values and 11 direct spacing references through `var()`. Only grid/columns is unitless. Keep calculated widths outside the inventory. |

An in-memory check of the current records yielded 253 distinct property names for 169 specifications, with zero collisions. This checks names only. Preserve navigation/sidebar-hover → border/dark and navigation/focus-on-dark → brand/light before resolving primitives. Test all 66 edges for missing targets, cycles and resolved equality. Respect the [border and effects audit](design-system/BORDERS_AND_EFFECTS.md). No inferred dark palette, decorative shadows, new breakpoints or invented measurements.

### CSS entry and ownership

All paths below are relative to `frontend/src/styles/`. The colour stylesheet and its sibling Node test cover both primitives and aliases. The foundation styles below are integrated.

| File | Responsibility |
| --- | --- |
| `tokens/colors.css` | Root colour literals and semantic alias chains. |
| `tokens/typography.css` | Named style properties, script-specific metrics and derived tracking. |
| `tokens/dimensions.css` | Space, size, border width, navigation and corner scales. |
| `tokens/layout.css` | Layout literals and references to the dimension scale. |
| `fonts.css` | Licensed local face declarations, weights, style axes and loading behaviour. |
| `theme.css` | Top-level Tailwind v4 `@theme inline` bridge for selected semantic utilities and a separate typography recipe per style. |
| `globals.css` | Base box sizing, body defaults, language selection, focus and reduced-motion rules. Keep feature styling local. |

The temporary preview uses the single CSS entry in `main.tsx`. The original starter stylesheet is no longer imported.

The approved cascade order is theme, base, components and utilities. The theme layer loads Tailwind and all four token stylesheets. Preflight precedes fonts and globals in base. The theme bridge defines inline semantic mappings and component-layer typography recipes. Utility scanning excludes tests.

Map names such as `--color-ss-brand-navy` to the corresponding semantic property through `var()` in the bridge. Use only approved roles, static class strings and typed variant maps so production scanning finds every class. Use explicit variable-backed lengths for geometry. Keep multi-property text recipes separate from text colour. No legacy Tailwind configuration or runtime JSON loading.

## Component contracts

- Use PascalCase named exports and explicit imports. Keep the props type, finite variant and size unions, styles and tests beside each component. Extend native props via React 19 `ComponentPropsWithRef` and pass the typed ref prop to the underlying element. Omit conflicting native keys deliberately, e.g. a numeric input size. Preserve IDs, ARIA, events and form attributes. Avoid broad barrels, circular imports and wrapper-only components.
- Prefer a native button with an explicit default button type, real links for navigation and associated labels for inputs. Compose slots only where content varies. Inputs either receive a controlled value or checked flag plus update callback, or an initial default with native state. Never switch modes during a mount. Forward refs for focus and form registration. Connect help and errors through stable IDs.
- Model loading, disabled, invalid and selected states explicitly. Prevent repeated activation, retain an accessible busy label and distinguish focus-visible styling from persistent state. Keep focusable disabled patterns deliberate. Accept translations or localized content, typed data and callbacks. Feature adapters own data and side effects. No backend imports in presentation components.
- F03.7 maps [Standard](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=15-2788) and [IconOnly](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=15-3761) to native Button and IconButton. Both accept size, appearance, disabled, loading, native refs and explicit form types. Button supports fullWidth, leadingIcon and trailingIcon. IconButton requires an icon and a non-empty aria-label and excludes Link and DestructiveOutline. Loading disables activation, sets aria-busy and replaces glyphs with one LoaderCircle. Only the gallery forces visual states. See [progress](DEVELOPMENT_PROGRESS.md) for evidence and geometry differences.

### F03.8 form implementation

[Forms](../frontend/src/components/ui/forms/) share label and description IDs, feedback and scoped control styles. Native inputs accept refs, names, default values and controlled values. The select uses an accessible combobox with a native form value and a viewport-positioned listbox. OTP entry uses one text input with six visual cells so leading zeros, editing and paste work without moving focus between inputs. File state, progress, retry, removal, resend and strength information belong to the consumer. Client checks cannot establish trust.

The [showcase inventory](../frontend/src/pages/design-system/formInventory.ts) records 24 text, 9 password, 4 search, 5 URL, 24 textarea, 7 select, 5 option, 12 checkbox, 8 radio, 8 switch, 7 upload, 4 file item, 6 OTP, 4 strength, 5 date, 1 label, 5 helper and 6 language specimens. Forced states stay inside the temporary gallery. See [progress](DEVELOPMENT_PROGRESS.md) for verification and reference differences.

### Class conflict policy

Combine base, size, variant, state and permitted caller `className` in that order with clsx, then tailwind-merge. Use typed props for invariants. With installed tailwind-merge 3.7.3, in-memory probes found:

- Two `bg-ss-*` colours merged last-wins, but `text-ss-body-default text-ss-text-primary` dropped the size. A custom border width and colour also collided.
- `p-ss-24 p-ss-32` and two custom radii both survived. Avoid assuming the final string order controls the cascade.
- `p-[var(--ss-space-24)] p-2` resolved to `p-2`. A variable radius followed by `rounded-lg` also merged correctly. A length-hinted border width survived beside a border colour. `ss-type-body-default` coexisted with text colour, but two type recipes both survived.

Select exactly one recipe through props. If arbitrary recipe overrides become necessary, define a narrow conflict group with `extendTailwindMerge` and test both orders, modifiers, compound spacing and disabled states. Repeat probes with the actual generated utilities and computed CSS. String probes cannot prove browser styling.

## Proposed folder structure

See the [folder guide](FOLDER_STRUCTURE.md) for the complete path list. Extend `assets/` with icons, `styles/` with tokens, `components/ui/` with ten generic families and `components/shared/` with brand, risk, scan and safety. Keep tests beside components, reusable helpers in `src/test/` and browser specs in `frontend/tests/browser/`. Keep imports flowing from pages and application layouts through shared components to generic UI. Generic UI may depend on pure utilities and local types, never on feature code. Place brand, risk, scan and safety compositions in shared. Keep route-level assembly in pages, application chrome in layouts, domain behaviour in features, reusable React logic in hooks and pure helpers in utils. Promote types to types/ only when genuinely shared. The design-system page is a proposed development harness, outside the product route tree.

## Fonts and brand assets

Prefer locally hosted, approved WOFF2 files. Before acquisition verify redistribution, subsetting and attribution rights, glyph coverage, checksums and supported weights. Plan Inter 400, 500, 600 and 700 for Latin, Noto Sans Devanagari Regular for Hindi and Noto Sans Bengali Regular for Bengali. Respect the documented axes. Check missing translated heading weights before choosing additional faces. Avoid synthetic bold. Use font-display swap and compare fallback and loaded layout. Preload only critical faces if measurement warrants it.

Set document and fragment language from the locale. Apply script-appropriate families using language selectors, preserving the verified 16/28px multilingual body metrics and 16/24px English default. Exercise mixed scripts, marks, conjuncts and long strings. Let containers grow. Keep Data/Metric at 32px Bold. Verify the separate 40px Bold request against important dashboard statistic frames before assigning a usage rule.

### F03.6 asset mapping

F03.6 approval covers 88 verified SVG assets, 50 passing tests and review of eight screenshots across six desktop widths. Five contrast concerns and 20 visual checks remain open. Full Figma parity and accessibility compliance remain unverified.

The [original manifest](ASSET_MANIFEST.json) records node IDs, filenames, source dimensions, exported view boxes and SHA-256 digests. Preserve its handoff evidence and the SVG bytes. The [artwork registry](../frontend/src/components/shared/brand/artwork.ts) maps each basename to the local image. Image elements isolate clip and mask IDs. Keep the exported view box even when a fractional frame was rounded or padded.

- **BrandLogo** uses the seven lockups from board 7:70. Use horizontal-dark and monochrome-white on navy. Use horizontal-light, stacked, icon, monochrome-navy and with-tagline on light surfaces. The separate symbol from Concept D (6:16) supplies compact branding and the favicon. Its exact master component identity remains unverified. Use the brand name, supply a localized label or mark a redundant image decorative.
- **Illustration** uses all 12 original 240 by 180 exports. Supply a localized alternative or an empty string beside equivalent text. Logos and illustrations are supplied project artwork. No separate redistribution licence was supplied for them.
- **Icon** uses the [typed registry](../frontend/src/components/shared/brand/icons.ts). The Figma exports derive from lucide-static 0.468.0. Same-name lucide-react 1.92.0 candidates were rendered in Chrome at 16, 20, 24, 32 and 240px with the original navy stroke. Eleven matched exactly at every size: LayoutDashboard, PanelLeftClose, Plus, Copy, Ellipsis, Check, X, ChevronDown, ChevronLeft, ChevronRight and ArrowUpDown. The other 57 use the same-named original SVG paths, round caps and joins, and a two-unit stroke. Pixel differences can include antialiasing. Recheck before changing Lucide versions.
- Icons inherit currentColor and default to decorative. Pass a localized label for informative use. The production preview matched all 68 exports at each supported size after setting the comparison stroke to source navy and using equal SVG viewport dimensions. Logos, illustrations and the favicon matched at export dimensions. This comparison tests rendered samples, without asserting mathematical path identity.
- Retain the [source ISC notice](../frontend/public/lucide-0.468.0-LICENSE.txt) and [installed ISC and Feather MIT notices](../frontend/public/lucide-LICENSE.txt) with distribution.

## Test tooling and compatibility

The installed baseline has Node 24.19.0, React and React DOM 19.3.1, TypeScript 6.0.3, Vite 8.4.4, Tailwind 4.3.5 and ESLint 10.17.0. F03.2.1 brought the direct package count from 27 to 33. The [frontend guide](../frontend/README.md) lists all eight scripts. The first five rows below cover six installed development packages. Browser tools remain proposals requiring separate approval.

| Tool and version | Role and proposed timing | Metadata evidence |
| --- | --- | --- |
| Vitest 5.1.2 | Required runner for token comparisons from F03.2. | Accepts Node 24 and Vite 8, installed Node types satisfy its range. |
| React Testing Library 16.3.3 and DOM 10.4.2 | Required rendering and role queries before F03.6. | React and DOM types 19 and React 19 fit. DOM 10 satisfies the explicit peer. Both allow Node 24. |
| Testing Library User Event 14.6.15 | Required realistic interactions before the first controls. | DOM ≥7.21.4 and Node ≥12 fit. |
| Testing Library Jest DOM 8.0.0 | Optional readable assertions in component setup. | Node ≥22, Vitest 5 and DOM 10 fit. |
| jsdom 31.3.0 | Required simulated DOM for component tests before F03.6. | Accepts Node 24 from 24.15.0. Use real browsers for layout and font metrics. |
| @playwright/test 1.66.0 | Required browser and screenshot testing by F03.5. | Node ≥20 fits. The runner references Playwright 1.66.0 and its matching core. |
| @axe-core/playwright 4.14.1 | Recommended optional automation with the first browser fixture. Accessibility review remains required. | Node ≥22.12 and playwright-core ≥1 fit. The integration depends on axe-core ~4.14.1. |

F03.2.1 verified the six exact versions against npm metadata, installed peers and the lockfile. TypeScript 6, Vite, ESLint 10 and runtime smoke tests passed. The 14 tests include 3.7.3 characterizations of dropped measurements and conflicting spacing, radius and type recipes. Variable-backed lengths, a length-hinted width and a separate type recipe passed in isolation. Keep utility examples assembled at runtime to avoid emitting test-only CSS. F03.5 verified representative merged utilities and computed styles in Chrome.

Recheck browser tool versions, peers and licences before installation. The foundation passed 44 automated tests. Technical verification covered six desktop viewports, and ChatGPT reviewed all 12 Chrome screenshots. Automated axe scans remain pending.

### Technical verification process

1. Run `npm test` once or `npm run test:watch` during development. Add mapping checks with each approved token batch. Colocate token tests under `src/styles/tokens/` to use existing discovery and type checking.
2. `frontend/vitest.config.ts` shares Vite plugins. Use explicit imports, Node annotations for pure tests and jsdom for React. `src/test/setup.ts` loads Vitest matchers and registers DOM cleanup. Both TypeScript projects and ESLint cover the relevant files. Keep tests outside production imports.
3. Propose npm scripts `test:e2e` → `playwright test` and `test:visual` → `playwright test --grep @visual`. In `frontend/playwright.config.ts` target isolated local fixtures with deterministic locale and viewport. Start with Chromium and expand engines after review. Use the same fixture contracts in the later showcase.
4. For each batch inspect the diff and run the existing build, lint and format:check scripts plus applicable approved tests. Check production CSS and asset inclusion, refs, native events, controlled updates, error recovery and accessible names. Verify that fixtures, sample data and test dependencies stay out of the production bundle. Record commands, results and limitations. Fix scoped regressions and repeat checks before requesting approval.

## Visual verification and desktop layout

Before each family, inspect its original component and consuming frames through the [page mapping](FIGMA_MAPPING.md). Record the revision and exact node, token IDs, variant tuple, content and expected constraints. Pause affected decisions if the source is unavailable. Compare at the original frame size before adaptive cases.

For each case record browser, OS, viewport, zoom, scale, language, font readiness and fixture revision. Capture reference and rendered screenshots with the same crop after fonts and assets settle. Freeze dynamic data and animations for snapshots and test motion separately. Record bounding boxes, computed styles, interaction results, keyboard path, accessibility findings and a difference image. Compare first with Figma, then with an approved browser baseline for regression. Investigate differences before approving baselines or tolerances. Record intended differences with rationale, reviewer and status. Correct defects and repeat the case. Never silently copy a source defect or accept a changed screenshot.

Apply all 20 pending checklist items in the verification log. Inspect missing icons, artwork or actions, overlaps, spacing, padding, alignment, unexpected right gaps, text clipping, overflow, duplicates, sidebar changes, focus movement, card height consistency, tables, chart spacing, dropdown and modal placement, translated content and functional states. Record reasons for inapplicable cases. No visual comparison or accessibility pass is asserted here.

- At 1440 × 1024 the 248px sidebar leaves 1192px. With 32px padding per side, 1128px fits 12 columns of 72px plus eleven 24px gutters. The 72px collapsed sidebar would leave 1304px of content if padding stays unchanged. Verify reflow rather than fixing that derived width.
- Keep the dashboard topbar at its 72px reference and the public header at its distinct 80px reference. Resolve the 1296px header sample against the 1312px public maximum on actual pages. Use 24px default card padding with documented component exceptions.
- Test 1024, 1280, 1366, 1440, 1600 and 1920px as viewport widths only. Use flexible tracks with shrinkable content, wrapping rows and intrinsic heights. Preserve intentional alignment across peer cards without clipping taller translations. Keep wide tables in labelled keyboard-scrollable containers. A 1160px sample exceeds dashboard content by 32px. Inspect the 28px row with two 14px insets before setting a minimum. Resize charts with their containers. Avoid page-wide scrolling or masking overflow. Mobile layouts and F04 shell integration are excluded.

## Accessibility and product constraints

Target WCAG 2.2 AA. Test text contrast at 4.5:1 for normal and 3:1 for large text and relevant non-text indicators at 3:1. Check actual foreground and background pairs, focus and error states. Use semantic headings, buttons, tables and labels. Provide non-colour risk cues, linked error messages and restrained live status announcements. Test keyboard order, activation, visible unobscured focus, screen-reader output, reduced motion, browser zoom, text resizing and English, Hindi and Bengali readability manually alongside automation.

Preserve geometry during focus with an outline or reserved space. Check all seven documented focus-size differences and escalate source conflicts for approval. A root stroke weight cannot prove visible focus. Give dialogs accessible titles, initial focus, contained tab order and focus restoration. Escape closes the appropriate dismissible layer. Test menu arrow navigation and dismissal separately from modal behaviour. The queued file progress child is hidden. Test uploading before diagnosing overflow.

Keep the professional hybrid SaaS identity with navy sidebar, light workspace, blue primary actions and consistent icon alignment. Use full-width blue actions on designated category cards and labels left with actions right in horizontal rows. For relevant charts preserve horizontal gridlines, readable labels, slender blue bars and green highlighting of the highest bar. Keep both red and orange high-risk roles until original page and state evidence determines usage.

Use visibly labelled simulated data only. Explain risk indicators without presenting fraud probabilities or safety guarantees. Unknown and unavailable remain distinct from low risk. No real detection, accounts, private uploads or services. Follow the [product guide](PROJECT_OVERVIEW.md).

## Checkpoints, risks and F03.2 entry

Proposed Git groups in order are F03.1 planning, F03.2–F03.5 foundation, F03.6 assets, F03.7–F03.8 controls, F03.9–F03.11 core, F03.12–F03.15 data and feedback, F03.16–F03.17 layout and showcase, and F03.18 audit. Each commit and push requires separate authorization. Keep the repository private and retain Git identity. Revisit Figma visibility, author metadata and asset rights before public release.

Outstanding decisions include tooling authorization, future asset licences, original variant internals, page-specific effects, table and header constraints, admin geometry, high-risk roles, contrast and future component screenshot acceptance. Track decisions against affected nodes with owners and evidence. No blanket component approval follows from this plan.

F03.2.2–F03.2.4 cover 32 literal colours and 55 direct aliases in a shared root rule. The colocated tests check source names, values, direct targets and terminal primitives. See the [progress log](DEVELOPMENT_PROGRESS.md) for contrast risks. Verify actual adjacent colours, including red and orange high-risk contexts, against component frames before use. F03.5 integrated all 253 CSS properties representing 169 specifications. Five contrast concerns and 20 visual checks remain pending.
