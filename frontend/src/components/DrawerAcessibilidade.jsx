import { useState, useEffect, useRef, useCallback } from "react";
import {
  Keyboard,
  Volume2,
  Moon,
  Sun,
  Contrast,
  Droplet,
  ZoomIn,
  Type,
  Image as ImageIcon,
  Link2,
  Heading,
  Focus,
  Maximize2,
  BookOpen,
  ALargeSmall,
  VolumeX,
  FileText,
   GripHorizontal,
  ArrowLeftRight,
  EyeOff,
  Eye,
  X,
  RotateCcw,
  Palette,
  Delete,
  CornerDownLeft,
  ArrowBigUp,
  Accessibility,
} from "lucide-react";
import Win95Window from "./Win95Window";

/**
 * Converte a posição do slider (0 a 360) em uma cor CSS:
 * - 0 a 315: espectro arco-íris HSL completo
 * - 316 a 360: escala de preto -> cinza -> branco
 */
function converterValorSliderParaCor(valorNum) {
  const v = Number(valorNum);
  if (!Number.isFinite(v)) return "";
  if (v <= 315) {
    const hue = Math.round((v / 315) * 360);
    return `hsl(${hue}, 80%, 42%)`;
  }
  const frac = (v - 315) / 45; // 0 .. 1
  const lightness = Math.round(frac * 100);
  return `hsl(0, 0%, ${lightness}%)`;
}

function converterValorSliderParaCorFundo(valorNum) {
  const v = Number(valorNum);
  if (!Number.isFinite(v)) return "";
  if (v <= 315) {
    const hue = Math.round((v / 315) * 360);
    return `hsl(${hue}, 70%, 92%)`;
  }
  const frac = (v - 315) / 45;
  const lightness = Math.round(frac * 100);
  return `hsl(0, 0%, ${lightness}%)`;
}

/**
 * Atualiza o valor de um <input> ou <textarea> controlado pelo React disparando o evento 'input' nativo.
 */
function definirValorInputReact(elemento, novoValor) {
  if (!elemento) return;
  const prototipo =
    elemento.tagName === "TEXTAREA"
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
  const descritor = Object.getOwnPropertyDescriptor(prototipo, "value");
  if (descritor && descritor.set) {
    descritor.set.call(elemento, novoValor);
  } else {
    elemento.value = novoValor;
  }
  elemento.dispatchEvent(new Event("input", { bubbles: true }));
}

const LINHAS_TECLADO_VIRTUAL = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-"],
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l", "ç"],
  ["z", "x", "c", "v", "b", "n", "m", "á", "é", "ã", "õ"],
];

export default function DrawerAcessibilidade({
  aberto,
  aoFechar,
  config,
  atualizarConfig,
  resetarTudo,
}) {
  const [ocultoTemporariamente, setOcultoTemporariamente] = useState(false);
  const [alvoCor, setAlvoCor] = useState("fundo"); // "fundo" | "cabecalhos" | "conteudo"
  const [modalResumoAberto, setModalResumoAberto] = useState(false);
  const [dadosResumoPagina, setDadosResumoPagina] = useState({
    tituloPagina: "",
    destaquesContexto: [],
    cabecalhos: [],
  });
  const [tooltipImagem, setTooltipImagem] = useState({
    visivel: false,
    texto: "",
    x: 0,
    y: 0,
  });
  const [shiftTeclado, setShiftTeclado] = useState(false);
  const [labelInputAtivo, setLabelInputAtivo] = useState("");
  const ultimoInputFocadoRef = useRef(null);

  // Quando o drawer é aberto pelo Header, desfaz eventual ocultação temporária
  useEffect(() => {
    if (aberto) {
      setOcultoTemporariamente(false);
    }
  }, [aberto]);

  // 2. LEITOR DE TEXTO (window.speechSynthesis pt-BR) & 16. SILENCIAR MÍDIA
  useEffect(() => {
    if (config.silenciarMidia) {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      document.querySelectorAll("audio, video").forEach((midia) => {
        try {
          midia.muted = true;
          midia.pause();
        } catch {
          // Silencioso
        }
      });
    }
  }, [config.silenciarMidia]);

  useEffect(() => {
    if (!config.leitorTexto || config.silenciarMidia) {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      return undefined;
    }

    const falarTexto = (texto) => {
      if (!("speechSynthesis" in window) || config.silenciarMidia) return;
      const limpo = String(texto || "").replace(/\s+/g, " ").trim();
      if (!limpo) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(limpo.slice(0, 320));
      utterance.lang = "pt-BR";
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    };

    const extrairTextoElemento = (alvo) => {
      if (!alvo || !(alvo instanceof Element)) return "";
      if (alvo.closest(".equalweb-drawer, .virtual-keyboard-dock")) return "";
      const interativoOuTexto = alvo.closest(
        "button, a, input, select, [role='button'], [role='region'], g[id], rect[id], svg, h1, h2, h3, h4, h5, h6, p, li, label, td, th, strong, span"
      );
      const el = interativoOuTexto || alvo;
      return (
        el.getAttribute("aria-label") ||
        el.getAttribute("alt") ||
        el.getAttribute("placeholder") ||
        el.innerText ||
        el.textContent ||
        ""
      );
    };

    const aoClicar = (e) => {
      const txt = extrairTextoElemento(e.target);
      if (txt) falarTexto(txt);
    };

    const aoFocar = (e) => {
      const txt = extrairTextoElemento(e.target);
      if (txt) falarTexto(txt);
    };

    document.addEventListener("click", aoClicar, true);
    document.addEventListener("focusin", aoFocar, true);
    return () => {
      document.removeEventListener("click", aoClicar, true);
      document.removeEventListener("focusin", aoFocar, true);
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [config.leitorTexto, config.silenciarMidia]);

  // 9. DESCRIÇÕES DE IMAGEM (Tooltip flutuante exibindo alt / aria-label ao passar mouse ou focar)
  useEffect(() => {
    if (!config.descricoesImagem) {
      setTooltipImagem({ visivel: false, texto: "", x: 0, y: 0 });
      return undefined;
    }

    const encontrarDescricao = (alvo) => {
      if (!alvo || !(alvo instanceof Element)) return null;
      const img = alvo.closest(
        "img, [role='img'], [role='region'], g[id], .book-card-cover-link, .book-detail-cover-highres-wrap, .cover-slot"
      );
      if (!img) return null;

      let texto =
        img.getAttribute("alt") ||
        img.getAttribute("aria-label") ||
        img.querySelector("img")?.getAttribute("alt") ||
        img.getAttribute("title") ||
        "";

      texto = String(texto).trim();
      if (!texto) return null;
      const rect = img.getBoundingClientRect();
      return {
        texto,
        x: Math.max(16, Math.min(window.innerWidth - 320, rect.left + rect.width / 2 - 140)),
        y: Math.max(12, rect.top - 46),
      };
    };

    const aoPassarMouse = (e) => {
      const info = encontrarDescricao(e.target);
      if (info) {
        setTooltipImagem({ visivel: true, ...info });
      } else {
        setTooltipImagem((prev) => (prev.visivel ? { ...prev, visivel: false } : prev));
      }
    };

    const aoFocar = (e) => {
      const info = encontrarDescricao(e.target);
      if (info) {
        setTooltipImagem({ visivel: true, ...info });
      }
    };

    const aoSair = () => {
      setTooltipImagem((prev) => (prev.visivel ? { ...prev, visivel: false } : prev));
    };

    document.addEventListener("mouseover", aoPassarMouse, true);
    document.addEventListener("focusin", aoFocar, true);
    window.addEventListener("scroll", aoSair, true);
    return () => {
      document.removeEventListener("mouseover", aoPassarMouse, true);
      document.removeEventListener("focusin", aoFocar, true);
      window.removeEventListener("scroll", aoSair, true);
    };
  }, [config.descricoesImagem]);

  // 18. TECLADO VIRTUAL: Rastreia o último input de texto focado na página
  useEffect(() => {
    const registrarFocoInput = (e) => {
      const el = e.target;
      if (!el || !(el instanceof HTMLElement)) return;
      const tag = el.tagName;
      if (
        (tag === "INPUT" &&
          ["text", "search", "password", "number", "email", "url", ""].includes(
            (el.getAttribute("type") || "text").toLowerCase()
          )) ||
        tag === "TEXTAREA"
      ) {
        ultimoInputFocadoRef.current = el;
        const nomeCampo =
          el.getAttribute("aria-label") ||
          el.getAttribute("placeholder") ||
          el.getAttribute("name") ||
          el.id ||
          "Campo de texto";
        setLabelInputAtivo(nomeCampo);
      }
    };

    document.addEventListener("focusin", registrarFocoInput, true);
    return () => document.removeEventListener("focusin", registrarFocoInput, true);
  }, []);

  // 17. RESUMIR PÁGINA: Extrai estrutura de cabeçalhos H1-H3 e resumo contextual da tela
  const gerarEAbrirResumoPagina = useCallback(() => {
    const areaPrincipal = document.getElementById("conteudo-principal") || document.body;
    const nodosCabecalhos = areaPrincipal.querySelectorAll("h1, h2, h3");
    const listaCabecalhos = [];

    nodosCabecalhos.forEach((nodo, idx) => {
      const texto = (nodo.textContent || "").replace(/\s+/g, " ").trim();
      if (!texto) return;
      if (!nodo.id) {
        nodo.id = `a11y-heading-target-${idx}`;
      }
      listaCabecalhos.push({
        id: nodo.id,
        nivel: nodo.tagName.toUpperCase(),
        texto,
      });
    });

    const destaques = [];
    const callNumberEl = areaPrincipal.querySelector(".call-number-value");
    if (callNumberEl) {
      destaques.push(`Número de Chamada: ${callNumberEl.textContent.trim()}`);
    }
    const metaItems = areaPrincipal.querySelectorAll(".meta-item");
    metaItems.forEach((item) => {
      const lbl = item.querySelector(".meta-label")?.textContent?.trim();
      const val = item.querySelector(".meta-value")?.textContent?.trim();
      if (lbl && val) {
        destaques.push(`${lbl}: ${val}`);
      }
    });
    const resumoBusca = areaPrincipal.querySelector(".results-summary p");
    if (resumoBusca && resumoBusca.textContent) {
      destaques.push(`Status da Pesquisa: ${resumoBusca.textContent.trim()}`);
    }
    const cardsVisiveis = areaPrincipal.querySelectorAll(".book-card").length;
    if (cardsVisiveis > 0) {
      destaques.push(`Obras listadas em cards nesta visualização: ${cardsVisiveis}`);
    }
    const linhasTabela = areaPrincipal.querySelectorAll(".admin-catalog-table tbody tr").length;
    if (linhasTabela > 0) {
      destaques.push(`Obras listadas na tabela administrativa: ${linhasTabela}`);
    }

    const h1Principal =
      areaPrincipal.querySelector("h1")?.textContent?.trim() ||
      document.title ||
      "Aracê";

    setDadosResumoPagina({
      tituloPagina: h1Principal,
      destaquesContexto: destaques,
      cabecalhos: listaCabecalhos,
    });
    setModalResumoAberto(true);
  }, []);

  const obterInputAlvoTeclado = () => {
    if (
      ultimoInputFocadoRef.current &&
      document.body.contains(ultimoInputFocadoRef.current)
    ) {
      return ultimoInputFocadoRef.current;
    }
    const buscaGlobal = document.getElementById("campo-busca-global");
    if (buscaGlobal) {
      ultimoInputFocadoRef.current = buscaGlobal;
      setLabelInputAtivo(
        buscaGlobal.getAttribute("aria-label") || "Barra de Pesquisa Global"
      );
      return buscaGlobal;
    }
    const primeiroInput = document.querySelector(
      "main input[type='text'], main input[type='search'], main input[type='password'], main textarea"
    );
    if (primeiroInput) {
      ultimoInputFocadoRef.current = primeiroInput;
      return primeiroInput;
    }
    return null;
  };

  const digitarTeclaVirtual = (caractere) => {
    const alvo = obterInputAlvoTeclado();
    if (!alvo) return;
    alvo.focus();
    const charFinal = shiftTeclado ? caractere.toUpperCase() : caractere;
    const valorAtual = String(alvo.value || "");
    const ini =
      typeof alvo.selectionStart === "number" ? alvo.selectionStart : valorAtual.length;
    const fim =
      typeof alvo.selectionEnd === "number" ? alvo.selectionEnd : valorAtual.length;
    const novoValor = valorAtual.slice(0, ini) + charFinal + valorAtual.slice(fim);
    definirValorInputReact(alvo, novoValor);
    try {
      alvo.setSelectionRange(ini + charFinal.length, ini + charFinal.length);
    } catch {
      // Alguns tipos de input (ex: number) não suportam setSelectionRange
    }
  };

  const apagarCaractereVirtual = () => {
    const alvo = obterInputAlvoTeclado();
    if (!alvo) return;
    alvo.focus();
    const valorAtual = String(alvo.value || "");
    if (!valorAtual) return;
    const ini =
      typeof alvo.selectionStart === "number" ? alvo.selectionStart : valorAtual.length;
    const fim =
      typeof alvo.selectionEnd === "number" ? alvo.selectionEnd : valorAtual.length;
    if (ini !== fim) {
      const novoValor = valorAtual.slice(0, ini) + valorAtual.slice(fim);
      definirValorInputReact(alvo, novoValor);
      return;
    }
    if (ini <= 0) return;
    const novoValor = valorAtual.slice(0, ini - 1) + valorAtual.slice(fim);
    definirValorInputReact(alvo, novoValor);
  };

  const limparCampoVirtual = () => {
    const alvo = obterInputAlvoTeclado();
    if (!alvo) return;
    alvo.focus();
    definirValorInputReact(alvo, "");
  };

  const submeterFormularioVirtual = () => {
    const alvo = obterInputAlvoTeclado();
    if (!alvo) return;
    const formPai = alvo.closest("form");
    if (formPai) {
      formPai.requestSubmit();
    }
  };

  // Valor atual do slider conforme a pill selecionada ("fundo" | "cabecalhos" | "conteudo")
  const valorSliderAtual =
    alvoCor === "fundo"
      ? config.corFundoSlider ?? 180
      : alvoCor === "cabecalhos"
      ? config.corCabecalhosSlider ?? 210
      : config.corConteudoSlider ?? 0;

  const aoArrastarSliderCor = (e) => {
    const num = Number(e.target.value);
    if (alvoCor === "fundo") {
      atualizarConfig({
        corFundoSlider: num,
        corPersonalizadaFundo: converterValorSliderParaCorFundo(num),
      });
    } else if (alvoCor === "cabecalhos") {
      atualizarConfig({
        corCabecalhosSlider: num,
        corPersonalizadaCabecalhos: converterValorSliderParaCor(num),
      });
    } else {
      atualizarConfig({
        corConteudoSlider: num,
        corPersonalizadaConteudo: converterValorSliderParaCor(num),
      });
    }
  };

  const redefinirCoresPersonalizadas = () => {
    atualizarConfig({
      corPersonalizadaFundo: "",
      corPersonalizadaCabecalhos: "",
      corPersonalizadaConteudo: "",
      corFundoSlider: null,
      corCabecalhosSlider: null,
      corConteudoSlider: null,
    });
  };

  const rotuloNivelTexto =
    config.nivelAmpliadorTexto === 1
      ? "+15%"
      : config.nivelAmpliadorTexto === 2
      ? "+30%"
      : config.nivelAmpliadorTexto === 3
      ? "+45%"
      : "";

  // Lista completa dos 18 recursos do Grid EqualWeb
  const RECURSOS_GRID = [
    {
      id: "navegacaoTeclado",
      titulo: "Navegação de Teclado",
      icone: Keyboard,
      ativo: Boolean(config.navegacaoTeclado),
      aoClicar: () =>
        atualizarConfig({ navegacaoTeclado: !config.navegacaoTeclado }),
    },
    {
      id: "leitorTexto",
      titulo: "Leitor de Texto",
      icone: Volume2,
      ativo: Boolean(config.leitorTexto),
      aoClicar: () =>
        atualizarConfig({
          leitorTexto: !config.leitorTexto,
          silenciarMidia: !config.leitorTexto ? false : config.silenciarMidia,
        }),
    },
    {
      id: "altoContrasteEscuro",
      titulo: "Alto Contraste Escuro",
      icone: Moon,
      ativo: Boolean(config.altoContrasteEscuro),
      aoClicar: () =>
        atualizarConfig({
          altoContrasteEscuro: !config.altoContrasteEscuro,
          altoContrasteClaro: false,
        }),
    },
    {
      id: "altoContrasteClaro",
      titulo: "Alto Contraste Claro",
      icone: Sun,
      ativo: Boolean(config.altoContrasteClaro),
      aoClicar: () =>
        atualizarConfig({
          altoContrasteClaro: !config.altoContrasteClaro,
          altoContrasteEscuro: false,
        }),
    },
    {
      id: "modoContraste",
      titulo: "Modo de Contraste",
      icone: Contrast,
      ativo: Boolean(config.modoContraste),
      aoClicar: () => atualizarConfig({ modoContraste: !config.modoContraste }),
    },
    {
      id: "monocromatico",
      titulo: "Monocromático",
      icone: Droplet,
      ativo: Boolean(config.monocromatico),
      aoClicar: () => atualizarConfig({ monocromatico: !config.monocromatico }),
    },
    {
      id: "lupaZoom",
      titulo: "Lupa (Zoom de Página)",
      icone: ZoomIn,
      ativo: Boolean(config.lupaZoom),
      aoClicar: () => atualizarConfig({ lupaZoom: !config.lupaZoom }),
    },
    {
      id: "fonteLegivel",
      titulo: "Fonte Legível",
      icone: Type,
      ativo: Boolean(config.fonteLegivel),
      aoClicar: () => atualizarConfig({ fonteLegivel: !config.fonteLegivel }),
    },
    {
      id: "descricoesImagem",
      titulo: "Descrições de Imagem",
      icone: ImageIcon,
      ativo: Boolean(config.descricoesImagem),
      aoClicar: () =>
        atualizarConfig({ descricoesImagem: !config.descricoesImagem }),
    },
    {
      id: "destacarLinks",
      titulo: "Destacar Links",
      icone: Link2,
      ativo: Boolean(config.destacarLinks),
      aoClicar: () => atualizarConfig({ destacarLinks: !config.destacarLinks }),
    },
    {
      id: "destacarCabecalhos",
      titulo: "Destacar Cabeçalhos",
      icone: Heading,
      ativo: Boolean(config.destacarCabecalhos),
      aoClicar: () =>
        atualizarConfig({ destacarCabecalhos: !config.destacarCabecalhos }),
    },
    {
      id: "destacarElementos",
      titulo: "Destacar Elementos",
      icone: Focus,
      ativo: Boolean(config.destacarElementos),
      aoClicar: () =>
        atualizarConfig({ destacarElementos: !config.destacarElementos }),
    },
    {
      id: "ampliarBotoes",
      titulo: "Ampliar Botões",
      icone: Maximize2,
      ativo: Boolean(config.ampliarBotoes),
      aoClicar: () => atualizarConfig({ ampliarBotoes: !config.ampliarBotoes }),
    },
    {
      id: "modoLeitura",
      titulo: "Modo de Leitura",
      icone: BookOpen,
      ativo: Boolean(config.modoLeitura),
      aoClicar: () => atualizarConfig({ modoLeitura: !config.modoLeitura }),
    },
    {
      id: "ampliadorTexto",
      titulo: rotuloNivelTexto
        ? `Ampliador de Texto (${rotuloNivelTexto})`
        : "Ampliador de Texto",
      icone: ALargeSmall,
      ativo: Number(config.nivelAmpliadorTexto) > 0,
      aoClicar: () =>
        atualizarConfig({
          nivelAmpliadorTexto: ((Number(config.nivelAmpliadorTexto) || 0) + 1) % 4,
        }),
    },
    {
      id: "silenciarMidia",
      titulo: "Silenciar Mídia",
      icone: VolumeX,
      ativo: Boolean(config.silenciarMidia),
      aoClicar: () =>
        atualizarConfig({
          silenciarMidia: !config.silenciarMidia,
          leitorTexto: !config.silenciarMidia ? false : config.leitorTexto,
        }),
    },
    {
      id: "resumirPagina",
      titulo: "Resumir Página",
      icone: FileText,
      ativo: Boolean(modalResumoAberto),
      aoClicar: gerarEAbrirResumoPagina,
    },
    {
      id: "tecladoVirtual",
      titulo: "Teclado Virtual",
      icone: GripHorizontal,
      ativo: Boolean(config.tecladoVirtual),
      aoClicar: () =>
        atualizarConfig({ tecladoVirtual: !config.tecladoVirtual }),
    },
  ];

  const ladoDrawer = config.ladoDrawer === "left" ? "left" : "right";

  return (
    <>
      {/* TOOLTIP FLUTUANTE DE DESCRIÇÕES DE IMAGEM (RECURSO #9) */}
      {config.descricoesImagem && tooltipImagem.visivel && (
        <div
          className="a11y-image-tooltip"
          style={{ left: `${tooltipImagem.x}px`, top: `${tooltipImagem.y}px` }}
          role="tooltip"
          aria-live="polite"
        >
          <ImageIcon size={14} aria-hidden="true" />
          <span>{tooltipImagem.texto}</span>
        </div>
      )}

      {/* PÍLULA REABRIR QUANDO OCULTO TEMPORARIAMENTE */}
      {aberto && ocultoTemporariamente && (
        <button
          type="button"
          className={`equalweb-minimized-pill win95-raised win95-btn side-${ladoDrawer}`}
          onClick={() => setOcultoTemporariamente(false)}
          aria-label="Restaurar painel de acessibilidade oculto temporariamente"
        >
          <Eye size={16} aria-hidden="true" />
          <span>Mostrar Acessibilidade</span>
        </button>
      )}

      {/* DRAWER LATERAL DE ACESSIBILIDADE ROBUSTA (PADRÃO EQUALWEB EM TEMA WIN95 / VGUI) */}
      {aberto && !ocultoTemporariamente && (
        <div
          className="equalweb-backdrop"
          onClick={aoFechar}
          role="presentation"
        >
          <aside
            className={`equalweb-drawer win95-raised side-${ladoDrawer}`}
            role="dialog"
            aria-modal="false"
            aria-label="Menu Lateral de Acessibilidade Aracê"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 1. CABEÇALHO ESTILO TITLEBAR WIN95 / VGUI */}
            <header className="equalweb-header">
              <div className="equalweb-header-top">
                <div className="equalweb-header-left">
                  <button
                    type="button"
                    className="equalweb-icon-btn win95-raised win95-btn"
                    onClick={() =>
                      atualizarConfig({
                        ladoDrawer: ladoDrawer === "right" ? "left" : "right",
                      })
                    }
                    aria-label={`Inverter lado do menu para a ${
                      ladoDrawer === "right" ? "esquerda" : "direita"
                    }`}
                    title="Inverter lado do menu (Esquerda/Direita)"
                  >
                    <ArrowLeftRight size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="equalweb-icon-btn win95-raised win95-btn"
                    onClick={() => setOcultoTemporariamente(true)}
                    aria-label="Ocultar menu de acessibilidade temporariamente"
                    title="Ocultar temporariamente"
                  >
                    <EyeOff size={15} aria-hidden="true" />
                  </button>
                </div>

                <span className="equalweb-lang-badge win95-sunken">Português (Brasileiro)</span>

                <button
                  type="button"
                  className="equalweb-icon-btn win95-raised win95-btn"
                  onClick={aoFechar}
                  aria-label="Fechar painel de acessibilidade"
                  title="Fechar painel"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              <div className="equalweb-header-tab win95-raised">
                <Accessibility size={15} aria-hidden="true" />
                <span>ACESSIBILIDADE // ARACÊ</span>
              </div>
            </header>

            {/* 2. CORPO DO PAINEL: GRID 3 COLUNAS COM OS 18 CARDS + COR PERSONALIZADA */}
            <div className="equalweb-body">
              <div
                className="equalweb-grid-18"
                role="group"
                aria-label="Recursos de acessibilidade"
              >
                {RECURSOS_GRID.map((item) => {
                  const IconeComponente = item.icone;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`equalweb-card-btn win95-btn ${
                        item.ativo ? "win95-sunken is-active" : "win95-raised"
                      }`}
                      onClick={item.aoClicar}
                      aria-pressed={item.ativo}
                      aria-label={item.titulo}
                    >
                      <IconeComponente
                        size={22}
                        className="equalweb-card-icon"
                        aria-hidden="true"
                      />
                      <span className="equalweb-card-label">{item.titulo}</span>
                    </button>
                  );
                })}
              </div>

              {/* 3. SEÇÃO DE COR PERSONALIZADA (ABAIXO DO GRID) */}
              <section
                className="equalweb-custom-color-card win95-sunken"
                aria-label="Cor Personalizada - Alterar as cores do site"
              >
                <div className="custom-color-header">
                  <Palette size={16} aria-hidden="true" />
                  <strong>Cor Personalizada - Alterar as cores do site</strong>
                </div>

                <div
                  className="custom-color-pills"
                  role="tablist"
                  aria-label="Selecionar alvo da cor personalizada"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={alvoCor === "fundo"}
                    className={`color-target-pill win95-btn ${
                      alvoCor === "fundo" ? "win95-sunken active" : "win95-raised"
                    }`}
                    onClick={() => setAlvoCor("fundo")}
                  >
                    Planos de fundo
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={alvoCor === "cabecalhos"}
                    className={`color-target-pill win95-btn ${
                      alvoCor === "cabecalhos" ? "win95-sunken active" : "win95-raised"
                    }`}
                    onClick={() => setAlvoCor("cabecalhos")}
                  >
                    Cabeçalhos
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={alvoCor === "conteudo"}
                    className={`color-target-pill win95-btn ${
                      alvoCor === "conteudo" ? "win95-sunken active" : "win95-raised"
                    }`}
                    onClick={() => setAlvoCor("conteudo")}
                  >
                    Conteúdo
                  </button>
                </div>

                <div className="custom-color-slider-wrap">
                  <label htmlFor="equalweb-color-range" className="sr-only">
                    Selecionar tonalidade de cor para {alvoCor}
                  </label>
                  <input
                    id="equalweb-color-range"
                    type="range"
                    min="0"
                    max="360"
                    value={valorSliderAtual}
                    onChange={aoArrastarSliderCor}
                    className="equalweb-spectrum-slider win95-sunken"
                    aria-label={`Barra deslizante de cor personalizada para ${alvoCor}`}
                  />
                </div>

                <div className="custom-color-footer">
                  <button
                    type="button"
                    className="btn-reset-custom-colors win95-raised win95-btn"
                    onClick={redefinirCoresPersonalizadas}
                    aria-label="Redefinir as cores personalizadas para o padrão do Aracê"
                  >
                    Redefinir as cores
                  </button>
                </div>
              </section>
            </div>

            {/* 4. RODAPÉ ESCURO FIXO */}
            <footer className="equalweb-footer">
              <button
                type="button"
                className="btn-equalweb-reset-all win95-raised win95-btn"
                onClick={() => {
                  setModalResumoAberto(false);
                  resetarTudo();
                }}
                aria-label="Desligar e redefinir todas as configurações de acessibilidade"
              >
                <RotateCcw size={16} aria-hidden="true" />
                <span>Desligar / Redefinir Tudo</span>
              </button>
            </footer>
          </aside>
        </div>
      )}

      {/* MODAL DO RECURSO #17: RESUMIR PÁGINA EM JANELA WIN95 / VGUI */}
      {modalResumoAberto && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Resumo estrutural e índice da página atual"
          onClick={() => setModalResumoAberto(false)}
        >
          <Win95Window
            title={`RESUMO DA PÁGINA // ${dadosResumoPagina.tituloPagina.toUpperCase()}`}
            icon={FileText}
            onClose={() => setModalResumoAberto(false)}
            closeLabel="Fechar resumo da página"
            className="modal-window"
            bodyClassName="modal-card-body"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="section-subtitle">
              Síntese direta das informações principais e índice navegável de seções (H1–H3).
            </p>

            {dadosResumoPagina.destaquesContexto.length > 0 && (
              <div className="summary-modal-section win95-sunken">
                <h4>Dados Principais Exibidos na Tela</h4>
                <ul className="summary-highlights-list">
                  {dadosResumoPagina.destaquesContexto.map((info, i) => (
                    <li key={i}>{info}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="summary-modal-section win95-sunken">
              <h4>Índice Estrutural da Página (Cabeçalhos H1–H3)</h4>
              {dadosResumoPagina.cabecalhos.length === 0 ? (
                <p className="muted-note">Nenhum cabeçalho estrutural detectado.</p>
              ) : (
                <ul className="summary-headings-index">
                  {dadosResumoPagina.cabecalhos.map((h) => (
                    <li key={h.id} className={`heading-level-${h.nivel.toLowerCase()}`}>
                      <button
                        type="button"
                        className="summary-heading-link win95-raised win95-btn"
                        onClick={() => {
                          setModalResumoAberto(false);
                          const el = document.getElementById(h.id);
                          if (el) {
                            el.setAttribute("tabindex", "-1");
                            el.focus();
                            el.scrollIntoView({ behavior: "smooth", block: "center" });
                          }
                        }}
                      >
                        <span className="heading-tag-pill">{h.nivel}</span>
                        <span>{h.texto}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Win95Window>
        </div>
      )}

      {/* RECURSO #18: TECLADO VIRTUAL FIXO NA PARTE INFERIOR DA TELA */}
      {config.tecladoVirtual && (
        <section
          className="virtual-keyboard-dock win95-raised"
          aria-label="Teclado virtual de acessibilidade"
        >
          <div className="vk-header">
            <span className="vk-active-target">
              TECLADO VIRTUAL ATIVO — INSERINDO EM:{" "}
              <strong>{labelInputAtivo || "Clique em um campo de texto (ex: Busca)"}</strong>
            </span>
            <button
              type="button"
              className="vk-close-btn win95-raised win95-btn"
              onClick={() => atualizarConfig({ tecladoVirtual: false })}
              aria-label="Fechar teclado virtual"
            >
              <X size={15} aria-hidden="true" />
              <span>Fechar</span>
            </button>
          </div>

          <div className="vk-rows">
            {LINHAS_TECLADO_VIRTUAL.map((linha, idx) => (
              <div key={idx} className="vk-row">
                {linha.map((tecla) => {
                  const exibida = shiftTeclado ? tecla.toUpperCase() : tecla;
                  return (
                    <button
                      key={tecla}
                      type="button"
                      className="vk-key win95-raised win95-btn"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => digitarTeclaVirtual(tecla)}
                      aria-label={`Inserir caractere ${exibida}`}
                    >
                      {exibida}
                    </button>
                  );
                })}
              </div>
            ))}

            <div className="vk-row vk-row-actions">
              <button
                type="button"
                className={`vk-key vk-key-wide win95-btn ${
                  shiftTeclado ? "win95-sunken vk-key-active" : "win95-raised"
                }`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setShiftTeclado((v) => !v)}
                aria-pressed={shiftTeclado}
                aria-label="Alternar letras maiúsculas (Shift)"
              >
                <ArrowBigUp size={15} aria-hidden="true" />
                <span>Maiúsculas</span>
              </button>

              <button
                type="button"
                className="vk-key vk-key-space win95-raised win95-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => digitarTeclaVirtual(" ")}
                aria-label="Inserir espaço"
              >
                Espaço
              </button>

              <button
                type="button"
                className="vk-key vk-key-wide win95-raised win95-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={apagarCaractereVirtual}
                aria-label="Apagar último caractere (Backspace)"
              >
                <Delete size={15} aria-hidden="true" />
                <span>Apagar</span>
              </button>

              <button
                type="button"
                className="vk-key vk-key-wide win95-raised win95-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={limparCampoVirtual}
                aria-label="Limpar todo o texto do campo atual"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Limpar</span>
              </button>

              <button
                type="button"
                className="vk-key vk-key-enter win95-raised win95-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={submeterFormularioVirtual}
                aria-label="Confirmar ou submeter pesquisa (Enter)"
              >
                <CornerDownLeft size={15} aria-hidden="true" />
                <span>Enter</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
