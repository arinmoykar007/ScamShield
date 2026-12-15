# Typography

[Design system index](README.md) · [Typography styles in Figma](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=9-125) · [Verification log](VERIFICATION.md)

The supplied extraction contains 21 text styles across three font families. Final implementation approval and browser verification are **pending**.

## Font families and weights

| Language | Primary family | Extracted coverage |
| --- | --- | --- |
| English | Inter | 19 styles |
| Hindi | Noto Sans Devanagari | 1 body style |
| Bengali | Noto Sans Bengali | 1 body style |

| Inter weight | Numeric weight |
| --- | --- |
| Regular | 400 |
| Medium | 500 |
| Semi Bold | 600 |
| Bold | 700 |

The supplied inspection confirms all 21 full names. Inter uses `wght` equal to the listed weight and `slnt` 0. Both multilingual styles are Regular. Hindi uses the CSS equivalent 400 for Regular. Bengali has `wght` 400 and `wdth` 100.

Keep tracking in percent. Converting −2% to −0.02em is derived CSS guidance.

## English typography

All 19 styles use Inter. Preserve the extracted hierarchy and exact style names. Size and line height are in pixels. Letter spacing is a percentage.

| Style | Size (px) | Weight | Line height (px) | Letter spacing |
| --- | ---: | ---: | ---: | ---: |
| `ScamShield/Display/Large` | 48 | 700 | 60 | -2% |
| `ScamShield/Display/Small` | 40 | 700 | 48 | -2% |
| `ScamShield/Heading/H1` | 32 | 700 | 40 | -1% |
| `ScamShield/Heading/H2` | 24 | 600 | 32 | -1% |
| `ScamShield/Heading/H3` | 20 | 600 | 28 | 0% |
| `ScamShield/Heading/H4` | 18 | 600 | 26 | 0% |
| `ScamShield/Body/Large` | 18 | 400 | 28 | 0% |
| `ScamShield/Body/Default` | 16 | 400 | 24 | 0% |
| `ScamShield/Body/Small` | 14 | 400 | 20 | 0% |
| `ScamShield/Label/Default` | 14 | 500 | 20 | 0% |
| `ScamShield/Label/Small` | 12 | 500 | 16 | 0% |
| `ScamShield/Button/Large` | 16 | 600 | 24 | 0% |
| `ScamShield/Button/Default` | 14 | 600 | 20 | 0% |
| `ScamShield/Button/Small` | 12 | 600 | 16 | 0% |
| `ScamShield/Caption/Default` | 12 | 400 | 16 | 0% |
| `ScamShield/Overline/Default` | 12 | 600 | 16 | 5% |
| `ScamShield/Data/Metric` | 32 | 700 | 40 | 0% |
| `ScamShield/Data/Table` | 14 | 400 | 20 | 0% |
| `ScamShield/Data/TableHeader` | 12 | 600 | 16 | 0% |

## Hindi and Bengali typography

| Style | Family | Size (px) | Weight | Line height (px) | Letter spacing |
| --- | --- | ---: | ---: | ---: | ---: |
| `ScamShield/Multilingual/Hindi/Body` | Noto Sans Devanagari | 16 | 400 | 28 | 0% |
| `ScamShield/Multilingual/Bengali/Body` | Noto Sans Bengali | 16 | 400 | 28 | 0% |

Both script-specific body styles have a 28px line height. Preserve that clearance when mapping translated content to the 16px body role.

## Dashboard metric discrepancy

- **Extracted style.** `ScamShield/Data/Metric` uses Inter at 32px Bold (700), with 40px line height and 0% letter spacing.
- **User request.** Important dashboard statistics should use a 40px Bold font size. This refers to the glyph size, separate from the extracted line height.
- **Proposed option.** A dedicated 40px large-metric variant could address the request. It is outside the 21 extracted styles and has no approved token.

**Pending frame review.** Check the actual dashboard statistics, style bindings and local overrides before deciding where each size belongs. Retain `ScamShield/Data/Metric` unchanged until then.

## Multilingual fallback, wrapping and overflow

Use Inter for English, Noto Sans Devanagari for Hindi and Noto Sans Bengali for Bengali. Preserve the hierarchy when changing language. The fallback order for missing glyphs and mixed scripts remains **pending**.

Allow translated text to wrap and containers to grow. Avoid fixed heights that clip characters. Check vowel marks, conjuncts and clearance above and below each line, especially in labels, buttons, tables and error messages.

## Pending verification

Confirm font availability, loaded weights, fallback selection and browser rendering during implementation. Test all three languages for overflow and missing glyphs. No additional script-specific styles have been inferred.
