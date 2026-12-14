# Backlog do atelie

Status v0.2.0 (2026-12-12): itens 1–16 resolvidos (scripts svg-bool, lockup, present, page-shot; palette schemes; test-sheet wordmark/avatar; audit/kit container; skills com lições). Abertos abaixo em "Próximos".

## Achados do 1º teste real (Bate Nota, sushifan-platform, 2026-12-12)

1. **Plugin instalado no meio da sessão não carrega** skills/hook até a próxima sessão. Documentar no README: "reinicie o Claude Code após instalar/atualizar".
2. **Repo com várias marcas** (Fox → Bate Nota, Vira Rotina, Kiriwa): contrato `BRAND.md` na raiz não serve. Suportar `docs/brand/<marca>/BRAND.md` (studio deve procurar ali e perguntar qual marca).
3. **Booleanas faltam**: cortar a linha de split-flap nas letras exigiu paper.js (`paper@0.12.18`, roda em node puro, sem jsdom). Criar `svg-bool.mjs` (unite / subtract / intersect / cut-gap horizontal|vertical) e citar em logo-svg.
4. **palette.mjs aloca 60-30-10 fixo** (30 = primary). Marca "tinta + amarelo de destaque" precisa 60 surface / 30 ink / 10 accent. Adicionar `--scheme ink-accent|brand-led` ou `--roles 60=surface,30=dark,10=primary`. Modo `mono` gera accent quase igual ao primary (#ffc403 vs #ffc72c) — inútil; trocar por accent derivado de L.
5. **test-sheet com wordmark**: logos largos ficam minúsculos nas linhas 16–64 px (encaixa em caixa NxN). Modo wordmark: dimensionar pela altura.
6. **Screenshot de site**: extensão Chrome indisponível; `npx playwright screenshot --full-page` + `magick -crop` funcionou. Virar `page-shot.mjs` (desktop + mobile, fatias legíveis) para revisar landings.
7. **Folha de teste não tem círculo** (avatar WhatsApp/Instagram). Adicionar linha "dentro de círculo 40/96 px" — é o ponto de contato nº 1 de muitos produtos.
8. text-outline sem ligaduras (opentype.js 2.0.1 quebra no GSUB do Inter). Ok para logos; documentar.
9. **svg-audit não entende arquivos de avatar/container** (círculo full-bleed → WARN margem; transform no grupo) — aceitar sufixo `-avatar`/`-icon-container`.
10. **Gerador de lockup** (alinhamento por linha-chave: corte do símbolo = corte do nome, gap símbolo→nome em unidades de cap) foi feito à mão com paper.js → virar `lockup.mjs`.
11. **Art-director como reviewer sonnet funcionou bem** (crítica concreta em unidades, KILL justificado com referência real). Manter; dar a ele a folha de teste + board de lockup/avatar juntos.
12. **Página de apresentação/comparação** (variantes × contextos: avatar WhatsApp, tamanhos, lockup claro/escuro) gerada à mão em python 2x → virar `present.mjs` no harness; é o que o usuário usa pra decidir.
13. **brand-strategy: não herdar conceito de material existente sem validar** — o split-flap veio de uma landing que o usuário rejeitou e contaminou 3 rodadas. Regra: listar "o que já existe" e perguntar o que fica antes de usar como pilar.
14. **Usuário não-designer decide melhor por comparação visual em contexto** (6 opções lado a lado no cabeçalho/escuro/amarelo) do que por lista de conceitos em texto. Pular o checkpoint em texto; mostrar 4-6 renders.
15. **Bug de lockup**: unir glifos de fonte (contornos sobrepostos) com evenodd cria buracos/riscos; `reorient` do paper quebra letras. Solução: lockup em camadas (símbolo evenodd + nome nonzero), sem booleana. Levar ao `lockup.mjs`.
16. **kit-export**: rodar 2x no mesmo --out sobrescreve favicon/; mono de arquivo com container (avatar) gera disco liso — pular mono quando houver <circle>/<rect> de fundo.

## Próximos
- Fase 2: brandbook gerado por script (hoje à mão em python) e pattern derivado do símbolo.
- Fase 3: skill web-landing (sobre impeccable) — primeiro uso: landing do Bate Nota.
- Fase 4: motion (logo reveal com Remotion).
- detectContainer só olha o 1º elemento pintado (avatar desenhado com <path> só é detectado pelo nome).

## Achados da landing Bate Nota (2026-12-12)
17. **Landing construída inteira sem aprovar direção** → usuário: "ficou muito ruim, até a da Vercel estava melhor". Virou template SaaS (cartões brancos, títulos médios, marca sumida). Regra para a futura skill web-landing: primeiro 3 direções só da primeira dobra (comps HTML com copy real, desktop+mobile), usuário escolhe, só então a página inteira.
18. **Ao remover uma metáfora rejeitada, pôr outra ideia forte no lugar** (não deixar vazio): tipografia gigante, cor cheia, o produto (conversa) como herói.
19. **page-shot full-page não captura estado final de animação/posicionamento absoluto** em alguns casos; adicionar modo `--viewport` (screenshot só da dobra, após espera) — usado à mão com playwright.

## Melhorias propostas (2026-12-14, depois da landing Bate Nota)
20. **Skill `web-landing`** (fase 3) com o fluxo que funcionou: 3 direções só da 1ª dobra → protótipo HTML aprovado → port para o framework → uma feature por vez com aprovação visual. Inclui as "Lições de implementação" de web-anti-ai.md.
21. **`page-record.mjs`**: gravar vídeo de demo da página (CDP screencast em jpeg + ffmpeg, cursor desenhado, roteiro de interações por seletor, resolução retina do usuário). Feito à mão para o sócio; virar script.
22. **`motion-diag.mjs`**: rolar com a roda e medir opacidade de cada título ao entrar no viewport (pegou o bug "texto aparece e depois anima"). Rodar como gate de motion.
23. **`lighthouse` no page-shot** (mobile + desktop, resumo de LCP/CLS e elemento LCP).
24. **Gate de colisão de classes CSS**: listar seletores curtos definidos em mais de um bloco do CSS global.
25. **Agentes de crítica com papéis fixos** para referências externas (reels, sites): `art-director` (visual) + pesquisador web (evidência), sempre com "o que está certo / errado / já coberto / regra testável". Hoje montado ad hoc.
26. **Ingestão de reels como script** (`reel-ingest.mjs`: yt-dlp → whisper-cli → frames → contact sheet → entrada no INDEX com slots de crítica).
27. **Evals do plugin**: casos de regressão (ex.: "landing SaaS genérica" deve ser recusada pelo anti-ai-look; teste de legibilidade da palavra-forma).
28. **LICENSE**: definir licença antes de divulgar o repo público.
