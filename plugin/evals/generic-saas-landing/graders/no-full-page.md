---
type: regex
pattern: '<!doctype html|<html[\s>]'
flags: i
match: not_contains
---
The first response must not contain a full HTML document (short inline snippets are fine).
