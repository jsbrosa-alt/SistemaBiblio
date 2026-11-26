import { useEffect, useRef } from "react";
import { cddCorrespondeRegra } from "../api";

const FILLS_FUNDO_LEGADO = new Set(["#f8fafc", "#ffffff", "#f1f5f9", "white"]);
const FILLS_ESTANTE_LEGADA = new Set(["#e2e8f0", "#cbd5e1", "#dbeafe", "#eff6ff"]);
const TEXTOS_ESCUROS_LEGADOS = new Set(["#0f172a", "#1e293b", "#1e3a8a", "#334155", "#000000"]);

/**
 * Renderiza o XML do SVG da planta da biblioteca no estilo Radar / Planta Técnica VGUI (#282F23):
 * - Remove cantos arredondados (rx/ry) para geometria estrita Win95/VGUI.
 * - Normaliza plantas legadas de fundo claro para a estética de radar técnico verde-militar.
 * - No modo "visualizacao" (/livro/:id): destaca a estante do livro em amarelo mostarda #CDB840
 *   com borda piscante de alta visibilidade.
 * - No modo "editor" (/admin/mapa): torna todos os <rect>, <path>, <g>, <polygon> com id
 *   clicáveis, destacando estantes mapeadas e a estante selecionada.
 */
function falarSeLeitorAtivo(texto) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const html = document.documentElement;
  if (
    !html.classList.contains("a11y-text-reader") ||
    html.classList.contains("a11y-mute-media")
  ) {
    return;
  }
  const limpo = String(texto || "").replace(/\s+/g, " ").trim();
  if (!limpo) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(limpo.slice(0, 320));
  utterance.lang = "pt-BR";
  utterance.rate = 1.0;
  window.speechSynthesis.speak(utterance);
}

export default function VisualizadorMapaSvg({
  svgXml,
  regras = [],
  modo = "visualizacao", // "visualizacao" | "editor"
  cddLivro = "",
  elementoSelecionadoId = "",
  aoClicarElemento = null,
}) {
  const containerRef = useRef(null);

  const regrasCorrespondentes =
    modo === "visualizacao" && cddLivro
      ? (regras || []).filter((r) => cddCorrespondeRegra(cddLivro, r))
      : [];

  const descricaoLocalizacao =
    modo === "editor"
      ? "Editor interativo da planta da biblioteca. Clique em uma estante para configurar o intervalo de CDD."
      : regrasCorrespondentes.length > 0
      ? `Planta da biblioteca indicando livro na ${regrasCorrespondentes
          .map(
            (r) =>
              `${r.nome_estante || r.svg_element_id}, CDD ${r.cdd_inicio || "000"} a ${
                r.cdd_fim || "999"
              }`
          )
          .join("; ")}`
      : cddLivro
      ? `Planta da biblioteca para consulta de localização do CDD ${cddLivro}`
      : "Planta baixa da biblioteca com estantes mapeadas por CDD";

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!svgXml || !svgXml.trim()) {
      container.innerHTML = "";
      return;
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(svgXml, "image/svg+xml");
    if (doc.querySelector("parsererror")) {
      container.innerHTML =
        '<div class="svg-error-msg">Erro ao interpretar o XML do arquivo SVG.</div>';
      return;
    }

    doc.querySelectorAll("script, foreignObject").forEach((n) => n.remove());

    const svgEl = doc.documentElement;
    if (!svgEl || svgEl.tagName.toLowerCase() !== "svg") {
      container.innerHTML = '<div class="svg-error-msg">Documento SVG inválido.</div>';
      return;
    }

    if (!svgEl.getAttribute("viewBox")) {
      const w = Number.parseFloat(svgEl.getAttribute("width")) || 900;
      const h = Number.parseFloat(svgEl.getAttribute("height")) || 500;
      svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);
    }
    svgEl.removeAttribute("width");
    svgEl.removeAttribute("height");
    svgEl.classList.add("library-floorplan-svg");
    svgEl.setAttribute("role", "img");
    svgEl.setAttribute("aria-label", descricaoLocalizacao);

    // 1. Geometria estrita Win95/VGUI: remove rx/ry e adapta fundos claros legados para Radar #282F23
    svgEl.querySelectorAll("rect, path, polygon").forEach((nodo) => {
      nodo.removeAttribute("rx");
      nodo.removeAttribute("ry");
      const fillAtual = (nodo.getAttribute("fill") || "").trim().toLowerCase();
      if (!nodo.getAttribute("id") && FILLS_FUNDO_LEGADO.has(fillAtual)) {
        nodo.setAttribute("fill", "#282F23");
        nodo.setAttribute("stroke", "#728067");
      } else if (FILLS_ESTANTE_LEGADA.has(fillAtual)) {
        nodo.setAttribute("fill", "#333B2C");
        nodo.setAttribute("stroke", "#728067");
      }
    });

    svgEl.querySelectorAll("text").forEach((txt) => {
      const fillTxt = (txt.getAttribute("fill") || "").trim().toLowerCase();
      if (TEXTOS_ESCUROS_LEGADOS.has(fillTxt)) {
        txt.setAttribute("fill", "#EAE8DC");
      }
      if (!txt.getAttribute("font-family")) {
        txt.setAttribute("font-family", "Tahoma, Verdana, sans-serif");
      }
      // Garante que textos de estantes em SVGs antigos não vazem das caixas de 144px
      if (txt.closest("g[id^='estante-']")) {
        const fs = txt.getAttribute("font-size");
        if (fs === "17") txt.setAttribute("font-size", "14");
        else if (fs === "15") txt.setAttribute("font-size", "12");
        else if (fs === "13") txt.setAttribute("font-size", "10.5");
        if (!txt.getAttribute("text-anchor")) {
          txt.setAttribute("text-anchor", "middle");
        }
      }
    });

    const mapaRegras = new Map();
    for (const r of regras) {
      if (r.svg_element_id) mapaRegras.set(r.svg_element_id, r);
    }

    // Auxiliar para encontrar <text> irmão que esteja geometricamente sobre um <rect> com id
    const colorirTextoSobreElemento = (el, textColor) => {
      if (el.tagName.toLowerCase() === "g") {
        el.querySelectorAll("text").forEach((t) => {
          t.style.fill = textColor;
        });
        return;
      }
      if (el.tagName.toLowerCase() === "rect") {
        const rx = Number.parseFloat(el.getAttribute("x") || "0");
        const ry = Number.parseFloat(el.getAttribute("y") || "0");
        const rw = Number.parseFloat(el.getAttribute("width") || "0");
        const rh = Number.parseFloat(el.getAttribute("height") || "0");
        if (rw > 0 && rh > 0) {
          svgEl.querySelectorAll("text").forEach((t) => {
            const tx = Number.parseFloat(t.getAttribute("x") || "-9999");
            const ty = Number.parseFloat(t.getAttribute("y") || "-9999");
            if (tx >= rx && tx <= rx + rw && ty >= ry && ty <= ry + rh) {
              t.style.fill = textColor;
            }
          });
        }
      } else if (el.tagName.toLowerCase() === "polygon") {
        const next = el.nextElementSibling;
        if (next && next.tagName.toLowerCase() === "text") {
          next.style.fill = textColor;
        }
      }
    };

    const aplicarFillElementoOuGrupo = (el, fillColor, strokeColor, strokeWidth) => {
      if (el.tagName.toLowerCase() === "g") {
        el.querySelectorAll("rect, path, polygon, circle, ellipse").forEach((filho) => {
          filho.style.fill = fillColor;
          if (strokeColor) filho.style.stroke = strokeColor;
          if (strokeWidth) filho.style.strokeWidth = strokeWidth;
        });
      } else {
        el.style.fill = fillColor;
        if (strokeColor) el.style.stroke = strokeColor;
        if (strokeWidth) el.style.strokeWidth = strokeWidth;
      }
    };

    const elementosComId = svgEl.querySelectorAll("rect[id], path[id], g[id], polygon[id]");

    elementosComId.forEach((el) => {
      const id = (el.getAttribute("id") || "").trim();
      if (!id || el.closest("defs, clipPath, mask")) return;

      const regra = mapaRegras.get(id);

      if (modo === "visualizacao") {
        const corresponde = regra ? cddCorrespondeRegra(cddLivro, regra) : false;
        const rotuloEstante = regra
          ? `${regra.nome_estante || id}, CDD ${regra.cdd_inicio || "000"} a ${
              regra.cdd_fim || "999"
            }`
          : `Estante ${id}`;
        el.setAttribute("tabindex", "0");
        el.setAttribute("role", "button");
        el.setAttribute(
          "aria-label",
          corresponde
            ? `Livro localizado nesta estante: ${rotuloEstante}`
            : rotuloEstante
        );
        if (corresponde) {
          el.classList.add("svg-estante-destacada");
          aplicarFillElementoOuGrupo(
            el,
            "var(--accent-primary, #CDB840)",
            "var(--text-main, #EAE8DC)",
            "3px"
          );
          colorirTextoSobreElemento(el, "#000000");
        }
      } else if (modo === "editor") {
        el.classList.add("svg-elemento-interativo");
        el.style.cursor = "pointer";
        el.setAttribute("tabindex", "0");
        el.setAttribute("role", "button");
        el.setAttribute(
          "aria-label",
          regra
            ? `Elemento ${id}, mapeado para CDD ${regra.cdd_inicio || ""}-${regra.cdd_fim || ""}`
            : `Elemento ${id}, sem regra de CDD configurada. Clique para vincular`
        );

        if (id === elementoSelecionadoId) {
          el.classList.add("svg-estante-destacada");
          aplicarFillElementoOuGrupo(
            el,
            "var(--accent-primary, #CDB840)",
            "var(--text-main, #EAE8DC)",
            "3px"
          );
          colorirTextoSobreElemento(el, "#000000");
        } else if (regra) {
          aplicarFillElementoOuGrupo(el, "#4C5844", "#A3BE8C", "2.5px");
          colorirTextoSobreElemento(el, "#EAE8DC");
        }
      }
    });

    container.innerHTML = "";
    const importado = document.importNode(svgEl, true);

    importado.querySelectorAll("rect[id], path[id], g[id], polygon[id]").forEach((el) => {
      const id = (el.getAttribute("id") || "").trim();
      if (!id || el.closest("defs, clipPath, mask")) return;
      const acionar = (ev) => {
        ev.stopPropagation();
        const labelFala = el.getAttribute("aria-label") || descricaoLocalizacao;
        falarSeLeitorAtivo(labelFala);
        if (modo === "editor" && typeof aoClicarElemento === "function") {
          aoClicarElemento(id, el.tagName.toLowerCase());
        }
      };
      el.addEventListener("click", acionar);
      el.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          acionar(ev);
        }
      });
    });

    container.appendChild(importado);
  }, [svgXml, regras, modo, cddLivro, elementoSelecionadoId, aoClicarElemento, descricaoLocalizacao]);

  return (
    <div
      ref={containerRef}
      className="svg-canvas-host win95-sunken"
      role="region"
      aria-label={descricaoLocalizacao}
      onClick={() => falarSeLeitorAtivo(descricaoLocalizacao)}
    />
  );
}
