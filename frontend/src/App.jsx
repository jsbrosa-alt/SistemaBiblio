import { useState, useEffect, useCallback } from "react";
import "./App.css";
import {
  API_URL,
  obterTokenAdmin,
  obterUsuarioAdmin,
  limparSessaoAdmin,
  fetchAutenticado,
} from "./api";
import LayoutGlobal from "./components/LayoutGlobal";
import LandingPage from "./pages/LandingPage";
import PaginaBusca from "./pages/PaginaBusca";
import PaginaLivro from "./pages/PaginaLivro";
import PaginaLogin from "./pages/PaginaLogin";
import PaginaAdmin from "./pages/PaginaAdmin";
import PaginaAdminMapa from "./pages/PaginaAdminMapa";

const PARAMETROS_ROTA = [
  "q",
  "tipo_acervo",
  "ano_min",
  "ano_max",
  "idioma",
  "autor",
  "assunto",
  "ordenacao",
  "pagina",
];

const CHAVE_STORAGE_A11Y = "arace_a11y_config";

const CONFIG_ACESSIBILIDADE_PADRAO = {
  ladoDrawer: "right",
  fontScale: 100,
  navegacaoTeclado: false,
  leitorTexto: false,
  altoContrasteEscuro: false,
  altoContrasteClaro: false,
  modoContraste: false,
  monocromatico: false,
  lupaZoom: false,
  fonteLegivel: false,
  descricoesImagem: false,
  destacarLinks: false,
  destacarCabecalhos: false,
  destacarElementos: false,
  ampliarBotoes: false,
  modoLeitura: false,
  nivelAmpliadorTexto: 0, // 0 = normal, 1 = +15%, 2 = +30%, 3 = +45%
  silenciarMidia: false,
  tecladoVirtual: false,
  corPersonalizadaFundo: "",
  corPersonalizadaCabecalhos: "",
  corPersonalizadaConteudo: "",
  corFundoSlider: null,
  corCabecalhosSlider: null,
  corConteudoSlider: null,
};

function carregarConfigAcessibilidade() {
  try {
    const bruto = localStorage.getItem(CHAVE_STORAGE_A11Y);
    if (!bruto) {
      const escalaLegada = Number(localStorage.getItem("sigb_font_scale"));
      const contrasteLegado = localStorage.getItem("sigb_high_contrast") === "1";
      return {
        ...CONFIG_ACESSIBILIDADE_PADRAO,
        fontScale:
          escalaLegada >= 85 && escalaLegada <= 145 ? escalaLegada : 100,
        altoContrasteEscuro: contrasteLegado,
      };
    }
    const parsed = JSON.parse(bruto);
    return {
      ...CONFIG_ACESSIBILIDADE_PADRAO,
      ...(parsed && typeof parsed === "object" ? parsed : {}),
    };
  } catch {
    return { ...CONFIG_ACESSIBILIDADE_PADRAO };
  }
}

function lerRotaAtual() {
  const params = new URLSearchParams(window.location.search);
  const estado = {
    pathname: window.location.pathname || "/",
  };
  for (const chave of PARAMETROS_ROTA) {
    estado[chave] = params.get(chave) || "";
  }
  return estado;
}

export default function App() {
  const [rota, setRota] = useState(lerRotaAtual);

  // Estado Global de Autenticação Administrativa
  const [autenticado, setAutenticado] = useState(() => Boolean(obterTokenAdmin()));
  const [usuarioAutenticado, setUsuarioAutenticado] = useState(() => obterUsuarioAdmin());
  const [verificandoSessao, setVerificandoSessao] = useState(() =>
    Boolean(obterTokenAdmin())
  );

  // Estado Global de Acessibilidade Persistido (eMAG + EqualWeb 18 recursos + Cores Personalizadas)
  const [configAcessibilidade, setConfigAcessibilidade] = useState(
    carregarConfigAcessibilidade
  );

  const atualizarConfigAcessibilidade = useCallback((parcial) => {
    setConfigAcessibilidade((atual) => {
      const proximo =
        typeof parcial === "function" ? parcial(atual) : { ...atual, ...parcial };

      // Se nivelAmpliadorTexto mudou diretamente pelo card #15, sincroniza fontScale
      if (
        parcial &&
        typeof parcial === "object" &&
        "nivelAmpliadorTexto" in parcial &&
        !("fontScale" in parcial)
      ) {
        const nv = Number(proximo.nivelAmpliadorTexto) || 0;
        proximo.fontScale = nv === 1 ? 115 : nv === 2 ? 130 : nv === 3 ? 145 : 100;
      }
      return proximo;
    });
  }, []);

  const resetarAcessibilidadeTotal = useCallback(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setConfigAcessibilidade((atual) => ({
      ...CONFIG_ACESSIBILIDADE_PADRAO,
      ladoDrawer: atual.ladoDrawer || "right",
    }));
    localStorage.removeItem("sigb_font_scale");
    localStorage.removeItem("sigb_high_contrast");
    localStorage.removeItem("sigb_wide_spacing");
  }, []);

  useEffect(() => {
    document.title = "Aracê";
  }, []);

  // Aplicação Global de Todas as Configurações de Acessibilidade no documentElement e body
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const cfg = configAcessibilidade;

    try {
      localStorage.setItem(CHAVE_STORAGE_A11Y, JSON.stringify(cfg));
      localStorage.setItem("sigb_font_scale", String(cfg.fontScale || 100));
      localStorage.setItem(
        "sigb_high_contrast",
        cfg.altoContrasteEscuro ? "1" : "0"
      );
    } catch {
      // Silencioso caso storage esteja bloqueado
    }

    // Escala de fonte combinando fontScale (base 20px = 130%)
    const escalaBase = Number(cfg.fontScale) || 100;
    html.style.fontSize = `${(escalaBase / 100) * 20}px`;

    // Classes globais dos 18 recursos no html e body
    const mapaClasses = [
      ["a11y-keyboard-nav", Boolean(cfg.navegacaoTeclado)],
      ["a11y-text-reader", Boolean(cfg.leitorTexto)],
      ["high-contrast", Boolean(cfg.altoContrasteEscuro)],
      ["a11y-dark-contrast", Boolean(cfg.altoContrasteEscuro)],
      ["a11y-light-contrast", Boolean(cfg.altoContrasteClaro)],
      ["a11y-contrast-boost", Boolean(cfg.modoContraste)],
      ["a11y-monochrome", Boolean(cfg.monocromatico)],
      ["a11y-zoom-lens", Boolean(cfg.lupaZoom)],
      ["a11y-readable-font", Boolean(cfg.fonteLegivel)],
      ["a11y-image-descriptions", Boolean(cfg.descricoesImagem)],
      ["a11y-highlight-links", Boolean(cfg.destacarLinks)],
      ["a11y-highlight-headings", Boolean(cfg.destacarCabecalhos)],
      ["a11y-highlight-elements", Boolean(cfg.destacarElementos)],
      ["a11y-large-buttons", Boolean(cfg.ampliarBotoes)],
      ["a11y-reading-mode", Boolean(cfg.modoLeitura)],
      ["wide-spacing", Boolean(cfg.modoLeitura)],
      ["a11y-text-scale-1", Number(cfg.nivelAmpliadorTexto) === 1],
      ["a11y-text-scale-2", Number(cfg.nivelAmpliadorTexto) === 2],
      ["a11y-text-scale-3", Number(cfg.nivelAmpliadorTexto) === 3],
      ["a11y-mute-media", Boolean(cfg.silenciarMidia)],
      ["a11y-virtual-keyboard-open", Boolean(cfg.tecladoVirtual)],
      ["a11y-has-custom-bg", Boolean(cfg.corPersonalizadaFundo)],
      ["a11y-has-custom-heading", Boolean(cfg.corPersonalizadaCabecalhos)],
      ["a11y-has-custom-text", Boolean(cfg.corPersonalizadaConteudo)],
    ];

    for (const [classe, ativo] of mapaClasses) {
      html.classList.toggle(classe, ativo);
      body.classList.toggle(classe, ativo);
    }

    // Variáveis CSS de Cores Personalizadas (--custom-bg, --custom-heading, --custom-text)
    if (cfg.corPersonalizadaFundo) {
      html.style.setProperty("--custom-bg", cfg.corPersonalizadaFundo);
    } else {
      html.style.removeProperty("--custom-bg");
    }

    if (cfg.corPersonalizadaCabecalhos) {
      html.style.setProperty("--custom-heading", cfg.corPersonalizadaCabecalhos);
    } else {
      html.style.removeProperty("--custom-heading");
    }

    if (cfg.corPersonalizadaConteudo) {
      html.style.setProperty("--custom-text", cfg.corPersonalizadaConteudo);
    } else {
      html.style.removeProperty("--custom-text");
    }
  }, [configAcessibilidade]);

  useEffect(() => {
    const aoMudarHistorico = () => {
      setRota(lerRotaAtual());
    };
    window.addEventListener("popstate", aoMudarHistorico);
    return () => window.removeEventListener("popstate", aoMudarHistorico);
  }, []);

  // Valida o token armazenado junto ao backend na inicialização
  useEffect(() => {
    const token = obterTokenAdmin();
    if (!token) {
      setAutenticado(false);
      setUsuarioAutenticado("");
      setVerificandoSessao(false);
      return;
    }

    let ativo = true;
    fetchAutenticado(`${API_URL}/auth/me`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ativo) return;
        if (data && data.autenticado) {
          setAutenticado(true);
          setUsuarioAutenticado(data.usuario || "admin");
        } else {
          limparSessaoAdmin();
          setAutenticado(false);
          setUsuarioAutenticado("");
        }
      })
      .catch(() => {
        // Mantém estado local caso haja oscilação momentânea
      })
      .finally(() => {
        if (ativo) setVerificandoSessao(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const navegarPara = useCallback((pathname, atualizacoesQuery = null) => {
    const params = new URLSearchParams(window.location.search);

    if (atualizacoesQuery && typeof atualizacoesQuery === "object") {
      for (const [chave, valor] of Object.entries(atualizacoesQuery)) {
        if (valor !== undefined && valor !== null && String(valor) !== "") {
          params.set(chave, String(valor));
        } else {
          params.delete(chave);
        }
      }
    }

    if (pathname.startsWith("/admin") || pathname === "/login") {
      window.history.pushState({}, "", pathname);
      setRota(lerRotaAtual());
      return;
    }

    const searchStr = params.toString();
    const urlFinal = searchStr ? `${pathname}?${searchStr}` : pathname;
    window.history.pushState({}, "", urlFinal);
    setRota(lerRotaAtual());
  }, []);

  const encerrarSessao = useCallback(() => {
    limparSessaoAdmin();
    setAutenticado(false);
    setUsuarioAutenticado("");
    fetch(`${API_URL}/auth/logout`, { method: "POST" }).catch(() => {});
    window.history.pushState({}, "", "/login");
    setRota(lerRotaAtual());
  }, []);

  // Redirecionamento automático de segurança para rotas protegidas /admin/*
  useEffect(() => {
    if (verificandoSessao) return;
    if (rota.pathname.startsWith("/admin") && !autenticado) {
      window.history.replaceState({}, "", "/login");
      setRota(lerRotaAtual());
    } else if (rota.pathname === "/login" && autenticado) {
      window.history.replaceState({}, "", "/admin");
      setRota(lerRotaAtual());
    }
  }, [rota.pathname, autenticado, verificandoSessao]);

  const matchLivro = rota.pathname.match(/^\/livro\/(\d+)$/);

  let paginaRenderizada = null;
  if (rota.pathname === "/login") {
    paginaRenderizada = (
      <PaginaLogin
        navegarPara={navegarPara}
        aoAutenticarSucesso={({ usuario }) => {
          setAutenticado(true);
          setUsuarioAutenticado(usuario || "admin");
          navegarPara("/admin");
        }}
      />
    );
  } else if (rota.pathname.startsWith("/admin")) {
    if (verificandoSessao) {
      paginaRenderizada = (
        <div className="public-container">
          <div className="state-box" role="status">
            Verificando credenciais de acesso...
          </div>
        </div>
      );
    } else if (!autenticado) {
      paginaRenderizada = (
        <PaginaLogin
          navegarPara={navegarPara}
          aoAutenticarSucesso={({ usuario }) => {
            setAutenticado(true);
            setUsuarioAutenticado(usuario || "admin");
            navegarPara("/admin");
          }}
        />
      );
    } else if (rota.pathname === "/admin/mapa") {
      paginaRenderizada = (
        <PaginaAdminMapa
          navegarPara={navegarPara}
          aoSessaoExpirada={encerrarSessao}
        />
      );
    } else {
      paginaRenderizada = (
        <PaginaAdmin
          navegarPara={navegarPara}
          aoSessaoExpirada={encerrarSessao}
        />
      );
    }
  } else if (rota.pathname === "/busca") {
    paginaRenderizada = <PaginaBusca rota={rota} navegarPara={navegarPara} />;
  } else if (matchLivro) {
    paginaRenderizada = (
      <PaginaLivro
        obraId={Number(matchLivro[1])}
        rota={rota}
        navegarPara={navegarPara}
      />
    );
  } else {
    paginaRenderizada = <LandingPage rota={rota} navegarPara={navegarPara} />;
  }

  const fontScaleAtual = Number(configAcessibilidade.fontScale) || 100;

  return (
    <LayoutGlobal
      rota={rota}
      navegarPara={navegarPara}
      autenticado={autenticado}
      usuarioAutenticado={usuarioAutenticado}
      aoSair={encerrarSessao}
      fontScale={fontScaleAtual}
      aumentarFonte={() =>
        atualizarConfigAcessibilidade((cfg) => {
          const novaEscala = Math.min(145, (Number(cfg.fontScale) || 100) + 15);
          const novoNivel =
            novaEscala >= 145 ? 3 : novaEscala >= 130 ? 2 : novaEscala >= 115 ? 1 : 0;
          return {
            ...cfg,
            fontScale: novaEscala,
            nivelAmpliadorTexto: novoNivel,
          };
        })
      }
      diminuirFonte={() =>
        atualizarConfigAcessibilidade((cfg) => {
          const novaEscala = Math.max(85, (Number(cfg.fontScale) || 100) - 15);
          const novoNivel =
            novaEscala >= 145 ? 3 : novaEscala >= 130 ? 2 : novaEscala >= 115 ? 1 : 0;
          return {
            ...cfg,
            fontScale: novaEscala,
            nivelAmpliadorTexto: novoNivel,
          };
        })
      }
      resetarFonte={() =>
        atualizarConfigAcessibilidade({
          fontScale: 100,
          nivelAmpliadorTexto: 0,
        })
      }
      altoContraste={Boolean(configAcessibilidade.altoContrasteEscuro)}
      alternarAltoContraste={() =>
        atualizarConfigAcessibilidade((cfg) => ({
          ...cfg,
          altoContrasteEscuro: !cfg.altoContrasteEscuro,
          altoContrasteClaro: false,
        }))
      }
      configAcessibilidade={configAcessibilidade}
      atualizarConfigAcessibilidade={atualizarConfigAcessibilidade}
      resetarAcessibilidadeTotal={resetarAcessibilidadeTotal}
    >
      {paginaRenderizada}
    </LayoutGlobal>
  );
}
