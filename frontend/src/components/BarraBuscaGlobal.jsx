import { useState, useEffect } from "react";
import { Search, X } from "lucide-react";

export default function BarraBuscaGlobal({
  valorInicial = "",
  aoSubmeter,
  inputId = "campo-busca-global",
  placeholder = "Pesquisar por título, autor, assunto, editora, CDD ou ISBN...",
  compacta = false,
}) {
  const [texto, setTexto] = useState(valorInicial);

  useEffect(() => {
    setTexto(valorInicial);
  }, [valorInicial]);

  const handleSubmit = (e) => {
    e.preventDefault();
    aoSubmeter(texto.trim());
  };

  const limpar = () => {
    setTexto("");
    aoSubmeter("");
  };

  return (
    <form
      className={`global-search-form ${compacta ? "global-search-compact" : ""}`}
      role="search"
      aria-label="Pesquisa global no acervo da biblioteca"
      onSubmit={handleSubmit}
    >
      <div className="global-search-input-wrap">
        <label htmlFor={inputId} className="sr-only">
          Pesquisar obras no acervo
        </label>
        <input
          id={inputId}
          type="search"
          className="global-search-input win95-sunken"
          placeholder={placeholder}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          aria-label="Digite título, autor, assunto, editora, CDD ou ISBN para buscar no acervo"
        />
        {texto && (
          <button
            type="button"
            className="btn-clear-search win95-raised win95-btn btn-icon-inline"
            onClick={limpar}
            aria-label="Limpar texto digitado na barra de pesquisa"
          >
            <X size={14} aria-hidden="true" />
            <span>Limpar</span>
          </button>
        )}
        <button
          type="submit"
          className="btn-submit-search win95-raised win95-btn btn-icon-inline"
          aria-label="Submeter pesquisa no catálogo"
        >
          <Search size={16} aria-hidden="true" />
          <span>Pesquisar</span>
        </button>
      </div>
    </form>
  );
}
