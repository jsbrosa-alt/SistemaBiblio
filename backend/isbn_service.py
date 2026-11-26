import os
import io
import re
import asyncio
import httpx
from PIL import Image
from typing import Optional, Dict, Any, List
from classificador import (
    separar_nome_autor,
    calcular_cdd_automatico,
    calcular_cutter_automatico,
    inferir_classificacao_por_assuntos,
    traduzir_assuntos_para_portugues,
    traduzir_assuntos_para_portugues_async,
)

PASTA_CAPAS = os.path.join(os.path.dirname(__file__), "static", "capas")
os.makedirs(PASTA_CAPAS, exist_ok=True)


def _carregar_env_local() -> None:
    caminho_env = os.path.join(os.path.dirname(__file__), ".env")
    if not os.path.isfile(caminho_env):
        return
    try:
        with open(caminho_env, "r", encoding="utf-8") as f:
            for linha in f:
                linha_limpa = linha.strip()
                if not linha_limpa or linha_limpa.startswith("#") or "=" not in linha_limpa:
                    continue
                chave, valor = linha_limpa.split("=", 1)
                chave = chave.strip()
                valor = valor.strip().strip('"').strip("'")
                if chave and chave not in os.environ:
                    os.environ[chave] = valor
    except Exception:
        pass


_carregar_env_local()
GOOGLE_BOOKS_API_KEY = os.getenv("GOOGLE_BOOKS_API_KEY", "")


def _limpar_cdd_api(cdd_bruto: str) -> Optional[str]:
    """Limpa barras de segmentação da Biblioteca do Congresso (ex: '869.9/1' -> '869.91')"""
    if not cdd_bruto:
        return None
    limpo = cdd_bruto.replace("/", "").strip()
    if limpo.upper() in {"[FIC]", "FIC", "E", "[E]"} or re.match(r"^J\d*", limpo, re.IGNORECASE):
        return "028.5"
    match = re.match(r"^(B?\d{3}(?:\.\d+)?)", limpo, re.IGNORECASE)
    return match.group(1).upper() if match else None


async def baixar_e_converter_capa_webp(url_imagem: str, identificador: str) -> Optional[str]:
    if not url_imagem:
        return None

    caminho_arquivo = os.path.join(PASTA_CAPAS, f"{identificador}.webp")
    url_relativa = f"/static/capas/{identificador}.webp"

    if os.path.exists(caminho_arquivo):
        return url_relativa

    url_limpa = url_imagem.replace("http://", "https://").replace("&edge=curl", "")

    try:
        async with httpx.AsyncClient(timeout=8.0, follow_redirects=True) as client:
            resp = await client.get(url_limpa)
            if resp.status_code != 200 or len(resp.content) < 1000:
                return None

            img = Image.open(io.BytesIO(resp.content))
            if img.mode in ("RGBA", "P", "CMYK"):
                img = img.convert("RGB")

            largura_max = 400
            if img.width > largura_max:
                proporcao = largura_max / float(img.width)
                nova_altura = int(float(img.height) * proporcao)
                img = img.resize((largura_max, nova_altura), Image.Resampling.LANCZOS)

            img.save(caminho_arquivo, format="WEBP", quality=80, method=6, optimize=True)
            return url_relativa
    except Exception as e:
        print(f"[Aviso] Falha ao processar capa para {identificador}: {e}")
        return None


async def _get_google_books_json(client: httpx.AsyncClient, url_com_key: str, url_sem_key: str = "") -> Optional[Dict[str, Any]]:
    """Consulta o Google Books tratando falhas transitórias 503/502 com retry rápido."""
    for tentativa in range(3):
        try:
            resp = await client.get(url_com_key)
            if resp.status_code == 200:
                return resp.json()
            if resp.status_code in (500, 502, 503, 504):
                await asyncio.sleep(0.35 * (tentativa + 1))
                continue
            if url_sem_key:
                resp_alt = await client.get(url_sem_key)
                if resp_alt.status_code == 200:
                    return resp_alt.json()
            break
        except Exception:
            await asyncio.sleep(0.25)
    return None


def _extrair_melhor_capa_gb(imagens: Any) -> Optional[str]:
    if not isinstance(imagens, dict):
        return None
    return (
        imagens.get("extraLarge")
        or imagens.get("large")
        or imagens.get("medium")
        or imagens.get("thumbnail")
        or imagens.get("smallThumbnail")
    )


def _extrair_dimensoes_gb(dims: Any) -> str:
    if not isinstance(dims, dict):
        return ""
    partes_dim = [str(dims.get(k)).strip() for k in ("height", "width", "thickness") if dims.get(k)]
    return " x ".join(partes_dim)


async def buscar_no_google_books(client: httpx.AsyncClient, isbn: str) -> Optional[Dict[str, Any]]:
    """1ª Tentativa: Google Books API com chave oficial (Inspeciona todos os volumes retornados para o ISBN)"""
    try:
        url_com_key = f"https://www.googleapis.com/books/v1/volumes?q=isbn:{isbn}&key={GOOGLE_BOOKS_API_KEY}"
        url_sem_key = f"https://www.googleapis.com/books/v1/volumes?q=isbn:{isbn}"
        data = await _get_google_books_json(client, url_com_key, url_sem_key)
        items = (data or {}).get("items") or []
        if not items:
            return None

        titulo = ""
        subtitulo = ""
        sobrenome = ""
        nome = ""
        editora = ""
        ano = None
        paginas = None
        dimensoes = ""
        capa = None
        assuntos: List[str] = []

        for item in items:
            info = item.get("volumeInfo", {})
            if not titulo and info.get("title"):
                titulo = str(info["title"]).strip()
            if not subtitulo and info.get("subtitle"):
                subtitulo = str(info["subtitle"]).strip()

            autores = [str(a).strip() for a in (info.get("authors") or []) if str(a).strip()]
            if autores:
                cand_sob, cand_nome = separar_nome_autor(autores[0])
                if not sobrenome:
                    sobrenome, nome = cand_sob, cand_nome
                elif cand_sob == sobrenome and len(cand_nome) > len(nome):
                    nome = cand_nome

            if not editora and info.get("publisher"):
                editora = str(info["publisher"]).strip()

            if not ano and info.get("publishedDate"):
                m_ano = re.search(r"\b(1[4-9]\d{2}|20\d{2})\b", str(info["publishedDate"]))
                if m_ano:
                    ano = int(m_ano.group(1))

            if not paginas:
                pg = info.get("pageCount")
                if str(pg).isdigit() and int(pg) > 0:
                    paginas = int(pg)

            if not dimensoes and info.get("dimensions"):
                dimensoes = _extrair_dimensoes_gb(info.get("dimensions"))

            if not capa:
                capa = _extrair_melhor_capa_gb(info.get("imageLinks"))

            if info.get("mainCategory"):
                assuntos.append(str(info["mainCategory"]).strip())
            for cat in (info.get("categories") or []):
                for parte in str(cat).split("/"):
                    if parte.strip():
                        assuntos.append(parte.strip())

            desc = str(info.get("description") or "").lower()
            if any(k in desc for k in ["infantojuvenil", "infanto-juvenil", "literatura infantil", "livro infantil"]):
                assuntos.append("Literatura infantojuvenil")

        # Consulta o selfLink do 1º volume para enriquecer dimensões, capa de alta resolução, páginas, categorias e autor
        if (not capa or not paginas or not assuntos or not sobrenome or not dimensoes) and items[0].get("selfLink"):
            try:
                self_link = str(items[0]["selfLink"])
                sep = "&" if "?" in self_link else "?"
                self_json = await _get_google_books_json(
                    client,
                    f"{self_link}{sep}key={GOOGLE_BOOKS_API_KEY}",
                    self_link,
                )
                if self_json:
                    v_info = self_json.get("volumeInfo", {})
                    if not sobrenome and v_info.get("authors"):
                        sobrenome, nome = separar_nome_autor(str(v_info["authors"][0]))
                    if not editora and v_info.get("publisher"):
                        editora = str(v_info["publisher"]).strip()
                    if not paginas and v_info.get("pageCount"):
                        pg_v = v_info.get("pageCount")
                        if str(pg_v).isdigit() and int(pg_v) > 0:
                            paginas = int(pg_v)
                    if not dimensoes and v_info.get("dimensions"):
                        dimensoes = _extrair_dimensoes_gb(v_info.get("dimensions"))
                    if not capa and v_info.get("imageLinks"):
                        capa = _extrair_melhor_capa_gb(v_info.get("imageLinks"))
                    if v_info.get("mainCategory"):
                        assuntos.append(str(v_info["mainCategory"]).strip())
                    for cat in (v_info.get("categories") or []):
                        for parte in str(cat).split("/"):
                            if parte.strip():
                                assuntos.append(parte.strip())
            except Exception:
                pass

        return {
            "fonte": "Google Books",
            "titulo": titulo,
            "subtitulo": subtitulo,
            "autor_sobrenome": sobrenome,
            "autor_nome": nome,
            "editora": editora,
            "ano_publicacao": ano,
            "paginas": paginas,
            "dimensoes": dimensoes,
            "capa_remota": capa,
            "cdd_oficial": None,
            "assuntos": assuntos,
        }
    except Exception:
        pass
    return None


async def buscar_na_brasil_api(client: httpx.AsyncClient, isbn: str) -> Optional[Dict[str, Any]]:
    """2ª Tentativa: BrasilAPI (CBL + provedores complementares Mercado Editorial / OpenLibrary)"""
    try:
        titulo = ""
        subtitulo = ""
        sobrenome = ""
        nome = ""
        editora = ""
        local_pub = ""
        ano = None
        paginas = None
        dimensoes = ""
        capa = None
        assuntos: List[str] = []

        urls_brasil_api = [
            f"https://brasilapi.com.br/api/isbn/v1/{isbn}",
            f"https://brasilapi.com.br/api/isbn/v1/{isbn}?providers=mercado-editorial,open-library,google-books",
        ]

        for url_br in urls_brasil_api:
            try:
                resp = await client.get(url_br)
                if resp.status_code != 200:
                    continue
                d = resp.json()
                if not titulo and d.get("title"):
                    titulo = str(d.get("title")).strip()
                if not subtitulo and d.get("subtitle"):
                    subtitulo = str(d.get("subtitle")).strip()

                autores = [str(a).strip() for a in (d.get("authors") or []) if str(a).strip()]
                if autores and not sobrenome:
                    sobrenome, nome = separar_nome_autor(autores[0])

                if not editora and d.get("publisher"):
                    editora = str(d.get("publisher")).strip()

                if not local_pub and d.get("location"):
                    local_pub = str(d.get("location")).strip()

                if not ano and d.get("year") and str(d.get("year")).isdigit():
                    ano = int(d.get("year"))

                pg_br = d.get("page_count")
                if not paginas and str(pg_br).isdigit() and int(pg_br) > 0:
                    paginas = int(pg_br)

                dim_obj = d.get("dimensions") or {}
                if not dimensoes and isinstance(dim_obj, dict) and (dim_obj.get("height") or dim_obj.get("width")):
                    h = dim_obj.get("height")
                    w = dim_obj.get("width")
                    unit = dim_obj.get("unit") or "cm"
                    if h and w:
                        dimensoes = f"{h} x {w} {unit}".strip()
                    elif h:
                        dimensoes = f"{h} {unit}".strip()

                if not capa and d.get("cover_url"):
                    capa = str(d.get("cover_url")).strip()

                for a_str in (d.get("subjects") or []):
                    if str(a_str).strip():
                        assuntos.append(str(a_str).strip())

                sinopse = str(d.get("synopsis") or "").lower()
                if any(k in sinopse for k in ["infantojuvenil", "infanto-juvenil", "literatura infantil", "livro infantil"]):
                    assuntos.append("Literatura infantojuvenil")

                if titulo and sobrenome and paginas and ano and capa and assuntos:
                    break
            except Exception:
                continue

        if not (titulo or sobrenome or assuntos or capa):
            return None

        return {
            "fonte": "BrasilAPI",
            "titulo": titulo,
            "subtitulo": subtitulo,
            "autor_sobrenome": sobrenome,
            "autor_nome": nome,
            "editora": editora,
            "local_publicacao": local_pub,
            "ano_publicacao": ano,
            "paginas": paginas,
            "dimensoes": dimensoes,
            "capa_remota": capa,
            "cdd_oficial": None,
            "assuntos": assuntos,
        }
    except Exception:
        pass
    return None


async def buscar_na_open_library(client: httpx.AsyncClient, isbn: str) -> Optional[Dict[str, Any]]:
    """3ª Tentativa: Open Library API (https://openlibrary.org/isbn/{isbn}.json + Work + jscmd=data + search.json)"""
    try:
        titulo = ""
        subtitulo = ""
        autor_raw = ""
        editora = ""
        ano = None
        paginas = None
        capa = None
        cdd_extraido = None
        assuntos: List[str] = []

        # 1. Consulta o endpoint direto da Edição (https://openlibrary.org/isbn/{isbn}.json) e da Obra (/works/OL...W.json)
        try:
            resp_ed = await client.get(f"https://openlibrary.org/isbn/{isbn}.json")
            if resp_ed.status_code == 200:
                ed_json = resp_ed.json()
                if not titulo:
                    titulo = (ed_json.get("title") or "").strip()
                if not subtitulo:
                    subtitulo = (ed_json.get("subtitle") or "").strip()
                if not editora and ed_json.get("publishers"):
                    editora = str(ed_json["publishers"][0]).strip()
                if not paginas:
                    pg_ed = ed_json.get("number_of_pages")
                    if str(pg_ed).isdigit() and int(pg_ed) > 0:
                        paginas = int(pg_ed)
                if not ano and ed_json.get("publish_date"):
                    m_ano = re.search(r"\b(1[4-9]\d{2}|20\d{2})\b", str(ed_json.get("publish_date")))
                    if m_ano:
                        ano = int(m_ano.group(1))
                if not capa and ed_json.get("covers"):
                    cov_ids = [c for c in ed_json["covers"] if isinstance(c, int) and c > 0]
                    if cov_ids:
                        capa = f"https://covers.openlibrary.org/b/id/{cov_ids[0]}-L.jpg"
                if not cdd_extraido:
                    for dw in (ed_json.get("dewey_decimal_class") or []):
                        cdd_extraido = _limpar_cdd_api(str(dw))
                        if cdd_extraido:
                            break
                for s in (ed_json.get("subjects") or []):
                    if str(s).strip():
                        assuntos.append(str(s).strip())

                # Busca na Work vinculada (onde ficam os assuntos detalhados, capas e autores na Open Library)
                works = ed_json.get("works") or []
                if works and isinstance(works[0], dict) and works[0].get("key"):
                    work_key = works[0]["key"]
                    resp_work = await client.get(f"https://openlibrary.org{work_key}.json")
                    if resp_work.status_code == 200:
                        work_json = resp_work.json()
                        if not capa and work_json.get("covers"):
                            w_covs = [c for c in work_json["covers"] if isinstance(c, int) and c > 0]
                            if w_covs:
                                capa = f"https://covers.openlibrary.org/b/id/{w_covs[0]}-L.jpg"
                        for s in (work_json.get("subjects") or []):
                            if str(s).strip():
                                assuntos.append(str(s).strip())
                        if not cdd_extraido:
                            for dw in (work_json.get("dewey_number") or []):
                                cdd_extraido = _limpar_cdd_api(str(dw))
                                if cdd_extraido:
                                    break
                        if not autor_raw:
                            work_authors = work_json.get("authors") or []
                            if work_authors and isinstance(work_authors[0], dict):
                                author_obj = work_authors[0].get("author") or work_authors[0]
                                author_key = author_obj.get("key") if isinstance(author_obj, dict) else None
                                if author_key:
                                    resp_aut = await client.get(f"https://openlibrary.org{author_key}.json")
                                    if resp_aut.status_code == 200:
                                        autor_raw = (resp_aut.json().get("name") or "").strip()

                if not autor_raw and ed_json.get("by_statement"):
                    autor_raw = str(ed_json.get("by_statement")).strip().rstrip(".")
        except Exception:
            pass

        # 2. Complementa via jscmd=data caso falte capa, autor, páginas ou CDD
        try:
            url = f"https://openlibrary.org/api/books?bibkeys=ISBN:{isbn}&format=json&jscmd=data"
            resp = await client.get(url)
            if resp.status_code == 200:
                data = resp.json()
                chave = f"ISBN:{isbn}"
                if chave in data:
                    info = data[chave]
                    if not titulo:
                        titulo = (info.get("title") or "").strip()
                    if not subtitulo:
                        subtitulo = (info.get("subtitle") or "").strip()

                    autores = info.get("authors") or []
                    if not autor_raw and autores:
                        autor_raw = autores[0].get("name", "") if isinstance(autores[0], dict) else str(autores[0])
                    if not autor_raw and info.get("by_statement"):
                        autor_raw = str(info.get("by_statement")).strip().rstrip(".")

                    editoras = info.get("publishers") or []
                    if not editora and editoras:
                        editora = (editoras[0].get("name", "") if isinstance(editoras[0], dict) else str(editoras[0])).strip()

                    if not ano:
                        data_pub = str(info.get("publish_date", ""))
                        match_ano = re.search(r"\b(1[4-9]\d{2}|20\d{2})\b", data_pub)
                        ano = int(match_ano.group(1)) if match_ano else None

                    if not paginas:
                        pg = info.get("number_of_pages")
                        if str(pg).isdigit() and int(pg) > 0:
                            paginas = int(pg)

                    if not capa:
                        capa = info.get("cover", {}).get("large") or info.get("cover", {}).get("medium")

                    if not cdd_extraido:
                        classificacoes = info.get("classifications") or {}
                        lista_dewey = classificacoes.get("dewey_decimal_class") or []
                        for dw in lista_dewey:
                            cdd_extraido = _limpar_cdd_api(str(dw))
                            if cdd_extraido:
                                break

                    for campo_assunto in ("subjects", "subject_places", "subject_times"):
                        itens = info.get(campo_assunto) or []
                        for s in itens:
                            nome_s = s.get("name", "") if isinstance(s, dict) else str(s)
                            if nome_s.strip():
                                assuntos.append(nome_s.strip())
        except Exception:
            pass

        # 3. Complementa via Open Library Search API (/search.json?isbn=...) quando algum dado ou capa não veio na edição
        if not (titulo and autor_raw and paginas and capa and assuntos):
            try:
                url_search = (
                    f"https://openlibrary.org/search.json?isbn={isbn}"
                    "&fields=key,title,subtitle,author_name,publisher,publish_year,first_publish_year,number_of_pages_median,cover_i,ddc,subject&limit=3"
                )
                resp_s = await client.get(url_search)
                if resp_s.status_code == 200:
                    docs = resp_s.json().get("docs") or []
                    for doc in docs:
                        if not titulo and doc.get("title"):
                            titulo = str(doc["title"]).strip()
                        if not subtitulo and doc.get("subtitle"):
                            subtitulo = str(doc["subtitle"]).strip()
                        if not autor_raw and doc.get("author_name"):
                            autor_raw = str(doc["author_name"][0]).strip()
                        if not editora and doc.get("publisher"):
                            editora = str(doc["publisher"][0]).strip()
                        if not ano:
                            anos_doc = doc.get("publish_year") or []
                            if anos_doc and str(anos_doc[0]).isdigit():
                                ano = int(anos_doc[0])
                            elif doc.get("first_publish_year") and str(doc.get("first_publish_year")).isdigit():
                                ano = int(doc["first_publish_year"])
                        if not paginas:
                            pg_med = doc.get("number_of_pages_median")
                            if str(pg_med).isdigit() and int(pg_med) > 0:
                                paginas = int(pg_med)
                        if not capa and doc.get("cover_i"):
                            capa = f"https://covers.openlibrary.org/b/id/{doc['cover_i']}-L.jpg"
                        if not cdd_extraido:
                            for dw in (doc.get("ddc") or []):
                                cdd_extraido = _limpar_cdd_api(str(dw))
                                if cdd_extraido:
                                    break
                        for s in (doc.get("subject") or []):
                            if str(s).strip():
                                assuntos.append(str(s).strip())
            except Exception:
                pass

        if not (titulo or autor_raw or assuntos or cdd_extraido or capa):
            return None

        sobrenome, nome = separar_nome_autor(autor_raw) if autor_raw else ("", "")

        return {
            "fonte": "Open Library",
            "titulo": titulo,
            "subtitulo": subtitulo,
            "autor_sobrenome": sobrenome,
            "autor_nome": nome,
            "editora": editora,
            "ano_publicacao": ano,
            "paginas": paginas,
            "capa_remota": capa,
            "cdd_oficial": cdd_extraido,
            "assuntos": assuntos,
        }
    except Exception:
        pass
    return None


async def _enriquecer_campos_faltantes_por_titulo(
    client: httpx.AsyncClient,
    acumulado: Dict[str, Any],
    todos_assuntos: List[str],
    todas_capas: List[str],
    fontes_utilizadas: List[str],
) -> None:
    """
    Caso após a consulta por ISBN nas 3 APIs ainda falte algum campo essencial
    (como capa_remota, paginas, autor_sobrenome, ano_publicacao ou assuntos),
    faz uma busca complementar por Título (+ Autor/Editora) no Google Books e Open Library.
    """
    titulo = (acumulado.get("titulo") or "").strip()
    if not titulo:
        return

    falta_algo = (
        not todas_capas
        or not acumulado.get("paginas")
        or not acumulado.get("autor_sobrenome")
        or not acumulado.get("ano_publicacao")
        or not todos_assuntos
    )
    if not falta_algo:
        return

    from urllib.parse import quote
    titulo_limpo = re.split(r"\s*[-–—:]\s*Portuguese edition", titulo, flags=re.IGNORECASE)[0].strip()
    autor_busca = f"{acumulado.get('autor_nome', '')} {acumulado.get('autor_sobrenome', '')}".strip()
    editora_busca = (acumulado.get("editora") or "").strip()

    queries_gb: List[str] = []
    if autor_busca:
        queries_gb.append(f"intitle:{quote(titulo_limpo)}+inauthor:{quote(autor_busca)}")
    if editora_busca:
        queries_gb.append(f"intitle:{quote(titulo_limpo)}+inpublisher:{quote(editora_busca)}")
    queries_gb.append(f"intitle:{quote(titulo_limpo)}")

    contribuiu_gb = False
    for q_gb in queries_gb:
        if todas_capas and acumulado.get("paginas") and acumulado.get("autor_sobrenome") and acumulado.get("ano_publicacao") and todos_assuntos:
            break
        url_com_k = f"https://www.googleapis.com/books/v1/volumes?q={q_gb}&maxResults=5&key={GOOGLE_BOOKS_API_KEY}"
        url_sem_k = f"https://www.googleapis.com/books/v1/volumes?q={q_gb}&maxResults=5"
        data_gb = await _get_google_books_json(client, url_com_k, url_sem_k)
        for item in (data_gb or {}).get("items") or []:
            info = item.get("volumeInfo") or {}
            t_item = str(info.get("title") or "").strip().lower()
            if titulo_limpo.lower() not in t_item and t_item not in titulo_limpo.lower():
                continue

            if not acumulado.get("autor_sobrenome") and info.get("authors"):
                sob_c, nom_c = separar_nome_autor(str(info["authors"][0]))
                if sob_c:
                    acumulado["autor_sobrenome"] = sob_c
                    acumulado["autor_nome"] = nom_c
                    contribuiu_gb = True
                    if not autor_busca:
                        autor_busca = f"{nom_c} {sob_c}".strip()

            if not acumulado.get("paginas"):
                pg = info.get("pageCount")
                if str(pg).isdigit() and int(pg) > 20:
                    acumulado["paginas"] = int(pg)
                    contribuiu_gb = True

            if not acumulado.get("ano_publicacao") and info.get("publishedDate"):
                m_a = re.search(r"\b(1[4-9]\d{2}|20\d{2})\b", str(info["publishedDate"]))
                if m_a:
                    acumulado["ano_publicacao"] = int(m_a.group(1))
                    contribuiu_gb = True

            if not acumulado.get("dimensoes") and info.get("dimensions"):
                dim_extra = _extrair_dimensoes_gb(info.get("dimensions"))
                if dim_extra:
                    acumulado["dimensoes"] = dim_extra
                    contribuiu_gb = True

            capa_cand = _extrair_melhor_capa_gb(info.get("imageLinks"))
            if capa_cand and capa_cand not in todas_capas:
                todas_capas.append(capa_cand)
                if not acumulado.get("capa_remota"):
                    acumulado["capa_remota"] = capa_cand
                contribuiu_gb = True

            for cat in (info.get("categories") or []):
                for parte in str(cat).split("/"):
                    if parte.strip():
                        todos_assuntos.append(parte.strip())
                        contribuiu_gb = True

    if contribuiu_gb and "Google Books" not in fontes_utilizadas:
        fontes_utilizadas.append("Google Books")

    # Se ainda faltar páginas, capa, CDD ou assuntos, consulta Open Library Search por título + autor
    if not todas_capas or not acumulado.get("paginas") or len(todos_assuntos) < 2 or not acumulado.get("cdd_oficial"):
        try:
            q_ol = f"title={quote(titulo_limpo)}"
            if autor_busca:
                q_ol += f"&author={quote(autor_busca)}"
            url_ol_s = (
                f"https://openlibrary.org/search.json?{q_ol}"
                "&fields=title,author_name,number_of_pages_median,first_publish_year,cover_i,ddc,subject&limit=3"
            )
            resp_ol_s = await client.get(url_ol_s)
            if resp_ol_s.status_code == 200:
                contribuiu_ol = False
                for doc in resp_ol_s.json().get("docs") or []:
                    if not acumulado.get("autor_sobrenome") and doc.get("author_name"):
                        sob_o, nom_o = separar_nome_autor(str(doc["author_name"][0]))
                        if sob_o:
                            acumulado["autor_sobrenome"] = sob_o
                            acumulado["autor_nome"] = nom_o
                            contribuiu_ol = True
                    if not acumulado.get("paginas"):
                        pg_m = doc.get("number_of_pages_median")
                        if str(pg_m).isdigit() and int(pg_m) > 20:
                            acumulado["paginas"] = int(pg_m)
                            contribuiu_ol = True
                    if not acumulado.get("ano_publicacao") and doc.get("first_publish_year"):
                        if str(doc["first_publish_year"]).isdigit():
                            acumulado["ano_publicacao"] = int(doc["first_publish_year"])
                            contribuiu_ol = True
                    if doc.get("cover_i"):
                        c_url = f"https://covers.openlibrary.org/b/id/{doc['cover_i']}-L.jpg"
                        if c_url not in todas_capas:
                            todas_capas.append(c_url)
                            if not acumulado.get("capa_remota"):
                                acumulado["capa_remota"] = c_url
                            contribuiu_ol = True
                    if not acumulado.get("cdd_oficial"):
                        for dw in (doc.get("ddc") or []):
                            cdd_cand = _limpar_cdd_api(str(dw))
                            if cdd_cand:
                                acumulado["cdd_oficial"] = cdd_cand
                                contribuiu_ol = True
                                break
                    for s in (doc.get("subject") or [])[:12]:
                        if str(s).strip():
                            todos_assuntos.append(str(s).strip())
                            contribuiu_ol = True
                if contribuiu_ol and "Open Library" not in fontes_utilizadas:
                    fontes_utilizadas.append("Open Library")
        except Exception:
            pass


async def consultar_isbn_em_cascata(isbn_sujo: str) -> Optional[Dict[str, Any]]:
    isbn = "".join(c for c in isbn_sujo if c.isdigit() or c.upper() == "X")
    if len(isbn) not in (10, 13):
        return None

    headers = {"User-Agent": "Arace/1.0 (Gestao de Acervo Bibliografico)"}

    acumulado: Dict[str, Any] = {
        "titulo": "",
        "subtitulo": "",
        "autor_sobrenome": "",
        "autor_nome": "",
        "editora": "",
        "local_publicacao": "",
        "ano_publicacao": None,
        "paginas": None,
        "dimensoes": "",
        "capa_remota": None,
        "cdd_oficial": None,
    }
    todos_assuntos: List[str] = []
    todas_capas: List[str] = []
    fontes_utilizadas: List[str] = []

    async with httpx.AsyncClient(timeout=8.0, headers=headers, follow_redirects=True) as client:
        # Ordem estrita em cascata (Waterfall):
        # 1ª Tentativa: Google Books -> 2ª Tentativa: BrasilAPI -> 3ª Tentativa: Open Library
        funcoes_cascata = (
            buscar_no_google_books,
            buscar_na_brasil_api,
            buscar_na_open_library,
        )

        for buscar_fn in funcoes_cascata:
            try:
                parcial = await buscar_fn(client, isbn)
            except Exception:
                parcial = None

            if not isinstance(parcial, dict) or not parcial:
                continue

            contribuiu = False

            # Se ainda não tinha autor, ou tinha só sobrenome sem prenome (ou abreviado), complementa da próxima API
            if not acumulado["autor_sobrenome"] and parcial.get("autor_sobrenome"):
                acumulado["autor_sobrenome"] = parcial["autor_sobrenome"]
                acumulado["autor_nome"] = parcial.get("autor_nome", "")
                contribuiu = True
            elif (
                parcial.get("autor_sobrenome") == acumulado["autor_sobrenome"]
                and len(parcial.get("autor_nome", "")) > len(acumulado.get("autor_nome", ""))
            ):
                acumulado["autor_nome"] = parcial["autor_nome"]
                contribuiu = True

            for chave in (
                "titulo",
                "subtitulo",
                "editora",
                "local_publicacao",
                "ano_publicacao",
                "paginas",
                "dimensoes",
                "capa_remota",
                "cdd_oficial",
            ):
                if not acumulado.get(chave) and parcial.get(chave):
                    acumulado[chave] = parcial[chave]
                    contribuiu = True

            if parcial.get("capa_remota") and parcial["capa_remota"] not in todas_capas:
                todas_capas.append(parcial["capa_remota"])

            if parcial.get("assuntos"):
                todos_assuntos.extend(parcial["assuntos"])
                contribuiu = True

            if contribuiu and parcial.get("fonte") not in fontes_utilizadas:
                fontes_utilizadas.append(parcial["fonte"])

        if not acumulado["titulo"]:
            return None

        # Caso o título da Open Library tenha vindo com sufixo técnico em inglês, limpa mantendo o título em português
        acumulado["titulo"] = re.split(
            r"\s*[-–—]\s*Portuguese edition.*$",
            acumulado["titulo"],
            flags=re.IGNORECASE,
        )[0].strip()

        # Enriquecimento complementar por título/autor/editora para preencher capa, páginas, autor ou assuntos faltantes
        await _enriquecer_campos_faltantes_por_titulo(
            client,
            acumulado,
            todos_assuntos,
            todas_capas,
            fontes_utilizadas,
        )

        # Também inclui título e subtítulo como contexto auxiliar caso as APIs tragam termos explícitos neles
        assuntos_para_inferencia = list(todos_assuntos)
        for texto_extra in (acumulado["titulo"], acumulado["subtitulo"]):
            if texto_extra and any(
                termo in texto_extra.lower()
                for termo in ("infantil", "infantojuvenil", "quadrinhos", "mangá", "manga", "poesia", "poemas", "contos", "crônicas", "biografia")
            ):
                assuntos_para_inferencia.append(texto_extra)

        # 1. Infere Categoria, Gênero, Origem, Público-Alvo e Período a partir de todos os assuntos + CDD oficial + Ano
        inferencia = inferir_classificacao_por_assuntos(
            assuntos_para_inferencia,
            acumulado["cdd_oficial"],
            acumulado["ano_publicacao"],
        )

        # Se o ISBN começa com 97885 ou 97865 (Brasil) e não veio origem definida, assume brasileira
        if isbn.startswith(("97885", "97865", "85")) and "origem_autor" not in inferencia:
            inferencia["origem_autor"] = "brasileira"

        tipo_acervo = inferencia.get("tipo_acervo", "livro")
        cat = inferencia.get("categoria_principal", "literatura")
        gen = inferencia.get("genero_literario", "romance_ficcao")
        orig = inferencia.get("origem_autor", "brasileira")
        pub = inferencia.get("publico_alvo", "adulto")
        subdiv = inferencia.get("subdivisao_literaria", "")

        # 2. Define o CDD: Se for infantojuvenil é 028.5; senão prioriza CDD oficial da API ou calcula com a inferência
        if pub == "infantil":
            cdd_sugerido = "028.5"
        else:
            cdd_sugerido = acumulado["cdd_oficial"] or calcular_cdd_automatico(tipo_acervo, cat, gen, orig, pub, subdiv)

        cutter_sugerido = calcular_cutter_automatico(
            acumulado["autor_sobrenome"],
            acumulado["titulo"],
            tipo_acervo,
            acumulado["autor_nome"],
        )

        assuntos_traduzidos = await traduzir_assuntos_para_portugues_async(
            todos_assuntos,
            client=client,
            limite=10,
        )

        # 3. Baixa e converte a capa em WebP tentando todas as URLs de capa coletadas em cascata
        caminho_webp = None
        url_openlib_cover = f"https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg?default=false"
        if url_openlib_cover not in todas_capas:
            todas_capas.append(url_openlib_cover)

        for url_candidata in todas_capas:
            if not url_candidata:
                continue
            caminho_webp = await baixar_e_converter_capa_webp(url_candidata, isbn)
            if caminho_webp:
                acumulado["capa_remota"] = url_candidata
                break

        return {
            **acumulado,
            "tipo_acervo": tipo_acervo,
            "categoria_principal": cat,
            "genero_literario": gen,
            "origem_autor": orig,
            "publico_alvo": pub,
            "subdivisao_literaria": subdiv,
            "cdd_sugerido": cdd_sugerido,
            "cutter_sugerido": cutter_sugerido,
            "assuntos_detectados": assuntos_traduzidos,
            "capa_url": caminho_webp,
            "isbn_limpo": isbn,
            "fonte": " + ".join(fontes_utilizadas) if fontes_utilizadas else "Base Online",
        }
