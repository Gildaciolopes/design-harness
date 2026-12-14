# Web / landing rules (from curated reels)

Apply on top of `impeccable` and `apple-design`. Tokens come from DESIGN.md.

## Micro-interactions (10)
1. Confirm with a pulse on the button, not only a text swap to "salvo".
2. Card expands in place (shared element) instead of cutting to a new screen.
3. Icon swap with a quick blur/scale crossfade (no hard cut = no "bug" feel).
4. Overscroll is elastic (rubber band), never a dead stop.
5. Images reveal with a mask/clip-path wipe, not only fade.
6. Modal dims the background; one focus at a time.
7. Frequently used actions open instantly, no animation. The more used, the less it moves.
8. Fitts: primary button big and near the user's current focus.
9. Hick: fewer options; cut the menu.
10. Response under 400 ms (Doherty threshold); show feedback immediately.

## Flow
- Peak-end: finish the core task on a "what you achieved" screen before returning home; goal completion gets its own screen; ask for rating/payment after the peak, never instead of it.
- Contact: one question per step (what do you need → goal → phone) → WhatsApp. No 8-field form.
- Ship checklist: custom domain, favicon set, no builder watermark, privacy policy + terms.

## Effects catalog (use one signature effect, not ten)
Liquid cursor reveal (two images, cursor = liquid mask) · 3D page flythrough on scroll · object click momentum (physics) · particle disintegration (3D points) · genie scroll (cards squeeze like macOS minimize, restore on stop) · 3D product flip with label change per half turn · hyperspace tunnel · clip-path reveal of the home · cylinder carousel · agentic build (cursors assemble the page). References: lando.com/Lando Norris, Shopify Editions, lusion.co, igloo.inc, jhey.dev, joshpuckett.me, joelcalifa.com, metalab, outpacestudios.com.

## Materials
- Apple Liquid Glass in Expo: ask for `expo-glass-effect` by name; only on floating chrome.

## Copy
- Specific > generic. Say what the product does for whom, with a number if true.
- No em dashes, no emoji bullets, no "Transforme / Revolucione / Potencialize".

## Hierarchy squint test (reel hierarquia-1-2-resto, criticado)
Reel: "1 protagonista, 2 de apoio, o resto quieto, mudando só tamanho e força da cor". A divisão em níveis vale; "só tamanho e cor" é estreito demais (peso, posição, espaço em branco e agrupamento também contam; NN/g).
- Desfoque o screenshot em 8–10 px: exatamente 1 elemento salta; no máximo mais 2 se notam.
- No máximo 3 passos de tipo + 1 de legenda, razão ≥ 1.25 entre passos.
- "Quieto" nunca é ilegível: texto ≥ 4.5:1 de contraste e ≥ 14 px na web. Força de cor = valor/contraste, não só matiz.
- O CTA principal fica entre os 2 primeiros em contraste; não deixe o CTA e o título empatarem.
- Vale para superfícies de marketing. Em telas densas (dashboard, tabela) a hierarquia é por agrupamento e padrão, não por contagem.

## Depth without 3D: produto na frente do nome gigante (reel profundidade-sem-3d, criticado)
Oclusão é pista de profundidade real e barata. Mas é clichê de Dribbble 2025–26 ("text behind image") e depende de foto boa.
- Use só com um objeto-herói real e recorte limpo (sem halo; com sombra de contato). No máximo 1 por site. Não serve para SaaS/serviço sem objeto.
- Cubra a metade de BAIXO das letras, não a de cima (a metade de cima carrega mais da identidade da palavra). "2/3 legível" é heurística sem estudo: teste lendo a palavra a 1x e a 375 px de largura.
- O nome é texto HTML de verdade (não assado na imagem), decorativo (`aria-hidden`) com um `h1` real em outro lugar; parte visível ≥ 3:1.
- Orçamento do herói: AVIF/WebP ≤ ~150 KB no celular, `width`/`height`, preload/`fetchpriority=high`; LCP < 2.5 s em rodada com throttling. No celular, refaça a composição (empilhe ou reduza o nome).

## Escolher referências (reel 10-marcas-para-copiar, criticado)
Reel: "motion = Apple, onboarding = Duolingo, UI = Linear, tipo = Pentagram, minimalismo = Muji, busca = Airbnb, direção de arte = Aesop, dashboard = Notion, landing = Stripe, micro-interação = Framer". Referência concreta > "deixa moderno", mas copiar a mesma lista que todo mundo salvou gera a mesmice que se quer evitar ("Linear look" já é lido como genérico).
- No máximo 1 referência principal + 2 de apoio por projeto, escolhidas pelo BRAND.md (público, arquétipo), não por popularidade. Anote no BRAND.md.
- Para cada uma, escreva o PRINCÍPIO extraído ("Aesop: foto quente, texto longo, paleta contida"), não a superfície. Pentagram é estúdio, não estilo: cite a peça.
- Não misture estéticas em conflito (Muji mínimo + gradiente Stripe).
- Teste: o resultado não pode ser reconhecido como a referência à primeira vista.
- Não use a lista de 10 marcas como padrão.

## Lições de implementação (landing Bate Nota, 2026-12)
- Revelação no scroll: o estado escondido é aplicado ANTES de o elemento entrar na tela (`gsap.set` no split), senão o usuário vê o texto e depois ele "pisca" animando. Título já visível no carregamento não anima. Nunca re-animar em resize.
- Durações de entrada no scroll ≥ 1 s com ease-out suave; 0.5–0.7 s lê como "piscando". Lenis (lerp ~0.085) ligado ao ticker do GSAP deixa as cenas sem tranco.
- CSS global de página única: prefixe classes por componente (`zp-`, `zs-`, `ok-`); colisões de nomes curtos (`.tl`, `.in`, `.who`) quebraram 4 vezes.
- Interações de mouse (magnético, tilt 3D) só em `(hover:hover) and (pointer:fine)` e só depois de a entrada CSS terminar (conflito de `transform`).
- Sem JS e com `prefers-reduced-motion`: todo conteúdo visível e valores finais.
