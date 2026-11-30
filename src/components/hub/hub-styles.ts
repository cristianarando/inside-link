import type {
  HubBackgroundStyle,
  HubHeroComposition,
  HubLayoutPresetDefinition,
} from "@/lib/hub-presets";
import type { ResolvedThemeTokens } from "@/lib/themes";

export interface HubStyleOptions {
  preset: HubLayoutPresetDefinition;
  heroComposition: HubHeroComposition;
  backgroundStyle: HubBackgroundStyle;
  tokens: ResolvedThemeTokens;
  hasCustomEyebrow: boolean;
}

function renderBackgroundSubstrateCss(style: HubBackgroundStyle): string {
  switch (style) {
    case "grid":
      return `
      .canvas-substrate{background-image:linear-gradient(to right,rgba(255,255,255,.032) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.032) 1px,transparent 1px);background-size:32px 32px;mask-image:radial-gradient(ellipse 85% 65% at 50% 15%,#000 35%,transparent 92%);-webkit-mask-image:radial-gradient(ellipse 85% 65% at 50% 15%,#000 35%,transparent 92%)}`;
    case "dots":
      return `
      .canvas-substrate{background-image:radial-gradient(rgba(255,255,255,.11) 1px,transparent 1px);background-size:22px 22px;mask-image:radial-gradient(ellipse 85% 65% at 50% 18%,#000 30%,transparent 90%);-webkit-mask-image:radial-gradient(ellipse 85% 65% at 50% 18%,#000 30%,transparent 90%)}`;
    case "contour":
      return `
      .canvas-substrate{background-image:radial-gradient(circle at 50% 0%,rgba(var(--il-accent-rgb),.075) 0%,transparent 52%),repeating-radial-gradient(circle at 50% -18%,rgba(255,255,255,.03) 0,rgba(255,255,255,.03) 1px,transparent 1px,transparent 44px);mask-image:linear-gradient(to bottom,#000 25%,transparent 92%);-webkit-mask-image:linear-gradient(to bottom,#000 25%,transparent 92%)}`;
    case "aurora":
      return `
      .canvas-substrate{background:radial-gradient(ellipse 75% 44% at 50% 0%,rgba(var(--il-accent-rgb),calc(var(--il-glow-alpha) * 1.15)),transparent 70%),radial-gradient(ellipse 52% 38% at 78% 12%,rgba(var(--il-accent-2-rgb,var(--il-accent-rgb)),.08),transparent 72%)}`;
    case "minimal":
    default:
      return `
      .canvas-substrate{background:radial-gradient(ellipse 70% 35% at 50% 0%,rgba(var(--il-accent-rgb),.065),transparent 70%)}`;
  }
}

export function renderHubStylesCss(opts: HubStyleOptions): string {
  const { preset, heroComposition } = opts;
  const maxWidth =
    heroComposition === "split"
      ? `${preset.wideMaxWidthPx}px`
      : `${preset.desktopMaxWidthPx}px`;
  const h1Scale =
    preset.id === "cinematic" ||
    preset.id === "saas-product" ||
    preset.id === "editorial"
      ? "clamp(2rem, 4.3vw, 3.1rem)"
      : "clamp(1.85rem, 3.6vw, 2.65rem)";
  const substrateCss = renderBackgroundSubstrateCss(opts.backgroundStyle);

  return `<style>
    *,*::before,*::after{box-sizing:border-box}
    html{color-scheme:dark;scroll-behavior:smooth}
    body{
      margin:0;
      min-height:100vh;
      position:relative;
      background-color:var(--il-canvas,#09090b);
      color:#f4f4f5;
      font-family:-apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,sans-serif;
      font-feature-settings:"cv02","cv03","cv04","cv11";
      -webkit-font-smoothing:antialiased;
      text-rendering:optimizeLegibility;
      overflow-x:hidden;
    }
    .canvas-substrate{
      position:absolute;
      top:0;
      left:0;
      right:0;
      height:min(760px,100%);
      pointer-events:none;
      z-index:0;
    }
    ${substrateCss}

    .hub-shell{
      position:relative;
      z-index:1;
      width:100%;
      max-width:${maxWidth};
      margin:0 auto;
      padding:24px 20px 72px;
      display:flex;
      flex-direction:column;
      gap:${preset.sectionGapPx}px;
    }

    /* Discreet Top Bar */
    .hub-topbar{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:12px;
      padding-bottom:4px;
    }
    .topbar-back{
      display:inline-flex;
      align-items:center;
      gap:7px;
      min-height:32px;
      font-size:13px;
      font-weight:500;
      color:#a1a1aa;
      text-decoration:none;
      transition:color .16s ease,transform .16s ease;
    }
    .topbar-back:hover{color:#fafafa;transform:translateX(-2px)}
    .slug-actions{display:inline-flex;align-items:center;gap:10px}
    .slug-code{
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:12px;
      color:#71717a;
    }
    .copy-btn{
      display:inline-flex;
      align-items:center;
      gap:6px;
      min-height:30px;
      padding:4px 11px;
      border-radius:999px;
      border:1px solid rgba(255,255,255,.1);
      background:rgba(255,255,255,.03);
      color:#a1a1aa;
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:11.5px;
      cursor:pointer;
      transition:border-color .16s ease,color .16s ease,background .16s ease;
    }
    .copy-btn:hover{
      border-color:rgba(var(--il-accent-rgb),.48);
      background:rgba(var(--il-accent-rgb),.08);
      color:var(--il-accent-muted);
    }

    /* Header Band (Hero + Intro Copy + Actions) */
    .hub-header-band{
      display:flex;
      flex-direction:column;
      gap:28px;
    }
    .hub-header-band.is-minimal{gap:0}
    .hero-copy-slot{min-width:0;display:flex;flex-direction:column}
    .hero-visual-slot{min-width:0}

    /* Hero Stage & Preset Chromes */
    .hero-stage{
      position:relative;
      width:100%;
      overflow:hidden;
      border-radius:18px;
      background:#040609;
      border:1px solid rgba(255,255,255,.09);
      box-shadow:0 28px 68px -22px rgba(0,0,0,.85),inset 0 1px 0 rgba(255,255,255,.06);
    }
    .hero-stage.chrome-bleed{
      border-color:rgba(255,255,255,.075);
      border-bottom-color:rgba(255,255,255,.025);
      background:#030508;
      box-shadow:0 32px 84px -20px rgba(0,0,0,.92),0 0 80px -28px rgba(var(--il-accent-rgb),.24);
    }
    .hero-stage.chrome-lab{
      border-color:rgba(var(--il-accent-rgb),.25);
      background:#04080a;
      border-radius:14px;
    }
    .hero-stage.chrome-window{
      border-color:rgba(255,255,255,.12);
      border-radius:16px;
    }
    .hero-stage.chrome-schematic{
      border-color:rgba(var(--il-accent-rgb),.26);
      border-radius:15px;
    }
    .hero-chrome-bar{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      padding:9px 14px;
      border-bottom:1px solid rgba(255,255,255,.07);
      background:rgba(12,14,20,.88);
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:10.5px;
      letter-spacing:.08em;
      text-transform:uppercase;
      color:#9ca3af;
      white-space:nowrap;
      overflow:hidden;
    }
    .hero-chrome-bar>span:first-child{overflow:hidden;text-overflow:ellipsis}
    .window-dots{display:inline-flex;align-items:center;gap:6px;flex-shrink:0}
    .window-dot{width:8px;height:8px;border-radius:999px;background:rgba(255,255,255,.16)}
    .chrome-status-pill{
      display:inline-flex;
      align-items:center;
      gap:6px;
      flex-shrink:0;
      color:var(--il-accent-muted);
    }
    .chrome-status-dot{
      width:6px;
      height:6px;
      border-radius:999px;
      background:var(--il-accent);
      box-shadow:0 0 8px rgba(var(--il-accent-rgb),.75);
    }

    .hero-media-wrap{
      position:relative;
      width:100%;
      overflow:hidden;
      background:transparent;
    }
    .hero-media-wrap.is-conceptual{
      aspect-ratio:12 / 5;
      max-height:420px;
    }
    .hero-media-wrap.is-framed{
      max-height:460px;
    }
    .hero-media-wrap.is-framed.fit-contain{
      background:radial-gradient(ellipse 75% 75% at 50% 50%,rgba(var(--il-accent-rgb),.08),#07090d 75%);
    }
    .hero-media-wrap svg,.cover-img{
      display:block;
      width:100%;
      height:100%;
      transition:transform .45s cubic-bezier(.22,1,.36,1);
    }
    .hero-media-wrap.fit-cover .cover-img{object-fit:cover}
    .hero-media-wrap.fit-contain .cover-img{object-fit:contain}
    .cover-link{display:block;text-decoration:none;color:inherit;position:relative}
    .cover-link:hover .cover-img,.cover-link:hover svg{transform:scale(1.015)}

    .hero-overlay{position:absolute;inset:0;pointer-events:none}
    .hero-overlay.overlay-subtle{
      background:linear-gradient(180deg,transparent 55%,rgba(5,5,8,.38) 100%);
    }
    .hero-overlay.overlay-vignette{
      background:radial-gradient(ellipse 85% 85% at 50% 50%,transparent 48%,rgba(4,5,8,.58) 100%);
    }
    .hero-overlay.overlay-bottom-fade{
      background:linear-gradient(180deg,transparent 56%,rgba(5,5,8,.72) 86%,var(--il-canvas,#09090b) 100%);
    }
    .hero-target-cue{
      position:absolute;
      right:14px;
      bottom:14px;
      display:inline-flex;
      align-items:center;
      gap:6px;
      padding:6px 11px;
      border-radius:999px;
      border:1px solid rgba(255,255,255,.16);
      background:rgba(7,8,12,.76);
      backdrop-filter:blur(8px);
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:11px;
      color:#f4f4f5;
      opacity:.82;
      transition:opacity .2s ease,border-color .2s ease,transform .2s ease;
    }
    .cover-link:hover .hero-target-cue{
      opacity:1;
      border-color:rgba(var(--il-accent-rgb),.55);
      transform:translateY(-1px);
    }

    .cover-fallback{
      position:absolute;
      inset:0;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      gap:8px;
      padding:16px;
      text-align:center;
      color:#71717a;
      font-size:12px;
      background:#090b0f;
    }
    .cover-fallback[hidden]{display:none}
    .fallback-icon{width:22px;height:22px;opacity:.75}

    /* Typography Hierarchy (Steps 2 -> 4) */
    .eyebrow{
      display:inline-flex;
      align-items:center;
      gap:9px;
      margin:0 0 12px;
      color:var(--il-accent-muted);
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:11.5px;
      font-weight:600;
      text-transform:uppercase;
      letter-spacing:.11em;
      ${opts.hasCustomEyebrow ? "" : "padding:4px 10px;border-radius:999px;border:1px solid rgba(var(--il-accent-rgb),.32);background:rgba(var(--il-accent-rgb),.08);align-self:flex-start;"}
    }
    .eyebrow-pip{
      width:6px;
      height:6px;
      border-radius:999px;
      flex-shrink:0;
      background:var(--il-accent);
      box-shadow:0 0 10px rgba(var(--il-accent-rgb),.8);
    }
    .hero-copy-slot h1{
      margin:0 0 14px;
      font-size:${h1Scale};
      font-weight:700;
      line-height:1.08;
      letter-spacing:-.035em;
      color:#fafafa;
      text-wrap:balance;
      overflow-wrap:anywhere;
    }
    .hub-lead{
      margin:0;
      max-width:64ch;
      font-size:clamp(1rem,1.3vw,1.125rem);
      line-height:1.68;
      color:#b4b4c0;
      overflow-wrap:anywhere;
    }

    /* Actions Cluster (Steps 5 & 6) */
    .cta-cluster{
      display:flex;
      flex-wrap:wrap;
      align-items:stretch;
      gap:12px;
      margin-top:26px;
    }
    a.btn{
      display:inline-flex;
      align-items:center;
      justify-content:space-between;
      gap:12px;
      min-height:46px;
      padding:10px 20px;
      border-radius:12px;
      font-size:14px;
      font-weight:500;
      text-decoration:none;
      transition:transform .18s cubic-bezier(.22,1,.36,1),background .18s ease,border-color .18s ease,box-shadow .18s ease,color .18s ease;
    }
    a.btn:hover{transform:translateY(-1px)}
    .btn-label{display:inline-flex;align-items:center;gap:10px;min-width:0}
    .btn-text-group{display:flex;flex-direction:column;gap:2px;min-width:0}
    .btn-title{line-height:1.25;overflow-wrap:anywhere}
    .btn-sublabel{font-size:12px;font-weight:400;opacity:.82;line-height:1.35}
    .hub-icon{flex-shrink:0}
    a.primary{
      background:var(--il-accent);
      color:var(--il-accent-text);
      font-weight:600;
      box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 10px 26px -10px rgba(var(--il-accent-rgb),.55);
    }
    a.primary:hover{
      background:var(--il-accent-hover);
      box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 16px 34px -10px rgba(var(--il-accent-rgb),.7);
    }
    a.secondary,a.outline{
      background:rgba(255,255,255,.032);
      color:#f4f4f5;
      border:1px solid rgba(255,255,255,.12);
    }
    a.secondary:hover,a.outline:hover{
      border-color:rgba(var(--il-accent-rgb),.5);
      background:rgba(var(--il-accent-rgb),.07);
      color:#ffffff;
    }
    .arrow{
      font-size:13px;
      opacity:.8;
      flex-shrink:0;
      transition:transform .18s ease;
    }
    a.btn:hover .arrow,.repo-card:hover .arrow{transform:translate(1.5px,-1.5px)}

    /* Section Headings */
    .hub-section{display:flex;flex-direction:column;gap:14px}
    .section-kicker-row{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:12px;
      padding-bottom:8px;
      border-bottom:1px solid rgba(255,255,255,.07);
    }
    .section-kicker{
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:11px;
      font-weight:600;
      letter-spacing:.12em;
      text-transform:uppercase;
      color:#71717a;
    }
    .section-count{
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:11px;
      color:#71717a;
    }

    /* GitHub Repository Card (Step 7) */
    .repo-card{
      display:flex;
      flex-direction:column;
      gap:10px;
      padding:20px 22px;
      border-radius:16px;
      background:rgba(255,255,255,.022);
      border:1px solid rgba(255,255,255,.085);
      color:#fafafa;
      text-decoration:none;
      transition:transform .18s ease,border-color .18s ease,background .18s ease;
      min-width:0;
    }
    .repo-card:hover{
      transform:translateY(-1px);
      background:rgba(255,255,255,.034);
      border-color:rgba(var(--il-accent-rgb),.45);
    }
    .repo-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px}
    .repo-identity{
      display:inline-flex;
      align-items:center;
      gap:10px;
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:14px;
      min-width:0;
      overflow-wrap:anywhere;
    }
    .repo-owner{color:#71717a;font-weight:400}
    .repo-name-strong{color:#fafafa;font-weight:600}
    .repo-cta{
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:11.5px;
      color:var(--il-accent-muted);
      display:inline-flex;
      align-items:center;
      gap:5px;
      flex-shrink:0;
    }
    .repo-desc{
      margin:0;
      font-size:14px;
      line-height:1.58;
      color:#a1a1aa;
      max-width:70ch;
      overflow-wrap:anywhere;
    }
    .repo-meta{
      display:flex;
      flex-wrap:wrap;
      align-items:center;
      gap:14px;
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:12px;
      color:#a1a1aa;
      margin-top:2px;
    }
    .repo-stat{display:inline-flex;align-items:center;gap:6px}
    .lang-dot{width:8px;height:8px;border-radius:999px;display:inline-block}

    /* Technology Cards (Step 8) */
    .tech-grid{display:grid;grid-template-columns:1fr;gap:12px}
    .tech-card{
      display:flex;
      align-items:flex-start;
      gap:13px;
      padding:16px 18px;
      border-radius:14px;
      background:rgba(255,255,255,.02);
      border:1px solid rgba(255,255,255,.075);
      transition:border-color .18s ease,background .18s ease;
    }
    .tech-card:hover{
      border-color:rgba(var(--il-accent-rgb),.32);
      background:rgba(255,255,255,.032);
    }
    .tech-icon-box{
      width:34px;
      height:34px;
      border-radius:9px;
      flex-shrink:0;
      display:inline-flex;
      align-items:center;
      justify-content:center;
      background:rgba(var(--il-accent-rgb),.1);
      border:1px solid rgba(var(--il-accent-rgb),.24);
      color:var(--il-accent-muted);
    }
    .tech-copy{min-width:0;display:flex;flex-direction:column;gap:3px}
    .tech-name{font-size:14px;font-weight:600;color:#f4f4f5;line-height:1.3}
    .tech-role{font-size:13px;line-height:1.48;color:#9ca3af}

    /* Additional Content Blocks (Callout, Code, Embeds) */
    .extra-blocks{display:flex;flex-direction:column;gap:14px}
    .callout-card{
      border-radius:14px;
      padding:16px 18px;
      border:1px solid rgba(255,255,255,.08);
      border-left:3px solid var(--il-accent);
      background:rgba(255,255,255,.022);
    }
    .callout-warning{border-left-color:#f59e0b}
    .callout-warning .callout-head{color:#fcd34d}
    .callout-head{
      display:flex;
      align-items:center;
      gap:8px;
      font-size:13px;
      font-weight:600;
      color:#f4f4f5;
      margin-bottom:5px;
    }
    .callout-body{margin:0;font-size:13.5px;line-height:1.6;color:#a1a1aa;white-space:pre-line}

    .code-card{border-radius:14px;border:1px solid rgba(255,255,255,.09);background:#07080c;overflow:hidden}
    .code-header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.02)}
    .code-meta{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:500;color:#e4e4e7}
    .code-lang{padding:2px 7px;border-radius:6px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);font-family:ui-monospace,monospace;font-size:10.5px;text-transform:uppercase;color:#a1a1aa}
    .code-copy-btn{padding:4px 10px;border-radius:7px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03);color:#d4d4d8;font-family:ui-monospace,monospace;font-size:11px;cursor:pointer}
    .code-copy-btn:hover{border-color:rgba(var(--il-accent-rgb),.5);color:var(--il-accent-muted)}
    .code-pre{margin:0;padding:14px 16px;overflow-x:auto;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;line-height:1.58;color:#e4e4e7}

    .embed-slot{border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.09);background:#07080c}
    .embed-facade{width:100%;border:0;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;text-align:left;padding:20px;color:#fafafa;background-size:cover;background-position:center}
    .embed-youtube{min-height:220px;background-color:#0c0c10}
    .embed-spotify{min-height:132px;background:radial-gradient(circle at 90% 10%,rgba(var(--il-accent-rgb),.2),transparent 60%),linear-gradient(135deg,#0d1117,#09090b)}
    .embed-badge{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;padding:4px 10px;border-radius:999px;background:rgba(9,9,11,.8);border:1px solid rgba(255,255,255,.14);font-family:ui-monospace,monospace;font-size:11px;letter-spacing:.05em;color:#e4e4e7}
    .embed-bottom{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:28px}
    .embed-copy{display:flex;flex-direction:column;gap:3px;min-width:0}
    .embed-title{font-size:15px;font-weight:600;color:#fafafa}
    .embed-sub{font-size:12.5px;color:#d4d4d8;opacity:.85}
    .play-pill{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;background:var(--il-accent);color:var(--il-accent-text);font-size:13px;font-weight:600;flex-shrink:0}
    .embed-iframe-yt{width:100%;aspect-ratio:16/9;border:0;display:block;background:#000}
    .embed-iframe-sp{width:100%;border:0;display:block;background:#09090b}

    /* Screenshot Gallery + Lightbox (Step 9) */
    .img-gallery-single{display:grid;grid-template-columns:1fr;gap:16px}
    .img-gallery-grid{display:grid;grid-template-columns:1fr;gap:16px}
    .gallery-card{
      margin:0;
      display:flex;
      flex-direction:column;
      border-radius:16px;
      overflow:hidden;
      border:1px solid rgba(255,255,255,.09);
      background:rgba(255,255,255,.02);
      transition:border-color .18s ease,transform .18s ease;
    }
    .gallery-card:hover{
      border-color:rgba(var(--il-accent-rgb),.42);
      transform:translateY(-1px);
    }
    .gallery-zoom-btn{
      position:relative;
      display:block;
      width:100%;
      padding:0;
      border:0;
      background:transparent;
      cursor:zoom-in;
      text-align:left;
      overflow:hidden;
    }
    .gallery-frame{
      position:relative;
      width:100%;
      aspect-ratio:16 / 9;
      overflow:hidden;
      background:#090b10;
    }
    .gallery-frame.fit-contain{
      background:radial-gradient(ellipse 80% 70% at 50% 50%,rgba(var(--il-accent-rgb),.075),#080a0e 80%);
    }
    .gallery-media{
      display:block;
      width:100%;
      height:100%;
      transition:transform .3s ease;
    }
    .gallery-frame.fit-cover .gallery-media{object-fit:cover}
    .gallery-frame.fit-contain .gallery-media{object-fit:contain}
    .gallery-zoom-btn:hover .gallery-media{transform:scale(1.015)}
    .gallery-expand-chip{
      position:absolute;
      right:12px;
      bottom:12px;
      display:inline-flex;
      align-items:center;
      gap:5px;
      padding:5px 10px;
      border-radius:999px;
      border:1px solid rgba(255,255,255,.16);
      background:rgba(7,8,12,.78);
      backdrop-filter:blur(8px);
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:10.5px;
      color:#f4f4f5;
      opacity:.86;
    }
    .gallery-footer{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:12px;
      padding:12px 15px;
      border-top:1px solid rgba(255,255,255,.07);
    }
    .gallery-caption-wrap{min-width:0;display:flex;flex-direction:column;gap:2px}
    .gallery-label{font-size:13px;font-weight:500;color:#e4e4e7;overflow-wrap:anywhere}
    .gallery-caption{font-size:12px;color:#9ca3af;line-height:1.45;overflow-wrap:anywhere}
    .gallery-ext-link{
      display:inline-flex;
      align-items:center;
      gap:4px;
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:11px;
      color:var(--il-accent-muted);
      text-decoration:none;
      flex-shrink:0;
    }
    .gallery-ext-link:hover{text-decoration:underline}

    /* Native Lightbox Dialog */
    dialog.hub-lightbox{
      margin:auto;
      padding:0;
      border:1px solid rgba(255,255,255,.14);
      border-radius:18px;
      background:#090b10;
      color:#fafafa;
      max-width:min(1080px,94vw);
      width:100%;
      box-shadow:0 36px 90px rgba(0,0,0,.92);
      overflow:hidden;
    }
    dialog.hub-lightbox::backdrop{
      background:rgba(2,3,6,.84);
      backdrop-filter:blur(8px);
    }
    .lb-header{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:12px;
      padding:12px 16px;
      border-bottom:1px solid rgba(255,255,255,.08);
      background:rgba(255,255,255,.02);
    }
    .lb-title{font-size:13.5px;font-weight:600;color:#f4f4f5;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .lb-controls{display:inline-flex;align-items:center;gap:8px;flex-shrink:0}
    .lb-counter{font-family:ui-monospace,monospace;font-size:11.5px;color:#a1a1aa;margin-right:4px}
    .lb-btn{
      display:inline-flex;
      align-items:center;
      justify-content:center;
      min-width:32px;
      height:32px;
      padding:0 10px;
      border-radius:8px;
      border:1px solid rgba(255,255,255,.12);
      background:rgba(255,255,255,.04);
      color:#e4e4e7;
      font-size:12px;
      cursor:pointer;
    }
    .lb-btn:hover:not(:disabled){border-color:rgba(var(--il-accent-rgb),.5);color:#ffffff}
    .lb-btn:disabled{opacity:.35;cursor:not-allowed}
    .lb-stage{
      display:flex;
      align-items:center;
      justify-content:center;
      background:#040507;
      padding:14px;
      max-height:74vh;
    }
    .lb-stage img{
      display:block;
      max-width:100%;
      max-height:68vh;
      width:auto;
      height:auto;
      object-fit:contain;
      border-radius:8px;
    }
    .lb-caption{
      margin:0;
      padding:12px 16px 14px;
      font-size:13px;
      color:#a1a1aa;
      border-top:1px solid rgba(255,255,255,.07);
    }

    /* Tags & Discreet Footer (Step 10) */
    .meta-section{display:flex;flex-direction:column;gap:10px}
    .tags{display:flex;flex-wrap:wrap;gap:7px}
    .tag{
      padding:4px 10px;
      border-radius:8px;
      background:rgba(255,255,255,.025);
      border:1px solid rgba(255,255,255,.08);
      font-family:ui-monospace,monospace;
      font-size:11.5px;
      color:#a1a1aa;
    }
    .hub-footer{
      margin-top:8px;
      padding-top:20px;
      border-top:1px solid rgba(255,255,255,.075);
      display:flex;
      flex-wrap:wrap;
      justify-content:space-between;
      align-items:center;
      gap:10px 16px;
      font-size:12.5px;
      color:#71717a;
    }
    .hub-footer a{
      color:#a1a1aa;
      text-decoration:none;
      transition:color .16s ease;
    }
    .hub-footer a:hover{color:#fafafa}

    /* Subtle Vector Pulse Animation (respects prefers-reduced-motion) */
    @keyframes ilSvgPulse{
      0%,100%{opacity:.55}
      50%{opacity:.95}
    }
    .il-svg-pulse{animation:ilSvgPulse 5.2s ease-in-out infinite}

    :focus-visible{outline:2px solid var(--il-accent);outline-offset:2px}

    /* Responsive Breakpoints */
    @media (min-width:560px){
      .hub-shell{padding:32px 28px 80px}
      .tech-grid.cols-2,.tech-grid.cols-4{grid-template-columns:repeat(2,minmax(0,1fr))}
      .tech-grid.cols-3,.tech-grid.cols-5,.tech-grid.cols-6{grid-template-columns:repeat(2,minmax(0,1fr))}
      .img-gallery-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
      .img-gallery-grid[data-gallery-odd="true"] .gallery-card:first-child{grid-column:1 / -1}
    }
    @media (min-width:760px){
      .tech-grid.cols-3,.tech-grid.cols-5,.tech-grid.cols-6{grid-template-columns:repeat(3,minmax(0,1fr))}
    }
    @media (min-width:1040px){
      .hub-shell{padding:44px 32px 88px}
      .hub-header-band.is-split{
        display:grid;
        grid-template-columns:minmax(0,1.02fr) minmax(0,1.18fr);
        column-gap:42px;
        align-items:center;
      }
      .hub-header-band.is-split .hero-visual-slot{grid-column:2;grid-row:1}
      .hub-header-band.is-split .hero-copy-slot{grid-column:1;grid-row:1}
      .hub-header-band.is-split .hero-media-wrap.is-conceptual{
        aspect-ratio:12 / 7;
        max-height:none;
      }
    }
    @media (max-width:559px){
      .cta-cluster{flex-direction:column}
      .cta-cluster a.btn{width:100%}
      .hero-stage{border-radius:14px}
      .hero-chrome-bar{padding:8px 12px;font-size:9.5px}
      .chrome-status-pill{display:none}
      .repo-card{padding:16px}
    }
    @media (prefers-reduced-motion:reduce){
      *,*::before,*::after{
        animation-duration:.01ms !important;
        animation-iteration-count:1 !important;
        transition-duration:.01ms !important;
        transform:none !important;
      }
    }
  </style>`;
}
