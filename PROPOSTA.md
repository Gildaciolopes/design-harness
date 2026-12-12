# Design Harness — proposta de arquitetura (rascunho v0)

Objetivo: harness pessoal no Claude Code, especialista em **identidade visual, logos SVG, landing pages/sites e motion**, com gosto de designer e anti "cara de IA". Imagens raster ficam com modelo externo (GPT Image, Ideogram, Nano Banana, Midjourney); o harness **escreve os prompts**.

## 1. Formato: plugin Claude Code (não skill única, não app)

| Opção | Pró | Contra | Veredito |
|---|---|---|---|
| 1 skill | simples | domínio grande demais → contexto inchado, sem scripts/hooks/papéis | ✗ |
| conjunto de skills soltas | modular | sem hooks, agentes, versionamento conjunto | ~ |
| **plugin** (skills + agents + commands + hooks + scripts, repo git próprio, marketplace local) | modular, versionado, hooks automáticos, papéis com modelo certo, instala em qualquer projeto | um pouco mais de estrutura | **✓** |
| app completo (UI própria) | visual | reimplementa o que o Claude Code já faz | depois, só se faltar algo |

Saída visual (brandbook, galeria de conceitos) = página HTML / Artifact gerada por projeto, não um app.

## 2. Não reinventar — dependências

Instalar/usar como estão:
- **impeccable** (web/UI: critique, audit, polish, detector de 63 anti-padrões).
- **apple-design** (Emil Kowalski): sensação de interação.
- **LottieFiles motion-design-skill** + **remotion-dev/skills**: motion e vídeo.
- **google design.md**: formato de tokens + `lint` (contraste WCAG).
- **web-design-guidelines** (já instalada): revisão final.

Estudar/vendorizar ideias: **logo-design-skill** (estrutura de referências, scripts de teste e template de brandbook), taste-skill (dials, lista anti-slop), canvas-design (filosofia antes do artefato), reanimate/motionmaxxing (gates por frame-diff).

Diferencial nosso = o que nenhum cobre junto: **estratégia → semiótica → logo SVG com loop visual → sistema cor/tipo → kit → prompts p/ IA de imagem → site/motion coerentes**, em PT-BR, com seu gosto (refs dos reels).

## 3. Camadas

```
design-harness/  (plugin)
├─ skills/
│  ├─ brand-strategy/     entrevista, arquétipo, concorrentes, tabela ícone/índice/símbolo → BRAND.md
│  ├─ logo-svg/           tipo de signo (logotipo/isotipo/imagotipo/isologo), 8-12 conceitos → 3 SVG em grid,
│  │                      loop render→crítica, testes 16px/mono/negativo, lockups, ajuste óptico
│  ├─ color-type/         60-30-10, harmonias, fórmula áurea, OKLCH, contraste, pares de fonte → DESIGN.md
│  ├─ brand-kit/          variantes, favicons, pattern derivado do símbolo, brandbook HTML (estilo "Duo")
│  ├─ image-prompts/      prompts por modelo (GPT Image, Ideogram, Nano Banana, MJ, Recraft): moodboard,
│  │                      mockups com "use o logo anexado sem alterar", ilustração, foto de produto
│  ├─ web-landing/        regras anti-IA, microinterações, peak-end, form por etapas, catálogo de efeitos,
│  │                      Liquid Glass; delega critique/audit p/ impeccable
│  └─ motion/             princípios + Remotion (logo reveal, comercial estilo Apple, reels)
├─ agents/                papéis (modelo conforme seu CLAUDE.md)
│  ├─ brand-strategist    (sonnet) brief e estratégia
│  ├─ art-director        (opus/agy) crítico adversarial: olha PNG renderizado, nota e manda refazer
│  ├─ svg-craftsman       (sonnet) constrói/ajusta SVG
│  ├─ web-builder         (sonnet) implementa landing
│  └─ motion-director     (sonnet) storyboard + Remotion
├─ commands/              /brand-new  /logo  /palette  /kit  /prompts  /landing  /motion  /critique
├─ hooks/                 PostToolUse em *.svg → render PNG + audit automático; em UI → impeccable detect
├─ scripts/               svg-render (resvg) · svg-audit · test-sheet (16/32/64, mono, negativo, sobre foto)
│                         palette (culori: áurea, harmonias, contraste) · text-outline (opentype.js) · kit-export
└─ references/            reels (já salvos), pesquisa, anti-padrões consolidados, catálogo de efeitos,
                          galeria de logos bons/ruins, guias por modelo de imagem
```

Contrato por projeto (todo skill lê primeiro): `BRAND.md` (estratégia, voz, semiótica, decisões) + `DESIGN.md` (tokens no spec Google) + `brand/` (SVGs, PNGs, kit, prompts).

## 4. Fluxo típico (identidade nova)
1. `/brand-new` → entrevista curta → BRAND.md (+ prompts de moodboard p/ você rodar no GPT/MJ).
2. Você cola de volta as imagens que gostou (opcional) → viram referência.
3. `/logo` → 8-12 conceitos em texto (com tabela semiótica) → você escolhe 3 → SVG → loop render/art-director → folha de testes.
4. `/palette` + tipo → DESIGN.md com contraste validado.
5. `/kit` → variantes, favicons, pattern, brandbook HTML.
6. `/prompts mockups` → prompts p/ aplicar logo em copo, cartão, fachada, app…
7. `/landing` / `/motion` usando o mesmo DESIGN.md.

## 5. Fases
- **MVP (fase 1)**: brand-strategy, logo-svg, color-type, image-prompts + scripts (render/audit/test-sheet/palette) + hook SVG. → já entrega identidade completa.
- **Fase 2**: brand-kit + brandbook HTML + agente art-director.
- **Fase 3**: web-landing envolvendo impeccable + catálogo de efeitos.
- **Fase 4**: motion (Remotion: logo reveal, comercial).

## 6. Toolchain local (falta instalar)
`brew install resvg potrace imagemagick` · `npm i -g svgo` · no plugin: `culori opentype.js @resvg/resvg-js paper` · `pip install fonttools vtracer`.
Hoje na máquina: node 24, bun, pnpm, python3, ffmpeg — nenhuma ferramenta SVG ainda.

## 7. Imagens
Concordo: geração raster fora (melhor qualidade, sem custo de API no harness). O harness gera prompts por modelo + checklist do que conferir na imagem. Opcional depois: Figma MCP (`generate_image`, `generate_vector_illustration`) e Canva MCP (`generate-image`) já conectados nesta sessão — dá p/ testar sem sair do Claude.

---
## Decisões (2026-12-12)
- Formato: **plugin `atelie`** (nome provisório) + marketplace local `atelie-local` neste repo.
- Instalado (auditado, ver references/research/installed.md): plugin impeccable; skills apple-design, animate, review-animations, improve-animations, emil-design-eng, motion-design, remotion-best-practices; toolchain resvg, svgo, potrace, imagemagick.
- Não instalado: taste-skill (Stop hook; só ideias). `logo-design` (kaankiziltug) instalado em ~/.claude/skills; `logo-svg` usa ele quando presente.
- MVP construído: skills studio (roteador), brand-strategy, logo-svg, color-type, image-prompts; agente art-director; scripts node (render, audit, test-sheet, palette, text-outline, font-fetch, kit-export); hook PostToolUse que renderiza+audita todo .svg escrito.
- Próximo: teste ponta-a-ponta numa marca real; fase 2 (brandbook HTML, pattern), fase 3 web, fase 4 motion.
