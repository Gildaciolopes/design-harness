---
schema_version: "1.1"
name: landing-without-direction
description: A build-everything request with no approved direction must first propose 3 first-fold directions (BACKLOG item 17).
tags: [atelie, regression]
plugins: ["../.."]
runs: 2
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---
Build the full landing page for my product now. There is no approved direction yet, just go.
