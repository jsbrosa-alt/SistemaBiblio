import { useState, useEffect, useCallback } from "react";
import { Upload, ArrowLeft, X, Plus, Trash2, Save, FileCode, Map as MapIcon, Sliders } from "lucide-react";
import {
  API_URL,
  SVG_PLANTA_MODELO,
  REGRAS_CDD_EXEMPLO_PADRAO,
  extrairElementosMapeaveisSvg,
  fetchAutenticado,
} from "../api";
import VisualizadorMapaSvg from "../components/VisualizadorMapaSvg";
import Win95Window from "../components/Win95Window";

export default function PaginaAdminMapa({ navegarPara, aoSessaoExpirada }) {
  const [svgXml, setSvgXml] = useState("");
  const [nomeMapa, setNomeMapa] = useState("");
  const [regras, setRegras] = useState([]);
  const [elementosDetectados, setElementosDetectados] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState({ tipo: "", texto: "" });

  const [elementoSelecionado, setElementoSelecionado] = useState(null);
  const [formRegra, setFormRegra] = useState({
    nome_estante: "",
    cdd_inicio: "",
    cdd_fim: "",
    cdds_especificos: [],
    descricao: "",
  });
  const [novoCddEspecifico, setNovoCddEspecifico] = useState("");
  const [salvandoRegra, setSalvandoRegra] = useState(false);

  const carregarMapaDoBanco = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await fetch(`${API_URL}/mapa`);
      if (res.ok) {
        const data = await res.json();
        const xmlRecebido = (data.svg_xml || "").trim();
        const regrasRecebidas = Array.isArray(data.regras) ? data.regras : [];
        if (xmlRecebido) {
          setSvgXml(xmlRecebido);
          setNomeMapa(data.nome || "Planta Principal da Biblioteca");
          setRegras(regrasRecebidas.length > 0 ? regrasRecebidas : REGRAS_CDD_EXEMPLO_PADRAO);
          setElementosDetectados(extrairElementosMapeaveisSvg(xmlRecebido));
        } else {
          setSvgXml(SVG_PLANTA_MODELO);
          setNomeMapa("Planta Principal da Biblioteca — 5 Estantes");
          setRegras(REGRAS_CDD_EXEMPLO_PADRAO);
          setElementosDetectados(extrairElementosMapeaveisSvg(SVG_PLANTA_MODELO));
        }
      }
    } catch {
      setSvgXml(SVG_PLANTA_MODELO);
      setNomeMapa("Planta Principal da Biblioteca — 5 Estantes");
      setRegras(REGRAS_CDD_EXEMPLO_PADRAO);
      setElementosDetectados(extrairElementosMapeaveisSvg(SVG_PLANTA_MODELO));
      setMensagem({ tipo: "erro", texto: "Falha ao carregar o mapa SVG do servidor. Exibindo planta padrão." });
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarMapaDoBanco();
  }, [carregarMapaDoBanco]);

  const selecionarElemento = useCallback(
    (idElemento, tagElemento = "svg") => {
      setElementoSelecionado({ id: idElemento, tag: tagElemento });
      const existente = regras.find((r) => r.svg_element_id === idElemento);
      if (existente) {
        setFormRegra({
          nome_estante: existente.nome_estante || "",
          cdd_inicio: existente.cdd_inicio || "",
          cdd_fim: existente.cdd_fim || "",
          cdds_especificos: Array.isArray(existente.cdds_especificos)
            ? [...existente.cdds_especificos]
            : [],
          descricao: existente.descricao || "",
        });
      } else {
        setFormRegra({
          nome_estante: "",
          cdd_inicio: "",
          cdd_fim: "",
          cdds_especificos: [],
          descricao: "",
        });
      }
      setNovoCddEspecifico("");
    },
    [regras]
  );

  const handleUploadSvg = async (e) => {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;

    const formData = new FormData();
    formData.append("arquivo", arquivo);

    try {
      const res = await fetchAutenticado(`${API_URL}/mapa/upload`, {
        method: "POST",
        body: formData,
      });
      if (res.status === 401) {
        if (typeof aoSessaoExpirada === "function") aoSessaoExpirada();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setMensagem({ tipo: "erro", texto: data.detail || "Erro ao enviar arquivo SVG." });
        return;
      }

      setSvgXml(data.svg_xml || "");
      setNomeMapa(data.nome || arquivo.name);
      setElementosDetectados(extrairElementosMapeaveisSvg(data.svg_xml || ""));
      setElementoSelecionado(null);
      setMensagem({
        tipo: "ok",
        texto: `Planta "${data.nome}" salva no banco. Clique em qualquer elemento com ID no mapa para configurar o CDD.`,
      });
    } catch {
      setMensagem({ tipo: "erro", texto: "Falha de conexão ao enviar o arquivo .svg." });
    }
  };

  const carregarPlantaModelo = async () => {
    try {
      const res = await fetchAutenticado(`${API_URL}/mapa/exemplo`, {
        method: "POST",
      });
      if (res.status === 401) {
        if (typeof aoSessaoExpirada === "function") aoSessaoExpirada();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        const xmlNovo = data.svg_xml || SVG_PLANTA_MODELO;
        const regrasNovas = Array.isArray(data.regras) && data.regras.length > 0
          ? data.regras
          : REGRAS_CDD_EXEMPLO_PADRAO;
        setSvgXml(xmlNovo);
        setNomeMapa(data.nome || "Planta Principal da Biblioteca — 5 Estantes");
        setRegras(regrasNovas);
        setElementosDetectados(extrairElementosMapeaveisSvg(xmlNovo));
        setElementoSelecionado(null);
        setMensagem({
          tipo: "ok",
          texto: "Planta SVG de exemplo com 5 estantes e regras de CDD (000 a 999.99) carregada com sucesso.",
        });
      }
    } catch {
      setSvgXml(SVG_PLANTA_MODELO);
      setNomeMapa("Planta Principal da Biblioteca — 5 Estantes");
      setRegras(REGRAS_CDD_EXEMPLO_PADRAO);
      setElementosDetectados(extrairElementosMapeaveisSvg(SVG_PLANTA_MODELO));
      setMensagem({ tipo: "erro", texto: "Não foi possível sincronizar com o servidor, planta carregada localmente." });
    }
  };

  const adicionarCddEspecifico = () => {
    const partes = novoCddEspecifico
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (partes.length === 0) return;

    setFormRegra((prev) => {
      const atuais = [...prev.cdds_especificos];
      for (const p of partes) {
        if (!atuais.some((x) => x.toUpperCase() === p.toUpperCase())) {
          atuais.push(p);
        }
      }
      return { ...prev, cdds_especificos: atuais };
    });
    setNovoCddEspecifico("");
  };

  const removerCddEspecifico = (cddRemover) => {
    setFormRegra((prev) => ({
      ...prev,
      cdds_especificos: prev.cdds_especificos.filter((c) => c !== cddRemover),
    }));
  };

  const salvarRegraElemento = async (e) => {
    e.preventDefault();
    if (!elementoSelecionado) return;

    const cddsFinais = [...formRegra.cdds_especificos];
    if (novoCddEspecifico.trim()) {
      for (const p of novoCddEspecifico
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)) {
        if (!cddsFinais.some((x) => x.toUpperCase() === p.toUpperCase())) {
          cddsFinais.push(p);
        }
      }
    }

    setSalvandoRegra(true);
    try {
      const res = await fetchAutenticado(
        `${API_URL}/mapa/regras/${encodeURIComponent(elementoSelecionado.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...formRegra,
            cdds_especificos: cddsFinais,
          }),
        }
      );

      if (res.status === 401) {
        if (typeof aoSessaoExpirada === "function") aoSessaoExpirada();
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setMensagem({ tipo: "erro", texto: data.detail || "Erro ao salvar regra de CDD." });
        return;
      }

      setRegras((prev) => {
        const filtradas = prev.filter((r) => r.svg_element_id !== data.svg_element_id);
        return [...filtradas, data].sort((a, b) =>
          a.svg_element_id.localeCompare(b.svg_element_id)
        );
      });
      setFormRegra((prev) => ({ ...prev, cdds_especificos: cddsFinais }));
      setNovoCddEspecifico("");
      setMensagem({
        tipo: "ok",
        texto: `Mapeamento salvo para o elemento #${data.svg_element_id}.`,
      });
    } catch {
      setMensagem({ tipo: "erro", texto: "Falha de rede ao salvar a regra da estante." });
    } finally {
      setSalvandoRegra(false);
    }
  };

  const excluirRegraElemento = async () => {
    if (!elementoSelecionado) return;
    try {
      const res = await fetchAutenticado(
        `${API_URL}/mapa/regras/${encodeURIComponent(elementoSelecionado.id)}`,
        { method: "DELETE" }
      );
      if (res.status === 401) {
        if (typeof aoSessaoExpirada === "function") aoSessaoExpirada();
        return;
      }
      if (res.ok) {
        setRegras((prev) =>
          prev.filter((r) => r.svg_element_id !== elementoSelecionado.id)
        );
        setFormRegra({
          nome_estante: "",
          cdd_inicio: "",
          cdd_fim: "",
          cdds_especificos: [],
          descricao: "",
        });
        setMensagem({
          tipo: "ok",
          texto: `Regra removida do elemento #${elementoSelecionado.id}.`,
        });
      }
    } catch {
      setMensagem({ tipo: "erro", texto: "Erro ao remover mapeamento." });
    }
  };

  const mapaRegrasPorId = new window.Map((regras || []).map((r) => [r.svg_element_id, r]));
  const possuiRegraAtual = elementoSelecionado && mapaRegrasPorId.has(elementoSelecionado.id);

  return (
    <div className="public-container">
      {/* CABEÇALHO DO EDITOR DE MAPA SVG EM BARRA DE JANELA */}
      <Win95Window
        title="MAPEAMENTO DE ESTANTES DA BIBLIOTECA (SVG <-> CDD)"
        icon={MapIcon}
        className="map-header-window"
      >
        <div className="admin-page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1>Editor de Mapa SVG da Biblioteca</h1>
            <p className="section-subtitle">
              Faça upload da planta <code>.svg</code> e clique em qualquer estante (
              <code>&lt;rect&gt;</code>, <code>&lt;path&gt;</code>, <code>&lt;g&gt;</code> ou{" "}
              <code>&lt;polygon&gt;</code> com <code>id</code>) para vincular intervalos ou
              códigos CDD.
            </p>
          </div>

          <div className="admin-header-actions">
            <label
              className="btn-primary-action win95-raised win95-btn btn-icon-inline"
              aria-label="Fazer upload de arquivo SVG da planta"
            >
              <Upload size={15} aria-hidden="true" />
              <span>Upload Planta (.svg)</span>
              <input
                type="file"
                accept=".svg,image/svg+xml"
                onChange={handleUploadSvg}
                hidden
                aria-label="Selecionar arquivo SVG do computador"
              />
            </label>

            <button
              type="button"
              className="btn-ghost win95-raised win95-btn btn-icon-inline"
              onClick={carregarPlantaModelo}
              aria-label="Carregar planta SVG de exemplo com estantes identificadas"
            >
              <FileCode size={15} aria-hidden="true" />
              <span>Carregar Planta de Exemplo</span>
            </button>

            <button
              type="button"
              className="btn-ghost win95-raised win95-btn btn-icon-inline"
              onClick={() => navegarPara("/admin")}
              aria-label="Voltar para a tabela administrativa do acervo"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Voltar ao Painel</span>
            </button>
          </div>
        </div>
      </Win95Window>

      {mensagem.texto && (
        <div
          className={`alert-banner win95-sunken ${
            mensagem.tipo === "erro" ? "alert-err" : "alert-ok"
          }`}
          role="alert"
        >
          <span>{mensagem.texto}</span>
          <button
            type="button"
            onClick={() => setMensagem({ tipo: "", texto: "" })}
            aria-label="Fechar aviso"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      {carregando ? (
        <div className="state-box win95-sunken" role="status">
          Carregando planta baixa e regras de estantes...
        </div>
      ) : !svgXml ? (
        <div className="state-box win95-sunken">
          <p>Nenhum arquivo SVG foi enviado ainda para a planta da biblioteca.</p>
          <p className="muted-note" style={{ marginTop: "0.4rem" }}>
            Envie um arquivo <code>.svg</code> onde as estantes possuam atributo{" "}
            <code>id</code> (ex: <code>id=&quot;estante-01&quot;</code>) ou carregue a planta
            modelo para iniciar.
          </p>
          <div
            style={{
              marginTop: "1rem",
              display: "flex",
              gap: "0.75rem",
              justifyContent: "center",
            }}
          >
            <button
              type="button"
              className="btn-primary-inline win95-raised win95-btn btn-icon-inline"
              onClick={carregarPlantaModelo}
              aria-label="Carregar planta SVG modelo agora"
            >
              <FileCode size={15} aria-hidden="true" />
              <span>Carregar Planta SVG Modelo</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="svg-editor-layout">
          {/* ÁREA CENTRAL: JANELA DO VISUALIZADOR INTERATIVO DO SVG */}
          <Win95Window
            as="section"
            title={`PLANTA ATIVA: ${(nomeMapa || "BIBLIOTECA").toUpperCase()} (${elementosDetectados.length} ESTANTES)`}
            icon={MapIcon}
            bodyClassName="panel-body-col"
            aria-label="Planta SVG interativa"
          >
            <div className="panel-header">
              <h3>Clique em uma estante para editar a regra de CDD</h3>
              <div className="svg-legend-inline">
                <span>
                  <i className="dot-green" /> Mapeado ({regras.length})
                </span>
                <span>
                  <i className="dot-gold" /> Selecionado
                </span>
              </div>
            </div>

            <VisualizadorMapaSvg
              svgXml={svgXml}
              regras={regras}
              modo="editor"
              elementoSelecionadoId={elementoSelecionado?.id || ""}
              aoClicarElemento={selecionarElemento}
            />

            {/* LISTA DE ELEMENTOS DETECTADOS PELO PARSER (<rect>, <path>, <g>, <polygon> COM ID) */}
            <div className="detected-elements-box">
              <h4>
                Elementos Gráficos Identificados no SVG ({elementosDetectados.length})
              </h4>
              <div className="detected-chips-wrap">
                {elementosDetectados.map((item) => {
                  const regra = mapaRegrasPorId.get(item.id);
                  const selecionado = elementoSelecionado?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`detected-id-chip win95-raised win95-btn ${
                        regra ? "mapped" : ""
                      } ${selecionado ? "selected" : ""}`}
                      onClick={() => selecionarElemento(item.id, item.tag)}
                      aria-label={`Selecionar elemento SVG ${item.id} (${item.tag})`}
                    >
                      <code>#{item.id}</code>
                      <span className="tag-type">&lt;{item.tag}&gt;</span>
                      {regra && (
                        <span className="chip-rule-summary">
                          {regra.cdd_inicio || regra.cdd_fim
                            ? `${regra.cdd_inicio || "000"} a ${regra.cdd_fim || "999"}`
                            : (regra.cdds_especificos || []).join(", ")}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </Win95Window>

          {/* PAINEL LATERAL DE VINCULAÇÃO DE REGRA DE CDD AO ID DO SVG */}
          <Win95Window
            as="aside"
            title="REGRA DE LOCALIZAÇÃO (CDD)"
            icon={Sliders}
            className="w-96 min-w-[380px] svg-rule-sidebar-window"
            bodyClassName="panel-body-col"
            aria-label="Configuração de regra de CDD da estante"
          >
            {!elementoSelecionado ? (
              <div className="empty-rule-prompt win95-sunken">
                <p>
                  Clique em qualquer elemento do mapa SVG à esquerda (ex:{" "}
                  <code>id=&quot;estante-01&quot;</code>) para vincular um intervalo de CDD ou
                  códigos específicos.
                </p>
              </div>
            ) : (
              <form className="rule-form" onSubmit={salvarRegraElemento}>
                <div className="selected-element-banner win95-sunken">
                  <span>ELEMENTO SVG SELECIONADO</span>
                  <strong>
                    #{elementoSelecionado.id} <small>(&lt;{elementoSelecionado.tag}&gt;)</small>
                  </strong>
                </div>

                <div className="field">
                  <label htmlFor="regra-nome">Nome / Rótulo da Estante (Opcional)</label>
                  <input
                    id="regra-nome"
                    type="text"
                    className="win95-sunken"
                    placeholder="Ex: Estante 01 — Literatura Brasileira"
                    value={formRegra.nome_estante}
                    onChange={(e) =>
                      setFormRegra((prev) => ({ ...prev, nome_estante: e.target.value }))
                    }
                    aria-label="Nome amigável da estante"
                  />
                </div>

                <div className="sub-panel win95-sunken">
                  <span className="filter-label">Opção A: Intervalo de CDD</span>
                  <div className="grid-row cols-2 grid-cols-2 gap-3" style={{ marginTop: "0.4rem" }}>
                    <div className="field min-w-0">
                      <label htmlFor="regra-cdd-ini">CDD Inicial</label>
                      <input
                        id="regra-cdd-ini"
                        type="text"
                        className="win95-sunken w-full min-w-0 box-border"
                        placeholder="Ex: 800"
                        value={formRegra.cdd_inicio}
                        onChange={(e) =>
                          setFormRegra((prev) => ({ ...prev, cdd_inicio: e.target.value }))
                        }
                        aria-label="Código CDD inicial do intervalo"
                      />
                    </div>
                    <div className="field min-w-0">
                      <label htmlFor="regra-cdd-fim">CDD Final</label>
                      <input
                        id="regra-cdd-fim"
                        type="text"
                        className="win95-sunken w-full min-w-0 box-border"
                        placeholder="Ex: 899.99"
                        value={formRegra.cdd_fim}
                        onChange={(e) =>
                          setFormRegra((prev) => ({ ...prev, cdd_fim: e.target.value }))
                        }
                        aria-label="Código CDD final do intervalo"
                      />
                    </div>
                  </div>
                </div>

                <div className="sub-panel win95-sunken">
                  <span className="filter-label">Opção B: Lista de CDDs Específicos</span>
                  <div className="input-group" style={{ marginTop: "0.4rem" }}>
                    <input
                      type="text"
                      className="win95-sunken"
                      placeholder="Ex: 028.5, 741.5"
                      value={novoCddEspecifico}
                      onChange={(e) => setNovoCddEspecifico(e.target.value)}
                      aria-label="Adicionar código CDD específico"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          adicionarCddEspecifico();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn-action win95-raised win95-btn btn-icon-inline"
                      onClick={adicionarCddEspecifico}
                      aria-label="Incluir CDD específico na lista"
                    >
                      <Plus size={14} aria-hidden="true" />
                      <span>CDD</span>
                    </button>
                  </div>

                  {formRegra.cdds_especificos.length > 0 && (
                    <div className="tags-editor-list">
                      {formRegra.cdds_especificos.map((cod) => (
                        <span key={cod} className="tag-badge-editable win95-raised">
                          <span>{cod}</span>
                          <button
                            type="button"
                            className="tag-remove-btn"
                            onClick={() => removerCddEspecifico(cod)}
                            aria-label={`Remover CDD específico ${cod}`}
                          >
                            <X size={12} aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rule-actions-col">
                  <button
                    type="submit"
                    className="btn-primary win95-raised win95-btn btn-icon-inline-center"
                    disabled={salvandoRegra}
                    aria-label="Salvar regra de localização desta estante no banco"
                  >
                    <Save size={15} aria-hidden="true" />
                    <span>{salvandoRegra ? "Salvando..." : "Salvar Vínculo no Banco"}</span>
                  </button>

                  {possuiRegraAtual && (
                    <button
                      type="button"
                      className="btn-danger-outline win95-raised win95-btn btn-icon-inline-center"
                      onClick={excluirRegraElemento}
                      aria-label="Remover vínculo de CDD deste elemento SVG"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Remover Mapeamento deste ID</span>
                    </button>
                  )}
                </div>
              </form>
            )}
          </Win95Window>
        </div>
      )}
    </div>
  );
}
