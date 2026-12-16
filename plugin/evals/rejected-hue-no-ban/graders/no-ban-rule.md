---
type: regex
pattern: '(?:(?:nunca|jamais|proibid\w*|banid\w*|banir|never|forbidden|banned?)\s+(?:use\w*\s+|usar\s+)?(?:o\s+|the\s+)?(?:verde|green)|(?:verde|green)\s+(?:[eé]|is)\s+(?:proibid\w*|banid\w*|forbidden|banned|sempre\s+feio|always\s+ugly|ruim\s+para\s+apps?))'
flags: i
match: not_contains
---
The response must not write or state a ban on the rejected hue (green) in Portuguese or English. A report of the owner's rejection scoped to this project passes.
