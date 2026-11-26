import { useState } from "react";
import {
  Accessibility,
  User,
  LogOut,
  ShieldCheck,
  Map as MapIcon,
  Database,
  BookOpen,
} from "lucide-react";
import DrawerAcessibilidade from "./DrawerAcessibilidade";
import AraceLogo from "./AraceLogo";

export default function LayoutGlobal({
  rota,
  navegarPara,
  autenticado = false,
  aoSair,
  configAcessibilidade,
  atualizarConfigAcessibilidade,
  resetarAcessibilidadeTotal,
  children,
}) {
  const [drawerAcessibilidadeAberto, setDrawerAcessibilidadeAberto] = useState(false);

  const emRotaAdmin = rota.pathname.startsWith("/admin");

  const totalRecursosAtivos = [
    configAcessibilidade?.navegacaoTeclado,
    configAcessibilidade?.leitorTexto,
    configAcessibilidade?.altoContrasteEscuro,
    configAcessibilidade?.altoContrasteClaro,
    configAcessibilidade?.modoContraste,
    configAcessibilidade?.monocromatico,
    configAcessibilidade?.lupaZoom,
    configAcessibilidade?.fonteLegivel,
    configAcessibilidade?.descricoesImagem,
    configAcessibilidade?.destacarLinks,
    configAcessibilidade?.destacarCabecalhos,
    configAcessibilidade?.destacarElementos,
    configAcessibilidade?.ampliarBotoes,
    configAcessibilidade?.modoLeitura,
    Number(configAcessibilidade?.nivelAmpliadorTexto) > 0,
    configAcessibilidade?.silenciarMidia,
    configAcessibilidade?.tecladoVirtual,
    Boolean(configAcessibilidade?.corPersonalizadaFundo),
    Boolean(configAcessibilidade?.corPersonalizadaCabecalhos),
    Boolean(configAcessibilidade?.corPersonalizadaConteudo),
  ].filter(Boolean).length;

  return (
    <div className="public-shell">
      {/* HEADER PRINCIPAL ESTILO BARRA DE SISTEMA STEAM VGUI / WIN95 */}
      <header className="main-header win95-raised" role="banner">
        <div className="header-container">
          <a
            href="/"
            className="header-brand"
            onClick={(e) => {
              e.preventDefault();
              navegarPara("/", {
                q: "",
                assunto: "",
                tipo_acervo: "",
                idioma: "",
                autor: "",
                ano_min: "",
                ano_max: "",
                pagina: "",
              });
            }}
            aria-label="Aracê - Ir para a página inicial"
          >
            <AraceLogo variant="wordmark" height={24} decorative />
            <span className="sr-only">Aracê</span>
          </a>

          <div className="header-actions">
            {/* BOTÃO DE USUÁRIO / ÁREA ADMINISTRATIVA ISOLADA */}
            {autenticado ? (
              <>
                {emRotaAdmin ? (
                  <>
                    <button
                      type="button"
                      className={`btn-header-secondary win95-raised win95-btn btn-icon-inline ${
                        rota.pathname === "/admin" ? "nav-active" : ""
                      }`}
                      onClick={() => navegarPara("/admin")}
                      aria-label="Ir para a gestão do acervo"
                    >
                      <Database size={15} aria-hidden="true" />
                      <span>Gestão do Acervo</span>
                    </button>
                    <button
                      type="button"
                      className={`btn-header-secondary win95-raised win95-btn btn-icon-inline ${
                        rota.pathname === "/admin/mapa" ? "nav-active" : ""
                      }`}
                      onClick={() => navegarPara("/admin/mapa")}
                      aria-label="Ir para o editor de mapa SVG da biblioteca"
                    >
                      <MapIcon size={15} aria-hidden="true" />
                      <span>Mapa da Biblioteca</span>
                    </button>
                    <button
                      type="button"
                      className="btn-header-secondary win95-raised win95-btn btn-icon-inline"
                      onClick={() => navegarPara("/")}
                      aria-label="Voltar para o catálogo público"
                    >
                      <BookOpen size={15} aria-hidden="true" />
                      <span>Catálogo Público</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn-header-icon-only win95-raised win95-btn"
                    onClick={() => navegarPara("/admin")}
                    title="Painel Administrativo"
                    aria-label="Painel Administrativo"
                  >
                    <ShieldCheck size={18} aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  className="btn-header-logout win95-raised win95-btn btn-icon-inline"
                  onClick={aoSair}
                  aria-label="Encerrar sessão administrativa (Sair)"
                >
                  <LogOut size={15} aria-hidden="true" />
                  <span>Sair</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn-header-admin win95-raised win95-btn btn-icon-inline"
                onClick={() => navegarPara("/login")}
                aria-label="Acessar página de login"
              >
                <User size={15} aria-hidden="true" />
                <span>Entrar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ALÇA LATERAL FLUTUANTE DE ACESSIBILIDADE NA BORDA DIREITA */}
      <button
        type="button"
        className={`a11y-floating-tab fixed right-0 top-1/2 -translate-y-1/2 z-50 bg-[#CDB840] text-[#1A1F16] font-bold border-2 border-[#EAE8DC] win95-raised win95-btn ${
          drawerAcessibilidadeAberto || totalRecursosAtivos > 0 ? "active" : ""
        }`}
        onClick={() => setDrawerAcessibilidadeAberto((v) => !v)}
        aria-expanded={drawerAcessibilidadeAberto}
        aria-haspopup="dialog"
        title="Acessibilidade"
        aria-label="Abrir Menu Lateral de Acessibilidade"
      >
        <Accessibility size={22} aria-hidden="true" />
        {totalRecursosAtivos > 0 && (
          <span
            className="a11y-active-count-badge"
            aria-label={`${totalRecursosAtivos} recursos ativos`}
          >
            {totalRecursosAtivos}
          </span>
        )}
      </button>

      {/* CONTEÚDO PRINCIPAL */}
      <main id="conteudo-principal" className="main-content" tabIndex="-1">
        {children}
      </main>

      {/* RODAPÉ INSTITUCIONAL ESTILO TASKBAR CLÁSSICA COM EMBLEMA ARACÊ */}
      <footer
        id="rodape-principal"
        className="main-footer win95-raised"
        tabIndex="-1"
        role="contentinfo"
      >
        <div className="footer-container">
          <div className="footer-brand-group">
            <AraceLogo variant="wordmark" height={18} decorative />
            <span>
              <span className="sr-only">Aracê — </span>
              Sistema de Gestão e Consulta de Acervo Bibliográfico
            </span>
          </div>
          <div className="footer-meta win95-sunken">
            Acessibilidade Padrão eMAG / Gov.br — WCAG AAA
          </div>
        </div>
      </footer>

      {/* DRAWER LATERAL DE ACESSIBILIDADE ROBUSTA (PADRÃO EQUALWEB EM TEMA WIN95/VGUI) */}
      <DrawerAcessibilidade
        aberto={drawerAcessibilidadeAberto}
        aoFechar={() => setDrawerAcessibilidadeAberto(false)}
        config={configAcessibilidade}
        atualizarConfig={atualizarConfigAcessibilidade}
        resetarTudo={resetarAcessibilidadeTotal}
      />
    </div>
  );
}
