import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import dados from './data/estruturas.json'

type Categoria = 'tronco' | 'nervo' | 'nucleo' | 'trato' | 'contexto'

interface Estrutura {
  nome_original: string
  nome_glb: string
  nome_ptbr: string
  categoria: Categoria
  lado: string
  entity_id: string
  triangulos: number
}

const ESTRUTURAS = dados.objetos as Estrutura[]
const POR_NOME_GLB = new Map(ESTRUTURAS.map((e) => [e.nome_glb, e]))
// O GLTFLoader renomeia os nós com PropertyBinding.sanitizeNodeName
// (espaços viram "_" e ".", ":", "/", "[" e "]" somem): "Midbrain.l" chega
// como "Midbrainl". Casar pelo nome original só acerta 2 das 140 estruturas,
// a caixa de enquadramento fica vazia (raio 0, câmera na origem) e a tela
// fica escura. Por isso o mapa da cena usa o nome já sanitizado.
const POR_NOME_CENA = new Map(
  ESTRUTURAS.map((e) => [THREE.PropertyBinding.sanitizeNodeName(e.nome_glb), e]),
)
const NAO_ENCONTRADOS = (dados.nao_encontrados ?? []) as string[]

const CATEGORIAS: { id: Categoria; rotulo: string; detalhe: string; cor: string }[] = [
  { id: 'tronco', rotulo: 'Tronco encefálico', detalhe: 'mesencéfalo, ponte e bulbo', cor: '#c9a189' },
  { id: 'nervo', rotulo: 'Nervos III–XII', detalhe: 'nervos cranianos bilaterais', cor: '#f2c230' },
  { id: 'nucleo', rotulo: 'Núcleos', detalhe: 'formas esquemáticas internas', cor: '#e05252' },
  { id: 'trato', rotulo: 'Tratos', detalhe: 'vias ascendentes e descendentes', cor: '#2bb3a3' },
  { id: 'contexto', rotulo: 'Contexto', detalhe: 'cerebelo, ossos e tenda', cor: '#8fa3b8' },
]

const ROTULO_CATEGORIA = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.rotulo])) as Record<Categoria, string>

type Vista = 'anterior' | 'posterior' | 'lateralE' | 'lateralD' | 'superior'

const VISTAS: { id: Vista; rotulo: string }[] = [
  { id: 'anterior', rotulo: 'Anterior' },
  { id: 'posterior', rotulo: 'Posterior' },
  { id: 'lateralE', rotulo: 'Lateral E' },
  { id: 'lateralD', rotulo: 'Lateral D' },
  { id: 'superior', rotulo: 'Superior' },
]

function normalizar(s: string) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<{
    camera: THREE.PerspectiveCamera
    controls: OrbitControls
    meshes: Map<string, THREE.Mesh>
    centro: THREE.Vector3
    raio: number
  } | null>(null)

  const [camadas, setCamadas] = useState<Record<Categoria, boolean>>({
    tronco: true,
    nervo: true,
    nucleo: true,
    trato: true,
    contexto: false,
  })
  const [fantasma, setFantasma] = useState(45) // % de opacidade do tronco
  const [selecionada, setSelecionada] = useState<Estrutura | null>(null)
  const [isolada, setIsolada] = useState(false)
  const [busca, setBusca] = useState('')
  const [creditos, setCreditos] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)

  // Estado espelhado em refs para o loop de render/raycast enxergar o atual.
  const estadoRef = useRef({ camadas, fantasma, selecionada, isolada })
  estadoRef.current = { camadas, fantasma, selecionada, isolada }

  const contagens = useMemo(() => {
    const c = {} as Record<Categoria, number>
    for (const e of ESTRUTURAS) c[e.categoria] = (c[e.categoria] ?? 0) + 1
    return c
  }, [])

  const filtradas = useMemo(() => {
    const q = normalizar(busca.trim())
    const lista = [...ESTRUTURAS].sort((a, b) => a.nome_ptbr.localeCompare(b.nome_ptbr, 'pt-BR'))
    if (!q) return lista
    return lista.filter(
      (e) => normalizar(e.nome_ptbr).includes(q) || normalizar(e.nome_original).includes(q),
    )
  }, [busca])

  // ---- Cena 3D (monta uma vez) ----
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0d1420')

    const camera = new THREE.PerspectiveCamera(45, 1, 0.001, 10)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true

    scene.add(new THREE.HemisphereLight(0xffffff, 0x33415c, 0.9))
    scene.add(new THREE.AmbientLight(0xffffff, 0.45))
    const dir1 = new THREE.DirectionalLight(0xffffff, 1.6)
    dir1.position.set(0.4, 0.6, 0.8)
    scene.add(dir1)
    const dir2 = new THREE.DirectionalLight(0xcfe4ff, 0.7)
    dir2.position.set(-0.6, -0.2, -0.5)
    scene.add(dir2)

    const materiais = new Map<Categoria, THREE.MeshStandardMaterial>()
    for (const c of CATEGORIAS) {
      materiais.set(
        c.id,
        new THREE.MeshStandardMaterial({
          color: c.cor,
          roughness: 0.65,
          metalness: 0.05,
          side: THREE.DoubleSide,
          transparent: c.id === 'contexto' || c.id === 'tronco',
          opacity: c.id === 'contexto' ? 0.35 : 1,
          depthWrite: c.id !== 'contexto',
        }),
      )
    }
    const materialDestaque = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#ffb020',
      emissiveIntensity: 0.85,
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
        sceneRef.current = { camera, controls, meshes, centro, raio }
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

    // Clique/toque sem arrastar = selecionar estrutura.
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
        if (est) setSelecionada(est)
      }
    }
    renderer.domElement.addEventListener('pointerdown', onDown)
    renderer.domElement.addEventListener('pointerup', onUp)

    const resize = () => {
      const w = mount.clientWidth
      const h = mount.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(mount)

    const loop = () => {
      raf = requestAnimationFrame(loop)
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

  function selecionarDaLista(est: Estrutura) {
    setSelecionada(est)
    setIsolada(false)
    setCamadas((c) => ({ ...c, [est.categoria]: true }))
    enquadrar(est)
  }

  return (
    <div className="layout">
      <main className="viewer-wrap">
        <header className="topo">
          <div>
            <h1>
              Atlas Neuroanatomia <span>· Protótipo MVP</span>
            </h1>
            <p>Tronco encefálico + nervos cranianos III–XII, núcleos e tratos.</p>
            <p className="meta">140 estruturas · 172.946 triângulos · fonte Z-Anatomy</p>
          </div>
          <button className="btn-creditos" onClick={() => setCreditos(true)}>
            Créditos e licenças
          </button>
        </header>

        <div className="viewer" ref={mountRef}>
          {carregando && !erro && <div className="overlay-msg">Carregando modelo 3D…</div>}
          {erro && <div className="overlay-msg erro">{erro}</div>}
          <div className="ajuda">
            Arraste para orbitar · pinça / rolagem para zoom
            <br />
            Botão direito / dois dedos para deslocar · toque numa estrutura para identificar
          </div>
        </div>

        <nav className="vistas" aria-label="Vistas">
          {VISTAS.map((v) => (
            <button key={v.id} onClick={() => irParaVista(v.id)}>
              {v.rotulo}
            </button>
          ))}
          <button
            aria-label="Recentrar"
            title="Recentrar"
            onClick={() => {
              setSelecionada(null)
              setIsolada(false)
              irParaVista('anterior')
            }}
          >
            ⟲
          </button>
        </nav>
      </main>

      <aside className="painel">
        <section>
          <h2>Camadas</h2>
          {CATEGORIAS.map((c) => (
            <label key={c.id} className="camada">
              <span className="amostra" style={{ background: c.cor }} />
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
            <p>Opacidade do tronco: baixe para enxergar núcleos e tratos por dentro; 100% mostra a superfície.</p>
          </div>
        </section>

        <section>
          <h2>Estrutura selecionada</h2>
          {selecionada ? (
            <div className="cartao">
              <strong>{selecionada.nome_ptbr}</strong>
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
                <button onClick={() => setIsolada((v) => !v)}>{isolada ? 'Mostrar tudo' : 'Isolar'}</button>
                <button
                  onClick={() => {
                    setSelecionada(null)
                    setIsolada(false)
                  }}
                >
                  Limpar
                </button>
              </div>
            </div>
          ) : (
            <div className="cartao vazio">
              Toque numa estrutura do modelo ou escolha na lista abaixo para ver nome, categoria, lado e entity_id.
            </div>
          )}
        </section>

        <section className="lista-secao">
          <h2>Estruturas ({ESTRUTURAS.length})</h2>
          <input
            className="busca"
            type="search"
            placeholder="Buscar estrutura… (ex.: ambíguo, facial)"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
          <ul className="lista">
            {filtradas.map((e) => (
              <li key={e.entity_id}>
                <button
                  className={selecionada?.entity_id === e.entity_id ? 'ativa' : ''}
                  onClick={() => selecionarDaLista(e)}
                >
                  <span
                    className="amostra"
                    style={{ background: CATEGORIAS.find((c) => c.id === e.categoria)?.cor }}
                  />
                  {e.nome_ptbr}
                </button>
              </li>
            ))}
            {filtradas.length === 0 && <li className="sem-resultado">Nenhuma estrutura com esse nome.</li>}
          </ul>
        </section>
      </aside>

      {creditos && (
        <div className="modal-fundo" onClick={() => setCreditos(false)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="modal-topo">
              <h2>Créditos e licenças</h2>
              <button onClick={() => setCreditos(false)} aria-label="Fechar">
                ✕
              </button>
            </div>
            <p>
              Este é um protótipo educacional aberto. O modelo 3D foi extraído do <strong>Z-Anatomy</strong> e
              redistribuído sob a mesma licença, com as atribuições abaixo.
            </p>
            <ul>
              <li>“BodyParts3D” – The Database Center for Life Science – CC BY 4.0</li>
              <li>“Z-Anatomy – The libre 3D atlas of anatomy” – CC BY-SA 4.0</li>
              <li>“Cranial Nerves and Foramina” – University of Dundee, CAHID – CC BY 4.0</li>
            </ul>
            <p>
              Código e modelo modificado deste projeto: <strong>CC BY-SA 4.0</strong> (conteúdo do Z-Anatomy
              compartilhado antes de 2027; a partir de 2027 o projeto adota CC BY-NC-SA para conteúdo novo).
              Objetos não-comerciais do pacote original (ouvido interno e rim) foram excluídos da extração.
            </p>
            <h3>Limitações — leia antes de estudar por aqui</h3>
            <ul>
              <li>Protótipo de estudo, <strong>não validado como gabarito de prova</strong> nem para uso clínico.</li>
              <li>Os núcleos são formas esquemáticas do modelo original, não segmentações histológicas.</li>
              <li>Nervos longos e ossos estão recortados numa caixa ao redor do tronco; não é o trajeto completo até os órgãos-alvo.</li>
              <li>Estruturas importantes ainda ausentes na fonte, entre elas:</li>
            </ul>
            <ul className="ausentes">
              {NAO_ENCONTRADOS.slice(0, 10).map((n) => (
                <li key={n}>{n}</li>
              ))}
              <li>… e outras, listadas no manifesto do projeto.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
