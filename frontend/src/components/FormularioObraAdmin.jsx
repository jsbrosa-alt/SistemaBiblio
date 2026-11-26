import { useState, useEffect } from "react";
import { X, Plus, Search, Upload, Save, RotateCcw, FileText, BookMarked, Eye } from "lucide-react";
import {
  API_URL,
  resolverUrlCapa,
  fetchAutenticado,
  traduzirListaAssuntos,
  traduzirListaAssuntosAsync,
} from "../api";
import Win95Window from "./Win95Window";

const INITIAL_FORM_OBRA = {
  tipo_acervo: "livro",
  isbn_issn: "",
  titulo: "",
  subtitulo: "",
  autor_sobrenome: "",
  autor_nome: "",
  categoria_principal: "literatura",
  genero_literario: "romance_ficcao",
  origem_autor: "brasileira",
  publico_alvo: "adulto",
  editora: "",
  local_publicacao: "",
  ano_publicacao: "",
  edicao: "1ª Ed.",
  paginas: "",
  dimensoes: "",
  idioma: "Português",
  capa_url: "",
  colecao: "Acervo Geral",
  quantidade_exemplares: 1,
  cdd_manual: "",
  cutter_manual: "",
  subdivisao_literaria: "",
  assuntos: [],
};

function montarFormDeObraExistente(obra) {
  if (!obra) return { ...INITIAL_FORM_OBRA, assuntos: [] };
  const cddObra = String(obra.cdd || "").trim();
  let origemInicial = "brasileira";
  let subdivInicial = "";
  if (cddObra === "823.92") {
    origemInicial = "inglesa_seculo_xxi";
    subdivInicial = "92";
  } else if (cddObra === "823.9") {
    origemInicial = "inglesa_moderna";
    subdivInicial = "9";
  } else if (cddObra.startsWith("82")) {
    origemInicial = "inglesa";
  }
  return {
    tipo_acervo: obra.tipo_acervo || "livro",
    isbn_issn: obra.isbn_issn || "",
    titulo: obra.titulo || "",
    subtitulo: obra.subtitulo || "",
    autor_sobrenome: obra.autor_sobrenome || "",
    autor_nome: obra.autor_nome || "",
    categoria_principal: "literatura",
    genero_literario: "romance_ficcao",
    origem_autor: origemInicial,
    publico_alvo: obra.cdd === "028.5" ? "infantil" : "adulto",
    editora: obra.editora || "",
    local_publicacao: obra.local_publicacao || "",
    ano_publicacao: obra.ano_publicacao ? String(obra.ano_publicacao) : "",
    edicao: obra.edicao || "1ª Ed.",
    paginas: obra.paginas ? String(obra.paginas) : "",
    dimensoes: obra.dimensoes || "",
    idioma: obra.idioma || "Português",
    capa_url: obra.capa_url || "",
    colecao: obra.colecao || "Acervo Geral",
    quantidade_exemplares: obra.total_exemplares || 1,
    cdd_manual: obra.cdd || "",
    cutter_manual: obra.cutter || "",
    subdivisao_literaria: subdivInicial,
    assuntos: Array.isArray(obra.assuntos) ? traduzirListaAssuntos(obra.assuntos) : [],
  };
}

export default function FormularioObraAdmin({
  obraEmEdicao = null,
  aoSalvarSucesso,
  aoCancelarEdicao,
  navegarPara,
}) {
  const modoEdicao = Boolean(obraEmEdicao && obraEmEdicao.id);

  const [form, setForm] = useState(() => montarFormDeObraExistente(obraEmEdicao));
  const [novoAssuntoInput, setNovoAssuntoInput] = useState("");
  const [preview, setPreview] = useState({
    cdd_gerado: obraEmEdicao?.cdd || "869.93",
    cutter_gerado: obraEmEdicao?.cutter || "---",
    etiqueta_lombada: obraEmEdicao
      ? `${obraEmEdicao.cdd} ${obraEmEdicao.cutter}`
      : "869.93 ---",
  });
  const [sysStatus, setSysStatus] = useState({
    state: "IDLE",
    code: modoEdicao ? `EDITANDO #${obraEmEdicao.id}` : "PRONTO",
    meta: "",
  });
  const [ultimoRegistro, setUltimoRegistro] = useState(null);

  useEffect(() => {
    setForm(montarFormDeObraExistente(obraEmEdicao));
    setNovoAssuntoInput("");
    if (obraEmEdicao) {
      setPreview({
        cdd_gerado: obraEmEdicao.cdd || "869.93",
        cutter_gerado: obraEmEdicao.cutter || "---",
        etiqueta_lombada: `${obraEmEdicao.cdd || ""} ${obraEmEdicao.cutter || ""}`.trim(),
      });
      setSysStatus({
        state: "IDLE",
        code: `EDITANDO #${obraEmEdicao.id}`,
        meta: obraEmEdicao.titulo,
      });
    } else {
      setSysStatus({ state: "IDLE", code: "PRONTO", meta: "" });
    }
  }, [obraEmEdicao]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          titulo: form.titulo,
          autor_sobrenome: form.autor_sobrenome,
          autor_nome: form.autor_nome,
          tipo_acervo: form.tipo_acervo,
          categoria_principal: form.categoria_principal,
          genero_literario: form.genero_literario,
          origem_autor: form.origem_autor,
          publico_alvo: form.publico_alvo,
          subdivisao_literaria: form.subdivisao_literaria,
        });
        const res = await fetch(`${API_URL}/classificar-preview?${params}`);
        if (res.ok) {
          const data = await res.json();
          setPreview(data);
        }
      } catch {
        // Silencioso durante digitação
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [
    form.titulo,
    form.autor_sobrenome,
    form.autor_nome,
    form.tipo_acervo,
    form.categoria_principal,
    form.genero_literario,
    form.origem_autor,
    form.publico_alvo,
    form.subdivisao_literaria,
  ]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const adicionarAssuntoTag = async (textoBruto) => {
    const listaEntrada = String(textoBruto || "")
      .split(/[;,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (listaEntrada.length === 0) return;
    setNovoAssuntoInput("");

    const traduzidas = await traduzirListaAssuntosAsync(listaEntrada);
    if (traduzidas.length === 0) return;

    setForm((prev) => {
      const atuais = Array.isArray(prev.assuntos) ? [...prev.assuntos] : [];
      for (const p of traduzidas) {
        if (!atuais.some((existente) => existente.toLowerCase() === p.toLowerCase())) {
          atuais.push(p);
        }
      }
      return { ...prev, assuntos: atuais };
    });
  };

  const removerAssuntoTag = (tagParaRemover) => {
    setForm((prev) => ({
      ...prev,
      assuntos: (prev.assuntos || []).filter((t) => t !== tagParaRemover),
    }));
  };

  const handleAutorBlur = () => {
    const texto = form.autor_sobrenome.trim();
    if (!texto || texto.includes(",")) return;

    const partes = texto.split(/\s+/);
    if (partes.length > 1) {
      const sufixos = ["FILHO", "NETO", "SOBRINHO", "JUNIOR", "JR"];
      const ultima = partes[partes.length - 1].toUpperCase().replace(".", "");

      let sobrenome = "";
      let prenome = "";

      if (sufixos.includes(ultima) && partes.length >= 2) {
        sobrenome = `${partes[partes.length - 2].toUpperCase()} ${ultima}`;
        prenome = partes.slice(0, -2).join(" ");
      } else {
        sobrenome = partes[partes.length - 1].toUpperCase();
        prenome = partes.slice(0, -1).join(" ");
      }

      setForm((prev) => ({
        ...prev,
        autor_sobrenome: sobrenome,
        autor_nome: prev.autor_nome ? `${prev.autor_nome} ${prenome}`.trim() : prenome,
      }));
    } else {
      setForm((prev) => ({ ...prev, autor_sobrenome: texto.toUpperCase() }));
    }
  };

  const buscarPorIsbn = async () => {
    const isbnLimpo = form.isbn_issn.replace(/[^0-9X]/gi, "");
    if (isbnLimpo.length < 10) {
      setSysStatus({ state: "ERR", code: "ISBN INVÁLIDO", meta: "Mínimo 10 dígitos" });
      return;
    }

    // RESET COMPLETO IMEDIATO DE TODOS OS CAMPOS E CAPA ANTES DA NOVA BUSCA
    setNovoAssuntoInput("");
    setForm({
      ...INITIAL_FORM_OBRA,
      isbn_issn: isbnLimpo,
      capa_url: "",
      titulo: "",
      subtitulo: "",
      autor_sobrenome: "",
      autor_nome: "",
      editora: "",
      ano_publicacao: "",
      paginas: "",
      cdd_manual: "",
      cutter_manual: "",
      subdivisao_literaria: "",
      assuntos: [],
    });
    setPreview({
      cdd_gerado: "869.93",
      cutter_gerado: "---",
      etiqueta_lombada: "869.93 ---",
    });

    setSysStatus({ state: "WORKING", code: "CONSULTANDO ISBN", meta: isbnLimpo });

    try {
      const res = await fetchAutenticado(`${API_URL}/isbn/${isbnLimpo}`);
      const data = await res.json();

      if (!res.ok) {
        setSysStatus({
          state: "ERR",
          code: `STATUS ${res.status}`,
          meta: data.detail || "Não localizado",
        });
        return;
      }

      // Traduz todas as tags/categorias retornadas para Português (Camada 1: Dicionário + Camada 2: Google Translate API)
      const assuntosTraduzidos = await traduzirListaAssuntosAsync(
        Array.isArray(data.assuntos_detectados) ? data.assuntos_detectados : []
      );

      setForm({
        ...INITIAL_FORM_OBRA,
        tipo_acervo: data.tipo_acervo || "livro",
        isbn_issn: isbnLimpo,
        titulo: data.titulo || "",
        subtitulo: data.subtitulo || "",
        autor_sobrenome: data.autor_sobrenome || "",
        autor_nome: data.autor_nome || "",
        editora: data.editora || "",
        local_publicacao: data.local_publicacao || "",
        ano_publicacao: data.ano_publicacao ? String(data.ano_publicacao) : "",
        edicao: "1ª Ed.",
        paginas: data.paginas ? String(data.paginas) : "",
        dimensoes: data.dimensoes || "",
        idioma: "Português",
        capa_url: data.capa_url || "",
        colecao: "Acervo Geral",
        quantidade_exemplares: 1,
        categoria_principal: data.categoria_principal || "literatura",
        genero_literario: data.genero_literario || "romance_ficcao",
        origem_autor: data.origem_autor || "brasileira",
        publico_alvo: data.publico_alvo || "adulto",
        subdivisao_literaria: data.subdivisao_literaria || "",
        cdd_manual:
          data.cdd_oficial && data.publico_alvo !== "infantil" ? data.cdd_oficial : "",
        cutter_manual: "",
        assuntos: assuntosTraduzidos,
      });

      if (data.cdd_sugerido || data.cutter_sugerido) {
        const cddPrev = data.cdd_sugerido || "869.93";
        const cutPrev = data.cutter_sugerido || "---";
        setPreview({
          cdd_gerado: cddPrev,
          cutter_gerado: cutPrev,
          etiqueta_lombada: `${cddPrev} ${cutPrev}`,
        });
      }

      if (data.ja_cadastrado && (!modoEdicao || data.obra_id !== obraEmEdicao.id)) {
        setSysStatus({
          state: "ERR",
          code: "JÁ CADASTRADO",
          meta: `ID #${data.obra_id}`,
        });
      } else {
        setSysStatus({
          state: "OK",
          code: "DADOS CARREGADOS",
          meta: data.fonte || "Base Consultada",
        });
      }
    } catch {
      setSysStatus({ state: "ERR", code: "FALHA DE CONEXÃO", meta: "" });
    }
  };

  const handleUploadCapa = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSysStatus({ state: "WORKING", code: "PROCESSANDO CAPA", meta: "" });
    const formData = new FormData();
    formData.append("arquivo", file);

    try {
      const res = await fetchAutenticado(`${API_URL}/upload-capa`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setForm((prev) => ({ ...prev, capa_url: data.capa_url }));
        setSysStatus({ state: "OK", code: "CAPA ATUALIZADA", meta: "" });
      } else {
        setSysStatus({ state: "ERR", code: `STATUS ${res.status}`, meta: "Erro na imagem" });
      }
    } catch {
      setSysStatus({ state: "ERR", code: "ERRO DE ENVIO", meta: "" });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSysStatus({
      state: "WORKING",
      code: modoEdicao ? "ATUALIZANDO" : "SALVANDO",
      meta: "",
    });

    const pendentes = novoAssuntoInput.trim()
      ? traduzirListaAssuntos(
          novoAssuntoInput
            .split(/[;,]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        )
      : [];
    const assuntosFinais = traduzirListaAssuntos([...(form.assuntos || []), ...pendentes]);

    const payload = {
      ...form,
      isbn_issn: form.isbn_issn.trim() || null,
      subtitulo: form.subtitulo.trim() || null,
      editora: form.editora.trim() || null,
      local_publicacao: (form.local_publicacao || "").trim() || null,
      ano_publicacao: form.ano_publicacao ? Number.parseInt(form.ano_publicacao, 10) : null,
      paginas: form.paginas ? Number.parseInt(form.paginas, 10) : null,
      dimensoes: (form.dimensoes || "").trim() || null,
      quantidade_exemplares: Number.parseInt(form.quantidade_exemplares, 10) || 1,
      cdd_manual: form.cdd_manual.trim() || null,
      cutter_manual: form.cutter_manual.trim() || null,
      assuntos: assuntosFinais,
    };

    try {
      const url = modoEdicao ? `${API_URL}/obras/${obraEmEdicao.id}` : `${API_URL}/obras`;
      const method = modoEdicao ? "PUT" : "POST";

      const res = await fetchAutenticado(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setSysStatus({
          state: "ERR",
          code: `STATUS ${res.status}`,
          meta: data.detail || "Erro ao salvar",
        });
        return;
      }

      setNovoAssuntoInput("");
      setForm((prev) => ({ ...prev, assuntos: assuntosFinais }));

      if (modoEdicao) {
        setSysStatus({
          state: "OK",
          code: "ATUALIZADO",
          meta: `ID #${data.obra_id} [${data.etiqueta_chamada}]`,
        });
      } else {
        setUltimoRegistro(data);
        setSysStatus({
          state: "OK",
          code: "REGISTRADO",
          meta: `ID #${data.obra_id} (${data.tombos_gerados[0]})`,
        });
      }

      if (typeof aoSalvarSucesso === "function") {
        aoSalvarSucesso(data, modoEdicao);
      }
    } catch {
      setSysStatus({ state: "ERR", code: "ERRO DE REDE", meta: "" });
    }
  };

  const limparFormulario = () => {
    setForm({ ...INITIAL_FORM_OBRA, assuntos: [] });
    setNovoAssuntoInput("");
    setPreview({ cdd_gerado: "869.93", cutter_gerado: "---", etiqueta_lombada: "869.93 ---" });
    setSysStatus({ state: "IDLE", code: "PRONTO", meta: "" });
  };

  return (
    <div className="admin-workstation-wrapper">
      <div className="admin-telemetry-bar">
        <div className="admin-telemetry-title">
          <span className="brand-tag">
            {modoEdicao ? `EDIÇÃO DE OBRA #${obraEmEdicao.id}` : "CATALOGAÇÃO"}
          </span>
          <span>
            {modoEdicao
              ? `Editando metadados de "${obraEmEdicao.titulo}"`
              : "Cadastro e Classificação Bibliográfica"}
          </span>
        </div>

        <div className="telemetry">
          {ultimoRegistro && !modoEdicao && (
            <div className="last-commit">
              ÚLTIMO REGISTRO:{" "}
              <a
                href={`/livro/${ultimoRegistro.obra_id}`}
                onClick={(e) => {
                  e.preventDefault();
                  navegarPara(`/livro/${ultimoRegistro.obra_id}`);
                }}
                className="last-commit-link"
                aria-label={`Abrir página do livro cadastrado ${ultimoRegistro.obra_id}`}
              >
                <strong>#{ultimoRegistro.obra_id}</strong> [{ultimoRegistro.etiqueta_chamada}]
              </a>{" "}
              — {ultimoRegistro.tombos_gerados.join(", ")}
            </div>
          )}
          <div className={`status-pill status-${sysStatus.state.toLowerCase()}`} role="status">
            <span className="status-code">{sysStatus.code}</span>
            {sysStatus.meta && <span className="status-meta">{sysStatus.meta}</span>}
          </div>
        </div>
      </div>

      <form
        className="workspace-grid mr-auto"
        onSubmit={handleSubmit}
        aria-label="Formulário de catalogação da obra"
      >
        {/* COLUNA 1: IDENTIFICAÇÃO, AUTORIA, ASSUNTOS E DADOS FÍSICOS */}
        <Win95Window
          as="section"
          title="01 // IDENTIFICAÇÃO E METADADOS"
          icon={FileText}
          bodyClassName="panel-body-col"
        >
          <div className="panel-header">
            <h3>Dados Principais da Obra</h3>
            <div className="panel-header-btns">
              {modoEdicao ? (
                <button
                  type="button"
                  className="btn-ghost win95-raised win95-btn btn-icon-inline"
                  onClick={aoCancelarEdicao}
                  aria-label="Cancelar edição e voltar à listagem"
                >
                  <X size={14} aria-hidden="true" />
                  <span>Cancelar Edição</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-ghost win95-raised win95-btn btn-icon-inline"
                  onClick={limparFormulario}
                  aria-label="Limpar todos os campos do formulário"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Limpar</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid-row cols-3">
            <div className="field">
              <label htmlFor="form-tipo-acervo">Tipo</label>
              <select
                id="form-tipo-acervo"
                name="tipo_acervo"
                value={form.tipo_acervo}
                onChange={handleChange}
                aria-label="Tipo de obra"
              >
                <option value="livro">Livro</option>
                <option value="periodico">Periódico</option>
                <option value="quadrinho">Quadrinho / HQ</option>
              </select>
            </div>

            <div className="field span-2">
              <label htmlFor="form-isbn">ISBN / ISSN</label>
              <div className="input-group">
                <input
                  id="form-isbn"
                  type="text"
                  name="isbn_issn"
                  placeholder="978..."
                  value={form.isbn_issn}
                  onChange={handleChange}
                  aria-label="Código ISBN ou ISSN"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      buscarPorIsbn();
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn-action btn-icon-inline"
                  onClick={buscarPorIsbn}
                  disabled={sysStatus.state === "WORKING"}
                  aria-label="Consultar ISBN nas APIs"
                >
                  <Search size={14} aria-hidden="true" />
                  <span>Buscar ISBN</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid-row cols-3">
            <div className="field span-2">
              <label htmlFor="form-titulo">Título Principal *</label>
              <input
                id="form-titulo"
                type="text"
                name="titulo"
                required
                value={form.titulo}
                onChange={handleChange}
                aria-label="Título principal da obra"
              />
            </div>

            <div className="field">
              <label htmlFor="form-subtitulo">Subtítulo</label>
              <input
                id="form-subtitulo"
                type="text"
                name="subtitulo"
                value={form.subtitulo}
                onChange={handleChange}
                aria-label="Subtítulo da obra"
              />
            </div>
          </div>

          <div className="grid-row cols-2">
            <div className="field">
              <label htmlFor="form-autor-sobrenome">Sobrenome (ou Nome Completo) *</label>
              <input
                id="form-autor-sobrenome"
                type="text"
                name="autor_sobrenome"
                required
                value={form.autor_sobrenome}
                onChange={handleChange}
                onBlur={handleAutorBlur}
                aria-label="Sobrenome ou nome completo do autor"
              />
            </div>

            <div className="field">
              <label htmlFor="form-autor-nome">Prenome / Nome</label>
              <input
                id="form-autor-nome"
                type="text"
                name="autor_nome"
                value={form.autor_nome}
                onChange={handleChange}
                aria-label="Prenome do autor"
              />
            </div>
          </div>

          {/* CAMPO DE ASSUNTOS (ARRAY DE STRINGS / TAGS EM PORTUGUÊS) */}
          <div className="field">
            <label htmlFor="form-assuntos">
              Assuntos / Tags (ex: Ficção Inglesa, Literatura Fantástica)
            </label>
            <div className="input-group">
              <input
                id="form-assuntos"
                type="text"
                placeholder="Digite o assunto composto (ex: Viagem no tempo) e pressione Enter ou vírgula..."
                value={novoAssuntoInput}
                onChange={(e) => setNovoAssuntoInput(e.target.value)}
                aria-label="Digite um assunto ou tag temática para adicionar"
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === "," || e.key === ";") {
                    e.preventDefault();
                    adicionarAssuntoTag(novoAssuntoInput);
                  }
                }}
              />
              <button
                type="button"
                className="btn-action btn-icon-inline"
                onClick={() => adicionarAssuntoTag(novoAssuntoInput)}
                aria-label="Adicionar tag de assunto"
              >
                <Plus size={14} aria-hidden="true" />
                <span>Adicionar</span>
              </button>
            </div>

            {form.assuntos && form.assuntos.length > 0 && (
              <div className="tags-editor-list" aria-label="Lista de assuntos da obra">
                {form.assuntos.map((tag) => (
                  <span key={tag} className="tag-badge-editable">
                    <span>{tag}</span>
                    <button
                      type="button"
                      className="tag-remove-btn"
                      onClick={() => removerAssuntoTag(tag)}
                      aria-label={`Remover assunto ${tag}`}
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="divider" />

          <div className="grid-row cols-3">
            <div className="field">
              <label htmlFor="form-editora">Editora</label>
              <input
                id="form-editora"
                type="text"
                name="editora"
                value={form.editora}
                onChange={handleChange}
                aria-label="Editora"
              />
            </div>

            <div className="field">
              <label htmlFor="form-local-publicacao">Local de Publicação</label>
              <input
                id="form-local-publicacao"
                type="text"
                name="local_publicacao"
                placeholder="Ex: São Paulo, SP"
                value={form.local_publicacao}
                onChange={handleChange}
                aria-label="Local de publicação (Cidade, UF)"
              />
            </div>

            <div className="field">
              <label htmlFor="form-edicao">Edição</label>
              <input
                id="form-edicao"
                type="text"
                name="edicao"
                value={form.edicao}
                onChange={handleChange}
                aria-label="Edição"
              />
            </div>
          </div>

          <div className="grid-row cols-4">
            <div className="field">
              <label htmlFor="form-ano">Ano</label>
              <input
                id="form-ano"
                type="number"
                name="ano_publicacao"
                min="1450"
                max="2035"
                value={form.ano_publicacao}
                onChange={handleChange}
                aria-label="Ano de publicação"
              />
            </div>

            <div className="field">
              <label htmlFor="form-paginas">Páginas</label>
              <input
                id="form-paginas"
                type="number"
                name="paginas"
                min="1"
                value={form.paginas}
                onChange={handleChange}
                aria-label="Número de páginas"
              />
            </div>

            <div className="field">
              <label htmlFor="form-dimensoes">Dimensões</label>
              <input
                id="form-dimensoes"
                type="text"
                name="dimensoes"
                placeholder="Ex: 21 x 14 cm"
                value={form.dimensoes}
                onChange={handleChange}
                aria-label="Dimensões físicas do livro"
              />
            </div>

            <div className="field">
              <label htmlFor="form-idioma">Idioma</label>
              <input
                id="form-idioma"
                type="text"
                name="idioma"
                value={form.idioma}
                onChange={handleChange}
                aria-label="Idioma da publicação"
              />
            </div>

            {!modoEdicao && (
              <div className="field">
                <label htmlFor="form-exemplares">Exemplares</label>
                <input
                  id="form-exemplares"
                  type="number"
                  name="quantidade_exemplares"
                  min="1"
                  max="50"
                  value={form.quantidade_exemplares}
                  onChange={handleChange}
                  aria-label="Quantidade inicial de exemplares físicos"
                />
              </div>
            )}
          </div>
        </Win95Window>

        {/* COLUNA 2: PARÂMETROS DE CLASSIFICAÇÃO E OVERRIDE */}
        <Win95Window
          as="section"
          title="02 // CLASSIFICAÇÃO BIBLIOGRÁFICA (CDD / CUTTER)"
          icon={BookMarked}
          bodyClassName="panel-body-col"
        >

          <div className="grid-row cols-2">
            <div className="field">
              <label htmlFor="form-publico-alvo">Público-Alvo</label>
              <select
                id="form-publico-alvo"
                name="publico_alvo"
                value={form.publico_alvo}
                onChange={handleChange}
                aria-label="Público-alvo"
              >
                <option value="adulto">Adulto / Geral</option>
                <option value="infantil">Infantojuvenil (028.5)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="form-colecao">Coleção / Locação</label>
              <input
                id="form-colecao"
                type="text"
                name="colecao"
                value={form.colecao}
                onChange={handleChange}
                aria-label="Coleção ou localização"
              />
            </div>
          </div>

          <div className="grid-row cols-1">
            <div className="field">
              <label htmlFor="form-categoria">Classe Temática (CDD)</label>
              <select
                id="form-categoria"
                name="categoria_principal"
                value={form.categoria_principal}
                onChange={(e) => {
                  handleChange(e);
                  if (modoEdicao) {
                    setForm((prev) => ({
                      ...prev,
                      categoria_principal: e.target.value,
                      cdd_manual: "",
                    }));
                  }
                }}
                aria-label="Classe temática do CDD"
              >
                <optgroup label="Literatura">
                  <option value="literatura">Literatura (800)</option>
                </optgroup>
                <optgroup label="Ciências Humanas e Sociais">
                  <option value="filosofia">Filosofia (100)</option>
                  <option value="psicologia">Psicologia (150)</option>
                  <option value="autoajuda">Autoajuda (158.1)</option>
                  <option value="etica">Ética (170)</option>
                  <option value="religiao">Religião (200)</option>
                  <option value="teologia_crista">Teologia Cristã (230)</option>
                  <option value="espiritismo">Espiritismo (133.9)</option>
                  <option value="sociologia">Sociologia (301)</option>
                  <option value="politica">Ciência Política (320)</option>
                  <option value="economia">Economia (330)</option>
                  <option value="direito">Direito (340)</option>
                  <option value="administracao_publica">Administração Pública (350)</option>
                  <option value="educacao">Educação / Pedagogia (370)</option>
                  <option value="folclore">Folclore (398)</option>
                </optgroup>
                <optgroup label="História, Geografia e Biografia">
                  <option value="historia_geral">História Geral (909)</option>
                  <option value="historia_antiga">História Antiga (930)</option>
                  <option value="historia_europa">História da Europa (940)</option>
                  <option value="historia_brasil">História do Brasil (981)</option>
                  <option value="historia_rs">História Regional / RS (981.65)</option>
                  <option value="geografia_viagens">Geografia e Viagens (910)</option>
                  <option value="geografia_brasil">Geografia do Brasil (918.1)</option>
                  <option value="biografia">Biografia (920)</option>
                </optgroup>
                <optgroup label="Exatas, Saúde e Tecnologia">
                  <option value="computacao">Computação (004)</option>
                  <option value="programacao">Programação (005)</option>
                  <option value="ciencias">Ciências Naturais (500)</option>
                  <option value="matematica">Matemática (510)</option>
                  <option value="astronomia">Astronomia (520)</option>
                  <option value="fisica">Física (530)</option>
                  <option value="quimica">Química (540)</option>
                  <option value="biologia">Biologia (570)</option>
                  <option value="botanica">Botânica (580)</option>
                  <option value="zoologia">Zoologia (590)</option>
                  <option value="medicina_saude">Medicina e Saúde (610)</option>
                  <option value="engenharia">Engenharia (620)</option>
                  <option value="agricultura">Agricultura (630)</option>
                  <option value="culinaria">Culinária (641.5)</option>
                  <option value="administracao_empresas">Administração e Negócios (658)</option>
                </optgroup>
                <optgroup label="Linguística, Artes e Esportes">
                  <option value="linguistica">Linguística (410)</option>
                  <option value="lingua_portuguesa">Língua Portuguesa (469)</option>
                  <option value="lingua_inglesa">Língua Inglesa (420)</option>
                  <option value="artes">Artes (700)</option>
                  <option value="arquitetura">Arquitetura (720)</option>
                  <option value="quadrinhos_mangas">Quadrinhos / Mangás (741.5)</option>
                  <option value="musica">Música (780)</option>
                  <option value="cinema_teatro">Cinema e Teatro (791)</option>
                  <option value="esportes">Esportes (796)</option>
                  <option value="enciclopedia">Enciclopédias (030)</option>
                  <option value="jornalismo">Jornalismo (070)</option>
                </optgroup>
              </select>
            </div>
          </div>

          {form.categoria_principal === "literatura" &&
            form.publico_alvo !== "infantil" && (
              <div className="sub-panel">
                <div className="grid-row cols-2">
                  <div className="field">
                    <label htmlFor="form-origem">Origem Literária</label>
                    <select
                      id="form-origem"
                      name="origem_autor"
                      value={form.origem_autor}
                      onChange={handleChange}
                      aria-label="Origem literária"
                    >
                      <optgroup label="Língua Portuguesa">
                        <option value="brasileira">Brasileira (869.9)</option>
                        <option value="portuguesa">Portuguesa (869)</option>
                        <option value="angolana_mocambicana">Lusófona Africana (869.89)</option>
                      </optgroup>
                      <optgroup label="Américas e Europa Ocidental">
                        <option value="americana">Norte-Americana (81)</option>
                        <option value="canadense">Canadense (819)</option>
                        <option value="inglesa">Inglesa / Britânica Geral (82)</option>
                        <option value="inglesa_moderna">
                          Ficção Inglesa Moderna — Séculos XX e XXI (823.9)
                        </option>
                        <option value="inglesa_seculo_xxi">
                          Ficção Inglesa Contemporânea — Século XXI (823.92)
                        </option>
                        <option value="alema">Alemã (83)</option>
                        <option value="nordica_escandinava">Nórdica / Escandinava (839.5)</option>
                        <option value="francesa">Francesa (84)</option>
                        <option value="italiana">Italiana (85)</option>
                        <option value="espanhola">Espanhola (86)</option>
                        <option value="latino_americana">Hispano / Latino-Americana (868.99)</option>
                      </optgroup>
                      <optgroup label="Clássica, Leste Europeu e Oriente">
                        <option value="classica_latina">Clássica Latina (87)</option>
                        <option value="classica_grega">Clássica Grega (88)</option>
                        <option value="russa_eslava">Russa / Eslava (891.7)</option>
                        <option value="polonesa_tcheca">Polonesa / Tcheca (891.8)</option>
                        <option value="hebraica_judaica">Hebraica / Judaica (892.4)</option>
                        <option value="arabe">Árabe / Persa (892.7)</option>
                        <option value="chinesa">Chinesa (895.1)</option>
                        <option value="japonesa">Japonesa (895.6)</option>
                        <option value="africana">Africana Geral (896)</option>
                        <option value="outras">Outras Origens (89)</option>
                      </optgroup>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="form-genero">Forma Literária (Tabela 3)</label>
                    <select
                      id="form-genero"
                      name="genero_literario"
                      value={form.genero_literario}
                      onChange={handleChange}
                      aria-label="Forma literária"
                    >
                      <option value="poesia">Poesia (.1)</option>
                      <option value="teatro_drama">Teatro / Drama (.2)</option>
                      <option value="romance_ficcao">Romance / Ficção (.3)</option>
                      <option value="conto_novela">Conto / Novela (.3)</option>
                      <option value="cronica_ensaio">Crônica / Ensaio (.4)</option>
                      <option value="discursos">Discursos / Oratória (.5)</option>
                      <option value="cartas">Cartas / Epistolar (.6)</option>
                      <option value="humor_satira">Humor / Sátira (.7)</option>
                      <option value="miscelanea">Miscelânea / Prosa Poética / Diários (.8)</option>
                      <option value="antologia_colecao">Antologia / Coletânea (.08)</option>
                      <option value="historia_critica">História e Crítica Literária (.09)</option>
                    </select>
                  </div>
                </div>

                <div className="grid-row cols-1" style={{ marginTop: "0.6rem" }}>
                  <div className="field">
                    <label htmlFor="form-subdivisao">
                      Período / Subdivisão Específica (Opcional)
                    </label>
                    <select
                      id="form-subdivisao"
                      name="subdivisao_literaria"
                      value={form.subdivisao_literaria}
                      onChange={handleChange}
                      aria-label="Período literário opcional"
                    >
                      <option value="">Padrão (Sem subdivisão de período)</option>
                      <option value="1">Período 1 — Origens / Idade Média (.x1)</option>
                      <option value="2">Período 2 — Renascimento / Quinhentismo (.x2)</option>
                      <option value="3">Período 3 — Seiscentismo / Barroco (.x3)</option>
                      <option value="4">Período 4 — Setecentismo / Neoclassicismo (.x4)</option>
                      <option value="5">Período 5 — Século XIX / Romantismo (.x5)</option>
                      <option value="6">Período 6 — Realismo / Simbolismo (.x6)</option>
                      <option value="7">Período 7 — Modernismo / Século XX (.x7)</option>
                      <option value="8">Período 8 — Contemporâneo (.x8)</option>
                      <option value="9">
                        Período 9 — Autores Modernos: Séculos XX e XXI (.x9 — Ex: 823.9)
                      </option>
                      <option value="92">
                        Período 92 — Século XXI: A partir dos anos 2000 (.x92 — Ex: 823.92)
                      </option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          <div className="divider" />

          <div className="panel-header">
            <h3>Classificação Manual (Opcional)</h3>
          </div>

          <div className="grid-row cols-2">
            <div className="field">
              <label htmlFor="form-cdd-manual">CDD Manual</label>
              <input
                id="form-cdd-manual"
                type="text"
                name="cdd_manual"
                placeholder={preview.cdd_gerado}
                value={form.cdd_manual}
                onChange={handleChange}
                aria-label="Código CDD manual"
              />
            </div>

            <div className="field">
              <label htmlFor="form-cutter-manual">Cutter Manual</label>
              <input
                id="form-cutter-manual"
                type="text"
                name="cutter_manual"
                placeholder={preview.cutter_gerado}
                value={form.cutter_manual}
                onChange={handleChange}
                aria-label="Código Cutter manual"
              />
            </div>
          </div>

          <div className="abnt-box win95-sunken">
            <span className="abnt-label">ENTRADA DE AUTOR (ABNT)</span>
            <span className="abnt-value">
              {form.autor_sobrenome
                ? `${form.autor_sobrenome}${form.autor_nome ? `, ${form.autor_nome}` : ""}`
                : "—"}
            </span>
          </div>
        </Win95Window>

        {/* COLUNA 3: CAPA WEBP, LOMBADA E AÇÃO DE GRAVAÇÃO */}
        <Win95Window
          as="section"
          title="03 // INSPEÇÃO VISUAL & GRAVAÇÃO"
          icon={Eye}
          bodyClassName="panel-body-col preview-column"
        >
          <div className="inspection-split">
            <div className="cover-slot">
              {form.capa_url ? (
                <img
                  src={resolverUrlCapa(form.capa_url)}
                  alt="Pré-visualização da capa"
                  className="cover-img win95-sunken"
                />
              ) : (
                <div className="cover-empty win95-sunken">SEM CAPA</div>
              )}
              <label
                className="btn-upload win95-raised win95-btn btn-icon-inline"
                aria-label="Fazer upload de capa em WebP"
              >
                <Upload size={13} aria-hidden="true" />
                <span>Enviar Capa</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadCapa}
                  hidden
                  aria-label="Selecionar imagem de capa"
                />
              </label>
            </div>

            <div className="spine-wrapper">
              <div
                className="spine-tag win95-sunken"
                aria-label="Pré-visualização da etiqueta de lombada"
              >
                <div className="spine-top">{form.colecao.toUpperCase()}</div>
                <div className="spine-cdd">{form.cdd_manual || preview.cdd_gerado}</div>
                <div className="spine-cutter">{form.cutter_manual || preview.cutter_gerado}</div>
                <div className="spine-ex">{form.ano_publicacao || "ex. 1"}</div>
              </div>
            </div>
          </div>

          <div className="commit-zone">
            <button
              type="submit"
              className="btn-primary win95-raised win95-btn btn-icon-inline-center"
              disabled={sysStatus.state === "WORKING"}
              aria-label={
                modoEdicao ? "Salvar alterações da obra" : "Gravar nova obra no acervo"
              }
            >
              <Save size={16} aria-hidden="true" />
              <span>
                {sysStatus.state === "WORKING"
                  ? "PROCESSANDO..."
                  : modoEdicao
                  ? "SALVAR ALTERAÇÕES DA OBRA"
                  : "GRAVAR NO ACERVO"}
              </span>
            </button>
          </div>
        </Win95Window>
      </form>
    </div>
  );
}
