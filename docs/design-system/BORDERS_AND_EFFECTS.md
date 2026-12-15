# Borders and effects

[Design system index](README.md) · [Verification log](VERIFICATION.md)

The widths and radii below repeat entries from [Dimensions](SPACING_AND_LAYOUT.md) for convenient lookup. Count each variable once. Component measurements and implementation options are separate from the extracted inventory.

## Border widths

| Variable | Width |
| --- | ---: |
| `size/border/standard` | 1px |
| `size/border/focus` | 2px |

## Border and focus colours

[Colour references](COLORS.md) remain the source for these values. This lookup includes outline and dark-surface focus roles.

| Existing reference | HEX |
| --- | --- |
| `border/default` | `#E2E8F0` |
| `border/strong` | `#CBD5E1` |
| `border/focus` | `#2563EB` |
| `border/dark` | `#334155` |
| `action/outline/border` | `#64748B` |
| `navigation/focus-on-dark` | `#60A5FA` |

A destructive border could illustrate use of the existing destructive action colour `#DC2626`. No separate destructive border variable was extracted.

## Corner radius scale

| Variable | Radius |
| --- | ---: |
| `radius/none` | 0px |
| `radius/xs` | 4px |
| `radius/sm` | 6px |
| `radius/default` | 8px |
| `radius/md` | 12px |
| `radius/lg` | 16px |
| `radius/xl` | 24px |
| `radius/2xl` | 32px |
| `radius/full` | 9999px |

## Observed component radii

These measurements apply only to previously inspected examples. Verify individual variants and bindings before assigning a shared radius.

| Observed examples | Radius | Figma reference |
| --- | ---: | --- |
| Standard buttons and icon-only buttons | 8px | [Buttons and Variants](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=14-556) |
| Input field examples | 8px | [Input Fields and Forms](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=17-2727) |
| Card containers | 12px | [Cards and Risk Indicators](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=33-13591) |
| Account menu and notification menu | 12px | [Sidebar and Navigation](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=17-6583) |
| Table containers and chart containers | 12px | [Tables and Charts](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-17967) |
| Modal containers | 12px | [Modals and Notifications](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18061) |
| Risk badges and status badges | 9999px | [Cards and Risk Indicators](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=33-13591) |

## Shadow and elevation audit

The final inspection confirmed **zero saved local effect styles**. An earlier inspection found no inline effects on the inspected design system frames, components, instances or rectangles. Individual website pages were not fully audited. Effects elsewhere in the file remain unknown.

**Pending page-level review.** If an effect is present, record its source node, state, effect type, layer order, offsets, blur, spread, colour and opacity as applicable before implementation. Do not introduce shadow tokens or Tailwind elevation presets without a verified requirement.

## Focus indicators and interactive states

Preserve the 2px focus border and the existing focus colour references. Keep keyboard focus visible on light and dark surfaces. Compare resting and focused bounds, nearby elements and container edges to detect movement or clipping. Preserve the original appearance and verify other interactive state changes against each source variant.

All seven reference changes in the verification log are confirmed. Test an external outline or a focus ring that preserves occupied space. This accessibility guidance adds no decorative shadow or elevation token.
