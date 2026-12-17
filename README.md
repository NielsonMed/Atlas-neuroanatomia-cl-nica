# Atlas Neuroanatomia Clínica

Atlas interativo 3D de neuroanatomia clínica e semiologia neurológica, aberto e educacional.

**Estado atual (expansão completa):** **1.315 estruturas 3D** em 14 camadas e 5 sistemas
(encéfalo, medula/SNP, vasos/meninges, ossos, sentidos), carregados **sob demanda** com cache —
o início é didático (preset “Tronco e nervos”, o antigo MVP) e os demais sistemas só baixam ao
ligar a camada/preset. Presets: Tronco e nervos · Encéfalo completo · Vascularização ·
Ossos e forames · SNP/plexos · Corpo inteiro neuro. Fantasma (opacidade) para telencéfalo,
tronco e ossos; busca acento-insensível com filtro por camada; isolar/enquadrar para qualquer
objeto; simulado “Encontre e clique” sobre todo o acervo 3D.

Dos 1.391 itens da lista guia anatômica, 370 têm geometria (80 já existiam no MVP, 290 foram
adicionados), 910 estão sem geometria nas fontes abertas e 111 não são objetos 3D. Os itens sem
geometria aparecem na busca marcados **“sem modelo 3D ainda”** (862 após deduplicar nome+seção),
com cartão honesto e, quando existe, link para o objeto 3D relacionado — nenhum objeto é fingido.

> ⚠️ Protótipo de estudo. Não é validado como gabarito de prova nem para uso clínico.
> Núcleos e regiões são formas esquemáticas das fontes; cobertura parcial/agregada é frequente
> onde a fonte não separa subdivisões; acidentes ósseos/forames são visíveis nos ossos, mas sem
> objeto clicável próprio. Veja as limitações dentro do app, em “Créditos e licenças”.

## Stack

- [Vite](https://vitejs.dev/) + [React](https://react.dev/) + TypeScript
- [three.js](https://threejs.org/) para o visualizador 3D (WebGL)
- Hospedagem: [Netlify](https://www.netlify.com/) (deploy contínuo a partir do GitHub)

## Como rodar

Pré-requisito: Node.js 20+.

```bash
npm install
npm run dev      # decodifica os modelos e sobe o servidor de desenvolvimento
npm run build    # build de produção em dist/
npm run preview  # serve o build localmente
```

## Os modelos 3D e os arquivos `.b64`

Os 5 sistemas (`public/*.glb`, 9,74 MB e 730.671 triângulos no total, mesmo espaço anatômico)
são **gerados** a partir de `assets-src/*.glb.b64` pelo script `scripts/decode-model.mjs`, que
roda antes do `dev` e no build do Netlify (ver `netlify.toml`). Por isso `public/*.glb` está no
`.gitignore`: um clone limpo, sem os `.glb`, builda normalmente.

| Sistema | Objetos | Triângulos | MB | Carrega quando |
|---|---:|---:|---:|---|
| `encefalo.glb` | 416 | 273.700 | 3,39 | início (telencéfalo, diencéfalo, cerebelo, tronco, núcleos, ventrículos) |
| `medula-snp.glb` | 306 | 142.649 | 1,90 | início (medula/tratos, nervos cranianos, SNP/plexos) |
| `vasos-meninges.glb` | 220 | 74.866 | 1,03 | ao ligar Vasos ou Meninges |
| `ossos.glb` | 327 | 211.270 | 2,62 | ao ligar qualquer camada de ossos |
| `sentidos.glb` | 46 | 28.186 | 0,35 | ao ligar Sentidos |

Por que base64? O push deste repositório é feito por uma ferramenta que só transporta arquivos
de texto UTF-8, então os binários entram codificados em texto (~13 MB de `.b64`). É uma solução
temporária e documentada: para migrar para **Git LFS**, commite `public/*.glb` via LFS, apague
`assets-src/*.glb.b64` e `scripts/decode-model.mjs`, tire `public/*.glb` do `.gitignore` e deixe
o comando de build do Netlify como apenas `npm run build`.

## Estrutura do projeto

```
├── assets-src/
│   └── *.glb.b64             # 5 sistemas 3D codificados em texto (ver acima)
├── public/
│   └── *.glb                 # gerados no build (fora do git)
├── scripts/
│   └── decode-model.mjs      # *.glb.b64 → public/*.glb
├── src/
│   ├── App.tsx               # visualizador 3D, presets, camadas, busca, cartão
│   ├── Pilares.tsx           # Teoria, Semiologia, Simulado, Questões, Créditos
│   ├── Nino.tsx              # Professor Ângelo (mascote), splash e tour
│   ├── dados.ts              # camadas, sistemas, presets, busca
│   ├── styles.css
│   └── data/estruturas.json  # 1.315 objetos 3D + 862 itens sem modelo
├── index.html
├── netlify.toml
├── LICENSE                   # CC BY-SA 4.0
└── NOTICE                    # atribuições de terceiros
```

Cada estrutura tem um `entity_id` canônico (ex.: `neuro.nervo.facial.esquerdo`), que é a chave
de sincronização entre os cinco pilares: Atlas 3D, Teoria, Semiologia, Simulado e Questões
(deep links `#/pilar/entity_id`). Os 140 `entity_id` do MVP foram preservados na expansão.

## Fontes, licenças e atribuições

Este projeto é distribuído sob **CC BY-SA 4.0** (ver `LICENSE` e `NOTICE`).

Os modelos derivam de fontes abertas, com as atribuições exigidas por elas:

- “Z-Anatomy – The libre 3D atlas of anatomy” – CC BY-SA 4.0 (1.079 objetos)
- “BodyParts3D” – The Database Center for Life Science – CC BY 4.0 (70 objetos)
- “Human Reference Atlas / Allen Brain” (HRA/Allen Brain Male) – CC BY 4.0 (166 objetos)
- “Cranial Nerves and Foramina” – University of Dundee, CAHID – CC BY 4.0

Nota de licença: o Z-Anatomy licencia sob CC BY-SA 4.0 o conteúdo compartilhado antes de 2027
e anunciou CC BY-NC-SA 4.0 para conteúdo a partir de 2027; o FAQ do projeto pede compartilhar
modelo modificado e código do app ao integrar. Este repositório usa só conteúdo anterior a 2027
e compartilha os dois sob a mesma licença. Objetos não-comerciais ou de proveniência duvidosa
(ouvido interno/cochlea, rim, ossículos da audição, nervo coclear) foram excluídos.

## Limitações conhecidas

- Núcleos/regiões esquemáticos, não segmentações histológicas; posição/escala são as das fontes,
  com alinhamentos entre fontes por caixa envolvente (erro de poucos milímetros).
- Cobertura parcial/agregada onde a fonte não separa subdivisões (corpo caloso, cápsula interna,
  hipocampo CA1–CA4, núcleos profundos do cerebelo agrupados etc.).
- 910 itens da lista sem geometria nas fontes (497 acidentes ósseos visíveis nos ossos, 399
  ausentes, 8 cavidades, 6 excluídos por proveniência) — buscáveis como “sem modelo 3D ainda”.
- Decimação por teto de triângulos por categoria: detalhe fino de nervos/vasos reduzido.
- Sem validação anatômica estrutura a estrutura até o momento.

## Roadmap curto

1. Fichas de teoria (organização do Machado) e semiologia (DeJong) ligadas à estrutura.
2. Simulados práticos adicionais (alfinete/estação cronometrada) e questões com correção.
3. Camada esquemática própria para lemnisco medial, FLM e demais ausências das fontes.
4. Migração dos modelos para Git LFS.
