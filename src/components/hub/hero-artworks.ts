import type { HubHeroArtworkId } from "@/lib/hub-appearance";
import {
  renderAbstractArtworkSvg,
  renderInsideLinkNetworkSvg,
  renderPortfolioConstellationSvg,
  renderResearchLatticeSvg,
  renderReservationsTimelineSvg,
} from "./hero-artworks-infra";

function sanitizeUid(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned.length > 0 ? `art-${cleaned}` : "art-hero";
}

function renderKerrBlackHoleSvg(
  u: string,
  animClass: string,
  compact: boolean,
  ratio: string,
): string {
  const cx = 600;
  const cy = 252;
  const primary = "var(--il-accent, #10b981)";
  const secondary = "#f59e0b";

  const stars = [
    [94, 72, 1.2],
    [182, 134, 0.9],
    [264, 58, 1.5],
    [340, 112, 0.8],
    [418, 44, 1.1],
    [790, 56, 1.3],
    [876, 98, 0.9],
    [958, 62, 1.4],
    [1044, 132, 1.0],
    [1110, 84, 1.2],
    [122, 392, 1.1],
    [224, 434, 0.9],
    [986, 412, 1.2],
    [1082, 372, 1.0],
    [320, 444, 1.1],
    [840, 446, 0.9],
  ]
    .map(
      ([x, y, r]) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(255,255,255,0.45)"/>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="100%" height="100%" preserveAspectRatio="${ratio}" aria-hidden="true">
    <defs>
      <radialGradient id="${u}-cosmos" cx="50%" cy="50%" r="65%">
        <stop offset="0%" stop-color="${primary}" stop-opacity="0.18"/>
        <stop offset="45%" stop-color="${secondary}" stop-opacity="0.09"/>
        <stop offset="100%" stop-color="#030508" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${u}-doppler-left" cx="38%" cy="50%" r="55%">
        <stop offset="0%" stop-color="#fef3c7" stop-opacity="0.92"/>
        <stop offset="35%" stop-color="${secondary}" stop-opacity="0.82"/>
        <stop offset="72%" stop-color="${primary}" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#030508" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${u}-disk-stroke" x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stop-color="#fde68a"/>
        <stop offset="30%" stop-color="${secondary}"/>
        <stop offset="68%" stop-color="${primary}"/>
        <stop offset="100%" stop-color="#047857" stop-opacity="0.45"/>
      </linearGradient>
      <linearGradient id="${u}-jet-top" x1="0%" y1="100%" x2="0%" y2="0%">
        <stop offset="0%" stop-color="#d1fae5" stop-opacity="0.32"/>
        <stop offset="50%" stop-color="${primary}" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="${primary}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="${u}-jet-bottom" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#d1fae5" stop-opacity="0.26"/>
        <stop offset="55%" stop-color="${primary}" stop-opacity="0.1"/>
        <stop offset="100%" stop-color="${primary}" stop-opacity="0"/>
      </linearGradient>
      <filter id="${u}-softglow" x="-25%" y="-25%" width="150%" height="150%">
        <feGaussianBlur stdDeviation="8" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
      <clipPath id="${u}-front-half">
        <rect x="0" y="${cy - 4}" width="1200" height="300"/>
      </clipPath>
    </defs>

    <rect width="1200" height="500" fill="#030508"/>
    <rect width="1200" height="500" fill="url(#${u}-cosmos)"/>
    ${stars}

    <!-- Boyer-Lindquist spacetime curvature funnel grid -->
    <g opacity="0.26" fill="none" stroke="rgba(16,185,129,0.42)" stroke-width="0.9">
      <ellipse cx="${cx}" cy="${cy + 34}" rx="490" ry="165"/>
      <ellipse cx="${cx}" cy="${cy + 26}" rx="390" ry="130"/>
      <ellipse cx="${cx}" cy="${cy + 18}" rx="300" ry="96"/>
      <ellipse cx="${cx}" cy="${cy + 10}" rx="220" ry="68"/>
      <path d="M 110 284 Q 440 280 536 336"/>
      <path d="M 1090 284 Q 760 280 664 336"/>
      <path d="M 180 368 Q 470 315 552 372"/>
      <path d="M 1020 368 Q 730 315 648 372"/>
    </g>

    <!-- Relativistic Polar Jets -->
    <polygon points="${cx - 10},${cy - 70} ${cx - 46},12 ${cx + 46},12 ${cx + 10},${cy - 70}" fill="url(#${u}-jet-top)"/>
    <polygon points="${cx - 10},${cy + 70} ${cx - 42},488 ${cx + 42},488 ${cx + 10},${cy + 70}" fill="url(#${u}-jet-bottom)"/>

    <!-- Gravitationally lensed far-side Einstein arches (behind shadow + front disk) -->
    <g transform="rotate(-8 ${cx} ${cy})">
      <ellipse cx="${cx}" cy="${cy}" rx="330" ry="64" fill="none" stroke="url(#${u}-disk-stroke)" stroke-width="26" stroke-opacity="0.16" filter="url(#${u}-softglow)"/>
      <path d="M ${cx - 118} ${cy + 6} A 118 118 0 0 1 ${cx + 118} ${cy + 6}" fill="none" stroke="url(#${u}-disk-stroke)" stroke-width="14" stroke-opacity="0.48" filter="url(#${u}-softglow)"/>
      <path d="M ${cx - 104} ${cy + 4} A 104 104 0 0 1 ${cx + 104} ${cy + 4}" fill="none" stroke="#fef3c7" stroke-width="3.5" stroke-opacity="0.78"/>
      <path d="M ${cx - 94} ${cy - 2} A 94 94 0 0 0 ${cx + 94} ${cy - 2}" fill="none" stroke="url(#${u}-disk-stroke)" stroke-width="8" stroke-opacity="0.42"/>
      <!-- Back accretion arcs -->
      <ellipse cx="${cx}" cy="${cy}" rx="310" ry="54" fill="none" stroke="url(#${u}-disk-stroke)" stroke-width="10" stroke-opacity="0.45"/>
      <ellipse cx="${cx}" cy="${cy}" rx="250" ry="42" fill="none" stroke="url(#${u}-disk-stroke)" stroke-width="6" stroke-opacity="0.62"/>
    </g>

    <!-- Doppler brightening bloom on approaching left limb -->
    <ellipse cx="${cx - 120}" cy="${cy + 14}" rx="170" ry="66" fill="url(#${u}-doppler-left)" opacity="0.58" transform="rotate(-8 ${cx} ${cy})"/>

    <!-- Event Horizon Shadow Core & Photon Ring -->
    <circle cx="${cx}" cy="${cy}" r="82" fill="#020306"/>
    <circle cx="${cx}" cy="${cy}" r="84" fill="none" stroke="url(#${u}-disk-stroke)" stroke-width="2.4" stroke-opacity="0.92"/>
    <circle cx="${cx}" cy="${cy}" r="79" fill="none" stroke="#fef3c7" stroke-width="0.9" stroke-opacity="0.65"/>

    <!-- Foreground Accretion Torus (occludes lower black hole face cleanly) -->
    <g transform="rotate(-8 ${cx} ${cy})" clip-path="url(#${u}-front-half)">
      <ellipse cx="${cx}" cy="${cy}" rx="345" ry="62" fill="none" stroke="url(#${u}-disk-stroke)" stroke-width="18" stroke-opacity="0.34" filter="url(#${u}-softglow)"/>
      <ellipse cx="${cx}" cy="${cy}" rx="315" ry="55" fill="none" stroke="url(#${u}-disk-stroke)" stroke-width="9" stroke-opacity="0.88"/>
      <ellipse cx="${cx}" cy="${cy}" rx="255" ry="43" fill="none" stroke="url(#${u}-disk-stroke)" stroke-width="5.5" stroke-opacity="0.92"/>
      <ellipse cx="${cx}" cy="${cy}" rx="195" ry="33" fill="none" stroke="#fef3c7" stroke-width="2.5" stroke-opacity="0.85"/>
      <ellipse cx="${cx}" cy="${cy}" rx="142" ry="23" fill="none" stroke="${primary}" stroke-width="1.6" stroke-opacity="0.72"/>
    </g>

    <!-- Critical RK4 Null Geodesic Light-Bending Curves -->
    <g fill="none">
      <path d="M 88 158 C 360 162, 505 142, 608 154 C 710 166, 860 112, 1118 68" stroke="#fef3c7" stroke-opacity="0.5" stroke-width="1.3" stroke-dasharray="6 7" class="${animClass}"/>
      <path d="M 96 360 C 370 356, 515 362, 620 342 C 725 322, 860 392, 1114 438" stroke="${primary}" stroke-opacity="0.58" stroke-width="1.3" stroke-dasharray="6 7" class="${animClass}"/>
      <circle cx="468" cy="153" r="3" fill="#fbbf24"/>
      <circle cx="754" cy="348" r="3" fill="${primary}"/>
    </g>

    ${
      compact
        ? ""
        : `<g font-family="ui-monospace,monospace" font-size="11" letter-spacing="0.1em">
             <text x="48" y="42" fill="rgba(255,255,255,0.52)">BOYER-LINDQUIST · G = c = 1</text>
             <text x="1152" y="42" text-anchor="end" fill="rgba(254,243,199,0.75)">SPIN a/M = 0.998</text>
           </g>`
    }
  </svg>`;
}

function renderCrowdSafeEvacuationSvg(
  u: string,
  animClass: string,
  compact: boolean,
  ratio: string,
): string {
  const teal = "#14b8a6";
  const warn = "#f59e0b";

  // Curated pedestrian evacuation positions transitioning from free-flow left -> compression arch -> fast exit
  const agents: Array<[number, number, number, number, string, number]> = [
    // [x, y, vx, vy, color, r]
    [172, 165, 22, 4, "#14b8a6", 6.5],
    [195, 232, 24, 1, "#14b8a6", 6.5],
    [184, 304, 22, -4, "#14b8a6", 6.5],
    [238, 134, 23, 8, "#2dd4bf", 6.5],
    [252, 198, 25, 3, "#14b8a6", 6.5],
    [244, 272, 25, -2, "#14b8a6", 6.5],
    [258, 350, 21, -7, "#2dd4bf", 6.5],
    [325, 164, 26, 7, "#2dd4bf", 6.5],
    [336, 226, 28, 2, "#14b8a6", 6.5],
    [328, 286, 28, -3, "#14b8a6", 6.5],
    [344, 344, 24, -7, "#2dd4bf", 6.5],
    [418, 184, 27, 6, "#2dd4bf", 7],
    [432, 248, 29, 1, "#5eead4", 7],
    [422, 314, 26, -6, "#2dd4bf", 7],
    [496, 206, 24, 5, "#5eead4", 7],
    [512, 262, 25, -1, "#5eead4", 7],
    [504, 318, 23, -7, "#2dd4bf", 7],
    // Arching / compression upstream of pillar & exit gate
    [588, 196, 18, 6, "#fbbf24", 7.2],
    [594, 248, 16, 0, "#f59e0b", 7.5],
    [586, 302, 18, -6, "#fbbf24", 7.2],
    [646, 178, 22, 8, "#f59e0b", 7.2],
    [654, 216, 19, -5, "#f59e0b", 7.4],
    [656, 284, 19, 5, "#f59e0b", 7.4],
    [644, 324, 22, -8, "#fbbf24", 7.2],
    // Pillar bypass & bottleneck acceleration into exit aperture (exit gap y: 205..295 at x=875)
    [728, 188, 26, 9, "#f59e0b", 7.2],
    [734, 312, 26, -9, "#f59e0b", 7.2],
    [795, 226, 30, 4, "#2dd4bf", 7],
    [798, 274, 30, -4, "#2dd4bf", 7],
    [860, 248, 34, 0, "#5eead4", 7],
    // Post-egress free-flow dispersion on right
    [932, 234, 34, -5, "var(--il-accent, #10b981)", 6.5],
    [940, 268, 34, 5, "var(--il-accent, #10b981)", 6.5],
    [1018, 218, 30, -8, "#14b8a6", 6.2],
    [1028, 282, 30, 8, "#14b8a6", 6.2],
  ];

  const agentsSvg = agents
    .map(
      ([x, y, vx, vy, color, r]) => `
    <g>
      <line x1="${x - vx * 1.15}" y1="${y - vy * 1.15}" x2="${x}" y2="${y}" stroke="${color}" stroke-opacity="0.32" stroke-width="2" stroke-linecap="round"/>
      <circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="${color}" fill-opacity="0.12"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#041012" stroke-width="1.4"/>
      <line x1="${x}" y1="${y}" x2="${x + vx * 0.65}" y2="${y + vy * 0.65}" stroke="#f8fafc" stroke-opacity="0.72" stroke-width="1.3" stroke-linecap="round"/>
    </g>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="100%" height="100%" preserveAspectRatio="${ratio}" aria-hidden="true">
    <defs>
      <pattern id="${u}-minor" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.032)" stroke-width="1"/>
      </pattern>
      <pattern id="${u}-major" width="120" height="120" patternUnits="userSpaceOnUse">
        <path d="M 120 0 L 0 0 0 120" fill="none" stroke="rgba(20,184,166,0.085)" stroke-width="1"/>
      </pattern>
      <radialGradient id="${u}-arch-heat" cx="62%" cy="50%" r="28%">
        <stop offset="0%" stop-color="${warn}" stop-opacity="0.22"/>
        <stop offset="55%" stop-color="${teal}" stop-opacity="0.1"/>
        <stop offset="100%" stop-color="#04080a" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${u}-egress-glow" cx="85%" cy="50%" r="24%">
        <stop offset="0%" stop-color="${teal}" stop-opacity="0.24"/>
        <stop offset="100%" stop-color="#04080a" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <rect width="1200" height="500" fill="#04080a"/>
    <rect width="1200" height="500" fill="url(#${u}-minor)"/>
    <rect width="1200" height="500" fill="url(#${u}-major)"/>
    <rect width="1200" height="500" fill="url(#${u}-arch-heat)"/>
    <rect width="1200" height="500" fill="url(#${u}-egress-glow)"/>

    <!-- Spawn Zone Boundary -->
    <rect x="128" y="108" width="160" height="284" rx="10" fill="rgba(20,184,166,0.035)" stroke="rgba(20,184,166,0.28)" stroke-dasharray="6 6"/>

    <!-- Aerodynamic Social-Force Flow Streamlines -->
    <g fill="none" stroke="rgba(45,212,191,0.22)" stroke-width="1.35">
      <path d="M 140 150 C 380 154, 590 165, 705 186 C 785 202, 835 224, 915 232 C 975 238, 1045 215, 1110 186" stroke-dasharray="8 10" class="${animClass}"/>
      <path d="M 140 218 C 390 220, 560 224, 650 198 C 728 176, 800 224, 915 244 L 1115 244"/>
      <path d="M 140 282 C 390 280, 560 276, 650 302 C 728 324, 800 276, 915 256 L 1115 256"/>
      <path d="M 140 350 C 380 346, 590 335, 705 314 C 785 298, 835 276, 915 268 C 975 262, 1045 285, 1110 314" stroke-dasharray="8 10" class="${animClass}"/>
    </g>

    <!-- Evacuation Corridor Structural Walls & Funnel -->
    <path d="M 88 78 L 725 78 L 875 198" fill="none" stroke="#94a3b8" stroke-opacity="0.48" stroke-width="3" stroke-linecap="round"/>
    <path d="M 88 78 L 88 422 L 725 422 L 875 302" fill="none" stroke="#94a3b8" stroke-opacity="0.48" stroke-width="3" stroke-linecap="round"/>

    <!-- Egress Aperture Markers -->
    <line x1="875" y1="198" x2="875" y2="302" stroke="${teal}" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="4 4"/>
    <circle cx="875" cy="198" r="4" fill="#e2e8f0"/>
    <circle cx="875" cy="302" r="4" fill="#e2e8f0"/>

    <!-- Cylindrical Safety Pillar (Repulsive Force Buffer) -->
    <circle cx="712" cy="250" r="38" fill="none" stroke="rgba(245,158,11,0.34)" stroke-width="1" stroke-dasharray="4 4"/>
    <circle cx="712" cy="250" r="22" fill="#0b1417" stroke="rgba(226,232,240,0.65)" stroke-width="2"/>
    <circle cx="712" cy="250" r="5" fill="${warn}"/>

    <!-- Bottleneck Contact Arch Arc -->
    <path d="M 615 170 A 115 115 0 0 1 615 330" fill="none" stroke="${warn}" stroke-opacity="0.34" stroke-width="1.6" stroke-dasharray="5 5"/>

    <!-- Simulated Pedestrian Agents + Velocity Vectors -->
    ${agentsSvg}

    ${
      compact
        ? ""
        : `<g font-family="ui-monospace,monospace" font-size="10.5" letter-spacing="0.09em">
             <text x="138" y="96" fill="rgba(45,212,191,0.72)">SPAWN ZONE (N=34)</text>
             <text x="898" y="220" fill="rgba(45,212,191,0.88)">EGRESS · 1.4m</text>
             <text x="48" y="42" fill="rgba(255,255,255,0.48)">HFV SOCIAL-FORCE SOLVER · DELTA_T = 0.02s</text>
             <text x="1152" y="42" text-anchor="end" fill="rgba(245,158,11,0.85)">SAFETY PILLAR &amp; ARCH RELIEF</text>
             <text x="48" y="468" fill="rgba(45,212,191,0.72)">CONTACT PRESSURE SCALE: LOW TEAL → PEAK ARCH AMBER</text>
           </g>`
    }
  </svg>`;
}

function renderOneLinkArchitectureSvg(
  u: string,
  animClass: string,
  compact: boolean,
  ratio: string,
): string {
  const cyan = "#06b6d4";
  const blue = "#3b82f6";
  const nodes = [
    { x: 185, y: 250, tag: "EDGE ISR", title: "Next.js 16" },
    { x: 430, y: 250, tag: "CACHE <2MS", title: "Redis Stack" },
    { x: 690, y: 250, tag: "HEXAGONAL", title: "NestJS SWC" },
    { x: 965, y: 170, tag: "HYPERTABLES", title: "TimescaleDB" },
    { x: 965, y: 330, tag: "ASYNC QUEUE", title: "BullMQ / Sentinel" },
  ];

  const cards = nodes
    .map((n) =>
      compact
        ? `<g transform="translate(${n.x - 86}, ${n.y - 38})">
             <rect width="172" height="76" rx="14" fill="rgba(10,16,28,0.88)" stroke="${n.y === 330 ? blue : cyan}" stroke-opacity="0.58" stroke-width="1.5"/>
             <circle cx="24" cy="24" r="5" fill="${n.y === 330 ? "#60a5fa" : "#22d3ee"}"/>
             <rect x="38" y="20" width="64" height="7" rx="3.5" fill="${n.y === 330 ? "#93c5fd" : "#67e8f9"}" fill-opacity="0.55"/>
             <rect x="20" y="42" width="116" height="9" rx="4.5" fill="#e2e8f0" fill-opacity="0.72"/>
           </g>`
        : `<g transform="translate(${n.x - 86}, ${n.y - 40})">
             <rect width="172" height="80" rx="14" fill="rgba(10,16,28,0.86)" stroke="${n.y === 330 ? blue : cyan}" stroke-opacity="0.52" stroke-width="1.3"/>
             <text x="16" y="30" fill="${n.y === 330 ? "#93c5fd" : "#67e8f9"}" font-family="ui-monospace,monospace" font-size="10" letter-spacing="0.08em">${n.tag}</text>
             <text x="16" y="53" fill="#f8fafc" font-family="system-ui,sans-serif" font-size="14" font-weight="600">${n.title}</text>
           </g>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="100%" height="100%" preserveAspectRatio="${ratio}" aria-hidden="true">
    <defs>
      <radialGradient id="${u}-g1" cx="35%" cy="48%" r="52%">
        <stop offset="0%" stop-color="${cyan}" stop-opacity="0.22"/>
        <stop offset="70%" stop-color="#050811" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${u}-g2" cx="78%" cy="52%" r="48%">
        <stop offset="0%" stop-color="${blue}" stop-opacity="0.2"/>
        <stop offset="70%" stop-color="#050811" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="500" fill="#050811"/>
    <rect width="1200" height="500" fill="url(#${u}-g1)"/>
    <rect width="1200" height="500" fill="url(#${u}-g2)"/>
    <g fill="none" stroke-width="1.8">
      <line x1="271" y1="250" x2="344" y2="250" stroke="${cyan}" stroke-opacity="0.65"/>
      <line x1="516" y1="250" x2="604" y2="250" stroke="${cyan}" stroke-opacity="0.65"/>
      <path d="M 776 250 C 830 250, 830 170, 879 170" stroke="${cyan}" stroke-dasharray="9 12" class="${animClass}"/>
      <path d="M 776 250 C 830 250, 830 330, 879 330" stroke="${blue}" stroke-dasharray="9 12" class="${animClass}"/>
    </g>
    ${cards}
    ${
      compact
        ? ""
        : `<text x="56" y="44" fill="rgba(255,255,255,0.46)" font-family="ui-monospace,monospace" font-size="11" letter-spacing="0.12em">DISTRIBUTED TELEMETRY · MULTI-TENANT PIPELINE</text>`
    }
  </svg>`;
}

function renderFluentTubeWaveformSvg(
  u: string,
  animClass: string,
  compact: boolean,
  ratio: string,
): string {
  const violet = "#8b5cf6";
  const heights = [
    18, 28, 42, 30, 54, 72, 46, 86, 110, 68, 48, 92, 126, 84, 58, 40, 76, 118,
    134, 96, 62, 44, 82, 108, 72, 46, 68, 98, 122, 88, 52, 34, 62, 90, 112, 74,
    48, 36, 58, 84, 66, 44, 28, 38, 24, 18,
  ];
  const startX = 148;
  const stepX = 20;
  const centerY = 248;

  const barsSvg = heights
    .map((h, i) => {
      const x = startX + i * stepX;
      const inWindow = i >= 12 && i <= 25;
      return `<rect x="${x}" y="${centerY - h}" width="8" height="${h * 2}" rx="4"
        fill="${inWindow ? "#ddd6fe" : violet}" fill-opacity="${inWindow ? "0.92" : "0.42"}"/>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="100%" height="100%" preserveAspectRatio="${ratio}" aria-hidden="true">
    <defs>
      <radialGradient id="${u}-glow" cx="50%" cy="48%" r="55%">
        <stop offset="0%" stop-color="${violet}" stop-opacity="0.28"/>
        <stop offset="72%" stop-color="#06050b" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="500" fill="#06050b"/>
    <rect width="1200" height="500" fill="url(#${u}-glow)"/>
    <line x1="90" y1="${centerY}" x2="1110" y2="${centerY}" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
    <!-- Highlighted phonetic transcription segment -->
    <rect x="${startX + 11.4 * stepX}" y="92" width="${14.5 * stepX}" height="312" rx="14" fill="rgba(139,92,246,0.12)" stroke="rgba(221,214,254,0.38)" stroke-dasharray="4 5"/>
    ${barsSvg}
    <path d="M 110 248 Q 340 160 600 248 T 1090 248" fill="none" stroke="#c4b5fd" stroke-opacity="0.45" stroke-width="1.6" class="${animClass}"/>
    ${
      compact
        ? ""
        : `<g font-family="ui-monospace,monospace" font-size="11" letter-spacing="0.09em">
             <text x="56" y="44" fill="rgba(255,255,255,0.48)">FASTER-WHISPER · LOCAL SPEECH ENGINE</text>
             <text x="${startX + 18.5 * stepX}" y="434" text-anchor="middle" fill="#ddd6fe">/ˈfluː.ənt/ · WORD-LEVEL DICTATION</text>
           </g>`
    }
  </svg>`;
}

export function renderHeroArtworkSvg(
  artworkId: HubHeroArtworkId,
  options: {
    animated?: boolean;
    compact?: boolean;
    slice?: boolean;
    uid?: string;
  } = {},
): string {
  const u = sanitizeUid(options.uid ?? "hero");
  const animClass = options.animated ? "il-svg-pulse" : "";
  const compact = Boolean(options.compact);
  const ratio = options.slice ? "xMidYMid slice" : "xMidYMid meet";

  switch (artworkId) {
    case "kerr-black-hole":
      return renderKerrBlackHoleSvg(u, animClass, compact, ratio);
    case "crowdsafe-evacuation":
      return renderCrowdSafeEvacuationSvg(u, animClass, compact, ratio);
    case "onelink-architecture":
      return renderOneLinkArchitectureSvg(u, animClass, compact, ratio);
    case "fluenttube-waveform":
      return renderFluentTubeWaveformSvg(u, animClass, compact, ratio);
    case "insidelink-network":
      return renderInsideLinkNetworkSvg(u, animClass, compact, ratio);
    case "reservations-timeline":
      return renderReservationsTimelineSvg(u, animClass, compact, ratio);
    case "portfolio-constellation":
      return renderPortfolioConstellationSvg(u, animClass, compact, ratio);
    case "research-lattice":
      return renderResearchLatticeSvg(u, animClass, compact, ratio);
    case "abstract-orbital":
    case "abstract-nodes":
    case "abstract-grid":
    default:
      return renderAbstractArtworkSvg(artworkId, u, animClass, ratio);
  }
}
