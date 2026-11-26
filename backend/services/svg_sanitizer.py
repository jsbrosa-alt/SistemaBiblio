import re
import xml.etree.ElementTree as ET
from fastapi import HTTPException, status

LIMITE_BYTES_SVG = 2 * 1024 * 1024  # 2 MB

TAGS_PROIBIDAS = {
    "script",
    "foreignobject",
    "iframe",
    "object",
    "embed",
    "audio",
    "video",
    "canvas",
}

PADRAO_VALOR_PERIGOSO = re.compile(
    r"^\s*(javascript:|vbscript:|data:\s*text/html)",
    re.IGNORECASE,
)

ET.register_namespace("", "http://www.w3.org/2000/svg")
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")


def _nome_local(tag: str) -> str:
    if not isinstance(tag, str):
        return ""
    if "}" in tag:
        return tag.split("}", 1)[1].lower()
    return tag.lower()


def _limpar_elemento_recursivo(elemento: ET.Element) -> None:
    filhos_para_remover = []
    for filho in list(elemento):
        nome_tag = _nome_local(filho.tag)
        if nome_tag in TAGS_PROIBIDAS:
            filhos_para_remover.append(filho)
        else:
            _limpar_elemento_recursivo(filho)

    for filho in filhos_para_remover:
        elemento.remove(filho)

    atributos_para_remover = []
    for chave, valor in list(elemento.attrib.items()):
        nome_attr = _nome_local(chave)
        texto_valor = str(valor or "")
        if nome_attr.startswith("on") or PADRAO_VALOR_PERIGOSO.search(texto_valor):
            atributos_para_remover.append(chave)

    for chave in atributos_para_remover:
        del elemento.attrib[chave]


def sanitizar_svg_xml(conteudo_xml: str) -> str:
    """Valida tamanho, bloqueia entidades XML externas e remove scripts/handlers de um SVG."""
    if not conteudo_xml or not conteudo_xml.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O conteúdo SVG enviado está vazio.",
        )

    tamanho_bytes = len(conteudo_xml.encode("utf-8"))
    if tamanho_bytes > LIMITE_BYTES_SVG:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="O arquivo SVG excede o limite máximo permitido de 2 MB.",
        )

    texto_limpo = conteudo_xml.strip()
    texto_upper = texto_limpo.upper()
    if "<!ENTITY" in texto_upper or "<!DOCTYPE" in texto_upper:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Declarações DOCTYPE ou entidades XML externas não são permitidas no SVG.",
        )

    try:
        raiz = ET.fromstring(texto_limpo)
    except ET.ParseError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Documento XML/SVG malformado: {exc}",
        ) from exc

    if _nome_local(raiz.tag) != "svg":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O elemento raiz do arquivo deve ser <svg>.",
        )

    _limpar_elemento_recursivo(raiz)
    return ET.tostring(raiz, encoding="unicode", method="xml")
