import { useEffect, useRef, useState } from 'react'
import type { Pilar } from './dados'

/* ================= Nino, o neurônio (mascote original em SVG) ================= */

export function MascoteSVG({
  tamanho = 64,
  estado = 'parado',
  virado = false,
}: {
  tamanho?: number
  estado?: 'parado' | 'andando' | 'pulando' | 'acenando'
  virado?: boolean
}) {
  return (
    <span className={virado ? 'nino-virado' : undefined} style={{ display: 'inline-block', lineHeight: 0 }}>
      <svg
        className={`nino-svg nino-${estado}`}
        width={tamanho}
        height={tamanho}
        viewBox="0 0 120 120"
        role="img"
        aria-label="Nino, o neurônio"
      >
        <defs>
          <radialGradient id="nino-grad" cx="38%" cy="32%" r="80%">
            <stop offset="0%" stopColor="#f6cf92" />
            <stop offset="55%" stopColor="#e07a35" />
            <stop offset="100%" stopColor="#d06224" />
          </radialGradient>
        </defs>
        <g className="nino-corpo">
          {/* dendritos */}
          <g stroke="#8a8635" strokeWidth="5" strokeLinecap="round" fill="none">
            <path d="M38 36 Q26 24 16 24" />
            <path d="M24 28 Q18 18 10 16" />
            <path d="M44 30 Q40 16 30 10" />
            <path d="M56 27 Q56 14 48 6" />
            <path d="M30 46 Q18 44 10 50" />
          </g>
          <g fill="#d06224">
            <circle cx="14" cy="24" r="4" />
            <circle cx="9" cy="15" r="3.4" />
            <circle cx="29" cy="9" r="3.6" />
            <circle cx="47" cy="5" r="3.4" />
            <circle cx="9" cy="51" r="3.6" />
          </g>
          {/* axônio com bainha de mielina */}
          <path d="M82 74 Q98 84 104 98" stroke="#d06224" strokeWidth="6" strokeLinecap="round" fill="none" />
          <g fill="#a8a24a">
            <rect x="84" y="70" width="15" height="10" rx="5" transform="rotate(38 91 75)" />
            <rect x="95" y="84" width="15" height="10" rx="5" transform="rotate(52 102 89)" />
          </g>
          <g stroke="#8a8635" strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M106 100 Q112 104 114 110" />
            <path d="M104 102 Q104 110 100 114" />
          </g>
          {/* bracinhos */}
          <path d="M29 64 Q17 68 13 57" stroke="#d06224" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <g className="nino-braco-acena">
            <path d="M84 62 Q97 58 99 45" stroke="#d06224" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <circle cx="99" cy="43" r="4.6" fill="#e07a35" />
          </g>
          <circle cx="12" cy="55" r="4.6" fill="#e07a35" />
          {/* corpo (soma) */}
          <circle cx="56" cy="56" r="30" fill="url(#nino-grad)" />
          <circle cx="47" cy="47" r="11" fill="rgba(255,255,255,0.30)" />
          {/* bochechas */}
          <ellipse cx="37" cy="67" rx="5.5" ry="3.4" fill="#d06224" opacity="0.55" />
          <ellipse cx="75" cy="67" rx="5.5" ry="3.4" fill="#d06224" opacity="0.55" />
          {/* olhos */}
          <g className="nino-olhos">
            <ellipse cx="46" cy="54" rx="6.6" ry="8.2" fill="#ffffff" />
            <ellipse cx="67" cy="54" rx="6.6" ry="8.2" fill="#ffffff" />
            <circle cx="47.5" cy="55.5" r="3.3" fill="#3b2413" />
            <circle cx="68.5" cy="55.5" r="3.3" fill="#3b2413" />
            <circle cx="48.6" cy="54.2" r="1.15" fill="#ffffff" />
            <circle cx="69.6" cy="54.2" r="1.15" fill="#ffffff" />
          </g>
          {/* sorriso */}
          <path d="M49 67 Q56.5 73.5 64 67" stroke="#5e2c0e" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          {/* cachecol verde-menta */}
          <path d="M75 84 L83 102 L72 106 L66 90 Z" fill="#a8a24a" />
          <path d="M73 95 L81 92" stroke="#d06224" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M27 77 Q56 93 85 77 L85 88 Q56 104 27 88 Z" fill="#8a8635" />
          <path d="M34 84 Q56 97 78 84" stroke="#5c5920" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
          {/* pezinhos */}
          <ellipse cx="43" cy="110" rx="9.5" ry="4.6" fill="#d06224" />
          <ellipse cx="69" cy="110" rx="9.5" ry="4.6" fill="#d06224" />
        </g>
      </svg>
    </span>
  )
}

export const FRASES_NINO = [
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
]

function fraseAleatoria(excluir?: string | null) {
  const pool = FRASES_NINO.filter((f) => f !== excluir)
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
        <MascoteSVG tamanho={148} estado="acenando" />
        <h2 id="splash-titulo">
          Atlas <span>Neuroanatomia</span>
        </h2>
        <p className="splash-frase">
          Oi! Eu sou o <strong>Nino, o neurônio</strong>. Vou te mostrar o tronco encefálico e os nervos
          cranianos III–XII em 3D, com teoria, semiologia, simulado e questões — tudo ligado pela mesma
          estrutura.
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
    titulo: 'Oi, eu sou o Nino!',
    texto: (
      <>
        Sou o mascote deste atlas. Em menos de um minuto te apresento os <strong>cinco pilares</strong> e os
        controles principais. Pode pular quando quiser.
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
          <MascoteSVG tamanho={52} estado={ultimo ? 'pulando' : 'acenando'} />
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

/* ================= Nino passeando ================= */

type ModoNino = 'andando' | 'parado' | 'pulando' | 'acenando'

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
  const [modo, setModo] = useState<ModoNino>('parado')
  const [virado, setVirado] = useState(false)
  const [frase, setFrase] = useState<string | null>(null)
  const [balaoDireita, setBalaoDireita] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const fraseTimer = useRef<number | undefined>(undefined)
  const estado = useRef({ x: 36, dir: 1, modo: 'andando' as ModoNino, ate: 0 })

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
      const maxX = Math.max(0, faixa.clientWidth - 66)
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
        style={{ position: 'absolute', bottom: 0, left: 0, width: 64, height: 64, willChange: 'transform' }}
      >
        {frase && (
          <div className={balaoDireita ? 'nino-balao direita' : 'nino-balao'} role="status">
            {frase}
          </div>
        )}
        {menuAberto && (
          <div className="nino-menu" role="menu" aria-label="Opções do Nino" style={balaoDireita ? { right: 0 } : { left: 0 }}>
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
              Esconder o Nino
            </button>
          </div>
        )}
        <button
          className="nino-menu-btn"
          style={{ left: 46 }}
          aria-label="Opções do Nino: pausar, rever tour ou esconder"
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
          aria-label="Nino, o neurônio. Toque para uma frase de incentivo"
          title="Nino, o neurônio"
        >
          <MascoteSVG tamanho={60} estado={modo} virado={virado} />
        </button>
      </div>
    </div>
  )
}
