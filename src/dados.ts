import dados from './data/estruturas.json'
import resumosDados from './data/resumos.json'

/** Camadas anatômicas (14) dos 5 sistemas GLB carregados sob demanda. */
export type Categoria =
  | 'telencefalo' | 'diencefalo' | 'cerebelo' | 'tronco' | 'nucleos-tronco'
  | 'medula' | 'nervos-cranianos' | 'snp' | 'vasos' | 'meninges'
  | 'ossos-cranio' | 'coluna-torax' | 'apendicular' | 'sentidos'

export type Sistema = 'encefalo' | 'medula-snp' | 'vasos-meninges' | 'ossos' | 'sentidos'
export type Pilar = 'atlas' | 'teoria' | 'semiologia' | 'simulado' | 'questoes'

export interface Estrutura {
  nome_original: string
  nome_glb: string
  nome_ptbr: string
  categoria: Categoria
  lado: string
  entity_id: string
  triangulos: number
  /** GLB do sistema ('' quando o item da lista ainda não tem modelo 3D). */
  arquivo_glb: string
  fonte: string
  licenca: string
  centro?: [number, number, number]
  raio?: number
  /** Item da lista guia sem geometria nas fontes — nunca fingir objeto 3D. */
  sem_modelo?: boolean
  secao?: string
  subsecao?: string | null
  motivo?: string
  nota?: string | null
  relacionados?: string[]
  ordens?: number[]
}

export const ESTRUTURAS = dados.objetos as unknown as Estrutura[]
export const SEM_MODELO = dados.sem_modelo as unknown as Estrutura[]
export const TOTAIS = dados.totais
/** 3D + itens da lista sem modelo (busca e deep link cobrem os dois). */
export const TODAS = [...ESTRUTURAS, ...SEM_MODELO]
export const POR_ENTITY = new Map(TODAS.map((e) => [e.entity_id, e]))

export const SISTEMAS: { id: Sistema; arquivo: string; rotulo: string }[] = [
  { id: 'encefalo', arquivo: 'encefalo.glb', rotulo: 'Encéfalo' },
  { id: 'medula-snp', arquivo: 'medula-snp.glb', rotulo: 'Medula e SNP' },
  { id: 'vasos-meninges', arquivo: 'vasos-meninges.glb', rotulo: 'Vasos e meninges' },
  { id: 'ossos', arquivo: 'ossos.glb', rotulo: 'Ossos' },
  { id: 'sentidos', arquivo: 'sentidos.glb', rotulo: 'Sentidos' },
]

export function sistemaDe(e: Estrutura): Sistema | null {
  const s = SISTEMAS.find((x) => x.arquivo === e.arquivo_glb)
  return s ? s.id : null
}

/** Cor semântica por camada, dentro da paleta Sunset liquid glass. */
export const CATEGORIAS: {
  id: Categoria; rotulo: string; detalhe: string; cor: string; sistemas: Sistema[]
}[] = [
  { id: 'telencefalo', rotulo: 'Telencéfalo', detalhe: 'giros, sulcos e lobos', cor: '#e0a370', sistemas: ['encefalo'] },
  { id: 'diencefalo', rotulo: 'Diencéfalo e núcleos da base', detalhe: 'tálamo, hipotálamo, caudado…', cor: '#c97b4a', sistemas: ['encefalo'] },
  { id: 'cerebelo', rotulo: 'Cerebelo', detalhe: 'lóbulos, pedúnculos e núcleos', cor: '#e3c08f', sistemas: ['encefalo'] },
  { id: 'tronco', rotulo: 'Tronco encefálico', detalhe: 'mesencéfalo, ponte e bulbo', cor: '#d9a066', sistemas: ['encefalo'] },
  { id: 'nucleos-tronco', rotulo: 'Núcleos do tronco', detalhe: 'formas esquemáticas internas', cor: '#ae431e', sistemas: ['encefalo'] },
  { id: 'medula', rotulo: 'Medula e tratos', detalhe: 'medula espinal e vias', cor: '#8a8635', sistemas: ['medula-snp'] },
  { id: 'nervos-cranianos', rotulo: 'Nervos cranianos', detalhe: 'pares I–XII e ramos', cor: '#e9a820', sistemas: ['medula-snp'] },
  { id: 'snp', rotulo: 'SNP e plexos', detalhe: 'plexos e nervos periféricos', cor: '#c47f17', sistemas: ['medula-snp'] },
  { id: 'vasos', rotulo: 'Vasos', detalhe: 'artérias (chile) e veias/seios (olive azulado)', cor: '#c1440e', sistemas: ['vasos-meninges'] },
  { id: 'meninges', rotulo: 'Meninges e ventrículos', detalhe: 'dura, foice, tenda e cavidades', cor: '#a8b8a2', sistemas: ['encefalo', 'vasos-meninges'] },
  { id: 'ossos-cranio', rotulo: 'Ossos do crânio', detalhe: 'neurocrânio e viscerocrânio', cor: '#c9b18c', sistemas: ['ossos'] },
  { id: 'coluna-torax', rotulo: 'Coluna e tórax', detalhe: 'vértebras, costelas e esterno', cor: '#bfa27e', sistemas: ['ossos'] },
  { id: 'apendicular', rotulo: 'Apendicular', detalhe: 'membros superior e inferior', cor: '#b08d63', sistemas: ['ossos'] },
  { id: 'sentidos', rotulo: 'Sentidos', detalhe: 'olho, orelha externa e anexos', cor: '#7d8c5c', sistemas: ['sentidos'] },
]

export const ROTULO_CATEGORIA = Object.fromEntries(
  CATEGORIAS.map((c) => [c.id, c.rotulo]),
) as Record<Categoria, string>

export const COR_CATEGORIA = Object.fromEntries(
  CATEGORIAS.map((c) => [c.id, c.cor]),
) as Record<Categoria, string>

export const COR_VEIA = '#4f6f6a' // olive escuro azulado, p/ veias e seios venosos

/** Cor de exibição da estrutura (veias/seios diferem das artérias). */
export function corDe(e: Estrutura): string {
  if (e.categoria === 'vasos' && /^(veia|veias|seio)/i.test(e.nome_ptbr)) return COR_VEIA
  return COR_CATEGORIA[e.categoria]
}

/** Presets didáticos: camadas ligadas + fantasma sugerido (opacidade %). */
export interface Preset {
  id: string; rotulo: string; detalhe: string
  camadas: Categoria[]; fantasma: number
  centro: [number, number, number]; raio: number
  /** Recorte didático (planos de corte) p/ objetos longos não vazarem da cena. */
  recorte?: { yMin: number; yMax?: number; xMax?: number; zMin?: number; zMax?: number }
  /** Só os objetos do MVP aprovado (tronco/núcleos/nervos III–XII/cerebelo). */
  objetosMvp?: boolean
}

/**
 * Objetos do MVP aprovado (134 dos 140 originais; fora só ossos e tenda do
 * contexto, que começavam desligados). Os GLBs expandidos trazem os nervos
 * cranianos e a medula INTEIROS (vago até o abdome, medula até o sacro):
 * sem esta lista + recorte, o preset "Tronco e nervos" vira um emaranhado
 * com pilar de medula, como no screenshot do erro de 2026-12-17.
 */
export const OBJETOS_MVP = new Set<string>([
  "Anterior quadrangular lobule.l", "Anterior quadrangular lobule.r", "Biventral lobule.l", "Biventral lobule.r", "Central lobule", "Culmen", "Declive", "Flocculus.l", "Flocculus.r", "Folium of vermis", "Gracile lobule.l", "Gracile lobule.r", "Inferior semilunar lobule.l", "Inferior semilunar lobule.r", "Lingula of cerebellum", "Nodule of vermis", "Posterior quadrangular lobule.l", "Posterior quadrangular lobule.r", "Pyramis of vermis", "Superior semilunar lobule.l", "Superior semilunar lobule.r", "Tonsil of cerebellum.l", "Tonsil of cerebellum.r", "Tuber of vermis", "Uvula of vermis", "Wing of central lobule.l", "Wing of central lobule.r", "Abducens nerve (VI).l", "Abducens nerve (VI).r", "Accessory nerve (XI).l", "Accessory nerve (XI).r", "Anterior division of mandibular nerve.l", "Anterior division of mandibular nerve.r", "Chorda tympani.l", "Chorda tympani.r", "Facial nerve (VII).l", "Facial nerve (VII).r", "Glossopharyngeal nerve (IX).l", "Glossopharyngeal nerve (IX).r", "Hypoglossal nerve (XII).l", "Hypoglossal nerve (XII).r", "Maxillary nerve.l", "Maxillary nerve.r", "Motor root of trigeminal nerve.l", "Motor root of trigeminal nerve.r", "Oculomotor nerve (III).l", "Oculomotor nerve (III).r", "Ophthalmic nerve.l", "Ophthalmic nerve.r", "Posterior division of mandibular nerve.l", "Posterior division of mandibular nerve.r", "Sensory root of trigeminal nerve.l", "Sensory root of trigeminal nerve.r", "Trigeminal nerve (V).l", "Trigeminal nerve (V).r", "Trochlear nerve (IV).l", "Trochlear nerve (IV).r", "Vagus nerve (X).l", "Vagus nerve (X).r", "Vestibulocochlear nerve (VIII).l", "Vestibulocochlear nerve (VIII).r", "Accessory nucleus of oculomotor nerve.l", "Accessory nucleus of oculomotor nerve.r", "Anterior cochlear nucleus.l", "Anterior cochlear nucleus.r", "Inferior salivatory nucleus.l", "Inferior salivatory nucleus.r", "Motor nucleus of facial nerve.l", "Motor nucleus of facial nerve.r", "Nucleus ambiguus.l", "Nucleus ambiguus.r", "Nucleus of abducens nerve.l", "Nucleus of abducens nerve.r", "Nucleus of accessory nerve.l", "Nucleus of accessory nerve.r", "Nucleus of hypoglossal nerve.l", "Nucleus of hypoglossal nerve.r", "Nucleus of oculomotor nerve.l", "Nucleus of oculomotor nerve.r", "Nucleus of solitary tract.l", "Nucleus of solitary tract.r", "Nucleus of trochlear nerve.l", "Nucleus of trochlear nerve.r", "Posterior cochlear nucleus.l", "Posterior cochlear nucleus.r", "Posterior nucleus of vagus nerve.l", "Posterior nucleus of vagus nerve.r", "Red nucleus.l", "Red nucleus.r", "Superior salivatory nucleus.l", "Superior salivatory nucleus.r", "Vestibular nuclei.l", "Vestibular nuclei.r", "Anterior corticospinal tract", "Anterior fasciculus proprius", "Anterior spinocerebellar tract", "Anterior spinothalamic tract", "Cuneate fasciculus", "Gracile fasciculus", "Lateral corticospinal tract", "Lateral fasciculus proprius", "Lateral reticulospinal tract", "Lateral spinothalamic tract", "Lateral vestibulospinal tract", "Medial reticulospinal tract", "Medial vestibulospinal tract", "Peduncle of flocculus.l", "Peduncle of flocculus.r", "Posterior fasciculus proprius", "Posterior spinocerebellar tract", "Posterolateral tract", "Rubrospinal tract", "Spinotectal tract", "Superior cerebellar peduncle.l", "Superior cerebellar peduncle.r", "Tectospinal tract", "Aqueduct of midbrain", "Base of peduncle.l", "Base of peduncle.r", "Fourth ventricle", "Inferior colliculus.l", "Inferior colliculus.r", "Medulla oblongata.l", "Medulla oblongata.r", "Midbrain.l", "Midbrain.r", "Olive.l", "Olive.r", "Pons.l", "Pons.r", "Pyramid of medulla oblongata.l", "Pyramid of medulla oblongata.r", "Superior colliculus.l", "Superior colliculus.r",
])

export const PRESETS: Preset[] = [
  { id: 'tronco-nervos', rotulo: 'Tronco e nervos', detalhe: 'o MVP: tronco fantasma, núcleos e nervos cranianos recortados ao redor do tronco',
    camadas: ['tronco', 'nucleos-tronco', 'nervos-cranianos', 'cerebelo', 'medula', 'meninges'],
    fantasma: 45, centro: [0, -0.002, -0.003], raio: 0.092, objetosMvp: true,
    recorte: { yMin: -0.074, yMax: 0.075, xMax: 0.085, zMin: -0.099, zMax: 0.093 } },
  { id: 'encefalo', rotulo: 'Encéfalo completo', detalhe: 'telencéfalo fantasma sobre diencéfalo, tronco e cerebelo',
    camadas: ['telencefalo', 'diencefalo', 'cerebelo', 'tronco', 'nucleos-tronco', 'meninges'],
    fantasma: 35, centro: [0, 0.032, -0.005], raio: 0.1, recorte: { yMin: -0.055 } },
  { id: 'vascularizacao', rotulo: 'Vascularização', detalhe: 'artérias e veias/seios da cabeça com encéfalo fantasma',
    camadas: ['vasos', 'telencefalo', 'tronco', 'cerebelo', 'meninges'],
    fantasma: 18, centro: [0, 0.01, -0.005], raio: 0.112, recorte: { yMin: -0.095 } },
  { id: 'ossos-forames', rotulo: 'Ossos e forames', detalhe: 'crânio fantasma com nervos e vasos de passagem',
    camadas: ['ossos-cranio', 'nervos-cranianos', 'vasos'],
    fantasma: 40, centro: [0, 0.01, 0], raio: 0.115, recorte: { yMin: -0.095 } },
  { id: 'snp-plexos', rotulo: 'SNP/plexos', detalhe: 'medula, plexos e nervos do corpo inteiro',
    camadas: ['medula', 'snp', 'nervos-cranianos', 'tronco'],
    fantasma: 60, centro: [0, -0.73, 0], raio: 0.93 },
  { id: 'corpo-inteiro', rotulo: 'Corpo inteiro neuro', detalhe: 'todas as camadas (carrega os 5 sistemas)',
    camadas: CATEGORIAS.map((c) => c.id),
    fantasma: 30, centro: [0, -0.73, 0], raio: 0.93 },
]

export function normalizar(s: string) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

// Índice de busca pré-normalizado (2.177 itens: 1.315 com 3D + 862 sem modelo).
const INDICE = TODAS.map((e) => ({
  e,
  texto: normalizar(`${e.nome_ptbr} ${e.nome_original} ${e.entity_id} ${ROTULO_CATEGORIA[e.categoria]} ${e.secao ?? ''}`),
})).sort((a, b) => a.e.nome_ptbr.localeCompare(b.e.nome_ptbr, 'pt-BR'))

export interface FiltroBusca { categoria?: Categoria | 'todas'; incluirSemModelo?: boolean }

/** Busca acento-insensível; todos os termos precisam aparecer. */
export function buscarEstruturas(q: string, filtro: FiltroBusca = {}): Estrutura[] {
  const termos = normalizar(q.trim()).split(/\s+/).filter(Boolean)
  const { categoria = 'todas', incluirSemModelo = true } = filtro
  return INDICE.filter(({ e, texto }) => {
    if (!incluirSemModelo && e.sem_modelo) return false
    if (categoria !== 'todas' && e.categoria !== categoria) return false
    return termos.every((t) => texto.includes(t))
  }).map(({ e }) => e)
}

/* ---------------- Fichas (Teoria / Semiologia) ---------------- */

export interface Bloco { titulo: string; texto: string; fonte: string; status: 'publicado' | 'curadoria' }
export interface Ficha { teoria: Bloco[]; semiologia: Bloco[] }

interface FichasDados {
  fichas: Record<string, Ficha>
  /** Entidade -> ficha canônica (ex.: ramo/núcleo -> ficha do nervo), com nota. */
  heranca?: Record<string, { ficha: string; nota?: string }>
}

/**
 * Fichas carregadas sob demanda (chunk separado): são 214 fichas cobrindo as
 * 2.177 entidades (~1,6 MB de JSON) e só interessam nas abas Teoria/
 * Semiologia — fora do bundle inicial do Atlas 3D.
 */
let FICHAS: Record<string, Ficha> = {}
let HERANCA: Record<string, { ficha: string; nota?: string }> = {}
let fichasProntas = false
let promessaFichas: Promise<void> | null = null

export function carregarFichas(): Promise<void> {
  if (!promessaFichas) {
    promessaFichas = import('./data/fichas.json').then((mod) => {
      const dados = mod.default as unknown as FichasDados
      FICHAS = dados.fichas
      HERANCA = dados.heranca ?? {}
      fichasProntas = true
    })
  }
  return promessaFichas
}

export function fichasCarregadas(): boolean {
  return fichasProntas
}

export function fichaDe(entityId: string): Ficha | null {
  if (FICHAS[entityId]) return FICHAS[entityId]
  const herdada = HERANCA[entityId]
  return herdada ? (FICHAS[herdada.ficha] ?? null) : null
}

/** Nota quando a entidade mostra a ficha de outra (ramo/núcleo -> nervo). */
export function notaFichaDe(entityId: string): string | null {
  return HERANCA[entityId]?.nota ?? null
}

/** Blocos do template de cada pilar, com a fonte prevista para a curadoria. */
export const TEMPLATE_TEORIA: { titulo: string; fontePrevista: string }[] = [
  { titulo: 'O que é', fontePrevista: 'Ângelo Machado' },
  { titulo: 'Localização e relações', fontePrevista: 'Ângelo Machado' },
  { titulo: 'Função', fontePrevista: 'Ângelo Machado' },
  { titulo: 'Se der lesão', fontePrevista: 'Ângelo Machado' },
  { titulo: 'Armadilhas de prova', fontePrevista: 'Ângelo Machado' },
]

export const TEMPLATE_SEMIOLOGIA: { titulo: string; fontePrevista: string }[] = [
  { titulo: 'Como examinar', fontePrevista: 'DeJong' },
  { titulo: 'Achados quando lesa', fontePrevista: 'DeJong' },
  { titulo: 'Síndromes relacionadas', fontePrevista: 'DeJong' },
  { titulo: 'Armadilhas', fontePrevista: 'DeJong · resumos do Drive em curadoria' },
]

/** Estado do mini-modo "Encontre e clique" do Simulado. */
export interface Desafio {
  alvoId: string
  acertos: number
  tentativas: number
  feedback: { tipo: 'acerto' | 'erro'; texto: string } | null
  aguardandoProxima: boolean
}

/* ---------------- Pastas de Teoria (13 tópicos) ---------------- */

export interface PastaTeoria { slug: string; titulo: string; descricao: string }

/** Tópicos da aba Teoria, na ordem e com os nomes pedidos pelo Nielson. */
export const PASTAS_TEORIA: PastaTeoria[] = [
  { slug: 'introducao', titulo: 'Introdução ao Sistema Nervoso', descricao: 'Organização geral, divisões e conceitos-base.' },
  { slug: 'medula-espinal', titulo: 'Medula Espinal', descricao: 'Segmentos, substância cinzenta e branca, reflexos.' },
  { slug: 'tronco-encefalico', titulo: 'Tronco encefálico', descricao: 'Mesencéfalo, ponte, bulbo e seus núcleos.' },
  { slug: 'nervos-cranianos', titulo: 'Nervos cranianos', descricao: 'Pares I–XII, ramos e núcleos relacionados.' },
  { slug: 'diencefalo', titulo: 'Diencéfalo', descricao: 'Tálamo, hipotálamo, epitálamo e subtálamo.' },
  { slug: 'telencefalo-cortex', titulo: 'Telencéfalo - Córtex', descricao: 'Lobos, giros, áreas funcionais e límbico.' },
  { slug: 'nucleos-da-base-substancia-branca', titulo: 'Núcleos da Base e Substância Branca', descricao: 'Estriado, pálido, cápsulas e fascículos.' },
  { slug: 'cerebelo', titulo: 'Cerebelo', descricao: 'Lobos, núcleos profundos, pedúnculos e circuitos.' },
  { slug: 'meninges-vascularizacao', titulo: 'Meninges & Vascularização', descricao: 'Meninges, ventrículos, líquor, artérias, veias e seios.' },
  { slug: 'vias', titulo: 'Vias', descricao: 'Tratos e fascículos ascendentes e descendentes.' },
  { slug: 'plexos-nervosos', titulo: 'Plexos Nervosos', descricao: 'Nervos espinhais, plexos e ramos periféricos.' },
  { slug: 'olho', titulo: 'Olho', descricao: 'Bulbo ocular, anexos e via visual.' },
  { slug: 'orelha', titulo: 'Orelha', descricao: 'Orelha externa e vias auditiva e vestibular.' },
]

export const PASTA_POR_SLUG = new Map(PASTAS_TEORIA.map((p) => [p.slug, p]))

/**
 * Pasta de uma entidade, derivada da camada e do nome. Ossos do crânio,
 * coluna/tórax e apendicular ficam fora das 13 pastas (null) — continuam
 * acessíveis pela busca universal, pelo Atlas 3D, pela Semiologia e por
 * deep link direto para a ficha.
 */
export function pastaDe(e: Estrutura): string | null {
  const n = normalizar(`${e.nome_ptbr} ${e.entity_id}`)
  switch (e.categoria) {
    case 'nervos-cranianos': return 'nervos-cranianos'
    case 'cerebelo': return 'cerebelo'
    case 'meninges':
    case 'vasos': return 'meninges-vascularizacao'
    case 'snp': return 'plexos-nervosos'
    case 'sentidos':
      return /auricula|orelha|coclea|vestibul|labirinto/.test(n) ? 'orelha' : 'olho'
    case 'medula':
      return /^(trato|fasciculo)/.test(normalizar(e.nome_ptbr)) ? 'vias' : 'medula-espinal'
    case 'tronco':
    case 'nucleos-tronco':
      return /lemnisco|fasciculo longitudinal|trato espinotalamico/.test(n) ? 'vias' : 'tronco-encefalico'
    case 'diencefalo':
      return /caudado|putame|palido|accumbens|claustro|estriado|substancia negra/.test(n)
        ? 'nucleos-da-base-substancia-branca' : 'diencefalo'
    case 'telencefalo':
      return /corpo caloso|fornix|capsula|coroa radiada|comissura|fasciculo|substancia branca|centro semioval/.test(n)
        ? 'nucleos-da-base-substancia-branca' : 'telencefalo-cortex'
    default:
      return null
  }
}

const POR_PASTA = new Map<string, Estrutura[]>()
for (const e of TODAS) {
  const slug = pastaDe(e)
  if (!slug) continue
  const lista = POR_PASTA.get(slug) ?? []
  lista.push(e)
  POR_PASTA.set(slug, lista)
}
for (const lista of POR_PASTA.values()) {
  lista.sort((a, b) => a.nome_ptbr.localeCompare(b.nome_ptbr, 'pt-BR'))
}

export function estruturasDaPasta(slug: string): Estrutura[] {
  return POR_PASTA.get(slug) ?? []
}

/** Mapa entidade -> ficha (após carregarFichas), p/ contar fichas por pasta. */
export function mapaHeranca(): Record<string, { ficha: string; nota?: string }> {
  return HERANCA
}

export interface Resumo { titulo: string; texto: string; fonte: string }

/** Resumos por tópico (src/data/resumos.json) — vazios até serem escritos. */
export const RESUMOS = (resumosDados as unknown as { topicos: Record<string, Resumo[]> }).topicos
