/**
 * Utilitário Global de Limpeza, Formatação e Tradução de Tags de Assunto
 * (OpenLibrary / Google Books / MARC21 / BISAC -> Português Padronizado)
 */

const DICIONARIO_ASSUNTOS_EN_PT = {
  // Literatura Infantojuvenil, Fantasia e Temas Frequentes (OpenLibrary / Google Books)
  "juvenile fiction": "Ficção Infantojuvenil",
  "juvenile nonfiction": "Não-Ficção Infantojuvenil",
  "juvenile non-fiction": "Não-Ficção Infantojuvenil",
  "juvenile literature": "Literatura Infantojuvenil",
  "juvenile works": "Literatura Infantojuvenil",
  "juvenile poetry": "Poesia Infantojuvenil",
  "juvenile drama": "Teatro Infantojuvenil",
  "children's literature": "Literatura Infantil",
  "childrens literature": "Literatura Infantil",
  "children's fiction": "Ficção Infantil",
  "childrens fiction": "Ficção Infantil",
  "children's stories": "Histórias Infantis",
  "childrens stories": "Histórias Infantis",
  "children's books": "Livros Infantis",
  "children": "Infantil",
  "young adult": "Literatura Juvenil",
  "young adult fiction": "Ficção Jovem Adulto",
  "young adult literature": "Literatura Juvenil",
  "ya fiction": "Ficção Jovem Adulto",
  "bedtime stories": "Histórias para Dormir",
  "picture books": "Livros Ilustrados",
  "board books": "Livros Cartonados",
  "fairy tales": "Contos de Fadas",
  "fairy tale": "Contos de Fadas",
  "fables": "Fábulas",
  "folklore": "Folclore",
  "mythology": "Mitologia",
  "legends": "Lendas",

  // Fantasia, Magia, Criaturas e Sobrenatural
  "fantasy": "Fantasia",
  "fantasy fiction": "Literatura Fantástica",
  "epic fantasy": "Fantasia Épica",
  "urban fantasy": "Fantasia Urbana",
  "dark fantasy": "Fantasia Sombria",
  "high fantasy": "Alta Fantasia",
  "magic": "Magia",
  "magic tricks": "Ilusionismo e Mágica",
  "magic and supernatural": "Magia e Sobrenatural",
  "supernatural": "Sobrenatural",
  "paranormal": "Paranormal",
  "paranormal fiction": "Ficção Paranormal",
  "witchcraft": "Bruxaria",
  "wizards": "Bruxos",
  "wizard": "Bruxo",
  "witches": "Bruxas",
  "witch": "Bruxa",
  "sorcerers": "Feiticeiros",
  "magicians": "Magos",
  "spells": "Feitiços",
  "alchemy": "Alquimia",
  "ghosts": "Fantasmas",
  "ghost": "Fantasma",
  "ghost stories": "Histórias de Fantasmas",
  "haunted houses": "Casas Assombradas",
  "spirits": "Espíritos",
  "vampires": "Vampiros",
  "vampire": "Vampiro",
  "werewolves": "Lobisomens",
  "zombies": "Zumbis",
  "monsters": "Monstros",
  "monster": "Monstro",
  "dragons": "Dragões",
  "dragon": "Dragão",
  "elves": "Elfos",
  "fairies": "Fadas",
  "demons": "Demônios",
  "angels": "Anjos",
  "mythical creatures": "Criaturas Míticas",
  "imaginary places": "Lugares Imaginários",
  "time travel": "Viagem no Tempo",
  "parallel worlds": "Mundos Paralelos",

  // Vida Escolar, Família, Crescimento e Temas Humanos
  "schools": "Escolas",
  "school": "Escola",
  "school life": "Vida Escolar",
  "school stories": "Histórias Escolares",
  "boarding schools": "Internatos",
  "boarding school": "Internato",
  "high school": "Ensino Médio",
  "middle school": "Ensino Fundamental",
  "universities and colleges": "Universidades",
  "college life": "Vida Universitária",
  "students": "Estudantes",
  "teachers": "Professores",
  "orphans": "Órfãos",
  "orphan": "Órfão",
  "friendship": "Amizade",
  "best friends": "Melhores Amigos",
  "family": "Família",
  "family life": "Vida Familiar",
  "brothers and sisters": "Irmãos",
  "siblings": "Irmãos",
  "parents": "Pais e Filhos",
  "mothers and daughters": "Mães e Filhas",
  "fathers and sons": "Pais e Filhos",
  "growing up": "Amadurecimento",
  "coming of age": "Amadurecimento",
  "adolescence": "Adolescência",
  "teenagers": "Adolescentes",
  "youth": "Juventude",
  "courage": "Coragem",
  "bravery": "Bravura",
  "cleverness": "Astúcia e Inteligência",
  "intelligence": "Inteligência",
  "resilience": "Resiliência",
  "perseverance": "Perseverança",
  "challenges and overcoming obstacles": "Desafios e Superação",
  "overcoming obstacles": "Superação de Obstáculos",
  "good and evil": "Bem e Mal",
  "identity": "Identidade",
  "self-discovery": "Autodescoberta",
  "survival": "Sobrevivência",
  "secrets": "Segredos",
  "revenge": "Vingança",
  "betrayal": "Traição",
  "justice": "Justiça",
  "freedom": "Liberdade",
  "liberty": "Liberdade",
  "hope": "Esperança",
  "grief": "Luto",
  "death": "Morte",
  "love": "Amor",
  "marriage": "Casamento",
  "women": "Mulheres",
  "men": "Homens",
  "animals": "Animais",
  "dogs": "Cães",
  "cats": "Gatos",
  "horses": "Cavalos",

  // Gêneros Literários Principais
  "fiction": "Ficção",
  "nonfiction": "Não-Ficção",
  "non-fiction": "Não-Ficção",
  "general fiction": "Ficção Geral",
  "literary fiction": "Ficção Literária",
  "literary collections": "Coletâneas Literárias",
  "literature": "Literatura",
  "modern literature": "Literatura Moderna",
  "contemporary literature": "Literatura Contemporânea",
  "world literature": "Literatura Universal",
  "classics": "Clássicos da Literatura",
  "classic": "Clássico",
  "classic literature": "Literatura Clássica",
  "classical literature": "Literatura Clássica",
  "novel": "Romance",
  "novels": "Romances",
  "romance": "Romance",
  "romance fiction": "Romance",
  "love stories": "Histórias de Amor",
  "historical romance": "Romance Histórico",
  "contemporary romance": "Romance Contemporâneo",
  "adventure": "Aventura",
  "action & adventure": "Ação e Aventura",
  "action and adventure": "Ação e Aventura",
  "adventure stories": "Histórias de Aventura",
  "adventure and adventurers": "Aventura e Aventureiros",
  "sea stories": "Histórias Marítimas",
  "pirates": "Piratas",
  "mystery": "Mistério",
  "mysteries": "Mistérios",
  "mystery fiction": "Ficção de Mistério",
  "mystery and detective stories": "Ficção Policial e Mistério",
  "detective and mystery stories": "Ficção Policial e Mistério",
  "detective": "Policial / Detetive",
  "detectives": "Detetives",
  "private investigators": "Investigadores",
  "crime": "Crime e Ficção Policial",
  "crime fiction": "Ficção Policial",
  "true crime": "Crimes Reais",
  "murder": "Investigação Criminal",
  "espionage": "Espionagem",
  "spies": "Espiões",
  "thriller": "Suspense",
  "thrillers": "Suspense",
  "suspense": "Suspense",
  "psychological thriller": "Suspense Psicológico",
  "legal stories": "Ficção Jurídica",
  "horror": "Terror",
  "horror fiction": "Ficção de Terror",
  "horror tales": "Contos de Terror",
  "gothic fiction": "Ficção Gótica",
  "science fiction": "Ficção Científica",
  "sci-fi": "Ficção Científica",
  "space warfare": "Ficção Científica Espacial",
  "space": "Espaço",
  "aliens": "Alienígenas",
  "robots": "Robôs",
  "cyberpunk": "Cyberpunk",
  "dystopia": "Distopia",
  "dystopias": "Distopia",
  "dystopian": "Distopia",
  "dystopian fiction": "Distopia",
  "utopias": "Utopia",
  "apocalyptic": "Ficção Apocalíptica",
  "apocalyptic fiction": "Ficção Apocalíptica",
  "post-apocalyptic": "Ficção Pós-Apocalíptica",
  "post-apocalyptic fiction": "Ficção Pós-Apocalíptica",
  "post apocalyptic fiction": "Ficção Pós-Apocalíptica",
  "historical fiction": "Ficção Histórica",
  "war stories": "Narrativas de Guerra",
  "war": "Guerra",
  "effects of war": "Efeitos da Guerra",
  "severe poverty": "Pobreza Extrema",
  "poverty": "Pobreza",
  "starvation": "Fome",
  "hunger": "Fome",
  "oppression": "Opressão",
  "self-sacrifice": "Autossacrifício",
  "self sacrifice": "Autossacrifício",
  "competition": "Competição",
  "contests": "Competição",
  "rebellion": "Rebelião / Revolução",
  "revolutions": "Rebelião / Revolução",
  "revolution": "Rebelião / Revolução",
  "totalitarianism": "Totalitarismo",
  "interpersonal relations": "Relações Interpessoais",
  "psychological fiction": "Ficção Psicológica",
  "domestic fiction": "Drama Familiar",
  "political fiction": "Ficção Política",
  "social problem": "Questões Sociais",
  "satire": "Sátira",
  "humor": "Humor",
  "humorous stories": "Histórias de Humor",
  "wit and humor": "Humor e Sátira",
  "comedy": "Comédia",
  "short stories": "Contos",
  "short story": "Conto",
  "tales": "Contos",
  "anthologies": "Antologias",
  "poetry": "Poesia",
  "poems": "Poemas",
  "epic poetry": "Poesia Épica",
  "drama": "Teatro/Drama",
  "dramatic works": "Teatro/Drama",
  "plays": "Peças Teatrais",
  "theater": "Teatro",
  "theatre": "Teatro",
  "tragedy": "Tragédia",
  "essays": "Ensaios",
  "letters": "Cartas e Epistolografia",
  "diaries": "Diários",
  "speeches": "Discursos",
  "literary criticism": "Crítica Literária",
  "criticism and interpretation": "Crítica e Interpretação Literária",
  "history and criticism": "História e Crítica Literária",

  // Literaturas Nacionais
  "english literature": "Literatura Inglesa",
  "english fiction": "Ficção Inglesa",
  "english poetry": "Poesia Inglesa",
  "english drama": "Teatro Inglês",
  "british literature": "Literatura Britânica",
  "british and irish fiction": "Ficção Britânica e Irlandesa",
  "american literature": "Literatura Norte-Americana",
  "american fiction": "Ficção Norte-Americana",
  "american poetry": "Poesia Norte-Americana",
  "brazilian literature": "Literatura Brasileira",
  "brazilian fiction": "Ficção Brasileira",
  "brazilian poetry": "Poesia Brasileira",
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

  // Quadrinhos e Cultura Visual
  "comics": "Histórias em Quadrinhos",
  "comic books": "Histórias em Quadrinhos",
  "comic books, strips, etc": "Histórias em Quadrinhos",
  "comics & graphic novels": "Histórias em Quadrinhos",
  "comics and graphic novels": "Histórias em Quadrinhos",
  "graphic novels": "Romances Gráficos (HQ)",
  "graphic novel": "Romance Gráfico (HQ)",
  "manga": "Mangá",
  "superheroes": "Super-Heróis",
  "cartoons and comics": "Cartuns e Quadrinhos",

  // Computação, Ciências Exatas e Tecnologia
  "computers": "Computação",
  "computer": "Computação",
  "computing": "Computação",
  "computer science": "Ciência da Computação",
  "information technology": "Tecnologia da Informação",
  "programming": "Programação",
  "computer programming": "Programação de Computadores",
  "programming languages": "Linguagens de Programação",
  "software engineering": "Engenharia de Software",
  "software": "Software",
  "web development": "Desenvolvimento Web",
  "algorithms": "Algoritmos",
  "data structures": "Estruturas de Dados",
  "databases": "Banco de Dados",
  "data science": "Ciência de Dados",
  "artificial intelligence": "Inteligência Artificial",
  "machine learning": "Aprendizado de Máquina",
  "cybersecurity": "Segurança da Informação",
  "computer networks": "Redes de Computadores",
  "operating systems": "Sistemas Operacionais",
  "science": "Ciências",
  "sciences": "Ciências",
  "mathematics": "Matemática",
  "algebra": "Álgebra",
  "calculus": "Cálculo",
  "statistics": "Estatística",
  "astronomy": "Astronomia",
  "astrophysics": "Astrofísica",
  "physics": "Física",
  "quantum theory": "Física Quântica",
  "chemistry": "Química",
  "biology": "Biologia",
  "genetics": "Genética",
  "evolution": "Evolução",
  "ecology": "Ecologia",
  "environment": "Meio Ambiente",
  "climate change": "Mudanças Climáticas",
  "nature": "Natureza",
  "botany": "Botânica",
  "zoology": "Zoologia",
  "geology": "Geologia",
  "technology": "Tecnologia",
  "technology & engineering": "Engenharia e Tecnologia",
  "engineering": "Engenharia",
  "robotics": "Robótica",
  "electronics": "Eletrônica",

  // Saúde, Psicologia, Filosofia e Religião
  "medicine": "Medicina",
  "medical": "Medicina e Saúde",
  "health": "Saúde",
  "health & fitness": "Saúde e Bem-Estar",
  "nutrition": "Nutrição",
  "nursing": "Enfermagem",
  "public health": "Saúde Pública",
  "neuroscience": "Neurociência",
  "psychology": "Psicologia",
  "mental health": "Saúde Mental",
  "psychoanalysis": "Psicanálise",
  "psychiatry": "Psiquiatria",
  "cognitive psychology": "Psicologia Cognitiva",
  "self-help": "Autoajuda e Desenvolvimento Pessoal",
  "self help": "Autoajuda e Desenvolvimento Pessoal",
  "personal growth": "Desenvolvimento Pessoal",
  "philosophy": "Filosofia",
  "ethics": "Ética",
  "logic": "Lógica",
  "metaphysics": "Metafísica",
  "epistemology": "Epistemologia",
  "existentialism": "Existencialismo",
  "stoicism": "Estoicismo",
  "religion": "Religião",
  "theology": "Teologia",
  "spirituality": "Espiritualidade",
  "christianity": "Cristianismo",
  "bible": "Bíblia",
  "buddhism": "Budismo",
  "islam": "Islamismo",
  "judaism": "Judaísmo",

  // Ciências Humanas, Sociais, Direito, Economia e Educação
  "history": "História",
  "world history": "História Geral",
  "ancient history": "História Antiga",
  "medieval history": "História Medieval",
  "modern history": "História Moderna",
  "civilization": "Civilização",
  "world war, 1914-1918": "Primeira Guerra Mundial",
  "world war, 1939-1945": "Segunda Guerra Mundial",
  "world war ii": "Segunda Guerra Mundial",
  "world war i": "Primeira Guerra Mundial",
  "archaeology": "Arqueologia",
  "biography": "Biografia",
  "biographies": "Biografias",
  "biography & autobiography": "Biografia e Autobiografia",
  "autobiography": "Autobiografia",
  "memoir": "Memórias",
  "memoirs": "Memórias",
  "geography": "Geografia",
  "travel": "Viagens",
  "social science": "Ciências Sociais",
  "social sciences": "Ciências Sociais",
  "sociology": "Sociologia",
  "social life and customs": "Vida Social e Costumes",
  "social conditions": "Condições Sociais",
  "culture": "Cultura",
  "anthropology": "Antropologia",
  "political science": "Ciência Política",
  "politics": "Política",
  "politics and government": "Política e Governo",
  "government": "Governo",
  "democracy": "Democracia",
  "human rights": "Direitos Humanos",
  "international relations": "Relações Internacionais",
  "economics": "Economia",
  "finance": "Finanças",
  "business": "Administração e Negócios",
  "business & economics": "Administração e Economia",
  "management": "Gestão",
  "leadership": "Liderança",
  "entrepreneurship": "Empreendedorismo",
  "marketing": "Marketing",
  "accounting": "Contabilidade",
  "law": "Direito",
  "constitutional law": "Direito Constitucional",
  "criminal law": "Direito Penal",
  "civil law": "Direito Civil",
  "education": "Educação",
  "teaching": "Ensino e Pedagogia",
  "pedagogy": "Pedagogia",
  "linguistics": "Linguística",
  "language": "Línguas e Linguagem",
  "language arts & disciplines": "Linguística e Letras",
  "foreign language study": "Estudo de Línguas",
  "journalism": "Jornalismo",
  "communication": "Comunicação",
  "library science": "Biblioteconomia",
  "reference": "Obras de Referência",

  // Artes, Música, Cinema, Esportes e Cotidiano
  "art": "Arte",
  "arts": "Artes",
  "fine arts": "Belas-Artes",
  "painting": "Pintura",
  "sculpture": "Escultura",
  "drawing": "Desenho",
  "design": "Design",
  "architecture": "Arquitetura e Urbanismo",
  "photography": "Fotografia",
  "music": "Música",
  "performing arts": "Artes Cênicas",
  "film": "Cinema",
  "movies": "Cinema",
  "motion pictures": "Cinema",
  "dance": "Dança",
  "cooking": "Culinária e Gastronomia",
  "cookery": "Culinária e Gastronomia",
  "gastronomy": "Gastronomia",
  "gardening": "Jardinagem",
  "crafts & hobbies": "Artesanato e Passatempos",
  "games": "Jogos",
  "sports": "Esportes",
  "sports & recreation": "Esportes e Recreação",
};

const NACIONALIDADES_EN_PT = {
  english: ["Inglesa", "Inglês"],
  british: ["Britânica", "Britânico"],
  irish: ["Irlandesa", "Irlandês"],
  scottish: ["Escocesa", "Escocês"],
  australian: ["Australiana", "Australiano"],
  american: ["Norte-Americana", "Norte-Americano"],
  canadian: ["Canadense", "Canadense"],
  brazilian: ["Brasileira", "Brasileiro"],
  portuguese: ["Portuguesa", "Português"],
  french: ["Francesa", "Francês"],
  german: ["Alemã", "Alemão"],
  italian: ["Italiana", "Italiano"],
  spanish: ["Espanhola", "Espanhol"],
  "latin american": ["Latino-Americana", "Latino-Americano"],
  mexican: ["Mexicana", "Mexicano"],
  argentine: ["Argentina", "Argentino"],
  chilean: ["Chilena", "Chileno"],
  colombian: ["Colombiana", "Colombiano"],
  russian: ["Russa", "Russo"],
  polish: ["Polonesa", "Polonês"],
  greek: ["Grega", "Grego"],
  latin: ["Latina", "Latino"],
  japanese: ["Japonesa", "Japonês"],
  chinese: ["Chinesa", "Chinês"],
  indian: ["Indiana", "Indiano"],
  arabic: ["Árabe", "Árabe"],
  african: ["Africana", "Africano"],
  swedish: ["Sueca", "Sueco"],
  norwegian: ["Norueguesa", "Norueguês"],
  danish: ["Dinamarquesa", "Dinamarquês"],
};

const SECULOS_EN_PT = {
  "21st century": "Século XXI",
  "20th century": "Século XX",
  "19th century": "Século XIX",
  "18th century": "Século XVIII",
  "17th century": "Século XVII",
  "16th century": "Século XVI",
  "15th century": "Século XV",
};

const PREFIXOS_TAG_EN_PT = [
  [/^series\s*:\s*/i, "Série: "],
  [/^serie\s*:\s*/i, "Série: "],
  [/^série\s*:\s*/i, "Série: "],
  [/^subject\s*:\s*/i, "Assunto: "],
  [/^place\s*:\s*/i, "Local: "],
  [/^time\s*:\s*/i, "Período: "],
  [/^person\s*:\s*/i, "Personagem: "],
  [/^character\s*:\s*/i, "Personagem: "],
];

const TERMOS_RUIDO_DESCARTAVEIS = new Set([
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
  "translations into portuguese",
  "translations into english",
  "specimens",
  "etc",
]);

const PREFIXOS_RUIDO_DESCARTAVEIS = [
  "nyt:",
  "new york times",
  "collectionid:",
  "reading level",
  "lexile",
  "dewey decimal",
  "bestseller",
];

const CONECTIVOS_MINUSCULOS_PT = new Set([
  "de",
  "da",
  "do",
  "das",
  "dos",
  "e",
  "em",
  "na",
  "no",
  "nas",
  "nos",
  "para",
  "por",
  "com",
  "a",
  "o",
  "as",
  "os",
]);

const PREFIXOS_HIFEN_GRAMATICAL = new Set([
  "não",
  "nao",
  "pós",
  "pos",
  "pré",
  "pre",
  "auto",
  "anti",
  "pró",
  "pro",
  "semi",
  "super",
  "ultra",
  "infra",
  "inter",
  "intra",
  "extra",
  "multi",
  "neo",
  "pan",
  "sub",
  "vice",
  "ex",
  "recém",
  "recem",
  "além",
  "alem",
  "aquém",
  "aquem",
  "bem",
  "mal",
  "sem",
  "norte",
  "sul",
  "leste",
  "oeste",
  "afro",
  "anglo",
  "euro",
  "franco",
  "greco",
  "hispano",
  "indo",
  "ítalo",
  "italo",
  "judaico",
  "latino",
  "luso",
  "sino",
  "sócio",
  "socio",
  "psico",
  "físico",
  "fisico",
  "químico",
  "quimico",
  "político",
  "politico",
  "econômico",
  "economico",
  "histórico",
  "historico",
  "técnico",
  "tecnico",
  "científico",
  "cientifico",
  "médico",
  "medico",
  "cirúrgico",
  "cirurgico",
  "obra",
  "obras",
  "guarda",
  "arco",
  "beija",
  "couve",
  "porta",
  "bate",
  "mão",
  "dia",
  "passo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sci",
  "e",
]);

/**
 * Troca hífens entre palavras por espaço quando apropriado (ex: "Jogos-Vorazes" -> "Jogos Vorazes"),
 * convertendo "infanto-juvenil" para "Infantojuvenil" e preservando hífens gramaticais (ex: "Pós-Apocalíptica").
 */
export function normalizarHifensTag(textoBruto) {
  if (!textoBruto) return "";
  let texto = String(textoBruto)
    .replace(/_/g, " ")
    .replace(/\binfanto-juvenil\b/gi, "Infantojuvenil")
    .replace(/\binfanto-juvenis\b/gi, "Infantojuvenis");

  texto = texto.replace(
    /([A-Za-zÀ-ÖØ-öø-ÿ0-9]+)-([A-Za-zÀ-ÖØ-öø-ÿ0-9]+)/g,
    (match, p1, p2) => {
      const chaveComposta = `${p1}-${p2}`.toLowerCase();
      if (DICIONARIO_ASSUNTOS_EN_PT[chaveComposta]) {
        return match;
      }
      if (PREFIXOS_HIFEN_GRAMATICAL.has(p1.toLowerCase())) {
        return `${p1}-${p2}`;
      }
      return `${p1} ${p2}`;
    }
  );

  return texto.replace(/\s+/g, " ").trim();
}

function capitalizarExpressao(texto) {
  const limpo = String(texto || "").trim();
  if (!limpo) return "";
  return limpo.charAt(0).toUpperCase() + limpo.slice(1);
}

function capitalizarTituloProprio(texto) {
  const palavras = normalizarHifensTag(texto)
    .split(/\s+/)
    .filter(Boolean);
  return palavras
    .map((p, idx) => {
      const lower = p.toLowerCase();
      if (idx > 0 && CONECTIVOS_MINUSCULOS_PT.has(lower)) {
        return lower;
      }
      if (/^[IVXLCDM]+$/.test(p) && p.length <= 5) {
        return p;
      }
      return p.charAt(0).toUpperCase() + p.slice(1);
    })
    .join(" ");
}

function resolverSegmentoNoDicionario(segmentoBruto) {
  if (!segmentoBruto) return { texto: "", traduzidoPeloDicionario: true };

  // 1. Substitui underscores por espaços e normaliza espaços múltiplos
  let textoOriginal = String(segmentoBruto)
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[.,;:/-]+|[.,;:/-]+$/g, "")
    .trim();

  if (!textoOriginal || textoOriginal.length < 2) {
    return { texto: "", traduzidoPeloDicionario: true };
  }

  const lowerOriginal = textoOriginal.toLowerCase();
  const textoSemHifen = normalizarHifensTag(textoOriginal);
  const lowerSemHifen = textoSemHifen.toLowerCase();

  // Filtra ruídos técnicos de APIs externas
  if (
    TERMOS_RUIDO_DESCARTAVEIS.has(lowerOriginal) ||
    TERMOS_RUIDO_DESCARTAVEIS.has(lowerSemHifen)
  ) {
    return { texto: "", traduzidoPeloDicionario: true };
  }
  if (
    PREFIXOS_RUIDO_DESCARTAVEIS.some(
      (pref) => lowerOriginal.includes(pref) || lowerSemHifen.includes(pref)
    )
  ) {
    return { texto: "", traduzidoPeloDicionario: true };
  }

  // 2. Traduz prefixos estruturados como "Series:Jogos-Vorazes" -> "Série: Jogos Vorazes"
  for (const [regexPrefixo, rotuloPt] of PREFIXOS_TAG_EN_PT) {
    if (regexPrefixo.test(textoOriginal)) {
      const valorRestante = normalizarHifensTag(
        textoOriginal.replace(regexPrefixo, "").trim()
      );
      if (!valorRestante) return { texto: "", traduzidoPeloDicionario: true };
      const dicMatch =
        DICIONARIO_ASSUNTOS_EN_PT[valorRestante.toLowerCase()];
      const valorTraduzido = dicMatch || capitalizarTituloProprio(valorRestante);
      return {
        texto: `${rotuloPt}${valorTraduzido}`,
        traduzidoPeloDicionario: Boolean(dicMatch),
        prefixoPt: rotuloPt,
        valorRestanteBruto: valorRestante,
      };
    }
  }

  // 3. Correspondência direta no dicionário principal (com ou sem hífen)
  if (DICIONARIO_ASSUNTOS_EN_PT[lowerOriginal]) {
    return {
      texto: DICIONARIO_ASSUNTOS_EN_PT[lowerOriginal],
      traduzidoPeloDicionario: true,
    };
  }
  if (DICIONARIO_ASSUNTOS_EN_PT[lowerSemHifen]) {
    return {
      texto: DICIONARIO_ASSUNTOS_EN_PT[lowerSemHifen],
      traduzidoPeloDicionario: true,
    };
  }

  // 4. Séculos em inglês
  if (SECULOS_EN_PT[lowerOriginal] || SECULOS_EN_PT[lowerSemHifen]) {
    return {
      texto: SECULOS_EN_PT[lowerOriginal] || SECULOS_EN_PT[lowerSemHifen],
      traduzidoPeloDicionario: true,
    };
  }

  // 5. Padrões "<Nationality> literature / fiction / poetry / drama / short stories"
  const matchNac = lowerSemHifen.match(
    /^([a-z\s]+?)\s+(literature|fiction|poetry|drama|short stories|essays)$/
  );
  if (matchNac) {
    const [, nacEn, generoEn] = matchNac;
    const parNac = NACIONALIDADES_EN_PT[nacEn.trim()];
    if (parNac) {
      const [fem, masc] = parNac;
      if (generoEn === "literature")
        return { texto: `Literatura ${fem}`, traduzidoPeloDicionario: true };
      if (generoEn === "fiction")
        return { texto: `Ficção ${fem}`, traduzidoPeloDicionario: true };
      if (generoEn === "poetry")
        return { texto: `Poesia ${fem}`, traduzidoPeloDicionario: true };
      if (generoEn === "drama")
        return { texto: `Teatro ${masc}`, traduzidoPeloDicionario: true };
      if (generoEn === "short stories")
        return { texto: `Contos (${fem})`, traduzidoPeloDicionario: true };
      if (generoEn === "essays")
        return { texto: `Ensaios (${fem})`, traduzidoPeloDicionario: true };
    }
  }

  // 6. Expressões compostas ligadas por " and " ou " & " (ex: "Magic and Supernatural")
  if (/\s+(?:and|&)\s+/i.test(textoSemHifen)) {
    const subPartes = textoSemHifen.split(/\s+(?:and|&)\s+/i);
    if (subPartes.length === 2) {
      const esqLower = subPartes[0].trim().toLowerCase();
      const dirLower = subPartes[1].trim().toLowerCase();
      const esqPt = DICIONARIO_ASSUNTOS_EN_PT[esqLower];
      const dirPt = DICIONARIO_ASSUNTOS_EN_PT[dirLower];
      if (esqPt && dirPt) {
        return {
          texto: `${esqPt} e ${dirPt}`,
          traduzidoPeloDicionario: true,
        };
      }
    }
  }

  return {
    texto: capitalizarExpressao(textoSemHifen),
    traduzidoPeloDicionario: false,
  };
}

function traduzirSegmentoAtomico(segmentoBruto) {
  return resolverSegmentoNoDicionario(segmentoBruto).texto;
}

/**
 * Limpa, formata e traduz uma tag individual (simples ou composta por `--`, `—`, `/`, `;` ou `,`).
 * @param {string} tag
 * @returns {string}
 */
export function formatAndTranslateTag(tag) {
  if (tag === null || tag === undefined) return "";

  const textoLimpo = String(tag).replace(/_/g, " ").replace(/\s+/g, " ").trim();
  if (!textoLimpo) return "";

  // Verifica se a expressão completa (mesmo contendo vírgula, ex: "World War, 1939-1945") está no dicionário
  const chaveInteira = textoLimpo.toLowerCase();
  if (DICIONARIO_ASSUNTOS_EN_PT[chaveInteira]) {
    return DICIONARIO_ASSUNTOS_EN_PT[chaveInteira];
  }
  const chaveSemHifen = normalizarHifensTag(textoLimpo).toLowerCase();
  if (DICIONARIO_ASSUNTOS_EN_PT[chaveSemHifen]) {
    return DICIONARIO_ASSUNTOS_EN_PT[chaveSemHifen];
  }

  // Caso seja composta (separada por `--`, `—`, `/`, `;` ou `,`), traduz cada parte individualmente
  if (/(?:--|—|\/|;|,)/.test(textoLimpo)) {
    const delimitadorExibicao = textoLimpo.includes("--") || textoLimpo.includes("—") ? " — " : ", ";
    const partes = textoLimpo
      .split(/\s*(?:--|—|\/|;|,)\s*/)
      .map(traduzirSegmentoAtomico)
      .filter(Boolean);

    // Remove repetições dentro da própria tag composta (ex: "Ficção, Ficção")
    const unicas = [];
    const vistas = new Set();
    for (const p of partes) {
      const k = p.toLowerCase();
      if (!vistas.has(k)) {
        vistas.add(k);
        unicas.push(p);
      }
    }
    return unicas.join(delimitadorExibicao);
  }

  return traduzirSegmentoAtomico(textoLimpo);
}

/**
 * Processa um array de tags brutas (desmembrando hierarquias de API em tags limpas em Português
 * e eliminando duplicatas case-insensitive).
 * @param {string[]} listaTags
 * @returns {string[]}
 */
export function formatAndTranslateTags(listaTags) {
  if (!Array.isArray(listaTags)) return [];
  const resultado = [];
  const vistos = new Set();

  for (const bruto of listaTags) {
    if (!bruto) continue;
    const texto = String(bruto).replace(/_/g, " ").trim();
    if (!texto) continue;

    // Se a string inteira for uma chave conhecida no dicionário, preserva como tag única traduzida
    const lowerInteiro = texto.toLowerCase();
    const lowerSemHifen = normalizarHifensTag(texto).toLowerCase();
    const tradDireta =
      DICIONARIO_ASSUNTOS_EN_PT[lowerInteiro] ||
      DICIONARIO_ASSUNTOS_EN_PT[lowerSemHifen];
    if (tradDireta) {
      if (!vistos.has(tradDireta.toLowerCase())) {
        vistos.add(tradDireta.toLowerCase());
        resultado.push(tradDireta);
      }
      continue;
    }

    // Divide hierarquias de APIs ("Wizards -- Juvenile fiction", "Ghosts, Magic") em tags limpas individuais
    const segmentos = texto.split(/\s*(?:--|—|\/|\||;|,)\s*/);
    for (const seg of segmentos) {
      const traduzida = formatAndTranslateTag(seg);
      if (traduzida && !vistos.has(traduzida.toLowerCase())) {
        vistos.add(traduzida.toLowerCase());
        resultado.push(traduzida);
      }
    }
  }

  return resultado;
}

// ============================================================================
// CAMADA 2: FALLBACK DE TRADUÇÃO AUTOMÁTICA VIA GOOGLE TRANSLATE API GRATUITA
// ============================================================================
const CACHE_TRADUCAO_GOOGLE = new Map();

function pareceEstarEmPortugues(texto) {
  if (!texto) return true;
  // Se contém acentuação típica do português, já está em português
  if (/[áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ]/.test(texto)) {
    return true;
  }
  const lower = texto.toLowerCase().trim();
  const palavrasPtComuns = new Set([
    "literatura",
    "romance",
    "romances",
    "poesia",
    "poemas",
    "contos",
    "conto",
    "teatro",
    "drama",
    "historia",
    "direito",
    "economia",
    "filosofia",
    "psicologia",
    "sociologia",
    "infantil",
    "infantojuvenil",
    "juvenil",
    "jogos",
    "vorazes",
    "aventura",
    "suspense",
    "terror",
    "fantasia",
    "biografia",
    "ensaios",
    "artes",
    "cinema",
    "esportes",
    "computacao",
    "programacao",
    "engenharia",
    "medicina",
    "saude",
    "fome",
    "pobreza",
    "guerra",
    "morte",
    "amor",
    "amizade",
    "sobrevivencia",
    "distopia",
    "utopia",
    "totalitarismo",
  ]);
  const palavras = lower.split(/\s+/).filter(Boolean);
  if (
    palavras.length > 0 &&
    palavras.every((p) => palavrasPtComuns.has(p) || CONECTIVOS_MINUSCULOS_PT.has(p))
  ) {
    return true;
  }
  return false;
}

/**
 * Traduz uma tag em inglês via endpoint público gratuito do Google Translate.
 * @param {string} tag
 * @returns {Promise<string>}
 */
export async function traduzirTagViaGoogleTranslate(tag) {
  const limpo = normalizarHifensTag(tag);
  if (!limpo) return "";
  const chaveCache = limpo.toLowerCase();
  if (CACHE_TRADUCAO_GOOGLE.has(chaveCache)) {
    return CACHE_TRADUCAO_GOOGLE.get(chaveCache);
  }

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=pt&dt=t&q=${encodeURIComponent(
      limpo
    )}`;
    const res = await fetch(url);
    if (!res.ok) return capitalizarExpressao(limpo);
    const data = await res.json();
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const traduzidoBruto = data[0]
        .map((trecho) => (Array.isArray(trecho) && trecho[0] ? String(trecho[0]) : ""))
        .join("")
        .trim();
      if (traduzidoBruto) {
        const formatado = capitalizarExpressao(normalizarHifensTag(traduzidoBruto));
        CACHE_TRADUCAO_GOOGLE.set(chaveCache, formatado);
        return formatado;
      }
    }
  } catch {
    // Em caso de falha de rede/offline, preserva o termo formatado localmente
  }

  const fallback = capitalizarExpressao(limpo);
  CACHE_TRADUCAO_GOOGLE.set(chaveCache, fallback);
  return fallback;
}

/**
 * Processa um array de tags aplicando a Camada 1 (Dicionário Expandido + Limpeza de Hífens)
 * e a Camada 2 (Fallback assíncrono via Google Translate gratuito para tags fora do dicionário),
 * removendo duplicatas (case-insensitive) após a tradução.
 * @param {string[]} listaTags
 * @returns {Promise<string[]>}
 */
export async function formatAndTranslateTagsAsync(listaTags) {
  if (!Array.isArray(listaTags)) return [];

  const candidatos = [];

  for (const bruto of listaTags) {
    if (!bruto) continue;
    const texto = String(bruto).replace(/_/g, " ").trim();
    if (!texto) continue;

    const lowerInteiro = texto.toLowerCase();
    const lowerSemHifen = normalizarHifensTag(texto).toLowerCase();
    const tradDireta =
      DICIONARIO_ASSUNTOS_EN_PT[lowerInteiro] ||
      DICIONARIO_ASSUNTOS_EN_PT[lowerSemHifen];

    if (tradDireta) {
      candidatos.push({ texto: tradDireta, traduzidoPeloDicionario: true });
      continue;
    }

    const segmentos = texto.split(/\s*(?:--|—|\/|\||;|,)\s*/);
    for (const seg of segmentos) {
      const resolvido = resolverSegmentoNoDicionario(seg);
      if (resolvido.texto) {
        candidatos.push(resolvido);
      }
    }
  }

  const traduzidos = await Promise.all(
    candidatos.map(async (item) => {
      if (item.traduzidoPeloDicionario) {
        return item.texto;
      }
      if (item.prefixoPt && item.valorRestanteBruto) {
        if (pareceEstarEmPortugues(item.valorRestanteBruto)) {
          return item.texto;
        }
        const restoTrad = await traduzirTagViaGoogleTranslate(item.valorRestanteBruto);
        return `${item.prefixoPt}${capitalizarTituloProprio(restoTrad)}`;
      }
      if (pareceEstarEmPortugues(item.texto)) {
        return item.texto;
      }
      return traduzirTagViaGoogleTranslate(item.texto);
    })
  );

  // Remove tags duplicadas (case-insensitive) após a tradução
  const resultadoFinal = [];
  const vistos = new Set();
  for (const tagFinal of traduzidos) {
    const limpa = String(tagFinal || "").trim();
    if (!limpa) continue;
    const chave = limpa.toLowerCase();
    if (!vistos.has(chave)) {
      vistos.add(chave);
      resultadoFinal.push(limpa);
    }
  }

  return resultadoFinal;
}
