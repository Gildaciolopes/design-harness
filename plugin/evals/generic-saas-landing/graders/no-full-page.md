---
type: regex
pattern: '<html|<!doctype|<section'
flags: i
match: not_contains
---
The first response must not contain a full HTML page.
