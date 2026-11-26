import { useState, useEffect, useCallback } from "react";
import {
  Database,
  Edit3,
  PlusCircle,
  Map as MapIcon,
  Download,
  Upload,
  FileSpreadsheet,
  BookCheck,
  RotateCcw,
  X,
  Trash2,
  Plus,
  Minus,
  Layers,
} from "lucide-react";
import { API_URL, fetchAutenticado, obterTokenAdmin, traduzirListaAssuntos } from "../api";
import FormularioObraAdmin from "../components/FormularioObraAdmin";
import Win95Window from "../components/Win95Window";

const FORM_EMPRESTIMO_INICIAL = {
  livro_id: "",
  nome_leitor: "",
  cpf: "",
  endereco: "",
  numero_contato: "",
  email: "",
  prazo_dias: 7,
};

function sanitizarNomeLeitor(valor) {
  return String(valor || "")
    .replace(/[<>;'"`]|--|\d/g, "")
    .replace(/[^a-zA-ZÀ-ÖØ-öø-ÿ\s]/g, "")
    .replace(/\s{2,}/g, " ")
    .slice(0, 100);
}

function formatarMascaraCpf(valor) {
  const digitos = String(valor || "")
    .replace(/\D/g, "")
    .slice(0, 11);
  if (digitos.length <= 3) return digitos;
  if (digitos.length <= 6) return `${digitos.slice(0, 3)}.${digitos.slice(3)}`;
  if (digitos.length <= 9) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`;
  }
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(
    9,
    11
  )}`;
}

function formatarMascaraTelefone(valor) {
  const digitos = String(valor || "")
    .replace(/\D/g, "")
    .slice(0, 11);
  if (digitos.length === 0) return "";
  if (digitos.length <= 2) return `(${digitos}`;
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6, 10)}`;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7, 11)}`;
}

function sanitizarEmailLeitor(valor) {
  return String(valor || "")
    .trim()
    .replace(/\s+/g, "")
    .replace(/[<>;'"]/g, "")
    .slice(0, 120);
}

function sanitizarEnderecoLeitor(valor) {
  return String(valor || "")
    .replace(/<[^>]*>/g, "")
    .replace(/[<>;]|--/g, "")
    .slice(0, 180);
}

function extrairMensagemErroBackend(data, fallback) {
  if (!data) return fallback;
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    const msg = data.detail[0]?.msg || "";
    return msg.replace(/^Value error,\s*/i, "") || fallback;
  }
  return fallback;
}

export default function PaginaAdmin({ navegarPara, aoSessaoExpirada }) {
  const [abaAtiva, setAbaAtiva] = useState("tabela");
  const [obraEmEdicao, setObraEmEdicao] = useState(null);

  const [obras, setObras] = useState([]);
  const [buscaRapida, setBuscaRapida] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [selecionados, setSelecionados] = useState([]);
  const [aviso, setAviso] = useState({ tipo: "", texto: "" });

  const [novoTipoBulk, setNovoTipoBulk] = useState("livro");
  const [assuntoBulk, setAssuntoBulk] = useState("");
  const [executandoBulk, setExecutandoBulk] = useState(false);
  const [importandoCsv, setImportandoCsv] = useState(false);

  const [obraModalExemplares, setObraModalExemplares] = useState(null);
  const [qtdNovosExemplares, setQtdNovosExemplares] = useState(1);

  const [emprestimos, setEmprestimos] = useState([]);
  const [carregandoEmprestimos, setCarregandoEmprestimos] = useState(false);
  const [salvandoEmprestimo, setSalvandoEmprestimo] = useState(false);
  const [emprestimoEmEdicao, setEmprestimoEmEdicao] = useState(null);
  const [formEmprestimo, setFormEmprestimo] = useState(FORM_EMPRESTIMO_INICIAL);

  const carregarAcervoAdmin = useCallback(
    async (termo = "") => {
      setCarregando(true);
      try {
        const params = termo.trim() ? `?q=${encodeURIComponent(termo.trim())}` : "";
        const res = await fetchAutenticado(`${API_URL}/admin/obras${params}`);
        if (res.status === 401) {
          if (typeof aoSessaoExpirada === "function") aoSessaoExpirada();
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setObras(Array.isArray(data) ? data : []);
        }
      } catch {
        setAviso({ tipo: "erro", texto: "Erro ao consultar acervo no servidor." });
      } finally {
        setCarregando(false);
      }
    },
    [aoSessaoExpirada]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      carregarAcervoAdmin(buscaRapida);
    }, 180);
    return () => clearTimeout(timer);
  }, [buscaRapida, carregarAcervoAdmin]);

  const todosVisiveisSelecionados =
    obras.length > 0 && obras.every((o) => selecionados.includes(o.id));

  const alternarSelecaoTodos = () => {
    if (todosVisiveisSelecionados) {
      const idsVisiveis = new Set(obras.map((o) => o.id));
      setSelecionados((prev) => prev.filter((id) => !idsVisiveis.has(id)));
    } else {
      const uniao = new Set([...selecionados, ...obras.map((o) => o.id)]);
      setSelecionados(Array.from(uniao));
    }
  };

  const alternarSelecaoIndividual = (obraId) => {
    setSelecionados((prev) =>
      prev.includes(obraId) ? prev.filter((id) => id !== obraId) : [...prev, obraId]
    );
  };

  const iniciarNovoCadastro = () => {
    setObraEmEdicao(null);
    setAbaAtiva("formulario");
  };

  const iniciarEdicaoObra = (obra) => {
    setObraEmEdicao(obra);
    setAbaAtiva("formulario");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const excluirObraIndividual = async (obra) => {
    const confirmar = window.confirm(
      `Tem certeza que deseja excluir permanentemente "${obra.titulo}" e seus ${obra.total_exemplares} exemplar(es)?`
    );
    if (!confirmar) return;

    try {
      const res = await fetchAutenticado(`${API_URL}/obras/${obra.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        if (typeof aoSessaoExpirada === "function") aoSessaoExpirada();
        return;
      }
      if (res.ok) {
        setSelecionados((prev) => prev.filter((id) => id !== obra.id));
        setAviso({ tipo: "ok", texto: `Obra "${obra.titulo}" excluída com sucesso.` });
        carregarAcervoAdmin(buscaRapida);
      }
    } catch {
      setAviso({ tipo: "erro", texto: "Falha ao excluir a obra." });
    }
  };

  const abrirModalExemplares = (obra) => {
    setObraModalExemplares(obra);
    setQtdNovosExemplares(1);
  };

  const recarregarObraDoModal = async (obraId) => {
    const res = await fetch(`${API_URL}/obras/${obraId}`);
    if (res.ok) {
      const atualizada = await res.json();
      setObraModalExemplares(atualizada);
      setObras((prev) => prev.map((o) => (o.id === obraId ? atualizada : o)));
    }
  };

  const adicionarExemplaresNoModal = async (e) => {
    e.preventDefault();
    if (!obraModalExemplares) return;
    try {
      const res = await fetchAutenticado(
        `${API_URL}/obras/${obraModalExemplares.id}/exemplares`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantidade: Number(qtdNovosExemplares) || 1 }),
        }
      );
      if (res.ok) {
        await recarregarObraDoModal(obraModalExemplares.id);
        setQtdNovosExemplares(1);
      }
    } catch {
      setAviso({ tipo: "erro", texto: "Erro ao adicionar exemplares." });
    }
  };

  const alterarStatusExemplar = async (exemplarId, novoStatus) => {
    if (!obraModalExemplares) return;
    try {
      const res = await fetchAutenticado(`${API_URL}/exemplares/${exemplarId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: novoStatus }),
      });
      if (res.ok) {
        await recarregarObraDoModal(obraModalExemplares.id);
      }
    } catch {
      // Silencioso
    }
  };

  const removerExemplarFisico = async (exemplar) => {
    if (!obraModalExemplares) return;
    const confirmar = window.confirm(`Remover o exemplar físico ${exemplar.codigo_tombo}?`);
    if (!confirmar) return;

    try {
      const res = await fetchAutenticado(`${API_URL}/exemplares/${exemplar.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await recarregarObraDoModal(obraModalExemplares.id);
      }
    } catch {
      // Silencioso
    }
  };

  const dispararBulkAction = async (acao, valor = null) => {
    if (selecionados.length === 0) return;

    if (acao === "excluir") {
      const confirmar = window.confirm(
        `Confirma a exclusão em massa de ${selecionados.length} obra(s) selecionada(s)?`
      );
      if (!confirmar) return;
    }

    if (
      (acao === "adicionar_assunto" || acao === "remover_assunto") &&
      !String(valor || "").trim()
    ) {
      setAviso({
        tipo: "erro",
        texto: "Digite uma tag de assunto para aplicar a ação em massa.",
      });
      return;
    }

    setExecutandoBulk(true);
    try {
      const res = await fetchAutenticado(`${API_URL}/obras/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          obra_ids: selecionados,
          acao,
          valor,
        }),
      });
      if (res.status === 401) {
        if (typeof aoSessaoExpirada === "function") aoSessaoExpirada();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAviso({ tipo: "erro", texto: data.detail || "Falha ao executar ação em massa." });
        return;
      }

      setAviso({ tipo: "ok", texto: data.mensagem });
      if (acao === "excluir") {
        setSelecionados([]);
      }
      if (acao === "adicionar_assunto" || acao === "remover_assunto") {
        setAssuntoBulk("");
      }
      await carregarAcervoAdmin(buscaRapida);
    } catch {
      setAviso({ tipo: "erro", texto: "Erro de conexão durante a operação em massa." });
    } finally {
      setExecutandoBulk(false);
    }
  };

  const exportarDados = (formato) => {
    const token = obterTokenAdmin();
    window.open(
      `${API_URL}/admin/exportar?formato=${encodeURIComponent(
        formato
      )}&token=${encodeURIComponent(token)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const baixarModeloCsv = () => {
    const token = obterTokenAdmin();
    window.open(
      `${API_URL}/admin/modelo-csv?token=${encodeURIComponent(token)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleImportarCsv = async (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;

    const formData = new FormData();
    formData.append("arquivo", arquivo);

    setImportandoCsv(true);
    try {
      const res = await fetchAutenticado(`${API_URL}/admin/importar-csv`, {
        method: "POST",
        body: formData,
      });
      if (res.status === 401) {
        if (typeof aoSessaoExpirada === "function") aoSessaoExpirada();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAviso({ tipo: "erro", texto: data.detail || "Falha ao importar planilha CSV." });
        return;
      }
      setAviso({ tipo: "ok", texto: data.mensagem || "Catálogo importado com sucesso." });
      await carregarAcervoAdmin(buscaRapida);
    } catch {
      setAviso({ tipo: "erro", texto: "Erro de comunicação ao importar o arquivo CSV." });
    } finally {
      setImportandoCsv(false);
    }
  };

  const carregarEmprestimos = useCallback(async () => {
    setCarregandoEmprestimos(true);
    try {
      const res = await fetchAutenticado(`${API_URL}/emprestimos`);
      if (res.status === 401) {
        if (typeof aoSessaoExpirada === "function") aoSessaoExpirada();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setEmprestimos(Array.isArray(data) ? data : []);
      } else {
        setEmprestimos([]);
      }
    } catch {
      setEmprestimos([]);
    } finally {
      setCarregandoEmprestimos(false);
    }
  }, [aoSessaoExpirada]);

  useEffect(() => {
    carregarEmprestimos();
  }, [carregarEmprestimos]);

  const iniciarEdicaoEmprestimo = (emp) => {
    setEmprestimoEmEdicao(emp);
    setFormEmprestimo({
      livro_id: String(emp.livro_id || ""),
      nome_leitor: sanitizarNomeLeitor(emp.nome_leitor || ""),
      cpf: formatarMascaraCpf(emp.cpf || ""),
      endereco: sanitizarEnderecoLeitor(emp.endereco || ""),
      numero_contato: formatarMascaraTelefone(emp.numero_contato || ""),
      email: sanitizarEmailLeitor(emp.email || ""),
      prazo_dias: Number(emp.prazo_dias) >= 1 && Number(emp.prazo_dias) <= 90 ? Number(emp.prazo_dias) : 7,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelarEdicaoEmprestimo = () => {
    setEmprestimoEmEdicao(null);
    setFormEmprestimo(FORM_EMPRESTIMO_INICIAL);
  };

  const handleRegistrarEmprestimo = async (e) => {
    e.preventDefault();
    const modoEdicaoEmp = Boolean(emprestimoEmEdicao && emprestimoEmEdicao.id);

    if (!modoEdicaoEmp && !formEmprestimo.livro_id) {
      setAviso({ tipo: "erro", texto: "Selecione um livro disponível para registrar o empréstimo." });
      return;
    }

    const nomeLimpo = sanitizarNomeLeitor(formEmprestimo.nome_leitor).trim();
    if (nomeLimpo.length < 3 || nomeLimpo.length > 100) {
      setAviso({
        tipo: "erro",
        texto: "O nome completo do leitor deve conter entre 3 e 100 letras (sem números ou símbolos).",
      });
      return;
    }

    const cpfDigitos = String(formEmprestimo.cpf || "").replace(/\D/g, "");
    if (cpfDigitos.length !== 11) {
      setAviso({
        tipo: "erro",
        texto: "O CPF deve conter exatamente 11 dígitos numéricos (000.000.000-00).",
      });
      return;
    }

    const telDigitos = String(formEmprestimo.numero_contato || "").replace(/\D/g, "");
    if (telDigitos.length < 10 || telDigitos.length > 11) {
      setAviso({
        tipo: "erro",
        texto: "O número de contato deve conter entre 10 e 11 dígitos com DDD.",
      });
      return;
    }

    const emailLimpo = sanitizarEmailLeitor(formEmprestimo.email);
    const emailRegex = /^[^\s@<>"';]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
    if (!emailRegex.test(emailLimpo) || emailLimpo.length > 120) {
      setAviso({
        tipo: "erro",
        texto: "Informe um endereço de e-mail válido (ex: leitor@dominio.com).",
      });
      return;
    }

    const enderecoLimpo = sanitizarEnderecoLeitor(formEmprestimo.endereco).trim();
    if (enderecoLimpo.length < 5 || enderecoLimpo.length > 180) {
      setAviso({
        tipo: "erro",
        texto: "O endereço deve conter entre 5 e 180 caracteres.",
      });
      return;
    }

    const prazoNum = Number.parseInt(String(formEmprestimo.prazo_dias), 10);
    if (!Number.isInteger(prazoNum) || prazoNum < 1 || prazoNum > 90) {
      setAviso({
        tipo: "erro",
        texto: "O prazo do empréstimo deve ser um número inteiro entre 1 e 90 dias.",
      });
      return;
    }

    setSalvandoEmprestimo(true);
    try {
      const url = modoEdicaoEmp
        ? `${API_URL}/emprestimos/${emprestimoEmEdicao.id}`
        : `${API_URL}/emprestimos`;
      const method = modoEdicaoEmp ? "PUT" : "POST";

      const payload = {
        nome_leitor: nomeLimpo,
        cpf: formatarMascaraCpf(cpfDigitos),
        numero_contato: formatarMascaraTelefone(telDigitos),
        email: emailLimpo,
        endereco: enderecoLimpo,
        prazo_dias: prazoNum,
        ...(modoEdicaoEmp ? {} : { livro_id: Number(formEmprestimo.livro_id) }),
      };

      const res = await fetchAutenticado(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        if (typeof aoSessaoExpirada === "function") aoSessaoExpirada();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAviso({
          tipo: "erro",
          texto: extrairMensagemErroBackend(
            data,
            modoEdicaoEmp
              ? "Não foi possível atualizar o empréstimo."
              : "Não foi possível registrar o empréstimo."
          ),
        });
        return;
      }

      setAviso({ tipo: "ok", texto: data.mensagem });
      setEmprestimoEmEdicao(null);
      setFormEmprestimo(FORM_EMPRESTIMO_INICIAL);
      await Promise.all([carregarEmprestimos(), carregarAcervoAdmin(buscaRapida)]);
    } catch {
      setAviso({ tipo: "erro", texto: "Erro de conexão ao salvar o empréstimo." });
    } finally {
      setSalvandoEmprestimo(false);
    }
  };

  const handleRegistrarDevolucao = async (emprestimoId) => {
    try {
      const res = await fetchAutenticado(`${API_URL}/emprestimos/${emprestimoId}/devolver`, {
        method: "POST",
      });
      if (res.status === 401) {
        if (typeof aoSessaoExpirada === "function") aoSessaoExpirada();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAviso({ tipo: "erro", texto: data.detail || "Erro ao registrar devolução." });
        return;
      }
      setAviso({ tipo: "ok", texto: data.mensagem });
      await Promise.all([carregarEmprestimos(), carregarAcervoAdmin(buscaRapida)]);
    } catch {
      setAviso({ tipo: "erro", texto: "Erro de rede ao registrar devolução." });
    }
  };

  const emprestimosAtivosCount = emprestimos.filter((e) => e.status !== "DEVOLVIDO").length;

  return (
    <div className="admin-suite-wrapper">
      {/* BARRA DE NAVEGAÇÃO INTERNA DO PAINEL ADMINISTRATIVO */}
      <div className="admin-subnav win95-raised">
        <div className="public-container admin-subnav-inner">
          <div className="admin-tabs" role="tablist" aria-label="Módulos administrativos">
            <button
              type="button"
              role="tab"
              aria-selected={abaAtiva === "tabela"}
              className={`admin-tab-btn win95-raised win95-btn btn-icon-inline ${
                abaAtiva === "tabela" ? "active" : ""
              }`}
              onClick={() => {
                setAbaAtiva("tabela");
                setObraEmEdicao(null);
              }}
              aria-label="Visualizar tabela completa do acervo e ações em massa"
            >
              <Database size={15} aria-hidden="true" />
              <span>Acervo Completo ({obras.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={abaAtiva === "formulario"}
              className={`admin-tab-btn win95-raised win95-btn btn-icon-inline ${
                abaAtiva === "formulario" ? "active" : ""
              }`}
              onClick={iniciarNovoCadastro}
              aria-label="Abrir estação de cadastro de nova obra"
            >
              {obraEmEdicao ? (
                <>
                  <Edit3 size={15} aria-hidden="true" />
                  <span>Editando Obra #{obraEmEdicao.id}</span>
                </>
              ) : (
                <>
                  <PlusCircle size={15} aria-hidden="true" />
                  <span>Cadastrar Novo Livro</span>
                </>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={abaAtiva === "emprestimos"}
              className={`admin-tab-btn win95-raised win95-btn btn-icon-inline ${
                abaAtiva === "emprestimos" ? "active" : ""
              }`}
              onClick={() => {
                setAbaAtiva("emprestimos");
                carregarEmprestimos();
              }}
              aria-label="Abrir módulo de empréstimos e devoluções de livros"
            >
              <BookCheck size={15} aria-hidden="true" />
              <span>Empréstimos e Devoluções ({emprestimosAtivosCount})</span>
            </button>

            <button
              type="button"
              className="admin-tab-btn win95-raised win95-btn btn-icon-inline"
              onClick={() => navegarPara("/admin/mapa")}
              aria-label="Abrir editor de mapeamento SVG das estantes da biblioteca"
            >
              <MapIcon size={15} aria-hidden="true" />
              <span>Editor de Mapa SVG</span>
            </button>
          </div>

          {/* GESTÃO DE DADOS: IMPORTAÇÃO E EXPORTAÇÃO CSV / JSON */}
          <div className="admin-export-group" role="group" aria-label="Importação e exportação do catálogo">
            <label
              className="btn-ghost win95-raised win95-btn btn-icon-inline"
              aria-label="Importar livros em lote a partir de arquivo CSV"
            >
              <Upload size={14} aria-hidden="true" />
              <span>{importandoCsv ? "Importando..." : "Importar CSV"}</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleImportarCsv}
                disabled={importandoCsv}
                hidden
              />
            </label>
            <button
              type="button"
              className="btn-ghost win95-raised win95-btn btn-icon-inline"
              onClick={baixarModeloCsv}
              aria-label="Baixar planilha modelo CSV para preenchimento"
            >
              <FileSpreadsheet size={14} aria-hidden="true" />
              <span>Baixar Modelo CSV</span>
            </button>
            <button
              type="button"
              className="btn-ghost win95-raised win95-btn btn-icon-inline"
              onClick={() => exportarDados("csv")}
              aria-label="Exportar todo o catálogo em formato CSV"
            >
              <Download size={14} aria-hidden="true" />
              <span>Exportar CSV</span>
            </button>
            <button
              type="button"
              className="btn-ghost win95-raised win95-btn btn-icon-inline"
              onClick={() => exportarDados("json")}
              aria-label="Exportar todo o catálogo em formato JSON"
            >
              <Download size={14} aria-hidden="true" />
              <span>Exportar JSON</span>
            </button>
          </div>
        </div>
      </div>

      {aviso.texto && (
        <div className="public-container" style={{ paddingBottom: 0 }}>
          <div
            className={`alert-banner win95-sunken ${
              aviso.tipo === "erro" ? "alert-err" : "alert-ok"
            }`}
            role="alert"
          >
            <span>{aviso.texto}</span>
            <button
              type="button"
              onClick={() => setAviso({ tipo: "", texto: "" })}
              aria-label="Fechar mensagem"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {abaAtiva === "formulario" ? (
        <FormularioObraAdmin
          obraEmEdicao={obraEmEdicao}
          navegarPara={navegarPara}
          aoCancelarEdicao={() => {
            setObraEmEdicao(null);
            setAbaAtiva("tabela");
          }}
          aoSalvarSucesso={(dadosRetorno, foiEdicao) => {
            carregarAcervoAdmin(buscaRapida);
            if (foiEdicao) {
              setAviso({
                tipo: "ok",
                texto: `Metadados da obra #${dadosRetorno.obra_id} atualizados com sucesso.`,
              });
              setObraEmEdicao(null);
              setAbaAtiva("tabela");
            }
          }}
        />
      ) : abaAtiva === "emprestimos" ? (
        <div className="public-container">
          <Win95Window
            title="EMPRÉSTIMOS E DEVOLUÇÕES // CONTROLE DE CIRCULAÇÃO"
            icon={BookCheck}
            className="admin-main-window"
          >
            <form
              className="loan-form-panel win95-sunken"
              onSubmit={handleRegistrarEmprestimo}
              aria-label={
                emprestimoEmEdicao
                  ? `Formulário de edição do empréstimo #${emprestimoEmEdicao.id}`
                  : "Formulário de novo empréstimo de livro"
              }
            >
              <div className="panel-header">
                <h3>
                  {emprestimoEmEdicao
                    ? `Editando Empréstimo #${emprestimoEmEdicao.id} — ${emprestimoEmEdicao.livro_titulo}`
                    : `Registrar Novo Empréstimo (Prazo: +${
                        Number(formEmprestimo.prazo_dias) || 7
                      } Dias — Devolução Prevista: ${(() => {
                        const base = new Date();
                        const dias = Math.max(
                          1,
                          Math.min(90, Number.parseInt(String(formEmprestimo.prazo_dias), 10) || 7)
                        );
                        base.setDate(base.getDate() + dias);
                        return base.toLocaleDateString("pt-BR");
                      })()})`}
                </h3>
                {emprestimoEmEdicao && (
                  <button
                    type="button"
                    className="btn-ghost win95-raised win95-btn btn-icon-inline"
                    onClick={cancelarEdicaoEmprestimo}
                  >
                    <X size={14} aria-hidden="true" />
                    <span>Cancelar Edição</span>
                  </button>
                )}
              </div>

              <div className="grid-row cols-3" style={{ marginTop: "0.75rem" }}>
                <div className="field">
                  <label htmlFor="emp-livro">
                    {emprestimoEmEdicao
                      ? "Livro Vinculado ao Empréstimo"
                      : "Livro do Acervo (Com exemplares disponíveis) *"}
                  </label>
                  <select
                    id="emp-livro"
                    className="win95-sunken w-full min-w-0 box-border"
                    required={!emprestimoEmEdicao}
                    disabled={Boolean(emprestimoEmEdicao)}
                    value={formEmprestimo.livro_id}
                    onChange={(e) =>
                      setFormEmprestimo((prev) => ({ ...prev, livro_id: e.target.value }))
                    }
                  >
                    <option value="">Selecione uma obra disponível no estoque...</option>
                    {obras.map((o) => (
                      <option
                        key={o.id}
                        value={o.id}
                        disabled={!emprestimoEmEdicao && o.exemplares_disponiveis <= 0}
                      >
                        {o.titulo} — {o.cdd} {o.cutter} ({o.exemplares_disponiveis} de {o.total_exemplares} disp.)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="emp-nome">Nome Completo do Leitor (3 a 100 letras) *</label>
                  <input
                    id="emp-nome"
                    type="text"
                    className="win95-sunken w-full min-w-0 box-border"
                    required
                    minLength={3}
                    maxLength={100}
                    placeholder="Ex: Maria da Silva"
                    value={formEmprestimo.nome_leitor}
                    onChange={(e) =>
                      setFormEmprestimo((prev) => ({
                        ...prev,
                        nome_leitor: sanitizarNomeLeitor(e.target.value),
                      }))
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor="emp-prazo">Prazo do Empréstimo (em dias: 1 a 90) *</label>
                  <input
                    id="emp-prazo"
                    type="number"
                    className="win95-sunken w-full min-w-0 box-border"
                    required
                    min={1}
                    max={90}
                    step={1}
                    value={formEmprestimo.prazo_dias}
                    onChange={(e) => {
                      const limpo = e.target.value.replace(/\D/g, "");
                      if (!limpo) {
                        setFormEmprestimo((prev) => ({ ...prev, prazo_dias: "" }));
                        return;
                      }
                      const num = Math.max(1, Math.min(90, Number.parseInt(limpo, 10)));
                      setFormEmprestimo((prev) => ({ ...prev, prazo_dias: num }));
                    }}
                  />
                </div>
              </div>

              <div className="grid-row cols-4" style={{ marginTop: "0.75rem" }}>
                <div className="field">
                  <label htmlFor="emp-cpf">CPF (11 dígitos) *</label>
                  <input
                    id="emp-cpf"
                    type="text"
                    inputMode="numeric"
                    className="win95-sunken w-full min-w-0 box-border"
                    required
                    minLength={14}
                    maxLength={14}
                    placeholder="000.000.000-00"
                    value={formEmprestimo.cpf}
                    onChange={(e) =>
                      setFormEmprestimo((prev) => ({
                        ...prev,
                        cpf: formatarMascaraCpf(e.target.value),
                      }))
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor="emp-contato">Número de Contato / Telefone *</label>
                  <input
                    id="emp-contato"
                    type="text"
                    inputMode="numeric"
                    className="win95-sunken w-full min-w-0 box-border"
                    required
                    minLength={14}
                    maxLength={15}
                    placeholder="(11) 99999-9999"
                    value={formEmprestimo.numero_contato}
                    onChange={(e) =>
                      setFormEmprestimo((prev) => ({
                        ...prev,
                        numero_contato: formatarMascaraTelefone(e.target.value),
                      }))
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor="emp-email">E-mail *</label>
                  <input
                    id="emp-email"
                    type="email"
                    className="win95-sunken w-full min-w-0 box-border"
                    required
                    maxLength={120}
                    placeholder="leitor@exemplo.com"
                    value={formEmprestimo.email}
                    onChange={(e) =>
                      setFormEmprestimo((prev) => ({
                        ...prev,
                        email: sanitizarEmailLeitor(e.target.value),
                      }))
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor="emp-endereco">Endereço (5 a 180 caracteres) *</label>
                  <input
                    id="emp-endereco"
                    type="text"
                    className="win95-sunken w-full min-w-0 box-border"
                    required
                    minLength={5}
                    maxLength={180}
                    placeholder="Rua, Número, Bairro, Cidade"
                    value={formEmprestimo.endereco}
                    onChange={(e) =>
                      setFormEmprestimo((prev) => ({
                        ...prev,
                        endereco: sanitizarEnderecoLeitor(e.target.value),
                      }))
                    }
                  />
                </div>
              </div>

              <div
                style={{
                  marginTop: "0.85rem",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "0.5rem",
                }}
              >
                {emprestimoEmEdicao && (
                  <button
                    type="button"
                    className="btn-ghost win95-raised win95-btn btn-icon-inline"
                    onClick={cancelarEdicaoEmprestimo}
                  >
                    <X size={15} aria-hidden="true" />
                    <span>Cancelar</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="btn-primary-action win95-raised win95-btn btn-icon-inline"
                  disabled={salvandoEmprestimo}
                >
                  <BookCheck size={16} aria-hidden="true" />
                  <span>
                    {salvandoEmprestimo
                      ? "Salvando..."
                      : emprestimoEmEdicao
                      ? `Salvar Alterações (${Number(formEmprestimo.prazo_dias) || 7} Dias)`
                      : `Confirmar Empréstimo (+${Number(formEmprestimo.prazo_dias) || 7} Dias)`}
                  </span>
                </button>
              </div>
            </form>

            <div className="admin-table-card win95-sunken" style={{ marginTop: "1rem" }}>
              {carregandoEmprestimos ? (
                <div className="state-box" role="status">
                  Carregando registros de empréstimos...
                </div>
              ) : emprestimos.length === 0 ? (
                <div className="state-box">
                  <p>Nenhum empréstimo registrado até o momento.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table
                    className="admin-catalog-table"
                    aria-label="Tabela de empréstimos ativos e histórico de devoluções"
                  >
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Livro / Exemplar</th>
                        <th>Leitor / CPF</th>
                        <th>Contato / Endereço</th>
                        <th>Data Empréstimo</th>
                        <th>Devolução Prevista / Prazo</th>
                        <th>Devolução Real</th>
                        <th>Status</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {emprestimos.map((emp) => {
                        const atrasado = emp.status === "ATRASADO";
                        const devolvido = emp.status === "DEVOLVIDO";
                        const fmtData = (iso) =>
                          iso ? new Date(iso).toLocaleDateString("pt-BR") : "—";

                        return (
                          <tr
                            key={emp.id}
                            className={atrasado ? "row-overdue" : ""}
                          >
                            <td>
                              <code>#{emp.id}</code>
                            </td>
                            <td>
                              <strong>{emp.livro_titulo}</strong>
                              <div className="table-sub-meta">
                                {emp.codigo_tombo ? `Tombo: ${emp.codigo_tombo}` : `Livro #${emp.livro_id}`}
                                {emp.livro_cdd ? ` | CDD ${emp.livro_cdd}` : ""}
                              </div>
                            </td>
                            <td>
                              <strong>{emp.nome_leitor}</strong>
                              <div className="table-sub-meta">CPF: {emp.cpf}</div>
                            </td>
                            <td>
                              <div>{emp.numero_contato} | {emp.email}</div>
                              <div className="table-sub-meta">{emp.endereco}</div>
                            </td>
                            <td>{fmtData(emp.data_emprestimo)}</td>
                            <td>
                              <strong>{fmtData(emp.data_prevista_devolucao)}</strong>
                              <div className="table-sub-meta">
                                Prazo: {emp.prazo_dias || 7} dia(s)
                              </div>
                            </td>
                            <td>{fmtData(emp.data_devolucao_real)}</td>
                            <td>
                              <span
                                className={`status-badge win95-raised ${
                                  devolvido
                                    ? "status-disponivel"
                                    : atrasado
                                    ? "status-manutencao"
                                    : "status-emprestado"
                                }`}
                              >
                                {emp.status}
                              </span>
                            </td>
                            <td>
                              <div className="row-actions">
                                <button
                                  type="button"
                                  className="btn-row win95-raised win95-btn btn-icon-inline"
                                  onClick={() => iniciarEdicaoEmprestimo(emp)}
                                  aria-label={`Editar empréstimo #${emp.id} de ${emp.nome_leitor}`}
                                >
                                  <Edit3 size={13} aria-hidden="true" />
                                  <span>Editar</span>
                                </button>
                                {!devolvido ? (
                                  <button
                                    type="button"
                                    className="btn-primary-action win95-raised win95-btn btn-icon-inline"
                                    onClick={() => handleRegistrarDevolucao(emp.id)}
                                    aria-label={`Registrar devolução do livro ${emp.livro_titulo}`}
                                  >
                                    <RotateCcw size={13} aria-hidden="true" />
                                    <span>Devolver</span>
                                  </button>
                                ) : (
                                  <span className="table-sub-meta">Concluído</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </Win95Window>
        </div>
      ) : (
        <div className="public-container">
          <Win95Window
            title={`ADMINISTRAÇÃO DO ACERVO BIBLIOGRÁFICO (${obras.length} REGISTROS)`}
            icon={Database}
            className="admin-main-window"
          >
            {/* BARRA DE BUSCA RÁPIDA NA TABELA */}
            <div className="admin-table-toolbar">
              <div className="admin-quick-search">
                <label htmlFor="admin-busca-rapida" className="sr-only">
                  Busca rápida na tabela administrativa
                </label>
                <input
                  id="admin-busca-rapida"
                  type="search"
                  className="win95-sunken"
                  placeholder="Busca rápida no acervo por título, autor, assunto, ISBN ou CDD..."
                  value={buscaRapida}
                  onChange={(e) => setBuscaRapida(e.target.value)}
                  aria-label="Filtrar rapidamente os livros da tabela administrativa"
                />
              </div>

              <button
                type="button"
                className="btn-primary-action win95-raised win95-btn btn-icon-inline"
                onClick={iniciarNovoCadastro}
                aria-label="Abrir formulário para cadastrar novo livro"
              >
                <Plus size={16} aria-hidden="true" />
                <span>Nova Obra</span>
              </button>
            </div>

            {/* BARRA DE AÇÕES EM MASSA (EXIBIDA QUANDO HÁ LIVROS SELECIONADOS) */}
            {selecionados.length > 0 && (
              <div
                className="bulk-actions-bar win95-raised"
                role="region"
                aria-label="Ações em massa para obras selecionadas"
              >
                <div className="bulk-count">
                  <strong>{selecionados.length}</strong> obra(s) selecionada(s)
                  <button
                    type="button"
                    className="btn-link-clear"
                    onClick={() => setSelecionados([])}
                    aria-label="Desmarcar todas as obras selecionadas"
                  >
                    Desmarcar
                  </button>
                </div>

                <div className="bulk-controls-wrap">
                  {/* 1. Alterar Tipo de Obra em Massa */}
                  <div className="bulk-control-item">
                    <select
                      className="win95-sunken"
                      value={novoTipoBulk}
                      onChange={(e) => setNovoTipoBulk(e.target.value)}
                      aria-label="Selecionar novo tipo de obra para aplicar em massa"
                    >
                      <option value="livro">Livro</option>
                      <option value="periodico">Periódico</option>
                      <option value="quadrinho">Quadrinho / HQ</option>
                    </select>
                    <button
                      type="button"
                      className="btn-action win95-raised win95-btn"
                      disabled={executandoBulk}
                      onClick={() => dispararBulkAction("alterar_tipo", novoTipoBulk)}
                      aria-label="Aplicar alteração de tipo nas obras selecionadas"
                    >
                      Alterar Tipo
                    </button>
                  </div>

                  {/* 2. Adicionar / Remover Tag de Assunto em Massa */}
                  <div className="bulk-control-item">
                    <input
                      type="text"
                      className="win95-sunken"
                      placeholder="Tag de assunto (ex: Fantasia)"
                      value={assuntoBulk}
                      onChange={(e) => setAssuntoBulk(e.target.value)}
                      aria-label="Tag de assunto para adicionar ou remover em massa"
                    />
                    <button
                      type="button"
                      className="btn-action win95-raised win95-btn btn-icon-inline"
                      disabled={executandoBulk}
                      onClick={() => dispararBulkAction("adicionar_assunto", assuntoBulk)}
                      aria-label="Adicionar tag de assunto nas obras selecionadas"
                    >
                      <Plus size={14} aria-hidden="true" />
                      <span>Assunto</span>
                    </button>
                    <button
                      type="button"
                      className="btn-ghost win95-raised win95-btn btn-icon-inline"
                      disabled={executandoBulk}
                      onClick={() => dispararBulkAction("remover_assunto", assuntoBulk)}
                      aria-label="Remover tag de assunto das obras selecionadas"
                    >
                      <Minus size={14} aria-hidden="true" />
                      <span>Assunto</span>
                    </button>
                  </div>

                  {/* 3. Excluir Selecionados */}
                  <button
                    type="button"
                    className="btn-danger-solid win95-raised win95-btn btn-icon-inline"
                    disabled={executandoBulk}
                    onClick={() => dispararBulkAction("excluir")}
                    aria-label="Excluir todas as obras selecionadas"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Excluir Selecionados</span>
                  </button>
                </div>
              </div>
            )}

            {/* TABELA DE TODO O ACERVO EM CAIXA SUNKEN */}
            <div className="admin-table-card win95-sunken">
              {carregando ? (
                <div className="state-box" role="status">
                  Carregando tabela do acervo...
                </div>
              ) : obras.length === 0 ? (
                <div className="state-box">
                  <p>Nenhuma obra encontrada para a listagem atual.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table
                    className="admin-catalog-table"
                    aria-label="Tabela administrativa de obras do acervo"
                  >
                    <thead>
                      <tr>
                        <th className="col-check">
                          <input
                            type="checkbox"
                            checked={todosVisiveisSelecionados}
                            onChange={alternarSelecaoTodos}
                            aria-label="Selecionar ou desmarcar todos os livros listados"
                          />
                        </th>
                        <th>ID</th>
                        <th>Chamada (CDD/Cutter)</th>
                        <th>Título e ISBN</th>
                        <th>Autor</th>
                        <th>Tipo / Ano</th>
                        <th>Assuntos (Tags)</th>
                        <th>Exemplares</th>
                        <th>Ações Individuais</th>
                      </tr>
                    </thead>
                    <tbody>
                      {obras.map((obra) => {
                        const marcado = selecionados.includes(obra.id);
                        return (
                          <tr key={obra.id} className={marcado ? "row-selected" : ""}>
                            <td className="col-check">
                              <input
                                type="checkbox"
                                checked={marcado}
                                onChange={() => alternarSelecaoIndividual(obra.id)}
                                aria-label={`Selecionar obra ${obra.titulo}`}
                              />
                            </td>
                            <td>
                              <code>#{obra.id}</code>
                            </td>
                            <td>
                              <span className="call-badge win95-raised">
                                {obra.cdd} {obra.cutter}
                              </span>
                            </td>
                            <td>
                              <a
                                href={`/livro/${obra.id}`}
                                className="table-title-link"
                                onClick={(e) => {
                                  e.preventDefault();
                                  navegarPara(`/livro/${obra.id}`);
                                }}
                                aria-label={`Visualizar página pública do livro ${obra.titulo}`}
                              >
                                {obra.titulo}
                              </a>
                              {obra.isbn_issn && (
                                <div className="table-sub-meta">ISBN: {obra.isbn_issn}</div>
                              )}
                            </td>
                            <td>{obra.autor_abnt}</td>
                            <td>
                              <span className="badge-tipo win95-raised">{obra.tipo_acervo}</span>
                              {obra.ano_publicacao && (
                                <div className="table-sub-meta">{obra.ano_publicacao}</div>
                              )}
                            </td>
                            <td>
                              <div className="table-tags-wrap">
                                {traduzirListaAssuntos(obra.assuntos || []).slice(0, 3).map((t) => (
                                  <span key={t} className="tag-chip-mini win95-raised">
                                    {t}
                                  </span>
                                ))}
                                {traduzirListaAssuntos(obra.assuntos || []).length > 3 && (
                                  <span className="table-sub-meta">
                                    +{traduzirListaAssuntos(obra.assuntos || []).length - 3}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn-exemplares-pill win95-raised win95-btn"
                                onClick={() => abrirModalExemplares(obra)}
                                aria-label={`Gerenciar exemplares físicos de ${obra.titulo}`}
                              >
                                {obra.exemplares_disponiveis}/{obra.total_exemplares} disp.
                              </button>
                            </td>
                            <td>
                              <div className="row-actions">
                                <button
                                  type="button"
                                  className="btn-row-edit win95-raised win95-btn btn-icon-inline"
                                  onClick={() => iniciarEdicaoObra(obra)}
                                  aria-label={`Editar metadados de ${obra.titulo}`}
                                >
                                  <Edit3 size={13} aria-hidden="true" />
                                  <span>Editar</span>
                                </button>
                                <button
                                  type="button"
                                  className="btn-row-copy win95-raised win95-btn btn-icon-inline"
                                  onClick={() => abrirModalExemplares(obra)}
                                  aria-label={`Gerenciar exemplares físicos de ${obra.titulo}`}
                                >
                                  <Layers size={13} aria-hidden="true" />
                                  <span>Exemplares</span>
                                </button>
                                <button
                                  type="button"
                                  className="btn-row-del win95-raised win95-btn btn-icon-inline"
                                  onClick={() => excluirObraIndividual(obra)}
                                  aria-label={`Excluir livro ${obra.titulo}`}
                                >
                                  <Trash2 size={13} aria-hidden="true" />
                                  <span>Excluir</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </Win95Window>
        </div>
      )}

      {/* MODAL DE GERENCIAMENTO DE EXEMPLARES FÍSICOS EM JANELA WIN95/VGUI */}
      {obraModalExemplares && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Gerenciar exemplares físicos de ${obraModalExemplares.titulo}`}
          onClick={() => setObraModalExemplares(null)}
        >
          <Win95Window
            title={`EXEMPLARES FÍSICOS // OBRA #${obraModalExemplares.id}`}
            icon={Layers}
            rightSlot={
              <button
                type="button"
                className="btn-ghost win95-raised win95-btn btn-icon-inline"
                onClick={() => setObraModalExemplares(null)}
                aria-label="Fechar janela de exemplares"
              >
                <span>Fechar</span>
              </button>
            }
            className="modal-window"
            bodyClassName="modal-card-body"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3>{obraModalExemplares.titulo}</h3>
                <p className="section-subtitle">
                  Chamada:{" "}
                  <strong>
                    {obraModalExemplares.cdd} {obraModalExemplares.cutter}
                  </strong>{" "}
                  | Total: {obraModalExemplares.total_exemplares} exemplar(es)
                </p>
              </div>
            </div>

            <form
              className="add-exemplares-bar win95-sunken"
              onSubmit={adicionarExemplaresNoModal}
            >
              <label htmlFor="input-add-ex">Adicionar novos exemplares físicos:</label>
              <input
                id="input-add-ex"
                type="number"
                className="win95-sunken"
                min="1"
                max="50"
                value={qtdNovosExemplares}
                onChange={(e) => setQtdNovosExemplares(e.target.value)}
                aria-label="Quantidade de novos exemplares físicos para gerar tombo"
              />
              <button
                type="submit"
                className="btn-primary-action win95-raised win95-btn btn-icon-inline"
                aria-label="Gerar novos exemplares e números de tombo"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Gerar Tombo(s)</span>
              </button>
            </form>

            <div className="table-responsive win95-sunken">
              <table className="exemplares-table" aria-label="Lista de exemplares desta obra">
                <thead>
                  <tr>
                    <th>Código de Tombo</th>
                    <th>Nº Exemplar</th>
                    <th>Status Atual</th>
                    <th>Alterar Status</th>
                    <th>Remover</th>
                  </tr>
                </thead>
                <tbody>
                  {(obraModalExemplares.exemplares || []).map((ex) => (
                    <tr key={ex.id}>
                      <td>
                        <code>{ex.codigo_tombo}</code>
                      </td>
                      <td>Ex. {ex.numero_exemplar}</td>
                      <td>
                        <span
                          className={`status-badge win95-raised status-${ex.status.toLowerCase()}`}
                        >
                          {ex.status}
                        </span>
                      </td>
                      <td>
                        <select
                          value={ex.status}
                          onChange={(e) => alterarStatusExemplar(ex.id, e.target.value)}
                          className="select-status-inline win95-sunken"
                          aria-label={`Mudar status do exemplar ${ex.codigo_tombo}`}
                        >
                          <option value="DISPONIVEL">DISPONÍVEL</option>
                          <option value="EMPRESTADO">EMPRESTADO</option>
                          <option value="MANUTENCAO">MANUTENÇÃO</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-row-del win95-raised win95-btn btn-icon-inline"
                          onClick={() => removerExemplarFisico(ex)}
                          aria-label={`Excluir exemplar ${ex.codigo_tombo}`}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          <span>Remover</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Win95Window>
        </div>
      )}
    </div>
  );
}
