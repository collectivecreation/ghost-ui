# Ghost UI design system

Ghost UI owns its tokens, Typeset rules, components, and source registry. The canonical component inventory is `src/components/ui/component-manifest.json`; `catalog.json` is its discovery projection. Base UI supplies accessible behavior. `design-system/tokens.css` owns shared visual values.

The documentation app lives in `apps/web/`. Only `apps/web/` builds for deployment. Components are source-distributed; the catalog does not advertise a block until Ghost UI owns an installable implementation.

Run `npm run styles:check` for changes to the library or its docs. Inspect the affected examples in the local gallery.

## Corner geometry

See [Concentric corners](concentric-corners.md) for sourced guidance, independent controls, exceptions and the Ghost component mapping. Concentricity is an explicit visual relationship, not automatic inheritance by every nested component.

Controls retain the existing height-based scale: themed radius × declared height / 32. Use surface geometry for adjacent inset panels and media. Avatars, circular indicators, buttons and other independent content keep their own shape.

The shared baseline is `--radius: 12px`, including the bundled light/dark theme preset. A 32px control uses this radius directly. Surface radius dependencies flow inward only: keep the outer baseline fixed, then subtract the actual padding and border to calculate each contained surface, clamped at zero. For example, a 12px outer radius with an 8px inset gives a 4px inner radius. A child or minimum inner radius must never enlarge its parent. The `.ui-radius-container` / `.ui-radius-inset` defaults have zero specificity so consumer geometry wins regardless of import order.

```css
.inset-panel {
  --ui-radius-inset: var(--space-2);
  padding: var(--ui-radius-inset);
}
```

```html
<section class="ui-radius-container inset-panel">
  <div class="ui-radius-inset">...</div>
</section>
```

Each container resolves a new radius scope. Use `.ui-radius-inset` only on a surface that follows its container's curve; intermediate layout wrappers may remain unstyled. The theme owns `--radius-surface`; a component may declare its fixed `--ui-radius-outer` baseline. The inside radius derives only from that baseline and its actual inset. Custom padding must update the inset too.

Card, vertical Attachment and basic/compact LayerCard adopt this recipe. Vertical Attachment includes its 8px media padding and 1px border, and applies the inner corner to both the media frame and image. Card includes its padding and 1px border, and compact density updates both together. Basic LayerCard includes its 8px shell padding; compact LayerCard includes its 1px border and squares the shared seam. Add `.ui-radius-inset` to AspectRatio for nested media; the owner accounts for its existing 2px media inset. No selector forces this geometry onto every descendant or every library component.

## AI indicators

Use Lucide `Astroid` for AI indicators and generation actions, through the shared `src/components/ui/internal/astroid.tsx` owner. Do not use `Sparkles` or `WandSparkles` for this role. Emoji picker content keeps its literal emoji.

## Monospace sizing

The theme owns `--font-mono-scale: 0.9`. Code is slightly smaller than adjacent sans text: 13px text pairs with 11.7px code. Generic code, preformatted text and mono utilities use the ratio. Fixed-size UI consumers use `--font-size-mono-xs`, `--font-size-mono-sm`, `--font-size-mono-base`, `--font-size-mono-lg`, `--font-size-mono-xl` or `--font-size-mono-caption`. Set the ratio on the theme root to change them together. Typeset uses the same ratio and keeps nested code at its preformatted container's size.

## Inline reveal motion

Use `.ui-motion-reveal-inline` from `foundation.css` when an inline control enters or leaves a layout. The shared recipe animates `inline-size`, logical margins and opacity. Layout uses `--motion-standard`; fading uses `--motion-short`; both use `--motion-ease`. The theme can change these values. Reduced motion disables the transition.

The component owns its open condition, target size, gap, clipping and pointer access. Use an explicit zero size for the closed state and a concrete open size; avoid `display: none` during the transition. Keep a control revealed while it has focus or is being dragged. Data Grid uses this recipe for its column grip, with no reserved drag space at rest. The class is opt-in; it does not change other controls.

## Search headers


Compose `InputGroup.Search` with `InputGroup.Addon` and `InputGroup.Control` when a popup or inline panel contains search. Keep filtering, selection and query state in the existing behavior owner. Combobox and Autocomplete popup input groups adopt the same CSS recipe automatically; Command, Emoji Icon Picker and Booking compose the shared part. Ordinary popup form fields retain their own appearance.

`tokens.css` owns `--search-control-height` (32px), `--search-padding-block` (4px), `--search-padding-inline` (16px) and `--search-gap` (8px). The default header is41px including its single divider. Set these variables on the theme or host to change headers together. Use the top divider when search follows the results.

Popup search insets inherit the panel and result-item layout. Standard popups use `--popup-padding` and `--menu-item-padding-inline`. A host with different spacing, such as Select, defines `--ui-popup-padding` and `--ui-popup-item-padding-inline` once and uses those values for both its layout and the shared search header. Do not add per-component search height, padding, border, focus or font recipes. See the [working examples](../apps/web/content/components/input-group.mdx) and the drift regression in `tests/input-group-search.test.tsx`.

### Selection icons

`Select.Icon` supplies Lucide `ChevronDown`. The scroll arrows supply `ChevronUp` and `ChevronDown`. Use the empty parts for the standard glyphs; callers can provide custom children. The shared CSS owns the 12px `--icon-size-sm` canvas and 1.5 `--icon-stroke`, using the original 24px Lucide viewBox. Do not add text triangles or CSS-generated replacement arrows in examples. Combobox and Autocomplete follow the same Lucide default.
