import { SEARCH_FAVICON_TAG } from "@/lib/seo-assets";
import {
  resolveThemeTokens,
  themeTokensToInlineStyle,
  type ResolvedThemeTokens,
} from "@/lib/themes";
import { getCanonicalBaseUrl } from "@/server/og/presentation";
import {
  escapeHtml,
  getPortfolioBaseUrl,
} from "@/server/services/og-render.service";

export interface AgeGateRenderInput {
  slug: string;
  title: string;
  description: string | null;
  themeTokens?: ResolvedThemeTokens;
}

function getCanonicalHostLabel(): string {
  try {
    return new URL(getCanonicalBaseUrl()).host;
  } catch {
    return "links.cristianarando.dev";
  }
}

export function renderAgeGateHtml(input: AgeGateRenderInput): string {
  const tokens = input.themeTokens ?? resolveThemeTokens();
  const cssVars = escapeHtml(themeTokensToInlineStyle(tokens));
  const baseUrl = escapeHtml(getPortfolioBaseUrl());
  const canonicalHost = escapeHtml(getCanonicalHostLabel());
  const slug = escapeHtml(input.slug);
  const encodedSlug = encodeURIComponent(input.slug);
  const title = escapeHtml(input.title);
  const description = escapeHtml(
    input.description ||
      "This destination contains mature or sensitive material (18+). Confirm you meet the minimum age requirement before proceeding.",
  );

  const cardSurfaceCss =
    tokens.cardStyle === "minimal"
      ? "background:rgba(9,9,11,.72);border:1px solid rgba(255,255,255,.12)"
      : tokens.cardStyle === "kinetic-slash"
        ? "background:rgba(12,12,15,.94);border:1px solid rgba(var(--il-accent-rgb),.48);border-radius:6px"
        : tokens.cardStyle === "bordered"
          ? "background:var(--il-card);border:1px solid rgba(var(--il-accent-rgb),.36)"
          : "background:rgba(24,24,27,.88);backdrop-filter:blur(12px);border:1px solid #27272a";

  return `<!DOCTYPE html>
<html lang="en" class="dark" style="${cssVars}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  ${SEARCH_FAVICON_TAG}
  <title>18+ Content Warning — ${title} — ${canonicalHost}</title>
  <style>
    *{box-sizing:border-box}
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background-color:var(--il-canvas);background-image:radial-gradient(ellipse 80% 45% at 50% -10%,rgba(var(--il-accent-rgb),var(--il-glow-alpha)),transparent 70%);color:#fafafa;font-family:system-ui,-apple-system,sans-serif;padding:16px}
    .card{max-width:460px;width:100%;${cardSurfaceCss};border-radius:16px;padding:32px;text-align:center;box-shadow:0 24px 48px rgba(0,0,0,.55)}
    .badge{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;border:1px solid rgba(244,63,94,.42);background:rgba(244,63,94,.12);font-family:ui-monospace,monospace;font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#fda4af}
    h1{margin:14px 0 8px;font-size:22px;font-weight:600;letter-spacing:-.02em}
    p{margin:0 0 22px;font-size:14px;line-height:1.55;color:#a1a1aa}
    .actions{display:flex;flex-direction:column;gap:10px}
    button.primary-submit{width:100%;height:44px;border-radius:10px;border:none;background:var(--il-accent);color:var(--il-accent-text);font-size:14px;font-weight:600;cursor:pointer;transition:background .15s ease,transform .1s ease}
    button.primary-submit:hover:not(:disabled){background:var(--il-accent-hover);transform:translateY(-1px)}
    button.primary-submit:disabled{opacity:.6;cursor:not-allowed}
    a.back-btn{display:inline-flex;align-items:center;justify-content:center;height:40px;border-radius:10px;border:1px solid #3f3f46;background:#18181b;color:#e4e4e7;font-size:13px;font-weight:500;text-decoration:none}
    a.back-btn:hover{border-color:#71717a;color:#fafafa}
    .error{font-size:13px;color:#fca5a5;min-height:18px;margin-top:6px}
    footer{margin-top:22px;padding-top:16px;border-top:1px solid #27272a;display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#71717a}
    footer a{color:#a1a1aa;text-decoration:none}
    footer a:hover{color:#fafafa}
  </style>
</head>
<body>
  <main class="card" data-age-slug="${slug}">
    <span class="badge">18+ · Age Verification Required</span>
    <h1>${title}</h1>
    <p>${description}</p>
    <form id="age-confirm-form" method="POST" action="/api/v1/slug/${encodedSlug}/age-confirm" class="actions">
      <button id="age-submit" class="primary-submit" type="submit">I am 18 or older — Continue</button>
      <a class="back-btn" href="/">Go back safely</a>
      <div id="age-error" class="error" role="alert"></div>
    </form>
    <footer>
      <a href="${baseUrl}">cristianarando.dev</a>
      <a href="/">All public links →</a>
    </footer>
  </main>
  <script>
    (function(){
      var main = document.querySelector('[data-age-slug]');
      var form = document.getElementById('age-confirm-form');
      var submit = document.getElementById('age-submit');
      var errorEl = document.getElementById('age-error');
      if (!main || !form || !submit || !errorEl) return;
      var slug = main.getAttribute('data-age-slug') || '';
      form.addEventListener('submit', function(e){
        e.preventDefault();
        errorEl.textContent = '';
        submit.disabled = true;
        fetch('/api/v1/slug/' + encodeURIComponent(slug) + '/age-confirm', {
          method: 'POST',
          headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ confirmed: true })
        }).then(function(res){
          if (!res.ok) throw new Error('Verification failed');
          window.location.reload();
        }).catch(function(){
          submit.disabled = false;
          errorEl.textContent = 'Could not verify age confirmation. Please try again.';
        });
      });
    })();
  </script>
</body>
</html>`;
}
