import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import {
  CATEGORIAS,
  ESTRUTURAS,
  OBJETOS_MVP,
  PASTA_POR_SLUG,
  POR_ENTITY,
  pastaDe,
  PRESETS,
  SISTEMAS,
  TOTAIS,
  buscarEstruturas,
  corDe,
  sistemaDe,
  type Categoria,
  type Desafio,
  type Estrutura,
  type Pilar,
  type Preset,
  type Sistema,
} from './dados'
import { CreditosModal, FichaPilar, Questoes, Simulado, TeoriaPastas } from './Pilares'
import {
  BotaoProfessorFixo,
  MascotePasseando,
  PomodoroChip,
  Splash,
  Tour,
  usePomodoro,
} from './Nino'

const POR_ENTITY_3D = new Map(ESTRUTURAS.map((e) => [e.entity_id, e]))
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

type TeoriaVista = { tipo: 'pastas' } | { tipo: 'pasta'; slug: string } | { tipo: 'ficha' }

function lerHash(): { pilar: Pilar; selecionada: Estrutura | null; teoriaVista: TeoriaVista } {
  const partes = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (partes.length === 0) return { pilar: 'atlas', selecionada: null, teoriaVista: { tipo: 'pastas' } }
  const [pilarBruto, segundo, terceiro] = partes
  if (!PILARES_VALIDOS.has(pilarBruto)) return { pilar: 'atlas', selecionada: null, teoriaVista: { tipo: 'pastas' } }
  if (pilarBruto === 'teoria' && segundo === 'pasta' && terceiro && PASTA_POR_SLUG.has(terceiro)) {
    return { pilar: 'teoria', selecionada: null, teoriaVista: { tipo: 'pasta', slug: terceiro } }
  }
  const selecionada = segundo ? (POR_ENTITY.get(decodeURIComponent(segundo)) ?? null) : null
  const teoriaVista: TeoriaVista =
    pilarBruto === 'teoria' && selecionada ? { tipo: 'ficha' } : { tipo: 'pastas' }
  return { pilar: pilarBruto as Pilar, selecionada, teoriaVista }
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
  const [teoriaVista, setTeoriaVista] = useState<TeoriaVista>(inicial.teoriaVista)

  /** Troca de pilar pela navegação: Teoria sempre abre nas pastas de tópicos. */
  function irParaPilar(p: Pilar) {
    if (p === 'teoria') setTeoriaVista({ tipo: 'pastas' })
    setPilar(p)
  }
  /** "Ver teoria" de uma estrutura: cai direto na ficha dela. */
  function verTeoria() {
    setTeoriaVista({ tipo: 'ficha' })
    setPilar('teoria')
  }

  // Abertura NS em toda abertura/recarregamento (máx. 3 s, sai sozinha);
  // o tour do Professor continua só na primeira visita, depois da abertura.
  const [fase, setFase] = useState<'splash' | 'app'>('splash')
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
  const [guiaAberta, setGuiaAberta] = useState(false)
  const [fraseProfessor, setFraseProfessor] = useState<{ texto: string; id: number } | null>(null)
  // Pomodoro vive no App: continua contando sem o Professor e entre pilares.
  const pomodoro = usePomodoro((novaFase, ciclo) => {
    setFraseProfessor({
      texto:
        novaFase === 'foco'
          ? `Hora de focar — ciclo ${ciclo}. Eu leio quietinho aqui do lado.`
          : novaFase === 'pausa-longa'
            ? 'Pausa longa merecida! Levanta, alonga e bebe água. Eu vou cochilar um pouco.'
            : 'Pausa curta: respira, olha para longe e volta. Eu cochilo por nós dois.',
      id: Date.now(),
    })
  })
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
    carregarSistema: (sistema: Sistema) => Promise<void>
    enquadrarCaixa: (centro: THREE.Vector3, raio: number) => void
    distanciaEnquadre: (raio: number) => number
  } | null>(null)

  // Padrão inicial = preset "Tronco e nervos" (o MVP): encéfalo + medula/SNP
  // carregam de início; telencéfalo desligado p/ não esconder o tronco.
  const [camadas, setCamadas] = useState<Record<Categoria, boolean>>(() => {
    const base = Object.fromEntries(CATEGORIAS.map((c) => [c.id, false])) as Record<Categoria, boolean>
    for (const id of PRESETS[0].camadas) base[id] = true
    if (inicial.selecionada && !inicial.selecionada.sem_modelo) base[inicial.selecionada.categoria] = true
    return base
  })
  const [fantasma, setFantasma] = useState(45) // % de opacidade das camadas-fantasma
  const [presetAtivo, setPresetAtivo] = useState<string | null>(() =>
    inicial.selecionada && !inicial.selecionada.sem_modelo && !OBJETOS_MVP.has(inicial.selecionada.nome_original)
      ? null
      : PRESETS[0].id,
  )
  const [sistemasCarregados, setSistemasCarregados] = useState<Set<Sistema>>(new Set())
  const [sistemasCarregando, setSistemasCarregando] = useState<Set<Sistema>>(new Set())
  const [filtroCamada, setFiltroCamada] = useState<Categoria | 'todas'>('todas')
  const [limiteLista, setLimiteLista] = useState(80)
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
  const estadoRef = useRef({ camadas, fantasma, selecionada, isolada, presetAtivo })
  estadoRef.current = { camadas, fantasma, selecionada, isolada, presetAtivo }

  const contagens = useMemo(() => {
    const c = {} as Record<Categoria, number>
    for (const e of ESTRUTURAS) c[e.categoria] = (c[e.categoria] ?? 0) + 1
    return c
  }, [])

  const filtradasPainel = useMemo(
    () => buscarEstruturas(buscaPainel, { categoria: filtroCamada }),
    [buscaPainel, filtroCamada],
  )
  useEffect(() => setLimiteLista(80), [buscaPainel, filtroCamada])
  const resultadosBusca = useMemo(
    () => (buscaGlobal.trim() ? buscarEstruturas(buscaGlobal).slice(0, 12) : []),
    [buscaGlobal],
  )
  const nenhumaCamada = !isolada && !Object.values(camadas).some(Boolean)
  const carregandoSistema = sistemasCarregando.size > 0

  /* ---- Deep link por hash ---- */
  useEffect(() => {
    const alvo =
      pilar === 'teoria' && teoriaVista.tipo === 'pastas'
        ? '#/teoria'
        : pilar === 'teoria' && teoriaVista.tipo === 'pasta'
          ? `#/teoria/pasta/${teoriaVista.slug}`
          : selecionada
            ? `#/${pilar}/${selecionada.entity_id}`
            : `#/${pilar}`
    if (window.location.hash !== alvo) {
      window.history.replaceState(null, '', alvo)
    }
  }, [pilar, selecionada, teoriaVista])

  useEffect(() => {
    const onHash = () => {
      const { pilar: p, selecionada: s, teoriaVista: v } = lerHash()
      setPilar(p)
      setSelecionada(s)
      setTeoriaVista(v)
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
  // Os 5 sistemas GLB (mesmo espaço anatômico) carregam sob demanda e ficam
  // em cache na cena: alternar camadas nunca recarrega um sistema já lido.
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.localClippingEnabled = true // recorte didático dos presets (planos por material)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = null // fundo é o gradiente Sunset do CSS (.viewer)

    const camera = new THREE.PerspectiveCamera(45, 1, 0.0005, 20)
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

    // Um material por camada (+ veias) — 1.315 meshes compartilham ~15 materiais.
    const materiais = new Map<string, THREE.MeshStandardMaterial>()
    for (const c of CATEGORIAS) {
      materiais.set(
        c.id,
        new THREE.MeshStandardMaterial({
          color: c.cor,
          roughness: 0.55,
          metalness: 0.05,
          side: THREE.DoubleSide,
          transparent: ['telencefalo', 'cerebelo', 'tronco', 'ossos-cranio', 'coluna-torax', 'apendicular', 'meninges'].includes(c.id),
          opacity: 1,
        }),
      )
    }
    materiais.set(
      'veia',
      new THREE.MeshStandardMaterial({
        color: '#4f6f6a',
        roughness: 0.55,
        metalness: 0.05,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1,
      }),
    )
    const materialDestaque = new THREE.MeshStandardMaterial({
      color: '#7a2d10',
      emissive: '#ff7a33',
      emissiveIntensity: 0.5,
      roughness: 0.4,
      side: THREE.DoubleSide,
    })
    const materialDe = (est: Estrutura) =>
      est.categoria === 'vasos' && /^(veia|veias|seio)/i.test(est.nome_ptbr)
        ? materiais.get('veia')!
        : materiais.get(est.categoria)!

    const meshes = new Map<string, THREE.Mesh>() // entity_id -> mesh
    let raf = 0
    let disposed = false

    // Fantasma: telencéfalo, tronco e ossos acompanham o slider; meninges
    // ficam translúcidas fixas p/ não esconder ventrículos/nervos.
    const CAMADAS_FANTASMA: Categoria[] = ['telencefalo', 'cerebelo', 'tronco', 'ossos-cranio', 'coluna-torax', 'apendicular']
    const aplicarEstado = () => {
      const { camadas: cam, fantasma: fan, selecionada: sel, isolada: iso, presetAtivo: presetId } =
        estadoRef.current
      const preset = PRESETS.find((x) => x.id === presetId) ?? null
      // Planos de corte do preset: objetos longos (vago, medula, saco dural,
      // vasos do pescoço) são recortados na região didática da cena. Sem
      // preset (camadas manuais/seleção fora do recorte) nada é cortado.
      const planosDe = (categoria: Categoria): THREE.Plane[] | null => {
        if (!preset?.recorte || iso) return null
        const r = preset.recorte
        // No MVP os tratos só entram no bulbo (sem pilar de medula abaixo).
        const yMin = preset.objetosMvp && categoria === 'medula' ? -0.055 : r.yMin
        const planos = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -yMin)]
        if (r.yMax !== undefined) planos.push(new THREE.Plane(new THREE.Vector3(0, -1, 0), r.yMax))
        if (r.xMax !== undefined) {
          planos.push(new THREE.Plane(new THREE.Vector3(1, 0, 0), r.xMax))
          planos.push(new THREE.Plane(new THREE.Vector3(-1, 0, 0), r.xMax))
        }
        if (r.zMin !== undefined) planos.push(new THREE.Plane(new THREE.Vector3(0, 0, 1), -r.zMin))
        if (r.zMax !== undefined) planos.push(new THREE.Plane(new THREE.Vector3(0, 0, -1), r.zMax))
        return planos
      }
      for (const c of CATEGORIAS) materiais.get(c.id)!.clippingPlanes = planosDe(c.id)
      materiais.get('veia')!.clippingPlanes = planosDe('vasos')
      materialDestaque.clippingPlanes = sel ? planosDe(sel.categoria) : null
      for (const id of CAMADAS_FANTASMA) {
        const m = materiais.get(id)!
        m.opacity = fan / 100
        m.depthWrite = fan >= 99
      }
      const matMeninges = materiais.get('meninges')!
      matMeninges.opacity = 0.45
      matMeninges.depthWrite = false
      for (const [entityId, mesh] of meshes) {
        const est = POR_ENTITY_3D.get(entityId)
        if (!est) continue
        mesh.visible =
          iso && sel
            ? entityId === sel.entity_id
            : cam[est.categoria] && (!preset?.objetosMvp || OBJETOS_MVP.has(est.nome_original))
        mesh.material = sel && entityId === sel.entity_id ? materialDestaque : materialDe(est)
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

    // Distância p/ o raio caber na menor dimensão da tela (mobile estreito
    // exige afastar mais; sem isto o modelo vaza pelas laterais).
    const distanciaEnquadre = (raio: number) => {
      const vFov = THREE.MathUtils.degToRad(camera.fov)
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(camera.aspect || 1, 0.3))
      return (raio / Math.tan(Math.min(vFov, hFov) / 2)) * 1.04
    }
    const enquadrarCaixa = (centro: THREE.Vector3, raio: number) => {
      const r = Math.max(raio, 0.02)
      controls.target.copy(centro)
      // 3/4 frontal suave: tronco vertical, cerebelo atrás, sem tombar a cena.
      const direcao = new THREE.Vector3(0.3, 0.16, 1).normalize()
      camera.position.copy(centro).add(direcao.multiplyScalar(distanciaEnquadre(r)))
      camera.near = Math.min(camera.near, r / 100)
      camera.far = Math.max(camera.far, r * 50)
      camera.updateProjectionMatrix()
      if (sceneRef.current) {
        sceneRef.current.centro.copy(centro)
        sceneRef.current.raio = r
      }
    }

    const loader = new GLTFLoader()
    const promessas = new Map<Sistema, Promise<void>>()
    const carregarSistema = (sistema: Sistema): Promise<void> => {
      const existente = promessas.get(sistema)
      if (existente) return existente // cache em memória: nunca recarrega
      const arquivo = SISTEMAS.find((x) => x.id === sistema)!.arquivo
      setSistemasCarregando((prev) => new Set(prev).add(sistema))
      const promessa = new Promise<void>((resolve, reject) => {
        loader.load(
          `${import.meta.env.BASE_URL}${arquivo}`,
          (gltf) => {
            if (disposed) return resolve()
            let casadas = 0
            gltf.scene.traverse((obj) => {
              if (obj instanceof THREE.Mesh) {
                const est = POR_NOME_CENA.get(obj.name)
                if (est && est.arquivo_glb === arquivo) {
                  // Os GLBs expandidos vêm sem atributo NORMAL: sem isto o
                  // MeshStandardMaterial renderiza silhueta preta.
                  if (!obj.geometry.getAttribute('normal')) obj.geometry.computeVertexNormals()
                  obj.material = materialDe(est)
                  obj.frustumCulled = false
                  meshes.set(est.entity_id, obj)
                  casadas++
                } else {
                  obj.visible = false
                }
              }
            })
            scene.add(gltf.scene)
            if (casadas === 0) {
              reject(new Error(`nenhuma estrutura casada em ${arquivo}`))
              return
            }
            aplicarEstado()
            setSistemasCarregados((prev) => new Set(prev).add(sistema))
            resolve()
          },
          undefined,
          (e) => reject(e instanceof Error ? e : new Error(String(e))),
        )
      })
        .catch((e: unknown) => {
          promessas.delete(sistema) // permite tentar de novo
          if (!disposed) {
            setErro(
              `Não foi possível carregar o sistema ${arquivo} (${e instanceof Error ? e.message : 'erro desconhecido'}). ` +
                'Recarregue a página; se persistir, o aparelho pode não suportar WebGL.',
            )
          }
          throw e
        })
        .finally(() => {
          setSistemasCarregando((prev) => {
            const novo = new Set(prev)
            novo.delete(sistema)
            return novo
          })
        })
      promessas.set(sistema, promessa)
      return promessa
    }

    sceneRef.current = {
      camera,
      controls,
      meshes,
      centro: new THREE.Vector3(...PRESETS[0].centro),
      raio: PRESETS[0].raio,
      resize,
      carregarSistema,
      enquadrarCaixa,
      distanciaEnquadre,
    }
    enquadrarCaixa(new THREE.Vector3(...PRESETS[0].centro), PRESETS[0].raio)

    // Início didático: encéfalo + medula/SNP (preset Tronco e nervos).
    // Se o deep link aponta p/ estrutura de outro sistema, ele entra junto.
    const iniciais = new Set<Sistema>(['encefalo', 'medula-snp'])
    const selInicial = estadoRef.current.selecionada
    const sistemaSel = selInicial ? sistemaDe(selInicial) : null
    if (sistemaSel) iniciais.add(sistemaSel)
    void Promise.allSettled([...iniciais].map((s) => carregarSistema(s))).then(() => {
      if (!disposed) setCarregando(false)
    })

    // Clique/toque sem arrastar = selecionar estrutura (ou responder o desafio).
    // Raycast só nas meshes visíveis (camada ligada / isolada).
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

    let assinaturaEstado = ''
    const loop = () => {
      raf = requestAnimationFrame(loop)
      // Pilar oculto (display:none): não renderiza, mas mantém cena e câmera.
      if (!mount.clientWidth || !mount.clientHeight) return
      // Só reaplica camadas/fantasma/seleção quando algo muda (1.315 meshes).
      const e = estadoRef.current
      const assinatura = `${Object.values(e.camadas).map(Number).join('')}|${e.fantasma}|${e.selecionada?.entity_id ?? ''}|${e.isolada}|${e.presetAtivo ?? ''}|${meshes.size}`
      if (assinatura !== assinaturaEstado) {
        assinaturaEstado = assinatura
        aplicarEstado()
      }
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
    const d = s.distanciaEnquadre(raio)
    // Convenção do modelo: +Z anterior, +X esquerda do paciente, Y altura.
    const offsets: Record<Vista, THREE.Vector3> = {
      anterior: new THREE.Vector3(0, raio * 0.1, d),
      posterior: new THREE.Vector3(0, raio * 0.1, -d),
      lateralE: new THREE.Vector3(d, raio * 0.1, 0),
      lateralD: new THREE.Vector3(-d, raio * 0.1, 0),
      superior: new THREE.Vector3(0, d, raio * 0.35),
    }
    controls.target.copy(centro)
    camera.position.copy(centro).add(offsets[vista])
    camera.up.set(0, 1, 0)
  }

  /** Garante o GLB do sistema da camada/estrutura (cache na cena). */
  function garantirSistema(sistema: Sistema | null): Promise<void> {
    if (!sistema) return Promise.resolve()
    return sceneRef.current?.carregarSistema(sistema) ?? Promise.resolve()
  }

  function sistemasDasCamadas(ids: Categoria[]): Sistema[] {
    const conjunto = new Set<Sistema>()
    for (const c of CATEGORIAS) {
      if (!ids.includes(c.id)) continue
      for (const sis of c.sistemas) {
        // Meninges vive em 2 GLBs (ventrículos no encéfalo; dura/foice/tenda
        // em vasos-meninges): preset sem Vasos não baixa o sistema vascular
        // só por 4 objetos — eles entram quando Vasos/seleção o carregar.
        if (c.id === 'meninges' && sis === 'vasos-meninges' && !ids.includes('vasos')) continue
        conjunto.add(sis)
      }
    }
    return [...conjunto]
  }

  function aplicarPreset(preset: Preset) {
    setPresetAtivo(preset.id)
    setIsolada(false)
    setFantasma(preset.fantasma)
    setCamadas(
      Object.fromEntries(CATEGORIAS.map((c) => [c.id, preset.camadas.includes(c.id)])) as Record<
        Categoria,
        boolean
      >,
    )
    void Promise.allSettled(sistemasDasCamadas(preset.camadas).map((sis) => garantirSistema(sis)))
    sceneRef.current?.enquadrarCaixa(new THREE.Vector3(...preset.centro), preset.raio)
  }

  function alternarCamada(id: Categoria, ligada: boolean) {
    setPresetAtivo(null)
    setCamadas((prev) => ({ ...prev, [id]: ligada }))
    if (ligada) {
      const categoria = CATEGORIAS.find((c) => c.id === id)
      void Promise.allSettled((categoria?.sistemas ?? []).map((sis) => garantirSistema(sis)))
    }
  }

  function enquadrar(est: Estrutura) {
    const s = sceneRef.current
    if (!s || est.sem_modelo) return
    const mesh = s.meshes.get(est.entity_id)
    let centro: THREE.Vector3
    let tamanho: number
    if (mesh) {
      const caixa = new THREE.Box3().setFromObject(mesh)
      centro = caixa.getCenter(new THREE.Vector3())
      tamanho = caixa.getSize(new THREE.Vector3()).length()
    } else if (est.centro) {
      // Sistema ainda carregando: enquadra pelo centro do manifesto.
      centro = new THREE.Vector3(...est.centro)
      tamanho = (est.raio ?? 0.03) * 2
    } else return
    const dir = s.camera.position.clone().sub(s.controls.target).normalize()
    if (dir.lengthSq() === 0) dir.set(0.4, 0.3, 1).normalize()
    s.controls.target.copy(centro)
    s.camera.position
      .copy(centro)
      .add(dir.multiplyScalar(Math.max(tamanho * 2.2, 0.045)))
    s.camera.near = Math.min(s.camera.near, 0.0005)
    s.camera.updateProjectionMatrix()
  }

  function selecionar(est: Estrutura, enquadrarNoAtlas: boolean) {
    setTeoriaVista({ tipo: 'ficha' })
    setSelecionada(est)
    setIsolada(false)
    // Estrutura fora do recorte do preset: mostra inteira, sem corte.
    const preset = PRESETS.find((x) => x.id === presetAtivo)
    if (preset?.objetosMvp && !est.sem_modelo && !OBJETOS_MVP.has(est.nome_original)) setPresetAtivo(null)
    if (!est.sem_modelo) {
      setCamadas((c) => ({ ...c, [est.categoria]: true }))
      void garantirSistema(sistemaDe(est)).then(() => {
        if (enquadrarNoAtlas) enquadrar(est)
      })
    }
    if (enquadrarNoAtlas) enquadrar(est)
  }

  function verNoAtlas(est: Estrutura) {
    selecionar(est, false)
    setPilar('atlas')
    if (est.sem_modelo) return
    // Enquadra depois que o viewer volta a ter tamanho e o sistema carrega.
    void garantirSistema(sistemaDe(est)).then(() =>
      requestAnimationFrame(() => requestAnimationFrame(() => enquadrar(est))),
    )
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
    // Só objetos 3D (nunca itens sem modelo); o sistema do alvo é carregado
    // em prepararParaAlvo, então qualquer camada pode ser sorteada.
    const pool = ESTRUTURAS.filter((e) => e.entity_id !== excluirId && (e.raio ?? 0) > 0.004)
    return pool[Math.floor(Math.random() * pool.length)]
  }

  function prepararParaAlvo(alvo: Estrutura) {
    setIsolada(false)
    const preset = PRESETS.find((x) => x.id === presetAtivo)
    if (preset?.objetosMvp && !OBJETOS_MVP.has(alvo.nome_original)) setPresetAtivo(null)
    setCamadas((c) => ({ ...c, [alvo.categoria]: true }))
    void garantirSistema(sistemaDe(alvo))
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
            onClick={() => irParaPilar(p.id)}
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
              Atlas Neuroanatomia <span>· {TOTAIS.objetos_3d.toLocaleString('pt-BR')} estruturas 3D</span>
            </h1>
            <nav className="breadcrumb" aria-label="Breadcrumb anatômico">
              <button onClick={() => setPilar('atlas')}>Sistema nervoso</button>
              <span aria-hidden="true">›</span>
              <button onClick={() => setPilar('atlas')}>
                Atlas completo
              </button>
              {selecionada ? (
                <>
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
                      <span className="amostra" style={{ background: corDe(e) }} aria-hidden />
                      <span className="lista-nome">{e.nome_ptbr}</span>
                      {e.sem_modelo && <span className="lista-cat">sem modelo 3D ainda</span>}
                    </button>
                  </li>
                ))}
                {resultadosBusca.length === 0 && (
                  <li className="sem-resultado">Nenhuma estrutura com esse nome no atlas nem na lista guia.</li>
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
                style={{ background: corDe(selecionada) }}
                aria-hidden
              />
              {selecionada.nome_ptbr}
            </span>
            {!selecionada.sem_modelo && (
              <button onClick={() => verNoAtlas(selecionada)} aria-current={pilar === 'atlas' || undefined}>
                Ver no Atlas 3D
              </button>
            )}
            {selecionada.sem_modelo && <span className="badge-sem-modelo">sem modelo 3D ainda</span>}
            <button onClick={verTeoria} aria-current={pilar === 'teoria' || undefined}>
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
                {!carregando && carregandoSistema && !erro && (
                  <div className="carregando-sistema" role="status">
                    <span className="spinner" aria-hidden="true" />
                    Carregando sistema:{' '}
                    {[...sistemasCarregando]
                      .map((id) => SISTEMAS.find((x) => x.id === id)?.rotulo ?? id)
                      .join(', ')}
                    …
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
                      onClick={() => aplicarPreset(PRESETS[0])}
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
              <section aria-label="Presets didáticos">
                <h2>Presets</h2>
                <div className="presets">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      className={presetAtivo === preset.id ? 'preset ativo' : 'preset'}
                      aria-pressed={presetAtivo === preset.id}
                      title={preset.detalhe}
                      onClick={() => aplicarPreset(preset)}
                    >
                      {preset.rotulo}
                    </button>
                  ))}
                </div>
                <p className="painel-meta">
                  {presetAtivo
                    ? PRESETS.find((x) => x.id === presetAtivo)?.detalhe
                    : 'Camadas ajustadas manualmente.'}{' '}
                  Sistemas carregados: {sistemasCarregados.size}/5 (sob demanda, com cache).
                </p>
              </section>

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
                      onChange={(e) => alternarCamada(c.id, e.target.checked)}
                    />
                    <span className="switch" aria-hidden />
                  </label>
                ))}

                <div className="fantasma">
                  <div className="fantasma-topo">
                    <strong>Fantasma (telencéfalo, cerebelo, tronco e ossos)</strong>
                    <span>{fantasma}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={fantasma}
                    onChange={(e) => setFantasma(Number(e.target.value))}
                    aria-label="Opacidade das camadas fantasma"
                  />
                  <p>
                    Baixe para enxergar núcleos, diencéfalo, vasos e nervos por dentro do telencéfalo,
                    do tronco e dos ossos; 100% mostra a superfície.
                  </p>
                </div>
              </section>

              <section>
                <h2>Estrutura selecionada</h2>
                {selecionada ? (
                  <div className="cartao">
                    <strong className="cartao-nome">
                      <span className="amostra" style={{ background: corDe(selecionada) }} aria-hidden />
                      {selecionada.nome_ptbr}
                    </strong>
                    {selecionada.sem_modelo && (
                      <p className="cartao-sem-modelo" role="note">
                        <strong>Sem modelo 3D ainda.</strong> Este item está na lista guia, mas{' '}
                        {selecionada.motivo}. Ele aparece na busca para você saber que existe — não há
                        objeto clicável no atlas por enquanto.
                        {selecionada.nota ? <> Nota do mapeamento: {selecionada.nota}</> : null}
                      </p>
                    )}
                    <dl>
                      <div>
                        <dt>Nome original</dt>
                        <dd>{selecionada.nome_original}</dd>
                      </div>
                      <div>
                        <dt>Lado</dt>
                        <dd>{selecionada.lado}</dd>
                      </div>
                      {selecionada.sem_modelo ? (
                        <div>
                          <dt>Seção da lista</dt>
                          <dd>
                            {selecionada.secao}
                            {selecionada.subsecao ? ` · ${selecionada.subsecao}` : ''}
                          </dd>
                        </div>
                      ) : (
                        <>
                          <div>
                            <dt>Fonte / licença</dt>
                            <dd>
                              {selecionada.fonte} · {selecionada.licenca}
                            </dd>
                          </div>
                          <div>
                            <dt>Sistema</dt>
                            <dd>{selecionada.arquivo_glb}</dd>
                          </div>
                        </>
                      )}
                    </dl>
                    {selecionada.sem_modelo &&
                      (selecionada.relacionados?.length ?? 0) > 0 && (
                        <div className="cartao-relacionados">
                          <span>Objeto 3D relacionado:</span>
                          {selecionada.relacionados!.map((id) => {
                            const rel = POR_ENTITY.get(id)
                            return rel ? (
                              <button key={id} onClick={() => verNoAtlas(rel)}>
                                {rel.nome_ptbr}
                              </button>
                            ) : null
                          })}
                        </div>
                      )}
                    <div className="cartao-acoes">
                      {!selecionada.sem_modelo && (
                        <>
                          <button onClick={() => enquadrar(selecionada)}>Enquadrar</button>
                          <button onClick={() => setIsolada((v) => !v)}>
                            {isolada ? 'Mostrar tudo' : 'Isolar'}
                          </button>
                        </>
                      )}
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
                      <button onClick={verTeoria}>Ver teoria</button>
                      <button onClick={() => setPilar('semiologia')}>Ver semiologia</button>
                      {!selecionada.sem_modelo && (
                        <button onClick={() => setPilar('simulado')}>Treinar no simulado</button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="cartao vazio">
                    Toque numa estrutura do modelo ou escolha na lista abaixo para ver nome, lado e fonte — e saltar para Teoria, Semiologia e Simulado sem perder a seleção.
                  </div>
                )}
              </section>

              <section className="lista-secao">
                <h2>
                  Estruturas ({TOTAIS.objetos_3d.toLocaleString('pt-BR')} em 3D +{' '}
                  {TOTAIS.sem_modelo.toLocaleString('pt-BR')} sem modelo)
                </h2>
                <input
                  className="busca"
                  type="search"
                  placeholder="Buscar… (ex.: giro pré-central, plexo braquial, úncus)"
                  aria-label="Buscar estrutura na lista do Atlas"
                  value={buscaPainel}
                  onChange={(e) => setBuscaPainel(e.target.value)}
                />
                <label className="filtro-camada">
                  <span>Camada</span>
                  <select
                    value={filtroCamada}
                    onChange={(e) => setFiltroCamada(e.target.value as Categoria | 'todas')}
                    aria-label="Filtrar lista por camada"
                  >
                    <option value="todas">Todas as camadas</option>
                    {CATEGORIAS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.rotulo} ({contagens[c.id] ?? 0})
                      </option>
                    ))}
                  </select>
                </label>
                <ul className="lista" aria-label="Estruturas encontradas">
                  {filtradasPainel.slice(0, limiteLista).map((e) => (
                    <li key={e.entity_id}>
                      <button
                        className={selecionada?.entity_id === e.entity_id ? 'ativa' : ''}
                        aria-current={selecionada?.entity_id === e.entity_id || undefined}
                        onClick={() => selecionar(e, true)}
                      >
                        <span className="amostra" style={{ background: corDe(e) }} aria-hidden />
                        <span className="lista-nome">{e.nome_ptbr}</span>
                        {e.sem_modelo && <span className="lista-cat">sem modelo 3D ainda</span>}
                      </button>
                    </li>
                  ))}
                  {filtradasPainel.length === 0 && (
                    <li className="sem-resultado">Nenhuma estrutura com esse nome.</li>
                  )}
                </ul>
                {filtradasPainel.length > limiteLista && (
                  <button className="btn mostrar-mais" onClick={() => setLimiteLista((v) => v + 120)}>
                    Mostrar mais ({limiteLista} de {filtradasPainel.length.toLocaleString('pt-BR')})
                  </button>
                )}
                <p className="painel-meta">
                  {TOTAIS.objetos_3d.toLocaleString('pt-BR')} estruturas 3D ·{' '}
                  {TOTAIS.triangulos.toLocaleString('pt-BR')} triângulos ·{' '}
                  {TOTAIS.sem_modelo.toLocaleString('pt-BR')} itens da lista sem modelo 3D ainda (de{' '}
                  {TOTAIS.itens_lista.toLocaleString('pt-BR')} itens da lista guia). Protótipo
                  educacional — veja Créditos e licenças.
                </p>
              </section>
            </aside>
          </section>

          {pilar === 'teoria' && teoriaVista.tipo !== 'ficha' && (
            <TeoriaPastas
              pastaAberta={teoriaVista.tipo === 'pasta' ? teoriaVista.slug : null}
              onAbrirPasta={(slug) => setTeoriaVista({ tipo: 'pasta', slug })}
              onVoltarPastas={() => setTeoriaVista({ tipo: 'pastas' })}
              onEscolher={(e) => selecionar(e, false)}
            />
          )}
          {pilar === 'teoria' && teoriaVista.tipo === 'ficha' && (
            <FichaPilar
              pilar="teoria"
              selecionada={selecionada}
              onEscolher={(e) => selecionar(e, false)}
              onVerNoAtlas={verNoAtlas}
              onIrPara={(p) => (p === 'teoria' ? verTeoria() : setPilar(p))}
              onVoltarPastas={() => {
                const slug = selecionada ? pastaDe(selecionada) : null
                setTeoriaVista(slug ? { tipo: 'pasta', slug } : { tipo: 'pastas' })
              }}
            />
          )}
          {pilar === 'semiologia' && (
            <FichaPilar
              pilar="semiologia"
              selecionada={selecionada}
              onEscolher={(e) => selecionar(e, false)}
              onVerNoAtlas={verNoAtlas}
              onIrPara={(p) => (p === 'teoria' ? verTeoria() : setPilar(p))}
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
          {pilar === 'questoes' && <Questoes selecionada={selecionada} onIrPara={(p) => (p === 'teoria' && selecionada ? verTeoria() : irParaPilar(p))} />}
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
          reduzido={movimentoReduzido}
          onSair={() => {
            setFase('app')
            if (!lerPref('atlas:visitou')) {
              marcarVisitado()
              setTourAberto(true)
            }
          }}
        />
      )}

      {tourAberto && (
        <Tour
          onFechar={() => {
            marcarVisitado()
            setTourAberto(false)
          }}
          onIrParaPilar={irParaPilar}
        />
      )}

      {comMascote && (
        <MascotePasseando
          pausado={mascotePref === 'pausado'}
          reduzido={movimentoReduzido}
          pomodoro={pomodoro}
          fraseExterna={fraseProfessor}
          guiaAberta={guiaAberta}
          onGuiaAberta={setGuiaAberta}
          onAlternarPausa={() => definirMascotePref(mascotePref === 'pausado' ? 'ativo' : 'pausado')}
          onEsconder={() => definirMascotePref('escondido')}
          onReverTour={() => setTourAberto(true)}
        />
      )}
      {fase === 'app' && (
        <>
          <PomodoroChip
            pomodoro={pomodoro}
            onAbrir={() => {
              if (mascotePref === 'escondido') definirMascotePref('ativo')
              setGuiaAberta(true)
            }}
          />
          <BotaoProfessorFixo
            desativado={mascotePref === 'escondido'}
            onAlternar={() => {
              setGuiaAberta(false)
              definirMascotePref(mascotePref === 'escondido' ? 'ativo' : 'escondido')
            }}
          />
        </>
      )}
    </div>
  )
}
