const PAGE_RULE_CSS = `
@page {
  size: 11cm 15cm;
  margin: 0;
}
`;

const SLIP_PAGE_SIZE_CSS = `
html, body {
  display: block !important;
  width: 11cm !important;
  height: 15cm !important;
  min-width: 0 !important;
  min-height: 0 !important;
  max-width: 11cm !important;
  max-height: 15cm !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  background: #ffffff !important;
  color: #082a4e !important;
  overflow: hidden !important;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}
.ddl-standalone-toolbar {
  display: none !important;
}
.ddl-print-stage {
  position: static !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 11cm !important;
  height: 15cm !important;
  margin: 0 !important;
  padding: 2mm !important;
  background: #ffffff !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
  break-inside: avoid !important;
  page-break-inside: avoid !important;
}
[data-testid="order-slip-print"],
[data-testid="order-slip-card"] {
  width: 10.6cm !important;
  height: 14.6cm !important;
  max-width: 100% !important;
  max-height: 100% !important;
  margin: 0 auto !important;
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  box-sizing: border-box !important;
  overflow: hidden !important;
  transform: none !important;
  break-inside: avoid !important;
  page-break-inside: avoid !important;
  break-after: avoid !important;
  page-break-after: avoid !important;
}
`;

function collectDocumentStyles(): { inlineCss: string; fontLinks: string } {
  const cssParts: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (rules) {
        for (const rule of Array.from(rules)) {
          const text = rule.cssText;
          // Skip host page's print isolation / page rules so our centered print rules take full control
          if (/^@(?:media\s+print|page)\b/i.test(text.trim())) {
            continue;
          }
          cssParts.push(text);
        }
      }
    } catch {
      // Cross-origin stylesheet (e.g. Google Fonts) — preserved via <link> below
    }
  }

  const fontLinks = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]'))
    .map((link) => {
      const href = link.getAttribute('href');
      if (!href || !/^https?:\/\//i.test(href)) return '';
      const escapedHref = href.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      return `<link rel="stylesheet" href="${escapedHref}" />`;
    })
    .filter(Boolean)
    .join('\n');

  return { inlineCss: cssParts.join('\n'), fontLinks };
}

function getOrderSlipElement(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>('#ddl-print-portal [data-testid="order-slip-print"]') ??
    document.querySelector<HTMLElement>('[data-testid="order-slip-card"]')
  );
}

function inlineSameOriginImages(clone: HTMLElement): void {
  const imgs = Array.from(clone.querySelectorAll('img'));
  const liveImgs = Array.from(document.querySelectorAll('img'));

  for (const img of imgs) {
    const rawSrc = img.getAttribute('src') || '';
    if (!rawSrc || rawSrc.startsWith('data:')) continue;

    // Resolve relative URLs to absolute origin URLs for standalone files
    let absoluteSrc = rawSrc;
    try {
      absoluteSrc = new URL(rawSrc, window.location.origin).href;
    } catch {
      continue;
    }

    // Try embedding already-loaded same-origin images (logo) as data URLs
    const matchingLive = liveImgs.find((live) => live.src === absoluteSrc && live.complete && live.naturalWidth > 0);
    if (matchingLive && matchingLive.src.startsWith(window.location.origin)) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = matchingLive.naturalWidth;
        canvas.height = matchingLive.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(matchingLive, 0, 0);
          img.setAttribute('src', canvas.toDataURL('image/png'));
          continue;
        }
      } catch {
        // Fallback to absolute URL
      }
    }

    img.setAttribute('src', absoluteSrc);
  }
}

function sanitizeDownloadFilename(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48);
  return clean || 'commande';
}

function buildPrintableHtmlDocument(options: { includeToolbar: boolean; title: string }): string | null {
  const sourceEl = getOrderSlipElement();
  if (!sourceEl) return null;

  const clone = sourceEl.cloneNode(true) as HTMLElement;
  clone.setAttribute('data-testid', 'order-slip-print');
  clone.style.width = '10.6cm';
  clone.style.height = '14.6cm';
  clone.style.maxWidth = '100%';
  clone.style.maxHeight = '100%';
  clone.style.margin = '0 auto';
  clone.style.boxSizing = 'border-box';
  inlineSameOriginImages(clone);

  const { inlineCss, fontLinks } = collectDocumentStyles();
  const safeTitle = options.title.replace(/[<>&"]/g, '');
  const baseHref = `${window.location.origin}/`.replace(/"/g, '&quot;');

  const toolbarHtml = options.includeToolbar
    ? `<div class="ddl-standalone-toolbar">
        <div>
          <div>Fiche Dekhil Dental Lab — Format <strong>11 × 15 cm</strong></div>
          <div style="font-size:10px;opacity:0.8;margin-top:2px;">Imprimer : papier 11×15 cm · marges : Aucune · échelle : 100 %</div>
        </div>
        <button type="button" onclick="window.print()">Imprimer 11×15 cm</button>
      </div>`
    : '';

  const screenPreviewCss = options.includeToolbar
    ? `
      html, body {
        margin: 0;
        padding: 0;
        background: #e8f1f6;
        min-height: 100vh;
      }
      body {
        padding: 16px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        box-sizing: border-box;
      }
      .ddl-standalone-toolbar {
        width: 11cm;
        max-width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        background: #082a4e;
        color: #ffffff;
        border-radius: 8px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 12px;
        box-sizing: border-box;
      }
      .ddl-standalone-toolbar button {
        border: 0;
        background: #3bb0b5;
        color: #051b31;
        font-weight: 700;
        font-size: 12px;
        padding: 6px 12px;
        border-radius: 6px;
        cursor: pointer;
        white-space: nowrap;
      }
      .ddl-print-stage {
        width: 11cm;
        height: 15cm;
        max-width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #ffffff;
        box-shadow: 0 10px 28px rgba(8, 42, 78, 0.16);
        box-sizing: border-box;
      }
    `
    : `
      html, body {
        width: 11cm;
        height: 15cm;
        margin: 0;
        padding: 0;
        background: #ffffff;
        overflow: hidden;
      }
      .ddl-print-stage {
        width: 11cm;
        height: 15cm;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0;
        padding: 0;
        background: #ffffff;
      }
    `;

  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <base href="${baseHref}" />
    <title>${safeTitle}</title>
    ${fontLinks}
    <style>${inlineCss}</style>
    <style>${screenPreviewCss}</style>
    <style>${PAGE_RULE_CSS}</style>
    <style>@media print { ${SLIP_PAGE_SIZE_CSS} }</style>
  </head>
  <body>
    ${toolbarHtml}
    <div class="ddl-print-stage">
      ${clone.outerHTML}
    </div>
  </body>
</html>`;
}

export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Prints strictly the 11 cm × 15 cm order slip card inside a dedicated hidden
 * same-origin iframe, preserving synchronous user activation for window.print().
 */
export function printOrderSlip11x15(orderId: string): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;

  const html = buildPrintableHtmlDocument({
    includeToolbar: false,
    title: `Fiche ${sanitizeDownloadFilename(orderId)} — Dekhil Dental Lab (11×15 cm)`,
  });

  if (html) {
    try {
      const existing = document.getElementById('ddl-print-iframe');
      if (existing) existing.remove();

      const iframe = document.createElement('iframe');
      iframe.id = 'ddl-print-iframe';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.position = 'fixed';
      iframe.style.left = '0';
      iframe.style.top = '0';
      iframe.style.width = '11cm';
      iframe.style.height = '15cm';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      iframe.style.zIndex = '-1';
      document.body.appendChild(iframe);

      const frameWin = iframe.contentWindow;
      const frameDoc = frameWin?.document;
      if (frameWin && frameDoc) {
        frameDoc.open();
        frameDoc.write(html);
        frameDoc.close();

        const cleanup = () => {
          window.setTimeout(() => iframe.remove(), 300);
        };
        frameWin.addEventListener('afterprint', cleanup, { once: true });
        window.setTimeout(() => iframe.remove(), 60_000);

        // Call focus() + print() synchronously to preserve user gesture activation
        frameWin.focus();
        frameWin.print();
        return true;
      }

      iframe.remove();
    } catch {
      // Fall through to main-window print fallback
    }
  }

  try {
    document.body.classList.add('printing-order-slip');
    window.print();
    return true;
  } catch {
    return false;
  }
}

/**
 * Downloads a self-contained HTML file of strictly the 11 cm × 15 cm order slip
 * with an embedded Print button (useful inside sandboxed iframe previews).
 */
export function downloadPrintableOrderSlipHtml(orderId: string): boolean {
  if (typeof document === 'undefined') return false;
  const safeId = sanitizeDownloadFilename(orderId);
  const html = buildPrintableHtmlDocument({
    includeToolbar: true,
    title: `Fiche ${safeId} — Dekhil Dental Lab (11×15 cm)`,
  });
  if (!html) return false;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `fiche_dekhil_${safeId}_11x15cm.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
