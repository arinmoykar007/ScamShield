# Design system verification

## Verification objectives

Check that every proposed specification is traceable to a design source, consistent across related components and usable in English, Hindi and Bengali. Use this checklist during later verification. Unchecked items remain pending.

## Authoritative source

Use the [ScamShield Figma design system](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1). For each check, record the source link, collection or component, mode, variant, observation and decision in the relevant guide.

## Extraction status

| Activity | Status |
| --- | --- |
| Initial inspection and extraction, F02.1.1 through F02.1.5 | Reported complete in the project brief |
| [Colour references](COLORS.md) | 87 documented (32 primitive and 55 semantic) |
| [Typography references](TYPOGRAPHY.md) | 21 styles documented across 3 font families |
| [Dimensions and layout](SPACING_AND_LAYOUT.md) | 39 dimension variables and 22 layout variables documented |
| [Component measurements](COMPONENT_DIMENSIONS.md) | All 146 reference bounds confirmed. Browser verification pending. |
| F02.1.7 — Final token verification | Complete against the supplied inspection evidence. Implementation approval remains separate. |

### Documentation coverage

Batch B adds 61 records. The variable inventory totals 148 (32 primitive colours + 55 semantic colour references + 39 dimensions + 22 layout variables). Adding 21 typography styles gives **169 documented records**. This measures coverage only. Final token approval is pending.

Count each source record once. Repeated spacing, border, colour and radius lookups, alias targets, derived widths and component observations add no records.

### Batch A review status

| Check | Status | Evidence or next check |
| --- | --- | --- |
| Exact semantic names and aliases | Verified | All 55 direct bindings and names confirmed. |
| Colour contrast | Pending | Check foreground and background pairs in their actual states. |
| Red and orange high-risk variants | Pending | Identify the frames and roles that use each variant. |
| Dashboard metric sizing | Pending | Check style bindings and overrides for the 32px and 40px sizes. |
| Browser font rendering | Pending | Confirm availability, weight selection and glyph shaping. |
| Multilingual overflow | Pending | Exercise translated content and mixed scripts in each layout. |

### Batch B review status

| Check | Status | Evidence or next check |
| --- | --- | --- |
| Layout aliases | Verified | 11 aliases to spacing and 11 literals. |
| Individual component variants | Pending | Compare reference bounds, content sizing and constraints in each variant. |
| Page-level effects | Pending | Inspect individual page layers beyond the design system audit. |
| Admin layouts | Pending | Confirm admin-specific geometry in the original frames. |
| Keyboard focus | Pending | Check visibility, clipping and stability through keyboard navigation. |
| Desktop viewports | Pending | Test both sidebar states, content growth and minimum usable width. |
| Frame-level visual verification | Pending | Compare every implemented page with its source frame. |

### Batch C component inventory

The 169 specifications above remain unchanged. Component observations do not add variables or typography styles. The final inspection confirmed 778 component nodes including variants and 73 sets across 13 boards in 12 numbered sections. These totals do not establish individual visual verification.

| Category | Named families | Linked rows | Measured rows | Labelled samples |
| --- | ---: | ---: | ---: | ---: |
| Brand | Assets | 8 | 8 | Assets |
| Buttons | 2 | 9 | 9 | 9 |
| Forms | 18 | 27 | 23 | 27 |
| Navigation | 16 | 28 | 28 | 22 |
| Cards | 18 | 26 | 26 | 11 |
| Risk and status | 6 | 11 | 11 | 9 |
| Tables | 9 | 11 | 10 | 3 |
| Charts | 8 | 9 | 9 | 2 |
| Modals | 3 | 6 | 6 | 5 |
| Notifications | 3 | 4 | 4 | 1 |
| Shared states | 4 | 7 | 7 | 3 |
| Total | 87 | 146 | 141 | 92 |

- Count each distinct component family with a linked sample once, grouping its sizes, languages and states. Keep the four shared state families distinct. The 87 names are documentation groupings, not a count of Figma component sets. Brand assets, icon and illustration inventories, child measurements and unlinked SidebarGroup and avatar observations are outside this family count.
- All 138 component rows have measurements, including 92 labelled samples and 46 general references. The five focus records were filled in place.
- Eight measured brand assets bring the count to 146. The 13 boards and page bring the original manifest to 160 distinct nodes. Supplementary references include 17 form sets and three FileItem children, giving 180 unique nodes overall. FieldLabel already appears in the manifest.
- Nine button examples cover a sample of 252 reported variants. Forms contain 17 sets and one standalone component across 18 families.

## Machine-readable reference checks

F02.1.6.3 populated the [JSON reference](DESIGN_TOKENS.json). F02.1.7 compared it with the user-supplied results of ChatGPT’s read-only Figma inspection. Codex performed local checks only.

| Check | Local result |
| --- | --- |
| Markdown values and units | 87 colours, 21 text styles, 39 dimensions and 22 layout variables matched. The 148 variable references and 21 styles total 169 specifications. |
| Alias consistency | All 55 colour and 11 layout aliases resolve without cycles, including both two-step navigation paths. |
| Component and asset samples | All 146 names and bounds reconciled by node ID. Seven rounded asset measurements now retain source precision. |
| Figma references | All 160 original IDs and their URLs matched. Supplementary IDs are counted separately. |

The final evidence resolves 22 descriptive names and 52 missing semantic bindings. The 32 primitives are opaque literals. All 21 text styles have full `ScamShield/` names. No internal specification IDs changed.

## F02.1.6.4 — Historical validation before reconciliation

**Complete for the supplied records.** An independent recount of the Markdown and JSON found zero value mismatches. The 148 variable records and 21 styles have 169 distinct IDs. The 146 linked samples are separate from this total. The five unmeasured focus references retained null bounds, and both approximate logo heights retained their qualifiers.

The unchanged schema 1.0.0 file passed strict UTF-8 decoding and JSON parsing. Its 11 root categories contain no duplicate keys or non-finite numbers. Checks covered HEX values, measurement units, multilingual styles, derived layout arithmetic and the separation of proposals from extracted values.

The three reported colour aliases and 11 reported layout aliases resolved locally with matching values and no cycles. A null alias target alone does not imply a missing alias. Primitive colours and literal values do not require a binding.

All 74 internal links resolved across 14 Markdown files, and all 53 tables passed structural checks. The 160 supplied Figma references were checked for file key and node URL format only.

F02.1.7 supersedes those earlier measurement and alias counts. All 20 visual checks remain open. The JSON retains `approvedForImplementation: false`.

## Token completeness checklist

- [x] Compare the supplied inventory with the [documentation index](README.md) and [JSON categories](DESIGN_TOKENS.json).
- [x] Account for documented values, units, bindings, modes and exceptions. Mark missing evidence as pending.
- [x] Distinguish organizational headings from approved names and measured examples from required constraints.

## Variable alias verification

- [x] Trace [colour aliases](COLORS.md) and layout bindings through their single collection modes.
- [x] Check for missing targets and cycles. Page-specific overrides require frame review.

## Component dimension verification

- [x] Compare all 146 [reference measurements](COMPONENT_DIMENSIONS.md) with the supplied manifest.
- [ ] Check constraints and unreviewed internal properties in each variant during implementation.

## Accessibility verification

- [ ] Check text and control contrast, keyboard focus visibility and non-colour cues for risk and status.
- [ ] Check interaction targets and content visibility under text enlargement.

## Multilingual verification

- [ ] Check [typography](TYPOGRAPHY.md) with English, Hindi, Bengali and mixed-script samples.
- [ ] Review glyph coverage, shaping, line breaks and translated action labels.

## Layout and overflow verification

- [ ] Review [desktop layouts](SPACING_AND_LAYOUT.md) with long content and both sidebar states.
- [ ] Check for unintended horizontal scrolling, overlap, clipped text and inaccessible actions.

## Focus-state layout stability

- [ ] Compare focused and resting bounds and adjacent element positions. Check focus indicators at clipped edges.

## Shadow and elevation verification

- [x] Confirm zero local effect styles. The earlier inline audit covered only inspected design system layers.

## Known discrepancies

- **High risk.** Keep both red and orange references until frame-level evidence establishes their uses.
- **Dashboard statistics.** The extracted `ScamShield/Data/Metric` font size is 32px Bold. The user requested 40px Bold for important statistics. A separate large-metric variant remains a proposal outside the extracted style inventory.

Record the relevant frame, decision and recheck result when each question is resolved.

### Measurements and implementation checks

These are potential differences to investigate. The measurements alone do not establish layout defects.

| Area | Reported measurements | Future check |
| --- | --- | --- |
| ScanHistory, Reports and Rules | Each is 1160px against 1128px dashboard content | Adapt widths to the container to accommodate the 32px difference. |
| Table row focus | Default 1020 × 28px, focused 1024 × 32px | Determine whether the extra bounds affect layout. Keep focus visible without moving adjacent rows. |
| Switch focus | Default height 40px, focused height 44px | Prevent changes to surrounding positions. |
| Navigation | Dashboard navigation 72px, public header 80px | Keep both heights distinct. The difference may be intentional. |
| Card padding | General padding 24px, observed table and chart padding 20px | Preserve the 20px examples and check the component-specific inset before applying a general rule. |
| AI explanation card | English 620 × 384px, Hindi 620 × 400px | Allow language-dependent growth. Test wrapping and clipping in English, Hindi and Bengali. |
| Queued FileItem | Progress is hidden in the queued state | Test visibility and layout during upload. |
| Fixed reference dimensions | Component frames show example sizes | Verify resizing behaviour before imposing any fixed CSS width or height. |

### Batch C focus geometry

| Component | Reference | Focus | Axis |
| --- | ---: | ---: | --- |
| QuickAction | 194px | 196px | Height |
| AccountTrigger | 173px | 177px | Width |
| NotificationItem | 88px read | 92px | Height |
| PublicLink | 64px | 68px | Width |
| BreadcrumbItem | 82px | 86px | Width |
| Switch | 40px | 44px | Height |
| Table row | 1020 × 28px | 1024 × 32px | Both |

The inspection confirms all seven differences. Test an external outline or a focus ring that leaves occupied space unchanged. Check visibility, clipping and keyboard operation in the browser.

### Batch C frame and inventory checks

- **Public header.** The 1296px component is 16px narrower than the 1312px public content maximum. Verify alignment, padding and containing frame.
- **Table row.** The reported 14px top and bottom padding together equal the 28px reference height. Inspect the actual child bounds and layout settings.
- **Queued FileItem resolved.** The 366 × 100px progress child is hidden inside the 392 × 90px item. Its size does not establish visible overflow. Upload behaviour remains untested.
- **Forms resolved.** The earlier 19-family estimate was incorrect. The board contains 18 families, with 143 variants in 17 sets plus one standalone FieldLabel for 144 nodes.
- **AI explanation card.** Preserve language-specific typography and allow content growth from the English 620 × 384px example to the Hindi 620 × 400px example. Verify Bengali separately.

### User-approved visual preferences

Keep the extracted 32px Bold `ScamShield/Data/Metric` separate from the requested 40px Bold treatment for important dashboard statistics where approved. Use full-width blue actions on intended category cards. In horizontal information rows, align labels left and actions right. Avoid duplicated UI sections and preserve approved frame structures. Confirm chart preferences in the [component guide](COMPONENT_DIMENSIONS.md) against each chart. These preferences do not establish that any particular frame already uses them.

## Mandatory visual checks for every implemented component and page

All browser and frame comparisons remain pending. Apply these checks to each component and each page.

- [ ] Compare each component and state with its original Figma reference.
- [ ] Check for missing buttons or actions and test each interaction.
- [ ] Verify alignment, widths and heights with short, long and translated content.
- [ ] Check that focus transitions preserve layout and that keyboard navigation reaches every action.
- [ ] Check dropdown and modal positioning, focus management and dismissal.
- [ ] Exercise sidebar expansion and collapse on desktop and laptop viewports.
- [ ] Check table overflow and chart clipping separately.
- [ ] Verify English font rendering and multilingual text wrapping.
- [ ] Verify accessibility contrast in every relevant state.
- [ ] Check for unnecessary duplicate components and UI sections.

- [ ] Compare the page with its original Figma frame.
- [ ] Confirm that no elements overlap.
- [ ] Check that every required icon and illustration is present.
- [ ] Check for unintended right-side gaps.
- [ ] Confirm consistent padding and spacing.
- [ ] Check that no text is clipped.
- [ ] Confirm that state changes cause no unintended layout shifts.
- [ ] Check for horizontal overflow.
- [ ] Confirm that approved Figma layouts have no unnecessary changes.
- [ ] Check Hindi and Bengali for broken rendering, including marks and conjuncts.

## Unresolved items

**Pending implementation review.** Test actual page layouts, admin frames, component behaviour, internal variant properties, font loading and accessibility. Compare original frames on desktop and laptop. Review page-level [effect definitions](BORDERS_AND_EFFECTS.md) separately. No full-file visual approval is implied.

## Final approval checklist

- [x] Reconcile the Markdown guides with the JSON and validate links and JSON syntax locally.
- [ ] Resolve discrepancies or document accepted exceptions and their scope.
- [ ] Record approval, date and the design revision reviewed before releasing tokens for implementation.

[Design system index](README.md)
