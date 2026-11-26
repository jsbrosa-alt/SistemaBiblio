import re
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field, field_validator
from classificador import traduzir_assuntos_para_portugues

TipoAcervoLiteral = Literal["livro", "periodico", "quadrinho"]
PublicoAlvoLiteral = Literal["adulto", "infantil"]
StatusExemplarLiteral = Literal["DISPONIVEL", "EMPRESTADO", "MANUTENCAO"]
AcaoMassaLiteral = Literal["excluir", "alterar_tipo", "adicionar_assunto", "remover_assunto"]


def limpar_lista_strings(v: Any) -> List[str]:
    if not v:
        return []
    if isinstance(v, str):
        itens = [p.strip() for p in v.split(",") if p.strip()]
    elif isinstance(v, list):
        itens = [str(p).strip() for p in v if str(p).strip()]
    else:
        return []
    vistos: List[str] = []
    vistos_lower = set()
    for item in itens:
        chave = item.lower()
        if chave not in vistos_lower:
            vistos_lower.add(chave)
            vistos.append(item)
    return vistos


# ==============================================================================
# SCHEMAS DE ENTRADA (REQUEST PAYLOADS)
# ==============================================================================


class LoginRequestSchema(BaseModel):
    usuario: str = Field(..., min_length=1, max_length=100)
    senha: str = Field(..., min_length=1, max_length=200)


class ObraBaseSchema(BaseModel):
    subdivisao_literaria: Optional[str] = Field(
        default="",
        description="Dígito opcional de período/subtipo literário (ex: 7 para .87)",
    )
    tipo_acervo: TipoAcervoLiteral = "livro"
    isbn_issn: Optional[str] = Field(default=None, max_length=30)
    titulo: str = Field(..., min_length=1, max_length=255)
    subtitulo: Optional[str] = Field(default=None, max_length=255)
    autor_sobrenome: str = Field(..., min_length=1, max_length=150)
    autor_nome: Optional[str] = Field(default="", max_length=150)

    categoria_principal: str = Field(default="literatura", max_length=80)
    genero_literario: Optional[str] = Field(default="romance_ficcao", max_length=80)
    origem_autor: Optional[str] = Field(default="brasileira", max_length=80)
    publico_alvo: PublicoAlvoLiteral = Field(default="adulto")

    cdd_manual: Optional[str] = Field(default=None, max_length=20)
    cutter_manual: Optional[str] = Field(default=None, max_length=20)

    editora: Optional[str] = Field(default=None, max_length=120)
    local_publicacao: Optional[str] = Field(default=None, max_length=120)
    ano_publicacao: Optional[int] = Field(default=None, ge=1450, le=2035)
    edicao: Optional[str] = Field(default="1ª Ed.", max_length=30)
    paginas: Optional[int] = Field(default=None, gt=0, le=50000)
    dimensoes: Optional[str] = Field(default=None, max_length=60)
    idioma: str = Field(default="Português", max_length=30)
    capa_url: Optional[str] = Field(default=None, max_length=500)
    colecao: str = Field(default="Acervo Geral", max_length=50)
    assuntos: List[str] = Field(default_factory=list)
    marc21_extras: Dict[str, Any] = Field(default_factory=dict)

    @field_validator("tipo_acervo", mode="before")
    @classmethod
    def normalizar_tipo_acervo(cls, v: Any) -> str:
        texto = str(v or "livro").strip().lower()
        return texto if texto in {"livro", "periodico", "quadrinho"} else "livro"

    @field_validator("publico_alvo", mode="before")
    @classmethod
    def normalizar_publico_alvo(cls, v: Any) -> str:
        texto = str(v or "adulto").strip().lower()
        return "infantil" if texto == "infantil" else "adulto"

    @field_validator("autor_sobrenome")
    @classmethod
    def normalizar_sobrenome(cls, v: str) -> str:
        return v.strip().upper()

    @field_validator("assuntos", mode="before")
    @classmethod
    def normalizar_assuntos(cls, v: Any) -> List[str]:
        brutos = limpar_lista_strings(v)
        return traduzir_assuntos_para_portugues(brutos, limite=25)


class ObraCreateSchema(ObraBaseSchema):
    quantidade_exemplares: int = Field(default=1, ge=1, le=50)


class ObraUpdateSchema(ObraBaseSchema):
    pass


class BulkActionSchema(BaseModel):
    obra_ids: List[int] = Field(..., min_length=1)
    acao: AcaoMassaLiteral
    valor: Optional[str] = Field(default=None, max_length=150)

    @field_validator("acao", mode="before")
    @classmethod
    def normalizar_acao(cls, v: Any) -> str:
        return str(v or "").strip().lower()


class AdicionarExemplaresSchema(BaseModel):
    quantidade: int = Field(default=1, ge=1, le=50)


class ExemplarStatusUpdateSchema(BaseModel):
    status: StatusExemplarLiteral

    @field_validator("status", mode="before")
    @classmethod
    def normalizar_status(cls, v: Any) -> str:
        return str(v or "").strip().upper()


class MapaSvgSaveSchema(BaseModel):
    nome: str = Field(default="Planta Principal da Biblioteca", max_length=150)
    svg_xml: str = Field(..., min_length=10)


class RegraEstanteSvgSchema(BaseModel):
    nome_estante: Optional[str] = Field(default=None, max_length=150)
    cdd_inicio: Optional[str] = Field(default=None, max_length=20)
    cdd_fim: Optional[str] = Field(default=None, max_length=20)
    cdds_especificos: List[str] = Field(default_factory=list)
    descricao: Optional[str] = Field(default=None, max_length=255)

    @field_validator("cdds_especificos", mode="before")
    @classmethod
    def normalizar_cdds(cls, v: Any) -> List[str]:
        return limpar_lista_strings(v)


def _validar_nome_leitor(v: Any) -> str:
    texto = str(v or "").strip()
    texto = re.sub(r"[<>;'\"`]|--|\d", "", texto)
    texto = re.sub(r"[^A-Za-zÀ-ÖØ-öø-ÿ\s]", "", texto)
    texto = re.sub(r"\s{2,}", " ", texto).strip()
    if len(texto) < 3:
        raise ValueError("O nome do leitor deve ter no mínimo 3 letras (sem números ou símbolos).")
    if len(texto) > 100:
        texto = texto[:100].strip()
    return texto


def _validar_cpf(v: Any) -> str:
    digitos = re.sub(r"\D", "", str(v or ""))
    if len(digitos) != 11:
        raise ValueError("O CPF deve conter exatamente 11 dígitos numéricos.")
    return f"{digitos[:3]}.{digitos[3:6]}.{digitos[6:9]}-{digitos[9:11]}"


def _validar_telefone(v: Any) -> str:
    digitos = re.sub(r"\D", "", str(v or ""))
    if len(digitos) not in (10, 11):
        raise ValueError("O telefone de contato deve conter entre 10 e 11 dígitos (DDD + número).")
    if len(digitos) == 10:
        return f"({digitos[:2]}) {digitos[2:6]}-{digitos[6:10]}"
    return f"({digitos[:2]}) {digitos[2:7]}-{digitos[7:11]}"


def _validar_email(v: Any) -> str:
    texto = re.sub(r"\s+", "", str(v or "").strip())
    if len(texto) > 120:
        raise ValueError("O e-mail deve ter no máximo 120 caracteres.")
    if any(ch in texto for ch in ("<", ">", ";", "'", '"')) or "--" in texto:
        raise ValueError("O e-mail contém caracteres inválidos.")
    if not re.match(r"^[^\s@<>\"';]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$", texto):
        raise ValueError("Informe um endereço de e-mail válido (ex: leitor@dominio.com).")
    return texto


def _validar_endereco(v: Any) -> str:
    texto = str(v or "").strip()
    texto = re.sub(r"<[^>]*>", "", texto)
    texto = re.sub(r"[<>;]|--", "", texto)
    texto = re.sub(r"\s{2,}", " ", texto).strip()
    if len(texto) < 5:
        raise ValueError("O endereço deve ter no mínimo 5 caracteres.")
    if len(texto) > 180:
        texto = texto[:180].strip()
    return texto


class EmprestimoBaseSchema(BaseModel):
    nome_leitor: str = Field(..., min_length=3, max_length=100)
    cpf: str = Field(..., min_length=11, max_length=14)
    endereco: str = Field(..., min_length=5, max_length=180)
    numero_contato: str = Field(..., min_length=10, max_length=15)
    email: str = Field(..., min_length=5, max_length=120)
    prazo_dias: int = Field(default=7, ge=1, le=90)

    @field_validator("nome_leitor", mode="before")
    @classmethod
    def check_nome_leitor(cls, v: Any) -> str:
        return _validar_nome_leitor(v)

    @field_validator("cpf", mode="before")
    @classmethod
    def check_cpf(cls, v: Any) -> str:
        return _validar_cpf(v)

    @field_validator("numero_contato", mode="before")
    @classmethod
    def check_numero_contato(cls, v: Any) -> str:
        return _validar_telefone(v)

    @field_validator("email", mode="before")
    @classmethod
    def check_email(cls, v: Any) -> str:
        return _validar_email(v)

    @field_validator("endereco", mode="before")
    @classmethod
    def check_endereco(cls, v: Any) -> str:
        return _validar_endereco(v)

    @field_validator("prazo_dias", mode="before")
    @classmethod
    def check_prazo_dias(cls, v: Any) -> int:
        if v is None or v == "":
            return 7
        try:
            num = int(v)
        except (ValueError, TypeError):
            raise ValueError("O prazo do empréstimo deve ser um número inteiro de dias.")
        if num < 1 or num > 90:
            raise ValueError("O prazo do empréstimo deve ser entre 1 e 90 dias.")
        return num


class EmprestimoCreateSchema(EmprestimoBaseSchema):
    livro_id: int = Field(..., ge=1)


class EmprestimoUpdateSchema(EmprestimoBaseSchema):
    pass



# ==============================================================================
# SCHEMAS DE SAÍDA (RESPONSE MODELS ESTRITOS)
# ==============================================================================


class MensagemResponseSchema(BaseModel):
    mensagem: str


class AuthLoginResponseSchema(BaseModel):
    autenticado: bool
    usuario: str
    token: str


class AuthSessionResponseSchema(BaseModel):
    autenticado: bool
    usuario: str


class ExemplarResponseSchema(BaseModel):
    id: int
    codigo_tombo: str
    numero_exemplar: int
    status: str


class ObraResponseSchema(BaseModel):
    id: int
    tipo_acervo: str
    isbn_issn: Optional[str] = None
    titulo: str
    subtitulo: Optional[str] = None
    autor_sobrenome: str
    autor_nome: str
    autor_exibicao: str
    autor_abnt: str
    editora: Optional[str] = None
    local_publicacao: Optional[str] = None
    ano_publicacao: Optional[int] = None
    edicao: Optional[str] = None
    paginas: Optional[int] = None
    dimensoes: Optional[str] = None
    idioma: str
    capa_url: Optional[str] = None
    cdd: str
    cutter: str
    numero_chamada: str
    colecao: str
    assuntos: List[str] = Field(default_factory=list)
    marc21_extras: Dict[str, Any] = Field(default_factory=dict)
    criado_em: Optional[str] = None
    total_exemplares: int
    exemplares_disponiveis: int
    exemplares: List[ExemplarResponseSchema] = Field(default_factory=list)


class FiltrosCatalogoResponseSchema(BaseModel):
    tipos_acervo: List[str] = Field(default_factory=list)
    idiomas: List[str] = Field(default_factory=list)
    autores: List[str] = Field(default_factory=list)
    assuntos: List[str] = Field(default_factory=list)
    ano_min: Optional[int] = None
    ano_max: Optional[int] = None


class BuscaObrasResponseSchema(BaseModel):
    termo: str
    total: int
    limit: int
    offset: int
    pagina: int
    total_paginas: int
    resultados: List[ObraResponseSchema] = Field(default_factory=list)
    filtros_disponiveis: Optional[FiltrosCatalogoResponseSchema] = None


class ObraCriadaResponseSchema(BaseModel):
    mensagem: str
    obra_id: int
    autor_formatado: str
    etiqueta_chamada: str
    tombos_gerados: List[str]


class ObraAtualizadaResponseSchema(BaseModel):
    mensagem: str
    obra_id: int
    etiqueta_chamada: str
    obra: ObraResponseSchema


class BulkActionResponseSchema(BaseModel):
    mensagem: str
    afetadas: int


class ExemplaresAdicionadosResponseSchema(BaseModel):
    mensagem: str
    tombos_gerados: List[str]
    obra: ObraResponseSchema


class RegraEstanteSvgResponseSchema(BaseModel):
    id: int
    svg_element_id: str
    nome_estante: str
    cdd_inicio: str
    cdd_fim: str
    cdds_especificos: List[str] = Field(default_factory=list)
    descricao: str


class MapaBibliotecaResponseSchema(BaseModel):
    possui_mapa: bool
    nome: str
    svg_xml: str
    atualizado_em: Optional[str] = None
    regras: List[RegraEstanteSvgResponseSchema] = Field(default_factory=list)


class MapaSalvoResponseSchema(BaseModel):
    mensagem: str
    nome: str
    svg_xml: str
    atualizado_em: Optional[str] = None
    regras: List[RegraEstanteSvgResponseSchema] = Field(default_factory=list)


class ClassificacaoPreviewResponseSchema(BaseModel):
    cdd_gerado: str
    cutter_gerado: str
    etiqueta_lombada: str


class UploadCapaResponseSchema(BaseModel):
    capa_url: str


class IsbnConsultaResponseSchema(BaseModel):
    ja_cadastrado: bool
    obra_id: Optional[int] = None
    fonte: Optional[str] = None
    tipo_acervo: Optional[str] = "livro"
    titulo: Optional[str] = ""
    subtitulo: Optional[str] = None
    autor_sobrenome: Optional[str] = ""
    autor_nome: Optional[str] = ""
    editora: Optional[str] = None
    ano_publicacao: Optional[int] = None
    paginas: Optional[int] = None
    capa_url: Optional[str] = None
    categoria_principal: Optional[str] = "literatura"
    genero_literario: Optional[str] = "romance_ficcao"
    origem_autor: Optional[str] = "brasileira"
    publico_alvo: Optional[str] = "adulto"
    subdivisao_literaria: Optional[str] = ""
    cdd_oficial: Optional[str] = None
    cdd_sugerido: Optional[str] = None
    cutter_sugerido: Optional[str] = None
    assuntos_detectados: List[str] = Field(default_factory=list)
