# ScamShield design system

## Overview and purpose

This directory connects design decisions to future frontend work. Use it to find the source of a measurement, understand where it applies and see what still needs review. See the [project overview](../PROJECT_OVERVIEW.md) for scope and the [Figma mapping](../FIGMA_MAPPING.md) for screen ownership.

## Authoritative reference

Use the [ScamShield design system in Figma](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1). Follow the relevant variable, style or component back to its definition before recording a value.

## Documentation index

| File | Purpose |
| --- | --- |
| [COLORS.md](COLORS.md) | Trace colour roles, aliases, states and modes. |
| [TYPOGRAPHY.md](TYPOGRAPHY.md) | Map text styles and script-specific behaviour. |
| [SPACING_AND_LAYOUT.md](SPACING_AND_LAYOUT.md) | Record spacing, grids and desktop layout behaviour. |
| [BORDERS_AND_EFFECTS.md](BORDERS_AND_EFFECTS.md) | Review borders, radii, focus and elevation. |
| [COMPONENT_DIMENSIONS.md](COMPONENT_DIMENSIONS.md) | Separate component measurements from sizing constraints. |
| [DESIGN_TOKENS.json](DESIGN_TOKENS.json) | Organize machine-readable specifications by category. |
| [VERIFICATION.md](VERIFICATION.md) | Track evidence, discrepancies and approval checks. |

## Token naming principles

- Preserve exact Figma names alongside any proposed code names. Keep the original hierarchy and spelling available for comparison.
- Distinguish primitive values from semantic roles and component-specific uses. Retain alias relationships even when two values look identical.
- Treat filenames, table labels and JSON keys as organizational categories. Token names require separate approval.

## Source-of-truth rules

Record the source node or variable, collection, mode, variant, state and unit where applicable. Label observations from a frame as reference measurements. Only an explicit, reviewed constraint can establish a required implementation dimension.

When sources disagree, record both in the [verification log](VERIFICATION.md) and keep the decision pending. Never fill gaps from Tailwind defaults, starter CSS or visual estimates.

## Multilingual requirements

Review English, Hindi and Bengali with the same component states and content priorities. Check script coverage, fallback rendering, line breaks and the space available for translated labels.

## Design consistency

Use the same approved role across equivalent controls and screens. Record exceptions with their source and reason. Check desktop layouts first, including keyboard focus and translated content.

## Implementation workflow

1. Capture source evidence in the relevant guide during specification entry.
2. Compare definitions with component usage. Record uncertainties and keep unverified values pending.
3. Reconcile the guides and JSON against Figma, then complete the verification checklist.
4. After approval, use the verified specifications in a separately authorized implementation task.

## Verification status

Initial inspection and extraction were reported complete for F02.1.1 through F02.1.5. The supplied references are documented in three batches.

| Area | Status |
| --- | --- |
| A — Colours and typography | Populated |
| B — Spacing, layout, borders and effects | Populated |
| C — Supplied component measurements | Populated |
| Machine-readable JSON | Populated and checked against the supplied documentation |
| F02.1.6.4 — Documentation Validation | Complete for the supplied records. All 169 specifications and 146 linked samples matched locally. |
| F02.1.7 — Final Figma token verification | Reconciled against the supplied inspection evidence. All 66 aliases resolve and all 146 samples have bounds. |
| Browser implementation verification | Pending |

Figma remains authoritative. See the [verification log](VERIFICATION.md) for sampling limits and outstanding checks.

F02.1 covers extraction and documentation. Implementation belongs to F03 and requires separate approval.

## Reading the JSON reference

[DESIGN_TOKENS.json](DESIGN_TOKENS.json) uses ScamShield’s project-specific schema version 1.0.0. Start with `metadata` for sources, units and counts. Documentation IDs are local identifiers. Use `figmaName` for supplied colour names and check the name status before relying on a binding.

- The 39 Dimensions records are split across `spacing`, `dimensions`, `borders` and `radii`. The original collection metadata is in `dimensions.collectionMetadata`.
- Follow `aliasTarget` by name. Null means a literal. `hex` and `value` store resolved values independently of the direct target.
- Read typography units from `typography.units`. Letter spacing uses percentages. Layout calculations, test widths and proposed typography options sit outside extracted record arrays.
- In `components.groups`, read family observations first and then sample overrides. Brand assets have their own rows. The original 160 references exclude 17 supplementary form sets and three queued FileItem children. All 180 IDs are distinct.
- Use `verification` to find outstanding questions. Local validation covers transcription and consistency only. Implementation approval is pending.
