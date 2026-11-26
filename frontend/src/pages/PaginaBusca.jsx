import { useState, useEffect } from "react";
import { X, ChevronLeft, ChevronRight, SlidersHorizontal, Search } from "lucide-react";
import { API_URL } from "../api";
import BarraBuscaGlobal from "../components/BarraBuscaGlobal";
import CardObra from "../components/CardObra";
import SecaoDestaques from "../components/SecaoDestaques";
import Win95Window from "../components/Win95Window";

const LIMITE_POR_PAGINA = 20;

const ROTULOS_TIPO = {
  livro: "Livro",
  periodico: "Periódico",
  quadrinho: "Quadrinho / HQ",
};

export default function PaginaBusca({ rota, navegarPara }) {
  const [resultados, setResultados] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [opcoesFiltros, setOpcoesFiltros] = useState({
    tipos_acervo: ["livro", "periodico", "quadrinho"],
    idiomas: [],
    autores: [],
    assuntos: [],
    ano_min: null,
    ano_max: null,
  });

  const [anoMinInput, setAnoMinInput] = useState(rota.ano_min || "");
  const [anoMaxInput, setAnoMaxInput] = useState(rota.ano_max || "");

  useEffect(() => {
    setAnoMinInput(rota.ano_min || "");
    setAnoMaxInput(rota.ano_max || "");
  }, [rota.ano_min, rota.ano_max]);

  const paginaAtual = Math.max(1, Number.parseInt(rota.pagina || "1", 10) || 1);
  const ordenacaoAtual = rota.ordenacao || "titulo_asc";

  useEffect(() => {
    let ativo = true;
    setCarregando(true);

    const offset = (paginaAtual - 1) * LIMITE_POR_PAGINA;
    const params = new URLSearchParams({
      limit: String(LIMITE_POR_PAGINA),
      offset: String(offset),
      ordenacao: ordenacaoAtual,
    });

    if (rota.q) params.set("q", rota.q);
    if (rota.tipo_acervo) params.set("tipo_acervo", rota.tipo_acervo);
    if (rota.ano_min) params.set("ano_min", rota.ano_min);
    if (rota.ano_max) params.set("ano_max", rota.ano_max);
    if (rota.idioma) params.set("idioma", rota.idioma);
    if (rota.autor) params.set("autor", rota.autor);
    if (rota.assunto) params.set("assunto", rota.assunto);

    fetch(`${API_URL}/obras/busca?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ativo || !data) return;
        setResultados(data.resultados || []);
        setTotal(data.total || 0);
        setTotalPaginas(data.total_paginas || 1);
        if (data.filtros_disponiveis) {
          setOpcoesFiltros((prev) => ({
            ...prev,
            ...data.filtros_disponiveis,
          }));
        }
      })
      .catch(() => {
        if (ativo) {
          setResultados([]);
          setTotal(0);
          setTotalPaginas(1);
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [
    rota.q,
    rota.tipo_acervo,
    rota.ano_min,
    rota.ano_max,
    rota.idioma,
    rota.autor,
    rota.assunto,
    ordenacaoAtual,
    paginaAtual,
  ]);

  const atualizarFiltro = (novosParametros) => {
    navegarPara("/busca", {
      ...novosParametros,
      pagina: "1",
    });
  };

  const limparTodosFiltros = () => {
    setAnoMinInput("");
    setAnoMaxInput("");
    navegarPara("/busca", {
      tipo_acervo: "",
      ano_min: "",
      ano_max: "",
      idioma: "",
      autor: "",
      assunto: "",
      pagina: "1",
    });
  };

  const irParaPagina = (novaPagina) => {
    const p = Math.max(1, Math.min(totalPaginas, novaPagina));
    navegarPara("/busca", { pagina: String(p) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const possuiFiltrosAtivos = Boolean(
    rota.tipo_acervo || rota.ano_min || rota.ano_max || rota.idioma || rota.autor || rota.assunto
  );

  const paginasVisiveis = [];
  const inicioJanela = Math.max(1, paginaAtual - 2);
  const fimJanela = Math.min(totalPaginas, paginaAtual + 2);
  for (let i = inicioJanela; i <= fimJanela; i += 1) {
    paginasVisiveis.push(i);
  }

  return (
    <div className="search-page-wrapper">
      {/* BARRA DE BUSCA NO TOPO MANTENDO O TERMO PESQUISADO */}
      <section className="search-top-banner" aria-label="Barra de pesquisa persistente">
        <div className="public-container search-banner-inner">
          <Win95Window
            title="PESQUISA GLOBAL // CONSULTA UNIFICADA NO CATÁLOGO"
            icon={Search}
            className="top-search-window"
          >
            <BarraBuscaGlobal
              valorInicial={rota.q}
              aoSubmeter={(novoTermo) => atualizarFiltro({ q: novoTermo })}
              inputId="campo-busca-global"
              compacta
            />
          </Win95Window>
        </div>
      </section>

      <div className="public-container">
        {/* LAYOUT: JANELA DE FILTROS À ESQUERDA + JANELA DE RESULTADOS À DIREITA */}
        <div className="search-layout-grid">
          {/* SIDEBAR DE FILTROS DINÂMICOS EM JANELA WIN95/VGUI */}
          <Win95Window
            as="aside"
            title="FILTROS DINÂMICOS"
            icon={SlidersHorizontal}
            className="filters-sidebar-window"
            bodyClassName="filters-sidebar"
            aria-label="Filtros dinâmicos de pesquisa"
          >
            {possuiFiltrosAtivos && (
              <div className="filters-header">
                <span className="filter-active-note">Filtros aplicados</span>
                <button
                  type="button"
                  className="btn-link-clear"
                  onClick={limparTodosFiltros}
                  aria-label="Limpar todos os filtros laterais selecionados"
                >
                  Limpar filtros
                </button>
              </div>
            )}

            {/* 1. TIPO DE OBRA */}
            <div className="filter-group">
              <label htmlFor="filtro-tipo" className="filter-label">
                Tipo de Obra
              </label>
              <select
                id="filtro-tipo"
                className="win95-sunken"
                value={rota.tipo_acervo}
                onChange={(e) => atualizarFiltro({ tipo_acervo: e.target.value })}
                aria-label="Filtrar resultados por tipo de obra"
              >
                <option value="">Todos os tipos</option>
                {(opcoesFiltros.tipos_acervo.length > 0
                  ? opcoesFiltros.tipos_acervo
                  : ["livro", "periodico", "quadrinho"]
                ).map((t) => (
                  <option key={t} value={t}>
                    {ROTULOS_TIPO[t] || t}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. INTERVALO DE ANO DE PUBLICAÇÃO */}
            <div className="filter-group">
              <span className="filter-label">
                Ano de Publicação
                {opcoesFiltros.ano_min && opcoesFiltros.ano_max
                  ? ` (${opcoesFiltros.ano_min}–${opcoesFiltros.ano_max})`
                  : ""}
              </span>
              <div className="year-range-row">
                <input
                  type="number"
                  className="win95-sunken"
                  placeholder="De"
                  value={anoMinInput}
                  onChange={(e) => setAnoMinInput(e.target.value)}
                  aria-label="Ano de publicação inicial"
                />
                <span>até</span>
                <input
                  type="number"
                  className="win95-sunken"
                  placeholder="Até"
                  value={anoMaxInput}
                  onChange={(e) => setAnoMaxInput(e.target.value)}
                  aria-label="Ano de publicação final"
                />
              </div>
              <button
                type="button"
                className="btn-apply-year win95-raised win95-btn"
                onClick={() =>
                  atualizarFiltro({
                    ano_min: anoMinInput.trim(),
                    ano_max: anoMaxInput.trim(),
                  })
                }
                aria-label="Aplicar filtro de intervalo de ano de publicação"
              >
                Aplicar intervalo
              </button>
            </div>

            {/* 3. IDIOMA */}
            <div className="filter-group">
              <label htmlFor="filtro-idioma" className="filter-label">
                Idioma
              </label>
              <select
                id="filtro-idioma"
                className="win95-sunken"
                value={rota.idioma}
                onChange={(e) => atualizarFiltro({ idioma: e.target.value })}
                aria-label="Filtrar resultados por idioma"
              >
                <option value="">Todos os idiomas</option>
                {opcoesFiltros.idiomas.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. AUTORES */}
            <div className="filter-group">
              <label htmlFor="filtro-autor" className="filter-label">
                Autores
              </label>
              <select
                id="filtro-autor"
                className="win95-sunken"
                value={rota.autor}
                onChange={(e) => atualizarFiltro({ autor: e.target.value })}
                aria-label="Filtrar resultados por autor"
              >
                <option value="">Todos os autores</option>
                {opcoesFiltros.autores.map((aut) => (
                  <option key={aut} value={aut}>
                    {aut}
                  </option>
                ))}
              </select>
            </div>

            {/* 5. ASSUNTOS (TAGS) */}
            <div className="filter-group">
              <label htmlFor="filtro-assunto" className="filter-label">
                Assuntos (Tags)
              </label>
              <select
                id="filtro-assunto"
                className="win95-sunken"
                value={rota.assunto}
                onChange={(e) => atualizarFiltro({ assunto: e.target.value })}
                aria-label="Filtrar resultados por assunto ou tag"
              >
                <option value="">Todos os assuntos</option>
                {opcoesFiltros.assuntos.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>

              {opcoesFiltros.assuntos.length > 0 && (
                <div className="sidebar-tag-cloud" aria-label="Nuvem rápida de assuntos">
                  {opcoesFiltros.assuntos.slice(0, 12).map((tag) => {
                    const ativo = rota.assunto.toLowerCase() === tag.toLowerCase();
                    return (
                      <button
                        key={tag}
                        type="button"
                        className={`sidebar-tag-chip win95-raised win95-btn ${
                          ativo ? "active" : ""
                        }`}
                        onClick={() => atualizarFiltro({ assunto: ativo ? "" : tag })}
                        aria-pressed={ativo}
                        aria-label={`Filtrar por tag ${tag}`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </Win95Window>

          {/* COLUNA DIREITA: JANELA DE RESULTADOS + ORDENAÇÃO + PAGINAÇÃO */}
          <Win95Window
            as="section"
            title={
              rota.q
                ? `RESULTADOS DA BUSCA // TERMO: "${rota.q.toUpperCase()}"`
                : "RESULTADOS DA BUSCA // CATÁLOGO COMPLETO DE OBRAS"
            }
            icon={Search}
            className="results-window"
            bodyClassName="results-main-area"
            aria-label="Lista de resultados da busca"
          >
            <div className="results-toolbar win95-sunken">
              <div className="results-summary" aria-live="polite">
                <h1>{rota.q ? `Resultados para "${rota.q}"` : "Catálogo de Obras"}</h1>
                <p>
                  {carregando
                    ? "Buscando obras..."
                    : `${total} obra(s) encontrada(s) | Página ${paginaAtual} de ${totalPaginas}`}
                </p>
              </div>

              <div className="sort-control">
                <label htmlFor="select-ordenacao">Ordenar por:</label>
                <select
                  id="select-ordenacao"
                  className="win95-sunken"
                  value={ordenacaoAtual}
                  onChange={(e) =>
                    navegarPara("/busca", { ordenacao: e.target.value, pagina: "1" })
                  }
                  aria-label="Selecionar critério de ordenação dos resultados"
                >
                  <option value="titulo_asc">Título (A-Z)</option>
                  <option value="ano_desc">Ano de Publicação (Mais recente)</option>
                  <option value="ano_asc">Ano de Publicação (Mais antigo)</option>
                  <option value="tipo_asc">Tipo de Obra</option>
                  <option value="idioma_asc">Idioma</option>
                </select>
              </div>
            </div>

            {/* BLOCOS DOS FILTROS ATIVOS */}
            {possuiFiltrosAtivos && (
              <div className="active-filters-bar" aria-label="Filtros ativos">
                {rota.tipo_acervo && (
                  <span className="active-filter-pill win95-raised">
                    <span>Tipo: {ROTULOS_TIPO[rota.tipo_acervo] || rota.tipo_acervo}</span>
                    <button
                      type="button"
                      onClick={() => atualizarFiltro({ tipo_acervo: "" })}
                      aria-label="Remover filtro de tipo"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </span>
                )}
                {(rota.ano_min || rota.ano_max) && (
                  <span className="active-filter-pill win95-raised">
                    <span>
                      Ano: {rota.ano_min || "..."} a {rota.ano_max || "..."}
                    </span>
                    <button
                      type="button"
                      onClick={() => atualizarFiltro({ ano_min: "", ano_max: "" })}
                      aria-label="Remover filtro de ano"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </span>
                )}
                {rota.idioma && (
                  <span className="active-filter-pill win95-raised">
                    <span>Idioma: {rota.idioma}</span>
                    <button
                      type="button"
                      onClick={() => atualizarFiltro({ idioma: "" })}
                      aria-label="Remover filtro de idioma"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </span>
                )}
                {rota.autor && (
                  <span className="active-filter-pill win95-raised">
                    <span>Autor: {rota.autor}</span>
                    <button
                      type="button"
                      onClick={() => atualizarFiltro({ autor: "" })}
                      aria-label="Remover filtro de autor"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </span>
                )}
                {rota.assunto && (
                  <span className="active-filter-pill win95-raised">
                    <span>Assunto: {rota.assunto}</span>
                    <button
                      type="button"
                      onClick={() => atualizarFiltro({ assunto: "" })}
                      aria-label="Remover filtro de assunto"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </span>
                )}
              </div>
            )}

            {/* GRID DE RESULTADOS (MÁX. 20 POR PÁGINA) */}
            {carregando ? (
              <div className="state-box win95-sunken" role="status" aria-live="polite">
                Consultando acervo bibliográfico...
              </div>
            ) : resultados.length === 0 ? (
              <div className="state-box win95-sunken" role="status">
                <p>Nenhuma obra corresponde aos termos e filtros informados.</p>
                <button
                  type="button"
                  className="btn-primary-inline win95-raised win95-btn"
                  onClick={() =>
                    navegarPara("/busca", {
                      q: "",
                      tipo_acervo: "",
                      ano_min: "",
                      ano_max: "",
                      idioma: "",
                      autor: "",
                      assunto: "",
                      pagina: "1",
                    })
                  }
                  aria-label="Limpar busca e todos os filtros"
                >
                  Limpar busca e filtros
                </button>
              </div>
            ) : (
              <>
                <div className="featured-books-grid search-results-grid">
                  {resultados.map((obra) => (
                    <CardObra key={obra.id} obra={obra} navegarPara={navegarPara} />
                  ))}
                </div>

                {/* CONTROLES DE PAGINAÇÃO */}
                <nav
                  className="pagination-bar win95-sunken"
                  aria-label="Navegação de páginas de resultados"
                >
                  <button
                    type="button"
                    className="btn-page win95-raised win95-btn btn-icon-inline"
                    disabled={paginaAtual <= 1}
                    onClick={() => irParaPagina(paginaAtual - 1)}
                    aria-label="Ir para a página anterior"
                  >
                    <ChevronLeft size={15} aria-hidden="true" />
                    <span>Anterior</span>
                  </button>

                  <div className="pagination-numbers">
                    {inicioJanela > 1 && (
                      <>
                        <button
                          type="button"
                          className="btn-page-num win95-raised win95-btn"
                          onClick={() => irParaPagina(1)}
                          aria-label="Ir para a página 1"
                        >
                          1
                        </button>
                        {inicioJanela > 2 && <span className="page-ellipsis">...</span>}
                      </>
                    )}

                    {paginasVisiveis.map((num) => (
                      <button
                        key={num}
                        type="button"
                        className={`btn-page-num win95-raised win95-btn ${
                          num === paginaAtual ? "current" : ""
                        }`}
                        aria-current={num === paginaAtual ? "page" : undefined}
                        onClick={() => irParaPagina(num)}
                        aria-label={`Ir para a página ${num}`}
                      >
                        {num}
                      </button>
                    ))}

                    {fimJanela < totalPaginas && (
                      <>
                        {fimJanela < totalPaginas - 1 && (
                          <span className="page-ellipsis">...</span>
                        )}
                        <button
                          type="button"
                          className="btn-page-num win95-raised win95-btn"
                          onClick={() => irParaPagina(totalPaginas)}
                          aria-label={`Ir para a última página (${totalPaginas})`}
                        >
                          {totalPaginas}
                        </button>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn-page win95-raised win95-btn btn-icon-inline"
                    disabled={paginaAtual >= totalPaginas}
                    onClick={() => irParaPagina(paginaAtual + 1)}
                    aria-label="Ir para a próxima página"
                  >
                    <span>Próxima</span>
                    <ChevronRight size={15} aria-hidden="true" />
                  </button>
                </nav>
              </>
            )}
          </Win95Window>
        </div>

        {/* RODAPÉ DA PÁGINA DE BUSCA: SEÇÃO DE DESTAQUES ABAIXO DA PAGINAÇÃO */}
        <div className="search-bottom-highlights">
          <SecaoDestaques
            navegarPara={navegarPara}
            titulo="Destaques do Acervo"
            subtitulo="Outras obras recentemente incorporadas ao catálogo da biblioteca."
          />
        </div>
      </div>
    </div>
  );
}
