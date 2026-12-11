export function renderInsideLinkNetworkSvg(
  u: string,
  animClass: string,
  compact: boolean,
  ratio: string,
): string {
  const accent = "var(--il-accent, #10b981)";
  const ambient = "var(--il-ambient, #34d399)";
  const nodes = [
    { x: 860, y: 120, code: "307 EDGE", label: "Smart Routing" },
    { x: 920, y: 215, code: "SCRYPT", label: "PIN Gatekeeper" },
    { x: 920, y: 305, code: "TURSO", label: "db.batch() Sync" },
    { x: 860, y: 395, code: "HUB", label: "Showcase Pages" },
  ];

  const paths = nodes
    .map(
      (n, i) => `
    <path d="M 380 255 C 540 255, 620 ${n.y}, ${n.x - 16} ${n.y}" fill="none" stroke="${i % 2 === 0 ? accent : ambient}" stroke-opacity="0.28" stroke-width="1.6"/>
    <path d="M 380 255 C 540 255, 620 ${n.y}, ${n.x - 16} ${n.y}" fill="none" stroke="${i % 2 === 0 ? accent : ambient}" stroke-width="1.6" stroke-dasharray="10 18" class="${animClass}" style="animation-delay:${i * 0.25}s" opacity="0.85"/>
    <g transform="translate(${n.x}, ${n.y})">
      <circle cx="0" cy="0" r="14" fill="#09110e" stroke="${i % 2 === 0 ? accent : ambient}" stroke-opacity="0.7" stroke-width="1.4"/>
      <circle cx="0" cy="0" r="4.5" fill="${i % 2 === 0 ? accent : ambient}"/>
      ${
        compact
          ? `<rect x="24" y="-7" width="84" height="6" rx="3" fill="#e4e4e7" fill-opacity="0.72"/>
             <rect x="24" y="5" width="54" height="5" rx="2.5" fill="#71717a" fill-opacity="0.72"/>`
          : `<text x="24" y="-3" fill="#e4e4e7" font-family="ui-monospace,monospace" font-size="11" font-weight="600" letter-spacing="0.06em">${n.code}</text>
             <text x="24" y="13" fill="#a1a1aa" font-family="system-ui,sans-serif" font-size="12">${n.label}</text>`
      }
    </g>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="100%" height="100%" preserveAspectRatio="${ratio}" aria-hidden="true">
    <defs>
      <radialGradient id="${u}-glow" cx="35%" cy="50%" r="55%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.22"/>
        <stop offset="70%" stop-color="#050807" stop-opacity="0"/>
      </radialGradient>
      <pattern id="${u}-dots" width="28" height="28" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1" fill="rgba(255,255,255,0.08)"/>
      </pattern>
    </defs>
    <rect width="1200" height="500" fill="#050808"/>
    <rect width="1200" height="500" fill="url(#${u}-dots)"/>
    <rect width="1200" height="500" fill="url(#${u}-glow)"/>
    <line x1="120" y1="255" x2="260" y2="255" stroke="${accent}" stroke-width="2" stroke-opacity="0.55"/>
    <rect x="260" y="215" width="120" height="80" rx="14" fill="#0a120f" stroke="${accent}" stroke-opacity="0.75" stroke-width="1.5"/>
    <circle cx="320" cy="248" r="11" fill="${accent}" fill-opacity="0.2" stroke="${accent}" stroke-width="1.5"/>
    ${
      compact
        ? `<rect x="292" y="272" width="56" height="6" rx="3" fill="#e4e4e7" fill-opacity="0.8"/>`
        : `<text x="320" y="278" text-anchor="middle" fill="#fafafa" font-family="ui-monospace,monospace" font-size="11" font-weight="600">/SLUG HUB</text>`
    }
    ${paths}
    ${
      compact
        ? ""
        : `<text x="56" y="44" fill="rgba(255,255,255,0.45)" font-family="ui-monospace,monospace" font-size="11" letter-spacing="0.12em">EDGE PROXY · RESOLVE &lt;50MS</text>
           <text x="56" y="464" fill="${accent}" fill-opacity="0.7" font-family="ui-monospace,monospace" font-size="11" letter-spacing="0.1em">PERSONAL DIGITAL INFRASTRUCTURE</text>`
    }
  </svg>`;
}

export function renderReservationsTimelineSvg(
  u: string,
  animClass: string,
  compact: boolean,
  ratio: string,
): string {
  const accent = "var(--il-accent, #0ea5e9)";
  const ambient = "var(--il-ambient, #38bdf8)";
  const rows = [148, 222, 296, 370];
  const slots = [
    { x: 260, y: 128, w: 190, active: false, txt: "09:30 · Intake" },
    { x: 520, y: 202, w: 250, active: true, txt: "14:00 · Atomic Slot Locked" },
    { x: 340, y: 276, w: 200, active: false, txt: "11:00 · Follow-up" },
    { x: 640, y: 350, w: 220, active: false, txt: "16:30 · Reminder 2h" },
  ];

  const rowsSvg = rows
    .map(
      (y, idx) => `
    <line x1="160" y1="${y}" x2="1040" y2="${y}" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>
    ${
      compact
        ? `<rect x="96" y="${y - 3}" width="42" height="6" rx="3" fill="rgba(255,255,255,0.22)"/>`
        : `<text x="96" y="${y + 4}" fill="rgba(255,255,255,0.45)" font-family="ui-monospace,monospace" font-size="11">STAFF 0${idx + 1}</text>`
    }`,
    )
    .join("");

  const colsSvg = [260, 440, 620, 800, 980]
    .map(
      (x, idx) => `
    <line x1="${x}" y1="100" x2="${x}" y2="410" stroke="rgba(255,255,255,0.05)" stroke-dasharray="4 6"/>
    ${compact ? "" : `<text x="${x}" y="86" text-anchor="middle" fill="rgba(255,255,255,0.38)" font-family="ui-monospace,monospace" font-size="10">${9 + idx * 2}:00</text>`}`,
    )
    .join("");

  const slotsSvg = slots
    .map(
      (s) => `
    <g>
      <rect x="${s.x}" y="${s.y}" width="${s.w}" height="40" rx="10"
        fill="${s.active ? "rgba(14,165,233,0.24)" : "rgba(255,255,255,0.035)"}"
        stroke="${s.active ? accent : "rgba(255,255,255,0.12)"}" stroke-width="${s.active ? "1.6" : "1"}"/>
      ${
        compact
          ? `<rect x="${s.x + 16}" y="${s.y + 16}" width="${Math.round(s.w * 0.56)}" height="8" rx="4" fill="${s.active ? "#bae6fd" : "#71717a"}" fill-opacity="${s.active ? "0.9" : "0.65"}"/>`
          : `<text x="${s.x + 14}" y="${s.y + 24}" fill="${s.active ? "#f0f9ff" : "#a1a1aa"}" font-family="ui-monospace,monospace" font-size="11.5" font-weight="${s.active ? "600" : "500"}">${s.txt}</text>`
      }
    </g>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="100%" height="100%" preserveAspectRatio="${ratio}" aria-hidden="true">
    <defs>
      <radialGradient id="${u}-glow" cx="55%" cy="44%" r="55%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.24"/>
        <stop offset="75%" stop-color="#04070d" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="500" fill="#050810"/>
    <rect width="1200" height="500" fill="url(#${u}-glow)"/>
    <rect x="64" y="54" width="1072" height="392" rx="18" fill="rgba(12,17,28,0.65)" stroke="rgba(255,255,255,0.08)"/>
    ${colsSvg}
    ${rowsSvg}
    ${slotsSvg}
    <circle cx="770" cy="222" r="28" fill="none" stroke="${accent}" stroke-opacity="0.4" stroke-width="1.2" class="${animClass}"/>
    <circle cx="770" cy="222" r="46" fill="none" stroke="${ambient}" stroke-opacity="0.24" stroke-width="1" stroke-dasharray="4 6"/>
    ${
      compact
        ? ""
        : `<text x="86" y="476" fill="rgba(14,165,233,0.75)" font-family="ui-monospace,monospace" font-size="11" letter-spacing="0.1em">BEGIN IMMEDIATE WAL · VAPID WEB PUSH · SSE</text>`
    }
  </svg>`;
}

export function renderPortfolioConstellationSvg(
  u: string,
  animClass: string,
  compact: boolean,
  ratio: string,
): string {
  const accent = "var(--il-accent, #6366f1)";
  const ambient = "var(--il-ambient, #a5b4fc)";
  const stars = [
    { x: 350, y: 185, label: "EN", r: 6 },
    { x: 490, y: 120, label: "ES", r: 5 },
    { x: 600, y: 245, label: "ASTRO", r: 10 },
    { x: 745, y: 145, label: "DE", r: 5 },
    { x: 860, y: 225, label: "JA", r: 5.5 },
    { x: 700, y: 345, label: "RU", r: 5 },
  ];

  const edgePairs: Array<[number, number]> = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [2, 5],
    [0, 2],
  ];
  const edges = edgePairs
    .map(([a, b]) => {
      const s1 = stars[a];
      const s2 = stars[b];
      if (!s1 || !s2) return "";
      return `<line x1="${s1.x}" y1="${s1.y}" x2="${s2.x}" y2="${s2.y}" stroke="rgba(99,102,241,0.42)" stroke-width="1.3"/>`;
    })
    .join("");

  const starsSvg = stars
    .map(
      (s) => `
    <g>
      <circle cx="${s.x}" cy="${s.y}" r="${s.r * 2.3}" fill="rgba(99,102,241,0.16)"/>
      <circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${s.label === "ASTRO" ? "#eef2ff" : accent}" stroke="#c7d2fe" stroke-width="1"/>
      ${
        compact
          ? ""
          : `<text x="${s.x}" y="${s.y - s.r - 8}" text-anchor="middle" fill="#c7d2fe" font-family="ui-monospace,monospace" font-size="10.5" letter-spacing="0.08em">${s.label}</text>`
      }
    </g>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="100%" height="100%" preserveAspectRatio="${ratio}" aria-hidden="true">
    <defs>
      <radialGradient id="${u}-glow" cx="50%" cy="49%" r="55%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.28"/>
        <stop offset="68%" stop-color="#05060d" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="500" fill="#05060c"/>
    <rect width="1200" height="500" fill="url(#${u}-glow)"/>
    <ellipse cx="600" cy="245" rx="340" ry="130" transform="rotate(-12 600 245)" fill="none" stroke="${ambient}" stroke-opacity="0.18" stroke-width="1" stroke-dasharray="5 7"/>
    <ellipse cx="600" cy="245" rx="220" ry="220" fill="none" stroke="${accent}" stroke-opacity="0.34" stroke-width="1" class="${animClass}"/>
    <circle cx="600" cy="245" r="145" fill="none" stroke="rgba(255,255,255,0.06)"/>
    ${edges}
    ${starsSvg}
    ${
      compact
        ? ""
        : `<text x="56" y="44" fill="rgba(255,255,255,0.45)" font-family="ui-monospace,monospace" font-size="11" letter-spacing="0.12em">EDITORIAL IDENTITY · MULTILINGUAL PLATFORM</text>`
    }
  </svg>`;
}

export function renderResearchLatticeSvg(
  u: string,
  _animClass: string,
  compact: boolean,
  ratio: string,
): string {
  const accent = "var(--il-accent, #f4f4f5)";
  const ambient = "var(--il-ambient, #a1a1aa)";
  const layers = [
    { y: 120, code: "01", title: "RECON & ENDPOINT SURFACE", barW: 260 },
    { y: 195, code: "02", title: "OWASP API TOP 10 AUDIT", barW: 340 },
    { y: 270, code: "03", title: "AUTH & ACCESS BOUNDARIES", barW: 290 },
    { y: 345, code: "04", title: "VERIFIED REPORT ARTIFACTS", barW: 390 },
  ];

  const layerSvg = layers
    .map(
      (l, i) => `
    <g transform="translate(260, ${l.y})">
      <rect x="0" y="0" width="680" height="50" rx="10" fill="rgba(255,255,255,0.025)" stroke="${i % 2 === 0 ? accent : ambient}" stroke-opacity="0.22"/>
      ${
        compact
          ? `<rect x="22" y="20" width="22" height="10" rx="4" fill="#71717a" fill-opacity="0.7"/>
             <rect x="64" y="20" width="${l.barW}" height="10" rx="5" fill="#e4e4e7" fill-opacity="0.78"/>`
          : `<text x="20" y="30" fill="#a1a1aa" font-family="ui-monospace,monospace" font-size="11">${l.code}</text>
             <text x="64" y="30" fill="#f4f4f5" font-family="ui-monospace,monospace" font-size="12" letter-spacing="0.08em">${l.title}</text>`
      }
      <circle cx="648" cy="25" r="4.5" fill="${i % 2 === 0 ? accent : ambient}"/>
    </g>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="100%" height="100%" preserveAspectRatio="${ratio}" aria-hidden="true">
    <defs>
      <pattern id="${u}-grid" width="32" height="32" patternUnits="userSpaceOnUse">
        <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1"/>
      </pattern>
      <radialGradient id="${u}-glow" cx="50%" cy="45%" r="55%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.14"/>
        <stop offset="70%" stop-color="#070709" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="500" fill="#070709"/>
    <rect width="1200" height="500" fill="url(#${u}-grid)"/>
    <rect width="1200" height="500" fill="url(#${u}-glow)"/>
    <line x1="908" y1="95" x2="908" y2="415" stroke="rgba(255,255,255,0.14)" stroke-dasharray="3 5"/>
    ${layerSvg}
    ${
      compact
        ? ""
        : `<text x="56" y="44" fill="rgba(255,255,255,0.48)" font-family="ui-monospace,monospace" font-size="11" letter-spacing="0.12em">AUTHORIZED ACADEMIC ASSESSMENT · 2024</text>`
    }
  </svg>`;
}

export function renderAbstractArtworkSvg(
  kind: "abstract-grid" | "abstract-orbital" | "abstract-nodes",
  u: string,
  animClass: string,
  ratio: string,
): string {
  const accent = "var(--il-accent, #e4e4e7)";
  const ambient = "var(--il-ambient, #a1a1aa)";
  if (kind === "abstract-orbital") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="100%" height="100%" preserveAspectRatio="${ratio}" aria-hidden="true">
      <defs>
        <radialGradient id="${u}-g" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.22"/>
          <stop offset="70%" stop-color="#050508" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="500" fill="#050508"/>
      <rect width="1200" height="500" fill="url(#${u}-g)"/>
      <circle cx="600" cy="250" r="195" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
      <circle cx="600" cy="250" r="135" fill="none" stroke="${ambient}" stroke-opacity="0.34" stroke-width="1.3" stroke-dasharray="10 8" class="${animClass}"/>
      <ellipse cx="600" cy="250" rx="280" ry="72" transform="rotate(-14 600 250)" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.4"/>
      <circle cx="600" cy="250" r="16" fill="${accent}" fill-opacity="0.2" stroke="${accent}" stroke-width="1.5"/>
      <circle cx="600" cy="250" r="5" fill="${accent}"/>
    </svg>`;
  }

  if (kind === "abstract-nodes") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="100%" height="100%" preserveAspectRatio="${ratio}" aria-hidden="true">
      <defs>
        <radialGradient id="${u}-g" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.18"/>
          <stop offset="70%" stop-color="#06070a" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="500" fill="#06070a"/>
      <rect width="1200" height="500" fill="url(#${u}-g)"/>
      <path d="M 240 310 L 450 170 L 670 280 L 940 160" fill="none" stroke="${accent}" stroke-opacity="0.42" stroke-width="1.6"/>
      <path d="M 240 180 L 450 320 L 670 155 L 940 325" fill="none" stroke="${ambient}" stroke-opacity="0.24" stroke-width="1.2"/>
      ${[
        [240, 310],
        [450, 170],
        [670, 280],
        [940, 160],
        [240, 180],
        [450, 320],
        [670, 155],
        [940, 325],
      ]
        .map(
          ([x, y], i) =>
            `<circle cx="${x}" cy="${y}" r="${i < 4 ? 7 : 5}" fill="${i < 4 ? accent : ambient}"/>`,
        )
        .join("")}
    </svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="100%" height="100%" preserveAspectRatio="${ratio}" aria-hidden="true">
    <defs>
      <pattern id="${u}-p" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="${ambient}" stroke-opacity="0.1" stroke-width="1"/>
      </pattern>
      <radialGradient id="${u}-g" cx="50%" cy="35%" r="60%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.18"/>
        <stop offset="48%" stop-color="${ambient}" stop-opacity="0.08"/>
        <stop offset="72%" stop-color="#050608" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="500" fill="#050608"/>
    <rect width="1200" height="500" fill="url(#${u}-p)"/>
    <rect width="1200" height="500" fill="url(#${u}-g)"/>
    <line x1="0" y1="290" x2="1200" y2="290" stroke="${accent}" stroke-opacity="0.35" stroke-width="1"/>
  </svg>`;
}
