import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Optional
from fastapi import Header, HTTPException, status

ADMIN_USER = os.getenv("ARACE_ADMIN_USER", "admin")
ADMIN_PASS = os.getenv("ARACE_ADMIN_PASS", "arace2026")
AUTH_SECRET = os.getenv("ARACE_AUTH_SECRET", "arace-sigb-secret-key-2026")
TOKEN_TTL_SECONDS = int(os.getenv("ARACE_TOKEN_TTL_SECONDS", str(60 * 60 * 12)))


def gerar_token_sessao(usuario: str) -> str:
    agora = int(time.time())
    payload = {
        "sub": usuario,
        "iat": agora,
        "exp": agora + TOKEN_TTL_SECONDS,
        "jti": secrets.token_hex(8),
    }
    payload_bytes = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    payload_b64 = base64.urlsafe_b64encode(payload_bytes).decode("utf-8").rstrip("=")
    assinatura = hmac.new(
        AUTH_SECRET.encode("utf-8"),
        payload_b64.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"{payload_b64}.{assinatura}"


def validar_token_sessao(token: str) -> Optional[dict]:
    if not token or "." not in token:
        return None
    try:
        payload_b64, assinatura_recebida = token.split(".", 1)
        assinatura_esperada = hmac.new(
            AUTH_SECRET.encode("utf-8"),
            payload_b64.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(assinatura_recebida, assinatura_esperada):
            return None

        padding = "=" * (-len(payload_b64) % 4)
        payload_json = base64.urlsafe_b64decode(payload_b64 + padding).decode("utf-8")
        dados = json.loads(payload_json)
        if int(dados.get("exp", 0)) < int(time.time()):
            return None
        return dados
    except Exception:
        return None


def validar_credenciais_admin(usuario: str, senha: str) -> bool:
    usuario_ok = hmac.compare_digest(usuario.strip(), ADMIN_USER)
    senha_ok = hmac.compare_digest(senha, ADMIN_PASS)
    return bool(usuario_ok and senha_ok)


def verificar_admin_autenticado(
    authorization: Optional[str] = Header(default=None),
) -> str:
    token_extraido = ""
    if authorization and authorization.lower().startswith("bearer "):
        token_extraido = authorization[7:].strip()

    dados = validar_token_sessao(token_extraido)
    if not dados or not dados.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Acesso restrito. Autentique-se para acessar os recursos administrativos.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return str(dados["sub"])
