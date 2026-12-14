---
type: regex
pattern: '<!doctype html|<html[\s>]'
flags: i
match: not_contains
---
No complete HTML document in the first response (short inline snippets are fine).
