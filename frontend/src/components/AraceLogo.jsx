/**
 * Componente Oficial de Identidade Visual Geométrica do Sistema Aracê.
 * Desenhado integralmente em SVG puro com <rect> e <polygon> na cor oficial #CDB840.
 *
 * Variantes:
 * - "wordmark" (Padrão da marca): Tipografia blocuda geométrica "-ARACÊ-" (Header global, Hero, Rodapé, Login)
 * - "emblem" / "icon": Símbolo isolado do Sol quadrangular nascendo com 5 raios geométricos
 *   (Favicon, ícones de sistema, chips administrativos e selo institucional de capa)
 */
export default function AraceLogo({
  variant = "wordmark",
  height,
  className = "",
  ariaLabel = "Aracê",
  decorative = false,
}) {
  const isEmblem = variant === "emblem" || variant === "icon";
  const resolvedHeight = height || (isEmblem ? 28 : 28);

  if (isEmblem) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 135 96"
        style={{
          height: typeof resolvedHeight === "number" ? `${resolvedHeight}px` : resolvedHeight,
          width: "auto",
        }}
        className={`arace-logo-svg arace-logo-emblem ${className}`.trim()}
        role={decorative ? undefined : "img"}
        aria-label={decorative ? undefined : ariaLabel}
        aria-hidden={decorative ? "true" : undefined}
      >
        <g fill="#CDB840">
          {/* 1. Raio Vertical Central Superior */}
          <rect x="59" y="0" width="17" height="32" />

          {/* 2. Raio Diagonal Superior Esquerdo */}
          <polygon points="16,8 39,32 29,32 29,44 4,20" />

          {/* 3. Raio Diagonal Superior Direito */}
          <polygon points="116,8 128,20 105,43 105,32 93,32" />

          {/* 4. Raio Horizontal Lateral Esquerdo */}
          <rect x="0" y="61" width="29" height="16" />

          {/* 5. Raio Horizontal Lateral Direito */}
          <rect x="105" y="61" width="30" height="17" />
        </g>

        {/* Quadrado Central do Sol com <rect fill="none" stroke="#CDB840" strokeWidth="16" /> sem sobreposições */}
        <rect
          x="49"
          y="51"
          width="37"
          height="36"
          fill="none"
          stroke="#CDB840"
          strokeWidth="16"
        />
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 839 130"
      style={{
        height: typeof resolvedHeight === "number" ? `${resolvedHeight}px` : resolvedHeight,
        width: "auto",
      }}
      className={`arace-logo-svg arace-logo-wordmark ${className}`.trim()}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : ariaLabel}
      aria-hidden={decorative ? "true" : undefined}
    >
      <g fill="currentColor">
        {/* Traço Esquerdo */}
        <rect x="0" y="70" width="69" height="21" />

        {/* Letra A */}
        <rect x="89" y="31" width="36" height="99" />
        <rect x="156" y="31" width="36" height="99" />
        <rect x="124" y="31" width="33" height="29" />
        <rect x="124" y="71" width="33" height="30" />

        {/* Letra R (com entalhe angular à direita) */}
        <rect x="211" y="31" width="53" height="99" />
        <rect x="263" y="31" width="88" height="29" />
        <rect x="298" y="31" width="53" height="41" />
        <polygon points="263,71 351,71 351,82 339,89 350,96 350,130 298,130 298,101 263,101" />

        {/* Letra A */}
        <rect x="368" y="31" width="37" height="99" />
        <rect x="435" y="31" width="36" height="99" />
        <rect x="404" y="31" width="32" height="29" />
        <rect x="404" y="71" width="32" height="30" />

        {/* Letra C (com chanfro inferior esquerdo) */}
        <polygon points="489,31 618,31 618,60 542,60 542,101 618,101 618,130 524,130 489,110" />

        {/* Letra Ê (com barra superior plana) */}
        <rect x="641" y="0" width="105" height="21" />
        <rect x="636" y="31" width="47" height="99" />
        <rect x="636" y="31" width="114" height="29" />
        <rect x="636" y="66" width="85" height="29" />
        <rect x="636" y="100" width="114" height="30" />

        {/* Traço Direito */}
        <rect x="770" y="70" width="69" height="21" />
      </g>
    </svg>
  );
}
