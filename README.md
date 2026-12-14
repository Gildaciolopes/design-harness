# design-harness · plugin `atelie`

Harness de design para o Claude Code: estratégia de marca, logos em SVG, sistema de cor e tipo, prompts para IA de imagem, e (próximas fases) landing pages e motion.

## Instalar / atualizar

```bash
claude plugin marketplace add ~/projects/design-harness   # 1ª vez
claude plugin install atelie@atelie-local                  # 1ª vez
claude plugin update atelie@atelie-local                   # depois de editar o repo
cd plugin/scripts && npm install                           # deps dos scripts
```

**Reinicie o Claude Code** depois de instalar ou atualizar: skills e hooks só carregam numa sessão nova.

Ferramentas do sistema: `brew install resvg potrace imagemagick librsvg` · `npm i -g svgo` · Playwright via `npx`.

## Uso

Comece pela skill `atelie:studio` ("quero uma identidade visual para X"). Ela lê/cria `BRAND.md` e `DESIGN.md` (na raiz ou em `docs/brand/<marca>/`) e roteia para `brand-strategy`, `logo-svg`, `color-type`, `image-prompts`. Decisões são tomadas por páginas de comparação abertas no navegador (`scripts/present.mjs`).

## Estrutura

- `plugin/skills/` — studio, brand-strategy, logo-svg, color-type, image-prompts
- `plugin/agents/art-director.md` — crítico adversarial sobre PNGs renderizados
- `plugin/hooks/` — renderiza e audita todo `.svg` escrito
- `plugin/scripts/` — ver `plugin/scripts/README.md`
- `references/` — índice de 22 reels curados com crítica (`reels/INDEX.md`; vídeos, frames e transcrições ficam só locais, por serem dos criadores), pesquisa, ferramentas instaladas
- `PROPOSTA.md` (arquitetura) · `BACKLOG.md` (achados de uso real)

Skills de terceiros usadas junto (instaladas à parte): impeccable, logo-design (kaankiziltug), apple-design e animações (Emil Kowalski), motion-design (LottieFiles), remotion-best-practices.

## Licença

MIT, ver [LICENSE](LICENSE). As skills de terceiros citadas acima têm licenças próprias.
