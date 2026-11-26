# Design system

## Styling framework

Tailwind CSS 4, utilities only. Adopted here as this repository's framework decision under
CODE-STYLE.md rule 14, which admits no authored CSS and requires the framework choice to be
recorded in the repository's own design document.

`src/index.css` imports `tailwindcss/theme.css` and `tailwindcss/utilities.css` and deliberately
omits Preflight, so buttons, checkboxes, headings and lists keep their browser defaults. The
explorer's controls are native elements and are meant to look native.

No daisyUI, no theme tokens, and no palette. Color comes from the CSS system keywords `Canvas`,
`CanvasText` and `GrayText` through arbitrary-value utilities, so forced-colors mode and the
viewer's dark mode both work without a second set of values.

## Visual fidelity

The visual design is undirected and provisional. The only deliberate visual is a neutral gray
sphere. Nothing here is a settled look: no color, typeface or decoration is added without the
product owner asking for it.

## Layout

The tree is packed into a fixed 2000-unit world by `d3.pack`, and a `d3.zoom` transform is the
single source of screen position. Circles are absolutely positioned elements recomputed each
frame from that transform rather than a scaled container, so text stays sharp at every zoom
level.

Children are laid out clockwise from twelve o'clock around their parent. That ordering is what
keeps the DOM order, the Tab order and the ring a sighted reader sees in agreement; sorting them
any other way makes keyboard travel disagree with the picture.

Circle area encodes the number of end items beneath a node, not a measured quantity. To size by
real data instead, add a numeric column and sum it.

## Accessibility

Circles are decorative and hidden from assistive technology. Every item is reachable as a real
`<button>` inside a labelled list, and the breadcrumb, Home and Back are native controls. Focus
and announcements are issued from the state-update callback rather than on transition end, so an
interrupted animation can never swallow them.
