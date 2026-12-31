import { computeBridgeGroups, formatBridgeSpan } from './dentalSelection.ts';

export interface OrderSlipRestoration {
  tooth: string;
  name: string;
}

export interface OrderSlipEstimateItem {
  name: string;
  quantity: number;
  unitFormatted?: string;
  subtotalFormatted: string;
}

export interface OrderSlipAttachment {
  filename: string;
  sizeLabel: string;
  kind?: 'stl' | 'photo';
}

export interface OrderSlipData {
  orderNumber: string;
  orderDate: string;
  deliveryDate?: string;
  requestTypeLabel: string;
  doctorName: string;
  clinicName?: string;
  phone: string;
  email?: string;
  patientName?: string;
  shadeCode?: string;
  selectedTeeth: string[];
  bridgeLinks?: string[];
  restorations?: OrderSlipRestoration[];
  estimateItems?: OrderSlipEstimateItem[];
  estimateTotalFormatted?: string;
  attachments?: OrderSlipAttachment[];
  notes?: string;
}

export interface FdiChartRows {
  isPrimary: boolean;
  upperRight: string[];
  upperLeft: string[];
  lowerRight: string[];
  lowerLeft: string[];
}

export const ADULT_UPPER_RIGHT = ['18', '17', '16', '15', '14', '13', '12', '11'];
export const ADULT_UPPER_LEFT = ['21', '22', '23', '24', '25', '26', '27', '28'];
export const ADULT_LOWER_RIGHT = ['48', '47', '46', '45', '44', '43', '42', '41'];
export const ADULT_LOWER_LEFT = ['31', '32', '33', '34', '35', '36', '37', '38'];

export const PRIMARY_UPPER_RIGHT = ['55', '54', '53', '52', '51'];
export const PRIMARY_UPPER_LEFT = ['61', '62', '63', '64', '65'];
export const PRIMARY_LOWER_RIGHT = ['85', '84', '83', '82', '81'];
export const PRIMARY_LOWER_LEFT = ['71', '72', '73', '74', '75'];

const PRIMARY_TEETH_SET = new Set([
  ...PRIMARY_UPPER_RIGHT,
  ...PRIMARY_UPPER_LEFT,
  ...PRIMARY_LOWER_RIGHT,
  ...PRIMARY_LOWER_LEFT,
]);

export const SLIP_LAB_COORDS = {
  addressLine1: '2 Rue Amman, Hammam-Sousse',
  addressLine2: '4011 Sousse',
  phone: '52 045 055',
  email: 'labodekhil@gmail.com',
  logoUrl: '/assets/aistudio/logo_92eeb121.png',
};

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatFrenchDate(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear());
  return `${day}/${month}/${year}`;
}

export function formatIsoDate(date: Date = new Date()): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatIsoDateToFrench(value: string | undefined | null): string {
  const trimmed = (value || '').trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${day}/${month}/${year}`;
  }
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export function isDeliveryDateBeforeOrderDate(
  value: string | undefined | null,
  orderDate: Date = new Date()
): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed) return false;
  let normalizedIso = '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    normalizedIso = trimmed;
  } else {
    const frMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
    if (frMatch) {
      const [, day, month, year] = frMatch;
      normalizedIso = `${year}-${month}-${day}`;
    }
  }
  if (!normalizedIso) return false;
  return normalizedIso < formatIsoDate(orderDate);
}

export function generateOrderNumber(date: Date = new Date(), seed?: string): string {
  const year = String(date.getFullYear()).slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  if (seed && /^[A-Z0-9]{4,8}$/i.test(seed.trim())) {
    return `DDL-${year}${month}${day}-${seed.trim().toUpperCase().slice(0, 4)}`;
  }
  const timeCode = String(
    date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds()
  ).padStart(5, '0');
  const suffix = Number(timeCode).toString(36).toUpperCase().padStart(4, '0').slice(-4);
  return `DDL-${year}${month}${day}-${suffix}`;
}

export function getFdiChartRows(selectedTeeth: string[]): FdiChartRows {
  const isPrimary = selectedTeeth.some((t) => PRIMARY_TEETH_SET.has(t));
  if (isPrimary) {
    return {
      isPrimary: true,
      upperRight: PRIMARY_UPPER_RIGHT,
      upperLeft: PRIMARY_UPPER_LEFT,
      lowerRight: PRIMARY_LOWER_RIGHT,
      lowerLeft: PRIMARY_LOWER_LEFT,
    };
  }
  return {
    isPrimary: false,
    upperRight: ADULT_UPPER_RIGHT,
    upperLeft: ADULT_UPPER_LEFT,
    lowerRight: ADULT_LOWER_RIGHT,
    lowerLeft: ADULT_LOWER_LEFT,
  };
}

/**
 * Normalizes order details into concise printable lines for "NATURE DES TRAVAUX".
 */
export function buildOrderSlipWorkLines(data: OrderSlipData): string[] {
  const lines: string[] = [];

  if (data.requestTypeLabel.trim()) {
    lines.push(`Objet : ${data.requestTypeLabel.trim()}`);
  }

  if (data.restorations && data.restorations.length > 0) {
    // Group identical restoration names to keep the 11x15 cm slip compact & readable
    const grouped = new Map<string, string[]>();
    for (const r of data.restorations) {
      const name = r.name.trim();
      if (!name) continue;
      const list = grouped.get(name) ?? [];
      list.push(r.tooth);
      grouped.set(name, list);
    }
    for (const [name, teeth] of grouped.entries()) {
      lines.push(`${name} (dent${teeth.length > 1 ? 's' : ''} ${teeth.join(', ')})`);
    }
  } else if (data.selectedTeeth.length > 0) {
    lines.push(
      `Dents sélectionnées (FDI) : ${data.selectedTeeth.join(', ')}`
    );
  }

  if (data.bridgeLinks && data.bridgeLinks.length > 0) {
    const groups = computeBridgeGroups(data.selectedTeeth, data.bridgeLinks);
    for (const group of groups) {
      lines.push(`Bridge : ${formatBridgeSpan(group)} (${group.length} éléments)`);
    }
  }

  if (data.estimateItems && data.estimateItems.length > 0) {
    for (const item of data.estimateItems) {
      const amount = item.subtotalFormatted || item.unitFormatted || '';
      lines.push(
        `${item.quantity}x ${item.name}${amount ? ` — ${amount} DT` : ''}`
      );
    }
    if (data.estimateTotalFormatted) {
      lines.push(`Total indicatif : ${data.estimateTotalFormatted} DT`);
    }
  }

  if (data.attachments && data.attachments.length > 0) {
    const stlCount = data.attachments.filter((f) => f.kind === 'stl').length;
    const photoCount = data.attachments.filter((f) => f.kind === 'photo').length;
    const parts: string[] = [];
    if (stlCount > 0) parts.push(`${stlCount} STL/scan${stlCount > 1 ? 's' : ''}`);
    if (photoCount > 0) parts.push(`${photoCount} photo${photoCount > 1 ? 's' : ''}`);
    if (parts.length === 0) {
      parts.push(`${data.attachments.length} pièce(s) jointe(s)`);
    }
    const fileNames = data.attachments.map((f) => f.filename).join(', ');
    lines.push(`Pièces jointes (${parts.join(' · ')}) : ${fileNames}`);
  }

  if (data.notes && data.notes.trim()) {
    const splitNotes = data.notes
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    lines.push(...splitNotes);
  }

  return lines;
}

export interface EmailSlipHtmlOptions {
  /** CID reference for inline embedded logo (e.g. 'dekhil-logo') */
  logoCid?: string;
}

function renderEmailToothCell(tooth: string, selectedSet: Set<string>): string {
  const isSelected = selectedSet.has(tooth);
  if (isSelected) {
    return `<td align="center" valign="middle" style="padding:1px;">
      <div style="width:20px;height:18px;line-height:18px;border-radius:4px;background:#082a4e;border:1.2px solid #00a6c7;color:#ffffff;font-family:'Courier New',monospace;font-size:8.5px;font-weight:700;text-align:center;">${escapeHtml(tooth)}</div>
    </td>`;
  }
  return `<td align="center" valign="middle" style="padding:1px;">
    <div style="width:20px;height:18px;line-height:18px;border-radius:4px;background:#ffffff;border:1px solid #b8c9d9;color:#1e3a5f;font-family:'Courier New',monospace;font-size:8px;font-weight:600;text-align:center;">${escapeHtml(tooth)}</div>
  </td>`;
}

/**
 * Generates an email-safe, table-based HTML dental lab order slip sized
 * specifically for printing on an 11 cm × 15 cm sheet.
 */
export function buildOrderSlipEmailHtml(
  data: OrderSlipData,
  options: EmailSlipHtmlOptions = {}
): string {
  const fdi = getFdiChartRows(data.selectedTeeth);
  const selectedSet = new Set(data.selectedTeeth);
  const workLines = buildOrderSlipWorkLines(data);

  const upperLeftRow = fdi.upperRight.map((t) => renderEmailToothCell(t, selectedSet)).join('');
  const upperRightRow = fdi.upperLeft.map((t) => renderEmailToothCell(t, selectedSet)).join('');
  const lowerLeftRow = fdi.lowerRight.map((t) => renderEmailToothCell(t, selectedSet)).join('');
  const lowerRightRow = fdi.lowerLeft.map((t) => renderEmailToothCell(t, selectedSet)).join('');

  const minLines = 5;
  const renderedWorkLines = [
    ...workLines.map(
      (line) =>
        `<div style="border-bottom:1px dotted #64748b;padding:2.5px 2px;font-size:9px;line-height:1.32;color:#0f2744;word-break:break-word;">${escapeHtml(line)}</div>`
    ),
    ...Array.from({ length: Math.max(0, minLines - workLines.length) }).map(
      () =>
        `<div style="border-bottom:1px dotted #94a3b8;height:14px;line-height:14px;">&nbsp;</div>`
    ),
  ].join('');

  const logoBlock = options.logoCid
    ? `<img src="cid:${escapeHtml(options.logoCid)}" alt="Dekhil Dental Lab" width="38" height="38" style="display:block;width:38px;height:38px;object-fit:contain;border:0;" />`
    : `<div style="width:36px;height:36px;border-radius:8px;background:#082a4e;color:#3bb0b5;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:800;line-height:36px;text-align:center;border:1.5px solid #00a6c7;">D</div>`;

  const attachmentsDetailHtml =
    data.attachments && data.attachments.length > 0
      ? `<div style="margin-top:6px;padding:5px 8px;background:#f4f9fb;border:1px solid #cce3ea;border-radius:6px;font-size:8px;line-height:1.35;color:#0f2744;">
          <strong style="color:#082a4e;">Pièces jointes incluses (${data.attachments.length}) :</strong>
          ${data.attachments
            .map((a) => escapeHtml(`${a.filename} (${a.sizeLabel})`))
            .join(' · ')}
        </div>`
      : '';

  const doctorSubLines = [
    data.clinicName ? escapeHtml(data.clinicName) : '',
    `Tél : ${escapeHtml(data.phone)}`,
    data.email ? escapeHtml(data.email) : '',
  ]
    .filter(Boolean)
    .join('<br/>');

  const safeOrderDate = escapeHtml(data.orderDate || formatFrenchDate());
  const safeOrderNumber = escapeHtml(data.orderNumber);
  const safePatient = escapeHtml(data.patientName?.trim() || '—');
  const safeShade = escapeHtml(data.shadeCode?.trim() || '—');
  const safeDelivery = data.deliveryDate?.trim()
    ? escapeHtml(data.deliveryDate.trim())
    : '&nbsp;';

  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Bon de commande ${safeOrderNumber} — Dekhil Dental Lab</title>
    <style>
      @page {
        size: 11cm 15cm;
        margin: 0;
      }
      @media print {
        html, body {
          width: 11cm !important;
          height: 15cm !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .ddl-email-wrap {
          padding: 0 !important;
          background: #ffffff !important;
        }
        .ddl-print-sheet {
          width: 11cm !important;
          min-height: 14.9cm !important;
          margin: 0 !important;
          border: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        .ddl-no-print {
          display: none !important;
        }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background:#e8f1f6;font-family:Arial,Helvetica,sans-serif;color:#082a4e;">
    <div class="ddl-email-wrap" style="padding:14px 8px;background:#e8f1f6;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" class="ddl-print-sheet" style="width:11cm;max-width:11cm;min-height:14.8cm;margin:0 auto;background:#ffffff;border:1.5px solid #b8d8e6;border-radius:10px;overflow:hidden;border-collapse:separate;box-shadow:0 6px 20px rgba(8,42,78,0.12);-webkit-print-color-adjust:exact;print-color-adjust:exact;">
        <tr>
          <td style="padding:0;vertical-align:top;background:#ffffff;">
            <!-- Top navy-to-teal accent bar -->
            <div style="height:6px;background:linear-gradient(90deg,#082a4e 0%,#008eb4 52%,#3bb0b5 100%);font-size:0;line-height:0;">&nbsp;</div>

            <!-- Header: Logo + Coordinates + Praticien Card -->
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f3fbfe;border-bottom:2px solid #00a6c7;">
              <tr>
                <td style="padding:9px 8px 9px 10px;vertical-align:top;width:60%;">
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                    <tr>
                      <td style="width:42px;vertical-align:middle;padding-right:6px;">
                        ${logoBlock}
                      </td>
                      <td style="vertical-align:middle;border-left:1.5px solid #082a4e;padding-left:7px;">
                        <div style="font-size:15px;font-weight:800;line-height:1.05;color:#082a4e;letter-spacing:0.3px;">DEKHIL</div>
                        <div style="font-size:12.5px;font-weight:800;line-height:1.05;color:#00a6c7;letter-spacing:0.4px;">DENTAL</div>
                        <div style="font-size:8.5px;font-weight:800;line-height:1.1;color:#082a4e;letter-spacing:2.2px;margin-top:1px;">— LAB —</div>
                      </td>
                    </tr>
                  </table>
                  <div style="margin-top:7px;font-size:7.6px;line-height:1.42;color:#082a4e;font-weight:600;">
                    <span style="color:#008eb4;font-weight:800;">●</span> ${escapeHtml(SLIP_LAB_COORDS.addressLine1)}, ${escapeHtml(SLIP_LAB_COORDS.addressLine2)}<br/>
                    <span style="color:#008eb4;font-weight:800;">●</span> Tél : ${escapeHtml(SLIP_LAB_COORDS.phone)}<br/>
                    <span style="color:#008eb4;font-weight:800;">●</span> ${escapeHtml(SLIP_LAB_COORDS.email)}
                  </div>
                </td>
                <td style="padding:7px 10px 9px 4px;vertical-align:top;width:40%;">
                  <div style="border:1.5px solid #082a4e;border-radius:10px;background:#ffffff;overflow:hidden;">
                    <div style="background:#082a4e;color:#ffffff;font-size:9px;font-weight:700;text-align:center;padding:3px 6px;letter-spacing:0.3px;">
                      Praticien
                    </div>
                    <div style="padding:6px 7px 5px 7px;min-height:48px;font-size:8.2px;line-height:1.3;color:#082a4e;">
                      <strong style="font-size:9px;color:#082a4e;display:block;margin-bottom:2px;">${escapeHtml(data.doctorName)}</strong>
                      <span style="color:#334e68;font-size:7.4px;">${doctorSubLines}</span>
                    </div>
                    <div style="border-top:1.5px solid #00a6c7;padding:3.5px 7px;font-size:8px;font-weight:700;color:#082a4e;background:#f7fcfe;">
                      Date : <span style="font-family:'Courier New',monospace;color:#007a99;">${safeOrderDate}</span>
                    </div>
                  </div>
                </td>
              </tr>
            </table>

            <!-- Main Content Area -->
            <div style="padding:9px 10px 6px 10px;">
              <!-- Order Number Pill -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:8px;">
                <tr>
                  <td style="border:1.5px solid #082a4e;border-radius:14px;background:#ffffff;padding:4.5px 10px;font-size:8.8px;color:#082a4e;font-weight:700;">
                    <span style="display:inline-block;background:#00a6c7;color:#ffffff;border-radius:4px;padding:1px 4px;margin-right:6px;font-size:8px;">&#10003;</span>
                    Numéro de la commande :
                    <span style="display:inline-block;min-width:155px;font-family:'Courier New',monospace;font-size:9.6px;color:#007a99;font-weight:700;margin-left:3px;border-bottom:1px dotted #082a4e;padding:0 4px;">&nbsp;</span>
                  </td>
                </tr>
              </table>

              <!-- Row 1: Informations patient (58%) + TEINTE (42%) side-by-side -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:8px;table-layout:fixed;">
                <tr>
                  <td style="width:58%;vertical-align:top;padding-right:5px;">
                    <div style="border:1.5px solid #082a4e;border-radius:10px;background:#ffffff;overflow:hidden;">
                      <div style="background:#082a4e;color:#ffffff;font-size:8.5px;font-weight:700;text-align:center;padding:3px 6px;">
                        Informations patient
                      </div>
                      <div style="padding:8px 9px 9px 9px;">
                        <div style="font-size:8.5px;font-weight:800;color:#082a4e;margin-bottom:3px;">NOM :</div>
                        <div style="border-bottom:1.2px dotted #082a4e;padding-bottom:2px;font-size:10px;font-weight:700;color:#0f2744;min-height:14px;word-break:break-word;">
                          ${safePatient}
                        </div>
                      </div>
                      <div style="height:4px;background:linear-gradient(90deg,#ffffff 0%,#3bb0b5 52%,#082a4e 100%);font-size:0;line-height:0;">&nbsp;</div>
                    </div>
                  </td>
                  <td style="width:42%;vertical-align:top;padding-left:3px;">
                    <div style="border:1.5px solid #082a4e;border-radius:10px;background:#ffffff;overflow:hidden;">
                      <div style="background:#082a4e;color:#ffffff;font-size:8.5px;font-weight:700;text-align:center;padding:3px 6px;">
                        Teinte
                      </div>
                      <div style="padding:7px 8px 6px 8px;">
                        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                          <tr>
                            <td style="vertical-align:bottom;">
                              <div style="font-size:8px;font-weight:800;color:#082a4e;margin-bottom:2px;white-space:nowrap;">TEINTE :</div>
                              <div style="border-bottom:1.2px dotted #082a4e;padding-bottom:2px;font-family:'Courier New',monospace;font-size:11.5px;font-weight:700;color:#007a99;min-height:14px;">
                                ${safeShade}
                              </div>
                            </td>
                            <td style="width:38px;vertical-align:bottom;text-align:right;white-space:nowrap;padding-left:4px;">
                              <span style="display:inline-block;width:9px;height:17px;border-radius:3px 3px 1px 1px;background:#f8f1df;border:1px solid #cbd5e1;vertical-align:bottom;"></span><span style="display:inline-block;width:9px;height:21px;border-radius:3px 3px 1px 1px;background:#ecd8b6;border:1px solid #b59f7e;vertical-align:bottom;margin-left:2px;"></span><span style="display:inline-block;width:9px;height:25px;border-radius:3px 3px 1px 1px;background:#dfb986;border:1px solid #a68558;vertical-align:bottom;margin-left:2px;"></span>
                            </td>
                          </tr>
                        </table>
                      </div>
                      <div style="height:4px;background:linear-gradient(90deg,#ffffff 0%,#3bb0b5 52%,#082a4e 100%);font-size:0;line-height:0;">&nbsp;</div>
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Row 2: Full-width Accurate FDI Dental Chart -->
              <div style="border:1.5px solid #00a6c7;border-radius:10px;background:#ffffff;padding:7px 6px 6px 6px;margin-bottom:9px;">
                <div style="text-align:center;margin-bottom:4px;">
                  <span style="display:inline-block;background:#d0f0f8;border:1px solid #85d7e8;color:#082a4e;font-size:7.8px;font-weight:800;padding:1.5px 12px;border-radius:10px;letter-spacing:0.6px;">
                    HAUT${fdi.isPrimary ? ' (LACTÉALE)' : ''}
                  </span>
                </div>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
                  <tr>
                    ${upperLeftRow}
                    <td style="width:4px;border-left:1.5px solid #00a6c7;font-size:0;">&nbsp;</td>
                    ${upperRightRow}
                  </tr>
                </table>

                <div style="height:1px;border-top:1.5px solid #082a4e;margin:6px 4px;font-size:0;line-height:0;">&nbsp;</div>

                <div style="text-align:center;margin-bottom:4px;">
                  <span style="display:inline-block;background:#d0f0f8;border:1px solid #85d7e8;color:#082a4e;font-size:7.8px;font-weight:800;padding:1.5px 12px;border-radius:10px;letter-spacing:0.6px;">
                    BAS${fdi.isPrimary ? ' (LACTÉALE)' : ''}
                  </span>
                </div>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
                  <tr>
                    ${lowerLeftRow}
                    <td style="width:4px;border-left:1.5px solid #00a6c7;font-size:0;">&nbsp;</td>
                    ${lowerRightRow}
                  </tr>
                </table>

                <div style="margin-top:5px;text-align:center;font-size:7.5px;color:#475569;">
                  <span style="display:inline-block;width:7px;height:7px;background:#082a4e;border:1px solid #00a6c7;border-radius:2px;vertical-align:middle;margin-right:3px;"></span>
                  <strong style="color:#082a4e;">${data.selectedTeeth.length > 0 ? `${data.selectedTeeth.length} dent(s) : ${escapeHtml(data.selectedTeeth.join(', '))}` : 'Aucune dent sélectionnée'}</strong>${(() => {
                    const groups = data.bridgeLinks ? computeBridgeGroups(data.selectedTeeth, data.bridgeLinks) : [];
                    if (groups.length === 0) return '';
                    return `<br/><span style="color:#1f8286;font-weight:700;">Bridge : ${escapeHtml(groups.map(formatBridgeSpan).join(' / '))}</span>`;
                  })()}
                </div>
              </div>

              <!-- Row 3: NATURE DES TRAVAUX full-width box -->
              <div style="border:1.5px solid #082a4e;border-radius:11px;background:#ffffff;overflow:hidden;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td style="width:16%;padding-left:8px;vertical-align:middle;">
                      <div style="height:1.5px;background:#00a6c7;font-size:0;line-height:0;">&nbsp;</div>
                    </td>
                    <td style="width:68%;padding:5px 4px 0 4px;text-align:center;">
                      <div style="display:inline-block;background:#082a4e;color:#ffffff;font-size:9.2px;font-weight:800;letter-spacing:0.6px;padding:3px 14px;border-radius:12px;">
                        NATURE DES TRAVAUX
                      </div>
                    </td>
                    <td style="width:16%;padding-right:8px;vertical-align:middle;">
                      <div style="height:1.5px;background:#00a6c7;font-size:0;line-height:0;">&nbsp;</div>
                    </td>
                  </tr>
                </table>
                <div style="padding:6px 10px 9px 10px;">
                  ${renderedWorkLines}
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:9px;">
                    <tr>
                      <td style="font-size:8.6px;font-weight:800;color:#082a4e;white-space:nowrap;width:118px;vertical-align:bottom;">
                        DATE DE LIVRAISON :
                      </td>
                      <td style="border-bottom:1.2px dotted #082a4e;font-family:'Courier New',monospace;font-size:9px;font-weight:700;color:#007a99;vertical-align:bottom;padding-left:4px;">
                        ${safeDelivery}
                      </td>
                    </tr>
                  </table>
                </div>
              </div>

              ${attachmentsDetailHtml}
            </div>

            <!-- Bottom Layered Footer -->
            <div style="margin-top:10px;background:#00a6c7;height:5px;font-size:0;line-height:0;">&nbsp;</div>
            <div style="background:#ffffff;height:2.5px;font-size:0;line-height:0;">&nbsp;</div>
            <div style="background:#082a4e;padding:6px 10px;text-align:center;color:#ffffff;font-size:7.4px;letter-spacing:0.3px;">
              DEKHIL DENTAL LAB · Hammam-Sousse · Format d’impression : 11 cm × 15 cm
            </div>
          </td>
        </tr>
      </table>

      <div class="ddl-no-print" style="max-width:11cm;margin:10px auto 0;text-align:center;font-size:11px;color:#4a5d70;line-height:1.4;">
        Cette fiche est calibrée pour une impression directe sur feuille <strong>11 cm × 15 cm</strong>.
      </div>
    </div>
  </body>
</html>`;
}

export interface SavedOrderLike {
  id: string;
  doctorName: string;
  clinicName?: string;
  patientName?: string;
  requestType: string;
  selectedTeeth: string[];
  shadeCode?: string;
  estimateSummary?: string;
  estimateTotalDisplay?: string;
  attachmentNames: string[];
  deliveryStatus: 'envoye' | 'manuel' | 'recu';
  createdAtMs: number;
}

export interface SavedOrderSlipContext {
  requestTypeLabel: string;
  phone?: string;
  email?: string;
  fallbackDoctorName?: string;
  fallbackClinicName?: string;
}

const ORDER_SLIP_CACHE_KEY = 'dekhil-dental-lab-order-slips-v1';
const ORDER_SLIP_CACHE_LIMIT = 25;

/**
 * Reconstructs a printable/previewable OrderSlipData from a saved Firestore order summary.
 */
export function buildOrderSlipFromSavedOrder(
  ord: SavedOrderLike,
  context: SavedOrderSlipContext
): OrderSlipData {
  const createdDate = new Date(ord.createdAtMs || Date.now());
  const attachments: OrderSlipAttachment[] = ord.attachmentNames.map((filename) => ({
    filename,
    sizeLabel: '',
    kind: /\.(stl|obj|ply|zip)$/i.test(filename) ? 'stl' : 'photo',
  }));

  const notesParts: string[] = [];
  if (ord.estimateSummary && ord.estimateSummary.trim()) {
    notesParts.push(ord.estimateSummary.trim());
  }
  if (ord.estimateTotalDisplay && ord.estimateTotalDisplay.trim()) {
    notesParts.push(`Total indicatif : ${ord.estimateTotalDisplay.trim()} DT`);
  }

  return {
    orderNumber: generateOrderNumber(createdDate, ord.id.slice(-4)),
    orderDate: formatFrenchDate(createdDate),
    requestTypeLabel: context.requestTypeLabel,
    doctorName: ord.doctorName || context.fallbackDoctorName || 'Praticien',
    clinicName: ord.clinicName || context.fallbackClinicName || undefined,
    phone: context.phone || '—',
    email: context.email || undefined,
    patientName: ord.patientName || undefined,
    shadeCode: ord.shadeCode || undefined,
    selectedTeeth: [...ord.selectedTeeth],
    attachments: attachments.length > 0 ? attachments : undefined,
    notes: notesParts.length > 0 ? notesParts.join('\n') : undefined,
  };
}

export function saveCachedOrderSlip(orderId: string, slip: OrderSlipData): void {
  if (typeof window === 'undefined' || !orderId) return;
  try {
    const raw = window.localStorage.getItem(ORDER_SLIP_CACHE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, OrderSlipData>) : {};
    const next: Record<string, OrderSlipData> = { [orderId]: slip };
    let count = 1;
    for (const [k, v] of Object.entries(parsed)) {
      if (k === orderId || count >= ORDER_SLIP_CACHE_LIMIT) continue;
      next[k] = v;
      count += 1;
    }
    window.localStorage.setItem(ORDER_SLIP_CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function readCachedOrderSlip(orderId: string): OrderSlipData | null {
  if (typeof window === 'undefined' || !orderId) return null;
  try {
    const raw = window.localStorage.getItem(ORDER_SLIP_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, OrderSlipData>;
    return parsed[orderId] ?? null;
  } catch {
    return null;
  }
}

export interface PreviewAnchorRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface PreviewPanelPosition {
  left: number;
  top: number;
  maxHeight: number;
}

/**
 * Positions the floating order-slip hover preview beside the hovered row
 * (preferring the left side on desktop, then right, then centered) while
 * keeping it strictly inside the viewport bounds.
 */
export function computeOrderPreviewPosition(
  anchor: PreviewAnchorRect,
  viewportWidth: number,
  viewportHeight: number,
  panelWidth = 400,
  estimatedPanelHeight = 600,
  margin = 12,
  gap = 12
): PreviewPanelPosition {
  const effectiveWidth = Math.min(panelWidth, Math.max(240, viewportWidth - margin * 2));
  const maxHeight = Math.max(220, viewportHeight - margin * 2);
  const clampedHeight = Math.min(estimatedPanelHeight, maxHeight);

  let left: number;
  if (anchor.left - gap - effectiveWidth >= margin) {
    left = anchor.left - gap - effectiveWidth;
  } else if (anchor.right + gap + effectiveWidth <= viewportWidth - margin) {
    left = anchor.right + gap;
  } else {
    left = Math.max(margin, Math.round((viewportWidth - effectiveWidth) / 2));
  }

  const desiredTop = anchor.top - 24;
  const maxTop = Math.max(margin, viewportHeight - margin - clampedHeight);
  const top = Math.min(Math.max(margin, desiredTop), maxTop);

  return { left, top, maxHeight };
}

