import { Search } from "lucide-react";
import BarraBuscaGlobal from "../components/BarraBuscaGlobal";
import SecaoDestaques from "../components/SecaoDestaques";
import AraceLogo from "../components/AraceLogo";
import Win95Window from "../components/Win95Window";

export default function LandingPage({ rota, navegarPara }) {
  const aoSubmeterBusca = (termo) => {
    navegarPara("/busca", { q: termo, pagina: "1" });
  };

  return (
    <>
      {/* JANELA PRINCIPAL DE BUSCA (HERO ESTILO STEAM VGUI 2004 / WIN95) */}
      <section
        className="hero-search-section"
        aria-label="Busca principal no acervo da biblioteca"
      >
        <div className="public-container hero-window-wrap">
          <Win95Window
            title="TERMINAL DE CONSULTA PÚBLICA AO ACERVO"
            icon={Search}
            className="hero-os-window"
            bodyClassName="hero-search-container"
          >
            <div className="hero-wordmark-wrap">
              <AraceLogo
                variant="wordmark"
                height={52}
                ariaLabel="Logotipo Aracê"
              />
            </div>

            <h1 className="hero-title">Consulta Pública ao Acervo da Biblioteca</h1>
            <p className="hero-subtitle">
              Encontre obras por título, autor, assuntos (tags), editora, classificação CDD ou
              código ISBN.
            </p>

            <BarraBuscaGlobal
              valorInicial={rota.q}
              aoSubmeter={aoSubmeterBusca}
              inputId="campo-busca-global"
            />
          </Win95Window>
        </div>
      </section>

      {/* SEÇÃO DE DESTAQUES (GRID DE 7 LIVROS EM JANELA CLÁSSICA) */}
      <div className="public-container">
        <SecaoDestaques
          navegarPara={navegarPara}
          titulo="Livros em Destaque"
          subtitulo="As 7 obras mais recentes catalogadas e disponíveis para consulta no acervo."
        />
      </div>
    </>
  );
}
