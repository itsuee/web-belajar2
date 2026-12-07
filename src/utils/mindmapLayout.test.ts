import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRANCH_HALF_H,
  BRANCH_HALF_W,
  computeMindmapLayout,
  MINDMAP_CANVAS_WIDTH,
  ROOT_HALF_H,
  ROOT_HALF_W,
  SUB_HALF_H,
  SUB_HALF_W,
} from './mindmapLayout.ts';

test('computeMindmapLayout keeps all top-to-bottom nodes inside SVG bounds with orthogonal elbow paths and max 3-4 nodes per row', () => {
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
  const rowCounts = new Map<number, number>();

  for (const branch of layout.branches) {
    assert.ok(branch.x - BRANCH_HALF_W >= 0 && branch.x + BRANCH_HALF_W <= MINDMAP_CANVAS_WIDTH);
    assert.ok(branch.y > layout.centerY);
    assert.ok(branch.y + BRANCH_HALF_H < layout.height);
    assert.ok(
      branch.stemPath.startsWith('M ') &&
        (branch.stemPath.includes(' Q ') || branch.stemPath.includes(' V '))
    );

    rowCounts.set(branch.rowIndex, (rowCounts.get(branch.rowIndex) ?? 0) + 1);

    for (const sub of branch.subNodes) {
      assert.ok(sub.x - SUB_HALF_W >= 0 && sub.x + SUB_HALF_W <= MINDMAP_CANVAS_WIDTH);
      assert.ok(sub.y > branch.y);
      assert.ok(sub.y + SUB_HALF_H < layout.height);
      assert.ok(sub.stemPath.startsWith('M ') && sub.stemPath.includes(' Q '));
    }
  }

  for (const [, count] of rowCounts) {
    assert.ok(count <= 4, `Row has ${count} branches, expected <= 4`);
  }
});

test('computeMindmapLayout guarantees zero bounding-box collisions and supports collapsing branches', () => {
  const data = {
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
  };

  const expanded = computeMindmapLayout(data);
  const boxes = [
    { x: expanded.centerX, y: expanded.centerY, hw: ROOT_HALF_W, hh: ROOT_HALF_H, name: 'center' },
    ...expanded.branches.flatMap((b) => [
      { x: b.x, y: b.y, hw: BRANCH_HALF_W, hh: BRANCH_HALF_H, name: b.id },
      ...b.subNodes.map((s) => ({ x: s.x, y: s.y, hw: SUB_HALF_W, hh: SUB_HALF_H, name: s.id })),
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

  const collapsed = computeMindmapLayout(data, { collapsedBranchIds: ['b-1', 'b-4'] });
  const b1 = collapsed.branches.find((b) => b.id === 'b-1');
  const b2 = collapsed.branches.find((b) => b.id === 'b-2');
  assert.ok(b1 && b1.isCollapsed && b1.subNodes.length === 0 && b1.totalSubNodeCount === 3);
  assert.ok(b2 && !b2.isCollapsed && b2.subNodes.length === 3);
});
