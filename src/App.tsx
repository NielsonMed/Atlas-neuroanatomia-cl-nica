import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import {
  CATEGORIAS,
  COR_CATEGORIA,
  ESTRUTURAS,
  POR_ENTITY,
  ROTULO_CATEGORIA,
  buscarEstruturas,
  type Categoria,
  type Desafio,
  type Estrutura,
  type Pilar,
} from './dados'
import { CreditosModal, FichaPilar, Questoes, Simulado } from './Pilares'
import { MascotePasseando, MascoteSVG, Splash, Tour } from './Nino'

const POR_NOME_GLB = new Map(ESTRUTURAS.map((e) => [e.nome_glb, e]))
// O GLTFLoader renomeia os nós com PropertyBinding.sanitizeNodeName
// (espaços viram "_" e ".", ":", "/", "[" e "]" somem): "Midbrain.l" chega
// como "Midbrainl". Casar pelo nome original só acerta 2 das 140 estruturas,
// a caixa de enquadramento fica vazia (raio 0, câmera na origem) e a tela
// fica escura. Por isso o mapa da cena usa o nome já sanitizado.
const POR_NOME_CENA = new Map(
  ESTRUTURAS.map((e) => [THREE.PropertyBinding.sanitizeNodeName(e.nome_glb), e]),
)

type Vista = 'anterior' | 'posterior' | 'lateralE' | 'lateralD' | 'superior'

const VISTAS: { id: Vista; rotulo: string }[] = [
  { id: 'anterior', rotulo: 'Anterior' },
  { id: 'posterior', rotulo: 'Posterior' },
  { id: 'lateralE', rotulo: 'Lateral E' },
  { id: 'lateralD', rotulo: 'Lateral D' },
  { id: 'superior', rotulo: 'Superior' },
]

const PILARES: { id: Pilar; rotulo: string; icone: React.ReactNode }[] = [
  {
    id: 'atlas',
    rotulo: 'Atlas 3D',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3 21 8v8l-9 5-9-5V8l9-5Z" />
        <path d="M3 8l9 5 9-5M12 13v8" />
      </svg>
    ),
  },
  {
    id: 'teoria',
    rotulo: 'Teoria',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z" />
        <path d="M4 19a2 2 0 0 1 2-2h13" />
      </svg>
    ),
  },
  {
    id: 'semiologia',
    rotulo: 'Semiologia',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 12h4l2.5-6 4 12L16 12h5" />
      </svg>
    ),
  },
  {
    id: 'simulado',
    rotulo: 'Simulado',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'questoes',
    rotulo: 'Questões',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 4h14v16H5z" />
        <path d="m8.5 9 1.5 1.5L13.5 7M8.5 15.5l1.5 1.5 3.5-3.5M15.5 9.5h2M15.5 16h2" />
      </svg>
    ),
  },
]

const PILARES_VALIDOS = new Set<string>(PILARES.map((p) => p.id))

function lerHash(): { pilar: Pilar; selecionada: Estrutura | null } {
  const partes = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (partes.length === 0) return { pilar: 'atlas', selecionada: null }
  const [pilarBruto, entityId] = partes
  if (!PILARES_VALIDOS.has(pilarBruto)) return { pilar: 'atlas', selecionada: null }
  const selecionada = entityId ? (POR_ENTITY.get(decodeURIComponent(entityId)) ?? null) : null
  return { pilar: pilarBruto as Pilar, selecionada }
}

function lerPref(chave: string): string | null {
  try {
    return window.localStorage.getItem(chave)
  } catch {
    return null
  }
}
function gravarPref(chave: string, valor: string) {
  try {
    window.localStorage.setItem(chave, valor)
  } catch {
    /* armazenamento indisponível: segue sem persistir */
  }
}

export default function App() {
  const inicial = useMemo(lerHash, [])
  const [pilar, setPilar] = useState<Pilar>(inicial.pilar)
  const [selecionada, setSelecionada] = useState<Estrutura | null>(inicial.selecionada)

  // Splash + tour + Professor Ângelo: primeira visita vê splash e tour; quem já conhece
  // entra direto; deep link com entidade nunca fica preso atrás da splash.
  const [fase, setFase] = useState<'splash' | 'app'>(() =>
    !lerPref('atlas:visitou') && !inicial.selecionada ? 'splash' : 'app',
  )
  const [tourAberto, setTourAberto] = useState(false)
  const [mascotePref, setMascotePref] = useState<'ativo' | 'pausado' | 'escondido'>(() => {
    const p = lerPref('atlas:mascote')
    return p === 'pausado' || p === 'escondido' ? p : 'ativo'
  })
  const [movimentoReduzido, setMovimentoReduzido] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e: MediaQueryListEvent) => setMovimentoReduzido(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const trilhoRef = useRef<HTMLElement>(null)
  const [indicador, setIndicador] = useState({ top: 0, left: 0, width: 0, height: 0, opacity: 0 })
  useEffect(() => {
    const medir = () => {
      const trilho = trilhoRef.current
      const ativo = trilho?.querySelector<HTMLElement>('.pilar.ativo')
      if (!trilho || !ativo) return
      setIndicador({
        top: ativo.offsetTop,
        left: ativo.offsetLeft,
        width: ativo.offsetWidth,
        height: ativo.offsetHeight,
        opacity: 1,
      })
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [pilar, fase])

  const comMascote = fase === 'app' && !tourAberto && mascotePref !== 'escondido'
  const marcarVisitado = () => gravarPref('atlas:visitou', '1')
  const definirMascotePref = (p: 'ativo' | 'pausado' | 'escondido') => {
    setMascotePref(p)
    gravarPref('atlas:mascote', p)
  }

  const mountRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<{
    camera: THREE.PerspectiveCamera
    controls: OrbitControls
    meshes: Map<string, THREE.Mesh>
    centro: THREE.Vector3
    raio: number
    resize: () => void
  } | null>(null)

  const [camadas, setCamadas] = useState<Record<Categoria, boolean>>({
    tronco: true,
    nervo: true,
    nucleo: true,
    trato: true,
    contexto: false,
  })
  const [fantasma, setFantasma] = useState(45) // % de opacidade do tronco
  const [isolada, setIsolada] = useState(false)
  const [buscaPainel, setBuscaPainel] = useState('')
  const [buscaGlobal, setBuscaGlobal] = useState('')
  const [buscaAberta, setBuscaAberta] = useState(false)
  const buscaGlobalRef = useRef<HTMLInputElement>(null)
  const [creditos, setCreditos] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [desafio, setDesafio] = useState<Desafio | null>(null)
  const [ultimoPlacar, setUltimoPlacar] = useState<{ acertos: number; tentativas: number } | null>(null)

  // Estado espelhado em refs para o loop de render/raycast enxergar o atual.
  const estadoRef = useRef({ camadas, fantasma, selecionada, isolada })
  estadoRef.current = { camadas, fantasma, selecionada, isolada }

  const contagens = useMemo(() => {
    const c = {} as Record<Categoria, number>
    for (const e of ESTRUTURAS) c[e.categoria] = (c[e.categoria] ?? 0) + 1
    return c
  }, [])

  const filtradasPainel = useMemo(() => buscarEstruturas(buscaPainel), [buscaPainel])
  const resultadosBusca = useMemo(
    () => (buscaGlobal.trim() ? buscarEstruturas(buscaGlobal).slice(0, 12) : []),
    [buscaGlobal],
  )
  const nenhumaCamada = !isolada && !Object.values(camadas).some(Boolean)

  /* ---- Deep link por hash ---- */
  useEffect(() => {
    const alvo = selecionada ? `#/${pilar}/${selecionada.entity_id}` : `#/${pilar}`
    if (window.location.hash !== alvo) {
      window.history.replaceState(null, '', alvo)
    }
  }, [pilar, selecionada])

  useEffect(() => {
    const onHash = () => {
      const { pilar: p, selecionada: s } = lerHash()
      setPilar(p)
      setSelecionada(s)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  /* ---- Atalhos de busca: "/" ou Ctrl/Cmd+K ---- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement
      const digitando = alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA' || alvo.isContentEditable
      if ((e.key === '/' && !digitando) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault()
        buscaGlobalRef.current?.focus()
        buscaGlobalRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* ---- Clique numa estrutura do 3D (seleção normal ou desafio) ---- */
  const aoClicarEstrutura = useCallback(
    (est: Estrutura) => {
      if (desafio && !desafio.aguardandoProxima) {
        if (est.entity_id === desafio.alvoId) {
          setSelecionada(est)
          setDesafio({
            ...desafio,
            acertos: desafio.acertos + 1,
            tentativas: desafio.tentativas + 1,
            aguardandoProxima: true,
            feedback: { tipo: 'acerto', texto: `Acertou: ${est.nome_ptbr}.` },
          })
        } else {
          setDesafio({
            ...desafio,
            tentativas: desafio.tentativas + 1,
            feedback: {
              tipo: 'erro',
              texto: `Você clicou em ${est.nome_ptbr} — não é essa. Tente de novo.`,
            },
          })
        }
        return
      }
      if (!desafio) setSelecionada(est)
    },
    [desafio],
  )
  const pickRef = useRef(aoClicarEstrutura)
  pickRef.current = aoClicarEstrutura

  // ---- Cena 3D (monta uma vez; trocar de pilar só oculta via CSS) ----
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = null // fundo é o gradiente Sunset do CSS (.viewer)

    const camera = new THREE.PerspectiveCamera(45, 1, 0.001, 10)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true

    scene.add(new THREE.HemisphereLight(0xfff2dd, 0x9a6a44, 1.0))
    scene.add(new THREE.AmbientLight(0xffffff, 0.45))
    const dir1 = new THREE.DirectionalLight(0xfff6e8, 1.9)
    dir1.position.set(0.4, 0.6, 0.8)
    scene.add(dir1)
    const dir2 = new THREE.DirectionalLight(0xffe3c2, 0.85)
    dir2.position.set(-0.6, -0.2, -0.5)
    scene.add(dir2)

    const materiais = new Map<Categoria, THREE.MeshStandardMaterial>()
    for (const c of CATEGORIAS) {
      materiais.set(
        c.id,
        new THREE.MeshStandardMaterial({
          color: c.cor,
          roughness: 0.55,
          metalness: 0.05,
          side: THREE.DoubleSide,
          transparent: c.id === 'contexto' || c.id === 'tronco',
          opacity: c.id === 'contexto' ? 0.35 : 1,
          depthWrite: c.id !== 'contexto',
        }),
      )
    }
    const materialDestaque = new THREE.MeshStandardMaterial({
      color: '#7a2d10',
      emissive: '#ff7a33',
      emissiveIntensity: 0.5,
      roughness: 0.4,
      side: THREE.DoubleSide,
    })

    const meshes = new Map<string, THREE.Mesh>()
    let raf = 0
    let disposed = false

    const aplicarEstado = () => {
      const { camadas: cam, fantasma: fan, selecionada: sel, isolada: iso } = estadoRef.current
      const matTronco = materiais.get('tronco')!
      matTronco.opacity = fan / 100
      matTronco.depthWrite = fan >= 99
      for (const [nome, mesh] of meshes) {
        const est = POR_NOME_GLB.get(nome)
        if (!est) continue
        mesh.visible = iso && sel ? nome === sel.nome_glb : cam[est.categoria]
        mesh.material = sel && nome === sel.nome_glb ? materialDestaque : materiais.get(est.categoria)!
      }
    }

    const resize = () => {
      const w = mount.clientWidth
      const h = mount.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }

    const loader = new GLTFLoader()
    loader.load(
      `${import.meta.env.BASE_URL}modelo.glb`,
      (gltf) => {
        if (disposed) return
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const est = POR_NOME_CENA.get(obj.name)
            if (est) {
              obj.material = materiais.get(est.categoria)!
              obj.frustumCulled = false
              meshes.set(est.nome_glb, obj)
            }
          }
        })
        scene.add(gltf.scene)

        const caixa = new THREE.Box3()
        for (const [nome, mesh] of meshes) {
          if (POR_NOME_GLB.get(nome)?.categoria !== 'contexto') caixa.expandByObject(mesh)
        }
        const centro = caixa.getCenter(new THREE.Vector3())
        // Salvaguarda: caixa vazia (nenhuma mesh casada) geraria raio 0 e
        // câmera presa na origem com near/far zerados — tela escura.
        const raio = Math.max(caixa.getSize(new THREE.Vector3()).length() / 2, 0.05)
        sceneRef.current = { camera, controls, meshes, centro, raio, resize }
        controls.target.copy(centro)
        camera.position.copy(centro).add(new THREE.Vector3(raio * 0.7, raio * 0.45, raio * 2.1))
        camera.near = raio / 100
        camera.far = raio * 50
        camera.updateProjectionMatrix()
        aplicarEstado()
        setCarregando(false)
      },
      undefined,
      (e) => {
        if (!disposed) {
          setCarregando(false)
          setErro(
            `Não foi possível carregar o modelo 3D (${e instanceof Error ? e.message : 'erro desconhecido'}). ` +
              'Recarregue a página; se persistir, o aparelho pode não suportar WebGL.',
          )
        }
      },
    )

    // Clique/toque sem arrastar = selecionar estrutura (ou responder o desafio).
    let downX = 0
    let downY = 0
    const onDown = (ev: PointerEvent) => {
      downX = ev.clientX
      downY = ev.clientY
    }
    const onUp = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return
      const rect = renderer.domElement.getBoundingClientRect()
      const ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1,
      )
      const ray = new THREE.Raycaster()
      ray.setFromCamera(ndc, camera)
      const visiveis = [...meshes.values()].filter((m) => m.visible)
      const hit = ray.intersectObjects(visiveis, false)[0]
      if (hit) {
        const est = POR_NOME_CENA.get(hit.object.name)
        if (est) pickRef.current(est)
      }
    }
    renderer.domElement.addEventListener('pointerdown', onDown)
    renderer.domElement.addEventListener('pointerup', onUp)

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(mount)

    const loop = () => {
      raf = requestAnimationFrame(loop)
      // Pilar oculto (display:none): não renderiza, mas mantém cena e câmera.
      if (!mount.clientWidth || !mount.clientHeight) return
      aplicarEstado()
      controls.update()
      renderer.render(scene, camera)
    }
    loop()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onDown)
      renderer.domElement.removeEventListener('pointerup', onUp)
      controls.dispose()
      renderer.dispose()
      mount.removeChild(renderer.domElement)
      sceneRef.current = null
    }
  }, [])

  // Ao voltar ao Atlas, garante o tamanho do canvas após o display:none.
  useEffect(() => {
    if (pilar !== 'atlas') return
    const id = requestAnimationFrame(() => sceneRef.current?.resize())
    return () => cancelAnimationFrame(id)
  }, [pilar])

  // ---- Ações de câmera ----
  function irParaVista(vista: Vista) {
    const s = sceneRef.current
    if (!s) return
    const { camera, controls, centro, raio } = s
    const d = raio * 2.4
    // Convenção do modelo: +Z anterior, +X esquerda do paciente, Y altura.
    const offsets: Record<Vista, THREE.Vector3> = {
      anterior: new THREE.Vector3(0, raio * 0.15, d),
      posterior: new THREE.Vector3(0, raio * 0.15, -d),
      lateralE: new THREE.Vector3(d, raio * 0.15, 0),
      lateralD: new THREE.Vector3(-d, raio * 0.15, 0),
      superior: new THREE.Vector3(0, d, raio * 0.35),
    }
    controls.target.copy(centro)
    camera.position.copy(centro).add(offsets[vista])
    camera.up.set(0, 1, 0)
  }

  function enquadrar(est: Estrutura) {
    const s = sceneRef.current
    if (!s) return
    const mesh = s.meshes.get(est.nome_glb)
    if (!mesh) return
    const caixa = new THREE.Box3().setFromObject(mesh)
    const centro = caixa.getCenter(new THREE.Vector3())
    const tamanho = caixa.getSize(new THREE.Vector3()).length()
    const dir = s.camera.position.clone().sub(s.controls.target).normalize()
    if (dir.lengthSq() === 0) dir.set(0.4, 0.3, 1).normalize()
    s.controls.target.copy(centro)
    s.camera.position.copy(centro).add(dir.multiplyScalar(Math.max(tamanho * 2.2, s.raio * 0.55)))
  }

  function selecionar(est: Estrutura, enquadrarNoAtlas: boolean) {
    setSelecionada(est)
    setIsolada(false)
    setCamadas((c) => ({ ...c, [est.categoria]: true }))
    if (enquadrarNoAtlas) enquadrar(est)
  }

  function verNoAtlas(est: Estrutura) {
    selecionar(est, false)
    setPilar('atlas')
    // Enquadra depois que o viewer volta a ter tamanho.
    requestAnimationFrame(() => requestAnimationFrame(() => enquadrar(est)))
  }

  function escolherDaBuscaGlobal(est: Estrutura) {
    setBuscaAberta(false)
    setBuscaGlobal('')
    if (pilar === 'teoria' || pilar === 'semiologia') {
      selecionar(est, false)
    } else {
      verNoAtlas(est)
    }
  }

  /* ---- Desafio "Encontre e clique" ---- */
  function sortearAlvo(excluirId?: string): Estrutura {
    const pool = ESTRUTURAS.filter((e) => e.categoria !== 'contexto' && e.entity_id !== excluirId)
    return pool[Math.floor(Math.random() * pool.length)]
  }

  function prepararParaAlvo(alvo: Estrutura) {
    setIsolada(false)
    setCamadas((c) => ({ ...c, [alvo.categoria]: true }))
  }

  function iniciarDesafio() {
    const alvo = sortearAlvo()
    prepararParaAlvo(alvo)
    setDesafio({ alvoId: alvo.entity_id, acertos: 0, tentativas: 0, feedback: null, aguardandoProxima: false })
    setPilar('atlas')
  }

  function proximoAlvo() {
    if (!desafio) return
    const alvo = sortearAlvo(desafio.alvoId)
    prepararParaAlvo(alvo)
    setDesafio({ ...desafio, alvoId: alvo.entity_id, feedback: null, aguardandoProxima: false })
  }

  function encerrarDesafio() {
    if (desafio) setUltimoPlacar({ acertos: desafio.acertos, tentativas: desafio.tentativas })
    setDesafio(null)
    setPilar('simulado')
  }

  const alvoDesafio = desafio ? POR_ENTITY.get(desafio.alvoId) : null

  return (
    <div className={comMascote ? 'app com-mascote' : 'app'}>
      <nav className="trilho" aria-label="Pilares do Atlas" ref={trilhoRef}>
        <span className="trilho-indicador" style={indicador} aria-hidden />
        <div className="marca" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 3 21 8v8l-9 5-9-5V8l9-5Z" />
            <path d="M3 8l9 5 9-5M12 13v8" />
          </svg>
          <span>Atlas</span>
        </div>
        {PILARES.map((p) => (
          <button
            key={p.id}
            className={pilar === p.id ? 'pilar ativo' : 'pilar'}
            aria-current={pilar === p.id ? 'page' : undefined}
            data-tour={`pilar-${p.id}`}
            onClick={() => setPilar(p.id)}
          >
            {p.icone}
            <span>{p.rotulo}</span>
          </button>
        ))}
        <button className="pilar pilar-creditos" onClick={() => setCreditos(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 11v5M12 8h.01" />
          </svg>
          <span>Créditos</span>
        </button>
      </nav>

      <div className="coluna">
        <header className="topo">
          <div className="topo-titulo">
            <h1>
              Atlas Neuroanatomia <span>· Tronco encefálico e nervos III–XII</span>
            </h1>
            <nav className="breadcrumb" aria-label="Breadcrumb anatômico">
              <button onClick={() => setPilar('atlas')}>Sistema nervoso</button>
              <span aria-hidden="true">›</span>
              <button onClick={() => setPilar('atlas')}>Tronco encefálico</button>
              {selecionada ? (
                <>
                  <span aria-hidden="true">›</span>
                  <button onClick={() => setPilar('atlas')}>{ROTULO_CATEGORIA[selecionada.categoria]}</button>
                  <span aria-hidden="true">›</span>
                  <strong aria-current="true">
                    {selecionada.nome_ptbr}
                    <span className="breadcrumb-lado"> · lado {selecionada.lado}</span>
                  </strong>
                </>
              ) : (
                <>
                  <span aria-hidden="true">›</span>
                  <span className="breadcrumb-vazio">nenhuma estrutura selecionada</span>
                </>
              )}
            </nav>
          </div>

          <div className="busca-global" data-tour="busca">
            <label className="sr-only" htmlFor="busca-universal">
              Busca universal de estruturas
            </label>
            <input
              id="busca-universal"
              ref={buscaGlobalRef}
              type="search"
              placeholder="Buscar estrutura…  ( / )"
              autoComplete="off"
              value={buscaGlobal}
              onChange={(e) => {
                setBuscaGlobal(e.target.value)
                setBuscaAberta(true)
              }}
              onFocus={() => setBuscaAberta(true)}
              onBlur={() => window.setTimeout(() => setBuscaAberta(false), 150)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && resultadosBusca[0]) escolherDaBuscaGlobal(resultadosBusca[0])
                if (e.key === 'Escape') setBuscaAberta(false)
              }}
            />
            {buscaAberta && buscaGlobal.trim() && (
              <ul className="busca-resultados" aria-label="Resultados da busca">
                {resultadosBusca.map((e) => (
                  <li key={e.entity_id}>
                    <button onMouseDown={(ev) => ev.preventDefault()} onClick={() => escolherDaBuscaGlobal(e)}>
                      <span className="amostra" style={{ background: COR_CATEGORIA[e.categoria] }} aria-hidden />
                      <span className="lista-nome">{e.nome_ptbr}</span>
                      <span className="lista-cat">{ROTULO_CATEGORIA[e.categoria]}</span>
                    </button>
                  </li>
                ))}
                {resultadosBusca.length === 0 && (
                  <li className="sem-resultado">Nenhuma estrutura com esse nome no modelo atual.</li>
                )}
              </ul>
            )}
          </div>

          <button className="btn btn-creditos-topo" onClick={() => setCreditos(true)}>
            Créditos e licenças
          </button>
        </header>

        {selecionada && !desafio && (
          <div className="saltos" aria-label={`Saltos contextuais de ${selecionada.nome_ptbr}`}>
            <span className="saltos-nome">
              <span
                className="amostra"
                style={{ background: COR_CATEGORIA[selecionada.categoria] }}
                aria-hidden
              />
              {selecionada.nome_ptbr}
            </span>
            <button onClick={() => verNoAtlas(selecionada)} aria-current={pilar === 'atlas' || undefined}>
              Ver no Atlas 3D
            </button>
            <button onClick={() => setPilar('teoria')} aria-current={pilar === 'teoria' || undefined}>
              Teoria
            </button>
            <button onClick={() => setPilar('semiologia')} aria-current={pilar === 'semiologia' || undefined}>
              Semiologia
            </button>
            <button onClick={() => setPilar('simulado')} aria-current={pilar === 'simulado' || undefined}>
              Treinar no simulado
            </button>
            <button onClick={() => setPilar('questoes')} aria-current={pilar === 'questoes' || undefined}>
              Questões
            </button>
          </div>
        )}

        <main className="conteudo">
          {/* Atlas fica montado e oculto via CSS ao trocar de pilar:
              o GLB não recarrega e a câmera não se perde. */}
          <section className={pilar === 'atlas' ? 'secao-atlas' : 'secao-atlas oculta'} aria-label="Atlas 3D">
            <div className="viewer-wrap">
              <div className="viewer" ref={mountRef}>
                {carregando && !erro && (
                  <div className="overlay-msg" role="status">
                    <span className="spinner" aria-hidden="true" />
                    Carregando modelo 3D…
                  </div>
                )}
                {erro && (
                  <div className="overlay-msg erro" role="alert">
                    <p>{erro}</p>
                    <button className="btn" onClick={() => window.location.reload()}>
                      Tentar de novo
                    </button>
                  </div>
                )}
                {!carregando && !erro && nenhumaCamada && (
                  <div className="overlay-msg">
                    <p>Nenhuma camada visível.</p>
                    <button
                      className="btn btn-primario"
                      onClick={() =>
                        setCamadas({ tronco: true, nervo: true, nucleo: true, trato: true, contexto: false })
                      }
                    >
                      Restaurar camadas
                    </button>
                  </div>
                )}
                {desafio && alvoDesafio && (
                  <div className="desafio-banner" role="status" aria-live="polite">
                    <div className="desafio-linha">
                      <strong>
                        Encontre: {alvoDesafio.nome_ptbr}
                      </strong>
                      <span className="desafio-placar">
                        {desafio.acertos} {desafio.acertos === 1 ? 'acerto' : 'acertos'} ·{' '}
                        {desafio.tentativas} {desafio.tentativas === 1 ? 'tentativa' : 'tentativas'}
                      </span>
                    </div>
                    {desafio.feedback && (
                      <p className={desafio.feedback.tipo === 'acerto' ? 'feedback ok' : 'feedback erro'}>
                        {desafio.feedback.texto}
                      </p>
                    )}
                    <div className="desafio-acoes">
                      {desafio.aguardandoProxima && (
                        <button className="btn btn-primario" onClick={proximoAlvo}>
                          Próxima estrutura
                        </button>
                      )}
                      <button className="btn" onClick={encerrarDesafio}>
                        Encerrar desafio
                      </button>
                    </div>
                  </div>
                )}
                <div className="ajuda">
                  Arraste para orbitar · pinça / rolagem para zoom
                  <br />
                  Botão direito / dois dedos para deslocar · toque numa estrutura para identificar
                </div>
              </div>

              <nav className="vistas" aria-label="Vistas do modelo">
                {VISTAS.map((v) => (
                  <button key={v.id} onClick={() => irParaVista(v.id)}>
                    {v.rotulo}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setSelecionada(null)
                    setIsolada(false)
                    irParaVista('anterior')
                  }}
                >
                  Recentrar
                </button>
              </nav>
            </div>

            <aside className="painel" aria-label="Camadas e estruturas">
              <section data-tour="camadas">
                <h2>Camadas</h2>
                {CATEGORIAS.map((c) => (
                  <label key={c.id} className="camada">
                    <span className="amostra" style={{ background: c.cor }} aria-hidden />
                    <span className="camada-texto">
                      <strong>{c.rotulo}</strong>
                      <small>{c.detalhe}</small>
                    </span>
                    <span className="contagem">{contagens[c.id] ?? 0}</span>
                    <input
                      type="checkbox"
                      checked={camadas[c.id]}
                      onChange={(e) => setCamadas((prev) => ({ ...prev, [c.id]: e.target.checked }))}
                    />
                    <span className="switch" aria-hidden />
                  </label>
                ))}

                <div className="fantasma">
                  <div className="fantasma-topo">
                    <strong>Fantasma do tronco</strong>
                    <span>{fantasma}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={fantasma}
                    onChange={(e) => setFantasma(Number(e.target.value))}
                    aria-label="Opacidade do tronco encefálico"
                  />
                  <p>
                    Opacidade do tronco: baixe para enxergar núcleos e tratos por dentro; 100% mostra a
                    superfície.
                  </p>
                </div>
              </section>

              <section>
                <h2>Estrutura selecionada</h2>
                {selecionada ? (
                  <div className="cartao">
                    <strong className="cartao-nome">
                      <span
                        className="amostra"
                        style={{ background: COR_CATEGORIA[selecionada.categoria] }}
                        aria-hidden
                      />
                      {selecionada.nome_ptbr}
                    </strong>
                    <dl>
                      <div>
                        <dt>Nome original</dt>
                        <dd>{selecionada.nome_original}</dd>
                      </div>
                      <div>
                        <dt>Categoria</dt>
                        <dd>{ROTULO_CATEGORIA[selecionada.categoria]}</dd>
                      </div>
                      <div>
                        <dt>Lado</dt>
                        <dd>{selecionada.lado}</dd>
                      </div>
                      <div>
                        <dt>entity_id</dt>
                        <dd>
                          <code>{selecionada.entity_id}</code>
                        </dd>
                      </div>
                    </dl>
                    <div className="cartao-acoes">
                      <button onClick={() => enquadrar(selecionada)}>Enquadrar</button>
                      <button onClick={() => setIsolada((v) => !v)}>
                        {isolada ? 'Mostrar tudo' : 'Isolar'}
                      </button>
                      <button
                        onClick={() => {
                          setSelecionada(null)
                          setIsolada(false)
                        }}
                      >
                        Limpar
                      </button>
                    </div>
                    <div className="cartao-saltos">
                      <button onClick={() => setPilar('teoria')}>Ver teoria</button>
                      <button onClick={() => setPilar('semiologia')}>Ver semiologia</button>
                      <button onClick={() => setPilar('simulado')}>Treinar no simulado</button>
                    </div>
                  </div>
                ) : (
                  <div className="cartao vazio">
                    Toque numa estrutura do modelo ou escolha na lista abaixo para ver nome, categoria, lado
                    e entity_id — e saltar para Teoria, Semiologia e Simulado sem perder a seleção.
                  </div>
                )}
              </section>

              <section className="lista-secao">
                <h2>Estruturas ({ESTRUTURAS.length})</h2>
                <input
                  className="busca"
                  type="search"
                  placeholder="Buscar estrutura… (ex.: ambíguo, facial)"
                  aria-label="Buscar estrutura na lista do Atlas"
                  value={buscaPainel}
                  onChange={(e) => setBuscaPainel(e.target.value)}
                />
                <ul className="lista" aria-label="Todas as estruturas">
                  {filtradasPainel.map((e) => (
                    <li key={e.entity_id}>
                      <button
                        className={selecionada?.entity_id === e.entity_id ? 'ativa' : ''}
                        aria-current={selecionada?.entity_id === e.entity_id || undefined}
                        onClick={() => selecionar(e, true)}
                      >
                        <span className="amostra" style={{ background: COR_CATEGORIA[e.categoria] }} aria-hidden />
                        <span className="lista-nome">{e.nome_ptbr}</span>
                      </button>
                    </li>
                  ))}
                  {filtradasPainel.length === 0 && (
                    <li className="sem-resultado">Nenhuma estrutura com esse nome.</li>
                  )}
                </ul>
                <p className="painel-meta">
                  140 estruturas · 172.946 triângulos · fonte Z-Anatomy. Protótipo educacional — veja
                  Créditos e licenças.
                </p>
              </section>
            </aside>
          </section>

          {pilar === 'teoria' && (
            <FichaPilar
              pilar="teoria"
              selecionada={selecionada}
              onEscolher={(e) => selecionar(e, false)}
              onVerNoAtlas={verNoAtlas}
              onIrPara={setPilar}
            />
          )}
          {pilar === 'semiologia' && (
            <FichaPilar
              pilar="semiologia"
              selecionada={selecionada}
              onEscolher={(e) => selecionar(e, false)}
              onVerNoAtlas={verNoAtlas}
              onIrPara={setPilar}
            />
          )}
          {pilar === 'simulado' && (
            <Simulado
              desafio={desafio}
              ultimoPlacar={ultimoPlacar}
              onIniciar={iniciarDesafio}
              onVoltarAoDesafio={() => setPilar('atlas')}
              onEncerrar={encerrarDesafio}
            />
          )}
          {pilar === 'questoes' && <Questoes selecionada={selecionada} onIrPara={setPilar} />}
        </main>
      </div>

      {creditos && (
        <CreditosModal
          onFechar={() => setCreditos(false)}
          onReverTour={() => {
            setCreditos(false)
            setTourAberto(true)
          }}
        />
      )}

      {fase === 'splash' && (
        <Splash
          carregandoModelo={carregando}
          onComecar={() => {
            marcarVisitado()
            setFase('app')
            setTourAberto(true)
          }}
          onPularTour={() => {
            marcarVisitado()
            setFase('app')
          }}
        />
      )}

      {tourAberto && (
        <Tour
          onFechar={() => {
            marcarVisitado()
            setTourAberto(false)
          }}
          onIrParaPilar={setPilar}
        />
      )}

      {comMascote && (
        <MascotePasseando
          pausado={mascotePref === 'pausado'}
          reduzido={movimentoReduzido}
          onAlternarPausa={() => definirMascotePref(mascotePref === 'pausado' ? 'ativo' : 'pausado')}
          onEsconder={() => definirMascotePref('escondido')}
          onReverTour={() => setTourAberto(true)}
        />
      )}
      {fase === 'app' && !tourAberto && mascotePref === 'escondido' && (
        <button className="nino-restaurar" onClick={() => definirMascotePref('ativo')}>
          <MascoteSVG tamanho={26} />
          Mostrar o Professor Ângelo
        </button>
      )}
    </div>
  )
}
