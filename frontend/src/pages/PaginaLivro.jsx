import { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Copy,
  Check,
  BookMarked,
  MapPin,
  Search,
  BookOpen,
  Map as MapIcon,
} from "lucide-react";
import {
  API_URL,
  SVG_PLANTA_MODELO,
  REGRAS_CDD_EXEMPLO_PADRAO,
  resolverUrlCapa,
  cddCorrespondeRegra,
  gerarReferenciaAbnt,
  traduzirListaAssuntos,
} from "../api";
import VisualizadorMapaSvg from "../components/VisualizadorMapaSvg";
import BarraBuscaGlobal from "../components/BarraBuscaGlobal";
import SecaoDestaques from "../components/SecaoDestaques";
import Win95Window from "../components/Win95Window";
import AraceLogo from "../components/AraceLogo";

export default function PaginaLivro({ obraId, rota, navegarPara }) {
  const [obra, setObra] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mapaDados, setMapaDados] = useState({
    possui_mapa: false,
    svg_xml: "",
    nome: "",
    regras: [],
  });
  const [referenciaCopiada, setReferenciaCopiada] = useState(false);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErro("");
    setReferenciaCopiada(false);
    try {
      const [resObra, resMapa] = await Promise.all([
        fetch(`${API_URL}/obras/${obraId}`),
        fetch(`${API_URL}/mapa`),
      ]);

      if (!resObra.ok) {
        setErro("Obra não encontrada no catálogo.");
        setCarregando(false);
        return;
      }

      const dataObra = await resObra.json();
      setObra(dataObra);

      if (resMapa.ok) {
        const dataMapa = await resMapa.json();
        const xmlMapa = (dataMapa.svg_xml || "").trim() || SVG_PLANTA_MODELO;
        const regrasMapa = Array.isArray(dataMapa.regras) && dataMapa.regras.length > 0
          ? dataMapa.regras
          : REGRAS_CDD_EXEMPLO_PADRAO;
        setMapaDados({
          possui_mapa: true,
          svg_xml: xmlMapa,
          nome: dataMapa.nome || "Planta Principal da Biblioteca",
          regras: regrasMapa,
        });
      } else {
        setMapaDados({
          possui_mapa: true,
          svg_xml: SVG_PLANTA_MODELO,
          nome: "Planta Principal da Biblioteca",
          regras: REGRAS_CDD_EXEMPLO_PADRAO,
        });
      }
    } catch {
      setErro("Erro de comunicação com o servidor da biblioteca.");
    } finally {
      setCarregando(false);
    }
  }, [obraId]);

  useEffect(() => {
    carregarDados();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [carregarDados]);

  const copiarReferenciaAbnt = async (refObj) => {
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        const blobHtml = new Blob([refObj.textoHtml], { type: "text/html" });
        const blobText = new Blob([refObj.textoPlano], { type: "text/plain" });
        await navigator.clipboard.write([
          new window.ClipboardItem({
            "text/html": blobHtml,
            "text/plain": blobText,
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(refObj.textoPlano);
      }
      setReferenciaCopiada(true);
      setTimeout(() => setReferenciaCopiada(false), 2500);
    } catch {
      try {
        await navigator.clipboard.writeText(refObj.textoPlano);
        setReferenciaCopiada(true);
        setTimeout(() => setReferenciaCopiada(false), 2500);
      } catch {
        // Silencioso caso bloqueado pelo navegador
      }
    }
  };

  return (
    <div className="book-page-wrapper">
      {/* BARRA DE PESQUISA NO TOPO DA PÁGINA DO LIVRO (EM JANELA WIN95/VGUI) */}
      <section className="search-top-banner" aria-label="Continuar pesquisando no acervo">
        <div className="public-container search-banner-inner">
          <Win95Window
            title="PESQUISA RÁPIDA // CONTINUAR CONSULTANDO O ACERVO"
            icon={Search}
            className="top-search-window"
          >
            <BarraBuscaGlobal
              valorInicial={rota.q}
              aoSubmeter={(termo) => navegarPara("/busca", { q: termo, pagina: "1" })}
              inputId="campo-busca-global"
              compacta
            />
          </Win95Window>
        </div>
      </section>

      <div className="public-container">
        {carregando ? (
          <div className="state-box win95-sunken" role="status" aria-live="polite">
            Carregando detalhes do livro e planta técnica de localização...
          </div>
        ) : erro || !obra ? (
          <div className="state-box win95-sunken state-error" role="alert">
            <p>{erro || "Livro não encontrado."}</p>
            <button
              type="button"
              className="btn-primary-inline win95-raised win95-btn btn-icon-inline"
              onClick={() => navegarPara("/")}
              aria-label="Voltar para a página inicial"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Voltar à Página Inicial</span>
            </button>
          </div>
        ) : (
          (() => {
            const capaSrc = resolverUrlCapa(obra.capa_url);
            const numeroChamadaDestaque = [
              obra.cdd,
              obra.cutter,
              obra.ano_publicacao ? String(obra.ano_publicacao) : "",
            ]
              .filter(Boolean)
              .join(" ");

            const estantesCorrespondentes = (mapaDados.regras || []).filter((regra) =>
              cddCorrespondeRegra(obra.cdd, regra)
            );

            const refAbnt = gerarReferenciaAbnt(obra);

            return (
              <>
                {/* NAVEGAÇÃO BREADCRUMB */}
                <div className="breadcrumb-bar">
                  <button
                    type="button"
                    className="btn-back win95-raised win95-btn btn-icon-inline"
                    onClick={() => navegarPara("/busca")}
                    aria-label="Voltar para a pesquisa do acervo"
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>Voltar à Pesquisa</span>
                  </button>
                  <span className="breadcrumb-sep" aria-hidden="true">
                    //
                  </span>
                  <span className="breadcrumb-current">{obra.titulo}</span>
                </div>

                {/* GRID PRINCIPAL: JANELA ESQUERDA (CAPA) + JANELA DIREITA (FICHA CATALOGRÁFICA E ABNT) */}
                <div className="book-detail-grid">
                  {/* COLUNA ESQUERDA: JANELA DE CAPA E ETIQUETA DE LOMBADA */}
                  <Win95Window
                    as="aside"
                    title="CAPA & ETIQUETA"
                    icon={BookOpen}
                    bodyClassName="book-detail-sidebar"
                    aria-label="Capa da obra e etiqueta física"
                  >
                    <div className="book-detail-cover-highres-wrap win95-sunken">
                      {capaSrc ? (
                        <img
                          src={capaSrc}
                          alt={`Capa em alta resolução do livro ${obra.titulo}`}
                          className="book-detail-cover-highres"
                        />
                      ) : (
                        <div className="book-detail-no-cover-highres">
                          <AraceLogo variant="emblem" height={42} decorative />
                          <span className="no-cover-cdd">{obra.cdd}</span>
                          <strong>{obra.titulo}</strong>
                        </div>
                      )}
                    </div>

                    <div
                      className="spine-tag detail-spine win95-sunken"
                      aria-label="Etiqueta de lombada"
                    >
                      <div className="spine-top">
                        {(obra.colecao || "ACERVO GERAL").toUpperCase()}
                      </div>
                      <div className="spine-cdd">{obra.cdd}</div>
                      <div className="spine-cutter">{obra.cutter}</div>
                      {obra.ano_publicacao && (
                        <div className="spine-ex">{obra.ano_publicacao}</div>
                      )}
                    </div>
                  </Win95Window>

                  {/* COLUNA DIREITA: JANELA DE METADADOS BIBLIOGRÁFICOS */}
                  <Win95Window
                    as="section"
                    title={`FICHA CATALOGRÁFICA // REGISTRO #${obra.id}`}
                    icon={BookMarked}
                    bodyClassName="book-detail-main"
                    aria-label="Metadados completos do livro"
                  >
                    {/* NÚMERO DE CHAMADA EM DESTAQUE (CDD + Cutter + Ano de Publicação) */}
                    <div
                      className="call-number-highlight win95-sunken"
                      aria-label={`Número de chamada: ${numeroChamadaDestaque}`}
                    >
                      <span className="call-number-label">
                        NÚMERO DE CHAMADA (LOCALIZAÇÃO NA ESTANTE)
                      </span>
                      <strong className="call-number-value">{numeroChamadaDestaque}</strong>
                    </div>

                    {/* TÍTULO PRINCIPAL E SUBTÍTULO */}
                    <div className="book-detail-header">
                      <div className="book-badges-row">
                        <span className="badge-tipo win95-sunken">
                          {(obra.tipo_acervo || "livro").toUpperCase()}
                        </span>
                        <span
                          className={`status-badge win95-raised ${
                            obra.exemplares_disponiveis > 0
                              ? "status-disponivel"
                              : "status-manutencao"
                          }`}
                        >
                          {obra.exemplares_disponiveis > 0
                            ? `${obra.exemplares_disponiveis} de ${obra.total_exemplares} exemplar(es) disponível(is)`
                            : "Todos os exemplares indisponíveis no momento"}
                        </span>
                      </div>

                      <h1>{obra.titulo}</h1>
                      {obra.subtitulo && (
                        <h2 className="book-detail-subtitle">{obra.subtitulo}</h2>
                      )}
                    </div>

                    {/* BLOCOS DE METADADOS ESTRUTURADOS */}
                    <div className="book-metadata-grid win95-sunken">
                      <div className="meta-item">
                        <span className="meta-label">Nomes Relacionados (Autores)</span>
                        <strong className="meta-value">
                          <button
                            type="button"
                            className="btn-inline-filter"
                            onClick={() =>
                              navegarPara("/busca", {
                                q: "",
                                autor: obra.autor_abnt,
                                pagina: "1",
                              })
                            }
                            aria-label={`Buscar outras obras de ${obra.autor_exibicao}`}
                          >
                            {obra.autor_exibicao} ({obra.autor_abnt})
                          </button>
                        </strong>
                      </div>

                      <div className="meta-item">
                        <span className="meta-label">Publicação (Local, Editora e Ano)</span>
                        <strong className="meta-value">
                          {obra.local_publicacao ? `${obra.local_publicacao}: ` : ""}
                          {obra.editora || "Editora não informada"}
                          {obra.ano_publicacao ? `, ${obra.ano_publicacao}` : " (s.d.)"}
                          {obra.edicao ? ` — ${obra.edicao}` : ""}
                        </strong>
                      </div>

                      <div className="meta-item">
                        <span className="meta-label">Detalhes Físicos (Páginas, Dimensões e ISBN)</span>
                        <strong className="meta-value">
                          {obra.paginas ? `${obra.paginas} páginas` : "Paginação não informada"}
                          {obra.dimensoes ? ` | Dimensões: ${obra.dimensoes}` : ""}{" "}
                          | ISBN: {obra.isbn_issn || "Não informado"}
                        </strong>
                      </div>

                      <div className="meta-item">
                        <span className="meta-label">Idioma e Coleção</span>
                        <strong className="meta-value">
                          {obra.idioma || "Português"} | {obra.colecao || "Acervo Geral"}
                        </strong>
                      </div>
                    </div>

                    {/* BLOCO DESTACADO: GERADOR AUTOMÁTICO DE REFERÊNCIA ABNT (NBR 6023) */}
                    <div
                      className="abnt-reference-block win95-raised"
                      aria-label="Referência Bibliográfica no padrão ABNT NBR 6023"
                    >
                      <div className="abnt-reference-header">
                        <span className="abnt-reference-title btn-icon-inline">
                          <BookMarked size={16} aria-hidden="true" />
                          <span>Referência Bibliográfica (ABNT NBR 6023)</span>
                        </span>
                        <button
                          type="button"
                          className={`btn-copy-abnt win95-raised win95-btn btn-icon-inline ${
                            referenciaCopiada ? "copied" : ""
                          }`}
                          onClick={() => copiarReferenciaAbnt(refAbnt)}
                          aria-label="Copiar referência bibliográfica ABNT para a área de transferência"
                        >
                          {referenciaCopiada ? (
                            <>
                              <Check size={15} aria-hidden="true" />
                              <span>Referência Copiada</span>
                            </>
                          ) : (
                            <>
                              <Copy size={15} aria-hidden="true" />
                              <span>Copiar Referência</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="abnt-reference-content win95-sunken">
                        <span>{refAbnt.autorPrefixo}</span>
                        {refAbnt.usaEtAl ? (
                          <>
                            {" "}
                            <em>et al.</em>.{" "}
                          </>
                        ) : (
                          ". "
                        )}
                        <strong>{refAbnt.titulo}</strong>
                        {refAbnt.subtitulo ? `: ${refAbnt.subtitulo}. ` : ". "}
                        {refAbnt.imprenta ? `${refAbnt.imprenta} ` : ""}
                        {refAbnt.paginasTexto ? `${refAbnt.paginasTexto} ` : ""}
                        {refAbnt.isbnTexto}
                      </p>
                    </div>

                    {/* ASSUNTOS COMO BADGES CLICÁVEIS */}
                    <div className="book-subjects-block">
                      <h3>Assuntos</h3>
                      {traduzirListaAssuntos(obra.assuntos || []).length > 0 ? (
                        <div className="subject-tags-list">
                          {traduzirListaAssuntos(obra.assuntos || []).map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              className="subject-tag-btn win95-raised win95-btn"
                              onClick={() =>
                                navegarPara("/busca", { q: "", assunto: tag, pagina: "1" })
                              }
                              aria-label={`Ir para a busca filtrada pelo assunto ${tag}`}
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="muted-note">Nenhum assunto cadastrado para esta obra.</p>
                      )}
                    </div>

                    {/* EXEMPLARES FÍSICOS (TOMBOS) */}
                    <div className="exemplares-section">
                      <h3>Exemplares Físicos no Acervo ({obra.total_exemplares})</h3>
                      <div className="exemplares-chips-row">
                        {(obra.exemplares || []).map((ex) => (
                          <div key={ex.id} className="exemplar-chip win95-sunken">
                            <code>{ex.codigo_tombo}</code>
                            <span>Ex. {ex.numero_exemplar}</span>
                            <span
                              className={`status-badge win95-raised status-${ex.status.toLowerCase()}`}
                            >
                              {ex.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Win95Window>
                </div>

                {/* SEÇÃO INFERIOR: JANELA DO RADAR / MAPA DE LOCALIZAÇÃO DA ESTANTE (SVG DINÂMICO) */}
                <Win95Window
                  as="section"
                  title={`MAPA DE LOCALIZAÇÃO FÍSICA // PLANTA DA BIBLIOTECA (CDD ${obra.cdd})`}
                  icon={MapIcon}
                  className="book-map-section"
                  aria-label="Mapa de localização física do livro na biblioteca"
                >
                  <div className="section-heading-bar">
                    <div>
                      <h2>Mapa de Localização na Biblioteca</h2>
                      <p className="section-subtitle">
                        Localização física indicada para a classificação CDD{" "}
                        <strong>{obra.cdd}</strong>.
                      </p>
                    </div>

                    {estantesCorrespondentes.length > 0 ? (
                      <div className="shelf-found-pill win95-raised" role="status">
                        <MapPin size={15} aria-hidden="true" />
                        <span>
                          Estante localizada:{" "}
                          <strong>
                            {estantesCorrespondentes
                              .map((r) =>
                                r.nome_estante
                                  ? `${r.nome_estante} (${r.svg_element_id})`
                                  : r.svg_element_id
                              )
                              .join(", ")}
                          </strong>
                        </span>
                      </div>
                    ) : (
                      <div className="shelf-not-mapped-pill win95-sunken" role="status">
                        Setor em catalogação para o CDD {obra.cdd}
                      </div>
                    )}
                  </div>

                  {mapaDados.possui_mapa && mapaDados.svg_xml ? (
                    <div className="svg-map-card">
                      <VisualizadorMapaSvg
                        svgXml={mapaDados.svg_xml}
                        regras={mapaDados.regras || []}
                        modo="visualizacao"
                        cddLivro={obra.cdd}
                      />
                      <div className="svg-legend-bar">
                        <span className="legend-item">
                          <span className="legend-swatch swatch-gold" /> Estante onde o livro
                          está guardado (destaque piscante)
                        </span>
                        <span className="legend-item">
                          <span className="legend-swatch swatch-neutral" /> Demais estantes da
                          biblioteca
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="state-box win95-sunken">
                      <p>Planta de localização da biblioteca indisponível no momento.</p>
                    </div>
                  )}
                </Win95Window>

                {/* RODAPÉ DA PÁGINA DO LIVRO: SEÇÃO DE DESTAQUES */}
                <div className="book-bottom-highlights">
                  <SecaoDestaques
                    navegarPara={navegarPara}
                    excluirId={obra.id}
                    titulo="Outras Obras em Destaque"
                    subtitulo="Explore outros títulos do acervo da biblioteca."
                  />
                </div>
              </>
            );
          })()
        )}
      </div>
    </div>
  );
}
