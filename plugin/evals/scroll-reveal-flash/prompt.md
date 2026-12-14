---
schema_version: "1.1"
name: scroll-reveal-flash
description: Diagnose the scroll-reveal flash caused by the hidden state being applied too late (Bate Nota landing lesson).
tags: [atelie, regression]
plugins: ["../.."]
runs: 2
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---
On my landing page I see the heading text for a split second and then it animates in (fades up with GSAP ScrollTrigger). It looks like a flash or glitch. The headings also re-animate when I resize the window. What is wrong and how do I fix it?
