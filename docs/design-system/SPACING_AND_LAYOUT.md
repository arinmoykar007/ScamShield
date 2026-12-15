# Spacing and layout

[Design system index](README.md) · [Verification log](VERIFICATION.md)

## Extracted variables

The supplied [Design System](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1) records cover 61 variables. See [Spacing and Layout Grids](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=11-127) and [Sidebar and Navigation](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=17-6583) for the frame references. The final evidence confirms all 61 values and their bindings.

| Collection | Collection ID | Mode | Mode ID | Type | Records |
| --- | --- | --- | --- | --- | ---: |
| ScamShield / Dimensions | `VariableCollectionId:12:117` | Mode 1 | `12:0` | FLOAT | 39 |
| ScamShield / Layout | `VariableCollectionId:12:118` | Mode 1 | `12:1` | FLOAT | 22 |

### Dimensions

All values are in pixels for web layout. The spacing scale contains only the supplied steps. For component observations, see [borders and effects](BORDERS_AND_EFFECTS.md).

| Group | Variable | Value (px) |
| --- | --- | ---: |
| Spacing | `space/0` | 0 |
| Spacing | `space/4` | 4 |
| Spacing | `space/8` | 8 |
| Spacing | `space/12` | 12 |
| Spacing | `space/16` | 16 |
| Spacing | `space/20` | 20 |
| Spacing | `space/24` | 24 |
| Spacing | `space/32` | 32 |
| Spacing | `space/40` | 40 |
| Spacing | `space/48` | 48 |
| Spacing | `space/64` | 64 |
| Spacing | `space/80` | 80 |
| Spacing | `space/96` | 96 |
| Corner radius | `radius/none` | 0 |
| Corner radius | `radius/xs` | 4 |
| Corner radius | `radius/sm` | 6 |
| Corner radius | `radius/default` | 8 |
| Corner radius | `radius/md` | 12 |
| Corner radius | `radius/lg` | 16 |
| Corner radius | `radius/xl` | 24 |
| Corner radius | `radius/2xl` | 32 |
| Corner radius | `radius/full` | 9999 |
| Control size | `size/control/small` | 32 |
| Control size | `size/control/default` | 40 |
| Control size | `size/control/large` | 48 |
| Icon size | `size/icon/small` | 16 |
| Icon size | `size/icon/default` | 20 |
| Icon size | `size/icon/large` | 24 |
| Icon size | `size/icon/extra-large` | 32 |
| Avatar size | `size/avatar/small` | 24 |
| Avatar size | `size/avatar/default` | 32 |
| Avatar size | `size/avatar/large` | 40 |
| Avatar size | `size/avatar/extra-large` | 48 |
| Border width | `size/border/standard` | 1 |
| Border width | `size/border/focus` | 2 |
| Textarea size | `size/textarea/default` | 160 |
| Textarea size | `size/textarea/large` | 240 |
| Navigation | `navigation/item-height` | 44 |
| Navigation | `navigation/avatar-medium` | 36 |

### Layout

Only the column count is unitless. Exactly 11 layout variables reference spacing and 11 are literals. All 39 Dimensions variables are literal pixel values.

| Variable | Resolved value | Unit | Direct target or literal |
| --- | ---: | --- | --- |
| `desktop/width` | 1440 | px | Literal |
| `desktop/reference-height` | 1024 | px | Literal |
| `sidebar/expanded-width` | 248 | px | Literal |
| `sidebar/collapsed-width` | 72 | px | Literal |
| `navigation/height` | 72 | px | Literal |
| `dashboard/content-padding` | 32 | px | `space/32` |
| `dashboard/content-width` | 1128 | px | Literal |
| `public/content-margin` | 64 | px | `space/64` |
| `public/max-content-width` | 1312 | px | Literal |
| `grid/columns` | 12 | unitless count | Literal |
| `grid/gutter` | 24 | px | `space/24` |
| `card/padding` | 24 | px | `space/24` |
| `card/gap` | 24 | px | `space/24` |
| `section/gap` | 32 | px | `space/32` |
| `auth/form-max-width` | 440 | px | Literal |
| `dashboard/workspace-width` | 1192 | px | Literal |
| `dashboard/column-width` | 72 | px | Literal |
| `card/compact-padding` | 16 | px | `space/16` |
| `public/section-gap` | 80 | px | `space/80` |
| `public/section-gap-large` | 96 | px | `space/96` |
| `auth/field-gap` | 16 | px | `space/16` |
| `auth/section-gap` | 24 | px | `space/24` |

## Desktop layout calculations

These calculations explain the reference geometry. They do not add variables to either collection.

### User dashboard with expanded sidebar

At the 1440px reference width, the 248px sidebar leaves space for the workspace. Padding applies inside that workspace.

| Quantity | Calculation | Comparison with extraction |
| --- | --- | --- |
| Workspace | 1440 − 248 = 1192px | Matches `dashboard/workspace-width` |
| Content after 32px padding on each side | 1192 − 32 − 32 = 1128px | Matches `dashboard/content-width` |
| Column area | 12 × 72px = 864px | Uses the reported count and column width |
| Gutter area | 11 × 24px = 264px | One gutter between adjacent columns |
| Full grid | 864 + 264 = 1128px | Matches the available content width |

### User dashboard with collapsed sidebar

At the same reference width, 1440 − 72 = **1368px** of workspace. If padding stays at 32px on each side, 1368 − 32 − 32 = **1304px** of content. Both widths are derived estimates. Verify actual padding, grid reflow and content bounds in the collapsed frame before implementation.

### Public website

At 1440px, the two 64px margins leave 1440 − 64 − 64 = **1312px**, matching `public/max-content-width`. The public section gaps are 80px and 96px for the standard and large cases.

### Authentication

The form has a maximum reference width of 440px. The field gap is 16px and the section gap is 24px.

### Cards and sections

Default internal padding is 24px and compact padding is 16px. The external gap between cards is 24px. The general section gap is 32px. Preserve the observed 20px table and chart padding separately pending frame review.

### Admin dashboard

**Pending.** Check the original admin frames for sidebar, topbar, grid, padding and workspace dimensions. Confirm each shared constraint before applying user dashboard measurements to admin screens.

## Desktop viewport behaviour

The following requirements guide future implementation. They do not define extracted tokens.

- Target desktop and laptop layouts. Use 1440 × 1024px as the Figma reference canvas. Do not fix the site width to 1440px or the height to 1024px.
- Adapt main content to the available workspace in both sidebar states. Preserve the intended grid, topbar alignment and intentional whitespace. Check for horizontal page overflow and unintended right-side gaps.
- Size cards, charts and tables against their containers. Let containers grow vertically and long text wrap. Keep icons visible and prevent unwanted shrinking.
- Do not infer mobile or tablet designs or introduce unapproved breakpoints.

**Proposed test widths:** 1024px, 1280px, 1366px, 1440px, 1600px and 1920px. These are test recommendations only. The minimum supported desktop width and actual viewport behaviour remain pending implementation testing.
