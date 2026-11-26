from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Query, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from sqlalchemy import func, or_, cast, String, text
from sqlalchemy.orm import Session, joinedload
from fastapi.staticfiles import StaticFiles
from typing import Optional
from datetime import datetime, timedelta
from database import engine, Base, get_db, SessionLocal
from models import Obra, Exemplar, CatalogoIsbnLocal, MapaBiblioteca, RegraEstanteSvg, Emprestimo
from schemas import (
    LoginRequestSchema,
    ObraCreateSchema,
    ObraUpdateSchema,
    BulkActionSchema,
    AdicionarExemplaresSchema,
    MapaSvgSaveSchema,
    RegraEstanteSvgSchema,
    EmprestimoCreateSchema,
    EmprestimoUpdateSchema,
)
from services.obra_service import aplicar_busca_unificada, sql_sem_acento, remover_acentos
from services.mapa_seed import (
    aplicar_mapa_padrao_5_estantes,
    garantir_mapa_padrao,
)
from classificador import (
    calcular_cdd_automatico,
    calcular_cutter_automatico,
    separar_nome_autor,
    traduzir_assuntos_para_portugues,
)
from PIL import Image
from isbn_service import consultar_isbn_em_cascata, PASTA_CAPAS
import base64
import csv
import hashlib
import hmac
import io
import json
import os
import secrets
import time


# Credenciais Administrativas Configuráveis via Variáveis de Ambiente
ADMIN_USER = os.getenv("ARACE_ADMIN_USER", "admin")
ADMIN_PASS = os.getenv("ARACE_ADMIN_PASS", "arace2026")
AUTH_SECRET = os.getenv("ARACE_AUTH_SECRET", "arace-sigb-secret-key-2026")
TOKEN_TTL_SECONDS = 60 * 60 * 12  # 12 horas


def _gerar_token_sessao(usuario: str) -> str:
    payload = {
        "sub": usuario,
        "iat": int(time.time()),
        "exp": int(time.time()) + TOKEN_TTL_SECONDS,
        "jti": secrets.token_hex(8),
    }
    payload_bytes = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    payload_b64 = base64.urlsafe_b64encode(payload_bytes).decode("utf-8").rstrip("=")
    assinatura = hmac.new(
        AUTH_SECRET.encode("utf-8"),
        payload_b64.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"{payload_b64}.{assinatura}"


def _validar_token_sessao(token: str) -> Optional[dict]:
    if not token or "." not in token:
        return None
    try:
        payload_b64, assinatura_recebida = token.split(".", 1)
        assinatura_esperada = hmac.new(
            AUTH_SECRET.encode("utf-8"),
            payload_b64.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(assinatura_recebida, assinatura_esperada):
            return None

        padding = "=" * (-len(payload_b64) % 4)
        payload_json = base64.urlsafe_b64decode(payload_b64 + padding).decode("utf-8")
        dados = json.loads(payload_json)
        if int(dados.get("exp", 0)) < int(time.time()):
            return None
        return dados
    except Exception:
        return None


def verificar_admin_autenticado(
    authorization: Optional[str] = Header(default=None),
    token: Optional[str] = Query(default=None),
) -> str:
    token_extraido = None
    if authorization and authorization.lower().startswith("bearer "):
        token_extraido = authorization[7:].strip()
    elif token:
        token_extraido = token.strip()

    dados = _validar_token_sessao(token_extraido or "")
    if not dados or not dados.get("sub"):
        raise HTTPException(
            status_code=401,
            detail="Acesso restrito. Autentique-se para acessar os recursos administrativos.",
        )
    return str(dados["sub"])


# Cria as tabelas no PostgreSQL automaticamente se ainda não existirem
try:
    Base.metadata.create_all(bind=engine)
except Exception as e:
    print(f"[Aviso] Banco PostgreSQL ainda não acessível na inicialização: {e}")


def garantir_tabela_emprestimos() -> None:
    try:
        Base.metadata.create_all(bind=engine)
        with engine.begin() as conn:
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS emprestimos (
                        id SERIAL PRIMARY KEY,
                        livro_id INTEGER NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
                        exemplar_id INTEGER REFERENCES exemplares(id) ON DELETE SET NULL,
                        nome_leitor VARCHAR(180) NOT NULL,
                        cpf VARCHAR(30) NOT NULL,
                        endereco VARCHAR(255) NOT NULL,
                        numero_contato VARCHAR(50) NOT NULL,
                        email VARCHAR(150) NOT NULL,
                        prazo_dias INTEGER DEFAULT 7,
                        data_emprestimo TIMESTAMP DEFAULT NOW(),
                        data_prevista_devolucao TIMESTAMP NOT NULL,
                        data_devolucao_real TIMESTAMP NULL,
                        status VARCHAR(20) DEFAULT 'EMPRESTADO'
                    )
                    """
                )
            )
            conn.execute(
                text("ALTER TABLE emprestimos ADD COLUMN IF NOT EXISTS prazo_dias INTEGER DEFAULT 7")
            )
    except Exception as e:
        print(f"[Aviso] Garantia da tabela emprestimos: {e}")


def garantir_esquema_atualizado() -> None:
    try:
        with engine.begin() as conn:
            conn.execute(
                text("ALTER TABLE obras ADD COLUMN IF NOT EXISTS assuntos JSONB DEFAULT '[]'::jsonb")
            )
            conn.execute(
                text("ALTER TABLE obras ADD COLUMN IF NOT EXISTS local_publicacao VARCHAR(120)")
            )
            conn.execute(
                text("ALTER TABLE obras ADD COLUMN IF NOT EXISTS dimensoes VARCHAR(60)")
            )
    except Exception as e:
        print(f"[Aviso] Migração automática de colunas de obras: {e}")

    garantir_tabela_emprestimos()

    # Normaliza eventuais tags em inglês já salvas anteriormente no banco para Português e garante mapa 5 estantes
    try:
        db = SessionLocal()
        try:
            garantir_mapa_padrao(db)
            obras = db.query(Obra).all()
            alterou = False
            for obra in obras:
                if isinstance(obra.assuntos, list) and obra.assuntos:
                    traduzidos = traduzir_assuntos_para_portugues(obra.assuntos, limite=25)
                    if traduzidos != obra.assuntos:
                        obra.assuntos = traduzidos
                        alterou = True
            if alterou:
                db.commit()
        finally:
            db.close()
    except Exception as e:
        print(f"[Aviso] Normalização inicial do banco: {e}")


garantir_esquema_atualizado()

app = FastAPI(title="Aracê - Sistema de Gestão de Acervo Bibliográfico")

# Libera o acesso para o frontend React (porta 5173)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs(PASTA_CAPAS, exist_ok=True)
app.mount(
    "/static",
    StaticFiles(directory=os.path.join(os.path.dirname(__file__), "static")),
    name="static",
)


def _serializar_obra(obra: Obra) -> dict:
    exemplares_ordenados = sorted(obra.exemplares or [], key=lambda ex: ex.numero_exemplar)
    disponiveis = sum(1 for ex in exemplares_ordenados if ex.status == "DISPONIVEL")
    autor_exibicao = (
        f"{obra.autor_nome} {obra.autor_sobrenome}".strip()
        if obra.autor_nome
        else obra.autor_sobrenome
    )
    autor_abnt = f"{obra.autor_sobrenome}, {obra.autor_nome}".strip(", ")
    numero_chamada_completo = " ".join(
        p for p in [obra.cdd, obra.cutter, str(obra.ano_publicacao) if obra.ano_publicacao else ""] if p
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
        "local_publicacao": obra.local_publicacao,
        "ano_publicacao": obra.ano_publicacao,
        "edicao": obra.edicao,
        "paginas": obra.paginas,
        "dimensoes": obra.dimensoes,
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


def _serializar_regra_svg(regra: RegraEstanteSvg) -> dict:
    return {
        "id": regra.id,
        "svg_element_id": regra.svg_element_id,
        "nome_estante": regra.nome_estante or "",
        "cdd_inicio": regra.cdd_inicio or "",
        "cdd_fim": regra.cdd_fim or "",
        "cdds_especificos": regra.cdds_especificos if isinstance(regra.cdds_especificos, list) else [],
        "descricao": regra.descricao or "",
    }


def _coletar_opcoes_filtros(db: Session) -> dict:
    """Coleta dinamicamente os valores distintos do catálogo para popular a Sidebar da Página de Busca."""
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
    anos = []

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
        "assuntos": sorted(assuntos_set, key=lambda x: x.lower()),
        "ano_min": min(anos) if anos else None,
        "ano_max": max(anos) if anos else None,
    }


def _aplicar_busca_unificada(query, termo: str):
    return aplicar_busca_unificada(query, termo)


def _gerar_proximo_base_tombo(db: Session) -> int:
    ultimo_id = db.query(func.max(Exemplar.id)).scalar() or 0
    codigos = [r[0] for r in db.query(Exemplar.codigo_tombo).all() if r[0]]
    maior_num = ultimo_id
    for cod in codigos:
        digitos = "".join(c for c in cod if c.isdigit())
        if digitos.isdigit():
            maior_num = max(maior_num, int(digitos))
    return maior_num


# ==============================================================================
# ROTAS DE AUTENTICAÇÃO ADMINISTRATIVA (/api/auth)
# ==============================================================================

@app.post("/api/auth/login")
def autenticar_usuario(credenciais: LoginRequestSchema):
    usuario_informado = credenciais.usuario.strip()
    senha_informada = credenciais.senha

    usuario_ok = hmac.compare_digest(usuario_informado, ADMIN_USER)
    senha_ok = hmac.compare_digest(senha_informada, ADMIN_PASS)

    if not (usuario_ok and senha_ok):
        raise HTTPException(
            status_code=401,
            detail="Usuário ou senha inválidos.",
        )

    token = _gerar_token_sessao(usuario_informado)
    return {
        "autenticado": True,
        "usuario": usuario_informado,
        "token": token,
    }


@app.get("/api/auth/me")
def verificar_sessao_atual(usuario: str = Depends(verificar_admin_autenticado)):
    return {
        "autenticado": True,
        "usuario": usuario,
    }


@app.post("/api/auth/logout")
def encerrar_sessao():
    return {"mensagem": "Sessão encerrada com sucesso."}


# ==============================================================================
# ROTAS PÚBLICAS DE CONSULTA, DESTAQUES E BUSCA COM FILTROS/PAGINAÇÃO
# ==============================================================================

@app.get("/api/obras/destaques")
def listar_destaques(limite: int = Query(default=7, ge=1, le=24), db: Session = Depends(get_db)):
    """Retorna os 7 últimos livros cadastrados para o Componente de Destaques."""
    obras = (
        db.query(Obra)
        .options(joinedload(Obra.exemplares))
        .order_by(Obra.criado_em.desc(), Obra.id.desc())
        .limit(limite)
        .all()
    )
    return [_serializar_obra(o) for o in obras]


@app.get("/api/obras/filtros")
def obter_filtros_catalogo(db: Session = Depends(get_db)):
    return _coletar_opcoes_filtros(db)


@app.get("/api/obras/busca")
def buscar_obras_global(
    q: str = Query(default="", description="Termo de busca unificada"),
    tipo_acervo: str = Query(default="", description="Filtro por tipo de obra"),
    ano_min: Optional[int] = Query(default=None, description="Ano inicial de publicação"),
    ano_max: Optional[int] = Query(default=None, description="Ano final de publicação"),
    idioma: str = Query(default="", description="Filtro por idioma"),
    autor: str = Query(default="", description="Filtro por autor"),
    assunto: str = Query(default="", description="Filtro por tag de assunto"),
    ordenacao: str = Query(
        default="titulo_asc",
        description="titulo_asc | ano_desc | ano_asc | tipo_asc | idioma_asc | recentes",
    ),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    """
    Busca global unificada com filtros dinâmicos, ordenação e paginação (20 por página).
    """
    base_q = _aplicar_busca_unificada(db.query(Obra), q)

    if tipo_acervo.strip():
        base_q = base_q.filter(Obra.tipo_acervo == tipo_acervo.strip())

    if ano_min is not None:
        base_q = base_q.filter(Obra.ano_publicacao >= ano_min)

    if ano_max is not None:
        base_q = base_q.filter(Obra.ano_publicacao <= ano_max)

    if idioma.strip():
        base_q = base_q.filter(sql_sem_acento(Obra.idioma) == remover_acentos(idioma.strip()))

    if autor.strip():
        padrao_autor = f"%{remover_acentos(autor.strip())}%"
        base_q = base_q.filter(
            or_(
                sql_sem_acento(func.concat(Obra.autor_sobrenome, ", ", Obra.autor_nome)).like(padrao_autor),
                sql_sem_acento(func.concat(Obra.autor_nome, " ", Obra.autor_sobrenome)).like(padrao_autor),
                sql_sem_acento(Obra.autor_sobrenome).like(padrao_autor),
                sql_sem_acento(Obra.autor_nome).like(padrao_autor),
            )
        )

    if assunto.strip():
        assunto_norm = remover_acentos(assunto.strip())
        trad_assuntos = traduzir_assuntos_para_portugues([assunto.strip()], limite=3)
        conds_assunto = [sql_sem_acento(cast(Obra.assuntos, String)).like(f"%{assunto_norm}%")]
        for ta in trad_assuntos:
            ta_norm = remover_acentos(ta)
            if ta_norm and ta_norm != assunto_norm:
                conds_assunto.append(sql_sem_acento(cast(Obra.assuntos, String)).like(f"%{ta_norm}%"))
        base_q = base_q.filter(or_(*conds_assunto))

    total = base_q.count()

    # Ordenação configurável
    if ordenacao == "titulo_asc":
        base_q = base_q.order_by(func.lower(Obra.titulo).asc(), Obra.id.asc())
    elif ordenacao == "ano_desc":
        base_q = base_q.order_by(Obra.ano_publicacao.desc().nulls_last(), Obra.id.desc())
    elif ordenacao == "ano_asc":
        base_q = base_q.order_by(Obra.ano_publicacao.asc().nulls_last(), Obra.id.asc())
    elif ordenacao == "tipo_asc":
        base_q = base_q.order_by(Obra.tipo_acervo.asc(), func.lower(Obra.titulo).asc())
    elif ordenacao == "idioma_asc":
        base_q = base_q.order_by(func.lower(Obra.idioma).asc(), func.lower(Obra.titulo).asc())
    else:
        base_q = base_q.order_by(Obra.criado_em.desc(), Obra.id.desc())

    ids_pagina = [row[0] for row in base_q.with_entities(Obra.id).offset(offset).limit(limit).all()]

    resultados_serializados = []
    if ids_pagina:
        obras_carregadas = (
            db.query(Obra)
            .options(joinedload(Obra.exemplares))
            .filter(Obra.id.in_(ids_pagina))
            .all()
        )
        mapa_obras = {o.id: o for o in obras_carregadas}
        resultados_serializados = [
            _serializar_obra(mapa_obras[oid]) for oid in ids_pagina if oid in mapa_obras
        ]

    pagina_atual = (offset // limit) + 1
    total_paginas = max(1, (total + limit - 1) // limit)

    return {
        "termo": q.strip(),
        "total": total,
        "limit": limit,
        "offset": offset,
        "pagina": pagina_atual,
        "total_paginas": total_paginas,
        "resultados": resultados_serializados,
        "filtros_disponiveis": _coletar_opcoes_filtros(db),
    }


# ==============================================================================
# ROTAS DO PAINEL ADMINISTRATIVO AVANÇADO (PROTEGIDAS POR AUTENTICAÇÃO)
# ==============================================================================

@app.get("/api/admin/obras")
def listar_obras_admin(
    q: str = Query(default=""),
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Listagem completa do acervo para a tabela do Painel Administrativo com busca rápida."""
    query = _aplicar_busca_unificada(db.query(Obra), q)
    ids = [r[0] for r in query.order_by(Obra.id.desc()).with_entities(Obra.id).all()]
    if not ids:
        return []
    obras = (
        db.query(Obra)
        .options(joinedload(Obra.exemplares))
        .filter(Obra.id.in_(ids))
        .all()
    )
    mapa = {o.id: o for o in obras}
    return [_serializar_obra(mapa[i]) for i in ids if i in mapa]


@app.post("/api/obras/bulk")
def executar_acao_em_massa(
    payload: BulkActionSchema,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Executa ações em massa sobre múltiplos livros selecionados na tabela Admin."""
    obras = db.query(Obra).filter(Obra.id.in_(payload.obra_ids)).all()
    if not obras:
        raise HTTPException(status_code=404, detail="Nenhuma obra encontrada para os IDs selecionados.")

    acao = payload.acao.strip().lower()
    valor = (payload.valor or "").strip()
    afetadas = len(obras)

    if acao == "excluir":
        for obra in obras:
            db.delete(obra)
        db.commit()
        return {"mensagem": f"{afetadas} obra(s) excluída(s) com sucesso.", "afetadas": afetadas}

    if acao == "alterar_tipo":
        if valor not in {"livro", "periodico", "quadrinho"}:
            raise HTTPException(status_code=400, detail="Tipo de obra inválido. Use livro, periodico ou quadrinho.")
        for obra in obras:
            obra.tipo_acervo = valor
            if valor == "quadrinho":
                obra.cdd = "741.5"
        db.commit()
        return {"mensagem": f"Tipo alterado para '{valor}' em {afetadas} obra(s).", "afetadas": afetadas}

    if acao == "adicionar_assunto":
        if not valor:
            raise HTTPException(status_code=400, detail="Informe a tag de assunto a ser adicionada.")
        tags_traduzidas = traduzir_assuntos_para_portugues([valor], limite=5)
        tag_final = tags_traduzidas[0] if tags_traduzidas else valor
        for obra in obras:
            atuais = list(obra.assuntos) if isinstance(obra.assuntos, list) else []
            if not any(a.lower() == tag_final.lower() for a in atuais):
                atuais.append(tag_final)
                obra.assuntos = atuais
        db.commit()
        return {"mensagem": f"Assunto '{tag_final}' adicionado em {afetadas} obra(s).", "afetadas": afetadas}

    if acao == "remover_assunto":
        if not valor:
            raise HTTPException(status_code=400, detail="Informe a tag de assunto a ser removida.")
        for obra in obras:
            atuais = list(obra.assuntos) if isinstance(obra.assuntos, list) else []
            novos = [a for a in atuais if a.lower() != valor.lower()]
            obra.assuntos = novos
        db.commit()
        return {"mensagem": f"Assunto '{valor}' removido de {afetadas} obra(s).", "afetadas": afetadas}

    raise HTTPException(status_code=400, detail="Ação em massa desconhecida.")


@app.get("/api/admin/exportar")
def exportar_catalogo(
    formato: str = Query(default="csv", description="csv ou json"),
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Exporta todo o catálogo atual da biblioteca em formato CSV ou JSON."""
    obras = (
        db.query(Obra)
        .options(joinedload(Obra.exemplares))
        .order_by(Obra.id.asc())
        .all()
    )
    serializadas = [_serializar_obra(o) for o in obras]

    fmt = formato.strip().lower()
    if fmt == "json":
        conteudo_json = json.dumps(serializadas, ensure_ascii=False, indent=2)
        return Response(
            content=conteudo_json,
            media_type="application/json; charset=utf-8",
            headers={"Content-Disposition": 'attachment; filename="catalogo_arace.json"'},
        )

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
    for item in serializadas:
        tombos_str = ", ".join(f"{ex['codigo_tombo']} ({ex['status']})" for ex in item["exemplares"])
        assuntos_str = ", ".join(item["assuntos"])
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

    csv_bytes = buffer.getvalue().encode("utf-8-sig")
    return Response(
        content=csv_bytes,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="catalogo_arace.csv"'},
    )


# ==============================================================================
# ROTAS DO MAPEAMENTO DE SVG DA BIBLIOTECA (/api/mapa)
# ==============================================================================

@app.get("/api/mapa")
def obter_mapa_biblioteca(db: Session = Depends(get_db)):
    """Retorna o XML do SVG salvo e todas as regras de localização CDD vinculadas aos IDs."""
    garantir_mapa_padrao(db)
    mapa = db.query(MapaBiblioteca).order_by(MapaBiblioteca.id.desc()).first()
    regras = db.query(RegraEstanteSvg).order_by(RegraEstanteSvg.svg_element_id.asc()).all()
    return {
        "possui_mapa": mapa is not None,
        "nome": mapa.nome if mapa else "",
        "svg_xml": mapa.svg_xml if mapa else "",
        "atualizado_em": mapa.atualizado_em.isoformat() if (mapa and mapa.atualizado_em) else None,
        "regras": [_serializar_regra_svg(r) for r in regras],
    }


@app.post("/api/mapa/exemplo")
def carregar_planta_exemplo(
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Carrega a planta SVG padrão de 5 estantes e vincula automaticamente as 5 faixas de CDD."""
    mapa = aplicar_mapa_padrao_5_estantes(db)
    regras = db.query(RegraEstanteSvg).order_by(RegraEstanteSvg.svg_element_id.asc()).all()
    return {
        "mensagem": "Planta SVG de exemplo com 5 estantes e regras de CDD carregada com sucesso.",
        "possui_mapa": True,
        "nome": mapa.nome,
        "svg_xml": mapa.svg_xml,
        "atualizado_em": mapa.atualizado_em.isoformat() if mapa.atualizado_em else None,
        "regras": [_serializar_regra_svg(r) for r in regras],
    }


@app.put("/api/mapa")
def salvar_mapa_biblioteca(
    dados: MapaSvgSaveSchema,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Salva ou substitui o conteúdo XML do arquivo SVG da planta da biblioteca."""
    xml_limpo = dados.svg_xml.strip()
    if "<svg" not in xml_limpo.lower():
        raise HTTPException(status_code=400, detail="O conteúdo enviado não contém um documento <svg> válido.")

    existente = db.query(MapaBiblioteca).order_by(MapaBiblioteca.id.desc()).first()
    if existente:
        existente.nome = dados.nome.strip() or "Planta Principal da Biblioteca"
        existente.svg_xml = xml_limpo
    else:
        existente = MapaBiblioteca(
            nome=dados.nome.strip() or "Planta Principal da Biblioteca",
            svg_xml=xml_limpo,
        )
        db.add(existente)

    db.commit()
    db.refresh(existente)
    return {
        "mensagem": "Mapa SVG da biblioteca salvo com sucesso.",
        "nome": existente.nome,
        "atualizado_em": existente.atualizado_em.isoformat() if existente.atualizado_em else None,
    }


@app.post("/api/mapa/upload")
async def upload_arquivo_svg_mapa(
    arquivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Permite upload direto de um arquivo .svg e grava seu conteúdo XML no PostgreSQL."""
    conteudo = await arquivo.read()
    try:
        xml_texto = conteudo.decode("utf-8-sig").strip()
    except UnicodeDecodeError:
        xml_texto = conteudo.decode("latin-1").strip()

    if "<svg" not in xml_texto.lower():
        raise HTTPException(status_code=400, detail="Arquivo inválido. Envie um arquivo .svg válido.")

    nome_mapa = arquivo.filename or "Planta da Biblioteca"
    existente = db.query(MapaBiblioteca).order_by(MapaBiblioteca.id.desc()).first()
    if existente:
        existente.nome = nome_mapa
        existente.svg_xml = xml_texto
    else:
        existente = MapaBiblioteca(nome=nome_mapa, svg_xml=xml_texto)
        db.add(existente)

    db.commit()
    db.refresh(existente)
    return {
        "mensagem": "Planta SVG carregada com sucesso.",
        "nome": existente.nome,
        "svg_xml": existente.svg_xml,
    }


@app.put("/api/mapa/regras/{svg_element_id}")
def salvar_regra_estante_svg(
    svg_element_id: str,
    dados: RegraEstanteSvgSchema,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Vincula um id de elemento do SVG a um intervalo de CDD ou lista de CDDs específicos."""
    el_id = svg_element_id.strip()
    if not el_id:
        raise HTTPException(status_code=400, detail="ID do elemento SVG é obrigatório.")

    ini = (dados.cdd_inicio or "").strip() or None
    fim = (dados.cdd_fim or "").strip() or None
    especificos = dados.cdds_especificos or []

    if not ini and not fim and not especificos:
        raise HTTPException(
            status_code=400,
            detail="Informe um intervalo de CDD (início/fim) ou ao menos um CDD específico.",
        )

    regra = db.query(RegraEstanteSvg).filter(RegraEstanteSvg.svg_element_id == el_id).first()
    if regra:
        regra.nome_estante = (dados.nome_estante or "").strip() or None
        regra.cdd_inicio = ini
        regra.cdd_fim = fim
        regra.cdds_especificos = especificos
        regra.descricao = (dados.descricao or "").strip() or None
    else:
        regra = RegraEstanteSvg(
            svg_element_id=el_id,
            nome_estante=(dados.nome_estante or "").strip() or None,
            cdd_inicio=ini,
            cdd_fim=fim,
            cdds_especificos=especificos,
            descricao=(dados.descricao or "").strip() or None,
        )
        db.add(regra)

    db.commit()
    db.refresh(regra)
    return _serializar_regra_svg(regra)


@app.delete("/api/mapa/regras/{svg_element_id}")
def remover_regra_estante_svg(
    svg_element_id: str,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    regra = db.query(RegraEstanteSvg).filter(RegraEstanteSvg.svg_element_id == svg_element_id.strip()).first()
    if not regra:
        raise HTTPException(status_code=404, detail="Regra não encontrada para este elemento do SVG.")
    db.delete(regra)
    db.commit()
    return {"mensagem": f"Mapeamento removido do elemento '{svg_element_id}'."}


# ==============================================================================
# ROTAS CRUD DE OBRAS INDIVIDUAIS E EXEMPLARES FÍSICOS
# ==============================================================================

@app.get("/api/obras/{obra_id}")
def obter_detalhes_obra(obra_id: int, db: Session = Depends(get_db)):
    """Retorna todos os metadados, localização (CDD/Cutter), assuntos e exemplares de uma obra."""
    obra = (
        db.query(Obra)
        .options(joinedload(Obra.exemplares))
        .filter(Obra.id == obra_id)
        .first()
    )
    if not obra:
        raise HTTPException(status_code=404, detail="Obra não encontrada no acervo.")
    return _serializar_obra(obra)


@app.put("/api/obras/{obra_id}")
def atualizar_obra(
    obra_id: int,
    dados: ObraUpdateSchema,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Edita todos os metadados de uma obra existente."""
    obra = (
        db.query(Obra)
        .options(joinedload(Obra.exemplares))
        .filter(Obra.id == obra_id)
        .first()
    )
    if not obra:
        raise HTTPException(status_code=404, detail="Obra não encontrada.")

    isbn_limpo = (dados.isbn_issn or "").strip() or None
    if isbn_limpo:
        conflito = (
            db.query(Obra)
            .filter(Obra.isbn_issn == isbn_limpo, Obra.id != obra_id)
            .first()
        )
        if conflito:
            raise HTTPException(
                status_code=409,
                detail=f"O ISBN '{isbn_limpo}' já pertence à obra '{conflito.titulo}' (ID #{conflito.id}).",
            )

    sobrenome_limpo, nome_limpo = separar_nome_autor(dados.autor_sobrenome, dados.autor_nome or "")
    cdd_final = (dados.cdd_manual or "").strip() or calcular_cdd_automatico(
        dados.tipo_acervo,
        dados.categoria_principal,
        dados.genero_literario,
        dados.origem_autor,
        dados.publico_alvo,
        dados.subdivisao_literaria,
    )
    cutter_final = (dados.cutter_manual or "").strip() or calcular_cutter_automatico(
        sobrenome_limpo,
        dados.titulo,
        dados.tipo_acervo,
        nome_limpo,
    )

    obra.tipo_acervo = dados.tipo_acervo
    obra.isbn_issn = isbn_limpo
    obra.titulo = dados.titulo.strip()
    obra.subtitulo = (dados.subtitulo or "").strip() or None
    obra.autor_sobrenome = sobrenome_limpo
    obra.autor_nome = nome_limpo
    obra.editora = (dados.editora or "").strip() or None
    obra.local_publicacao = (dados.local_publicacao or "").strip() or None
    obra.ano_publicacao = dados.ano_publicacao
    obra.edicao = (dados.edicao or "").strip() or None
    obra.paginas = dados.paginas
    obra.dimensoes = (dados.dimensoes or "").strip() or None
    obra.idioma = (dados.idioma or "Português").strip()
    obra.capa_url = (dados.capa_url or "").strip() or None
    obra.cdd = cdd_final
    obra.cutter = cutter_final
    obra.colecao = (dados.colecao or "Acervo Geral").strip()
    obra.assuntos = dados.assuntos
    if dados.marc21_extras:
        obra.marc21_extras = dados.marc21_extras

    db.commit()
    db.refresh(obra)
    return {
        "mensagem": "Obra atualizada com sucesso.",
        "obra_id": obra.id,
        "etiqueta_chamada": f"{obra.cdd} {obra.cutter}",
        "obra": _serializar_obra(obra),
    }


@app.delete("/api/obras/{obra_id}")
def excluir_obra(
    obra_id: int,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Exclui uma obra e todos os seus exemplares físicos vinculados."""
    obra = db.query(Obra).filter(Obra.id == obra_id).first()
    if not obra:
        raise HTTPException(status_code=404, detail="Obra não encontrada.")
    titulo_removido = obra.titulo
    db.delete(obra)
    db.commit()
    return {"mensagem": f"Obra '{titulo_removido}' excluída com sucesso."}


@app.post("/api/obras/{obra_id}/exemplares", status_code=201)
def adicionar_exemplares_obra(
    obra_id: int,
    payload: AdicionarExemplaresSchema,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Adiciona novos exemplares físicos sequenciais a um livro existente."""
    obra = (
        db.query(Obra)
        .options(joinedload(Obra.exemplares))
        .filter(Obra.id == obra_id)
        .first()
    )
    if not obra:
        raise HTTPException(status_code=404, detail="Obra não encontrada.")

    maior_num_ex = max((ex.numero_exemplar for ex in obra.exemplares), default=0)
    base_tombo = _gerar_proximo_base_tombo(db)

    novos = []
    for i in range(1, payload.quantidade + 1):
        novo_tombo = f"TOMBO-{(base_tombo + i):05d}"
        ex = Exemplar(
            obra_id=obra.id,
            codigo_tombo=novo_tombo,
            numero_exemplar=maior_num_ex + i,
            status="DISPONIVEL",
        )
        db.add(ex)
        novos.append(novo_tombo)

    db.commit()
    db.refresh(obra)
    return {
        "mensagem": f"{payload.quantidade} exemplar(es) adicionado(s).",
        "tombos_gerados": novos,
        "obra": _serializar_obra(obra),
    }


@app.patch("/api/exemplares/{exemplar_id}/status")
def atualizar_status_exemplar(
    exemplar_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Atualiza o status de circulação de um exemplar físico (DISPONIVEL, EMPRESTADO, MANUTENCAO)."""
    novo_status = str(payload.get("status", "")).upper().strip()
    if novo_status not in {"DISPONIVEL", "EMPRESTADO", "MANUTENCAO"}:
        raise HTTPException(status_code=400, detail="Status inválido. Use DISPONIVEL, EMPRESTADO ou MANUTENCAO.")
    exemplar = db.query(Exemplar).filter(Exemplar.id == exemplar_id).first()
    if not exemplar:
        raise HTTPException(status_code=404, detail="Exemplar não encontrado.")
    exemplar.status = novo_status
    db.commit()
    db.refresh(exemplar)
    return {
        "id": exemplar.id,
        "codigo_tombo": exemplar.codigo_tombo,
        "numero_exemplar": exemplar.numero_exemplar,
        "status": exemplar.status,
    }


@app.delete("/api/exemplares/{exemplar_id}")
def excluir_exemplar_fisico(
    exemplar_id: int,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Remove um exemplar físico específico pelo ID."""
    exemplar = db.query(Exemplar).filter(Exemplar.id == exemplar_id).first()
    if not exemplar:
        raise HTTPException(status_code=404, detail="Exemplar não encontrado.")
    tombo = exemplar.codigo_tombo
    db.delete(exemplar)
    db.commit()
    return {"mensagem": f"Exemplar {tombo} removido com sucesso."}


# ==============================================================================
# FETCH DE ISBN EM CASCATA, UPLOAD WEBP, CADASTRO E PREVIEW DE CLASSIFICAÇÃO
# ==============================================================================

@app.get("/api/isbn/{isbn}")
async def buscar_metadados_isbn(
    isbn: str,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    isbn_limpo = "".join(c for c in isbn if c.isdigit() or c.upper() == "X")

    existente = db.query(Obra).filter(Obra.isbn_issn == isbn_limpo).first()
    if existente:
        assuntos_existentes = (
            traduzir_assuntos_para_portugues(existente.assuntos, limite=15)
            if isinstance(existente.assuntos, list)
            else []
        )
        return {
            "ja_cadastrado": True,
            "obra_id": existente.id,
            "fonte": "Acervo Local",
            "titulo": existente.titulo,
            "subtitulo": existente.subtitulo,
            "autor_sobrenome": existente.autor_sobrenome,
            "autor_nome": existente.autor_nome,
            "editora": existente.editora,
            "ano_publicacao": existente.ano_publicacao,
            "paginas": existente.paginas,
            "capa_url": existente.capa_url,
            "cdd_oficial": existente.cdd,
            "cdd_sugerido": existente.cdd,
            "cutter_sugerido": existente.cutter,
            "publico_alvo": "infantil" if existente.cdd == "028.5" else "adulto",
            "assuntos_detectados": assuntos_existentes,
        }

    dados = await consultar_isbn_em_cascata(isbn_limpo)
    catalogo_local = db.query(CatalogoIsbnLocal).filter(CatalogoIsbnLocal.isbn == isbn_limpo).first()

    if dados:
        if catalogo_local:
            if not dados.get("autor_sobrenome") and catalogo_local.autor_completo and catalogo_local.autor_completo != "DESCONHECIDO":
                sob, nom = separar_nome_autor(catalogo_local.autor_completo)
                dados["autor_sobrenome"] = sob
                dados["autor_nome"] = nom
            if not dados.get("subtitulo") and catalogo_local.subtitulo:
                dados["subtitulo"] = catalogo_local.subtitulo
            if not dados.get("editora") and catalogo_local.editora:
                dados["editora"] = catalogo_local.editora
            if not dados.get("ano_publicacao") and catalogo_local.ano:
                dados["ano_publicacao"] = catalogo_local.ano
            if not dados.get("paginas") and catalogo_local.paginas:
                dados["paginas"] = catalogo_local.paginas

        try:
            autor_completo = f"{dados.get('autor_sobrenome', '')}, {dados.get('autor_nome', '')}".strip(", ") or "DESCONHECIDO"
            novo_cache = CatalogoIsbnLocal(
                isbn=isbn_limpo,
                titulo=dados["titulo"],
                subtitulo=dados.get("subtitulo") or None,
                autor_completo=autor_completo,
                editora=dados.get("editora") or None,
                ano=dados.get("ano_publicacao"),
                paginas=dados.get("paginas"),
            )
            db.merge(novo_cache)
            db.commit()
        except Exception:
            db.rollback()

        return {"ja_cadastrado": False, **dados}

    if catalogo_local:
        sobrenome, nome = separar_nome_autor(catalogo_local.autor_completo)
        origem_padrao = "brasileira" if isbn_limpo.startswith(("97885", "97865", "85")) else "outras"
        cdd_sugerido = calcular_cdd_automatico("livro", "literatura", "romance_ficcao", origem_padrao, "adulto")
        cutter_sugerido = calcular_cutter_automatico(sobrenome, catalogo_local.titulo, "livro", nome)
        caminho_capa_local = f"/static/capas/{isbn_limpo}.webp"
        capa_local = caminho_capa_local if os.path.exists(os.path.join(PASTA_CAPAS, f"{isbn_limpo}.webp")) else None
        return {
            "ja_cadastrado": False,
            "fonte": "Catálogo Local",
            "titulo": catalogo_local.titulo,
            "subtitulo": catalogo_local.subtitulo,
            "autor_sobrenome": sobrenome,
            "autor_nome": nome,
            "editora": catalogo_local.editora,
            "ano_publicacao": catalogo_local.ano,
            "paginas": catalogo_local.paginas,
            "capa_url": capa_local,
            "categoria_principal": "literatura",
            "genero_literario": "romance_ficcao",
            "origem_autor": origem_padrao,
            "publico_alvo": "adulto",
            "cdd_sugerido": cdd_sugerido,
            "cutter_sugerido": cutter_sugerido,
            "assuntos_detectados": [],
        }

    raise HTTPException(
        status_code=404,
        detail="ISBN não encontrado nas bases consultadas. Preencha os dados manualmente.",
    )


@app.post("/api/upload-capa")
async def upload_capa_manual(
    arquivo: UploadFile = File(...),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Converte a imagem enviada para WebP otimizado e retorna a URL relativa."""
    try:
        conteudo = await arquivo.read()
        img = Image.open(io.BytesIO(conteudo))
        if img.mode in ("RGBA", "P", "CMYK"):
            img = img.convert("RGB")

        if img.width > 400:
            proporcao = 400 / float(img.width)
            img = img.resize((400, int(img.height * proporcao)), Image.Resampling.LANCZOS)

        import uuid
        nome_arquivo = f"manual_{uuid.uuid4().hex[:10]}.webp"
        caminho_completo = os.path.join(PASTA_CAPAS, nome_arquivo)
        img.save(caminho_completo, format="WEBP", quality=80, method=6, optimize=True)

        return {"capa_url": f"/static/capas/{nome_arquivo}"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Imagem inválida: {e}")


@app.post("/api/obras", status_code=201)
def cadastrar_obra(
    dados: ObraCreateSchema,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    if dados.isbn_issn:
        existente = db.query(Obra).filter(Obra.isbn_issn == dados.isbn_issn).first()
        if existente:
            raise HTTPException(
                status_code=409,
                detail=f"Este ISBN já está registrado como '{existente.titulo}' (ID {existente.id}). Adicione apenas um novo exemplar.",
            )

    sobrenome_limpo, nome_limpo = separar_nome_autor(
        dados.autor_sobrenome,
        dados.autor_nome or "",
    )

    cdd_final = dados.cdd_manual or calcular_cdd_automatico(
        dados.tipo_acervo,
        dados.categoria_principal,
        dados.genero_literario,
        dados.origem_autor,
        dados.publico_alvo,
        dados.subdivisao_literaria,
    )
    cutter_final = dados.cutter_manual or calcular_cutter_automatico(
        sobrenome_limpo,
        dados.titulo,
        dados.tipo_acervo,
        nome_limpo,
    )

    nova_obra = Obra(
        tipo_acervo=dados.tipo_acervo,
        isbn_issn=dados.isbn_issn,
        titulo=dados.titulo,
        subtitulo=dados.subtitulo,
        autor_sobrenome=sobrenome_limpo,
        autor_nome=nome_limpo,
        editora=dados.editora,
        local_publicacao=(dados.local_publicacao or "").strip() or None,
        ano_publicacao=dados.ano_publicacao,
        edicao=dados.edicao,
        paginas=dados.paginas,
        dimensoes=(dados.dimensoes or "").strip() or None,
        idioma=dados.idioma,
        capa_url=dados.capa_url,
        cdd=cdd_final,
        cutter=cutter_final,
        colecao=dados.colecao,
        assuntos=dados.assuntos,
        marc21_extras=dados.marc21_extras,
    )
    db.add(nova_obra)
    db.flush()

    base_tombo = _gerar_proximo_base_tombo(db)
    tombos_gerados = []

    for i in range(1, dados.quantidade_exemplares + 1):
        novo_tombo = f"TOMBO-{(base_tombo + i):05d}"
        exemplar = Exemplar(
            obra_id=nova_obra.id,
            codigo_tombo=novo_tombo,
            numero_exemplar=i,
            status="DISPONIVEL",
        )
        db.add(exemplar)
        tombos_gerados.append(novo_tombo)

    db.commit()
    db.refresh(nova_obra)

    return {
        "mensagem": "Obra e exemplares registrados com sucesso.",
        "obra_id": nova_obra.id,
        "autor_formatado": f"{nova_obra.autor_sobrenome}, {nova_obra.autor_nome}".strip(", "),
        "etiqueta_chamada": f"{nova_obra.cdd} {nova_obra.cutter}",
        "tombos_gerados": tombos_gerados,
    }


@app.get("/api/classificar-preview")
def preview_classificacao(
    titulo: str = "",
    autor_sobrenome: str = "",
    autor_nome: str = "",
    tipo_acervo: str = "livro",
    subdivisao_literaria: str = "",
    categoria_principal: str = "literatura",
    genero_literario: str = "romance_ficcao",
    origem_autor: str = "brasileira",
    publico_alvo: str = "adulto",
):
    cdd = calcular_cdd_automatico(
        tipo_acervo,
        categoria_principal,
        genero_literario,
        origem_autor,
        publico_alvo,
        subdivisao_literaria,
    )
    if titulo.strip() or autor_sobrenome.strip():
        cutter = calcular_cutter_automatico(autor_sobrenome, titulo, tipo_acervo, autor_nome)
    else:
        cutter = "---"
    return {
        "cdd_gerado": cdd,
        "cutter_gerado": cutter,
        "etiqueta_lombada": f"{cdd} {cutter}",
    }


# ==============================================================================
# IMPORTAÇÃO DE CSV EM LOTE E MODELO CSV (/api/admin/modelo-csv, /api/admin/importar-csv)
# ==============================================================================

@app.get("/api/admin/modelo-csv")
def baixar_modelo_csv(
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Fornece a planilha modelo (.csv) para importação de livros em lote."""
    buffer = io.StringIO()
    writer = csv.writer(buffer, delimiter=";")
    writer.writerow([
        "ISBN_ISSN",
        "Titulo",
        "Subtitulo",
        "Autor_Sobrenome",
        "Autor_Nome",
        "Editora",
        "Local_Publicacao",
        "Ano",
        "Edicao",
        "Paginas",
        "Dimensoes",
        "Idioma",
        "Tipo",
        "CDD",
        "Cutter",
        "Colecao",
        "Assuntos",
        "Quantidade_Exemplares",
    ])
    writer.writerow([
        "9788535914849",
        "Dom Casmurro",
        "",
        "ASSIS",
        "Machado de",
        "Companhia das Letras",
        "São Paulo, SP",
        "2016",
        "1ª Ed.",
        "400",
        "21 x 14 cm",
        "Português",
        "livro",
        "869.87",
        "A848d",
        "Acervo Geral",
        "Literatura Brasileira, Romance",
        "2",
    ])
    writer.writerow([
        "9788532530783",
        "Harry Potter e a Pedra Filosofal",
        "",
        "ROWLING",
        "J. K.",
        "Rocco",
        "Rio de Janeiro, RJ",
        "2017",
        "1ª Ed.",
        "208",
        "21 x 14 cm",
        "Português",
        "livro",
        "028.5",
        "R884h",
        "Acervo Geral",
        "Ficção Infantojuvenil, Fantasia, Magia",
        "3",
    ])
    csv_bytes = buffer.getvalue().encode("utf-8-sig")
    return Response(
        content=csv_bytes,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="modelo_importacao_arace.csv"'},
    )


@app.post("/api/admin/importar-csv")
async def importar_catalogo_csv(
    arquivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Importa livros em lote a partir de um arquivo CSV."""
    conteudo = await arquivo.read()
    if not conteudo:
        raise HTTPException(status_code=400, detail="O arquivo CSV enviado está vazio.")

    try:
        texto = conteudo.decode("utf-8-sig")
    except UnicodeDecodeError:
        texto = conteudo.decode("latin-1")

    primeira_linha = texto.splitlines()[0] if texto.splitlines() else ""
    delimitador = ";" if primeira_linha.count(";") >= primeira_linha.count(",") else ","
    leitor = csv.DictReader(io.StringIO(texto), delimiter=delimitador)

    importados = 0
    atualizados = 0
    erros = []
    base_tombo = _gerar_proximo_base_tombo(db)

    def _obter_campo(row: dict, *chaves: str) -> str:
        mapa_norm = {remover_acentos(k or "").replace(" ", "_"): (v or "").strip() for k, v in row.items() if k}
        for ch in chaves:
            ch_norm = remover_acentos(ch).replace(" ", "_")
            if ch_norm in mapa_norm and mapa_norm[ch_norm]:
                return mapa_norm[ch_norm]
        return ""

    for indice, linha in enumerate(leitor, start=2):
        try:
            titulo = _obter_campo(linha, "Titulo", "Title")
            if not titulo:
                continue

            isbn_raw = _obter_campo(linha, "ISBN_ISSN", "ISBN", "ISSN")
            isbn_limpo = "".join(c for c in isbn_raw if c.isdigit() or c.upper() == "X") or None

            autor_sob_raw = _obter_campo(linha, "Autor_Sobrenome", "Sobrenome", "Autor") or "DESCONHECIDO"
            autor_nom_raw = _obter_campo(linha, "Autor_Nome", "Nome_Autor", "Prenome")
            sob_limpo, nom_limpo = separar_nome_autor(autor_sob_raw, autor_nom_raw)

            tipo_raw = (_obter_campo(linha, "Tipo", "Tipo_Acervo") or "livro").lower()
            tipo_acervo = tipo_raw if tipo_raw in {"livro", "periodico", "quadrinho"} else "livro"

            editora = _obter_campo(linha, "Editora") or None
            local_pub = _obter_campo(linha, "Local_Publicacao", "Local", "Cidade") or None
            edicao = _obter_campo(linha, "Edicao") or "1ª Ed."
            dimensoes = _obter_campo(linha, "Dimensoes", "Dimensao", "Formato") or None
            idioma = _obter_campo(linha, "Idioma") or "Português"
            colecao = _obter_campo(linha, "Colecao") or "Acervo Geral"

            ano_str = _obter_campo(linha, "Ano", "Ano_Publicacao")
            ano_pub = int(ano_str) if ano_str.isdigit() else None

            pag_str = _obter_campo(linha, "Paginas", "Numero_Paginas")
            paginas = int(pag_str) if pag_str.isdigit() else None

            qtd_str = _obter_campo(linha, "Quantidade_Exemplares", "Exemplares", "Total_Exemplares", "Qtd")
            qtd_ex = max(1, min(50, int(qtd_str))) if qtd_str.isdigit() else 1

            assuntos_str = _obter_campo(linha, "Assuntos", "Tags", "Subjects")
            assuntos_lista = traduzir_assuntos_para_portugues(
                [p.strip() for p in assuntos_str.split(",") if p.strip()],
                limite=25,
            ) if assuntos_str else []

            cdd_informado = _obter_campo(linha, "CDD")
            cutter_informado = _obter_campo(linha, "Cutter")
            cdd_final = cdd_informado or calcular_cdd_automatico(
                tipo_acervo, "literatura", "romance_ficcao", "brasileira", "adulto", ""
            )
            cutter_final = cutter_informado or calcular_cutter_automatico(
                sob_limpo, titulo, tipo_acervo, nom_limpo
            )

            obra_existente = (
                db.query(Obra).filter(Obra.isbn_issn == isbn_limpo).first()
                if isbn_limpo
                else None
            )

            if obra_existente:
                obra_existente.titulo = titulo
                if _obter_campo(linha, "Subtitulo"):
                    obra_existente.subtitulo = _obter_campo(linha, "Subtitulo")
                obra_existente.autor_sobrenome = sob_limpo
                obra_existente.autor_nome = nom_limpo
                if editora:
                    obra_existente.editora = editora
                if local_pub:
                    obra_existente.local_publicacao = local_pub
                if ano_pub:
                    obra_existente.ano_publicacao = ano_pub
                if paginas:
                    obra_existente.paginas = paginas
                if dimensoes:
                    obra_existente.dimensoes = dimensoes
                if cdd_informado:
                    obra_existente.cdd = cdd_informado
                if cutter_informado:
                    obra_existente.cutter = cutter_informado
                if assuntos_lista:
                    obra_existente.assuntos = assuntos_lista
                atualizados += 1
            else:
                nova_obra = Obra(
                    tipo_acervo=tipo_acervo,
                    isbn_issn=isbn_limpo,
                    titulo=titulo,
                    subtitulo=_obter_campo(linha, "Subtitulo") or None,
                    autor_sobrenome=sob_limpo,
                    autor_nome=nom_limpo,
                    editora=editora,
                    local_publicacao=local_pub,
                    ano_publicacao=ano_pub,
                    edicao=edicao,
                    paginas=paginas,
                    dimensoes=dimensoes,
                    idioma=idioma,
                    cdd=cdd_final,
                    cutter=cutter_final,
                    colecao=colecao,
                    assuntos=assuntos_lista,
                    marc21_extras={},
                )
                db.add(nova_obra)
                db.flush()

                for i in range(1, qtd_ex + 1):
                    base_tombo += 1
                    db.add(
                        Exemplar(
                            obra_id=nova_obra.id,
                            codigo_tombo=f"TOMBO-{base_tombo:05d}",
                            numero_exemplar=i,
                            status="DISPONIVEL",
                        )
                    )
                importados += 1
        except Exception as exc:
            erros.append(f"Linha {indice}: {exc}")

    db.commit()
    return {
        "mensagem": f"Processamento concluído: {importados} obra(s) cadastrada(s), {atualizados} atualizada(s).",
        "importados": importados,
        "atualizados": atualizados,
        "erros": erros,
    }


# ==============================================================================
# MÓDULO DE EMPRÉSTIMO E DEVOLUÇÃO DE LIVROS (/api/emprestimos)
# ==============================================================================

def _serializar_emprestimo(emp: Emprestimo, agora: datetime) -> dict:
    status_atual = emp.status or "EMPRESTADO"
    if status_atual == "EMPRESTADO" and emp.data_prevista_devolucao and agora > emp.data_prevista_devolucao:
        status_atual = "ATRASADO"
    elif status_atual == "ATRASADO" and emp.data_prevista_devolucao and agora <= emp.data_prevista_devolucao:
        status_atual = "EMPRESTADO"

    prazo_calculado = getattr(emp, "prazo_dias", None)
    if not prazo_calculado and emp.data_emprestimo and emp.data_prevista_devolucao:
        diff_dias = (emp.data_prevista_devolucao.date() - emp.data_emprestimo.date()).days
        prazo_calculado = max(1, min(90, diff_dias))
    prazo_final = int(prazo_calculado or 7)

    obra = emp.obra
    exemplar = emp.exemplar
    return {
        "id": emp.id,
        "livro_id": emp.livro_id,
        "exemplar_id": emp.exemplar_id,
        "codigo_tombo": exemplar.codigo_tombo if exemplar else None,
        "livro_titulo": obra.titulo if obra else f"Obra #{emp.livro_id}",
        "livro_cdd": obra.cdd if obra else "",
        "livro_cutter": obra.cutter if obra else "",
        "nome_leitor": emp.nome_leitor,
        "cpf": emp.cpf,
        "endereco": emp.endereco,
        "numero_contato": emp.numero_contato,
        "email": emp.email,
        "prazo_dias": prazo_final,
        "data_emprestimo": emp.data_emprestimo.isoformat() if emp.data_emprestimo else None,
        "data_prevista_devolucao": emp.data_prevista_devolucao.isoformat() if emp.data_prevista_devolucao else None,
        "data_devolucao_real": emp.data_devolucao_real.isoformat() if emp.data_devolucao_real else None,
        "status": status_atual,
    }


@app.get("/api/emprestimos")
@app.get("/emprestimos")
def listar_emprestimos(
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Lista todos os empréstimos ativos e histórico, marcando automaticamente os atrasados."""
    agora = datetime.now()
    try:
        lista = (
            db.query(Emprestimo)
            .options(joinedload(Emprestimo.obra), joinedload(Emprestimo.exemplar))
            .order_by(Emprestimo.id.desc())
            .all()
        )
    except Exception:
        db.rollback()
        garantir_tabela_emprestimos()
        try:
            lista = (
                db.query(Emprestimo)
                .options(joinedload(Emprestimo.obra), joinedload(Emprestimo.exemplar))
                .order_by(Emprestimo.id.desc())
                .all()
            )
        except Exception:
            return []

    alterou = False
    for emp in lista:
        if emp.status == "EMPRESTADO" and emp.data_prevista_devolucao and agora > emp.data_prevista_devolucao:
            emp.status = "ATRASADO"
            alterou = True
        elif emp.status == "ATRASADO" and emp.data_prevista_devolucao and agora <= emp.data_prevista_devolucao:
            emp.status = "EMPRESTADO"
            alterou = True
    if alterou:
        try:
            db.commit()
        except Exception:
            db.rollback()

    return [_serializar_emprestimo(emp, agora) for emp in lista]


@app.post("/api/emprestimos", status_code=201)
@app.post("/emprestimos", status_code=201)
def registrar_emprestimo(
    dados: EmprestimoCreateSchema,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Registra um novo empréstimo com prazo configurável (padrão 7 dias) e reduz -1 exemplar disponível."""
    garantir_tabela_emprestimos()
    obra = (
        db.query(Obra)
        .options(joinedload(Obra.exemplares))
        .filter(Obra.id == dados.livro_id)
        .first()
    )
    if not obra:
        raise HTTPException(status_code=404, detail="Livro não encontrado no acervo.")

    exemplares_disponiveis = sorted(
        [ex for ex in (obra.exemplares or []) if ex.status == "DISPONIVEL"],
        key=lambda x: x.numero_exemplar,
    )
    if not exemplares_disponiveis:
        raise HTTPException(
            status_code=400,
            detail="Não há exemplares disponíveis para empréstimo desta obra no momento.",
        )

    exemplar_escolhido = exemplares_disponiveis[0]
    exemplar_escolhido.status = "EMPRESTADO"

    prazo = max(1, min(90, int(dados.prazo_dias or 7)))
    agora = datetime.now()
    prevista = agora + timedelta(days=prazo)

    novo_emp = Emprestimo(
        livro_id=obra.id,
        exemplar_id=exemplar_escolhido.id,
        nome_leitor=dados.nome_leitor,
        cpf=dados.cpf,
        endereco=dados.endereco,
        numero_contato=dados.numero_contato,
        email=dados.email,
        prazo_dias=prazo,
        data_emprestimo=agora,
        data_prevista_devolucao=prevista,
        status="EMPRESTADO",
    )
    db.add(novo_emp)
    db.commit()
    db.refresh(novo_emp)

    return {
        "mensagem": (
            f"Empréstimo registrado com sucesso ({exemplar_escolhido.codigo_tombo}) "
            f"por {prazo} dia(s). Devolução prevista para {prevista.strftime('%d/%m/%Y')}."
        ),
        "emprestimo": _serializar_emprestimo(novo_emp, agora),
    }


@app.put("/api/emprestimos/{emprestimo_id}")
@app.put("/emprestimos/{emprestimo_id}")
def atualizar_emprestimo(
    emprestimo_id: int,
    dados: EmprestimoUpdateSchema,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Atualiza os dados do leitor e o prazo em dias de um empréstimo registrado."""
    garantir_tabela_emprestimos()
    emp = (
        db.query(Emprestimo)
        .options(joinedload(Emprestimo.obra), joinedload(Emprestimo.exemplar))
        .filter(Emprestimo.id == emprestimo_id)
        .first()
    )
    if not emp:
        raise HTTPException(status_code=404, detail="Registro de empréstimo não encontrado.")

    agora = datetime.now()
    prazo = max(1, min(90, int(dados.prazo_dias or 7)))
    base_data = emp.data_emprestimo or agora
    nova_prevista = base_data + timedelta(days=prazo)

    emp.nome_leitor = dados.nome_leitor
    emp.cpf = dados.cpf
    emp.endereco = dados.endereco
    emp.numero_contato = dados.numero_contato
    emp.email = dados.email
    emp.prazo_dias = prazo
    emp.data_prevista_devolucao = nova_prevista

    if emp.status != "DEVOLVIDO":
        emp.status = "ATRASADO" if agora > nova_prevista else "EMPRESTADO"

    db.commit()
    db.refresh(emp)

    return {
        "mensagem": (
            f"Empréstimo #{emp.id} atualizado com sucesso. "
            f"Novo prazo: {prazo} dia(s) (devolução prevista para {nova_prevista.strftime('%d/%m/%Y')})."
        ),
        "emprestimo": _serializar_emprestimo(emp, agora),
    }


@app.post("/api/emprestimos/{emprestimo_id}/devolver")
@app.patch("/api/emprestimos/{emprestimo_id}/devolver")
@app.post("/emprestimos/{emprestimo_id}/devolver")
@app.patch("/emprestimos/{emprestimo_id}/devolver")
def registrar_devolucao_emprestimo(
    emprestimo_id: int,
    db: Session = Depends(get_db),
    _admin: str = Depends(verificar_admin_autenticado),
):
    """Registra a devolução do livro, salva data_devolucao_real e soma +1 aos exemplares disponíveis."""
    garantir_tabela_emprestimos()
    emp = (
        db.query(Emprestimo)
        .options(joinedload(Emprestimo.obra), joinedload(Emprestimo.exemplar))
        .filter(Emprestimo.id == emprestimo_id)
        .first()
    )
    if not emp:
        raise HTTPException(status_code=404, detail="Registro de empréstimo não encontrado.")

    agora = datetime.now()
    if emp.status == "DEVOLVIDO":
        return {
            "mensagem": "Este empréstimo já consta como devolvido.",
            "emprestimo": _serializar_emprestimo(emp, agora),
        }

    emp.status = "DEVOLVIDO"
    emp.data_devolucao_real = agora

    if emp.exemplar and emp.exemplar.status != "DISPONIVEL":
        emp.exemplar.status = "DISPONIVEL"
    else:
        ex_emprestado = (
            db.query(Exemplar)
            .filter(Exemplar.obra_id == emp.livro_id, Exemplar.status == "EMPRESTADO")
            .first()
        )
        if ex_emprestado:
            ex_emprestado.status = "DISPONIVEL"

    db.commit()
    db.refresh(emp)

    return {
        "mensagem": "Devolução registrada com sucesso. Exemplar reintegrado ao estoque disponível.",
        "emprestimo": _serializar_emprestimo(emp, agora),
    }

