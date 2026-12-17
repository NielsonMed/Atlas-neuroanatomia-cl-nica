#!/usr/bin/env python3
"""Monta src/data/fichas.json a partir de fichas-src/.

parte-*.json: fichas canônicas dos nervos cranianos ("nervo:i".."nervo:xii"),
com herança por regras (REGRAS abaixo) para bilaterais/ramos/núcleos.
sistema-*.json: fichas canônicas por sistema + mapeamento explícito de cada
entidade (objetos 3D e itens sem modelo) com nota específica. A montagem
falha se qualquer entidade ficar sem ficha. Conteúdo em palavras próprias a
partir de Machado (Teoria) e DeJong (Semiologia) onde sustentado, badge
"Síntese anatômica do Atlas" fora disso; nada copiado literalmente.
"""
import json
import pathlib

RAIZ = pathlib.Path(__file__).resolve().parent.parent

# (trecho do entity_id, ficha, nota ou None) — primeira regra que casa vence.
REGRAS = [
    ("olfactory_nerve_i", "nervo:i", None),
    ("optic_nerve_ii", "nervo:ii", None),
    ("sentidos.retina", "nervo:ii", "Você está vendo a ficha do nervo óptico (II): a retina é a origem das fibras que o formam."),
    ("ciliary_ganglion", "nervo:iii", "Você está vendo a ficha do oculomotor (III): o gânglio ciliar recebe as fibras parassimpáticas dele e inerva esfíncter da pupila e músculo ciliar."),
    ("short_ciliary_nerve", "nervo:iii", "Você está vendo a ficha do oculomotor (III): os nervos ciliares curtos levam as fibras parassimpáticas pós-ganglionares do gânglio ciliar ao olho."),
    ("nervo_craniano.iii.", "nervo:iii", None),
    ("branch_of_oculomotor_nerve", "nervo:iii", "Você está vendo a ficha do oculomotor (III) — este é um ramo dele dentro da órbita."),
    ("nucleo.oculomotor_iii", "nervo:iii", "Você está vendo a ficha do oculomotor (III) — este é o núcleo somático dele no mesencéfalo."),
    ("acessorio_oculomotor", "nervo:iii", "Você está vendo a ficha do oculomotor (III) — este é o núcleo acessório (Edinger-Westphal), origem das fibras parassimpáticas para a pupila e o músculo ciliar."),
    ("nervo_craniano.iv.", "nervo:iv", None),
    ("nucleo.troclear_iv", "nervo:iv", "Você está vendo a ficha do troclear (IV) — este é o núcleo dele no mesencéfalo."),
    ("v.oftalmico_v1", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — esta é a divisão oftálmica (V1), sensitiva, que sai pela fissura orbital superior."),
    ("v.maxilar_v2", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — esta é a divisão maxilar (V2), sensitiva, que sai pelo forame redondo."),
    ("v.mandibular_v3", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — esta é a divisão mandibular (V3), mista, que sai pelo forame oval e leva a raiz motora."),
    ("v.raiz_motora", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — esta é a raiz motora, que se junta à divisão mandibular (V3)."),
    ("v.raiz_sensitiva", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — esta é a raiz sensitiva, que entra na ponte a partir do gânglio trigeminal."),
    ("nervo_craniano.v.", "nervo:v", None),
    ("maxillary_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — este ramo pertence à divisão maxilar (V2)."),
    ("ophthalmic", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — este ramo pertence à divisão oftálmica (V1)."),
    ("mandibular", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — este ramo pertence à divisão mandibular (V3)."),
    ("nasociliary", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — o nasociliar é ramo da divisão oftálmica (V1)."),
    ("ethmoidal_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — ramo etmoidal da divisão oftálmica (V1)."),
    ("frontal_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — o frontal é ramo da divisão oftálmica (V1)."),
    ("lacrimal_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — o lacrimal é ramo da divisão oftálmica (V1) e recebe fibras parassimpáticas do facial."),
    ("infratrochlear_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — o infratroclear é ramo da divisão oftálmica (V1)."),
    ("supra_orbital_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — o supraorbital é ramo terminal da divisão oftálmica (V1)."),
    ("supratrochlear_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — o supratroclear é ramo terminal da divisão oftálmica (V1)."),
    ("long_ciliary_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — os ciliares longos são ramos do nasociliar (V1), com fibras simpáticas para o dilatador da pupila."),
    ("buccal_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — o bucal é ramo sensitivo da divisão mandibular (V3)."),
    ("lingual_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — o lingual (V3) leva sensibilidade geral dos 2/3 anteriores da língua e carrega a corda do tímpano."),
    ("inferior_alveolar_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — o alveolar inferior é ramo da divisão mandibular (V3)."),
    ("mental_nerve", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — o mentual é o ramo terminal do alveolar inferior (V3)."),
    ("mylohyoid", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — o ramo milo-hióideo (V3) é motor para milo-hióideo e ventre anterior do digástrico."),
    ("meningeal_branch_of_maxillary", "nervo:v", "Você está vendo a ficha do trigêmeo (V) — ramo meníngeo da divisão maxilar (V2)."),
    ("nervo_craniano.vi.", "nervo:vi", None),
    ("nucleo.abducente_vi", "nervo:vi", "Você está vendo a ficha do abducente (VI) — este é o núcleo dele na ponte."),
    ("corda_do_timpano", "nervo:vii", "Você está vendo a ficha do facial (VII) — a corda do tímpano leva gustação dos 2/3 anteriores da língua e fibras parassimpáticas às glândulas submandibular e sublingual."),
    ("nervo_craniano.vii.", "nervo:vii", None),
    ("motor_facial_vii", "nervo:vii", "Você está vendo a ficha do facial (VII) — este é o núcleo motor dele na ponte."),
    ("salivatorio_superior", "nervo:vii", "Você está vendo a ficha do facial (VII) — o núcleo salivatório superior origina as fibras parassimpáticas do nervo intermédio."),
    ("vestibular_nerve", "nervo:viii", "Você está vendo a ficha do vestibulococlear (VIII) — esta é a porção vestibular dele."),
    ("nervo_craniano.viii.", "nervo:viii", None),
    ("coclear_anterior", "nervo:viii", "Você está vendo a ficha do vestibulococlear (VIII) — este é um núcleo coclear, primeira estação da via auditiva."),
    ("coclear_posterior", "nervo:viii", "Você está vendo a ficha do vestibulococlear (VIII) — este é um núcleo coclear, primeira estação da via auditiva."),
    ("vestibulares", "nervo:viii", "Você está vendo a ficha do vestibulococlear (VIII) — estes são os núcleos vestibulares no assoalho do IV ventrículo."),
    ("nervo_craniano.ix.", "nervo:ix", None),
    ("salivatorio_inferior", "nervo:ix", "Você está vendo a ficha do glossofaríngeo (IX) — o núcleo salivatório inferior origina as fibras parassimpáticas para a parótida."),
    ("nervo_craniano.x.", "nervo:x", None),
    ("posterior_dorsal_vago_x", "nervo:x", "Você está vendo a ficha do vago (X) — este é o núcleo dorsal (motor visceral) dele no bulbo."),
    ("nucleo.ambiguo", "nervo:x", "Você está vendo a ficha do vago (X) — o núcleo ambíguo é a origem motora branquial compartilhada por IX, X e raiz craniana do XI."),
    ("trato_solitario", "nervo:x", "Você está vendo a ficha do vago (X) — o núcleo do trato solitário recebe gustação e sensibilidade visceral de VII, IX e X."),
    ("nervo_craniano.xi.", "nervo:xi", None),
    ("nucleo.acessorio_xi", "nervo:xi", "Você está vendo a ficha do acessório (XI) — este é o núcleo espinal dele."),
    ("nervo_craniano.xii.", "nervo:xii", None),
    ("nucleo.hipoglosso_xii", "nervo:xii", "Você está vendo a ficha do hipoglosso (XII) — este é o núcleo dele no bulbo."),
]

TITULOS_TEORIA = ["O que é", "Localização e relações", "Função", "Se der lesão", "Armadilhas de prova"]
TITULOS_SEMIO = ["Como examinar", "Achados quando lesa", "Síndromes relacionadas", "Armadilhas"]


def main() -> None:
    fichas: dict = {}
    for parte in sorted((RAIZ / "fichas-src").glob("parte-*.json")):
        fichas.update(json.loads(parte.read_text(encoding="utf-8")))
    esperadas = {f"nervo:{n}" for n in
                 ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"]}
    assert esperadas <= set(fichas), f"nervos faltando: {esperadas - set(fichas)}"

    estruturas = json.loads((RAIZ / "src/data/estruturas.json").read_text(encoding="utf-8"))
    entidades = estruturas["objetos"] + estruturas.get("sem_modelo", [])
    ids = {e["entity_id"] for e in entidades}

    # Herança dos nervos cranianos (regras acima).
    heranca: dict = {}
    for est in entidades:
        if est.get("categoria") not in ("nervos-cranianos", "nucleos-tronco", "sentidos", "snp"):
            continue
        eid = est["entity_id"]
        for trecho, ficha, nota in REGRAS:
            if trecho in eid:
                heranca[eid] = {"ficha": ficha, **({"nota": nota} if nota else {})}
                break

    # Fichas por sistema (fichas-src/sistema-*.json): fichas canônicas +
    # mapeamento explícito entidade -> ficha com nota específica.
    for sistema in sorted((RAIZ / "fichas-src").glob("sistema-*.json")):
        dados = json.loads(sistema.read_text(encoding="utf-8"))
        for chave, ficha in dados["fichas"].items():
            assert chave not in fichas, f"ficha duplicada: {chave}"
            fichas[chave] = ficha
        for eid, alvo in dados["mapeamento"].items():
            assert eid in ids, f"{sistema.name}: entity_id inexistente {eid}"
            assert eid not in heranca, f"{sistema.name}: mapeamento duplicado {eid}"
            entrada = {"ficha": alvo["ficha"]}
            if alvo.get("nota"):
                entrada["nota"] = alvo["nota"]
            heranca[eid] = entrada

    for chave, ficha in fichas.items():
        assert [b["titulo"] for b in ficha["teoria"]] == TITULOS_TEORIA, chave
        assert [b["titulo"] for b in ficha["semiologia"]] == TITULOS_SEMIO, chave
        for bloco in ficha["teoria"] + ficha["semiologia"]:
            assert bloco["status"] == "publicado" and len(bloco["texto"]) > 120, (chave, bloco["titulo"])
            assert bloco["fonte"] in ("Ângelo Machado", "DeJong", "Síntese anatômica do Atlas"), (chave, bloco["fonte"])
    for eid, alvo in heranca.items():
        assert alvo["ficha"] in fichas, f"{eid} -> ficha inexistente {alvo['ficha']}"

    faltando = ids - set(heranca)
    assert not faltando, f"{len(faltando)} entidades sem ficha: {sorted(faltando)[:10]}"

    saida = {
        "versao": 3,
        "nota": ("Fichas de Teoria e Semiologia de todas as entidades do Atlas (objetos 3D + itens "
                 "sem modelo), escritas com palavras próprias a partir de Ângelo Machado (Teoria) e "
                 "DeJong (Semiologia) onde essas obras sustentam o bloco — badge por bloco; detalhe "
                 "fora delas leva o badge 'Síntese anatômica do Atlas'. Nada copiado literalmente, sem "
                 "doses/condutas inventadas. 'heranca' liga cada entidade à sua ficha canônica "
                 "(estrutura principal, sistema ou grupo), com nota específica da subdivisão/ramo/"
                 "acidente quando a ficha é do grupo."),
        "fichas": fichas,
        "heranca": heranca,
    }
    destino = RAIZ / "src/data/fichas.json"
    destino.write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    orfas = [c for c in fichas if all(a["ficha"] != c for a in heranca.values())]
    print(f"{len(fichas)} fichas ({len(orfas)} temáticas sem entidade direta), "
          f"{len(heranca)}/{len(ids)} entidades cobertas -> {destino} "
          f"({destino.stat().st_size/1e6:.2f} MB)")


if __name__ == "__main__":
    main()
