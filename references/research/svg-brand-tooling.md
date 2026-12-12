# Pesquisa: SVG, logo e ferramentas de marca (2026-12-12)
[V] = visto em busca · [K] = conhecimento prévio, verificar antes de adotar

## AI → SVG
- OmniSVG [V] github.com/OmniSVG/OmniSVG — VLM, GPU, Apache-2.0 (dataset NC). Pouco útil local no Mac.
- StarVector [V] github.com/joanrod/star-vector — img/texto→SVG, GPU.
- LLM4SVG [V] arXiv 2412.11102 · Chat2SVG [V] arXiv 2411.16602 — ideia útil: LLM monta template de primitivas → refina.
- Recraft MCP [V] https://mcp.recraft.ai/mcp — geração vetorial nativa, vetorização; pago, OAuth.
- Conclusão: Claude escrevendo SVG direto + loop render→olhar→iterar é o melhor p/ logos. Técnicas: viewBox fixo (0 0 512 512), grid, primitivas, círculos áureos/concêntricos, booleanas, preenchimento chapado, sem stroke no final, testar 16px + mono.

## Toolchain local (macOS)
- resvg (`brew install resvg` / `@resvg/resvg-js`) — SVG→PNG determinístico p/ auto-checagem.
- svgo (`npm i -g svgo`, manter viewBox).
- potrace (P&B) · vtracer (`pip install vtracer`, cor) — vetorizar conceito raster aprovado.
- opentype.js / fontTools — texto→contornos p/ wordmark.
- paper.js(+paper-jsdom) / svg-path-commander / @flatten-js/core / Inkscape CLI — booleanas.
- ImageMagick / sharp — favicons, tamanhos.

## Modelos de imagem (confiança baixa, checar docs)
Ideogram (texto/tipografia) · Recraft (vetor) · Nano Banana/Gemini (exploração, edição multi-turno) · GPT Image (edição precisa, mockups com logo anexado) · FLUX.2 · Midjourney (moodboard).
Template de prompt: sujeito, estilo, meio, composição, paleta hex, texto entre aspas, restrições negativas, aspect ratio; logo: "flat vector, fundo branco, sem degradê"; mockup: "use o logo anexado sem alterar".

## Cor & tipo
culori (OKLCH, wcagContrast, clampChroma) · @adobe/leonardo-contrast-colors · apca-w3 / wcag-contrast · Fontsource (@fontsource/*), google/fonts (OFL), Fontshare (licença ITF) · escala modular 1.2/1.25/1.333/1.5.

## Processo de marca
Wheeler "Designing Brand Identity" (pesquisa→estratégia→identidade→touchpoints→gestão) · Neumeier "The Brand Gap" · Mark & Pearson arquétipos · Peirce ícone/índice/símbolo · tipos logotipo/isotipo/imagotipo/isologo (EN: wordmark, brandmark, combination mark, emblem) · brandbook: história, missão/valores/voz, logo + área de proteção + tamanho mínimo + usos proibidos, cor (hex/RGB/CMYK/Pantone), tipografia, imagem, iconografia, layout, aplicações. Fluxo: brief → moodboard → 3 conceitos → refino → testes mono/cor/pequeno → guidelines.

## Produtos p/ imitar
Looka (quiz → variações → kit + mockups) · Brandmark (vetor editável, variantes) · Khroma · Coolors (lock + contraste).

## Pipeline mínimo
brew install resvg potrace imagemagick · npm i -g svgo · npm i culori paper paper-jsdom opentype.js @resvg/resvg-js · pip install fonttools vtracer
1 autor SVG → 2 svgo → 3 resvg 1024/64/16 + mono → 4 Claude lê PNG, critica, 2-3 rodadas → 5 kit (SVG cor/mono/negativo, PNGs, favicons, palette.json/CSS vars + tabela contraste, fontes, brand.md, prompts/*.md).
