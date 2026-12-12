/** Compact neutral monochromatic stylesheet for InsideLink HUB shortlink cards. */
export function renderHubStylesCss(): string {
  return `<style>
    *,*::before,*::after{box-sizing:border-box}
    html{color-scheme:dark}
    body{
      margin:0;
      min-height:100vh;
      min-height:100dvh;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      padding:20px 16px;
      background:var(--il-background,var(--il-canvas,#09090b));
      color:#f4f4f5;
      font-family:-apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,sans-serif;
      font-feature-settings:"cv02","cv03","cv04","cv11";
      -webkit-font-smoothing:antialiased;
      text-rendering:optimizeLegibility;
      overflow-x:hidden;
    }

    .hub-shell{
      width:100%;
      max-width:400px;
      padding:16px;
      border-radius:12px;
      background:color-mix(in srgb,var(--il-card) 78%,var(--il-canvas));
      border:1px solid #323236;
      box-shadow:0 8px 24px rgba(0,0,0,.35),0 0 48px rgba(var(--il-accent-rgb),var(--il-glow-alpha));
      display:flex;
      flex-direction:column;
      gap:10px;
    }

    /* 1. Compact Artistic Cover */
    .hero-stage{
      width:100%;
      overflow:hidden;
      border-radius:8px;
      background:#09090b;
      border:1px solid #27272a;
    }
    .cover-link{
      display:block;
      text-decoration:none;
      color:inherit;
    }
    .hero-media-wrap{
      position:relative;
      width:100%;
      height:144px;
      overflow:hidden;
      background:#09090b;
    }
    .hero-media-wrap svg,.cover-img{
      display:block;
      width:100%;
      height:100%;
      transition:transform .28s ease;
    }
    .hero-media-wrap.fit-cover .cover-img{object-fit:cover}
    .hero-media-wrap.fit-contain .cover-img{object-fit:contain;background:#09090b}
    [data-hero-frame="lab"] .hero-stage,[data-hero-frame="schematic"] .hero-stage{border-radius:3px;border-color:color-mix(in srgb,var(--il-accent) 30%,#27272a)}
    [data-hero-frame="window"] .hero-stage{padding:4px;background:var(--il-elevated)}
    [data-hero-frame="bleed"] .hero-stage{border:0;border-radius:10px}
    [data-hero-frame="minimal"] .hero-stage{border:0;border-radius:4px}
    .hero-media-wrap.is-framed{height:auto}
    .hero-media-wrap.is-framed::after,.hero-media-wrap.is-conceptual::after{position:absolute;inset:0;content:"";pointer-events:none;background:var(--il-overlay)}
    [data-hub-layout="classic"]{padding:14px;gap:8px}
    @media(min-width:720px){
      .hub-shell[data-has-rich-grid="true"]{max-width:min(100%,var(--il-hub-max-width,640px));gap:var(--il-hub-gap,14px)}
      .hub-shell[data-has-rich-grid="true"] .tech-grid,.hub-shell[data-has-rich-grid="true"] .img-gallery-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
      [data-hero-composition="split"]{max-width:min(100%,var(--il-hub-max-width,640px));display:grid;grid-template-columns:0.95fr 1.05fr;align-items:center}
      [data-hero-composition="split"]>:nth-child(n+3){grid-column:1/-1}
    }
    .cover-link:hover .cover-img,.cover-link:hover svg{transform:scale(1.02)}

    .cover-fallback{
      position:absolute;
      inset:0;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      gap:6px;
      padding:12px;
      text-align:center;
      color:#71717a;
      font-size:12px;
      background:#09090b;
    }
    .cover-fallback[hidden]{display:none}
    .fallback-icon{width:20px;height:20px;opacity:.75}

    /* 2–4. Category Label, Title, Short Description */
    .hub-copy{
      display:flex;
      flex-direction:column;
      gap:4px;
      min-width:0;
    }
    .eyebrow{
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:10.5px;
      font-weight:500;
      line-height:1.25;
      letter-spacing:.08em;
      text-transform:uppercase;
      color:#a1a1aa;
      white-space:nowrap;
      overflow:hidden;
      text-overflow:ellipsis;
    }
    .hub-copy h1{
      margin:0;
      font-size:19px;
      font-weight:600;
      line-height:1.24;
      letter-spacing:-.02em;
      color:#f4f4f5;
      overflow-wrap:anywhere;
    }
    .hub-lead{
      margin:0;
      font-size:13px;
      line-height:1.42;
      color:#a1a1aa;
      display:-webkit-box;
      -webkit-line-clamp:2;
      -webkit-box-orient:vertical;
      overflow:hidden;
    }

    /* 5–7. Ordered Blocks & Action Stack */
    .hub-blocks{
      display:flex;
      flex-direction:column;
      gap:10px;
      margin-top:2px;
    }
    .cta-cluster{
      display:flex;
      flex-direction:column;
      gap:8px;
      margin-top:2px;
    }
    .hub-blocks .cta-cluster{margin-top:0}
    a.btn{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      width:100%;
      height:auto;
      min-height:44px;
      padding:8px 12px;
      border-radius:8px;
      font-size:13px;
      font-weight:500;
      text-decoration:none;
      transition:background .15s ease,border-color .15s ease,color .15s ease;
    }
    .btn-label{
      display:inline-flex;
      align-items:center;
      gap:9px;
      min-width:0;
      flex:1;
    }
    .btn-title{
      line-height:1.25;
      white-space:nowrap;
      overflow:hidden;
      text-overflow:ellipsis;
    }
    .btn-title small{display:block;font-size:10px;font-weight:400;opacity:.8;overflow:hidden;text-overflow:ellipsis}
    .hub-icon{flex-shrink:0}
    a.primary{
      background:var(--il-btn-primary,#e4e4e7);
      color:var(--il-btn-primary-text,#18181b);
      font-weight:600;
      border:1px solid transparent;
    }
    a.primary:hover{
      background:var(--il-btn-primary-hover,#f4f4f5);
    }
    a.secondary,a.outline{
      background:#161618;
      color:#f4f4f5;
      border:1px solid #27272a;
    }
    a.secondary:hover,a.outline:hover{
      background:#1d1d21;
      border-color:#3f3f46;
      color:#ffffff;
    }
    a.outline{background:transparent;border-color:#52525b}
    .arrow{
      font-size:12px;
      opacity:.72;
      flex-shrink:0;
      transition:transform .15s ease;
    }
    a.btn:hover .arrow{transform:translate(1px,-1px)}

    /* Opt-In Optional Sections (hidden by default unless sectionVisibility enables them) */
    .hub-section{display:flex;flex-direction:column;gap:8px;margin-top:2px}
    .section-kicker-row{
      display:flex;
      align-items:center;
      justify-content:space-between;
      padding-bottom:6px;
      border-bottom:1px solid #27272a;
    }
    .section-kicker{
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:10px;
      font-weight:600;
      letter-spacing:.1em;
      text-transform:uppercase;
      color:#71717a;
    }
    .tech-grid{display:grid;grid-template-columns:1fr;gap:8px}
    .tech-card{
      display:flex;
      align-items:flex-start;
      gap:10px;
      padding:10px 12px;
      border-radius:8px;
      background:#161618;
      border:1px solid #27272a;
    }
    .tech-icon-box{
      width:28px;
      height:28px;
      border-radius:6px;
      flex-shrink:0;
      display:inline-flex;
      align-items:center;
      justify-content:center;
      background:#1d1d21;
      border:1px solid #27272a;
      color:#a1a1aa;
    }
    .tech-copy{min-width:0;display:flex;flex-direction:column;gap:2px}
    .tech-name{font-size:12.5px;font-weight:600;color:#f4f4f5;line-height:1.3}
    .tech-role{font-size:11.5px;line-height:1.4;color:#a1a1aa}

    .extra-blocks{display:flex;flex-direction:column;gap:8px}
    .callout-card{
      border-radius:8px;
      padding:10px 12px;
      border:1px solid #27272a;
      background:#161618;
    }
    .callout-head{
      display:flex;
      align-items:center;
      gap:6px;
      font-size:12px;
      font-weight:600;
      color:#f4f4f5;
      margin-bottom:3px;
    }
    .callout-warning{border-color:rgba(245,158,11,.32)}
    .callout-warning .callout-head{color:#fcd34d}
    .callout-tip{border-color:color-mix(in srgb,var(--il-accent,#10b981) 30%,#27272a)}
    .callout-tip .callout-head{color:var(--il-accent-muted,#6ee7b7)}
    .callout-body{margin:0;font-size:12px;line-height:1.45;color:#a1a1aa;white-space:pre-line}

    .code-card{border-radius:8px;border:1px solid #27272a;background:#09090b;overflow:hidden}
    .code-header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-bottom:1px solid #27272a;background:#161618}
    .code-meta{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:500;color:#e4e4e7}
    .code-lang{padding:1px 6px;border-radius:4px;background:#111113;border:1px solid #27272a;font-family:ui-monospace,monospace;font-size:10px;text-transform:uppercase;color:#a1a1aa}
    .code-copy-btn{padding:3px 8px;border-radius:6px;border:1px solid #27272a;background:#111113;color:#e4e4e7;font-family:ui-monospace,monospace;font-size:10.5px;cursor:pointer}
    .code-pre{margin:0;padding:10px 12px;overflow-x:auto;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.45;color:#e4e4e7}

    .embed-slot{border-radius:8px;overflow:hidden;border:1px solid #27272a;background:#09090b}
    .embed-slot-spotify{border-radius:12px;overflow:hidden;border:1px solid #27272a;background:#121212}
    .embed-facade{width:100%;border:0;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;text-align:left;padding:12px;color:#f4f4f5;background-size:cover;background-position:center}
    .embed-youtube{min-height:140px;background-color:#09090b}
    .embed-badge{display:inline-flex;align-items:center;gap:5px;align-self:flex-start;padding:3px 8px;border-radius:6px;background:rgba(9,9,11,.85);border:1px solid #27272a;font-family:ui-monospace,monospace;font-size:10px;color:#e4e4e7}
    .embed-bottom{display:flex;align-items:flex-end;justify-content:space-between;gap:8px;margin-top:16px}
    .embed-copy{display:flex;flex-direction:column;gap:2px;min-width:0}
    .embed-title{font-size:13px;font-weight:600;color:#f4f4f5}
    .embed-sub{font-size:11.5px;color:#a1a1aa}
    .play-pill{display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:8px;background:#e4e4e7;color:#18181b;font-size:11.5px;font-weight:600;flex-shrink:0}
    .embed-iframe-yt{width:100%;aspect-ratio:16/9;border:0;display:block;background:#000}
    .embed-iframe-sp{width:100%;border:0;display:block;background:transparent}
    .embed-caption{margin:0;padding:7px 10px;font-size:11.5px;color:#a1a1aa;border-top:1px solid #27272a;background:#161618}

    .img-gallery-grid{display:grid;grid-template-columns:1fr;gap:8px}
    .gallery-card{
      margin:0;
      display:flex;
      flex-direction:column;
      border-radius:8px;
      overflow:hidden;
      border:1px solid #27272a;
      background:#161618;
    }
    .gallery-zoom-btn{display:block;width:100%;padding:0;border:0;background:transparent;cursor:zoom-in;text-align:left;overflow:hidden}
    .gallery-frame{position:relative;width:100%;aspect-ratio:16 / 9;overflow:hidden;background:#09090b}
    .gallery-media{display:block;width:100%;height:100%}
    .gallery-frame.fit-cover .gallery-media{object-fit:cover}
    .gallery-frame.fit-contain .gallery-media{object-fit:contain}
    .gallery-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-top:1px solid #27272a}
    .gallery-caption-wrap{min-width:0;display:flex;flex-direction:column;gap:2px}
    .gallery-label{font-size:12px;font-weight:500;color:#f4f4f5}
    .gallery-caption{font-size:11px;color:#a1a1aa;line-height:1.35}
    .gallery-ext-link{font-family:ui-monospace,monospace;font-size:11px;color:#f4f4f5;text-decoration:none;flex-shrink:0}

    dialog.hub-lightbox{
      margin:auto;
      padding:0;
      border:1px solid #27272a;
      border-radius:12px;
      background:#111113;
      color:#f4f4f5;
      max-width:min(960px,94vw);
      width:100%;
      box-shadow:0 24px 64px rgba(0,0,0,.85);
      overflow:hidden;
    }
    dialog.hub-lightbox::backdrop{background:rgba(2,3,6,.84);backdrop-filter:blur(6px)}
    .lb-header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-bottom:1px solid #27272a;background:#161618}
    .lb-title{font-size:13px;font-weight:600;color:#f4f4f5;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .lb-controls{display:inline-flex;align-items:center;gap:6px;flex-shrink:0}
    .lb-counter{font-family:ui-monospace,monospace;font-size:11px;color:#a1a1aa;margin-right:4px}
    .lb-btn{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:30px;padding:0 8px;border-radius:6px;border:1px solid #27272a;background:#111113;color:#f4f4f5;font-size:12px;cursor:pointer}
    .lb-btn:disabled{opacity:.35;cursor:not-allowed}
    .lb-stage{display:flex;align-items:center;justify-content:center;background:#09090b;padding:12px;max-height:74vh}
    .lb-stage img{display:block;max-width:100%;max-height:68vh;width:auto;height:auto;object-fit:contain;border-radius:6px}
    .lb-caption{margin:0;padding:10px 14px;font-size:12px;color:#a1a1aa;border-top:1px solid #27272a}

    .note-card{border-radius:10px;border:1px solid #27272a;background:#161618;padding:11px 12px;display:flex;flex-direction:column;gap:6px}
    .note-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .note-meta{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:#f4f4f5;min-width:0}
    .note-actions{display:inline-flex;align-items:center;gap:6px;flex-shrink:0}
    .note-action-btn{padding:3px 9px;border-radius:6px;border:1px solid #27272a;background:#111113;color:#d4d4d8;font-family:ui-monospace,monospace;font-size:10.5px;cursor:pointer;transition:border-color .15s ease,color .15s ease}
    .note-action-btn:hover{border-color:rgba(var(--il-accent-rgb),.45);color:#fff}
    .note-read-btn{border-color:rgba(var(--il-accent-rgb),.36);color:var(--il-accent-muted,#6ee7b7)}
    .note-preview{margin:0;font-size:12px;line-height:1.45;color:#a1a1aa;white-space:pre-line}

    dialog.hub-note-dialog{
      margin:auto;
      padding:0;
      border:1px solid #27272a;
      border-radius:12px;
      background:#111113;
      color:#f4f4f5;
      max-width:min(540px,92vw);
      width:100%;
      box-shadow:0 24px 64px rgba(0,0,0,.85);
      overflow:hidden;
    }
    dialog.hub-note-dialog::backdrop{background:rgba(2,3,6,.8);backdrop-filter:blur(6px)}
    .note-modal-body{padding:16px;max-height:65vh;overflow-y:auto;font-size:13.5px;line-height:1.65;color:#e4e4e7;white-space:pre-wrap;word-break:break-word}

    .donation-card{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      padding:11px 13px;
      border-radius:10px;
      border:1px solid rgba(var(--il-accent-rgb),.42);
      background:linear-gradient(135deg,rgba(var(--il-accent-rgb),.14),rgba(22,22,24,.94));
      color:#fafafa;
      text-decoration:none;
      transition:transform .14s ease,border-color .15s ease,box-shadow .15s ease;
    }
    .donation-card:hover{
      transform:translateY(-1px);
      border-color:rgba(var(--il-accent-rgb),.75);
      box-shadow:0 8px 24px -10px rgba(var(--il-accent-rgb),.45);
    }
    .donation-main{display:flex;align-items:center;gap:10px;min-width:0}
    .donation-icon{
      width:30px;height:30px;border-radius:8px;flex-shrink:0;
      display:inline-flex;align-items:center;justify-content:center;
      background:rgba(var(--il-accent-rgb),.18);
      border:1px solid rgba(var(--il-accent-rgb),.35);
      color:var(--il-accent-muted,#6ee7b7);
    }
    .donation-copy{display:flex;flex-direction:column;gap:1px;min-width:0}
    .donation-title{font-size:13px;font-weight:600;color:#fafafa;line-height:1.25}
    .donation-sub{font-size:11.5px;color:#d4d4d8;line-height:1.3}
    .donation-right{display:inline-flex;align-items:center;gap:8px;flex-shrink:0}
    .donation-badge{
      padding:2px 8px;border-radius:999px;
      background:var(--il-accent,#10b981);color:var(--il-accent-text,#052e16);
      font-family:ui-monospace,monospace;font-size:10.5px;font-weight:700;
      white-space:nowrap;
    }

    .meta-section{display:flex;flex-direction:column;gap:6px}
    .tags{display:flex;flex-wrap:wrap;gap:6px}
    .tag{padding:3px 8px;border-radius:6px;background:#161618;border:1px solid #27272a;font-family:ui-monospace,monospace;font-size:11px;color:#a1a1aa}

    /* 8. Minimal Footer */
    .hub-footer{
      margin-top:2px;
      padding-top:10px;
      border-top:1px solid #27272a;
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:8px;
      font-size:11.5px;
      color:#a1a1aa;
    }
    .hub-footer-nav{display:inline-flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}
    .hub-footer-sep{opacity:.45}
    .hub-footer a{
      color:#a1a1aa;
      text-decoration:none;
      transition:color .15s ease;
    }
    .hub-footer a:hover{color:#f4f4f5}
    .slug-hint{
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:11px;
      color:#71717a;
    }
    .copy-btn{
      padding:2px 0;
      border:0;
      background:transparent;
      color:#a1a1aa;
      font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
      font-size:11px;
      cursor:pointer;
      transition:color .15s ease;
    }
    .copy-btn:hover{color:#f4f4f5}

    @keyframes ilSvgPulse{
      0%,100%{opacity:.58}
      50%{opacity:.94}
    }
    .il-svg-pulse{animation:ilSvgPulse 5.2s ease-in-out infinite}

    :focus-visible{outline:2px solid #f4f4f5;outline-offset:2px}

    @media (pointer:coarse){
      a.btn{min-height:44px;height:auto}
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
