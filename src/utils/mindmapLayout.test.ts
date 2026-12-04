import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMindmapLayout,
  MINDMAP_CANVAS_HEIGHT,
  MINDMAP_CANVAS_WIDTH,
} from './mindmapLayout.ts';

test('computeMindmapLayout keeps all branches and subnodes inside SVG bounds with valid curved paths', () => {
  const layout = computeMindmapLayout({
    centerLabel: 'Persamaan Dasar Akuntansi',
    centerSummary: 'Ringkasan inti aset, liabilitas, dan ekuitas.',
    branches: Array.from({ length: 6 }, (_, idx) => ({
      id: `b-${idx + 1}`,
      title: `Cabang ${idx + 1}`,
      relationLabel: 'konsep',
      summary: `Ringkasan cabang ${idx + 1}`,
      subNodes: [
        { id: `s-${idx + 1}-1`, label: 'Sub A', detail: 'Detail A' },
        { id: `s-${idx + 1}-2`, label: 'Sub B', detail: 'Detail B' },
      ],
    })),
  });

  assert.equal(layout.branches.length, 6);
  for (const branch of layout.branches) {
    assert.ok(branch.x > 0 && branch.x < MINDMAP_CANVAS_WIDTH);
    assert.ok(branch.y > 0 && branch.y < MINDMAP_CANVAS_HEIGHT);
    assert.ok(branch.stemPath.startsWith('M ') && branch.stemPath.includes(' C '));

    for (const sub of branch.subNodes) {
      assert.ok(sub.x > 0 && sub.x < MINDMAP_CANVAS_WIDTH);
      assert.ok(sub.y > 0 && sub.y < MINDMAP_CANVAS_HEIGHT);
      assert.ok(sub.stemPath.startsWith('M ') && sub.stemPath.includes(' C '));
    }
  }
});

test('computeMindmapLayout guarantees zero bounding-box collisions across 5 branches with 3 subnodes each', () => {
  const layout = computeMindmapLayout({
    centerLabel: 'Kehidupan di Dalam Sel',
    centerSummary: 'Sel bekerja seperti kota pintar terpadu.',
    branches: Array.from({ length: 5 }, (_, idx) => ({
      id: `b-${idx + 1}`,
      title: `Cabang ${idx + 1}`,
      relationLabel: 'peran',
      summary: `Ringkasan cabang ${idx + 1}`,
      subNodes: [
        { id: `s-${idx + 1}-1`, label: 'Sub Pertama', detail: 'Detail 1' },
        { id: `s-${idx + 1}-2`, label: 'Sub Kedua', detail: 'Detail 2' },
        { id: `s-${idx + 1}-3`, label: 'Sub Ketiga', detail: 'Detail 3' },
      ],
    })),
  });

  const boxes = [
    { x: layout.centerX, y: layout.centerY, hw: 108, hh: 40, name: 'center' },
    ...layout.branches.flatMap((b) => [
      { x: b.x, y: b.y, hw: 94, hh: 28, name: b.id },
      ...b.subNodes.map((s) => ({ x: s.x, y: s.y, hw: 74, hh: 19, name: s.id })),
    ]),
  ];

  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      const overlapX = a.hw + b.hw - Math.abs(b.x - a.x);
      const overlapY = a.hh + b.hh - Math.abs(b.y - a.y);
      assert.ok(
        !(overlapX > 0 && overlapY > 0),
        `Unexpected overlap between ${a.name} and ${b.name}`
      );
    }
  }
});
