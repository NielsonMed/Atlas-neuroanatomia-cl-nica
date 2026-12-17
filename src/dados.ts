import dados from './data/estruturas.json'
import fichasDados from './data/fichas.json'

export type Categoria = 'tronco' | 'nervo' | 'nucleo' | 'trato' | 'contexto'
export type Pilar = 'atlas' | 'teoria' | 'semiologia' | 'simulado' | 'questoes'

export interface Estrutura {
  nome_original: string
  nome_glb: string
  nome_ptbr: string
  categoria: Categoria
  lado: string
  entity_id: string
  triangulos: number
}

export const ESTRUTURAS = dados.objetos as Estrutura[]
export const NAO_ENCONTRADOS = (dados.nao_encontrados ?? []) as string[]
export const POR_ENTITY = new Map(ESTRUTURAS.map((e) => [e.entity_id, e]))

export const CATEGORIAS: { id: Categoria; rotulo: string; detalhe: string; cor: string }[] = [
  { id: 'tronco', rotulo: 'Tronco encefálico', detalhe: 'mesencéfalo, ponte e bulbo', cor: '#d9a066' },
  { id: 'nervo', rotulo: 'Nervos III–XII', detalhe: 'nervos cranianos bilaterais', cor: '#e9a820' },
  { id: 'nucleo', rotulo: 'Núcleos', detalhe: 'formas esquemáticas internas', cor: '#ae431e' },
  { id: 'trato', rotulo: 'Tratos', detalhe: 'vias ascendentes e descendentes', cor: '#8a8635' },
  { id: 'contexto', rotulo: 'Contexto', detalhe: 'cerebelo, ossos e tenda', cor: '#c9b18c' },
]

export const ROTULO_CATEGORIA = Object.fromEntries(
  CATEGORIAS.map((c) => [c.id, c.rotulo]),
) as Record<Categoria, string>

export const COR_CATEGORIA = Object.fromEntries(
  CATEGORIAS.map((c) => [c.id, c.cor]),
) as Record<Categoria, string>

export function normalizar(s: string) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function buscarEstruturas(q: string): Estrutura[] {
  const termo = normalizar(q.trim())
  const lista = [...ESTRUTURAS].sort((a, b) => a.nome_ptbr.localeCompare(b.nome_ptbr, 'pt-BR'))
  if (!termo) return lista
  return lista.filter(
    (e) =>
      normalizar(e.nome_ptbr).includes(termo) ||
      normalizar(e.nome_original).includes(termo) ||
      normalizar(e.entity_id).includes(termo),
  )
}

/* ---------------- Fichas (Teoria / Semiologia) ---------------- */

export interface Bloco {
  titulo: string
  texto: string
  fonte: string
  status: 'publicado' | 'curadoria'
}

export interface Ficha {
  teoria: Bloco[]
  semiologia: Bloco[]
}

const FICHAS = (fichasDados as { fichas: Record<string, Ficha> }).fichas

export function fichaDe(entityId: string): Ficha | null {
  return FICHAS[entityId] ?? null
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
