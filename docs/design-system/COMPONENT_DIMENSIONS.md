# Component dimensions

[Design system index](README.md) · [Layout variables](SPACING_AND_LAYOUT.md) · [Verification log](VERIFICATION.md)

## Scope and reading guide

The supplied extraction for Figma file `QtA9ItN5LsvAzb3telRszF`, page [0:1](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1), reports 13 boards across 12 numbered sections, 778 component nodes including variants, and 73 component sets. Only the supplied examples are documented here. The full inventory has not been visually audited.

- **Units:** pixels. Width × height describes the reference bounds. Confirm resizing rules, constraints and content growth before imposing fixed CSS dimensions.
- **Evidence.** The supplied final inspection confirmed names, existence and bounds for 138 component samples and eight brand assets. Internal properties come from earlier extraction unless specifically confirmed below. Browser behaviour and unsampled variants remain open.
- **Missing properties:** “Not extracted” applies to every unlisted dimension, variant count, inset, gap, radius, stroke or state. Unspecified sizing behaviour and discrepancies remain pending verification. Shared observations apply only within their stated scope.
- **Counts:** a family count applies once across its samples. Rows labelled “Same family” share the count above. The [verification log](VERIFICATION.md) explains the separate counts for families, samples and measurements.

## Source boards

| Section | Board | Figma node |
| --- | --- | --- |
| 00.1 | Logo & Brand Identity | [3:8](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=3-8) |
| 00.1 | Logo assets | [7:70](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=7-70) |
| 00.2 | Colour Variables | [5:124](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=5-124) |
| 00.3 | Typography Styles | [9:125](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=9-125) |
| 00.4 | Spacing & Layout Grids | [11:127](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=11-127) |
| 00.5 | Icons & Illustrations | [11:128](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=11-128) |
| 00.6 | Buttons & Variants | [14:556](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=14-556) |
| 00.7 | Input Fields & Forms | [17:2727](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=17-2727) |
| 00.8 | Sidebar & Navigation | [17:6583](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=17-6583) |
| 00.9 | Cards & Risk Indicators | [33:13591](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=33-13591) |
| 00.10 | Tables & Charts | [43:17967](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-17967) |
| 00.11 | Modals & Notifications | [52:18061](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18061) |
| 00.12 | Shared States & Design System Guidelines | [55:18188](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=55-18188) |

## Brand assets

| Asset | Width × height | Node |
| --- | --- | --- |
| Brand/Logo/Horizontal/Light | 374.3673095703125 × 88 | [6:26](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=6-26) |
| Brand/Logo/Horizontal/Dark | 374.3673095703125 × 88 | [6:41](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=6-41) |
| Brand/Logo/Stacked | 98 × 68 | [6:59](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=6-59) |
| Brand/Logo/Icon | 41.6548957824707 × 48 | [7:75](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=7-75) |
| Brand/Logo/Monochrome/Navy | 167.71240234375 × 39.999996185302734 | [6:74](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=6-74) |
| Brand/Logo/Monochrome/White | 167.71240234375 × 39.999996185302734 | [6:85](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=6-85) |
| Brand/Logo/With Tagline | 177.65489196777344 × 48 | [6:96](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=6-96) |
| Brand/Symbol | 41.6548957824707 × 48 | [6:16](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=6-16) |

The reported logo set has seven variants. The brand symbol is a separate reference. Use the original Figma assets during asset implementation, preserving proportions and the correct light, dark or monochrome treatment. Do not stretch, redraw or generate substitutes.

## Icons and illustrations

| Inventory | Reported count | Reference size |
| --- | ---: | --- |
| Icons | 68 | 24 × 24 on the board |
| Illustrations | 12 | 240 × 180 |

The icon variables are small 16px, default 20px, large 24px and extra large 32px. Match each original icon before choosing a Lucide React equivalent. Individual mappings and illustration exports are pending. The board sizes are aggregate references, not individual measurements for each asset.

## Buttons

| Family | Variant or state | Width × height | Node | Family variants |
| --- | --- | --- | --- | ---: |
| `Button/Standard` | Primary small | 77 × 32 | [15:718](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=15-718) | 144 |
| `Button/Standard` | Primary default | 94 × 40 | [15:628](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=15-628) | 144 |
| `Button/Standard` | Primary large | 119 × 48 | [15:808](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=15-808) | 144 |
| `Button/Standard` | Primary default focus | 94 × 40 | [15:673](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=15-673) | 144 |
| `Button/Standard` | Primary default loading | 122 × 40 | [15:703](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=15-703) | 144 |
| `Button/IconOnly` | Small | 32 × 32 | [15:2843](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=15-2843) | 108 |
| `Button/IconOnly` | Default | 40 × 40 | [15:2789](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=15-2789) | 108 |
| `Button/IconOnly` | Large | 48 × 48 | [15:2897](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=15-2897) | 108 |
| `Button/IconOnly` | Default focus reference | 40 × 40 | [15:2816](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=15-2816) | 108 |

The two sets report 144 standard and 108 icon-only variants, or 252 combined. The nine linked samples do not constitute a review of all variants.

| Standard size | Height | Horizontal padding | Icon size | Font size |
| --- | ---: | ---: | ---: | ---: |
| Small | 32 | 12 | 16 | 12 |
| Default | 40 | 16 | 20 | 14 |
| Large | 48 | 24 | 24 | 16 |

Standard examples have 8px radius, 8px internal gap and 0px vertical auto-layout padding. Preserve leading, trailing and loading icon slots. Width follows the content and variant. The 94px default and 122px loading examples illustrate why one fixed width would be inappropriate.

Icon-only examples have 8px radius, 0px padding and 0px gap. Verify the interactive target separately from the glyph.

## Input fields and forms

| Family | Variant or state | Width × height | Node | Family variants |
| --- | --- | --- | --- | ---: |
| `Form/TextField` | Small | 300 × 84 | [18:3655](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-3655) | 24 |
| `Form/TextField` | Default | 300 × 92 | [18:3816](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-3816) | 24 |
| `Form/TextField` | Large | 300 × 100 | [18:3977](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-3977) | 24 |
| `Form/TextField` | Focus | 300 × 92 | [18:3854](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-3854) | 24 |
| `Form/PasswordField` | Default | 300 × 112 | [18:4139](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-4139) | 9 |
| `Form/PasswordField` | State=Focus, Visibility=Hidden | 300 × 112 | [18:4197](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-4197) | 9 |
| `Form/SearchField` | Default | 300 × 92 | [18:4410](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-4410) | 4 |
| `Form/URLField` | Default | 300 × 112 | [18:4481](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-4481) | 5 |
| `Form/TextArea` | Default | 300 × 232 | [18:4670](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-4670) | 24 |
| `Form/TextArea` | Large | 300 × 312 | [18:4783](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-4783) | 24 |
| `Form/Select` | Default | 284 × 68 | [18:6759](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-6759) | 7 |
| `Form/SelectOption` | Default | 284 × 40 | [18:6703](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-6703) | 5 |
| `Form/SelectOption` | State=Focus | 284 × 40 | [18:6725](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-6725) | 5 |
| `Form/Checkbox` | Default | 284 × 40 | [18:7519](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-7519) | 12 |
| `Form/Checkbox` | Value=Unchecked, State=Focus | 284 × 40 | [18:7531](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-7531) | 12 |
| `Form/Radio` | Default | 284 × 40 | [18:7608](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-7608) | 8 |
| `Form/Radio` | Value=Unselected, State=Focus | 284 × 40 | [18:7620](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-7620) | 8 |
| `Form/Switch` | Default | 284 × 40 | [18:7661](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-7661) | 8 |
| `Form/Switch` | Focus | 284 × 44 | [18:7675](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-7675) | 8 |
| `Form/FileUpload` | Default | 392 × 174 | [18:2372](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-2372) | 7 |
| `Form/FileItem` | Queued | 392 × 90 | [18:2643](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-2643) | 4 |
| `Form/OTPField` | Default | 384 × 140 | [18:5879](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-5879) | 6 |
| `Form/PasswordStrength` | Default | 384 × 116 | [18:6151](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-6151) | 4 |
| `Form/DateField` | Default | 320 × 88 | [18:2291](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-2291) | 5 |
| `Form/FieldLabel` | Default | 320 × 20 | [18:2247](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-2247) | 1 |
| `Form/HelperText` | Default | 320 × 16 | [18:2256](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-2256) | 5 |
| `Form/LanguageSelect` | Default | 284 × 68 | [18:8139](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=18-8139) | 6 |

**Verified inventory.** The 18 families cover 17 sets with 143 variants plus the standalone `Form/FieldLabel` at `18:2247`, totalling 144 nodes. The JSON lists each set ID separately from measured samples.

**Focus.** PasswordField, SelectOption, Checkbox and Radio have verified root stroke weights of 1px in the focus examples. PageControl has 2px. These weights alone cannot establish stroke visibility. Earlier inner focus measurements remain separate.

### Form geometry and behaviour

| Family | Observations and checks |
| --- | --- |
| TextField | Label height 20px and gap 8px. Control and feedback group heights are 56px, 64px and 72px. |
| TextArea | Control tokens are 160px default and 240px large. Control and feedback groups measure 204px and 284px. Complete field heights are 232px and 312px. Keep these three measurement layers separate. |
| Select | Label height 20px, control body height 40px and gap 8px. |
| SelectOption, Checkbox, Radio | Inner radius 8px, standard stroke 1px and focus stroke 2px. |
| Switch | Inner radius 8px and observed stroke 2px. Focus height increases from 40px to 44px. |
| FileUpload | Radius 8px, padding 16px, gap 8px, icon 24px and browse button 97 × 32px. |
| FileItem | Earlier radius 8px. Verified queued padding 12px on every side and gap 8px. File and actions (`18:2644`, 366 × 40) and status (`18:2670`, 366 × 16) are visible. Progress (`18:2677`, 366 × 100) is hidden. This gives no evidence of visible overflow. Test uploading separately. |
| OTPField | Gap 8px, six-digit cell group 328 × 48px and resend button 100 × 32px. |
| PasswordStrength | Gap 8px and strength indicator 384 × 4px. |
| DateField | Gap 4px. |
| FieldLabel | Gap 4px and contextual help icon 16px. |
| HelperText | Gap 8px and status icon 16px. |
| LanguageSelect | Gap 4px. |

Standard control heights are 32px, 40px and 48px, with an 8px standard radius and 2px focus border. Full field bounds may include labels and helper text. Allow errors and helper messages to increase height. Preserve accessible labels, all original states and visible keyboard focus. Check Hindi and Bengali marks and line wrapping against [typography](TYPOGRAPHY.md).

## Sidebar and navigation

| Family | Variant or state | Width × height | Node |
| --- | --- | --- | --- |
| `UserSidebar` | expanded | 248 × 640 | [32:7524](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-7524) |
| `UserSidebar` | collapsed | 72 × 640 | [32:7695](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-7695) |
| `AdminSidebar` | expanded | 248 × 640 | [32:7864](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-7864) |
| `AdminSidebar` | collapsed | 72 × 640 | [32:8069](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-8069) |
| `SidebarHeader` | expanded | 216 × 36 | [32:5601](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-5601) |
| `SidebarHeader` | collapsed | 40 × 32 | [32:5610](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-5610) |
| `SidebarFooter` | expanded | 216 × 177 | [32:7437](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-7437) |
| `SidebarFooter` | collapsed | 40 × 157 | [32:7481](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-7481) |
| `Topbar` | Not extracted | 1192 × 72 | [32:9244](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-9244) |
| `AppShell` | Not extracted | 1440 × 1024 | [32:12494](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-12494) |
| `PublicHeader` | Not extracted | 1296 × 80 | [32:5630](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-5630) |

The expanded and collapsed widths are 248px and 72px. The 640px sample height does not constrain a full-page sidebar. Verify both states in user and admin frames separately.

| Component | Observed geometry |
| --- | --- |
| Sidebar | Padding 16px and internal section gap 24px. Navigation item height token 44px. |
| SidebarHeader | Gap 8px. |
| SidebarGroup | Expanded width 216px and gap 4px. Individual node ID and height not extracted. |
| SidebarFooter | Gap 12px. |
| Topbar | Horizontal padding 32px and gap 16px. |
| PublicHeader | Verified padding 64px horizontally and 0px vertically. Check the 1296px sample against the 1312px public maximum content width. Keep its 80px height distinct from the 72px dashboard navigation. |

### Accounts, notifications and navigation controls

| Family | Variant or state | Width × height | Node |
| --- | --- | --- | --- |
| `AccountTrigger` | default | 173 × 48 | [32:6289](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-6289) |
| `AccountTrigger` | focus | 177 × 48 | [32:6313](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-6313) |
| `AccountTrigger` | compact | 68 × 48 | [32:6337](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-6337) |
| `AccountMenu` | Not extracted | 304 × 240 | [32:6485](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-6485) |
| `NotificationTrigger` | Not extracted | 40 × 40 | [32:6615](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-6615) |
| `NotificationItem` | read | 334 × 88 | [32:6688](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-6688) |
| `NotificationItem` | focus | 334 × 92 | [32:6716](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-6716) |
| `NotificationItem` | unread | 334 × 108 | [32:6730](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-6730) |
| `NotificationMenu` | unread | 360 × 579 | [32:6773](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-6773) |
| `NotificationMenu` | empty | 360 × 197 | [32:6981](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-6981) |
| `MenuItem` | Not extracted | 284 × 40 | [32:6386](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-6386) |
| `PublicLink` | default | 64 × 40 | [32:5619](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-5619) |
| `PublicLink` | focus | 68 × 40 | [32:5626](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-5626) |
| `BreadcrumbItem` | default | 82 × 40 | [32:5832](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-5832) |
| `BreadcrumbItem` | focus | 86 × 40 | [32:5856](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-5856) |
| `Tooltip` | right | 114 × 32 | [32:10291](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-10291) |
| `Tooltip` | top | 108 × 38 | [32:10301](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=32-10301) |

| Component | Observed geometry |
| --- | --- |
| AccountTrigger | Radius 8px, padding 4px and gap 8px. |
| AccountMenu | Radius 12px, padding 8px and gap 8px. |
| NotificationTrigger | Radius 8px. |
| NotificationItem | Radius 8px, padding 12px and gap 12px. |
| NotificationMenu | Radius 12px, padding 12px and gap 8px. |
| MenuItem | Radius 8px, padding 8px, gap 12px and focus stroke 2px. |
| PublicLink | Radius 8px, horizontal padding 12px and gap 4px. |
| BreadcrumbItem | Gap 4px. |
| Avatar | Sizes 24px, 32px, 36px, 40px and 48px. Radius 9999px. Individual node IDs not extracted. |

Check focus bounds before reserving space for triggers, links and notification items. Menu height varies across the supplied states. Confirm positioning and clipping in the enclosing page.

## Cards

| Family | Variant or state | Width × height | Node | Family variants |
| --- | --- | --- | --- | ---: |
| `Card/Base` | Default | 412 × 295 | [34:13896](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-13896) | 13 |
| `Card/Base` | Compact | 412 × 279 | [34:14010](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-14010) | 13 |
| `Card/Base` | Spacious | 412 × 311 | [34:14110](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-14110) | 13 |
| `Card/Stat` | Not extracted | 300 × 186 | [34:16455](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-16455) | 4 |
| `Card/QuickAction` | Not extracted | 300 × 194 | [34:16635](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-16635) | 5 |
| `Card/QuickAction` | focus | 300 × 196 | [34:16657](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-16657) | Same family |
| `Card/ScanResult` | Not extracted | 404 × 304 | [34:17140](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-17140) | 5 |
| `Card/ScanResult` | unknown | 404 × 280 | [34:17467](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-17467) | Same family |
| `Card/ScanHistory` | Not extracted | 404 × 166 | [34:20471](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-20471) | 2 |
| `Card/ScanHistory` | compact | 404 × 150 | [34:20501](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-20501) | Same family |
| `Card/Evidence` | Not extracted | 404 × 260 | [34:17809](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-17809) | 3 |
| `Card/AIExplanation` | English | 620 × 384 | [34:18093](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-18093) | 6 |
| `Card/AIExplanation` | Hindi | 620 × 400 | [34:18492](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-18492) | Same family |
| `Card/SafetyAction` | Not extracted | 580 × 134 | [34:19374](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-19374) | 3 |
| `Card/SafetyPlan` | Not extracted | 620 × 870 | [34:19483](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-19483) | 1 |
| `Card/URLReputation` | Not extracted | 408 × 350 | [34:19947](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-19947) | 6 |
| `Card/CommunityReport` | Not extracted | 408 × 318 | [34:20721](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-20721) | 3 |
| `Card/LearningArticle` | Not extracted | 408 × 446 | [34:21099](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-21099) | 1 |
| `Card/Quiz` | Not extracted | 408 × 426 | [34:21561](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-21561) | 1 |
| `Card/AdminSummary` | Not extracted | 408 × 154 | [34:21851](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-21851) | 1 |
| `Card/SystemStatus` | Not extracted | 408 × 174 | [34:21980](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-21980) | 4 |
| `Card/EmptyState` | Not extracted | 408 × 188 | [34:22174](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-22174) | 1 |
| `Card/ErrorState` | Not extracted | 408 × 208 | [34:22515](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-22515) | 1 |
| `Card/Skeleton` | statistic | 408 × 142 | [34:22849](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-22849) | 6 |
| `Card/Skeleton` | scan result | 408 × 202 | [34:22855](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-22855) | Same family |
| `Card/Skeleton` | evidence | 408 × 158 | [34:22863](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-22863) | Same family |

General observations include 12px radius, 1px standard stroke weight, 12px internal gap and 24px padding. The external card gap token is 24px. A stroke weight alone cannot establish whether a border is visible. Verify stroke paint, visibility and each variant against [borders and effects](BORDERS_AND_EFFECTS.md).

- Base padding is 24px default, 16px compact and 32px spacious.
- SafetyAction padding is 16px. AdminSummary root padding is 0px.
- QuickAction focus stroke is 2px. The verified increase runs from 194px to 196px in height.
- Allow explanation cards to grow with translated content. The English and Hindi samples differ by 16px in height. Both samples have verified 24px padding and a 12px gap.

## Risk indicators, badges and evidence

| Family | Variant or state | Width × height | Node | Family variants |
| --- | --- | --- | --- | ---: |
| `Risk/Badge` | Default | 110 × 30 | [34:13178](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-13178) | 10 |
| `Risk/Badge` | Compact | 90 × 26 | [34:13212](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-13212) | 10 |
| `Status/Badge` | Default | 105 × 30 | [34:16843](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-16843) | 10 |
| `Status/Badge` | Compact | 85 × 26 | [34:16876](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-16876) | 10 |
| `Risk/Score` | Default | 244 × 96 | [34:13338](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-13338) | 3 |
| `Risk/Score` | Compact | 244 × 84 | [34:13349](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-13349) | 3 |
| `Risk/Score` | Large | 244 × 104 | [34:13360](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-13360) | 3 |
| `Risk/Gauge` | Reference | 232 × 226 | [34:13478](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-13478) | 5 |
| `Risk/ProgressBar` | Default | 248 × 60 | [34:13598](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-13598) | 15 |
| `Risk/ProgressBar` | Compact | 248 × 52 | [34:13713](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-13713) | 15 |
| `EvidenceHighlight` | Reference | 101 × 34 | [34:17787](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=34-17787) | 5 |

| Component | Observed geometry |
| --- | --- |
| Risk/Badge and Status/Badge | Radius 9999px, vertical padding 4px and horizontal padding 12px default or 8px compact. Gap 8px for risk and 4px for status. |
| Risk/Score | Gap 8px. |
| Risk/Gauge | Radius 12px, padding 12px and gap 8px. |
| Risk/ProgressBar | Gap 8px. |
| EvidenceHighlight | Radius 4px, padding 8px and gap 12px. |

Preserve the [risk colour references](COLORS.md). A score does not establish a calibrated probability of fraud. These measurements define no scoring logic or risk thresholds.

## Tables and pagination

| Family | Variant or state | Width × height | Node |
| --- | --- | --- | --- |
| `Table/Header` | Not extracted | 1020 × 28 | [43:17974](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-17974) |
| `Table/Row` | default | 1020 × 28 | [43:17987](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-17987) |
| `Table/Row` | focus | 1024 × 32 | [43:18026](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18026) |
| `Table/Toolbar` | Not extracted | 773 × 134 | [43:18056](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18056) |
| `Table/Pagination` | Not extracted | 485 × 59 | [43:18089](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18089) |
| `Table/Sort` | Not extracted | 136 × 40 | [49:18088](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=49-18088) |
| `Table/PageControl` | Not extracted | 40 × 40 | [49:18095](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=49-18095) |
| `Table/PageControl` | State=Focus | 40 × 40 | [49:18101](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=49-18101) |
| `Table/ScanHistory` | Not extracted | 1160 × 369 | [43:18096](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18096) |
| `Table/Reports` | Not extracted | 1160 × 166 | [43:18181](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18181) |
| `Table/Rules` | Not extracted | 1160 × 166 | [43:18221](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18221) |

| Component | Observed geometry |
| --- | --- |
| Header and row | Verified padding 14px top and bottom and 10px left and right. Header and default row have gap 0px and root stroke weight 1px. Focus row root weight is 2px. |
| Toolbar | Radius 12px, padding 20px and gap 16px. |
| Pagination | Radius 12px, padding 20px and gap 24px. |
| Sort and PageControl | Radius 8px. PageControl focus stroke 2px. |
| ScanHistory, Reports and Rules containers | Radius 12px, padding 20px and gap 0px. |

Two 14px vertical insets sum to the entire 28px row height. Inspect child bounds and auto-layout settings before treating this as usable content space. Check focus without moving surrounding rows.

Each 1160px ScanHistory, Reports and Rules table exceeds the 1128px dashboard content width by 32px. Verify the original page layout and size tables to the available container before imposing a fixed width.

## Charts and data states

| Family | Variant or state | Width × height | Node |
| --- | --- | --- | --- |
| `Chart/Line` | Not extracted | 620 × 366 | [43:18264](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18264) |
| `Chart/Area` | Not extracted | 620 × 366 | [43:18292](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18292) |
| `Chart/Bar` | Not extracted | 620 × 366 | [43:18322](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18322) |
| `Chart/Distribution` | Not extracted | 620 × 374 | [43:18351](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18351) |
| `Chart/Legend` | Not extracted | 280 × 17 | [43:18379](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18379) |
| `Chart/Tooltip` | Not extracted | 240 × 84 | [43:18386](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18386) |
| `Chart/Range` | Not extracted | 136 × 40 | [49:18106](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=49-18106) |
| `Data/State` | loading | 620 × 141 | [43:18389](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18389) |
| `Data/State` | empty | 620 × 93 | [43:18394](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-18394) |

| Component | Observed geometry |
| --- | --- |
| Chart containers | Radius 12px, padding 20px and gap 16px. Distribution gap 12px. |
| Legend | Gap 16px. |
| Tooltip | Radius 12px, padding 20px and gap 8px. |
| Range | Radius 8px. |
| Data states | Radius 12px, padding 20px and gap 12px. |

**User-approved preferences.** Show clear horizontal gridlines and visible axis labels. Use slender blue bars and highlight the highest bar in green where intended. Confirm each chart against its frame before applying these preferences. They are not universal extracted properties. Future Recharts implementation should check plot, legend and tooltip fit within the available container.

## Modals

| Family | Variant or state | Width × height | Node |
| --- | --- | --- | --- |
| `Modal/Size` | small | 360 × 147 | [52:18080](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18080) |
| `Modal/Size` | medium | 480 × 147 | [52:18088](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18088) |
| `Modal/Size` | large | 640 × 147 | [52:18096](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18096) |
| `Modal/Confirmation` | Not extracted | 480 × 147 | [52:18108](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18108) |
| `Modal/Security` | high risk | 480 × 164 | [52:18144](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18144) |
| `Modal/Security` | suspicious URL | 480 × 147 | [52:18152](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18152) |

Observed radius 12px, padding 20px and gap 12px. Modal heights depend on content. Preserve room for translated titles, messages and controls.

## Notifications

| Family | Variant or state | Width × height | Node |
| --- | --- | --- | --- |
| `Notification/Toast` | Not extracted | 400 × 95 | [52:18172](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18172) |
| `Notification/Banner` | Not extracted | 620 × 95 | [52:18188](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18188) |
| `Notification/Item` | Not extracted | 480 × 95 | [52:18204](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18204) |
| `Notification/Item` | empty | 480 × 90 | [52:18210](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18210) |

Observed radius 12px, padding 20px and gap 12px. Keep these notification examples separate from the navigation menu samples.

**Future interaction requirements.** Give modals accessible titles and visible close controls. Support keyboard navigation, move focus appropriately when opening, restore it after closing and support Escape where appropriate. Notifications must leave essential content visible. These requirements are separate from the extracted values.

## Shared states

| Family | Variant or state | Width × height | Node |
| --- | --- | --- | --- |
| `Shared EmptyState` | Not extracted | 620 × 155 | [55:18195](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=55-18195) |
| `Shared EmptyState` | no saved content | 620 × 103 | [55:18222](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=55-18222) |
| `Shared Loading` | Not extracted | 620 × 151 | [55:18229](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=55-18229) |
| `Shared Loading` | processing | 620 × 123 | [55:18234](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=55-18234) |
| `Shared Error` | Not extracted | 620 × 155 | [55:18243](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=55-18243) |
| `Shared Success` | Not extracted | 620 × 155 | [55:18283](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=55-18283) |
| `Shared Success` | settings | 620 × 103 | [55:18301](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=55-18301) |

Observed radius 12px, padding 24px and gap 12px. Preserve distinct empty, loading, error and success states. Evaluate reuse between shared and card-specific states during implementation before creating separate components.
