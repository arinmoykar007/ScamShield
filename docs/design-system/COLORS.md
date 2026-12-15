# Colours

[Design system index](README.md) · [Colour variables in Figma](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=5-124) · [Verification log](VERIFICATION.md)

The supplied Figma inspection confirms all 87 colours. Implementation approval and contrast testing remain open.

## Primitive colour variables

All 32 primitives are literal colours with alpha 1.

| Palette | Supplied name | HEX |
| --- | --- | --- |
| Slate and neutral | `slate/50` | `#F8FAFC` |
| Slate and neutral | `slate/100` | `#F1F5F9` |
| Slate and neutral | `slate/200` | `#E2E8F0` |
| Slate and neutral | `slate/300` | `#CBD5E1` |
| Slate and neutral | `slate/400` | `#94A3B8` |
| Slate and neutral | `slate/500` | `#64748B` |
| Slate and neutral | `slate/600` | `#475569` |
| Slate and neutral | `slate/700` | `#334155` |
| Slate and neutral | `slate/900` | `#0F172A` |
| Slate and neutral | `neutral/white` | `#FFFFFF` |
| Blue | `blue/50` | `#EFF6FF` |
| Blue | `blue/100` | `#DBEAFE` |
| Blue | `blue/400` | `#60A5FA` |
| Blue | `blue/500` | `#3B82F6` |
| Blue | `blue/600` | `#2563EB` |
| Blue | `blue/700` | `#1D4ED8` |
| Blue | `blue/800` | `#1E40AF` |
| Green | `green/50` | `#F0FDF4` |
| Green | `green/600` | `#16A34A` |
| Green | `green/800` | `#166534` |
| Amber | `amber/50` | `#FFFBEB` |
| Amber | `amber/600` | `#D97706` |
| Amber | `amber/800` | `#92400E` |
| Red | `red/50` | `#FEF2F2` |
| Red | `red/100` | `#FEE2E2` |
| Red | `red/600` | `#DC2626` |
| Red | `red/700` | `#B91C1C` |
| Red | `red/800` | `#991B1B` |
| Additional colours | `cyan/600` | `#0891B2` |
| Additional colours | `purple/600` | `#7C3AED` |
| Additional colours | `orange/50` | `#FFF7ED` |
| Additional colours | `orange/800` | `#9A3412` |

## Semantic colour references

Each of the 55 semantic variables has a direct alias. The last column shows the resolved colour. Repeated values serve different roles.

### Brand, backgrounds, surfaces, text and borders

| Group | Figma name | Direct target | Resolved HEX |
| --- | --- | --- | --- |
| Brand | `brand/navy` | `slate/900` | `#0F172A` |
| Brand | `brand/primary` | `blue/600` | `#2563EB` |
| Brand | `brand/accent` | `blue/500` | `#3B82F6` |
| Brand | `brand/light` | `blue/400` | `#60A5FA` |
| Background and surfaces | `background/workspace` | `slate/100` | `#F1F5F9` |
| Background and surfaces | `surface/default` | `neutral/white` | `#FFFFFF` |
| Background and surfaces | `surface/subtle` | `slate/50` | `#F8FAFC` |
| Background and surfaces | `background/sidebar` | `slate/900` | `#0F172A` |
| Text | `text/primary` | `slate/900` | `#0F172A` |
| Text | `text/secondary` | `slate/600` | `#475569` |
| Text | `text/muted` | `slate/500` | `#64748B` |
| Text | `text/inverse` | `neutral/white` | `#FFFFFF` |
| Text | `text/sidebar-secondary` | `slate/300` | `#CBD5E1` |
| Text | `text/disabled` | `slate/400` | `#94A3B8` |
| Borders | `border/default` | `slate/200` | `#E2E8F0` |
| Borders | `border/strong` | `slate/300` | `#CBD5E1` |
| Borders | `border/focus` | `blue/600` | `#2563EB` |
| Borders | `border/dark` | `slate/700` | `#334155` |

### Actions and interactive states

| Group | Figma name | Direct target | Resolved HEX |
| --- | --- | --- | --- |
| Actions | `action/primary/default` | `blue/600` | `#2563EB` |
| Actions | `action/primary/hover` | `blue/700` | `#1D4ED8` |
| Actions | `action/primary/pressed` | `blue/800` | `#1E40AF` |
| Actions | `action/disabled/background` | `slate/300` | `#CBD5E1` |
| Actions | `action/selected/background` | `blue/100` | `#DBEAFE` |
| Actions | `action/destructive/default` | `red/600` | `#DC2626` |
| Actions | `action/destructive/hover` | `red/700` | `#B91C1C` |
| Actions | `action/destructive/pressed` | `red/800` | `#991B1B` |
| Actions | `action/disabled/text` | `slate/500` | `#64748B` |
| Actions | `action/outline/border` | `slate/500` | `#64748B` |

Keep `text/disabled` and `action/disabled/text` distinct. The extraction gives them different values.

### Risk and status colours

| Group | Figma name | Direct target | Resolved HEX |
| --- | --- | --- | --- |
| Low risk | `risk/low/base` | `green/600` | `#16A34A` |
| Low risk | `risk/low/background` | `green/50` | `#F0FDF4` |
| Low risk | `risk/low/text` | `green/800` | `#166534` |
| Moderate risk | `risk/moderate/base` | `amber/600` | `#D97706` |
| Moderate risk | `risk/moderate/background` | `amber/50` | `#FFFBEB` |
| Moderate risk | `risk/moderate/text` | `amber/800` | `#92400E` |
| High risk | `risk/high/base` | `red/600` | `#DC2626` |
| High risk | `risk/high/background` | `red/50` | `#FEF2F2` |
| High risk | `risk/high/text` | `red/700` | `#B91C1C` |
| Critical risk | `risk/critical/base` | `red/800` | `#991B1B` |
| Critical risk | `risk/critical/background` | `red/100` | `#FEE2E2` |
| Critical risk | `risk/critical/text` | `red/800` | `#991B1B` |
| Additional high-risk orange variant | `risk/high-orange/background` | `orange/50` | `#FFF7ED` |
| Additional high-risk orange variant | `risk/high-orange/foreground` | `orange/800` | `#9A3412` |

**Pending frame review.** The red High risk set and the additional orange variant both appear in the extraction. Check the original frames for the component and state using each variant. No orange base was supplied. Neither variant has been selected as the implementation default.

### Information feedback, chart colours and navigation

| Group | Figma name | Direct target | Resolved HEX |
| --- | --- | --- | --- |
| Information feedback | `feedback/information/base` | `blue/600` | `#2563EB` |
| Information feedback | `feedback/information/background` | `blue/50` | `#EFF6FF` |
| Information feedback | `feedback/information/text` | `blue/800` | `#1E40AF` |
| Chart colours | `chart/blue` | `blue/600` | `#2563EB` |
| Chart colours | `chart/cyan` | `cyan/600` | `#0891B2` |
| Chart colours | `chart/green` | `green/600` | `#16A34A` |
| Chart colours | `chart/amber` | `amber/600` | `#D97706` |
| Chart colours | `chart/red` | `red/600` | `#DC2626` |
| Chart colours | `chart/purple` | `purple/600` | `#7C3AED` |
| Chart colours | `chart/slate` | `slate/500` | `#64748B` |
| Navigation | `navigation/sidebar-hover` | `border/dark` | `#334155` |
| Navigation | `navigation/sidebar-heading` | `slate/400` | `#94A3B8` |
| Navigation | `navigation/focus-on-dark` | `brand/light` | `#60A5FA` |

## Variable aliases

53 targets are primitives. Two navigation aliases pass through another semantic variable.

| Navigation variable | Direct target |
| --- | --- |
| `navigation/sidebar-hover` | `border/dark` |
| `navigation/sidebar-heading` | `slate/400` |
| `navigation/focus-on-dark` | `brand/light` |

- `navigation/sidebar-hover` → `border/dark` → `slate/700` → `#334155`
- `navigation/focus-on-dark` → `brand/light` → `blue/400` → `#60A5FA`

## Theme and mode availability

Both collections have one `Default` mode. No separate dark mode was found.

- ScamShield / Primitives (`VariableCollectionId:8:117`) uses mode `8:0` for 32 variables.
- ScamShield / Semantic (`VariableCollectionId:8:118`) uses mode `8:1` for 55 variables.

## Accessibility and pending verification

**Pending.** Test contrast for actual foreground and background pairs, including risk labels, buttons, borders, focus indicators and chart annotations. Check opacity on the rendered surface. Verify that text, icons or other cues communicate risk and status without relying on colour alone.
