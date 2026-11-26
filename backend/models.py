from sqlalchemy import String, Integer, ForeignKey, DateTime, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime
from typing import Optional, List
from database import Base

class Obra(Base):
    __tablename__ = "obras"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    tipo_acervo: Mapped[str] = mapped_column(String(20), default="livro") # livro, periodico, quadrinho
    isbn_issn: Mapped[Optional[str]] = mapped_column(String(20), unique=True, index=True)
    
    titulo: Mapped[str] = mapped_column(String(255), index=True)
    subtitulo: Mapped[Optional[str]] = mapped_column(String(255))
    autor_sobrenome: Mapped[str] = mapped_column(String(100), index=True)
    autor_nome: Mapped[str] = mapped_column(String(150))
    
    editora: Mapped[Optional[str]] = mapped_column(String(120))
    local_publicacao: Mapped[Optional[str]] = mapped_column(String(120))
    ano_publicacao: Mapped[Optional[int]] = mapped_column(Integer)
    edicao: Mapped[Optional[str]] = mapped_column(String(30))
    paginas: Mapped[Optional[int]] = mapped_column(Integer)
    dimensoes: Mapped[Optional[str]] = mapped_column(String(60))
    idioma: Mapped[str] = mapped_column(String(30), default="Português")
    capa_url: Mapped[Optional[str]] = mapped_column(String(500))

    # Códigos de Biblioteconomia e Localização
    cdd: Mapped[str] = mapped_column(String(20), index=True)     # Ex: "869.3"
    cutter: Mapped[str] = mapped_column(String(20), index=True)  # Ex: "A848d"
    colecao: Mapped[str] = mapped_column(String(50), default="Acervo Geral")

    # Assuntos / Tags temáticas (ex: ["Ficção inglesa", "Literatura fantástica"])
    assuntos: Mapped[List[str]] = mapped_column(JSONB, default=list)

    # Flexibilidade MARC 21 (Tradutor, notas, volume de revista, etc.)
    marc21_extras: Mapped[dict] = mapped_column(JSONB, default=dict)
    criado_em: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    # Relação 1:N -> Uma Obra pode ter vários Exemplares físicos na estante
    exemplares: Mapped[List["Exemplar"]] = relationship(back_populates="obra", cascade="all, delete-orphan")


class Exemplar(Base):
    __tablename__ = "exemplares"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    obra_id: Mapped[int] = mapped_column(ForeignKey("obras.id"))
    
    codigo_tombo: Mapped[str] = mapped_column(String(50), unique=True, index=True) # Ex: "TOMBO-00001"
    numero_exemplar: Mapped[int] = mapped_column(Integer, default=1)               # Ex. 1, Ex. 2...
    status: Mapped[str] = mapped_column(String(20), default="DISPONIVEL")          # DISPONIVEL, EMPRESTADO, MANUTENCAO

    obra: Mapped["Obra"] = relationship(back_populates="exemplares")


class CatalogoIsbnLocal(Base):
    """Base de consulta offline com milhares de ISBNs pré-carregados"""
    __tablename__ = "catalogo_isbn_local"

    isbn: Mapped[str] = mapped_column(String(20), primary_key=True, index=True)
    titulo: Mapped[str] = mapped_column(String(255))
    subtitulo: Mapped[Optional[str]] = mapped_column(String(255))
    autor_completo: Mapped[str] = mapped_column(String(255))
    editora: Mapped[Optional[str]] = mapped_column(String(120))
    ano: Mapped[Optional[int]] = mapped_column(Integer)
    paginas: Mapped[Optional[int]] = mapped_column(Integer)


class MapaBiblioteca(Base):
    """Armazena o conteúdo XML do arquivo SVG da planta baixa da biblioteca"""
    __tablename__ = "mapas_biblioteca"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    nome: Mapped[str] = mapped_column(String(150), default="Planta Principal da Biblioteca")
    svg_xml: Mapped[str] = mapped_column(Text)
    atualizado_em: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )


class RegraEstanteSvg(Base):
    """Mapeia um id de elemento gráfico do SVG (<rect>, <path>, <g>, <polygon>) a regras de CDD"""
    __tablename__ = "regras_estantes_svg"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    svg_element_id: Mapped[str] = mapped_column(String(150), unique=True, index=True)
    nome_estante: Mapped[Optional[str]] = mapped_column(String(150))
    cdd_inicio: Mapped[Optional[str]] = mapped_column(String(20))
    cdd_fim: Mapped[Optional[str]] = mapped_column(String(20))
    cdds_especificos: Mapped[List[str]] = mapped_column(JSONB, default=list)
    descricao: Mapped[Optional[str]] = mapped_column(String(255))


class Emprestimo(Base):
    """Registra empréstimos e devoluções de livros com prazo configurável (padrão 7 dias)."""
    __tablename__ = "emprestimos"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    livro_id: Mapped[int] = mapped_column(ForeignKey("obras.id", ondelete="CASCADE"), index=True)
    exemplar_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("exemplares.id", ondelete="SET NULL"), nullable=True
    )

    nome_leitor: Mapped[str] = mapped_column(String(100))
    cpf: Mapped[str] = mapped_column(String(14), index=True)
    endereco: Mapped[str] = mapped_column(String(180))
    numero_contato: Mapped[str] = mapped_column(String(20))
    email: Mapped[str] = mapped_column(String(120))
    prazo_dias: Mapped[int] = mapped_column(Integer, default=7)

    data_emprestimo: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    data_prevista_devolucao: Mapped[datetime] = mapped_column(DateTime)
    data_devolucao_real: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="EMPRESTADO")

    obra: Mapped["Obra"] = relationship()
    exemplar: Mapped[Optional["Exemplar"]] = relationship()

