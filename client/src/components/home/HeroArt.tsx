/** Banner drawings: planting, watering and harvest. All are decorative. */

const svgProps = {
  viewBox: "0 0 560 400",
  "aria-hidden": true,
  className: "mx-auto w-full max-w-md lg:max-w-none",
} as const;

export function StreetArt() {
  return (
    <svg {...svgProps}>
      <circle cx="440" cy="92" r="46" fill="#f59e0b" />
      <path d="M0 352h560" stroke="#5eead4" strokeWidth="6" />
      <path d="M60 352V190h120v162Z" fill="#ccfbf1" />
      <path d="M180 352V130h130v222Z" fill="#fff" />
      <path d="M310 352V220h150v132Z" fill="#99f6e4" />
      <g fill="#115e59">
        <path d="M82 214h28v34H82zM130 214h28v34h-28zM82 270h28v34H82z" />
        <path d="M204 160h32v38h-32zM254 160h32v38h-32zM204 222h32v38h-32zM254 222h32v38h-32z" />
        <path d="M334 246h30v32h-30zM406 246h30v32h-30z" />
      </g>
      <path d="M130 352v-58h30v58zM228 352v-64h36v64z" fill="#f59e0b" />
      <path d="M368 352v-52h34v52z" fill="#0f766e" />
      {/* Rooftop gardens */}
      <g fill="#34d399">
        <circle cx="86" cy="176" r="18" />
        <circle cx="118" cy="168" r="24" />
        <circle cx="152" cy="178" r="16" />
        <circle cx="214" cy="112" r="22" />
        <circle cx="250" cy="100" r="30" />
        <circle cx="284" cy="116" r="18" />
        <circle cx="340" cy="206" r="18" />
        <circle cx="378" cy="196" r="26" />
        <circle cx="424" cy="204" r="20" />
      </g>
      <path d="M500 352v-70" stroke="#ccfbf1" strokeWidth="8" />
      <circle cx="500" cy="256" r="40" fill="#34d399" />
    </svg>
  );
}

export function WateringArt() {
  return (
    <svg {...svgProps}>
      <circle cx="280" cy="200" r="180" fill="#fde68a" />
      <path d="M96 330h368c0 40-80 58-184 58S96 370 96 330Z" fill="#92400e" />
      <path
        d="M330 330V214"
        stroke="#0f766e"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path d="M330 262c0-44-26-68-78-68 0 44 26 68 78 68Z" fill="#0f766e" />
      <path d="M330 226c0-40 26-62 76-62 0 42-26 62-76 62Z" fill="#14b8a6" />
      {/* Watering can */}
      <g transform="rotate(18 150 110)">
        <path
          d="M96 84c-52-20-70 76 4 66"
          fill="none"
          stroke="#0f172a"
          strokeWidth="12"
        />
        <path d="M94 66h110l10 100H84Z" fill="#0f766e" />
        <path d="m206 128 62-52 12 14-72 72Z" fill="#115e59" />
        <path d="m256 62 34 40-10 8-34-40Z" fill="#0f172a" />
      </g>
      <g fill="#0ea5e9">
        <path d="M292 142c8 12 8 20 0 20s-8-8 0-20ZM318 158c8 12 8 20 0 20s-8-8 0-20ZM286 182c8 12 8 20 0 20s-8-8 0-20Z" />
      </g>
    </svg>
  );
}

export function JarArt() {
  return (
    <svg {...svgProps}>
      <path d="M40 360h480" stroke="#0f766e" strokeWidth="6" />
      <path
        d="M280 190V84"
        stroke="#0f766e"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path d="M280 142c0-46-30-70-86-70 0 46 30 70 86 70Z" fill="#0f766e" />
      <path d="M280 104c0-44 30-68 86-68 0 44-30 68-86 68Z" fill="#14b8a6" />
      <path
        d="M196 184h168v22c26 12 36 30 36 58v68c0 18-10 28-28 28H188c-18 0-28-10-28-28v-68c0-28 10-46 36-58Z"
        fill="#fff"
        stroke="#115e59"
        strokeWidth="6"
      />
      <g fill="#f59e0b" stroke="#92400e" strokeWidth="4">
        <circle cx="206" cy="326" r="24" />
        <circle cx="258" cy="328" r="24" />
        <circle cx="310" cy="326" r="24" />
        <circle cx="358" cy="328" r="22" />
        <circle cx="232" cy="288" r="24" />
        <circle cx="284" cy="286" r="24" />
        <circle cx="334" cy="288" r="24" />
      </g>
      {/* A credit on its way back */}
      <path
        d="M420 210c56 10 76 60 50 116"
        fill="none"
        stroke="#115e59"
        strokeWidth="6"
        strokeDasharray="4 14"
        strokeLinecap="round"
      />
      <circle
        cx="464"
        cy="334"
        r="22"
        fill="#f59e0b"
        stroke="#92400e"
        strokeWidth="4"
      />
    </svg>
  );
}
