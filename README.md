# Atlas Neuroanatomia Clínica

Atlas interativo 3D de neuroanatomia clínica e semiologia neurológica, aberto e educacional.

**Estado atual (MVP):** tronco encefálico + nervos cranianos III–XII, com núcleos e tratos —
140 estruturas nomeadas em português, camadas ligáveis, modo fantasma do tronco para enxergar
os núcleos internos, busca, vistas padronizadas e identificação por clique/toque.

> ⚠️ Protótipo de estudo. Não é validado como gabarito de prova nem para uso clínico.
> Os núcleos são formas esquemáticas do modelo de origem, e estruturas importantes
> (lemnisco medial, FLM, substância negra, núcleos pontinos e do trigêmeo, entre outras)
> ainda não existem na malha — veja as limitações dentro do próprio app, em
> “Créditos e licenças”.

## Stack

- [Vite](https://vitejs.dev/) + [React](https://react.dev/) + TypeScript
- [three.js](https://threejs.org/) para o visualizador 3D (WebGL)
- Hospedagem: [Netlify](https://www.netlify.com/) (deploy contínuo a partir do GitHub)

## Como rodar

Pré-requisito: Node.js 20+.

```bash
npm install
npm run dev      # decodifica o modelo e sobe o servidor de desenvolvimento
npm run build    # build de produção em dist/
npm run preview  # serve o build localmente
```

## O modelo 3D e o arquivo `.b64`

O modelo (`public/modelo.glb`, 3,21 MB, 140 objetos, 172.946 triângulos) é **gerado** a
partir de `assets-src/modelo.glb.b64` pelo script `scripts/decode-model.mjs`, que roda
antes do `dev` e no build do Netlify (ver `netlify.toml`). Por isso `public/modelo.glb`
está no `.gitignore`: um clone limpo, sem o `.glb`, builda normalmente.

Por que base64? O primeiro push deste repositório foi feito por uma ferramenta que só
transporta arquivos de texto UTF-8, então o binário entrou codificado em texto. É uma
solução temporária e documentada: para migrar para **Git LFS**, commite
`public/modelo.glb` via LFS, apague `assets-src/modelo.glb.b64` e
`scripts/decode-model.mjs`, tire `public/modelo.glb` do `.gitignore` e deixe o comando
de build do Netlify como apenas `npm run build`.

## Estrutura do projeto

```
├── assets-src/
│   └── modelo.glb.b64        # modelo 3D codificado em texto (ver acima)
├── public/
│   └── modelo.glb            # gerado no build (fora do git)
├── scripts/
│   └── decode-model.mjs      # .b64 → public/modelo.glb
├── src/
│   ├── App.tsx               # visualizador 3D + painel
│   ├── styles.css
│   └── data/estruturas.json  # manifesto: nome pt-BR, categoria, lado, entity_id
├── index.html
├── netlify.toml
├── LICENSE                   # CC BY-SA 4.0
└── NOTICE                    # atribuições de terceiros
```

Cada estrutura tem um `entity_id` canônico (ex.: `neuro.nervo.facial.esquerdo`), que é a
chave de sincronização entre os pilares futuros do atlas: 3D, teoria, semiologia,
simulados práticos e questões.

## Fontes, licenças e atribuições

Este projeto é distribuído sob **CC BY-SA 4.0** (ver `LICENSE` e `NOTICE`).

O modelo 3D foi extraído do **Z-Anatomy** (Blender headless, sem executar scripts do
arquivo original; objetos não-comerciais do pacote — ouvido interno e rim — excluídos),
decimado e recortado ao redor do tronco encefálico. Atribuições exigidas:

- “BodyParts3D” – The Database Center for Life Science – CC BY 4.0
- “Z-Anatomy – The libre 3D atlas of anatomy” – CC BY-SA 4.0
- “Cranial Nerves and Foramina” – University of Dundee, CAHID – CC BY 4.0

Nota de licença: o Z-Anatomy licencia sob CC BY-SA 4.0 o conteúdo compartilhado antes
de 2027 e anunciou CC BY-NC-SA 4.0 para conteúdo a partir de 2027. Este repositório usa
conteúdo anterior a 2027 e compartilha código e modelo modificado sob a mesma licença,
como pede o projeto de origem.

## Limitações conhecidas

- Núcleos esquemáticos, não segmentações histológicas; posição/escala são as da fonte.
- Nervos longos e ossos recortados numa caixa ao redor do tronco (sem trajeto completo
  até os órgãos-alvo).
- Ausentes na fonte: lemniscos medial/lateral/trigeminal, FLM, corpo trapezoide,
  substância negra, núcleos pontinos, pedúnculos cerebelares médio/inferior, núcleos do
  trigêmeo, olivar superior, núcleos grácil/cuneiforme, formação reticular (só rótulo),
  substância cinzenta periaquedutal, núcleos cerebelares profundos, gânglios, nervo
  intermédio e decussações, entre outros.
- Sem validação anatômica estrutura a estrutura até o momento.

## Roadmap curto

1. Novas regiões do Z-Anatomy (medula, diencéfalo, telencéfalo, cerebelo completo,
   vascularização) como camadas do mesmo `entity_id`.
2. Fichas de teoria (organização do Machado) e semiologia (DeJong) ligadas à estrutura
   selecionada.
3. Simulados práticos (alfinete/estação cronometrada) e questões teóricas com correção
   e revisão dos erros no 3D.
4. Camada esquemática própria para lemnisco medial, FLM e demais ausências da fonte.
5. Migração do modelo para Git LFS.
