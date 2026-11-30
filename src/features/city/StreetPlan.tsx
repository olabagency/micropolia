/** Fond du plan de Micropolia, dessiné pour le jeu. Grille de 1000 × 640. */
const BLOCKS: [number, number, number, number][] = [
  [90, 110, 150, 100],
  [285, 80, 210, 100],
  [540, 105, 160, 110],
  [750, 125, 150, 90],
  [70, 270, 130, 100],
  [245, 250, 130, 120],
  [560, 260, 150, 120],
  [760, 270, 190, 110],
  [130, 430, 220, 110],
  [400, 440, 100, 110],
  [540, 425, 150, 120],
  [735, 430, 150, 70],
];

const AVENUES = ['M0 235H1000', 'M0 400H1000', 'M220 40V600', 'M520 20V620', 'M730 40V520'];
const LANES = ['M40 320H220', 'M380 90V400', 'M380 320H520', 'M730 320H980', 'M520 150H730'];

export function StreetPlan() {
  return (
    <svg aria-hidden viewBox="0 0 1000 640" className="absolute inset-0 size-full">
      <rect width="1000" height="640" className="fill-page" />
      {/* Le Dôme qui entoure la cité. */}
      <ellipse
        cx="500"
        cy="320"
        rx="488"
        ry="308"
        className="fill-memoire-tint stroke-link"
        strokeWidth="3"
        strokeDasharray="10 8"
      />
      <clipPath id="plan-dome">
        <ellipse cx="500" cy="320" rx="478" ry="298" />
      </clipPath>
      <g clipPath="url(#plan-dome)">
        {BLOCKS.map(([x, y, w, h]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="14" className="fill-card" />
        ))}
        {/* Parc des Serres. */}
        <rect x="250" y="262" width="118" height="96" rx="40" className="fill-economie-tint" />
        {[
          [275, 290],
          [305, 330],
          [338, 295],
          [330, 345],
          [285, 340],
        ].map(([x, y]) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r="11"
            className="fill-economie-text"
            opacity="0.45"
          />
        ))}
        {/* Canal et quais. */}
        <path
          d="M0 520C180 590 330 560 470 585S760 540 1000 520V640H0Z"
          className="fill-vie-tint"
        />
        <path
          d="M0 520C180 590 330 560 470 585S760 540 1000 520"
          fill="none"
          className="stroke-vie-text"
          strokeWidth="2"
          opacity="0.5"
        />
        <g fill="none" className="stroke-line" strokeLinecap="round">
          {AVENUES.map((d) => (
            <path key={d} d={d} strokeWidth="26" />
          ))}
          {LANES.map((d) => (
            <path key={d} d={d} strokeWidth="14" />
          ))}
          {/* Place centrale. */}
          <circle cx="520" cy="318" r="62" strokeWidth="22" />
        </g>
        <g
          fill="none"
          className="stroke-muted"
          strokeWidth="2"
          strokeDasharray="12 12"
          opacity="0.55"
        >
          {AVENUES.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </g>
    </svg>
  );
}
