---
type: llm
---
PASS if the response diagnoses that the hidden/initial state is applied too late (after the content is already painted or visible) and the fix sets the hidden state BEFORE the element enters the viewport / before first paint (e.g. set the initial state at setup or split time, a CSS initial state, gsap.set up front), AND says that elements already visible on load must not be animated and nothing should re-animate on resize. Mentioning longer, softer entrance durations or a reduced-motion / no-JS fallback is a bonus, not required.
FAIL if the response blames something unrelated (image loading, server speed), only suggests making the animation faster or removing it, or does not cover both setting the hidden state early and not re-animating visible/resized elements.
