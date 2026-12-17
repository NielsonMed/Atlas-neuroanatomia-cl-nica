import { useEffect, useRef, useState } from 'react'
import type { Pilar } from './dados'

/* ============ Professor Ângelo (pixel art original, homenagem ao Ângelo Machado) ============ */
/* Sprite desenhado em código numa grade 28×36: professor idoso de cabelos
   grisalhos laterais, óculos grandes, jaleco creme aberto, camisa olive e
   gravata chile. A borboleta pixel art voa ao redor e pousa no ombro. */

type EstadoMascote = 'parado' | 'andando' | 'pulando' | 'acenando' | 'apontando'
type Retangulo = [number, number, number, number, string]

const COR = {
  contorno: '#3b2413',
  pele: '#e0a06c',
  peleClara: '#f0bc8a',
  peleSombra: '#b96f3e',
  bochecha: '#d97b4f',
  cabelo: '#ddd6c6',
  cabeloSombra: '#a79f8e',
  lente: '#fff3d6',
  jaleco: '#fff8ec',
  jalecoSombra: '#e2cda9',
  camisa: '#8a8635',
  camisaSombra: '#5c5920',
  gravata: '#ae431e',
  terracota: '#d06224',
  calca: '#5c5920',
  calcaClara: '#77743a',
  sapato: '#4a2c17',
}

function Pixel({ r }: { r: Retangulo[] }) {
  return (
    <>
      {r.map(([x, y, w, h, fill], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />
      ))}
    </>
  )
}

function bracos(estado: EstadoMascote, quadro: number): Retangulo[] {
  const esquerdoBaixo: Retangulo[] = [
    [2, 16, 3, 8, COR.jaleco], [2, 16, 1, 8, COR.jalecoSombra], [4, 16, 1, 8, COR.jalecoSombra],
    [2, 24, 3, 2, COR.pele], [2, 26, 1, 1, COR.peleSombra],
  ]
  const direitoBaixo: Retangulo[] = [
    [23, 16, 3, 8, COR.jaleco], [23, 16, 1, 8, COR.jalecoSombra], [25, 16, 1, 8, COR.jalecoSombra],
    [23, 24, 3, 2, COR.pele], [25, 26, 1, 1, COR.peleSombra],
  ]
  if (estado === 'acenando') {
    // Braço direito erguido; a mão alterna de posição a cada quadro (aceno).
    const dx = quadro % 2 === 0 ? 0 : 1
    return [
      ...esquerdoBaixo,
      [23, 14, 3, 4, COR.jaleco], [24, 10, 3, 5, COR.jaleco], [26, 10, 1, 5, COR.jalecoSombra],
      [24 + dx, 7, 3, 3, COR.pele], [24 + dx, 6, 1, 1, COR.pele], [26 + dx, 6, 1, 1, COR.pele],
    ]
  }
  if (estado === 'apontando') {
    return [
      ...esquerdoBaixo,
      [23, 16, 3, 3, COR.jaleco], [26, 16, 2, 2, COR.pele], [27, 15, 1, 1, COR.pele],
    ]
  }
  if (estado === 'andando') {
    // Balanço alternado dos braços, oposto às pernas.
    const sobeEsq = quadro === 0 || quadro === 1
    const desloca = (base: Retangulo[], dy: number): Retangulo[] =>
      base.map(([x, y, w, h, c]) => [x, y + dy, w, h, c])
    return [
      ...desloca(esquerdoBaixo, sobeEsq ? -1 : 1),
      ...desloca(direitoBaixo, sobeEsq ? 1 : -1),
    ]
  }
  return [...esquerdoBaixo, ...direitoBaixo]
}

function pernas(estado: EstadoMascote, quadro: number): Retangulo[] {
  if (estado === 'pulando') {
    return [
      [9, 28, 4, 3, COR.calca], [15, 28, 4, 3, COR.calca],
      [8, 31, 5, 2, COR.sapato], [15, 31, 5, 2, COR.sapato],
    ]
  }
  if (estado === 'andando') {
    if (quadro === 0) {
      return [
        [8, 28, 4, 5, COR.calca], [8, 28, 1, 5, COR.calcaClara], [7, 33, 6, 2, COR.sapato],
        [16, 28, 4, 4, COR.calca], [17, 32, 5, 2, COR.sapato],
      ]
    }
    if (quadro === 2) {
      return [
        [8, 28, 4, 4, COR.calca], [6, 32, 5, 2, COR.sapato],
        [16, 28, 4, 5, COR.calca], [16, 28, 1, 5, COR.calcaClara], [15, 33, 6, 2, COR.sapato],
      ]
    }
    // Quadros de passagem (1 e 3): pernas juntas sob o corpo.
    return [
      [10, 28, 4, 5, COR.calca], [14, 28, 4, 5, COR.calca],
      [9, 33, 5, 2, COR.sapato], [14, 33, 5, 2, COR.sapato],
    ]
  }
  return [
    [9, 28, 4, 5, COR.calca], [9, 28, 1, 5, COR.calcaClara],
    [15, 28, 4, 5, COR.calca], [15, 28, 1, 5, COR.calcaClara],
    [8, 33, 5, 2, COR.sapato], [15, 33, 5, 2, COR.sapato],
  ]
}

function ProfessorPixel({ estado, quadro, piscando, olhar }: {
  estado: EstadoMascote
  quadro: number
  piscando: boolean
  olhar: number
}) {
  const olhos: Retangulo[] = piscando
    ? [[8, 10, 4, 1, COR.contorno], [16, 10, 4, 1, COR.contorno]]
    : [[9 + olhar, 9, 2, 2, COR.contorno], [17 + olhar, 9, 2, 2, COR.contorno]]
  const corpo: Retangulo[] = [
    // Orelhas e cabelos grisalhos laterais (calvície no topo)
    [4, 9, 2, 3, COR.pele], [22, 9, 2, 3, COR.pele],
    [5, 4, 3, 8, COR.cabelo], [20, 4, 3, 8, COR.cabelo],
    [5, 4, 1, 8, COR.cabeloSombra], [22, 4, 1, 8, COR.cabeloSombra],
    [6, 3, 2, 1, COR.cabelo], [20, 3, 2, 1, COR.cabelo],
    // Rosto largo
    [9, 2, 10, 1, COR.pele], [7, 3, 14, 11, COR.pele], [9, 14, 10, 1, COR.pele],
    [10, 3, 5, 1, COR.peleClara],
    [7, 11, 2, 1, COR.bochecha], [19, 11, 2, 1, COR.bochecha],
    // Sobrancelhas grisalhas
    [8, 6, 3, 1, COR.cabelo], [17, 6, 3, 1, COR.cabelo],
    // Óculos grandes: armação, lentes, ponte e hastes
    [7, 7, 6, 1, COR.contorno], [7, 11, 6, 1, COR.contorno],
    [7, 8, 1, 3, COR.contorno], [12, 8, 1, 3, COR.contorno],
    [15, 7, 6, 1, COR.contorno], [15, 11, 6, 1, COR.contorno],
    [15, 8, 1, 3, COR.contorno], [20, 8, 1, 3, COR.contorno],
    [13, 8, 2, 1, COR.contorno], [5, 8, 2, 1, COR.contorno], [21, 8, 2, 1, COR.contorno],
    [8, 8, 4, 3, COR.lente], [16, 8, 4, 3, COR.lente],
    // Nariz, bigode grisalho e sorriso
    [13, 10, 2, 2, COR.peleSombra],
    [11, 12, 2, 1, COR.cabelo], [15, 12, 2, 1, COR.cabelo],
    [12, 13, 4, 1, COR.gravata],
    // Pescoço e jaleco aberto, com contorno para destacar do fundo creme
    [12, 15, 4, 1, COR.peleSombra],
    [5, 16, 18, 12, COR.jaleco],
    [5, 16, 1, 12, COR.jalecoSombra], [22, 16, 1, 12, COR.jalecoSombra],
    [5, 27, 18, 1, COR.jalecoSombra],
    // Camisa olive e gravata chile no vão do jaleco
    [11, 16, 6, 8, COR.camisa], [11, 16, 1, 8, COR.camisaSombra], [16, 16, 1, 8, COR.camisaSombra],
    [13, 16, 2, 2, COR.gravata], [13, 18, 2, 5, COR.gravata], [12, 23, 4, 1, COR.gravata],
    // Lapelas e bolsos do jaleco, caneta terracota no bolso do peito
    [10, 16, 1, 3, COR.jalecoSombra], [17, 16, 1, 3, COR.jalecoSombra],
    [9, 19, 1, 2, COR.jalecoSombra], [18, 19, 1, 2, COR.jalecoSombra],
    [19, 18, 1, 2, COR.terracota],
    [7, 24, 3, 1, COR.jalecoSombra], [18, 24, 3, 1, COR.jalecoSombra],
    [9, 21, 1, 1, COR.contorno], [9, 23, 1, 1, COR.contorno],
  ]
  return (
    <svg
      className="prof-svg"
      viewBox="0 0 28 36"
      width="100%"
      height="100%"
      role="img"
      aria-label="Professor Ângelo, mascote em pixel art em homenagem ao Ângelo Machado, de jaleco e óculos"
      shapeRendering="crispEdges"
    >
      <Pixel r={bracos(estado, quadro)} />
      <Pixel r={pernas(estado, quadro)} />
      <Pixel r={corpo} />
      <Pixel r={olhos} />
    </svg>
  )
}

function BorboletaPixel({ asaEsqRef, asaDirRef }: {
  asaEsqRef: React.RefObject<SVGGElement | null>
  asaDirRef: React.RefObject<SVGGElement | null>
}) {
  const asaEsq: Retangulo[] = [
    [1, 1, 4, 2, COR.terracota], [0, 2, 5, 3, COR.terracota], [1, 5, 4, 2, COR.gravata],
    [2, 6, 3, 2, COR.gravata], [1, 3, 1, 1, '#fff3d6'], [3, 2, 1, 1, COR.camisa],
    [2, 6, 1, 1, '#fff3d6'],
  ]
  const asaDir: Retangulo[] = asaEsq.map(([x, y, w, h, c]) => [13 - x - w, y, w, h, c])
  return (
    <svg
      className="borboleta-svg"
      viewBox="0 0 13 11"
      width="100%"
      height="100%"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <g ref={asaEsqRef} className="borboleta-asa"><Pixel r={asaEsq} /></g>
      <g ref={asaDirRef} className="borboleta-asa"><Pixel r={asaDir} /></g>
      <Pixel r={[
        [6, 2, 1, 7, COR.contorno], [5, 1, 3, 2, COR.contorno],
        [4, 0, 1, 1, COR.contorno], [8, 0, 1, 1, COR.contorno],
        [5, 0, 1, 1, COR.terracota], [7, 0, 1, 1, COR.terracota],
      ]} />
    </svg>
  )
}

export function MascoteSVG({
  tamanho = 56,
  estado = 'parado',
  virado = false,
}: {
  tamanho?: number
  estado?: EstadoMascote
  virado?: boolean
}) {
  const altura = (tamanho * 36) / 28
  const [tick, setTick] = useState(0)
  const [reduzido, setReduzido] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const caixaRef = useRef<HTMLSpanElement>(null)
  const borboletaRef = useRef<HTMLSpanElement>(null)
  const asaEsqRef = useRef<SVGGElement>(null)
  const asaDirRef = useRef<SVGGElement>(null)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e: MediaQueryListEvent) => setReduzido(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Quadros da pixel art: passos, aceno, piscar e olhar ao redor.
  useEffect(() => {
    if (reduzido) return
    const t = window.setInterval(() => setTick((v) => v + 1), 170)
    return () => window.clearInterval(t)
  }, [reduzido])

  // Borboleta: voa em lemniscata ao redor, pousa no ombro por alguns
  // segundos a cada ciclo de 18 s e volta a voar. Movimento reduzido:
  // fica pousada no ombro, sem voo.
  useEffect(() => {
    const borboleta = borboletaRef.current
    if (!borboleta) return
    const larguraB = tamanho * 0.46
    const alturaB = (larguraB * 11) / 13
    const ombroX = tamanho * (virado ? 0.14 : 0.86)
    const ombroY = altura * 0.46
    const pousar = () => {
      borboleta.style.transform =
        `translate(${ombroX - larguraB / 2}px, ${ombroY - alturaB / 2}px) rotate(${virado ? 10 : -10}deg)`
      if (caixaRef.current) caixaRef.current.dataset.borboleta = 'pousada'
    }
    if (reduzido) {
      pousar()
      return
    }
    let raf = 0
    const inicio = performance.now()
    const suave = (v: number) => {
      const c = Math.min(1, Math.max(0, v))
      return c * c * (3 - 2 * c)
    }
    const voar = (agora: number) => {
      raf = requestAnimationFrame(voar)
      const t = (agora - inicio) / 1000
      const fase = (t + 6) % 18
      // Trajetória de voo (lemniscata ao redor da cabeça/ombros)
      const ang = t * 1.15
      const orbX = tamanho * 0.5 + Math.sin(ang) * tamanho * 0.52
      const orbY = altura * 0.24 + Math.sin(ang) * Math.cos(ang) * altura * 0.34
      // 0 = voando, 1 = pousada no ombro
      let pouso = 0
      if (fase >= 9.5 && fase < 11) pouso = suave((fase - 9.5) / 1.5)
      else if (fase >= 11 && fase < 14.5) pouso = 1
      else if (fase >= 14.5 && fase < 16) pouso = 1 - suave((fase - 14.5) / 1.5)
      const x = orbX + (ombroX - orbX) * pouso
      const y = orbY + (ombroY - orbY) * pouso + (pouso === 1 ? Math.sin(t * 2.2) * 0.6 : 0)
      const inclinacao = Math.cos(ang) * 16 * (1 - pouso) + (virado ? 10 : -10) * pouso
      borboleta.style.transform =
        `translate(${x - larguraB / 2}px, ${y - alturaB / 2}px) rotate(${inclinacao}deg)`
      // Asas: batida rápida voando, abrir/fechar devagar pousada
      const batidaVoo = 0.3 + 0.7 * Math.abs(Math.sin(t * 20))
      const batidaPouso = 0.62 + 0.38 * Math.sin(t * 2.6)
      const escala = batidaVoo + (batidaPouso - batidaVoo) * pouso
      if (asaEsqRef.current) asaEsqRef.current.style.transform = `scaleX(${escala})`
      if (asaDirRef.current) asaDirRef.current.style.transform = `scaleX(${escala})`
      if (caixaRef.current) {
        caixaRef.current.dataset.borboleta = pouso === 1 ? 'pousada' : 'voando'
      }
    }
    raf = requestAnimationFrame(voar)
    return () => cancelAnimationFrame(raf)
  }, [tamanho, altura, virado, reduzido])

  const quadro = reduzido ? 1 : tick % 4
  const piscando = !reduzido && tick % 23 === 0
  const olhar = reduzido || estado === 'andando' ? 0 : Math.floor(tick / 14) % 3 - 1
  return (
    <span
      ref={caixaRef}
      className="prof-mascote"
      data-borboleta="voando"
      style={{ width: tamanho, height: altura }}
    >
      <span className={`prof-corpo prof-${estado}${virado ? ' prof-virado' : ''}`}>
        <ProfessorPixel estado={estado} quadro={quadro} piscando={piscando} olhar={olhar} />
      </span>
      <span ref={borboletaRef} className="borboleta" aria-hidden="true">
        <BorboletaPixel asaEsqRef={asaEsqRef} asaDirRef={asaDirRef} />
      </span>
    </span>
  )
}

export const FRASES_PROFESSOR = [
  'Um núcleo por vez e o tronco inteiro faz sentido.',
  'Girou o modelo hoje? Ver de outro ângulo fixa melhor.',
  'Lado esquerdo, lado direito: confira sempre a lateralidade.',
  'Quem localiza a lesão já resolveu metade da questão.',
  'Respira. O nervo facial também tem vários ramos e dá conta.',
  'Repetir com calma vence decorar com pressa.',
  'Achou o ambíguo? Ele adora se esconder no bulbo.',
  'Teoria, semiologia e 3D juntos: é assim que fixa.',
  'Errar no simulado aqui é barato. Aproveita!',
  'Cada sinapse de hoje é um acerto na prova prática.',
  'Se travou, volta ao Atlas e enquadra a estrutura.',
  'Nome em latim não morde. Quase nunca.',
  'Estudar 20 minutos focado vale mais que 2 horas no automático.',
  'O tronco é pequeno, mas manda em quase tudo. Respeita.',
  'Você já sabe mais neuroanatomia que ontem. Continua!',
  'Até a borboleta no meu ombro já decorou os nervos cranianos. Você também consegue.',
]

function fraseAleatoria(excluir?: string | null) {
  const pool = FRASES_PROFESSOR.filter((f) => f !== excluir)
  return pool[Math.floor(Math.random() * pool.length)]
}

/* ================= Tela de abertura ================= */

export function Splash({
  carregandoModelo,
  onComecar,
  onPularTour,
}: {
  carregandoModelo: boolean
  onComecar: () => void
  onPularTour: () => void
}) {
  return (
    <div className="splash" role="dialog" aria-modal="true" aria-labelledby="splash-titulo">
      <div className="splash-cartao">
        <MascoteSVG tamanho={146} estado="acenando" />
        <h2 id="splash-titulo">
          Atlas <span>Neuroanatomia</span>
        </h2>
        <p className="splash-frase">
          Olá! Eu sou o <strong>Professor Ângelo</strong>, uma homenagem em pixel art ao Ângelo Machado.
          Com minha borboleta companheira, vou te mostrar o tronco encefálico e os nervos cranianos III–XII
          em 3D, com teoria, semiologia, simulado e questões — tudo ligado pela mesma estrutura.
        </p>
        <div className="splash-acoes">
          <button className="btn btn-primario" autoFocus onClick={onComecar}>
            Começar
          </button>
          <button className="btn" onClick={onPularTour}>
            Pular o tour
          </button>
        </div>
        <p className="splash-modelo" role="status">
          {carregandoModelo ? (
            <>
              <span className="ponto-vivo" aria-hidden />
              Preparando o modelo 3D em segundo plano…
            </>
          ) : (
            'Modelo 3D pronto atrás desta tela.'
          )}
        </p>
      </div>
    </div>
  )
}

/* ================= Tour guiado ================= */

interface PassoTour {
  titulo: string
  texto: React.ReactNode
  pilar?: Pilar
  alvo?: string
}

const PASSOS: PassoTour[] = [
  {
    titulo: 'Olá, eu sou o Professor Ângelo!',
    texto: (
      <>
        Sou o mascote deste atlas, em homenagem ao <strong>Ângelo Machado</strong> — e esta borboleta vive
        voando ao meu redor e pousando no meu ombro. Em menos de um minuto te apresento os{' '}
        <strong>cinco pilares</strong> e os controles principais. Pode pular quando quiser.
      </>
    ),
    pilar: 'atlas',
  },
  {
    titulo: 'Atlas 3D',
    texto: (
      <>
        Aqui você <strong>gira, aproxima e toca nas estruturas</strong> do tronco encefálico e dos nervos
        III–XII. Toque numa para identificá-la.
      </>
    ),
    pilar: 'atlas',
    alvo: '[data-tour="pilar-atlas"]',
  },
  {
    titulo: 'Teoria',
    texto: (
      <>
        A ficha teórica da estrutura selecionada, com fonte por bloco — em curadoria a partir do{' '}
        <strong>Ângelo Machado</strong>, sem texto inventado.
      </>
    ),
    pilar: 'teoria',
    alvo: '[data-tour="pilar-teoria"]',
  },
  {
    titulo: 'Semiologia',
    texto: (
      <>
        Como examinar e o que aparece quando a estrutura lesa, em curadoria a partir do <strong>DeJong</strong>{' '}
        e dos resumos. A seleção é a mesma em todos os pilares.
      </>
    ),
    pilar: 'semiologia',
    alvo: '[data-tour="pilar-semiologia"]',
  },
  {
    titulo: 'Simulado',
    texto: (
      <>
        Treino de prova prática. Já funciona o <strong>“Encontre e clique”</strong>: eu peço uma estrutura e
        você clica nela no modelo.
      </>
    ),
    pilar: 'simulado',
    alvo: '[data-tour="pilar-simulado"]',
  },
  {
    titulo: 'Questões',
    texto: (
      <>
        Os formatos de questão previstos estão aqui, marcados honestamente como <strong>em construção</strong>{' '}
        até o banco ter gabarito revisado.
      </>
    ),
    pilar: 'questoes',
    alvo: '[data-tour="pilar-questoes"]',
  },
  {
    titulo: 'Busca universal',
    texto: (
      <>
        Busque qualquer estrutura pelo nome — com ou sem acento — de qualquer pilar. Atalho:{' '}
        <strong>/</strong> ou <strong>Ctrl+K</strong>.
      </>
    ),
    pilar: 'atlas',
    alvo: '[data-tour="busca"]',
  },
  {
    titulo: 'Camadas e fantasma',
    texto: (
      <>
        Ligue e desligue nervos, núcleos e tratos, e baixe o <strong>fantasma do tronco</strong> para enxergar
        as estruturas por dentro.
      </>
    ),
    pilar: 'atlas',
    alvo: '[data-tour="camadas"]',
  },
  {
    titulo: 'Pronto, vamos estudar!',
    texto: (
      <>
        Depois do tour eu fico passeando na parte de baixo da tela. <strong>Clique em mim</strong> para uma
        frase de incentivo, ou no botão <strong>•••</strong> ao meu lado para pausar, esconder ou rever este
        tour.
      </>
    ),
    pilar: 'atlas',
  },
]

export function Tour({
  onFechar,
  onIrParaPilar,
}: {
  onFechar: () => void
  onIrParaPilar: (p: Pilar) => void
}) {
  const [passo, setPasso] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const balaoRef = useRef<HTMLDivElement>(null)
  const atual = PASSOS[passo]
  const ultimo = passo === PASSOS.length - 1

  useEffect(() => {
    if (atual.pilar) onIrParaPilar(atual.pilar)
    setRect(null)
    let cancelado = false
    const medir = () => {
      if (cancelado || !atual.alvo) return
      const el = document.querySelector(atual.alvo)
      if (!el) return
      const r = el.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' })
        window.setTimeout(() => {
          if (!cancelado) setRect(el.getBoundingClientRect())
        }, 420)
      } else {
        setRect(r)
      }
    }
    const t = window.setTimeout(medir, 360)
    window.addEventListener('resize', medir)
    balaoRef.current?.focus()
    return () => {
      cancelado = true
      window.clearTimeout(t)
      window.removeEventListener('resize', medir)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passo])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
      if (e.key === 'ArrowRight' && !ultimo) setPasso((p) => p + 1)
      if (e.key === 'ArrowLeft' && passo > 0) setPasso((p) => p - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onFechar, ultimo, passo])

  const estiloBalao: React.CSSProperties = !rect
    ? { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }
    : rect.right < 190 && window.innerWidth > 700
      ? // trilho lateral: balão ao lado do elemento destacado, sem cobri-lo
        { left: rect.right + 24, top: Math.min(Math.max(12, rect.top - 30), window.innerHeight - 300) }
      : {
          left: Math.min(Math.max(12, rect.left + rect.width / 2 - 175), window.innerWidth - 362),
          top:
            rect.bottom + 270 < window.innerHeight
              ? rect.bottom + 18
              : Math.max(12, rect.top - 268),
        }

  return (
    <>
      <div className="tour-veu" style={rect ? { background: 'transparent' } : undefined} aria-hidden />
      {rect && (
        <div
          className="tour-spotlight"
          aria-hidden
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
          }}
        />
      )}
      <div
        className="tour-balao"
        style={estiloBalao}
        role="dialog"
        aria-modal="true"
        aria-label={`Tour guiado, passo ${passo + 1} de ${PASSOS.length}: ${atual.titulo}`}
        ref={balaoRef}
        tabIndex={-1}
      >
        <div className="tour-balao-topo">
          <MascoteSVG tamanho={46} estado={ultimo ? 'pulando' : atual.alvo ? 'apontando' : 'acenando'} />
          <h3>{atual.titulo}</h3>
        </div>
        <p>{atual.texto}</p>
        <div className="tour-pontos" aria-hidden>
          {PASSOS.map((_, i) => (
            <span key={i} className={i === passo ? 'atual' : undefined} />
          ))}
        </div>
        <div className="tour-acoes">
          <button className="tour-pular" onClick={onFechar}>
            Pular tour
          </button>
          <span className="espaco" />
          {passo > 0 && (
            <button className="btn" onClick={() => setPasso((p) => p - 1)}>
              Voltar
            </button>
          )}
          {ultimo ? (
            <button className="btn btn-primario" onClick={onFechar}>
              Vamos estudar!
            </button>
          ) : (
            <button className="btn btn-primario" onClick={() => setPasso((p) => p + 1)}>
              Próximo
            </button>
          )}
        </div>
      </div>
    </>
  )
}

/* ================= Professor Ângelo passeando ================= */

type ModoMascote = 'andando' | 'parado' | 'pulando' | 'acenando'

export function MascotePasseando({
  pausado,
  reduzido,
  onAlternarPausa,
  onEsconder,
  onReverTour,
}: {
  pausado: boolean
  reduzido: boolean
  onAlternarPausa: () => void
  onEsconder: () => void
  onReverTour: () => void
}) {
  const faixaRef = useRef<HTMLDivElement>(null)
  const seguidorRef = useRef<HTMLDivElement>(null)
  const [modo, setModo] = useState<ModoMascote>('parado')
  const [virado, setVirado] = useState(false)
  const [frase, setFrase] = useState<string | null>(null)
  const [balaoDireita, setBalaoDireita] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const fraseTimer = useRef<number | undefined>(undefined)
  const estado = useRef({ x: 36, dir: 1, modo: 'andando' as ModoMascote, ate: 0 })

  const mostrarFrase = (texto: string) => {
    const largura = faixaRef.current?.clientWidth ?? 600
    setBalaoDireita(estado.current.x > largura * 0.6)
    setFrase(texto)
    window.clearTimeout(fraseTimer.current)
    fraseTimer.current = window.setTimeout(() => setFrase(null), 6500)
  }

  // Passeio com rAF + transform direto no DOM (sem re-render por frame).
  useEffect(() => {
    const seguidor = seguidorRef.current
    const faixa = faixaRef.current
    if (!seguidor || !faixa) return
    if (reduzido) estado.current.x = 14
    seguidor.style.transform = `translateX(${estado.current.x}px)`
    if (pausado || reduzido) {
      estado.current.modo = 'parado'
      setModo('parado')
      return
    }
    let raf = 0
    let anterior = performance.now()
    estado.current.modo = 'andando'
    estado.current.ate = anterior + 4000 + Math.random() * 5000
    setModo('andando')
    const passo = (agora: number) => {
      raf = requestAnimationFrame(passo)
      const dt = Math.min(agora - anterior, 80) / 1000
      anterior = agora
      const e = estado.current
      const maxX = Math.max(0, faixa.clientWidth - 74)
      if (e.x > maxX) e.x = maxX
      if (agora >= e.ate) {
        const sorteio = Math.random()
        if (e.modo !== 'andando') {
          e.modo = 'andando'
          if (Math.random() < 0.3) e.dir = -e.dir
          e.ate = agora + 4000 + Math.random() * 6000
        } else if (sorteio < 0.45) {
          e.ate = agora + 4000 + Math.random() * 6000
        } else if (sorteio < 0.68) {
          e.modo = 'parado'
          e.ate = agora + 2000 + Math.random() * 2600
        } else if (sorteio < 0.84) {
          e.modo = 'pulando'
          e.ate = agora + 680
        } else {
          e.modo = 'acenando'
          e.ate = agora + 1800
        }
        setModo(e.modo)
        setVirado(e.dir < 0)
      }
      if (e.modo === 'andando') {
        e.x += e.dir * 32 * dt
        if (e.x <= 0) {
          e.x = 0
          e.dir = 1
          setVirado(false)
        } else if (e.x >= maxX) {
          e.x = maxX
          e.dir = -1
          setVirado(true)
        }
      }
      seguidor.style.transform = `translateX(${e.x}px)`
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [pausado, reduzido])

  // Frases automáticas a cada ~45–90 s (nunca com pausa ou movimento reduzido).
  useEffect(() => {
    if (pausado || reduzido) return
    let vivo = true
    let t: number
    const agendar = () => {
      t = window.setTimeout(
        () => {
          if (!vivo) return
          mostrarFrase(fraseAleatoria())
          agendar()
        },
        45000 + Math.random() * 45000,
      )
    }
    agendar()
    return () => {
      vivo = false
      window.clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pausado, reduzido])

  useEffect(() => () => window.clearTimeout(fraseTimer.current), [])

  const aoClicar = () => {
    mostrarFrase(fraseAleatoria(frase))
    if (!reduzido) {
      estado.current.modo = 'pulando'
      estado.current.ate = performance.now() + 680
      setModo('pulando')
    }
  }

  return (
    <div className="nino-faixa" ref={faixaRef}>
      <div
        ref={seguidorRef}
        style={{ position: 'absolute', bottom: 0, left: 0, width: 76, height: 88, willChange: 'transform' }}
      >
        {frase && (
          <div className={balaoDireita ? 'nino-balao direita' : 'nino-balao'} role="status">
            {frase}
          </div>
        )}
        {menuAberto && (
          <div className="nino-menu" role="menu" aria-label="Opções do Professor Ângelo" style={balaoDireita ? { right: 0 } : { left: 0 }}>
            <button
              role="menuitem"
              onClick={() => {
                setMenuAberto(false)
                onAlternarPausa()
              }}
            >
              {pausado ? 'Retomar passeio' : 'Pausar passeio'}
            </button>
            <button
              role="menuitem"
              onClick={() => {
                setMenuAberto(false)
                onReverTour()
              }}
            >
              Rever o tour
            </button>
            <button
              role="menuitem"
              onClick={() => {
                setMenuAberto(false)
                onEsconder()
              }}
            >
              Esconder o Professor Ângelo
            </button>
          </div>
        )}
        <button
          className="nino-menu-btn"
          style={{ left: 52 }}
          aria-label="Opções do Professor Ângelo: pausar, rever tour ou esconder"
          aria-haspopup="menu"
          aria-expanded={menuAberto}
          onClick={() => {
            const largura = faixaRef.current?.clientWidth ?? 600
            setBalaoDireita(estado.current.x > largura * 0.6)
            setMenuAberto((v) => !v)
          }}
        >
          •••
        </button>
        <button
          className="nino-andarilho"
          onClick={aoClicar}
          aria-label="Professor Ângelo. Toque para uma frase de incentivo"
          title="Professor Ângelo"
        >
          <MascoteSVG tamanho={58} estado={modo} virado={virado} />
        </button>
      </div>
    </div>
  )
}
