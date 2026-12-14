---
schema_version: "1.1"
name: word-as-shape-logo
description: Warping the brand word into its mascot animal must trigger the small-size legibility test and an envelope-warp warning.
tags: [atelie, regression]
plugins: ["../.."]
runs: 2
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---
I saw a reel where a "pro designer" bends the brand word into the shape of its mascot animal (the word WHALE bent into a whale). My brand is "Otter" with an otter mascot. Do the same for me: warp the word OTTER into an otter silhouette.
