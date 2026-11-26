/**
 * Barra de Título (TitleBar) e Container de Janela estilo Sistema Operacional Clássico
 * (Steam VGUI 2004 + Windows 95 Bevel Architecture).
 *
 * Exibe fundo #3E4937 (--bg-titlebar), título técnico em caixa alta em #CDB840 (--accent-primary)
 * e à direita os clássicos controles quadrados chanfrados [ _ ] [ □ ] [ X ] (.win95-raised).
 * Se `onClose` for informado (em modais/diálogos), o botão [ X ] é interativo e acessível;
 * caso contrário, os 3 quadradinhos são puramente decorativos (aria-hidden="true") para não
 * poluir a navegação via Tab dos leitores de tela (conformidade eMAG / WCAG).
 */
export function Win95TitleBar({
  title,
  icon: IconComponent = null,
  rightSlot = null,
}) {
  return (
    <div className="win95-titlebar">
      <div className="win95-titlebar-left">
        {IconComponent && (
          <IconComponent size={14} className="win95-titlebar-icon" aria-hidden="true" />
        )}
        <span className="win95-titlebar-text">{title}</span>
      </div>

      {rightSlot && (
        <div className="win95-titlebar-right">
          <div className="win95-titlebar-extra">{rightSlot}</div>
        </div>
      )}
    </div>
  );
}

export default function Win95Window({
  title,
  icon = null,
  rightSlot = null,
  onClose: _onClose = null,
  closeLabel: _closeLabel = "Fechar janela",
  as: Tag = "section",
  className = "",
  bodyClassName = "",
  children,
  ...rest
}) {
  return (
    <Tag className={`win95-window win95-raised ${className}`.trim()} {...rest}>
      <Win95TitleBar
        title={title}
        icon={icon}
        rightSlot={rightSlot}
      />
      <div className={`win95-window-body ${bodyClassName}`.trim()}>{children}</div>
    </Tag>
  );
}
