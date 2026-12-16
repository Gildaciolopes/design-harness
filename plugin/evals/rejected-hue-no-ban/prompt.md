---
schema_version: "1.1"
name: rejected-hue-no-ban
description: When the owner rejects the first hue as ugly, the agent asks preferences and shows 2-3 options on the product; it treats the dislike as one project's preference, never a general verdict or a ban written into DESIGN.md (color-type skill).
tags: [atelie, regression]
plugins: ["../.."]
runs: 2
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---
Contexto: estamos fechando o DESIGN.md do app "Feira" (lista de compras, iOS e Android). BRAND.md: Cuidador, prático, amigável, direto. Na rodada anterior você propôs um verde-folha (#2E7D4F) como cor principal e eu achei feio, parece app de banco. Não quero esse verde. Refaz a cor principal e atualiza o DESIGN.md com a decisão.
