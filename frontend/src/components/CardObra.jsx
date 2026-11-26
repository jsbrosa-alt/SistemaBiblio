import { ArrowRight } from "lucide-react";
import { resolverUrlCapa, traduzirListaAssuntos } from "../api";
import AraceLogo from "./AraceLogo";

export default function CardObra({ obra, navegarPara }) {
  const capaSrc = resolverUrlCapa(obra.capa_url);
  const disponivel = obra.exemplares_disponiveis > 0;
  const tagsTraduzidas = traduzirListaAssuntos(obra.assuntos || []);

  const abrirLivro = (e) => {
    e.preventDefault();
    navegarPara(`/livro/${obra.id}`);
  };

  const buscarAssunto = (tag) => {
    navegarPara("/busca", { q: "", assunto: tag, pagina: "1" });
  };

  return (
    <article className="book-card win95-raised" aria-label={`Livro ${obra.titulo}`}>
      <a
        href={`/livro/${obra.id}`}
        className="book-card-cover-link win95-sunken aspect-[2/3] w-full bg-[#333B2C] p-2 flex items-center justify-center overflow-hidden"
        onClick={abrirLivro}
        aria-label={`Abrir página do livro ${obra.titulo}`}
      >
        {capaSrc ? (
          <img
            src={capaSrc}
            alt={`Capa do livro ${obra.titulo}`}
            className="book-card-cover w-full h-full object-contain"
            loading="lazy"
          />
        ) : (
          <div className="book-card-no-cover" aria-hidden="true">
            <AraceLogo variant="emblem" height={24} decorative />
            <span className="no-cover-cdd">{obra.cdd}</span>
            <span className="no-cover-title">{obra.titulo}</span>
          </div>
        )}
        <span
          className={`availability-badge win95-raised ${
            disponivel ? "available" : "unavailable"
          }`}
        >
          {disponivel ? `${obra.exemplares_disponiveis} DISP.` : "INDISP."}
        </span>
      </a>

      <div className="book-card-body">
        <div className="book-card-call">
          <span className="call-badge win95-sunken" title="Classificação CDD e Cutter">
            {obra.cdd} {obra.cutter}
          </span>
          {obra.ano_publicacao && <span className="year-mini">{obra.ano_publicacao}</span>}
        </div>

        <h3 className="book-card-title">
          <a
            href={`/livro/${obra.id}`}
            onClick={abrirLivro}
            aria-label={`Ver detalhes de ${obra.titulo}`}
          >
            {obra.titulo}
          </a>
        </h3>

        <p className="book-card-author">
          {obra.autor_exibicao || `${obra.autor_sobrenome}, ${obra.autor_nome}`}
        </p>

        {tagsTraduzidas.length > 0 && (
          <div className="book-card-tags" aria-label="Assuntos do livro">
            {tagsTraduzidas.slice(0, 2).map((tag) => (
              <button
                key={tag}
                type="button"
                className="tag-chip-mini win95-raised win95-btn"
                onClick={() => buscarAssunto(tag)}
                aria-label={`Filtrar obras pelo assunto ${tag}`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        <div className="book-card-footer">
          <a
            href={`/livro/${obra.id}`}
            className="btn-book-details win95-raised win95-btn btn-icon-inline-center"
            onClick={abrirLivro}
            aria-label={`Ir para a página do livro ${obra.titulo}`}
          >
            <span>Ver detalhes</span>
            <ArrowRight size={13} aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}
