import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBridgeCalloutGeometry,
  computeBridgeGroups,
  getAdjacentSelectedPairs,
  makeBridgeKey,
  pruneBridgeLinks,
  resolveToothClick,
  toggleBridgeLink,
} from './dentalSelection';

const sortLex = (teeth: string[]) => [...teeth].sort();

test('resolveToothClick copies source designation onto unselected tooth when Ctrl is pressed', () => {
  const result = resolveToothClick({
    selectedTeeth: ['11'],
    restorations: { '11': 'zircone-couronne' },
    activeTooth: '11',
    clickedTooth: '21',
    ctrlPressed: true,
    sourceWorkId: 'zircone-couronne',
    sortTeeth: sortLex,
  });

  assert.equal(result.copied, true);
  assert.equal(result.copiedWorkId, 'zircone-couronne');
  assert.deepEqual(result.selectedTeeth, ['11', '21']);
  assert.equal(result.restorations['21'], 'zircone-couronne');
  assert.equal(result.activeTooth, '21');
});

test('resolveToothClick overwrites already-selected tooth instead of removing it when Ctrl is pressed', () => {
  const result = resolveToothClick({
    selectedTeeth: ['11', '21'],
    restorations: { '11': 'emax-couronne', '21': 'ccm-couronne' },
    activeTooth: '11',
    clickedTooth: '21',
    ctrlPressed: true,
    sourceWorkId: 'emax-couronne',
    sortTeeth: sortLex,
  });

  assert.equal(result.copied, true);
  assert.deepEqual(result.selectedTeeth, ['11', '21']);
  assert.equal(result.restorations['21'], 'emax-couronne');
  assert.equal(result.shouldRemove, undefined);
});

test('resolveToothClick falls back to normal toggle when Ctrl is pressed without a source designation', () => {
  const selectRes = resolveToothClick({
    selectedTeeth: [],
    restorations: {},
    activeTooth: null,
    clickedTooth: '11',
    ctrlPressed: true,
    sourceWorkId: undefined,
    sortTeeth: sortLex,
  });
  assert.equal(selectRes.copied, false);
  assert.equal(selectRes.shouldOpenEditor, true);
  assert.deepEqual(selectRes.selectedTeeth, ['11']);

  const removeRes = resolveToothClick({
    selectedTeeth: ['11'],
    restorations: {},
    activeTooth: '11',
    clickedTooth: '11',
    ctrlPressed: false,
    sourceWorkId: 'emax-couronne',
    sortTeeth: sortLex,
  });
  assert.equal(removeRes.copied, false);
  assert.equal(removeRes.shouldRemove, true);
});

test('makeBridgeKey orders adjacent arch pairs canonically and rejects non-adjacent teeth', () => {
  assert.equal(makeBridgeKey('14', '15'), '15-14');
  assert.equal(makeBridgeKey('15', '14'), '15-14');
  assert.equal(makeBridgeKey('11', '21'), '11-21');
  assert.equal(makeBridgeKey('21', '11'), '11-21');
  assert.equal(makeBridgeKey('31', '41'), '41-31');
  assert.equal(makeBridgeKey('51', '61'), '51-61');
  assert.equal(makeBridgeKey('14', '16'), null);
  assert.equal(makeBridgeKey('11', '41'), null);
});

test('getAdjacentSelectedPairs finds only adjacent selected pairs on the active dentition', () => {
  assert.deepEqual(getAdjacentSelectedPairs(['14', '16'], 'adulte'), []);
  assert.deepEqual(
    getAdjacentSelectedPairs(['14', '15', '16'], 'adulte').map((p) => p.key),
    ['16-15', '15-14']
  );
  assert.deepEqual(
    getAdjacentSelectedPairs(['11', '21', '41', '31'], 'adulte').map((p) => p.key),
    ['11-21', '41-31']
  );
  assert.deepEqual(
    getAdjacentSelectedPairs(['51', '61', '11', '21'], 'temporaire').map((p) => p.key),
    ['51-61']
  );
});

test('toggleBridgeLink, pruneBridgeLinks, and computeBridgeGroups maintain exocad bridge spans', () => {
  let links: string[] = [];
  links = toggleBridgeLink(links, '14', '15');
  assert.deepEqual(links, ['15-14']);
  links = toggleBridgeLink(links, '15', '16');
  assert.deepEqual(links, ['15-14', '16-15']);
  assert.deepEqual(computeBridgeGroups(['14', '15', '16'], links), [['16', '15', '14']]);

  // Adding an unrelated pair creates a second distinct bridge group
  links = toggleBridgeLink(links, '21', '22');
  assert.deepEqual(computeBridgeGroups(['14', '15', '16', '21', '22'], links), [
    ['16', '15', '14'],
    ['21', '22'],
  ]);

  // Toggling off 14-15 leaves 14 unitary while 16-15 stays a bridge
  links = toggleBridgeLink(links, '14', '15');
  assert.deepEqual(computeBridgeGroups(['14', '15', '16', '21', '22'], links), [
    ['16', '15'],
    ['21', '22'],
  ]);

  // Pruning drops links touching deselected teeth
  const pruned = pruneBridgeLinks(['16-15', '15-14', '21-22'], ['14', '16', '21', '22']);
  assert.deepEqual(pruned, ['21-22']);
});

test('computeBridgeCalloutGeometry places callout pill inside arch interior clear of center text', () => {
  const samples: Array<[number, number]> = [
    [280, 70],   // 11-21 upper anterior
    [161, 168],  // 16-15 upper posterior
    [143, 235],  // 18-17 near midline
    [280, 466],  // 41-31 lower anterior
    [400, 360],  // 35-36 lower right side
  ];

  for (const [mx, my] of samples) {
    const g = computeBridgeCalloutGeometry(mx, my);
    // Pill stays clear of center readout band (y: 252..288)
    assert.ok(
      g.pillY + g.pillHeight <= 246 || g.pillY >= 294,
      `Callout overlapped center readout for (${mx},${my}): pillY=${g.pillY}`
    );
    // Arrow tip points closer to connector than arrow start
    const distTip = Math.hypot(g.tipX - mx, g.tipY - my);
    const distStart = Math.hypot(g.startX - mx, g.startY - my);
    assert.ok(distTip < distStart, `Expected arrow tip closer to connector for (${mx},${my})`);
  }
});


