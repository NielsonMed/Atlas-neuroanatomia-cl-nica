import { useEffect, useRef, useState } from 'react'
import type { Pilar } from './dados'

/* ============ Professor Ângelo (pixel art original, homenagem ao Ângelo Machado) ============ */
/* Sprite desenhado em código numa grade 28×36: professor idoso de cabelos
   grisalhos laterais, óculos grandes, jaleco creme aberto, camisa olive e
   gravata chile. A borboleta pixel art voa ao redor e pousa no ombro. */

type EstadoMascote =
  | 'parado' | 'andando' | 'pulando' | 'acenando' | 'apontando'
  | 'segurando-livro' | 'lendo' | 'dormindo' | 'rede' | 'observando'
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
  if (estado === 'lendo' || estado === 'segurando-livro') {
    // Braços dobrados à frente, segurando o livro aberto (desenhado no corpo).
    return [
      [3, 16, 3, 6, COR.jaleco], [4, 21, 5, 2, COR.jaleco], [8, 22, 2, 2, COR.pele],
      [22, 16, 3, 6, COR.jaleco], [19, 21, 5, 2, COR.jaleco], [18, 22, 2, 2, COR.pele],
    ]
  }
  if (estado === 'rede') {
    // Braço direito erguido segurando a rede (cabo e aro desenhados no corpo).
    const dx = quadro % 2 === 0 ? 0 : 1
    return [
      ...esquerdoBaixo,
      [23, 14, 3, 4, COR.jaleco], [24 + dx, 9, 3, 6, COR.jaleco], [25 + dx, 7, 2, 2, COR.pele],
    ]
  }
  if (estado === 'observando') {
    // Mão no queixo, olhando a borboleta.
    return [
      ...esquerdoBaixo,
      [23, 16, 3, 5, COR.jaleco], [20, 19, 4, 2, COR.jaleco], [18, 16, 2, 3, COR.pele],
    ]
  }
  return [...esquerdoBaixo, ...direitoBaixo]
}

function pernas(estado: EstadoMascote, quadro: number): Retangulo[] {
  if (estado === 'lendo' || estado === 'dormindo') {
    // Sentado na banqueta: coxas horizontais, canelas verticais, pés no chão.
    return [
      [7, 27, 7, 3, COR.calca], [14, 27, 7, 3, COR.calcaClara],
      [8, 30, 3, 4, COR.calca], [17, 30, 3, 4, COR.calca],
      [7, 34, 5, 2, COR.sapato], [16, 34, 5, 2, COR.sapato],
    ]
  }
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
  const olhos: Retangulo[] = piscando || estado === 'dormindo'
    ? [[8, 10, 4, 1, COR.contorno], [16, 10, 4, 1, COR.contorno]]
    : [[9 + olhar, 9, 2, 2, COR.contorno], [17 + olhar, 9, 2, 2, COR.contorno]]
  // Livro aberto nas mãos; a página direita "vira" a cada poucos quadros.
  const virando = estado === 'lendo' && quadro === 3
  const livro: Retangulo[] =
    estado === 'lendo' || estado === 'segurando-livro'
      ? [
          [7, 20, 14, 7, COR.gravata], [8, 21, 6, 5, '#fff3d6'],
          [14, 21, virando ? 3 : 6, 5, '#fff8ec'], [13, 21, 1, 5, COR.jalecoSombra],
          [9, 22, 4, 1, COR.cabeloSombra], [9, 24, 4, 1, COR.cabeloSombra],
          [15, 22, 4, 1, COR.cabeloSombra], [15, 24, 3, 1, COR.cabeloSombra],
        ]
      : []
  // Rede de borboleta: cabo diagonal e aro com malha translúcida.
  const rede: Retangulo[] =
    estado === 'rede'
      ? [
          [26, 7, 1, 3, '#8a5a33'], [27, 4, 1, 3, '#8a5a33'],
          [24, 0, 6, 1, COR.contorno], [24, 4, 6, 1, COR.contorno],
          [24, 1, 1, 3, COR.contorno], [29, 1, 1, 3, COR.contorno],
          [25, 1, 4, 3, 'rgba(255,243,214,0.55)'], [26, 1, 1, 3, 'rgba(122,72,32,0.5)'],
          [25, 2, 4, 1, 'rgba(122,72,32,0.5)'],
        ]
      : []
  // "Zzz" pixelados subindo enquanto cochila (posição varia com o quadro).
  const zzz: Retangulo[] =
    estado === 'dormindo'
      ? [0, 1, 2].flatMap((i): Retangulo[] => {
          const sobe = (quadro + i) % 4
          const x = 22 + i * 2
          const y = 6 - i * 3 - sobe
          const t = i + 1
          return [
            [x, y, t + 1, 1, COR.terracota],
            [x + t - 1, y + 1, 1, 1, COR.terracota],
            [x, y + 2, t + 1, 1, COR.terracota],
          ]
        })
      : []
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
      <g
        transform={
          estado === 'dormindo'
            ? `translate(1 ${1 + (quadro % 2)}) rotate(4 14 14)`
            : estado === 'lendo'
              ? `translate(0 ${quadro % 2})`
              : undefined
        }
      >
        <Pixel r={corpo} />
        <Pixel r={olhos} />
      </g>
      <Pixel r={livro} />
      <Pixel r={rede} />
      <Pixel r={zzz} />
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
  borboletaPousada = false,
}: {
  tamanho?: number
  estado?: EstadoMascote
  virado?: boolean
  /** Força a borboleta pousada no ombro (cochilo, leitura, reduced-motion). */
  borboletaPousada?: boolean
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
    const t = window.setInterval(() => setTick((v) => v + 1), 280)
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
    if (reduzido || borboletaPousada) {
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
  }, [tamanho, altura, virado, reduzido, borboletaPousada])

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
  reduzido,
  onSair,
}: {
  carregandoModelo: boolean
  reduzido: boolean
  onSair: () => void
}) {
  // Abertura em TODA abertura/recarregamento: mínimo elegante de ~1,2 s,
  // sai quando o modelo carrega e nunca passa de 3 s. Sem botão: sai sozinha.
  const [saindo, setSaindo] = useState(false)
  const inicio = useRef(performance.now())
  const carregandoRef = useRef(carregandoModelo)
  carregandoRef.current = carregandoModelo
  const sairRef = useRef(onSair)
  sairRef.current = onSair

  useEffect(() => {
    let timerSaida = 0
    const t = window.setInterval(() => {
      const decorrido = performance.now() - inicio.current
      if ((decorrido >= 1200 && !carregandoRef.current) || decorrido >= 3000) {
        window.clearInterval(t)
        setSaindo(true)
        timerSaida = window.setTimeout(() => sairRef.current(), reduzido ? 0 : 480)
      }
    }, 90)
    return () => {
      window.clearInterval(t)
      window.clearTimeout(timerSaida)
    }
  }, [reduzido])

  return (
    <div
      className={saindo ? 'splash splash-saindo' : 'splash'}
      role="status"
      aria-label="Atlas de Neuroanatomia Clínica — carregando"
    >
      <div className="splash-cartao">
        <div className="splash-ns" aria-hidden="true">
          NS
        </div>
        <svg className="splash-floreio" viewBox="0 0 220 24" aria-hidden="true">
          <path d="M6 14 C 60 4, 120 22, 214 8" fill="none" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <h1 id="splash-titulo" className="splash-titulo">
          Atlas de Neuroanatomia Clínica
        </h1>
        <div className="splash-carregando" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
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
        <strong>Gire, aproxime e toque</strong> nas 1.315 estruturas — encéfalo, medula, nervos, vasos, ossos e sentidos — para identificá-las.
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
        Use os <strong>presets</strong> ou ligue as 14 camadas uma a uma. Baixe o <strong>fantasma</strong> para enxergar por dentro do telencéfalo, do tronco e dos ossos.
      </>
    ),
    pilar: 'atlas',
    alvo: '[data-tour="camadas"]',
  },
  {
    titulo: 'Professor, laboratório e Pomodoro',
    texto: (
      <>
        Depois do tour fico no meu <strong>laboratório</strong>, embaixo: leio, tento pegar a borboleta e
        às vezes cochilo. <strong>Clique em mim</strong> p/ uma frase; <strong>duplo clique</strong> (ou
        tecla G) abre a <strong>guia com Pomodoro</strong> configurável. Para me <strong>desativar</strong>,
        use o botão fixo no <strong>canto inferior direito</strong>, destacado aqui.
      </>
    ),
    pilar: 'atlas',
    alvo: '[data-tour="botao-professor"]',
  },
  {
    titulo: 'Pronto, vamos estudar!',
    texto: (
      <>
        Um núcleo por vez, com calma e com a borboleta de companhia. Bom estudo — e lembra do Pomodoro:
        foco, pausa, e o Professor cochilando na pausa por você.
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

  // Cartão sempre dentro da viewport: largura/altura limitadas no CSS (texto
  // com rolagem interna, botões no rodapé fixo) e posição com margem segura —
  // no mobile acima da barra de abas/laboratório, nunca cortado embaixo.
  const larguraBalao = Math.min(350, window.innerWidth - 24)
  const margemInferior = window.innerWidth <= 860 ? 100 : 16
  const estiloBalao: React.CSSProperties = !rect
    ? { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }
    : rect.right < 190 && window.innerWidth > 700
      ? // trilho lateral: balão ao lado do elemento destacado, sem cobri-lo
        {
          left: rect.right + 24,
          top: Math.min(Math.max(12, rect.top - 30), Math.max(12, window.innerHeight - 460)),
        }
      : {
          left: Math.min(
            Math.max(12, rect.left + rect.width / 2 - larguraBalao / 2),
            window.innerWidth - larguraBalao - 12,
          ),
          ...(window.innerHeight - rect.bottom >= 340
            ? { top: rect.bottom + 18 }
            : { bottom: margemInferior }),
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
        <div className="tour-texto">
          <p>{atual.texto}</p>
        </div>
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

/* ================= Laboratório de anatomia (cenário pixel art) ================= */
/* Cenário desenhado em código (rects SVG, grade 480×96): estante de livros,
   bancada com frascos/cérebro/crânio, quadro, luminária, rede de borboleta
   encostada e banqueta. pointer-events: none — nunca bloqueia o app. */

export const ESTACOES = { estante: 0.16, bancada: 0.47, cadeira: 0.74 } as const

const LIVRO_CORES = ['#ae431e', '#8a8635', '#d06224', '#5c5920', '#c97b4a', '#7d8c5c', '#e9a820']

function fileiraLivros(x: number, y: number, n: number, semente: number): Retangulo[] {
  const r: Retangulo[] = []
  let cx = x
  for (let i = 0; i < n; i++) {
    const w = 4 + ((i * 7 + semente) % 3)
    const h = 13 + ((i * 5 + semente) % 4)
    r.push([cx, y - h, w, h, LIVRO_CORES[(i + semente) % LIVRO_CORES.length]])
    r.push([cx + 1, y - h + 2, w - 2, 1, '#fff3d6'])
    cx += w + 1
  }
  return r
}

export function LaboratorioCenario() {
  const madeira = '#8a5a33'
  const madeiraClara = '#a9743f'
  const madeiraEscura = '#6e4525'
  const rects: Retangulo[] = [
    // Parede e chão
    [0, 0, 480, 78, 'rgba(255,243,214,0.35)'],
    [0, 78, 480, 18, 'rgba(169,116,63,0.55)'],
    [0, 78, 480, 2, madeiraEscura],
    ...Array.from({ length: 12 }, (_, i): Retangulo => [i * 40 + 8, 84, 24, 1, 'rgba(110,69,37,0.6)']),
    // Quadro de anatomia na parede (cérebro esquemático)
    [150, 6, 64, 40, madeiraEscura], [153, 9, 58, 34, '#fff8ec'],
    [168, 16, 26, 16, '#e0a370'], [172, 13, 18, 4, '#e0a370'], [180, 16, 2, 16, '#b96f3e'],
    [164, 22, 6, 4, '#d97b4f'], [192, 22, 6, 4, '#d97b4f'], [176, 32, 10, 6, '#c97b4a'],
    [158, 38, 20, 2, '#a79f8e'], [184, 38, 22, 2, '#a79f8e'],
    // Luminária pendurada
    [300, 0, 2, 12, COR.contorno], [292, 12, 18, 3, '#ae431e'], [295, 15, 12, 4, '#d06224'],
    [298, 19, 6, 3, '#ffd24d'], [290, 24, 22, 10, 'rgba(255,210,77,0.18)'],
    // Estante de livros (esquerda)
    [18, 8, 86, 70, madeira], [22, 12, 78, 62, madeiraEscura],
    [22, 32, 78, 3, madeiraClara], [22, 53, 78, 3, madeiraClara], [22, 74, 78, 4, madeiraClara],
    ...fileiraLivros(25, 32, 11, 1),
    ...fileiraLivros(25, 53, 11, 3),
    ...fileiraLivros(25, 74, 7, 5),
    [72, 62, 24, 4, '#ae431e'], [74, 66, 20, 4, '#8a8635'], [76, 70, 16, 4, '#d06224'],
    // Bancada de laboratório (centro) com frascos, cérebro e crânio
    [196, 52, 128, 5, madeiraClara], [196, 52, 128, 2, madeira],
    [202, 57, 6, 21, madeiraEscura], [312, 57, 6, 21, madeiraEscura],
    [202, 68, 116, 3, madeira],
    // Frascos
    [206, 38, 8, 14, '#7d8c5c'], [208, 34, 4, 4, '#5c5920'], [207, 44, 6, 6, '#a8b8a2'],
    [218, 42, 7, 10, '#c97b4a'], [220, 38, 3, 4, '#ae431e'], [219, 47, 5, 4, '#e0a370'],
    [229, 36, 6, 16, '#4f6f6a'], [231, 32, 2, 4, '#3b2413'], [230, 43, 4, 7, '#7d8c5c'],
    // Modelo de cérebro sobre suporte
    [252, 48, 20, 3, madeiraEscura], [260, 44, 4, 4, madeira],
    [248, 34, 28, 11, '#e0a370'], [252, 31, 20, 4, '#e0a370'], [261, 34, 2, 11, '#b96f3e'],
    [250, 38, 6, 3, '#d97b4f'], [268, 38, 6, 3, '#d97b4f'],
    // Crânio pixelado
    [288, 36, 16, 12, '#fff8ec'], [291, 48, 10, 4, '#e2cda9'],
    [291, 40, 4, 4, COR.contorno], [298, 40, 4, 4, COR.contorno], [295, 45, 3, 3, COR.contorno],
    [292, 49, 1, 3, COR.contorno], [295, 49, 1, 3, COR.contorno], [298, 49, 1, 3, COR.contorno],
    // Livros empilhados na bancada
    [196, 46, 14, 3, '#8a8635'], [198, 43, 11, 3, '#ae431e'],
    // Banqueta/cadeira (estação de leitura e cochilo)
    [348, 34, 4, 30, madeiraEscura], [352, 38, 18, 3, madeira], [352, 46, 18, 3, madeira],
    [346, 56, 34, 5, madeiraClara], [348, 61, 4, 17, madeiraEscura], [374, 61, 4, 17, madeiraEscura],
    [348, 70, 30, 2, madeira],
    // Rede de borboleta encostada na parede (direita)
    [424, 30, 2, 48, '#8a5a33'], [426, 22, 2, 10, '#8a5a33'],
    [414, 4, 26, 2, COR.contorno], [414, 20, 26, 2, COR.contorno],
    [414, 6, 2, 14, COR.contorno], [438, 6, 2, 14, COR.contorno],
    [416, 6, 22, 14, 'rgba(255,243,214,0.45)'],
    [421, 6, 1, 14, 'rgba(122,72,32,0.45)'], [427, 6, 1, 14, 'rgba(122,72,32,0.45)'],
    [433, 6, 1, 14, 'rgba(122,72,32,0.45)'], [416, 10, 22, 1, 'rgba(122,72,32,0.45)'],
    [416, 15, 22, 1, 'rgba(122,72,32,0.45)'],
    // Segunda rede menor apoiada na bancada
    [330, 44, 2, 34, '#8a5a33'], [322, 28, 18, 2, COR.contorno], [322, 40, 18, 2, COR.contorno],
    [322, 30, 2, 10, COR.contorno], [338, 30, 2, 10, COR.contorno],
    [324, 30, 14, 10, 'rgba(255,243,214,0.4)'],
    // Planta no canto
    [456, 62, 14, 12, '#ae431e'], [458, 74, 10, 4, '#8f3517'],
    [461, 48, 4, 14, '#5c5920'], [452, 52, 8, 4, '#7d8c5c'], [466, 50, 8, 4, '#8a8635'],
    [456, 44, 6, 5, '#7d8c5c'], [464, 42, 6, 5, '#5c5920'],
  ]
  // Desktop: grade esticada p/ 960 (sem cortar o topo); mobile: versão
  // simplificada/comprimida p/ 260, sem overflow nem corte das estações.
  return (
    <>
      <svg
        className="lab-cenario lab-desktop"
        viewBox="0 0 960 96"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        shapeRendering="crispEdges"
      >
        <g transform="scale(2 1)">
          <Pixel r={rects} />
        </g>
      </svg>
      <svg
        className="lab-cenario lab-mobile"
        viewBox="0 0 260 96"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        shapeRendering="crispEdges"
      >
        <g transform="scale(0.5417 1)">
          <Pixel r={rects} />
        </g>
      </svg>
    </>
  )
}

/* ================= Pomodoro ================= */

export interface PomodoroConfig {
  foco: number
  pausaCurta: number
  pausaLonga: number
  ciclos: number
  som: boolean
}
export type FasePomodoro = 'foco' | 'pausa-curta' | 'pausa-longa'
export interface Pomodoro {
  config: PomodoroConfig
  fase: FasePomodoro
  ciclo: number
  rodando: boolean
  restanteSeg: number
  iniciado: boolean
  definirConfig: (c: PomodoroConfig) => void
  iniciar: () => void
  pausar: () => void
  retomar: () => void
  zerar: () => void
}

const POMODORO_PADRAO: PomodoroConfig = { foco: 25, pausaCurta: 5, pausaLonga: 15, ciclos: 4, som: false }

function duracaoFase(config: PomodoroConfig, fase: FasePomodoro) {
  return (fase === 'foco' ? config.foco : fase === 'pausa-curta' ? config.pausaCurta : config.pausaLonga) * 60
}

function tocarSino() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const ganho = ctx.createGain()
    osc.frequency.value = 880
    ganho.gain.setValueAtTime(0.12, ctx.currentTime)
    ganho.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9)
    osc.connect(ganho).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.9)
  } catch {
    /* sem áudio: aviso visual basta */
  }
}

/** Pomodoro com persistência (config + estado com timestamp) em localStorage. */
export function usePomodoro(onTrocaFase: (fase: FasePomodoro, ciclo: number) => void): Pomodoro {
  const [config, setConfig] = useState<PomodoroConfig>(POMODORO_PADRAO)
  const [fase, setFase] = useState<FasePomodoro>('foco')
  const [ciclo, setCiclo] = useState(1)
  const [rodando, setRodando] = useState(false)
  const [iniciado, setIniciado] = useState(false)
  const [restanteSeg, setRestanteSeg] = useState(POMODORO_PADRAO.foco * 60)
  const terminaEm = useRef<number | null>(null)
  const estadoRef = useRef({ config, fase, ciclo, rodando, iniciado })
  estadoRef.current = { config, fase, ciclo, rodando, iniciado }
  const trocaRef = useRef(onTrocaFase)
  trocaRef.current = onTrocaFase

  const persistir = (extra: Partial<{ restanteSeg: number }> = {}) => {
    try {
      const e = estadoRef.current
      window.localStorage.setItem(
        'atlas:pomodoro',
        JSON.stringify({
          config: e.config, fase: e.fase, ciclo: e.ciclo, rodando: e.rodando,
          iniciado: e.iniciado, terminaEm: terminaEm.current,
          restanteSeg: extra.restanteSeg ?? undefined,
        }),
      )
    } catch { /* armazenamento indisponível */ }
  }

  // Restaura ao montar (inclusive após recarregar, pelo timestamp).
  useEffect(() => {
    try {
      const bruto = window.localStorage.getItem('atlas:pomodoro')
      if (!bruto) return
      const salvo = JSON.parse(bruto) as {
        config: PomodoroConfig; fase: FasePomodoro; ciclo: number
        rodando: boolean; iniciado: boolean; terminaEm: number | null; restanteSeg?: number
      }
      setConfig({ ...POMODORO_PADRAO, ...salvo.config })
      setFase(salvo.fase)
      setCiclo(salvo.ciclo)
      setIniciado(salvo.iniciado)
      if (salvo.rodando && salvo.terminaEm) {
        const restante = Math.round((salvo.terminaEm - Date.now()) / 1000)
        if (restante > 0) {
          terminaEm.current = salvo.terminaEm
          setRestanteSeg(restante)
          setRodando(true)
          return
        }
        // Expirou enquanto a página estava fechada: avança uma fase.
        const proxima: FasePomodoro =
          salvo.fase === 'foco'
            ? salvo.ciclo >= salvo.config.ciclos
              ? 'pausa-longa'
              : 'pausa-curta'
            : 'foco'
        const dur = duracaoFase(salvo.config, proxima)
        terminaEm.current = Date.now() + dur * 1000
        setFase(proxima)
        if (salvo.fase !== 'foco') setCiclo(salvo.fase === 'pausa-longa' ? 1 : salvo.ciclo + 1)
        setRestanteSeg(dur)
        setRodando(true)
        return
      }
      setRestanteSeg(salvo.restanteSeg ?? duracaoFase(salvo.config, salvo.fase))
    } catch { /* segue com o padrão */ }
  }, [])

  // Contagem + troca automática de fase.
  useEffect(() => {
    if (!rodando) return
    const t = window.setInterval(() => {
      if (!terminaEm.current) return
      const restante = Math.round((terminaEm.current - Date.now()) / 1000)
      if (restante > 0) {
        setRestanteSeg(restante)
        return
      }
      const e = estadoRef.current
      let proxima: FasePomodoro
      let proximoCiclo = e.ciclo
      if (e.fase === 'foco') {
        proxima = e.ciclo >= e.config.ciclos ? 'pausa-longa' : 'pausa-curta'
      } else {
        proxima = 'foco'
        proximoCiclo = e.fase === 'pausa-longa' ? 1 : e.ciclo + 1
      }
      const dur = duracaoFase(e.config, proxima)
      terminaEm.current = Date.now() + dur * 1000
      setFase(proxima)
      setCiclo(proximoCiclo)
      setRestanteSeg(dur)
      if (e.config.som) tocarSino()
      trocaRef.current(proxima, proximoCiclo)
      window.setTimeout(() => persistir(), 0)
    }, 500)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rodando])

  const definirConfig = (c: PomodoroConfig) => {
    const limpa: PomodoroConfig = {
      foco: Math.min(180, Math.max(1, Math.round(c.foco) || 25)),
      pausaCurta: Math.min(60, Math.max(1, Math.round(c.pausaCurta) || 5)),
      pausaLonga: Math.min(90, Math.max(1, Math.round(c.pausaLonga) || 15)),
      ciclos: Math.min(12, Math.max(1, Math.round(c.ciclos) || 4)),
      som: c.som,
    }
    setConfig(limpa)
    if (!estadoRef.current.iniciado) setRestanteSeg(duracaoFase(limpa, estadoRef.current.fase))
    estadoRef.current = { ...estadoRef.current, config: limpa }
    persistir()
  }
  const iniciar = () => {
    const e = estadoRef.current
    const dur = e.iniciado ? restanteSeg : duracaoFase(e.config, e.fase)
    terminaEm.current = Date.now() + dur * 1000
    setRestanteSeg(dur)
    setIniciado(true)
    setRodando(true)
    estadoRef.current = { ...e, iniciado: true, rodando: true }
    persistir()
  }
  const pausar = () => {
    const restante = terminaEm.current
      ? Math.max(0, Math.round((terminaEm.current - Date.now()) / 1000))
      : restanteSeg
    terminaEm.current = null
    setRestanteSeg(restante)
    setRodando(false)
    estadoRef.current = { ...estadoRef.current, rodando: false }
    persistir({ restanteSeg: restante })
  }
  const zerar = () => {
    terminaEm.current = null
    setRodando(false)
    setIniciado(false)
    setFase('foco')
    setCiclo(1)
    setRestanteSeg(duracaoFase(estadoRef.current.config, 'foco'))
    estadoRef.current = { ...estadoRef.current, rodando: false, iniciado: false, fase: 'foco', ciclo: 1 }
    persistir()
  }
  return {
    config, fase, ciclo, rodando, restanteSeg, iniciado,
    definirConfig, iniciar, pausar, retomar: iniciar, zerar,
  }
}

export function rotuloFase(fase: FasePomodoro) {
  return fase === 'foco' ? 'Foco' : fase === 'pausa-curta' ? 'Pausa curta' : 'Pausa longa'
}
export function formatarTempo(seg: number) {
  const m = Math.floor(seg / 60)
  const s = seg % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** Ícone pixel art do botão fixo: Professor com pausa / olho fechado. */
function IconeProfessorPixel({ desativado }: { desativado: boolean }) {
  const r: Retangulo[] = [
    [4, 1, 3, 6, COR.cabelo], [13, 1, 3, 6, COR.cabelo],
    [6, 0, 8, 1, COR.pele], [5, 1, 10, 8, COR.pele], [6, 9, 8, 1, COR.pele],
    [5, 5, 4, 1, COR.contorno], [11, 5, 4, 1, COR.contorno],
    [5, 8, 4, 1, COR.contorno], [11, 8, 4, 1, COR.contorno],
    ...(desativado
      ? [[6, 7, 2, 1, COR.contorno], [12, 7, 2, 1, COR.contorno]] as Retangulo[]
      : [[6, 6, 2, 2, COR.contorno], [12, 6, 2, 2, COR.contorno]] as Retangulo[]),
    [8, 9, 4, 1, COR.gravata],
    [3, 11, 14, 6, COR.jaleco], [8, 11, 4, 6, COR.camisa], [9, 11, 2, 4, COR.gravata],
    ...(desativado
      ? [[15, 12, 2, 5, COR.gravata], [18, 12, 2, 5, COR.gravata]] as Retangulo[]
      : [[16, 12, 1, 5, COR.camisa], [17, 13, 1, 3, COR.camisa], [18, 14, 1, 1, COR.camisa]] as Retangulo[]),
  ]
  return (
    <svg viewBox="0 0 21 18" width="30" height="26" aria-hidden="true" shapeRendering="crispEdges">
      <Pixel r={r} />
    </svg>
  )
}

/** Botão fixo no canto inferior direito: desativa/reativa Professor + cenário. */
export function BotaoProfessorFixo({
  desativado,
  onAlternar,
}: {
  desativado: boolean
  onAlternar: () => void
}) {
  return (
    <button
      className="prof-botao-fixo"
      data-tour="botao-professor"
      aria-label={desativado ? 'Ativar o Professor Ângelo' : 'Desativar o Professor Ângelo'}
      aria-pressed={desativado}
      title={desativado ? 'Ativar o Professor Ângelo' : 'Desativar o Professor Ângelo'}
      onClick={onAlternar}
    >
      <IconeProfessorPixel desativado={desativado} />
      <span>{desativado ? 'Ativar' : 'Desativar'}</span>
    </button>
  )
}

/** Chip do Pomodoro (canto inferior direito, acima do botão fixo). */
export function PomodoroChip({ pomodoro, onAbrir }: { pomodoro: Pomodoro; onAbrir: () => void }) {
  if (!pomodoro.iniciado) return null
  const total = duracaoFase(pomodoro.config, pomodoro.fase)
  const progresso = Math.min(1, Math.max(0, 1 - pomodoro.restanteSeg / total))
  return (
    <button
      className={`pomodoro-chip fase-${pomodoro.fase}${pomodoro.rodando ? '' : ' pausado'}`}
      onClick={onAbrir}
      aria-label={`Pomodoro: ${rotuloFase(pomodoro.fase)}, ${formatarTempo(pomodoro.restanteSeg)} restantes, ciclo ${pomodoro.ciclo} de ${pomodoro.config.ciclos}${pomodoro.rodando ? '' : ', pausado'}. Abrir a guia do Professor`}
      title="Abrir a guia do Professor (Pomodoro)"
    >
      <span className="pomodoro-chip-tempo">{formatarTempo(pomodoro.restanteSeg)}</span>
      <span className="pomodoro-chip-fase">
        {rotuloFase(pomodoro.fase)} · {pomodoro.ciclo}/{pomodoro.config.ciclos}
        {pomodoro.rodando ? '' : ' · pausado'}
      </span>
      <span className="pomodoro-chip-barra" aria-hidden>
        <span style={{ width: `${Math.round(progresso * 100)}%` }} />
      </span>
    </button>
  )
}

/* ================= Professor Ângelo no laboratório ================= */
/* Máquina de estados em ritmo calmo: circula entre estante, bancada e
   cadeira; pega livro, senta e lê, devolve, observa a borboleta, tenta
   pegá-la com a rede (ela pousa no ombro) e de tempos em tempos cochila.
   Pomodoro: foco = lê quieto na cadeira; pausa = cochila/passeia.
   Reduced-motion: sentado lendo, borboleta no ombro, sem ciclo. */

type ModoMascote = EstadoMascote

interface PassoCiclo {
  destino?: keyof typeof ESTACOES
  modo: ModoMascote
  duracaoMs: number
  borboletaPousada?: boolean
}

const CICLO_LABORATORIO: PassoCiclo[] = [
  { destino: 'estante', modo: 'andando', duracaoMs: 0 },
  { modo: 'segurando-livro', duracaoMs: 3200 },
  { destino: 'cadeira', modo: 'andando', duracaoMs: 0 },
  { modo: 'lendo', duracaoMs: 16000, borboletaPousada: true },
  { destino: 'estante', modo: 'andando', duracaoMs: 0 },
  { modo: 'segurando-livro', duracaoMs: 2600 },
  { destino: 'bancada', modo: 'andando', duracaoMs: 0 },
  { modo: 'observando', duracaoMs: 7000 },
  { modo: 'rede', duracaoMs: 4200 },
  { modo: 'observando', duracaoMs: 5000, borboletaPousada: true },
  { destino: 'cadeira', modo: 'andando', duracaoMs: 0 },
  { modo: 'dormindo', duracaoMs: 14000, borboletaPousada: true },
  { modo: 'acenando', duracaoMs: 2600, borboletaPousada: true },
]

export function MascotePasseando({
  pausado,
  reduzido,
  pomodoro,
  fraseExterna,
  guiaAberta,
  onGuiaAberta,
  onAlternarPausa,
  onEsconder,
  onReverTour,
}: {
  pausado: boolean
  reduzido: boolean
  pomodoro: Pomodoro
  /** Frase vinda de fora (ex.: troca de fase do Pomodoro). */
  fraseExterna: { texto: string; id: number } | null
  guiaAberta: boolean
  onGuiaAberta: (aberta: boolean) => void
  onAlternarPausa: () => void
  onEsconder: () => void
  onReverTour: () => void
}) {
  const faixaRef = useRef<HTMLDivElement>(null)
  const seguidorRef = useRef<HTMLDivElement>(null)
  const [modo, setModo] = useState<ModoMascote>(reduzido ? 'lendo' : 'andando')
  const [virado, setVirado] = useState(false)
  const [frase, setFrase] = useState<string | null>(null)
  const [balaoDireita, setBalaoDireita] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const [borboletaPousada, setBorboletaPousada] = useState(reduzido)
  const fraseTimer = useRef<number | undefined>(undefined)
  const cliqueTimer = useRef<number | undefined>(undefined)
  const pos = useRef({ x: 60 })

  const mostrarFrase = (texto: string) => {
    const largura = faixaRef.current?.clientWidth ?? 600
    setBalaoDireita(pos.current.x > largura * 0.55)
    setFrase(texto)
    window.clearTimeout(fraseTimer.current)
    fraseTimer.current = window.setTimeout(() => setFrase(null), 7000)
  }
  const mostrarRef = useRef(mostrarFrase)
  mostrarRef.current = mostrarFrase

  useEffect(() => {
    if (fraseExterna) mostrarRef.current(fraseExterna.texto)
  }, [fraseExterna])

  const pomodoroAtivo = pomodoro.iniciado && pomodoro.rodando
  const fasePomodoro = pomodoro.fase

  // Máquina de estados do laboratório (rAF p/ andar, timeouts p/ ficar).
  useEffect(() => {
    const seguidor = seguidorRef.current
    const faixa = faixaRef.current
    if (!seguidor || !faixa) return
    let cancelado = false
    let raf = 0
    let timer = 0

    const xDaEstacao = (nome: keyof typeof ESTACOES) =>
      Math.max(0, Math.min(faixa.clientWidth - 150, ESTACOES[nome] * faixa.clientWidth - 34))
    const aplicarX = () => {
      seguidor.style.transform = `translateX(${pos.current.x}px)`
    }
    const andarAte = (destinoX: number, aoChegar: () => void) => {
      setModo('andando')
      setBorboletaPousada(false)
      setVirado(destinoX < pos.current.x)
      let anterior = performance.now()
      const passo = (agora: number) => {
        if (cancelado) return
        const dt = Math.min(agora - anterior, 80) / 1000
        anterior = agora
        const distancia = destinoX - pos.current.x
        const velocidade = Math.min(38, Math.max(18, faixa.clientWidth * 0.035)) // px/s: ritmo calmo
        if (Math.abs(distancia) <= velocidade * dt + 0.5) {
          pos.current.x = destinoX
          aplicarX()
          aoChegar()
          return
        }
        pos.current.x += Math.sign(distancia) * velocidade * dt
        aplicarX()
        raf = requestAnimationFrame(passo)
      }
      raf = requestAnimationFrame(passo)
    }
    const ficar = (passoCiclo: PassoCiclo, aoTerminar: () => void) => {
      setModo(passoCiclo.modo)
      setBorboletaPousada(!!passoCiclo.borboletaPousada)
      timer = window.setTimeout(() => {
        if (!cancelado) aoTerminar()
      }, passoCiclo.duracaoMs)
    }

    if (reduzido) {
      pos.current.x = xDaEstacao('cadeira')
      aplicarX()
      setModo('lendo')
      setBorboletaPousada(true)
      return
    }
    if (pausado) {
      aplicarX()
      setModo('parado')
      return
    }
    if (pomodoroAtivo && fasePomodoro === 'foco') {
      // Foco: vai à cadeira e lê/estuda quieto.
      andarAte(xDaEstacao('cadeira'), () => {
        if (cancelado) return
        setModo('lendo')
        setBorboletaPousada(true)
      })
      return () => {
        cancelado = true
        cancelAnimationFrame(raf)
        window.clearTimeout(timer)
      }
    }
    if (pomodoroAtivo && fasePomodoro !== 'foco') {
      // Pausa: cochila na cadeira.
      andarAte(xDaEstacao('cadeira'), () => {
        if (cancelado) return
        setModo('dormindo')
        setBorboletaPousada(true)
      })
      return () => {
        cancelado = true
        cancelAnimationFrame(raf)
        window.clearTimeout(timer)
      }
    }

    let indice = 0
    const executar = () => {
      if (cancelado) return
      const passoCiclo = CICLO_LABORATORIO[indice % CICLO_LABORATORIO.length]
      indice++
      if (passoCiclo.destino) {
        andarAte(xDaEstacao(passoCiclo.destino), executar)
      } else {
        ficar(passoCiclo, executar)
      }
    }
    aplicarX()
    executar()
    return () => {
      cancelado = true
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
    }
  }, [pausado, reduzido, pomodoroAtivo, fasePomodoro])

  // Frases automáticas bem espaçadas (~2–3 min), nunca pausado/reduzido/foco.
  useEffect(() => {
    if (pausado || reduzido || (pomodoroAtivo && fasePomodoro === 'foco')) return
    let vivo = true
    let t: number
    const agendar = () => {
      t = window.setTimeout(
        () => {
          if (!vivo) return
          mostrarRef.current(fraseAleatoria())
          agendar()
        },
        120000 + Math.random() * 60000,
      )
    }
    agendar()
    return () => {
      vivo = false
      window.clearTimeout(t)
    }
  }, [pausado, reduzido, pomodoroAtivo, fasePomodoro])

  useEffect(
    () => () => {
      window.clearTimeout(fraseTimer.current)
      window.clearTimeout(cliqueTimer.current)
    },
    [],
  )

  const fraseComReacao = () => {
    mostrarFrase(fraseAleatoria(frase))
    if (!reduzido && !pomodoroAtivo) {
      setModo('pulando')
      window.setTimeout(() => setModo('parado'), 700)
    }
  }
  // Clique simples = frase (espera curta p/ distinguir do duplo);
  // duplo clique/toque = guia com Pomodoro.
  const aoClicar = () => {
    window.clearTimeout(cliqueTimer.current)
    cliqueTimer.current = window.setTimeout(fraseComReacao, 270)
  }
  const aoDuploClique = () => {
    window.clearTimeout(cliqueTimer.current)
    setMenuAberto(false)
    onGuiaAberta(true)
  }

  return (
    <div className="nino-faixa" ref={faixaRef}>
      <LaboratorioCenario />
      <div
        ref={seguidorRef}
        className="nino-seguidor"
        data-modo={modo}
        style={{ position: 'absolute', bottom: 2, left: 0, width: 76, height: 92, willChange: 'transform' }}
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
                onGuiaAberta(true)
              }}
            >
              Abrir guia e Pomodoro
            </button>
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
              Desativar o Professor Ângelo
            </button>
          </div>
        )}
        <button
          className="nino-menu-btn"
          style={{ left: 52 }}
          aria-label="Opções do Professor Ângelo: guia e Pomodoro, pausar, rever tour ou desativar"
          aria-haspopup="menu"
          aria-expanded={menuAberto}
          onClick={() => {
            const largura = faixaRef.current?.clientWidth ?? 600
            setBalaoDireita(pos.current.x > largura * 0.55)
            setMenuAberto((v) => !v)
          }}
        >
          •••
        </button>
        <button
          className="nino-andarilho"
          onClick={aoClicar}
          onDoubleClick={aoDuploClique}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              fraseComReacao()
            } else if (e.key.toLowerCase() === 'g') {
              e.preventDefault()
              onGuiaAberta(true)
            }
          }}
          aria-label="Professor Ângelo no laboratório. Clique para uma frase de incentivo; duplo clique ou tecla G abre a guia com Pomodoro"
          title="Professor Ângelo — clique: frase · duplo clique: guia e Pomodoro"
        >
          <MascoteSVG tamanho={58} estado={modo} virado={virado} borboletaPousada={borboletaPousada} />
        </button>
      </div>
      {guiaAberta && (
        <GuiaProfessor
          pomodoro={pomodoro}
          pausado={pausado}
          onFechar={() => onGuiaAberta(false)}
          onFrase={() => mostrarFrase(fraseAleatoria(frase))}
          onAlternarPausa={onAlternarPausa}
          onEsconder={() => {
            onGuiaAberta(false)
            onEsconder()
          }}
          onReverTour={() => {
            onGuiaAberta(false)
            onReverTour()
          }}
        />
      )}
    </div>
  )
}

/* ================= Guia do Professor (duplo clique) ================= */

function IconePixel({ tipo }: { tipo: 'relogio' | 'tour' | 'pausa' | 'frase' | 'fechar' }) {
  const desenhos: Record<string, Retangulo[]> = {
    relogio: [
      [5, 0, 6, 2, COR.contorno], [3, 2, 10, 2, COR.contorno], [2, 4, 2, 8, COR.contorno],
      [12, 4, 2, 8, COR.contorno], [3, 12, 10, 2, COR.contorno], [5, 14, 6, 2, COR.contorno],
      [4, 4, 8, 8, '#fff3d6'], [7, 5, 2, 4, COR.gravata], [7, 8, 4, 2, COR.gravata],
    ],
    tour: [
      [7, 1, 2, 12, COR.camisa], [9, 1, 6, 4, COR.terracota], [9, 5, 4, 2, COR.gravata],
      [3, 13, 10, 2, madeiraIcone()],
    ],
    pausa: [[4, 2, 3, 12, COR.gravata], [9, 2, 3, 12, COR.gravata]],
    frase: [
      [2, 2, 12, 8, '#fff3d6'], [2, 2, 12, 2, COR.terracota], [4, 6, 8, 1, COR.cabeloSombra],
      [4, 8, 6, 1, COR.cabeloSombra], [4, 10, 3, 3, '#fff3d6'],
    ],
    fechar: [
      [3, 3, 3, 3, COR.contorno], [10, 3, 3, 3, COR.contorno], [6, 6, 4, 4, COR.contorno],
      [3, 10, 3, 3, COR.contorno], [10, 10, 3, 3, COR.contorno],
    ],
  }
  function madeiraIcone() {
    return '#8a5a33'
  }
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" shapeRendering="crispEdges">
      <Pixel r={desenhos[tipo]} />
    </svg>
  )
}

function GuiaProfessor({
  pomodoro,
  pausado,
  onFechar,
  onFrase,
  onAlternarPausa,
  onEsconder,
  onReverTour,
}: {
  pomodoro: Pomodoro
  pausado: boolean
  onFechar: () => void
  onFrase: () => void
  onAlternarPausa: () => void
  onEsconder: () => void
  onReverTour: () => void
}) {
  const { config } = pomodoro
  const campo = (rotulo: string, valor: number, aoMudar: (v: number) => void) => (
    <label className="guia-campo">
      <span>{rotulo}</span>
      <input
        type="number"
        min={1}
        max={180}
        value={valor}
        onChange={(e) => aoMudar(Number(e.target.value))}
        aria-label={rotulo}
      />
    </label>
  )
  const total = duracaoFase(config, pomodoro.fase)
  const progresso = Math.min(1, Math.max(0, 1 - pomodoro.restanteSeg / total))
  return (
    <div className="guia-professor" role="dialog" aria-label="Guia do Professor Ângelo: Pomodoro e funções rápidas">
      <div className="guia-topo">
        <strong>
          <IconePixel tipo="relogio" /> Guia do Professor
        </strong>
        <button className="guia-fechar" onClick={onFechar} aria-label="Fechar a guia do Professor">
          <IconePixel tipo="fechar" />
        </button>
      </div>

      <section aria-label="Pomodoro">
        <div className="guia-pomodoro-tempo" aria-live="polite">
          <span className="guia-tempo">{formatarTempo(pomodoro.restanteSeg)}</span>
          <span>
            {rotuloFase(pomodoro.fase)} · ciclo {pomodoro.ciclo}/{config.ciclos}
            {pomodoro.iniciado && !pomodoro.rodando ? ' · pausado' : ''}
          </span>
        </div>
        <div className="guia-progresso" aria-hidden>
          <span style={{ width: `${Math.round(progresso * 100)}%` }} />
        </div>
        <div className="guia-presets" role="group" aria-label="Presets do Pomodoro">
          <button onClick={() => pomodoro.definirConfig({ ...config, foco: 25, pausaCurta: 5, pausaLonga: 15, ciclos: 4 })}>
            25/5
          </button>
          <button onClick={() => pomodoro.definirConfig({ ...config, foco: 50, pausaCurta: 10, pausaLonga: 20, ciclos: 4 })}>
            50/10
          </button>
          <span>ou personalize (min):</span>
        </div>
        <div className="guia-campos">
          {campo('Foco', config.foco, (v) => pomodoro.definirConfig({ ...config, foco: v }))}
          {campo('Pausa curta', config.pausaCurta, (v) => pomodoro.definirConfig({ ...config, pausaCurta: v }))}
          {campo('Pausa longa', config.pausaLonga, (v) => pomodoro.definirConfig({ ...config, pausaLonga: v }))}
          {campo('Ciclos', config.ciclos, (v) => pomodoro.definirConfig({ ...config, ciclos: v }))}
        </div>
        <label className="guia-som">
          <input
            type="checkbox"
            checked={config.som}
            onChange={(e) => pomodoro.definirConfig({ ...config, som: e.target.checked })}
          />
          Som ao trocar de fase (desligado por padrão)
        </label>
        <div className="guia-acoes">
          {!pomodoro.rodando ? (
            <button className="btn btn-primario" onClick={pomodoro.iniciar}>
              {pomodoro.iniciado ? 'Retomar' : 'Iniciar foco'}
            </button>
          ) : (
            <button className="btn btn-primario" onClick={pomodoro.pausar}>
              Pausar
            </button>
          )}
          <button className="btn" onClick={pomodoro.zerar}>
            Zerar
          </button>
        </div>
        <p className="guia-nota">
          No foco, o Professor lê quieto na cadeira; na pausa, cochila. A contagem continua ao trocar
          de pilar e ao recarregar a página.
        </p>
      </section>

      <div className="guia-funcoes">
        <button onClick={onFrase}>
          <IconePixel tipo="frase" /> Frase motivacional
        </button>
        <button onClick={onReverTour}>
          <IconePixel tipo="tour" /> Rever o tour
        </button>
        <button onClick={onAlternarPausa}>
          <IconePixel tipo="pausa" /> {pausado ? 'Retomar passeio' : 'Pausar passeio'}
        </button>
        <button onClick={onEsconder}>
          <IconePixel tipo="fechar" /> Desativar o Professor
        </button>
      </div>
    </div>
  )
}
