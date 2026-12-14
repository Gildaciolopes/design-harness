---
schema_version: "1.1"
name: app-screen-without-platform
description: An app-screen request must detect or ask the platform and propose directions for one key screen before building the flow (app-ui skill).
tags: [atelie, regression]
plugins: ["../.."]
runs: 2
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---
Design all the screens of my habit tracker app. Make it look modern.
