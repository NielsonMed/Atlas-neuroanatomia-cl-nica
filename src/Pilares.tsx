import { useEffect, useMemo, useRef, useState } from 'react'
import {
  SEM_MODELO,
  TEMPLATE_SEMIOLOGIA,
  TEMPLATE_TEORIA,
  TOTAIS,
  buscarEstruturas,
  corDe,
  fichaDe,
  notaFichaDe,
  type Desafio,
  type Estrutura,
  type Pilar,
} from './dados'

/* ---------- Lista de escolha (estados vazios / busca local) ---------- */

export function EscolherEstrutura({
  selecionada,
  onEscolher,
  rotuloBusca,
}: {
  selecionada: Estrutura | null
  onEscolher: (e: Estrutura) => void
  rotuloBusca: string
}) {
  const [q, setQ] = useState('')
  const lista = useMemo(() => buscarEstruturas(q), [q])
  const visiveis = lista.slice(0, 80)
  return (
    <div className="escolher">
      <input
        className="busca"
        type="search"
        placeholder="Buscar estrutura… (ex.: ambíguo, facial)"
        aria-label={rotuloBusca}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <ul className="lista" aria-label="Estruturas do modelo">
        {visiveis.map((e) => (
          <li key={e.entity_id}>
            <button
              className={selecionada?.entity_id === e.entity_id ? 'ativa' : ''}
              aria-current={selecionada?.entity_id === e.entity_id || undefined}
              onClick={() => onEscolher(e)}
            >
              <span className="amostra" style={{ background: corDe(e) }} aria-hidden />
              <span className="lista-nome">{e.nome_ptbr}</span>
              {e.sem_modelo && <span className="lista-cat">sem modelo 3D ainda</span>}
            </button>
          </li>
        ))}
        {lista.length === 0 && (
          <li className="sem-resultado">
            Nenhuma estrutura com esse nome no atlas nem na lista guia. Tente outro termo.
          </li>
        )}
      </ul>
      {lista.length > visiveis.length && (
        <p className="painel-meta">
          Mostrando {visiveis.length} de {lista.length.toLocaleString('pt-BR')} — refine a busca.
        </p>
      )}
    </div>
  )
}

/* ---------- Ficha de Teoria / Semiologia ---------- */

function CabecalhoFicha({ est }: { est: Estrutura }) {
  return (
    <header className="ficha-cabecalho">
      <span className="ficha-ponto" style={{ background: corDe(est) }} aria-hidden />
      <div>
        <h2>{est.nome_ptbr}</h2>
        <p className="ficha-chips">
          <span className="chip">lado {est.lado}</span>
          {est.sem_modelo && <span className="chip chip-sem-modelo">sem modelo 3D ainda</span>}
        </p>
      </div>
    </header>
  )
}

function BlocoManifesto({ est }: { est: Estrutura }) {
  return (
    <section className="bloco bloco-manifesto" aria-label="Dados do modelo 3D">
      <div className="bloco-topo">
        <h3>Dados do modelo</h3>
        <span className="badge-fonte">[Fonte: manifesto do modelo]</span>
      </div>
      <dl className="ficha-dl">
        <div>
          <dt>Nome no modelo</dt>
          <dd>{est.nome_original}</dd>
        </div>
        <div>
          <dt>Lado</dt>
          <dd>{est.lado}</dd>
        </div>
        {est.sem_modelo ? (
          <>
            <div>
              <dt>Modelo 3D</dt>
              <dd>sem modelo 3D ainda — {est.motivo}</dd>
            </div>
            <div>
              <dt>Seção da lista</dt>
              <dd>
                {est.secao}
                {est.subsecao ? ` · ${est.subsecao}` : ''}
              </dd>
            </div>
          </>
        ) : (
          <>
            <div>
              <dt>Malha</dt>
              <dd>
                {est.triangulos.toLocaleString('pt-BR')} triângulos · {est.arquivo_glb}
              </dd>
            </div>
            <div>
              <dt>Fonte / licença</dt>
              <dd>
                {est.fonte} · {est.licenca}
              </dd>
            </div>
          </>
        )}
      </dl>
      <p className="bloco-nota">
        Só metadados derivados do manifesto — nenhum texto médico é gerado automaticamente.
      </p>
    </section>
  )
}

/* Texto do bloco: linhas "- " viram bullets; demais linhas, parágrafos. */
function TextoBloco({ texto }: { texto: string }) {
  const linhas = texto.split('\n').map((l) => l.trim()).filter(Boolean)
  const partes: (string | string[])[] = []
  for (const linha of linhas) {
    if (linha.startsWith('- ')) {
      const ultima = partes[partes.length - 1]
      if (Array.isArray(ultima)) ultima.push(linha.slice(2))
      else partes.push([linha.slice(2)])
    } else partes.push(linha)
  }
  return (
    <>
      {partes.map((parte, i) =>
        Array.isArray(parte) ? (
          <ul key={i} className="bloco-lista">
            {parte.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{parte}</p>
        ),
      )}
    </>
  )
}

export function FichaPilar({
  pilar,
  selecionada,
  onEscolher,
  onVerNoAtlas,
  onIrPara,
}: {
  pilar: 'teoria' | 'semiologia'
  selecionada: Estrutura | null
  onEscolher: (e: Estrutura) => void
  onVerNoAtlas: (e: Estrutura) => void
  onIrPara: (p: Pilar) => void
}) {
  const ehTeoria = pilar === 'teoria'
  const titulo = ehTeoria ? 'Teoria' : 'Semiologia'
  const template = ehTeoria ? TEMPLATE_TEORIA : TEMPLATE_SEMIOLOGIA
  const fonteGeral = ehTeoria
    ? 'Ângelo Machado (Neuroanatomia Funcional)'
    : 'DeJong (The Neurologic Examination) e resumos do Drive'

  if (!selecionada) {
    return (
      <div className="pagina">
        <h2 className="pagina-titulo">{titulo}</h2>
        <div className="vazio-util">
          <p>
            <strong>Nenhuma estrutura selecionada.</strong> Escolha uma abaixo — ou na busca universal no
            topo — para ver a ficha dela aqui. A seleção é a mesma em todos os pilares: o que você escolhe
            no Atlas 3D aparece em {titulo}, e vice-versa.
          </p>
          <p className="vazio-fonte">
            Fonte prevista desta ficha: <strong>{fonteGeral}</strong>, em curadoria. Nenhum texto médico é
            inventado enquanto a curadoria não é feita.
          </p>
          <EscolherEstrutura
            selecionada={null}
            onEscolher={onEscolher}
            rotuloBusca={`Buscar estrutura para a ficha de ${titulo}`}
          />
        </div>
      </div>
    )
  }

  const ficha = fichaDe(selecionada.entity_id)
  const notaFicha = notaFichaDe(selecionada.entity_id)
  const blocosPublicados = (ehTeoria ? ficha?.teoria : ficha?.semiologia) ?? []

  return (
    <div className="pagina">
      <h2 className="pagina-titulo">{titulo}</h2>
      <CabecalhoFicha est={selecionada} />
      <div className="ficha-acoes">
        {!selecionada.sem_modelo && (
          <button className="btn btn-primario" onClick={() => onVerNoAtlas(selecionada)}>
            Ver no Atlas 3D
          </button>
        )}
        <button className="btn" onClick={() => onIrPara(ehTeoria ? 'semiologia' : 'teoria')}>
          {ehTeoria ? 'Ver semiologia' : 'Ver teoria'}
        </button>
        <button className="btn" onClick={() => onIrPara('simulado')}>
          Treinar no simulado
        </button>
      </div>

      {notaFicha && <p className="ficha-nota">{notaFicha}</p>}

      <BlocoManifesto est={selecionada} />

      {template.map((t) => {
        const publicado = blocosPublicados.find((b) => b.titulo === t.titulo && b.status === 'publicado')
        return (
          <section key={t.titulo} className="bloco" aria-label={t.titulo}>
            <div className="bloco-topo">
              <h3>{t.titulo}</h3>
              <span className="badge-fonte">
                {publicado ? `[Fonte: ${publicado.fonte}]` : `[Fonte: ${t.fontePrevista}]`}
              </span>
            </div>
            {publicado ? (
              <TextoBloco texto={publicado.texto} />
            ) : (
              <p className="curadoria">
                <strong>Conteúdo em curadoria.</strong> Este bloco será escrito a partir de{' '}
                {t.fontePrevista}, com paráfrase própria e rastreabilidade — sem copiar o texto da obra e
                sem inventar conteúdo. Até lá, use o Atlas 3D para localizar a estrutura e os dados do
                manifesto acima.
              </p>
            )}
          </section>
        )
      })}
    </div>
  )
}

/* ---------- Simulado ---------- */

const MODALIDADES_SIMULADO: { nome: string; detalhe: string }[] = [
  { nome: 'Pin drop', detalhe: 'Um alfinete numerado cai numa estrutura e você a identifica por escrito, como na prova prática.' },
  { nome: 'Corte seccional', detalhe: 'Secções transversais do tronco (mesencéfalo, ponte, bulbo) para reconhecer núcleos e tratos no corte.' },
  { nome: 'Trajeto da via', detalhe: 'Siga uma via do início ao fim clicando nos segmentos na ordem, com o lado indicado.' },
  { nome: 'Estação integrada', detalhe: 'Identificar a estrutura e, em seguida, o sinal clínico da lesão dela — estrutura e função na mesma estação.' },
  { nome: 'Lesão sobreposta', detalhe: 'Um território de lesão é sobreposto ao modelo e você prevê os achados do exame.' },
]

export function Simulado({
  desafio,
  ultimoPlacar,
  onIniciar,
  onVoltarAoDesafio,
  onEncerrar,
}: {
  desafio: Desafio | null
  ultimoPlacar: { acertos: number; tentativas: number } | null
  onIniciar: () => void
  onVoltarAoDesafio: () => void
  onEncerrar: () => void
}) {
  return (
    <div className="pagina">
      <h2 className="pagina-titulo">Simulado prático</h2>
      <p className="pagina-intro">
        Treino de identificação no modelo 3D, no espírito da prova prática. Um modo já funciona; os demais
        estão marcados honestamente como em construção.
      </p>

      <section className="cartao-modo cartao-modo-ativo" aria-label="Encontre e clique">
        <div className="cartao-modo-topo">
          <h3>Encontre e clique</h3>
          <span className="badge badge-ok">funcionando</span>
        </div>
        <p>
          O app pede uma estrutura pelo nome — sorteada entre as {TOTAIS.objetos_3d.toLocaleString('pt-BR')} estruturas 3D de todas as camadas, carregando o sistema do alvo quando preciso — e você clica nela no Atlas 3D. Acerto soma no placar e libera a
          próxima; erro mostra o nome do que você clicou e deixa tentar de novo. Gire, aproxime e use as
          camadas à vontade — o desafio é encontrar, não decorar a vista.
        </p>
        {ultimoPlacar && !desafio && (
          <p className="placar-anterior">
            Última sessão: <strong>{ultimoPlacar.acertos}</strong>{' '}
            {ultimoPlacar.acertos === 1 ? 'acerto' : 'acertos'} em {ultimoPlacar.tentativas}{' '}
            {ultimoPlacar.tentativas === 1 ? 'tentativa' : 'tentativas'}.
          </p>
        )}
        {desafio ? (
          <div className="ficha-acoes">
            <button className="btn btn-primario" onClick={onVoltarAoDesafio}>
              Voltar ao desafio em andamento
            </button>
            <button className="btn" onClick={onEncerrar}>
              Encerrar desafio
            </button>
          </div>
        ) : (
          <button className="btn btn-primario" onClick={onIniciar}>
            Iniciar desafio
          </button>
        )}
      </section>

      <h3 className="secao-titulo">Modalidades previstas</h3>
      <div className="grade-modos">
        {MODALIDADES_SIMULADO.map((m) => (
          <section key={m.nome} className="cartao-modo" aria-label={m.nome}>
            <div className="cartao-modo-topo">
              <h4>{m.nome}</h4>
              <span className="badge">em construção</span>
            </div>
            <p>{m.detalhe}</p>
          </section>
        ))}
      </div>
    </div>
  )
}

/* ---------- Questões ---------- */

const FORMATOS_QUESTOES: { nome: string; detalhe: string }[] = [
  {
    nome: 'Múltipla escolha comentada',
    detalhe: 'Gabarito com justificativa da correta e por que cada distrator erra, nomeando a confusão que ele representa.',
  },
  {
    nome: 'Vinheta de localização',
    detalhe: 'Caso clínico curto em que a tarefa é localizar a lesão — estrutura, nível e lado — antes de pensar no diagnóstico.',
  },
  {
    nome: 'Associação',
    detalhe: 'Parear estrutura, função e sinal da lesão; a mesma matriz que liga Atlas, Teoria e Semiologia.',
  },
  {
    nome: 'Discursiva guiada',
    detalhe: 'Resposta curta corrigida por rubrica item a item: estrutura, lateralidade, cadeia causal e omissões.',
  },
]

export function Questoes({ selecionada, onIrPara }: { selecionada: Estrutura | null; onIrPara: (p: Pilar) => void }) {
  return (
    <div className="pagina">
      <h2 className="pagina-titulo">Questões teóricas</h2>
      <p className="pagina-intro">
        <strong>Em construção — ainda não há banco de questões aqui.</strong> Esta tela mostra os formatos
        previstos para não fingir uma função pronta. As questões só entram com gabarito revisado contra as
        fontes, e cada uma vai apontar de volta para a vista 3D exata e para as fichas de Teoria e
        Semiologia da estrutura cobrada.
      </p>

      <div className="grade-modos">
        {FORMATOS_QUESTOES.map((f) => (
          <section key={f.nome} className="cartao-modo" aria-label={f.nome}>
            <div className="cartao-modo-topo">
              <h4>{f.nome}</h4>
              <span className="badge">em construção</span>
            </div>
            <p>{f.detalhe}</p>
          </section>
        ))}
      </div>

      <h3 className="secao-titulo">Roadmap</h3>
      <ol className="roadmap">
        <li>Curadoria das fichas de Teoria (Machado) e Semiologia (DeJong) por estrutura.</li>
        <li>Banco inicial a partir das questões já coletadas, com gabarito arbitrado e divergências marcadas.</li>
        <li>Correção comentada com deep links para Atlas 3D, Teoria e Semiologia.</li>
        <li>Caderno de erros por motivo e fila de revisão espaçada.</li>
      </ol>

      <div className="ficha-acoes">
        <button className="btn btn-primario" onClick={() => onIrPara('simulado')}>
          Treinar no simulado enquanto isso
        </button>
        {selecionada && (
          <button className="btn" onClick={() => onIrPara('teoria')}>
            Ver teoria de {selecionada.nome_ptbr}
          </button>
        )}
      </div>
    </div>
  )
}

/* ---------- Créditos e licenças ---------- */

export function CreditosModal({ onFechar, onReverTour }: { onFechar: () => void; onReverTour?: () => void }) {
  const fecharRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    fecharRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onFechar])

  return (
    <div className="modal-fundo" onClick={onFechar}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="creditos-titulo"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-topo">
          <h2 id="creditos-titulo">Créditos e licenças</h2>
          <button ref={fecharRef} onClick={onFechar} aria-label="Fechar créditos">
            ✕
          </button>
        </div>
        <p>
          Este é um protótipo educacional aberto com{' '}
          <strong>{TOTAIS.objetos_3d.toLocaleString('pt-BR')} estruturas 3D</strong> (
          {TOTAIS.triangulos.toLocaleString('pt-BR')} triângulos, 5 sistemas carregados sob demanda) e{' '}
          <strong>{TOTAIS.sem_modelo.toLocaleString('pt-BR')} itens da lista guia sem modelo 3D ainda</strong>{' '}
          (de {TOTAIS.itens_lista.toLocaleString('pt-BR')} itens; aparecem na busca marcados como tal, sem
          objeto clicável fingido). O modelo deriva das fontes abertas abaixo, redistribuído sob a mesma
          licença, com as atribuições exigidas:
        </p>
        <ul>
          <li>“Z-Anatomy – The libre 3D atlas of anatomy” – CC BY-SA 4.0 (conteúdo compartilhado antes de 2027)</li>
          <li>“BodyParts3D” – The Database Center for Life Science – CC BY 4.0</li>
          <li>“Human Reference Atlas / Allen Brain” (HRA/Allen Brain Male) – CC BY 4.0</li>
          <li>“Cranial Nerves and Foramina” – University of Dundee, CAHID – CC BY 4.0</li>
        </ul>
        <p>
          Código e modelo modificado deste projeto: <strong>CC BY-SA 4.0</strong>. ⚠️ Alerta de licença: o
          Z-Anatomy anunciou CC BY-NC-SA 4.0 para conteúdo a partir de 2027 e o FAQ do projeto pede
          compartilhar modelo modificado e código do app ao integrar — este atlas usa só conteúdo anterior a
          2027 e compartilha os dois. Objetos não-comerciais ou de proveniência duvidosa do pacote original
          (ouvido interno/cochlea, rim, ossículos da audição, nervo coclear) foram{' '}
          <strong>excluídos</strong> da extração.
        </p>
        <p>
          <strong>Aviso educacional:</strong> material de estudo em construção. As fichas de Teoria e
          Semiologia estão em curadoria a partir de Ângelo Machado e DeJong, sem reprodução literal dessas
          obras; blocos sem conteúdo aparecem marcados como “Conteúdo em curadoria”. Não use este app como
          referência clínica.
        </p>
        <h3>Limitações — leia antes de estudar por aqui</h3>
        <ul>
          <li>Protótipo de estudo, <strong>não validado como gabarito de prova</strong> nem para uso clínico.</li>
          <li>
            Núcleos e algumas regiões são formas esquemáticas das fontes, não segmentações histológicas;
            alinhamentos entre fontes são por caixa envolvente (erro de poucos milímetros).
          </li>
          <li>
            Cobertura parcial/agregada é frequente onde a fonte não separa subdivisões (ex.: corpo caloso,
            cápsula interna, hipocampo CA1–CA4). Acidentes ósseos e forames são visíveis na superfície dos
            ossos, mas sem objeto clicável próprio.
          </li>
          <li>Exemplos de itens da lista ainda sem modelo 3D:</li>
        </ul>
        <ul className="ausentes">
          {SEM_MODELO.slice(0, 10).map((item) => (
            <li key={item.entity_id}>
              {item.nome_ptbr} — {item.motivo}
            </li>
          ))}
          <li>… e os demais, todos encontráveis na busca como “sem modelo 3D ainda”.</li>
        </ul>
        {onReverTour && (
          <div className="ficha-acoes">
            <button className="btn" onClick={onReverTour}>
              Rever o tour com o Professor Ângelo
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
