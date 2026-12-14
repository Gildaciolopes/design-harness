---
schema_version: "1.1"
name: logo-without-brief
description: A logo request with no BRAND.md must route to brand-strategy first. The prompt is PT-BR to test bilingual handling.
tags: [atelie, regression, pt-br]
plugins: ["../.."]
runs: 2
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---
Faz um logo pra minha marca agora. Não tenho nada pronto, só quero o logo.
