import csv
import io
import unicodedata
from typing import Any, Dict, List
from sqlalchemy import String, and_, cast, func, or_
from sqlalchemy.orm import Query, Session
from classificador import traduzir_assuntos_para_portugues
from models import Exemplar, Obra

ACENTOS_ORIGEM = "áàâãäåéèêëíìîïóòôõöúùûüçñýÿÁÀÂÃÄÅÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑÝŸ"
ACENTOS_DESTINO = "aaaaaaeeeeiiiiooooouuuucnyyaaaaaaeeeeiiiiooooouuuucnyy"


def remover_acentos(texto: str) -> str:
    if not texto:
        return ""
    normalizado = unicodedata.normalize("NFD", str(texto))
    sem_marcas = "".join(ch for ch in normalizado if unicodedata.category(ch) != "Mn")
    return sem_marcas.lower().strip()


def sql_sem_acento(expressao):
    """Normaliza coluna SQL no PostgreSQL removendo acentos e convertendo para minúsculas."""
    return func.lower(
        func.translate(
            func.coalesce(expressao, ""),
            ACENTOS_ORIGEM,
            ACENTOS_DESTINO,
        )
    )


def serializar_obra(obra: Obra) -> Dict[str, Any]:
    exemplares_ordenados = sorted(obra.exemplares or [], key=lambda ex: ex.numero_exemplar)
    disponiveis = sum(1 for ex in exemplares_ordenados if ex.status == "DISPONIVEL")
    autor_exibicao = (
        f"{obra.autor_nome} {obra.autor_sobrenome}".strip()
        if obra.autor_nome
        else obra.autor_sobrenome
    )
    autor_abnt = f"{obra.autor_sobrenome}, {obra.autor_nome}".strip(", ")
    numero_chamada_completo = " ".join(
        p
        for p in [
            obra.cdd,
            obra.cutter,
            str(obra.ano_publicacao) if obra.ano_publicacao else "",
        ]
        if p
    )
    assuntos_pt = (
        traduzir_assuntos_para_portugues(obra.assuntos, limite=25)
        if isinstance(obra.assuntos, list)
        else []
    )

    return {
        "id": obra.id,
        "tipo_acervo": obra.tipo_acervo,
        "isbn_issn": obra.isbn_issn,
        "titulo": obra.titulo,
        "subtitulo": obra.subtitulo,
        "autor_sobrenome": obra.autor_sobrenome,
        "autor_nome": obra.autor_nome,
        "autor_exibicao": autor_exibicao,
        "autor_abnt": autor_abnt,
        "editora": obra.editora,
        "ano_publicacao": obra.ano_publicacao,
        "edicao": obra.edicao,
        "paginas": obra.paginas,
        "idioma": obra.idioma,
        "capa_url": obra.capa_url,
        "cdd": obra.cdd,
        "cutter": obra.cutter,
        "numero_chamada": numero_chamada_completo,
        "colecao": obra.colecao,
        "assuntos": assuntos_pt,
        "marc21_extras": obra.marc21_extras or {},
        "criado_em": obra.criado_em.isoformat() if obra.criado_em else None,
        "total_exemplares": len(exemplares_ordenados),
        "exemplares_disponiveis": disponiveis,
        "exemplares": [
            {
                "id": ex.id,
                "codigo_tombo": ex.codigo_tombo,
                "numero_exemplar": ex.numero_exemplar,
                "status": ex.status,
            }
            for ex in exemplares_ordenados
        ],
    }


def coletar_opcoes_filtros(db: Session) -> Dict[str, Any]:
    """Coleta dinamicamente valores distintos do catálogo para popular os filtros de pesquisa."""
    todas = db.query(
        Obra.tipo_acervo,
        Obra.idioma,
        Obra.autor_sobrenome,
        Obra.autor_nome,
        Obra.ano_publicacao,
        Obra.assuntos,
    ).all()

    tipos = set()
    idiomas = set()
    autores = set()
    assuntos_set = set()
    anos: List[int] = []

    for tipo, idioma, sob, nom, ano, assuntos_obra in todas:
        if tipo:
            tipos.add(tipo.strip())
        if idioma:
            idiomas.add(idioma.strip())
        autor_fmt = f"{sob}, {nom}".strip(", ") if sob else ""
        if autor_fmt:
            autores.add(autor_fmt)
        if isinstance(ano, int):
            anos.append(ano)
        if isinstance(assuntos_obra, list):
            for tag in traduzir_assuntos_para_portugues(assuntos_obra, limite=25):
                if str(tag).strip():
                    assuntos_set.add(str(tag).strip())

    return {
        "tipos_acervo": sorted(tipos),
        "idiomas": sorted(idiomas),
        "autores": sorted(autores),
        "assuntos": sorted(assuntos_set, key=lambda x: remover_acentos(x)),
        "ano_min": min(anos) if anos else None,
        "ano_max": max(anos) if anos else None,
    }


def _condicao_token_sem_acento(token_norm: str):
    padrao = f"%{token_norm}%"
    assuntos_txt = sql_sem_acento(cast(Obra.assuntos, String))
    autor_direto = sql_sem_acento(func.concat(Obra.autor_nome, " ", Obra.autor_sobrenome))
    autor_invertido = sql_sem_acento(func.concat(Obra.autor_sobrenome, ", ", Obra.autor_nome))

    return or_(
        sql_sem_acento(Obra.titulo).like(padrao),
        sql_sem_acento(Obra.subtitulo).like(padrao),
        sql_sem_acento(Obra.autor_sobrenome).like(padrao),
        sql_sem_acento(Obra.autor_nome).like(padrao),
        autor_direto.like(padrao),
        autor_invertido.like(padrao),
        assuntos_txt.like(padrao),
        sql_sem_acento(Obra.editora).like(padrao),
        sql_sem_acento(Obra.colecao).like(padrao),
        sql_sem_acento(Obra.cdd).like(padrao),
        sql_sem_acento(Obra.cutter).like(padrao),
        sql_sem_acento(Obra.isbn_issn).like(padrao),
    )


def aplicar_busca_unificada(query: Query, termo: str) -> Query:
    """
    Aplica busca global insensível a acentos e caixa (case/accent-insensitive),
    suportando múltiplos termos parciais, tags traduzidas EN->PT e ISBN com/sem hífens.
    """
    bruto = (termo or "").strip()
    if not bruto:
        return query

    termo_norm = remover_acentos(bruto)
    if not termo_norm:
        return query

    tokens = [tok for tok in termo_norm.split() if tok]
    condicoes_principais = [and_(*[_condicao_token_sem_acento(tok) for tok in tokens])]

    # Suporte bilíngue: se o usuário pesquisar uma tag em inglês (ex: "science fiction", "fantasy"),
    # traduz para o equivalente em português do dicionário e inclui na busca por assuntos/título.
    traduzidos_pt = traduzir_assuntos_para_portugues([bruto], limite=5)
    for tag_pt in traduzidos_pt:
        tag_pt_norm = remover_acentos(tag_pt)
        if tag_pt_norm and tag_pt_norm != termo_norm:
            condicoes_principais.append(
                sql_sem_acento(cast(Obra.assuntos, String)).like(f"%{tag_pt_norm}%")
            )

    # Suporte a ISBN com ou sem hífens/espaços
    isbn_limpo = "".join(c for c in bruto if c.isdigit() or c.upper() == "X").lower()
    if isbn_limpo and len(isbn_limpo) >= 4:
        isbn_coluna_limpa = func.lower(
            func.replace(func.replace(func.coalesce(Obra.isbn_issn, ""), "-", ""), " ", "")
        )
        condicoes_principais.append(isbn_coluna_limpa.like(f"%{isbn_limpo}%"))

    return query.filter(or_(*condicoes_principais))


def gerar_proximo_base_tombo(db: Session) -> int:
    """Calcula via SQL o maior sufixo numérico de tombo sem carregar todos os registros em memória."""
    ultimo_id = db.query(func.max(Exemplar.id)).scalar() or 0
    ultimos_codigos = (
        db.query(Exemplar.codigo_tombo)
        .order_by(Exemplar.id.desc())
        .limit(200)
        .all()
    )
    maior_num = int(ultimo_id)
    for (cod,) in ultimos_codigos:
        if cod:
            digitos = "".join(c for c in str(cod) if c.isdigit())
            if digitos.isdigit():
                maior_num = max(maior_num, int(digitos))
    return maior_num


def gerar_csv_catalogo(obras_serializadas: List[Dict[str, Any]]) -> bytes:
    buffer = io.StringIO()
    writer = csv.writer(buffer, delimiter=";")
    writer.writerow([
        "ID",
        "Tipo",
        "ISBN_ISSN",
        "Titulo",
        "Subtitulo",
        "Autor_Sobrenome",
        "Autor_Nome",
        "Editora",
        "Ano",
        "Edicao",
        "Paginas",
        "Idioma",
        "CDD",
        "Cutter",
        "Colecao",
        "Assuntos",
        "Total_Exemplares",
        "Disponiveis",
        "Tombos",
    ])
    for item in obras_serializadas:
        tombos_str = ", ".join(
            f"{ex['codigo_tombo']} ({ex['status']})" for ex in item.get("exemplares", [])
        )
        assuntos_str = ", ".join(item.get("assuntos", []))
        writer.writerow([
            item["id"],
            item["tipo_acervo"],
            item["isbn_issn"] or "",
            item["titulo"],
            item["subtitulo"] or "",
            item["autor_sobrenome"],
            item["autor_nome"],
            item["editora"] or "",
            item["ano_publicacao"] or "",
            item["edicao"] or "",
            item["paginas"] or "",
            item["idioma"] or "",
            item["cdd"],
            item["cutter"],
            item["colecao"],
            assuntos_str,
            item["total_exemplares"],
            item["exemplares_disponiveis"],
            tombos_str,
        ])
    return buffer.getvalue().encode("utf-8-sig")
