from typing import List, Dict, Any
from sqlalchemy.orm import Session
from models import MapaBiblioteca, RegraEstanteSvg

NOME_MAPA_PADRAO = "Planta Principal da Biblioteca — 5 Estantes"

SVG_PLANTA_PADRAO_5_ESTANTES = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 520" role="img" aria-label="Planta baixa da biblioteca com 5 estantes mapeadas">
  <rect x="12" y="12" width="896" height="496" fill="#2A3123" stroke="#8C9684" stroke-width="4" data-decorativo="true" />
  <rect x="28" y="28" width="864" height="464" fill="#333B2C" stroke="#5A6650" stroke-width="2" data-decorativo="true" />

  <text x="48" y="64" fill="#CDB840" font-family="Tahoma, Verdana, sans-serif" font-size="16" font-weight="bold" letter-spacing="1">SALÃO PRINCIPAL DO ACERVO — ARACÊ</text>
  <line x1="48" y1="76" x2="872" y2="76" stroke="#5A6650" stroke-width="2" data-decorativo="true" />

  <g id="estante-01">
    <rect x="56" y="108" width="144" height="220" fill="#4C5844" stroke="#CDB840" stroke-width="2.5" />
    <line x1="68" y1="164" x2="188" y2="164" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="68" y1="218" x2="188" y2="218" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="68" y1="272" x2="188" y2="272" stroke="#6E7D64" stroke-width="1.5" />
    <text x="128" y="140" text-anchor="middle" fill="#FFFFFF" font-family="Tahoma, Verdana, sans-serif" font-size="14" font-weight="bold" pointer-events="none">ESTANTE 01</text>
    <text x="128" y="196" text-anchor="middle" fill="#CDB840" font-family="Consolas, monospace" font-size="12" font-weight="bold" pointer-events="none">CDD 000–099</text>
    <text x="128" y="250" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Generalidades</text>
    <text x="128" y="302" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Infantojuvenil</text>
  </g>

  <g id="estante-02">
    <rect x="224" y="108" width="144" height="220" fill="#4C5844" stroke="#CDB840" stroke-width="2.5" />
    <line x1="236" y1="164" x2="356" y2="164" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="236" y1="218" x2="356" y2="218" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="236" y1="272" x2="356" y2="272" stroke="#6E7D64" stroke-width="1.5" />
    <text x="296" y="140" text-anchor="middle" fill="#FFFFFF" font-family="Tahoma, Verdana, sans-serif" font-size="14" font-weight="bold" pointer-events="none">ESTANTE 02</text>
    <text x="296" y="196" text-anchor="middle" fill="#CDB840" font-family="Consolas, monospace" font-size="12" font-weight="bold" pointer-events="none">CDD 100–499</text>
    <text x="296" y="250" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Filosofia / Sociais</text>
    <text x="296" y="302" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Linguística</text>
  </g>

  <g id="estante-03">
    <rect x="392" y="108" width="144" height="220" fill="#4C5844" stroke="#CDB840" stroke-width="2.5" />
    <line x1="404" y1="164" x2="524" y2="164" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="404" y1="218" x2="524" y2="218" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="404" y1="272" x2="524" y2="272" stroke="#6E7D64" stroke-width="1.5" />
    <text x="464" y="140" text-anchor="middle" fill="#FFFFFF" font-family="Tahoma, Verdana, sans-serif" font-size="14" font-weight="bold" pointer-events="none">ESTANTE 03</text>
    <text x="464" y="196" text-anchor="middle" fill="#CDB840" font-family="Consolas, monospace" font-size="12" font-weight="bold" pointer-events="none">CDD 500–699</text>
    <text x="464" y="250" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Ciências Naturais</text>
    <text x="464" y="302" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Tecnologia</text>
  </g>

  <g id="estante-04">
    <rect x="560" y="108" width="144" height="220" fill="#4C5844" stroke="#CDB840" stroke-width="2.5" />
    <line x1="572" y1="164" x2="692" y2="164" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="572" y1="218" x2="692" y2="218" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="572" y1="272" x2="692" y2="272" stroke="#6E7D64" stroke-width="1.5" />
    <text x="632" y="140" text-anchor="middle" fill="#FFFFFF" font-family="Tahoma, Verdana, sans-serif" font-size="14" font-weight="bold" pointer-events="none">ESTANTE 04</text>
    <text x="632" y="196" text-anchor="middle" fill="#CDB840" font-family="Consolas, monospace" font-size="12" font-weight="bold" pointer-events="none">CDD 700–859</text>
    <text x="632" y="250" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Artes e HQs</text>
    <text x="632" y="302" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Lit. Estrangeira</text>
  </g>

  <g id="estante-05">
    <rect x="728" y="108" width="144" height="220" fill="#4C5844" stroke="#CDB840" stroke-width="2.5" />
    <line x1="740" y1="164" x2="860" y2="164" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="740" y1="218" x2="860" y2="218" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="740" y1="272" x2="860" y2="272" stroke="#6E7D64" stroke-width="1.5" />
    <text x="800" y="140" text-anchor="middle" fill="#FFFFFF" font-family="Tahoma, Verdana, sans-serif" font-size="14" font-weight="bold" pointer-events="none">ESTANTE 05</text>
    <text x="800" y="196" text-anchor="middle" fill="#CDB840" font-family="Consolas, monospace" font-size="12" font-weight="bold" pointer-events="none">CDD 860–999</text>
    <text x="800" y="250" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Lit. Lusófona</text>
    <text x="800" y="302" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">História Geral</text>
  </g>

  <rect x="56" y="378" width="280" height="86" fill="#3E4937" stroke="#8C9684" stroke-width="2" data-decorativo="true" />
  <text x="196" y="416" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="13" font-weight="bold" pointer-events="none">MESAS DE ESTUDO E LEITURA</text>
  <text x="196" y="440" text-anchor="middle" fill="#A0AA95" font-family="Tahoma, Verdana, sans-serif" font-size="11" pointer-events="none">Área Silenciosa de Consulta</text>

  <rect x="382" y="378" width="230" height="86" fill="#3E4937" stroke="#8C9684" stroke-width="2" data-decorativo="true" />
  <text x="497" y="416" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="13" font-weight="bold" pointer-events="none">BALCÃO DE ATENDIMENTO</text>
  <text x="497" y="440" text-anchor="middle" fill="#A0AA95" font-family="Tahoma, Verdana, sans-serif" font-size="11" pointer-events="none">Empréstimos e Devoluções</text>

  <rect x="664" y="408" width="208" height="56" fill="#2A3123" stroke="#CDB840" stroke-width="2" stroke-dasharray="6 4" data-decorativo="true" />
  <text x="768" y="442" text-anchor="middle" fill="#CDB840" font-family="Tahoma, Verdana, sans-serif" font-size="13" font-weight="bold" pointer-events="none">ENTRADA PRINCIPAL</text>
</svg>"""

REGRAS_PADRAO_5_ESTANTES: List[Dict[str, Any]] = [
    {
        "svg_element_id": "estante-01",
        "nome_estante": "Estante 01 — Generalidades e Computação",
        "cdd_inicio": "000",
        "cdd_fim": "099.99",
        "cdds_especificos": ["028.5"],
        "descricao": "Generalidades, Ciência da Computação, Biblioteconomia e Literatura Infantojuvenil (000 a 099.99)",
    },
    {
        "svg_element_id": "estante-02",
        "nome_estante": "Estante 02 — Filosofia, Ciências Sociais e Linguística",
        "cdd_inicio": "100",
        "cdd_fim": "499.99",
        "cdds_especificos": [],
        "descricao": "Filosofia, Psicologia, Religião, Ciências Sociais, Direito, Educação e Linguística (100 a 499.99)",
    },
    {
        "svg_element_id": "estante-03",
        "nome_estante": "Estante 03 — Ciências Naturais e Aplicadas",
        "cdd_inicio": "500",
        "cdd_fim": "699.99",
        "cdds_especificos": [],
        "descricao": "Matemática, Física, Química, Biologia, Medicina, Engenharia e Tecnologia (500 a 699.99)",
    },
    {
        "svg_element_id": "estante-04",
        "nome_estante": "Estante 04 — Artes e Literatura Geral / Estrangeira",
        "cdd_inicio": "700",
        "cdd_fim": "859.99",
        "cdds_especificos": ["741.5", "823.9", "823.92"],
        "descricao": "Artes, Quadrinhos, Arquitetura e Literaturas Estrangeiras, incluindo Ficção Inglesa Moderna (823.9) e Século XXI (823.92) (700 a 859.99)",
    },
    {
        "svg_element_id": "estante-05",
        "nome_estante": "Estante 05 — Literatura em Língua Portuguesa e História",
        "cdd_inicio": "860",
        "cdd_fim": "999.99",
        "cdds_especificos": ["869.87", "869.3"],
        "descricao": "Literatura Brasileira, Portuguesa, Espanhola, Geografia, Biografias e História Geral (860 a 999.99)",
    },
]


def serializar_regra_svg(regra: RegraEstanteSvg) -> Dict[str, Any]:
    return {
        "id": regra.id,
        "svg_element_id": regra.svg_element_id,
        "nome_estante": regra.nome_estante or "",
        "cdd_inicio": regra.cdd_inicio or "",
        "cdd_fim": regra.cdd_fim or "",
        "cdds_especificos": regra.cdds_especificos if isinstance(regra.cdds_especificos, list) else [],
        "descricao": regra.descricao or "",
    }


def aplicar_mapa_padrao_5_estantes(db: Session) -> MapaBiblioteca:
    """Grava a planta baixa padrão de 5 estantes e semeia as 5 faixas completas de CDD."""
    mapa = db.query(MapaBiblioteca).order_by(MapaBiblioteca.id.desc()).first()
    if mapa:
        mapa.nome = NOME_MAPA_PADRAO
        mapa.svg_xml = SVG_PLANTA_PADRAO_5_ESTANTES
    else:
        mapa = MapaBiblioteca(
            nome=NOME_MAPA_PADRAO,
            svg_xml=SVG_PLANTA_PADRAO_5_ESTANTES,
        )
        db.add(mapa)

    for item in REGRAS_PADRAO_5_ESTANTES:
        existente = (
            db.query(RegraEstanteSvg)
            .filter(RegraEstanteSvg.svg_element_id == item["svg_element_id"])
            .first()
        )
        if existente:
            existente.nome_estante = item["nome_estante"]
            existente.cdd_inicio = item["cdd_inicio"]
            existente.cdd_fim = item["cdd_fim"]
            existente.cdds_especificos = list(item["cdds_especificos"])
            existente.descricao = item["descricao"]
        else:
            db.add(
                RegraEstanteSvg(
                    svg_element_id=item["svg_element_id"],
                    nome_estante=item["nome_estante"],
                    cdd_inicio=item["cdd_inicio"],
                    cdd_fim=item["cdd_fim"],
                    cdds_especificos=list(item["cdds_especificos"]),
                    descricao=item["descricao"],
                )
            )

    db.commit()
    db.refresh(mapa)
    return mapa


def garantir_mapa_padrao(db: Session) -> None:
    """Garante no startup que o banco possua uma planta funcional com as 5 estantes mapeadas."""
    mapa = db.query(MapaBiblioteca).order_by(MapaBiblioteca.id.desc()).first()
    total_regras = db.query(RegraEstanteSvg).count()

    mapa_ausente_ou_vazio = mapa is None or not (mapa.svg_xml or "").strip()
    planta_antiga_sem_regras = (
        mapa is not None
        and total_regras == 0
        and ("planta modelo" in (mapa.nome or "").lower() or "estante-01" not in (mapa.svg_xml or ""))
    )

    if mapa_ausente_ou_vazio or planta_antiga_sem_regras:
        aplicar_mapa_padrao_5_estantes(db)
    elif total_regras == 0 and mapa is not None and "estante-01" in (mapa.svg_xml or ""):
        aplicar_mapa_padrao_5_estantes(db)
    elif mapa is not None and mapa.nome == NOME_MAPA_PADRAO and mapa.svg_xml != SVG_PLANTA_PADRAO_5_ESTANTES:
        mapa.svg_xml = SVG_PLANTA_PADRAO_5_ESTANTES
        db.commit()
