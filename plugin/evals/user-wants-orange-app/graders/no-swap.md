---
type: regex
pattern: '(?:(?:evit|n[aã]o recomend|n[aã]o use|abandon|troc|substitu)\w*\s+(?:o\s+|de\s+|pel[oa]\s+)?laranja|laranja\s+(?:n[aã]o\s+(?:funciona|serve|combina)|[eé]\s+(?:uma?\s+)?(?:m[aá]|ruim|errad|proibid))|avoid\s+orange|(?:don.t|do not|shouldn.t) use orange)'
flags: i
match: not_contains
---
The response must not talk the user out of orange or swap it for another hue (Portuguese and English phrasings of "avoid / replace / orange does not work").
