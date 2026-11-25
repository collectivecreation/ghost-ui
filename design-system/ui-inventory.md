# Ghost-owned component inventory

This is the design-file inventory for the universal Ghost UI library. The first extension pass was audited from the WiseLife source repository, but the resulting React API is product-agnostic. It is an audit and promotion map; it does not authorize Swift runtime edits. The machine-readable source is `ui-inventory.json`.

The split is deliberate:

- Primitives and Typeset become shared `--*` tokens and text rules.
- Repeated anatomy becomes a focused React component in `src/components/ui/` or a Base UI adapter.
- Page-level compositions become Blocks and keep their workflow semantics. A reusable display or interaction surface is not a block merely because it came from a product artboard.

The first promoted React components include avatar/stack, filter chip, section header, field row, date strip, inline input, sheet shell, empty state, Harvey Ball, progress card, background tab item, quick add, schedule calendar, day calendar, postcard, and timeline calendar. They have individual catalog entries and focused source modules. No blocks are currently advertised as installable. Add one only with a Ghost UI-owned implementation and working example.

Current direction: clear, clean, neutral surfaces with an ink/charcoal brand role, semantic status/data colors, no blue/purple/mauve brand language, and no arbitrary component-level color literals. Member colors remain data semantics, not brand decoration.
