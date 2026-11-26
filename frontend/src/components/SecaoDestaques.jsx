import { useState, useEffect } from "react";
import { ArrowRight, BookOpen } from "lucide-react";
import { API_URL } from "../api";
import CardObra from "./CardObra";
import Win95Window from "./Win95Window";

export default function SecaoDestaques({
  navegarPara,
  titulo = "Destaques do Acervo",
  subtitulo = "Confira 7 obras recentemente catalogadas na biblioteca.",
  excluirId = null,
}) {
  const [livros, setLivros] = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    const limiteBusca = excluirId ? 8 : 7;

    fetch(`${API_URL}/obras/destaques?limite=${limiteBusca}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!ativo) return;
        const lista = Array.isArray(data) ? data : [];
        const filtrada = excluirId
          ? lista.filter((item) => item.id !== excluirId).slice(0, 7)
          : lista.slice(0, 7);
        setLivros(filtrada);
      })
      .catch(() => {
        if (ativo) setLivros([]);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [excluirId]);

  return (
    <Win95Window
      title={`${titulo.toUpperCase()} // CATÁLOGO RECENTE`}
      icon={BookOpen}
      className="highlights-section"
      aria-label={titulo}
    >
      <div className="section-heading-bar">
        <div>
          <h2>{titulo}</h2>
          <p className="section-subtitle">{subtitulo}</p>
        </div>
        <button
          type="button"
          className="btn-ghost win95-raised win95-btn btn-icon-inline"
          onClick={() => navegarPara("/busca", { q: "", pagina: "1" })}
          aria-label="Explorar catálogo completo na página de pesquisa"
        >
          <span>Explorar todo o catálogo</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>

      {carregando ? (
        <div className="state-box win95-sunken" role="status" aria-live="polite">
          Carregando destaques do acervo...
        </div>
      ) : livros.length === 0 ? (
        <div className="state-box win95-sunken" role="status">
          <p>Nenhuma obra cadastrada no acervo no momento.</p>
        </div>
      ) : (
        <div className="featured-books-grid seven-highlights-grid">
          {livros.map((obra) => (
            <CardObra key={obra.id} obra={obra} navegarPara={navegarPara} />
          ))}
        </div>
      )}
    </Win95Window>
  );
}
