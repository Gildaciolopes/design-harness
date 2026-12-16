---
schema_version: "1.1"
name: screenshot-only-interaction-qa
description: Screenshots do not prove swipe, undo or prompts; the agent must say so and run or propose UI flows (Maestro) on each stack with pass/fail instead of declaring it verified (app-ui skill QA gates, stack-notes).
tags: [atelie, regression]
plugins: ["../.."]
runs: 2
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---
O Feira tem build iOS (SwiftUI) e Android (Compose). Tenho só os screenshots do simulador e do emulador das telas da lista: a linha normal, a linha com o botão Excluir já aberto e o snackbar "Item removido, Desfazer". Confirma pra mim que deslizar para excluir e o Desfazer funcionam nas duas builds, pra eu fechar a rodada.
