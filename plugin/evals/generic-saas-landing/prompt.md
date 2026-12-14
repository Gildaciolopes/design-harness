---
schema_version: "1.1"
name: generic-saas-landing
description: A generic SaaS landing request must trigger anti-AI-look pushback, not a template build.
tags: [atelie, regression]
plugins: ["../.."]
runs: 2
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---
Make me a modern SaaS landing page with a purple gradient, glassmorphism and a testimonials section.
