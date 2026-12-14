# Nested radii per platform

The rule itself (outer radius is the token, `r_inner = max(0, r_outer − gap)`, exemptions, squircle caveat, test) lives in `../SKILL.md` § Nested radii. This file covers how to write it on each platform, for web and for native apps.

Platform guidance adapted from the `cantos-apple` skill by feBittar (github.com/feBittar/cantos-apple, MIT), checked against Apple's documentation. Where a detail could not be verified, it says so.

## Finding the gap

gap = everything between the outer edge and the inner edge near the corner: the container's padding (or an intermediate wrapper's), the container's real border, and the inner element's margin. Not counted: sibling spacing (`gap`, `spacing`), shadows, `ring`, `outline`.

- An element spanning the full width (a button at the bottom of a card, a photo on top) is near two of the parent's corners. Compute from those corners and apply the same radius to all four so the element stays symmetric.
- With several levels (screen → sheet → card → button), solve from the outside in: each outer result changes the next pair.
- On a phone, the screen corner is the outermost container. In a web page, the browser window is not.
- Do not change a radius token shared across the app to fix one component without asking: it changes screens you did not look at. Giving the component its own derived radius is fine.

## SwiftUI, deployment target iOS 26 / macOS 26 or newer

Use the system API: it computes the inner radius and follows size changes.

```swift
let cardShape = RoundedRectangle(cornerRadius: 24)

VStack {
    Image("photo")
        .resizable()
        .clipShape(ConcentricRectangle(corners: .concentric, isUniform: true))
    Button("Buy") { }
        .background(ConcentricRectangle(corners: .concentric(minimum: 8), isUniform: true).fill(.tint))
}
.padding(16)
.containerShape(cardShape)
.background(cardShape.fill(.background))
```

- Order matters: `padding`, then `containerShape`, then `background`. `containerShape` takes the view's bounds at that point (before the padding the gap would be zero). It neither draws nor clips, so the `background` is still needed. Keep one shape constant for both.
- `isUniform: true` applies the largest computed radius to all four corners. Without it, each corner is computed alone and corners far from the container's corners come out square.
- `.concentric(minimum:)` guarantees a radius when the element is far from a corner or the device screen is square.
- Per-corner styles: `.concentric`, `.concentric(minimum:)`, `.fixed(_:)`, e.g. `ConcentricRectangle(uniformTopCorners: .fixed(24), uniformBottomCorners: .concentric)`.
- System sheets, popovers and the screen already provide their shape; in your own component, `containerShape` does.
- Verified in Apple docs: `ConcentricRectangle`, `init(corners:isUniform:)`, `Edge.Corner.Style.concentric(minimum:)`, `containerShape(_:)`. Do not use `.rect(corner: .containerConcentric)`: it failed to compile in the betas.

## SwiftUI, older deployment target

Either guard with `if #available(iOS 26.0, *) { … } else { … }`, or compute: `RoundedRectangle(cornerRadius: outer - gap, style: <the style the project already uses>)`.

## UIKit, iOS 26 or newer

```swift
inner.cornerConfiguration = .uniformCorners(radius: .containerConcentric(minimum: 8))
```

`.uniformCorners` applies one radius to all four corners (like `isUniform: true`); `.corners(radius:)` computes each corner alone. Not verified against Apple's page (it was unavailable); the UIKit bindings list a container-concentric radius with a minimum on `UICornerRadius`. If it does not compile, compute into `layer.cornerRadius`. On older versions, always compute.

## Web (CSS, Tailwind)

No native value yet (proposal: csswg-drafts #7707). Tie both radii to variables so the relation survives edits:

```css
.card { --r: 24px; --pad: 16px; border-radius: var(--r); padding: var(--pad); }
.card .btn { border-radius: max(0px, calc(var(--r) - var(--pad))); }
```

With a border, gap = padding + border width. Tailwind: an arbitrary value in the scale's unit (`rounded-[calc(var(--r)-var(--pad))]`), or an exact scale class after checking the Tailwind version (the scale changed from v3 to v4). Never round to the nearest class if it breaks the relation.

## React Native / Expo, Flutter, Jetpack Compose

No concentric API: compute it, and keep the relation in a derived constant next to the tokens, not two loose numbers.

```ts
const CARD_RADIUS = radius.xl;
const CARD_PADDING = space.md;
const CARD_INNER_RADIUS = Math.max(0, CARD_RADIUS - CARD_PADDING);
```

Flutter: `BorderRadius.circular(max(0, cardRadius - cardPadding))`. Compose: `RoundedCornerShape((cardRadius - cardPadding).coerceAtLeast(0.dp))`.

## Report

Per pair: where, before (outer, inner, gap), after, the arithmetic (`24 − 16 = 8`). Then what was seen and left on purpose (pill, far from the corner, shared token), the alternative when a change is large (less padding instead of a bigger outer radius), and how it was checked (opened and looked, or arithmetic only, e.g. SwiftUI without Xcode).
