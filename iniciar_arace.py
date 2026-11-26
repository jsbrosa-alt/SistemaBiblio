#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Script multiplataforma de inicializacao automatica do sistema Arace.
Inicia Backend (FastAPI/Uvicorn) e Frontend (Vite/React) simultaneamente,
abre o navegador apos 2 segundos e encerra toda a arvore de processos ao receber Ctrl+C.
"""

import os
import platform
import shutil
import signal
import subprocess
import sys
import time
import webbrowser
from pathlib import Path
from typing import List, Optional, Tuple

IS_WINDOWS = platform.system().lower().startswith("win")
FRONTEND_URL = "http://localhost:5173"
BACKEND_URL = "http://localhost:8000"
DOCS_URL = "http://localhost:8000/docs"


def localizar_diretorios(base_dir: Path) -> Tuple[Path, Path]:
    """Localiza automaticamente os diretorios de backend e frontend a partir da raiz."""
    candidatos = [
        base_dir,
        base_dir / "SistemaBiblio",
    ]
    for raiz in candidatos:
        backend = raiz / "backend"
        frontend = raiz / "frontend"
        if backend.is_dir() and frontend.is_dir():
            return backend.resolve(), frontend.resolve()

    for sub in base_dir.iterdir():
        if sub.is_dir():
            backend = sub / "backend"
            frontend = sub / "frontend"
            if backend.is_dir() and frontend.is_dir():
                return backend.resolve(), frontend.resolve()

    raise FileNotFoundError(
        f"Nao foi possivel localizar as pastas 'backend' e 'frontend' a partir de {base_dir}"
    )


def _python_possui_uvicorn(python_bin: Path) -> bool:
    try:
        res = subprocess.run(
            [str(python_bin), "-c", "import uvicorn, fastapi"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=5,
            check=False,
        )
        return res.returncode == 0
    except Exception:
        return False


def detectar_python_backend(raiz_projeto: Path, backend_dir: Path) -> str:
    """Detecta o executavel Python ideal (venv/.venv ou interpretador global com uvicorn)."""
    subcaminhos = (
        ["Scripts/python.exe", "bin/python", "bin/python3"]
        if IS_WINDOWS
        else ["bin/python3", "bin/python", "Scripts/python.exe"]
    )
    pastas_venv = [
        backend_dir / ".venv",
        backend_dir / "venv",
        raiz_projeto / ".venv",
        raiz_projeto / "venv",
        raiz_projeto.parent / ".venv",
        raiz_projeto.parent / "venv",
    ]

    for pasta in pastas_venv:
        for sub in subcaminhos:
            candidato = pasta / sub
            if candidato.is_file() and _python_possui_uvicorn(candidato):
                return str(candidato.resolve())

    if _python_possui_uvicorn(Path(sys.executable)):
        return sys.executable

    for pasta in pastas_venv:
        for sub in subcaminhos:
            candidato = pasta / sub
            if candidato.is_file():
                return str(candidato.resolve())

    return sys.executable


def detectar_npm() -> str:
    """Localiza o executavel npm no sistema operacional."""
    if IS_WINDOWS:
        npm_cmd = shutil.which("npm.cmd") or shutil.which("npm")
        return npm_cmd or "npm.cmd"
    return shutil.which("npm") or "npm"


def encerrar_processo(proc: Optional[subprocess.Popen], nome: str) -> None:
    """Encerra um processo e toda a sua arvore de subprocessos sem deixar portas presas."""
    if proc is None or proc.poll() is not None:
        return

    print(f"[Arace] Encerrando {nome} (PID {proc.pid})...")
    try:
        if IS_WINDOWS:
            subprocess.run(
                ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=False,
            )
        else:
            try:
                os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
            except Exception:
                proc.terminate()
            try:
                proc.wait(timeout=4)
            except subprocess.TimeoutExpired:
                try:
                    os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
                except Exception:
                    proc.kill()
    except Exception:
        try:
            proc.kill()
        except Exception:
            pass


def main() -> int:
    base_dir = Path(__file__).resolve().parent
    try:
        backend_dir, frontend_dir = localizar_diretorios(base_dir)
    except FileNotFoundError as exc:
        print(f"[Erro] {exc}")
        return 1

    python_exec = detectar_python_backend(base_dir, backend_dir)
    npm_exec = detectar_npm()

    cmd_backend = [
        python_exec,
        "-m",
        "uvicorn",
        "main:app",
        "--host",
        "127.0.0.1",
        "--port",
        "8000",
        "--reload",
    ]
    cmd_frontend = [npm_exec, "run", "dev"]

    processos: List[Tuple[subprocess.Popen, str]] = []
    encerrando = False

    def limpar_tudo(*_args) -> None:
        nonlocal encerrando
        if encerrando:
            return
        encerrando = True
        print("\n[Arace] Sinal de interrupcao recebido. Finalizando servidores...")
        for proc, nome in reversed(processos):
            encerrar_processo(proc, nome)
        print("[Arace] Todos os servicos foram encerrados com seguranca.")

    signal.signal(signal.SIGINT, lambda sig, frame: (_ for _ in ()).throw(KeyboardInterrupt()))
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, lambda sig, frame: (_ for _ in ()).throw(KeyboardInterrupt()))

    popen_kwargs = {}
    if IS_WINDOWS:
        popen_kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    else:
        popen_kwargs["start_new_session"] = True

    print("=" * 68)
    print("  ARACE - INICIALIZACAO AUTOMATICA DO SISTEMA")
    print("=" * 68)
    print(f"  Diretorio Backend : {backend_dir}")
    print(f"  Diretorio Frontend: {frontend_dir}")
    print(f"  Interpretador Py  : {python_exec}")
    print("-" * 68)
    print(f"  Frontend          : {FRONTEND_URL}")
    print(f"  Backend API       : {BACKEND_URL}")
    print(f"  Backend/Docs      : {DOCS_URL}")
    print("  Pressione Ctrl+C a qualquer momento para encerrar ambos.")
    print("=" * 68)

    try:
        proc_backend = subprocess.Popen(
            cmd_backend,
            cwd=str(backend_dir),
            **popen_kwargs,
        )
        processos.append((proc_backend, "Backend (FastAPI/Uvicorn)"))

        proc_frontend = subprocess.Popen(
            cmd_frontend,
            cwd=str(frontend_dir),
            **popen_kwargs,
        )
        processos.append((proc_frontend, "Frontend (Vite/React)"))

        time.sleep(2)
        if proc_backend.poll() is None and proc_frontend.poll() is None:
            print(f"[Arace] Abrindo navegador em {FRONTEND_URL} ...")
            webbrowser.open("http://localhost:5173")

        while True:
            for proc, nome in processos:
                ret = proc.poll()
                if ret is not None:
                    print(f"\n[Aviso] O processo {nome} foi encerrado (codigo {ret}).")
                    limpar_tudo()
                    return ret
            time.sleep(0.5)

    except KeyboardInterrupt:
        limpar_tudo()
        return 0
    except Exception as exc:
        print(f"\n[Erro] Falha ao iniciar os servicos: {exc}")
        limpar_tudo()
        return 1


if __name__ == "__main__":
    sys.exit(main())
