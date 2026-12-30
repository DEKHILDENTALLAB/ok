import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderSlipEmailHtml,
  buildOrderSlipFromSavedOrder,
  buildOrderSlipWorkLines,
  computeOrderPreviewPosition,
  formatFrenchDate,
  formatIsoDate,
  formatIsoDateToFrench,
  generateOrderNumber,
  getFdiChartRows,
  isDeliveryDateBeforeOrderDate,
  type OrderSlipData,
} from './orderSlip';

test('formatFrenchDate formats DD/MM/YYYY accurately', () => {
  const sample = new Date(2026, 11, 5, 9, 15, 0);
  assert.equal(formatFrenchDate(sample), '05/12/2026');
});

test('formatIsoDateToFrench converts YYYY-MM-DD and preserves DD/MM/YYYY', () => {
  assert.equal(formatIsoDateToFrench('2027-01-15'), '15/01/2027');
  assert.equal(formatIsoDateToFrench('15/01/2027'), '15/01/2027');
  assert.equal(formatIsoDateToFrench(''), '');
  assert.equal(formatIsoDateToFrench('invalid'), '');
});

test('isDeliveryDateBeforeOrderDate rejects past dates and allows today or future dates', () => {
  const orderDay = new Date(2026, 11, 30, 12, 0, 0);
  assert.equal(formatIsoDate(orderDay), '2026-12-30');
  assert.equal(isDeliveryDateBeforeOrderDate('2026-12-29', orderDay), true);
  assert.equal(isDeliveryDateBeforeOrderDate('29/12/2026', orderDay), true);
  assert.equal(isDeliveryDateBeforeOrderDate('2026-12-30', orderDay), false);
  assert.equal(isDeliveryDateBeforeOrderDate('30/12/2026', orderDay), false);
  assert.equal(isDeliveryDateBeforeOrderDate('2027-01-15', orderDay), false);
  assert.equal(isDeliveryDateBeforeOrderDate('', orderDay), false);
});

test('generateOrderNumber builds DDL-YYMMDD-XXXX format', () => {
  const sample = new Date(2026, 11, 30, 14, 22, 10);
  const withSeed = generateOrderNumber(sample, 'ab12');
  assert.equal(withSeed, 'DDL-261230-AB12');

  const auto = generateOrderNumber(sample);
  assert.match(auto, /^DDL-261230-[A-Z0-9]{4}$/);
});

test('getFdiChartRows uses accurate adult FDI numbering by default', () => {
  const rows = getFdiChartRows(['11', '21']);
  assert.equal(rows.isPrimary, false);
  assert.deepEqual(rows.upperRight, ['18', '17', '16', '15', '14', '13', '12', '11']);
  assert.deepEqual(rows.upperLeft, ['21', '22', '23', '24', '25', '26', '27', '28']);
  assert.deepEqual(rows.lowerRight, ['48', '47', '46', '45', '44', '43', '42', '41']);
  assert.deepEqual(rows.lowerLeft, ['31', '32', '33', '34', '35', '36', '37', '38']);
});

test('getFdiChartRows switches to primary FDI when lactéale teeth are selected', () => {
  const rows = getFdiChartRows(['51', '62']);
  assert.equal(rows.isPrimary, true);
  assert.deepEqual(rows.upperRight, ['55', '54', '53', '52', '51']);
  assert.deepEqual(rows.lowerLeft, ['71', '72', '73', '74', '75']);
});

test('buildOrderSlipWorkLines groups identical restorations and appends estimate and notes', () => {
  const data: OrderSlipData = {
    orderNumber: 'DDL-261230-TEST',
    orderDate: '30/12/2026',
    requestTypeLabel: 'Demande de devis',
    doctorName: 'Dr. Ben Ali',
    phone: '52045055',
    selectedTeeth: ['11', '21'],
    restorations: [
      { tooth: '11', name: 'Couronne en zircone stratifiée' },
      { tooth: '21', name: 'Couronne en zircone stratifiée' },
    ],
    estimateItems: [
      { name: 'Couronne en zircone stratifiée', quantity: 2, subtotalFormatted: '360,000' },
    ],
    estimateTotalFormatted: '360,000',
    notes: 'Bords fins.\nContact occlusal léger.',
  };

  const lines = buildOrderSlipWorkLines(data);
  assert.ok(lines.includes('Objet : Demande de devis'));
  assert.ok(lines.includes('Couronne en zircone stratifiée (dents 11, 21)'));
  assert.ok(lines.includes('2x Couronne en zircone stratifiée — 360,000 DT'));
  assert.ok(lines.includes('Total indicatif : 360,000 DT'));
  assert.ok(lines.includes('Bords fins.'));
  assert.ok(lines.includes('Contact occlusal léger.'));
});

test('buildOrderSlipEmailHtml outputs 11cm x 15cm print rules, corrected spelling, and escapes HTML', () => {
  const data: OrderSlipData = {
    orderNumber: 'DDL-261230-99AA',
    orderDate: '30/12/2026',
    requestTypeLabel: 'Demande de devis',
    doctorName: 'Dr. <Script> Test',
    patientName: 'Sami Ben & Co',
    shadeCode: 'A2',
    phone: '52 045 055',
    selectedTeeth: ['11', '14', '21'],
    restorations: [{ tooth: '14', name: 'Couronne E-MAX CAD' }],
  };

  const html = buildOrderSlipEmailHtml(data, { logoCid: 'dekhil-logo' });
  assert.match(html, /size:\s*11cm\s+15cm/);
  assert.match(html, /width:11cm/);
  assert.match(html, /NATURE DES TRAVAUX/);
  assert.doesNotMatch(html, /TRAVEAUX/);
  assert.match(html, /2 Rue Amman, Hammam-Sousse/);
  assert.match(html, /DDL-261230-99AA/);
  assert.match(html, /Numéro de la commande :\s*<span[^>]*>&nbsp;<\/span>/);
  assert.match(html, /cid:dekhil-logo/);
  assert.match(html, /Dr\. &lt;Script&gt; Test/);
  assert.match(html, /Sami Ben &amp; Co/);
  assert.doesNotMatch(html, /<Script>/);
  assert.match(html, /14/);
  assert.match(html, /DATE DE LIVRAISON/);

  const withDelivery = buildOrderSlipEmailHtml(
    { ...data, deliveryDate: '15/01/2027' },
    { logoCid: 'dekhil-logo' }
  );
  assert.match(withDelivery, /DATE DE LIVRAISON :[\s\S]*15\/01\/2027/);
});

test('buildOrderSlipWorkLines and email HTML include bridge spans when bridgeLinks are provided', () => {
  const data: OrderSlipData = {
    orderNumber: 'DDL-261230-BRDG',
    orderDate: '30/12/2026',
    requestTypeLabel: 'Demande de devis',
    doctorName: 'Dr. Test',
    phone: '52045055',
    selectedTeeth: ['14', '15', '16'],
    bridgeLinks: ['16-15', '15-14'],
    restorations: [
      { tooth: '14', name: 'Couronne Full Zircone' },
      { tooth: '15', name: 'Couronne Full Zircone' },
      { tooth: '16', name: 'Couronne Full Zircone' },
    ],
  };

  const lines = buildOrderSlipWorkLines(data);
  assert.ok(lines.includes('Bridge : 16–15–14 (3 éléments)'));

  const html = buildOrderSlipEmailHtml(data);
  assert.match(html, /Bridge : 16–15–14/);
});

test('buildOrderSlipFromSavedOrder maps Firestore summary fields into OrderSlipData', () => {
  const slip = buildOrderSlipFromSavedOrder(
    {
      id: 'ord_123456_ab12',
      doctorName: 'Dr. Amine',
      clinicName: 'Cabinet Sousse',
      patientName: 'Ines K.',
      requestType: 'devis',
      selectedTeeth: ['16', '15'],
      shadeCode: 'A2',
      estimateSummary: '2x Couronne full zircone',
      estimateTotalDisplay: '240,000',
      attachmentNames: ['scan_sup.stl', 'teinte.jpg'],
      deliveryStatus: 'envoye',
      createdAtMs: new Date(2026, 11, 30, 10, 0, 0).getTime(),
    },
    {
      requestTypeLabel: 'Demande de devis',
      phone: '22 111 333',
      email: 'dr@cabinet.tn',
    }
  );

  assert.equal(slip.orderDate, '30/12/2026');
  assert.equal(slip.doctorName, 'Dr. Amine');
  assert.equal(slip.clinicName, 'Cabinet Sousse');
  assert.equal(slip.patientName, 'Ines K.');
  assert.equal(slip.shadeCode, 'A2');
  assert.equal(slip.phone, '22 111 333');
  assert.equal(slip.email, 'dr@cabinet.tn');
  assert.deepEqual(slip.selectedTeeth, ['16', '15']);
  assert.equal(slip.attachments?.length, 2);
  assert.equal(slip.attachments?.[0].kind, 'stl');
  assert.equal(slip.attachments?.[1].kind, 'photo');
  assert.match(slip.notes || '', /2x Couronne full zircone/);
  assert.match(slip.notes || '', /240,000 DT/);
});

test('computeOrderPreviewPosition keeps popover inside viewport on wide and narrow screens', () => {
  // Desktop row on the right -> opens cleanly to its left
  const leftPos = computeOrderPreviewPosition(
    { top: 300, bottom: 360, left: 720, right: 1260 },
    1440,
    900,
    400,
    580
  );
  assert.equal(leftPos.left, 720 - 12 - 400);
  assert.ok(leftPos.top >= 12 && leftPos.top + 580 <= 900 - 12);

  // Row near left edge with room on right -> opens cleanly to its right
  const rightPos = computeOrderPreviewPosition(
    { top: 100, bottom: 160, left: 40, right: 420 },
    1440,
    900,
    400,
    580
  );
  assert.equal(rightPos.left, 420 + 12);

  // Narrow viewport -> centered horizontally and clamped vertically
  const mobilePos = computeOrderPreviewPosition(
    { top: 700, bottom: 760, left: 16, right: 374 },
    390,
    844,
    400,
    580
  );
  assert.equal(mobilePos.left, 12);
  assert.ok(mobilePos.top >= 12);
  assert.ok(mobilePos.maxHeight <= 820);
});


