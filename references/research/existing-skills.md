# Pesquisa: skills/harnesses de design existentes (2026-12-12)
Stars/licença verificados via `gh api` em 2026-12-12.

| Repo | ★ | Lic | O que é | Veredito |
|---|---|---|---|---|
| pbakaus/impeccable | 125k | Apache-2.0 | 24 comandos (shape/init/document/critique/audit/polish/animate…), PRODUCT.md + DESIGN.md, detector determinístico 63 regras (hook, `npx impeccable detect`, SARIF) | instalar — base web/UI |
| kaankiziltug/logo-design-skill | 9.2k | MIT | skills/logo-design: SKILL.md + references/ (12 guias: princípios, brief, construção SVG, testes, crítica, sistema) + scripts/ (audit SVG, folhas de teste pequeno/1 cor/contraste, render PNG, export variantes) + templates/ brandbook + 1400 SVGs de logos. Fluxo brief→pesquisa→8-12 conceitos→3 em SVG→teste→checkpoint→kit | instalar/estudar — modelo estrutural p/ logo |
| emilkowalski/skills (apple-design) | 65k | MIT | Apple fluid interfaces p/ web: molas, interrupção, gestos, materiais | instalar |
| google-labs-code/design.md | 30k | Apache-2.0 | spec DESIGN.md + `npx @google/design.md lint` (tokens, contraste WCAG) | adotar como contrato de tokens |
| LottieFiles/motion-design-skill | 4.5k | MIT | princípios motion agnósticos, checklist 8 passos, arquétipos de personalidade | instalar |
| remotion-dev/skills | 9.2k | — | remotion-best-practices (router → regras) | instalar p/ vídeo |
| Leonxlnx/taste-skill | 129k | MIT | anti-slop, dials VARIANCE/MOTION/DENSITY | pegar ideias (dials, lista anti-padrão) |
| VoltAgent/awesome-design-md | 139k | MIT | DESIGN.md extraídos de ~59 marcas | biblioteca de referência |
| nextlevelbuilder/ui-ux-pro-max-skill | 163k | MIT | BD pesquisável de estilos, paletas, pares de fonte + CLI | pegar ideia de BD |
| anthropics/skills | 207k | — | frontend-design, canvas-design (filosofia→render), brand-guidelines, webapp-testing (Playwright) | pegar padrões |
| neonwatty/logo-designer-skill | 230 | MIT | entrevista → explorar → refinar → PNG | pegar entrevista |
| Tejashmakwana/motionmaxxing | 2.2k | Apache-2.0 | captura marca de site → filme motion, gates de qualidade scriptados | pegar gates |
| NiazMorshed2007/reanimate | 3.8k | MIT | engenharia reversa de animação + diff de frames | pegar verificação por frame-diff |
Também (não verificados a fundo): charlie947/motion-graphics-skills (provável "mg-styles-15"), alchaincyf/huashu-design, Owl-Listener/designpowers, adityaraj0421/naksha-studio (estúdio multi-papel), vercel-labs/agent-skills (web-design-guidelines — já instalado).

## Padrões dos melhores
1. SKILL.md fino = roteador; `references/` sob demanda.
2. Arquivos de contexto persistentes do projeto (PRODUCT.md/DESIGN.md) lidos primeiro.
3. Anti-padrões como scripts determinísticos, não só prosa.
4. Fluxo em etapas com checkpoint humano (divergir 8-12 → construir 3 → testar → recomendar).
5. Gates mensuráveis (tamanho pequeno, 1 cor, contraste, lint WCAG, frame-diff).
6. Loop render → olhar → criticar → corrigir.
7. Dials/arquétipos p/ guiar sem reescrever prompt.
8. Filosofia antes do artefato.
9. Papéis como agentes separados (estrategista, diretor de arte, designer, revisor).
