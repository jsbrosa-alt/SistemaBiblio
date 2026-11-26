import { useState } from "react";
import { Lock, User, LogIn, AlertCircle } from "lucide-react";
import { API_URL, salvarSessaoAdmin } from "../api";
import AraceLogo from "../components/AraceLogo";
import Win95Window from "../components/Win95Window";

export default function PaginaLogin({ aoAutenticarSucesso, navegarPara }) {
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro("");

    if (!usuario.trim() || !senha) {
      setErro("Informe o usuário e a senha para continuar.");
      return;
    }

    setCarregando(true);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuario: usuario.trim(),
          senha,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErro(data.detail || "Credenciais inválidas.");
        return;
      }

      salvarSessaoAdmin(data.token, data.usuario);
      if (typeof aoAutenticarSucesso === "function") {
        aoAutenticarSucesso({ token: data.token, usuario: data.usuario });
      } else {
        navegarPara("/admin");
      }
    } catch {
      setErro("Não foi possível comunicar com o servidor de autenticação.");
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="login-page-wrapper">
      <Win95Window
        as="section"
        title="AUTENTICAÇÃO ADMINISTRATIVA"
        icon={Lock}
        className="login-window"
        bodyClassName="login-card"
        aria-labelledby="titulo-login"
      >
        <div className="login-header">
          <div className="login-emblem-box win95-sunken" aria-hidden="true">
            <AraceLogo variant="emblem" height={46} decorative />
          </div>
          <AraceLogo variant="wordmark" height={24} ariaLabel="Aracê" />
          <h1 id="titulo-login">Acesso Restrito</h1>
          <p className="login-subtitle">
            Identifique-se com suas credenciais para acessar o painel de gestão do acervo.
          </p>
        </div>

        {erro && (
          <div className="alert-banner alert-err win95-sunken" role="alert">
            <span className="btn-icon-inline">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{erro}</span>
            </span>
          </div>
        )}

        <form
          className="login-form"
          onSubmit={handleSubmit}
          aria-label="Formulário de autenticação"
        >
          <div className="field">
            <label htmlFor="login-usuario">Usuário</label>
            <div className="login-input-wrap">
              <User size={16} className="login-input-icon" aria-hidden="true" />
              <input
                id="login-usuario"
                type="text"
                className="win95-sunken"
                autoComplete="username"
                required
                placeholder="Digite seu usuário"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                aria-label="Nome de usuário"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="login-senha">Senha</label>
            <div className="login-input-wrap">
              <Lock size={16} className="login-input-icon" aria-hidden="true" />
              <input
                id="login-senha"
                type="password"
                className="win95-sunken"
                autoComplete="current-password"
                required
                placeholder="Digite sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                aria-label="Senha de acesso"
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary win95-raised win95-btn btn-icon-inline-center"
            disabled={carregando}
            aria-label="Entrar no painel administrativo"
          >
            <LogIn size={16} aria-hidden="true" />
            <span>{carregando ? "Autenticando..." : "Entrar"}</span>
          </button>
        </form>
      </Win95Window>
    </div>
  );
}
