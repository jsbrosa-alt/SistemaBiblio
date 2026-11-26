import {
  formatAndTranslateTag,
  formatAndTranslateTags,
  formatAndTranslateTagsAsync,
  traduzirTagViaGoogleTranslate,
} from "./utils/tagTranslator";

export {
  formatAndTranslateTag,
  formatAndTranslateTags,
  formatAndTranslateTagsAsync,
  traduzirTagViaGoogleTranslate,
};
export const API_URL = "http://localhost:8000/api";
export const BACKEND_ORIGIN = "http://localhost:8000";
export const GOOGLE_BOOKS_API_KEY = import.meta.env.VITE_GOOGLE_BOOKS_API_KEY || "";

export const AUTH_TOKEN_KEY = "arace_auth_token";
export const AUTH_USER_KEY = "arace_auth_user";

export function obterTokenAdmin() {
  return localStorage.getItem(AUTH_TOKEN_KEY) || "";
}

export function obterUsuarioAdmin() {
  return localStorage.getItem(AUTH_USER_KEY) || "";
}

export function salvarSessaoAdmin(token, usuario) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_USER_KEY, usuario || "admin");
}

export function limparSessaoAdmin() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

/**
 * Wrapper para fetch que injeta automaticamente o token Bearer administrativo.
 */
export async function fetchAutenticado(url, options = {}) {
  const token = obterTokenAdmin();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(url, {
    ...options,
    headers,
  });
}

export function resolverUrlCapa(capaUrl) {
  if (!capaUrl) return null;
  return capaUrl.startsWith("/static") ? `${BACKEND_ORIGIN}${capaUrl}` : capaUrl;
}

/**
 * Dicionário de tradução de categorias/assuntos de APIs externas (Inglês -> Português)
 */
const MAPA_TRADUCAO_ASSUNTOS = {
  "juvenile fiction": "Ficção Infantojuvenil",
  "juvenile nonfiction": "Não-Ficção Infantojuvenil",
  "juvenile non-fiction": "Não-Ficção Infantojuvenil",
  "juvenile literature": "Literatura Infantojuvenil",
  "children's literature": "Literatura Infantil",
  "childrens literature": "Literatura Infantil",
  "children's fiction": "Ficção Infantil",
  "children's stories": "Histórias Infantis",
  "childrens stories": "Histórias Infantis",
  "young adult fiction": "Ficção Juvenil",
  "young adult literature": "Literatura Juvenil",
  "young adult": "Literatura Juvenil",
  "ya fiction": "Ficção Juvenil",
  "picture books": "Livros Ilustrados",
  "fairy tales": "Contos de Fadas",
  "fairy tale": "Contos de Fadas",
  fables: "Fábulas",
  folklore: "Folclore",
  mythology: "Mitologia",
  fiction: "Ficção",
  "general fiction": "Ficção Geral",
  "literary fiction": "Ficção Literária",
  "literary collections": "Coletâneas Literárias",
  literature: "Literatura",
  classics: "Clássicos da Literatura",
  "classic literature": "Literatura Clássica",
  "classical literature": "Literatura Clássica",
  fantasy: "Fantasia",
  "fantasy fiction": "Literatura Fantástica",
  "science fiction": "Ficção Científica",
  "sci-fi": "Ficção Científica",
  dystopian: "Distopia",
  dystopias: "Distopia",
  horror: "Terror",
  "horror fiction": "Ficção de Terror",
  "horror tales": "Contos de Terror",
  "ghost stories": "Histórias de Fantasmas",
  thriller: "Suspense",
  thrillers: "Suspense",
  suspense: "Suspense",
  mystery: "Mistério",
  "mystery and detective stories": "Ficção Policial e Mistério",
  "detective and mystery stories": "Ficção Policial e Mistério",
  crime: "Ficção Policial",
  "crime fiction": "Ficção Policial",
  "action & adventure": "Ação e Aventura",
  "action and adventure": "Ação e Aventura",
  adventure: "Aventura",
  "adventure stories": "Histórias de Aventura",
  romance: "Romance",
  "love stories": "Romance",
  "historical fiction": "Ficção Histórica",
  "psychological fiction": "Ficção Psicológica",
  "domestic fiction": "Drama Familiar",
  "political fiction": "Ficção Política",
  satire: "Sátira",
  humor: "Humor",
  "humorous stories": "Ficção de Humor",
  "short stories": "Contos",
  poetry: "Poesia",
  poems: "Poemas",
  drama: "Teatro e Drama",
  plays: "Peças Teatrais",
  theater: "Teatro",
  theatre: "Teatro",
  essays: "Ensaios",
  letters: "Cartas e Epistolografia",
  diaries: "Diários",
  "literary criticism": "Crítica Literária",
  "criticism and interpretation": "Crítica e Interpretação Literária",
  "history and criticism": "História e Crítica Literária",
  "english literature": "Literatura Inglesa",
  "english fiction": "Ficção Inglesa",
  "english poetry": "Poesia Inglesa",
  "british literature": "Literatura Britânica",
  "american literature": "Literatura Norte-Americana",
  "american fiction": "Ficção Norte-Americana",
  "brazilian literature": "Literatura Brasileira",
  "brazilian fiction": "Ficção Brasileira",
  "portuguese literature": "Literatura Portuguesa",
  "portuguese fiction": "Ficção Portuguesa",
  "french literature": "Literatura Francesa",
  "french fiction": "Ficção Francesa",
  "german literature": "Literatura Alemã",
  "german fiction": "Ficção Alemã",
  "spanish literature": "Literatura Espanhola",
  "spanish fiction": "Ficção Espanhola",
  "italian literature": "Literatura Italiana",
  "latin american literature": "Literatura Latino-Americana",
  "russian literature": "Literatura Russa",
  "russian fiction": "Ficção Russa",
  "japanese literature": "Literatura Japonesa",
  "chinese literature": "Literatura Chinesa",
  "comics & graphic novels": "Histórias em Quadrinhos",
  "comics and graphic novels": "Histórias em Quadrinhos",
  comics: "Histórias em Quadrinhos",
  "graphic novels": "Romances Gráficos (HQ)",
  "graphic novel": "Romance Gráfico (HQ)",
  manga: "Mangá",
  computers: "Computação",
  "computer science": "Ciência da Computação",
  computing: "Computação",
  "information technology": "Tecnologia da Informação",
  "computer programming": "Programação de Computadores",
  programming: "Programação",
  "software engineering": "Engenharia de Software",
  algorithms: "Algoritmos",
  databases: "Banco de Dados",
  "artificial intelligence": "Inteligência Artificial",
  science: "Ciências Naturais",
  mathematics: "Matemática",
  astronomy: "Astronomia",
  physics: "Física",
  chemistry: "Química",
  biology: "Biologia",
  ecology: "Ecologia",
  nature: "Natureza e Meio Ambiente",
  botany: "Botânica",
  zoology: "Zoologia",
  "technology & engineering": "Engenharia e Tecnologia",
  technology: "Tecnologia",
  engineering: "Engenharia",
  medical: "Medicina e Saúde",
  medicine: "Medicina",
  "health & fitness": "Saúde e Bem-Estar",
  health: "Saúde",
  psychology: "Psicologia",
  psychoanalysis: "Psicanálise",
  "self-help": "Autoajuda e Desenvolvimento Pessoal",
  "self help": "Autoajuda e Desenvolvimento Pessoal",
  philosophy: "Filosofia",
  ethics: "Ética e Filosofia Moral",
  religion: "Religião",
  spirituality: "Espiritualidade",
  "social science": "Ciências Sociais",
  "social sciences": "Ciências Sociais",
  sociology: "Sociologia",
  anthropology: "Antropologia",
  "political science": "Ciência Política",
  politics: "Política",
  economics: "Economia",
  "business & economics": "Administração e Economia",
  business: "Negócios e Administração",
  management: "Gestão e Liderança",
  law: "Direito",
  education: "Educação",
  history: "História",
  "world history": "História Geral",
  "ancient history": "História Antiga",
  "medieval history": "História Medieval",
  "modern history": "História Moderna",
  "biography & autobiography": "Biografia e Autobiografia",
  biography: "Biografia",
  autobiography: "Autobiografia",
  memoirs: "Memórias",
  travel: "Viagens e Turismo",
  geography: "Geografia",
  cooking: "Culinária e Gastronomia",
  cookery: "Culinária e Gastronomia",
  art: "Artes",
  arts: "Artes",
  architecture: "Arquitetura e Urbanismo",
  music: "Música",
  "performing arts": "Artes Cênicas",
  "motion pictures": "Cinema",
  photography: "Fotografia",
  "sports & recreation": "Esportes e Recreação",
  sports: "Esportes",
  reference: "Obras de Referência",
  journalism: "Jornalismo",
};

const TERMOS_IGNORADOS = new Set([
  "general",
  "accessible book",
  "protected daisy",
  "in library",
  "lending library",
  "overdrive",
  "large type books",
  "open syllabus project",
  "internet archive",
  "popular works",
]);

export function traduzirAssuntoParaPortugues(termoBruto) {
  return formatAndTranslateTag(termoBruto);
}

export function traduzirListaAssuntos(listaBruta) {
  return formatAndTranslateTags(listaBruta);
}

export async function traduzirListaAssuntosAsync(listaBruta) {
  return formatAndTranslateTagsAsync(listaBruta);
}

/**
 * Formata um nome individual de autor no padrão ABNT: SOBRENOME, Prenome
 */
function formatarNomeAutorAbnt(nomeCompletoOuInvertido) {
  const limpo = String(nomeCompletoOuInvertido || "").trim();
  if (!limpo) return "";
  if (limpo.includes(",")) {
    const [sob, ... resto] = limpo.split(",");
    const prenome = resto.join(",").trim();
    return prenome ? `${sob.trim().toUpperCase()}, ${prenome}` : sob.trim().toUpperCase();
  }
  const partes = limpo.split(/\s+/);
  if (partes.length === 1) return partes[0].toUpperCase();
  const sufixos = new Set(["FILHO", "NETO", "SOBRINHO", "JUNIOR", "JR"]);
  const ultima = partes[partes.length - 1].toUpperCase().replace(/\./g, "");
  if (sufixos.has(ultima) && partes.length >= 2) {
    const sob = `${partes[partes.length - 2].toUpperCase()} ${ultima}`;
    const pre = partes.slice(0, -2).join(" ");
    return pre ? `${sob}, ${pre}` : sob;
  }
  const sob = partes[partes.length - 1].toUpperCase();
  const pre = partes.slice(0, -1).join(" ");
  return `${sob}, ${pre}`;
}

/**
 * Gera os componentes e o texto da Referência Bibliográfica ABNT (NBR 6023):
 * Formato: SOBRENOME, Nome do Autor. **Título da obra**. Local (se houver, senão omitir): Editora, Ano. Páginas p. ISBN.
 * Se houver mais de 3 autores, exibe o primeiro seguido de et al.
 */
export function gerarReferenciaAbnt(obra) {
  if (!obra) {
    return {
      autorPrefixo: "",
      usaEtAl: false,
      titulo: "",
      subtitulo: "",
      imprenta: "",
      paginasTexto: "",
      isbnTexto: "",
      textoPlano: "",
      textoHtml: "",
    };
  }

  // 1. Extração e contagem de autores (suporta múltiplos autores separados por ';' ou '|' ou em marc21_extras)
  let listaAutores = [];
  if (Array.isArray(obra.marc21_extras?.autores) && obra.marc21_extras.autores.length > 0) {
    listaAutores = obra.marc21_extras.autores.map(formatarNomeAutorAbnt).filter(Boolean);
  } else {
    const sobBruto = String(obra.autor_sobrenome || "").trim();
    const nomBruto = String(obra.autor_nome || "").trim();

    if (sobBruto.includes(";") || nomBruto.includes(";")) {
      const combinados = `${sobBruto}${nomBruto ? `; ${nomBruto}` : ""}`
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean);
      listaAutores = combinados.map(formatarNomeAutorAbnt).filter(Boolean);
    } else if (sobBruto) {
      const autorPrincipal = nomBruto ? `${sobBruto.toUpperCase()}, ${nomBruto}` : sobBruto.toUpperCase();
      listaAutores = [autorPrincipal];
    }
  }

  let autorPrefixo = "AUTOR DESCONHECIDO";
  let usaEtAl = false;

  if (listaAutores.length > 3) {
    autorPrefixo = listaAutores[0].replace(/\.+$/, "");
    usaEtAl = true;
  } else if (listaAutores.length > 0) {
    autorPrefixo = listaAutores.map((a) => a.replace(/\.+$/, "")).join("; ");
  }

  // 2. Título e Subtítulo
  const titulo = String(obra.titulo || "Sem título").trim();
  const subtitulo = obra.subtitulo ? String(obra.subtitulo).trim() : "";

  // 3. Local (se houver, senão omitir), Editora e Ano de Publicação
  const local = String(
    obra.local_publicacao || obra.marc21_extras?.local_publicacao || ""
  ).trim();
  const editora = String(obra.editora || "").trim();
  const ano = obra.ano_publicacao ? String(obra.ano_publicacao).trim() : "";

  let imprenta = "";
  const editoraAno = [editora, ano].filter(Boolean).join(", ");
  if (local && editoraAno) {
    imprenta = `${local}: ${editoraAno}.`;
  } else if (local) {
    imprenta = `${local}.`;
  } else if (editoraAno) {
    imprenta = `${editoraAno}.`;
  }

  // 4. Número de páginas, dimensões e ISBN
  const paginasRaw = obra.paginas ? `${obra.paginas} p.` : "";
  const dimensoesRaw = String(
    obra.dimensoes || obra.marc21_extras?.dimensoes || ""
  ).trim();
  let paginasTexto = "";
  if (paginasRaw && dimensoesRaw) {
    paginasTexto = `${paginasRaw}, ${dimensoesRaw.replace(/\.+$/, "")}.`;
  } else if (paginasRaw) {
    paginasTexto = paginasRaw;
  } else if (dimensoesRaw) {
    paginasTexto = `${dimensoesRaw.replace(/\.+$/, "")}.`;
  }
  const isbnTexto = obra.isbn_issn ? `ISBN ${obra.isbn_issn}.` : "";

  const blocoAutorTexto = usaEtAl ? `${autorPrefixo} et al.` : `${autorPrefixo}.`;
  const blocoAutorHtml = usaEtAl ? `${autorPrefixo} <em>et al.</em>.` : `${autorPrefixo}.`;

  const blocoTituloTexto = subtitulo ? `${titulo}: ${subtitulo}.` : `${titulo}.`;
  const blocoTituloHtml = subtitulo
    ? `<strong>${titulo}</strong>: ${subtitulo}.`
    : `<strong>${titulo}</strong>.`;

  const partesTexto = [
    blocoAutorTexto,
    blocoTituloTexto,
    imprenta,
    paginasTexto,
    isbnTexto,
  ].filter(Boolean);

  const partesHtml = [
    blocoAutorHtml,
    blocoTituloHtml,
    imprenta,
    paginasTexto,
    isbnTexto,
  ].filter(Boolean);

  return {
    autorPrefixo,
    usaEtAl,
    titulo,
    subtitulo,
    imprenta,
    paginasTexto,
    isbnTexto,
    textoPlano: partesTexto.join(" "),
    textoHtml: partesHtml.join(" "),
  };
}

/**
 * Extrai a parte numérica inicial de um código CDD (ex: "B869.93" -> 869.93, "028.5" -> 28.5)
 */
export function extrairNumeroCdd(cddBruto) {
  if (!cddBruto) return null;
  const limpo = String(cddBruto).trim().toUpperCase().replace(/^B/, "");
  const match = limpo.match(/^(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const num = Number.parseFloat(match[1]);
  return Number.isFinite(num) ? num : null;
}

/**
 * Verifica se o CDD de um livro satisfaz a regra de uma estante do SVG
 * (seja por lista de CDDs específicos ou por intervalo cdd_inicio .. cdd_fim).
 */
export function cddCorrespondeRegra(cddLivroBruto, regra) {
  if (!cddLivroBruto || !regra) return false;
  const cddLivro = String(cddLivroBruto).trim().toUpperCase();
  const cddLivroSemB = cddLivro.replace(/^B/, "");

  // 1. Verifica lista de CDDs específicos
  if (Array.isArray(regra.cdds_especificos) && regra.cdds_especificos.length > 0) {
    for (const espBruto of regra.cdds_especificos) {
      const esp = String(espBruto || "").trim().toUpperCase();
      if (!esp) continue;
      const espSemB = esp.replace(/^B/, "");
      if (
        cddLivro === esp ||
        cddLivroSemB === espSemB ||
        cddLivroSemB.startsWith(`${espSemB}.`)
      ) {
        return true;
      }
    }
  }

  // 2. Verifica intervalo numérico de CDD (cdd_inicio .. cdd_fim)
  const iniStr = String(regra.cdd_inicio || "").trim();
  const fimStr = String(regra.cdd_fim || "").trim();
  if (!iniStr && !fimStr) return false;

  const valLivro = extrairNumeroCdd(cddLivro);
  if (valLivro === null) return false;

  const valIni = iniStr ? extrairNumeroCdd(iniStr) : 0;
  let valFim = fimStr ? extrairNumeroCdd(fimStr) : 999.9999;

  if (fimStr && !fimStr.includes(".") && valFim !== null) {
    valFim += 0.9999;
  }

  if (valIni !== null && valFim !== null) {
    return valLivro >= valIni && valLivro <= valFim;
  }
  return false;
}

/**
 * Identifica no XML do SVG todos os elementos gráficos (<rect>, <path>, <g>, <polygon>)
 * que possuem atributo id (ex: id="estante-01").
 */
export function extrairElementosMapeaveisSvg(svgXml) {
  if (!svgXml || typeof svgXml !== "string") return [];
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgXml, "image/svg+xml");
    if (doc.querySelector("parsererror")) return [];

    const seletores = "rect[id], path[id], g[id], polygon[id]";
    const nodos = doc.querySelectorAll(seletores);
    const vistos = new Set();
    const lista = [];

    nodos.forEach((el) => {
      const id = (el.getAttribute("id") || "").trim();
      if (!id || vistos.has(id)) return;
      if (el.getAttribute("data-decorativo") === "true") return;
      if (el.closest("defs, clipPath, mask, [data-decorativo='true']")) return;
      vistos.add(id);
      lista.push({
        id,
        tag: el.tagName.toLowerCase(),
      });
    });

    return lista;
  } catch {
    return [];
  }
}

export const REGRAS_CDD_EXEMPLO_PADRAO = [
  {
    id: 1,
    svg_element_id: "estante-01",
    nome_estante: "Estante 01 — Generalidades e Computação",
    cdd_inicio: "000",
    cdd_fim: "099.99",
    cdds_especificos: ["028.5"],
    descricao: "Generalidades, Ciência da Computação, Biblioteconomia e Literatura Infantojuvenil (000 a 099.99)",
  },
  {
    id: 2,
    svg_element_id: "estante-02",
    nome_estante: "Estante 02 — Filosofia, Ciências Sociais e Línguas",
    cdd_inicio: "100",
    cdd_fim: "499.99",
    cdds_especificos: [],
    descricao: "Filosofia, Psicologia, Religião, Ciências Sociais, Direito, Educação e Linguística (100 a 499.99)",
  },
  {
    id: 3,
    svg_element_id: "estante-03",
    nome_estante: "Estante 03 — Ciências Naturais e Aplicadas",
    cdd_inicio: "500",
    cdd_fim: "699.99",
    cdds_especificos: [],
    descricao: "Matemática, Física, Química, Biologia, Medicina, Engenharia e Tecnologia (500 a 699.99)",
  },
  {
    id: 4,
    svg_element_id: "estante-04",
    nome_estante: "Estante 04 — Artes e Literatura Geral / Estrangeira",
    cdd_inicio: "700",
    cdd_fim: "859.99",
    cdds_especificos: ["741.5", "823.9", "823.92"],
    descricao: "Artes, Quadrinhos, Arquitetura e Literaturas Estrangeiras, incluindo Ficção Inglesa Moderna (823.9) e Século XXI (823.92) (700 a 859.99)",
  },
  {
    id: 5,
    svg_element_id: "estante-05",
    nome_estante: "Estante 05 — Literatura em Língua Portuguesa e História",
    cdd_inicio: "860",
    cdd_fim: "999.99",
    cdds_especificos: ["869.87", "869.3"],
    descricao: "Literatura Brasileira, Portuguesa, Espanhola, Geografia, Biografias e História Geral (860 a 999.99)",
  },
];

export const SVG_PLANTA_MODELO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 520" role="img" aria-label="Planta baixa da biblioteca com 5 estantes mapeadas">
  <rect x="12" y="12" width="896" height="496" fill="#2A3123" stroke="#8C9684" stroke-width="4" data-decorativo="true" />
  <rect x="28" y="28" width="864" height="464" fill="#333B2C" stroke="#5A6650" stroke-width="2" data-decorativo="true" />

  <text x="48" y="64" fill="#CDB840" font-family="Tahoma, Verdana, sans-serif" font-size="16" font-weight="bold" letter-spacing="1">SALÃO PRINCIPAL DO ACERVO — ARACÊ</text>
  <line x1="48" y1="76" x2="872" y2="76" stroke="#5A6650" stroke-width="2" data-decorativo="true" />

  <g id="estante-01">
    <rect x="56" y="108" width="144" height="220" fill="#4C5844" stroke="#CDB840" stroke-width="2.5" />
    <line x1="68" y1="164" x2="188" y2="164" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="68" y1="218" x2="188" y2="218" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="68" y1="272" x2="188" y2="272" stroke="#6E7D64" stroke-width="1.5" />
    <text x="128" y="140" text-anchor="middle" fill="#FFFFFF" font-family="Tahoma, Verdana, sans-serif" font-size="14" font-weight="bold" pointer-events="none">ESTANTE 01</text>
    <text x="128" y="196" text-anchor="middle" fill="#CDB840" font-family="Consolas, monospace" font-size="12" font-weight="bold" pointer-events="none">CDD 000–099</text>
    <text x="128" y="250" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Generalidades</text>
    <text x="128" y="302" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Infantojuvenil</text>
  </g>

  <g id="estante-02">
    <rect x="224" y="108" width="144" height="220" fill="#4C5844" stroke="#CDB840" stroke-width="2.5" />
    <line x1="236" y1="164" x2="356" y2="164" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="236" y1="218" x2="356" y2="218" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="236" y1="272" x2="356" y2="272" stroke="#6E7D64" stroke-width="1.5" />
    <text x="296" y="140" text-anchor="middle" fill="#FFFFFF" font-family="Tahoma, Verdana, sans-serif" font-size="14" font-weight="bold" pointer-events="none">ESTANTE 02</text>
    <text x="296" y="196" text-anchor="middle" fill="#CDB840" font-family="Consolas, monospace" font-size="12" font-weight="bold" pointer-events="none">CDD 100–499</text>
    <text x="296" y="250" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Filosofia / Sociais</text>
    <text x="296" y="302" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Línguas</text>
  </g>

  <g id="estante-03">
    <rect x="392" y="108" width="144" height="220" fill="#4C5844" stroke="#CDB840" stroke-width="2.5" />
    <line x1="404" y1="164" x2="524" y2="164" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="404" y1="218" x2="524" y2="218" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="404" y1="272" x2="524" y2="272" stroke="#6E7D64" stroke-width="1.5" />
    <text x="464" y="140" text-anchor="middle" fill="#FFFFFF" font-family="Tahoma, Verdana, sans-serif" font-size="14" font-weight="bold" pointer-events="none">ESTANTE 03</text>
    <text x="464" y="196" text-anchor="middle" fill="#CDB840" font-family="Consolas, monospace" font-size="12" font-weight="bold" pointer-events="none">CDD 500–699</text>
    <text x="464" y="250" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Ciências Naturais</text>
    <text x="464" y="302" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Aplicadas</text>
  </g>

  <g id="estante-04">
    <rect x="560" y="108" width="144" height="220" fill="#4C5844" stroke="#CDB840" stroke-width="2.5" />
    <line x1="572" y1="164" x2="692" y2="164" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="572" y1="218" x2="692" y2="218" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="572" y1="272" x2="692" y2="272" stroke="#6E7D64" stroke-width="1.5" />
    <text x="632" y="140" text-anchor="middle" fill="#FFFFFF" font-family="Tahoma, Verdana, sans-serif" font-size="14" font-weight="bold" pointer-events="none">ESTANTE 04</text>
    <text x="632" y="196" text-anchor="middle" fill="#CDB840" font-family="Consolas, monospace" font-size="12" font-weight="bold" pointer-events="none">CDD 700–859</text>
    <text x="632" y="250" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Artes e HQs</text>
    <text x="632" y="302" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Lit. Estrangeira</text>
  </g>

  <g id="estante-05">
    <rect x="728" y="108" width="144" height="220" fill="#4C5844" stroke="#CDB840" stroke-width="2.5" />
    <line x1="740" y1="164" x2="860" y2="164" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="740" y1="218" x2="860" y2="218" stroke="#6E7D64" stroke-width="1.5" />
    <line x1="740" y1="272" x2="860" y2="272" stroke="#6E7D64" stroke-width="1.5" />
    <text x="800" y="140" text-anchor="middle" fill="#FFFFFF" font-family="Tahoma, Verdana, sans-serif" font-size="14" font-weight="bold" pointer-events="none">ESTANTE 05</text>
    <text x="800" y="196" text-anchor="middle" fill="#CDB840" font-family="Consolas, monospace" font-size="12" font-weight="bold" pointer-events="none">CDD 860–999</text>
    <text x="800" y="250" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">Lit. Lusófona</text>
    <text x="800" y="302" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="10.5" font-weight="600" pointer-events="none">História</text>
  </g>

  <rect x="56" y="378" width="280" height="86" fill="#3E4937" stroke="#8C9684" stroke-width="2" data-decorativo="true" />
  <text x="196" y="416" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="13" font-weight="bold" pointer-events="none">MESAS DE ESTUDO E LEITURA</text>
  <text x="196" y="440" text-anchor="middle" fill="#A0AA95" font-family="Tahoma, Verdana, sans-serif" font-size="11" pointer-events="none">Área Silenciosa de Consulta</text>

  <rect x="382" y="378" width="230" height="86" fill="#3E4937" stroke="#8C9684" stroke-width="2" data-decorativo="true" />
  <text x="497" y="416" text-anchor="middle" fill="#D8DED3" font-family="Tahoma, Verdana, sans-serif" font-size="13" font-weight="bold" pointer-events="none">BALCÃO DE ATENDIMENTO</text>
  <text x="497" y="440" text-anchor="middle" fill="#A0AA95" font-family="Tahoma, Verdana, sans-serif" font-size="11" pointer-events="none">Empréstimos e Devoluções</text>

  <rect x="664" y="408" width="208" height="56" fill="#2A3123" stroke="#CDB840" stroke-width="2" stroke-dasharray="6 4" data-decorativo="true" />
  <text x="768" y="442" text-anchor="middle" fill="#CDB840" font-family="Tahoma, Verdana, sans-serif" font-size="13" font-weight="bold" pointer-events="none">ENTRADA PRINCIPAL</text>
</svg>`;
