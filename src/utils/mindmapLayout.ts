import type { MindmapData } from '../types/study.ts';

export const MINDMAP_CANVAS_WIDTH = 1120;
export const MINDMAP_MIN_HEIGHT = 480;
export const MINDMAP_CENTER_X = MINDMAP_CANVAS_WIDTH / 2;
export const MINDMAP_CENTER_Y = 66;

export const ROOT_HALF_W = 136;
export const ROOT_HALF_H = 38;
export const BRANCH_HALF_W = 108;
export const BRANCH_HALF_H = 34;
export const SUB_HALF_W = 94;
export const SUB_HALF_H = 24;

export interface PositionedSubNode {
  id: string;
  label: string;
  detail: string;
  x: number;
  y: number;
  branchId: string;
  stemPath: string;
}

export interface PositionedBranch {
  id: string;
  index: number;
  rowIndex: number;
  title: string;
  relationLabel: string;
  summary: string;
  x: number;
  y: number;
  totalSubNodeCount: number;
  isCollapsed: boolean;
  stemPath: string;
  subNodes: PositionedSubNode[];
}

export interface MindmapLayoutResult {
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  centerLabel: string;
  centerSummary: string;
  branches: PositionedBranch[];
}

/**
 * Generates a crisp 90-degree rounded orthogonal elbow connector from top (x1, y1)
 * down to a horizontal bus bar at busY, across to x2, and down into (x2, y2).
 */
export function buildTopDownElbowPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  busY: number,
  cornerRadius = 12
): string {
  const sx = Math.round(x1);
  const sy = Math.round(y1);
  const tx = Math.round(x2);
  const ty = Math.round(y2);
  const by = Math.round(busY);

  if (Math.abs(tx - sx) <= 2) {
    return `M ${sx} ${sy} V ${ty}`;
  }

  const dx = tx - sx;
  const dirX = Math.sign(dx);
  const r = Math.max(
    4,
    Math.min(
      cornerRadius,
      Math.floor(Math.abs(dx) / 2),
      Math.max(4, Math.floor(Math.abs(by - sy) * 0.6)),
      Math.max(4, Math.floor(Math.abs(ty - by) * 0.6))
    )
  );

  return [
    `M ${sx} ${sy}`,
    `V ${by - r}`,
    `Q ${sx} ${by} ${sx + dirX * r} ${by}`,
    `H ${tx - dirX * r}`,
    `Q ${tx} ${by} ${tx} ${by + r}`,
    `V ${ty}`,
  ].join(' ');
}

/**
 * Generates a crisp 90-degree rounded orthogonal L-shaped elbow from a vertical
 * spine at (spineX, startY) down and rightward into the left edge of a sub-concept card.
 */
export function buildSubTreeElbowPath(
  spineX: number,
  startY: number,
  targetLeftX: number,
  targetY: number,
  cornerRadius = 10
): string {
  const sx = Math.round(spineX);
  const sy = Math.round(startY);
  const tx = Math.round(targetLeftX);
  const ty = Math.round(targetY);
  const r = Math.max(
    4,
    Math.min(cornerRadius, Math.floor(Math.abs(tx - sx) / 2), Math.floor(Math.abs(ty - sy) / 2))
  );

  return [
    `M ${sx} ${sy}`,
    `V ${ty - r}`,
    `Q ${sx} ${ty} ${sx + r} ${ty}`,
    `H ${tx}`,
  ].join(' ');
}

/**
 * Multi-tier Top-to-Bottom elbow for Tier 2 branches routed cleanly through a clear vertical gutter
 * so lines never cross through Tier 1 branch/subnode cards.
 */
function buildTier2GutterElbowPath(
  rootX: number,
  rootBottomY: number,
  busY1: number,
  gutterX: number,
  busY2: number,
  targetX: number,
  targetTopY: number,
  r = 12
): string {
  const rx = Math.round(rootX);
  const ry = Math.round(rootBottomY);
  const b1 = Math.round(busY1);
  const gx = Math.round(gutterX);
  const b2 = Math.round(busY2);
  const tx = Math.round(targetX);
  const ty = Math.round(targetTopY);

  const dirToGutter = Math.sign(gx - rx) || -1;
  const dirFromGutter = Math.sign(tx - gx);

  const parts: string[] = [
    `M ${rx} ${ry}`,
    `V ${b1 - r}`,
    `Q ${rx} ${b1} ${rx + dirToGutter * r} ${b1}`,
    `H ${gx - dirToGutter * r}`,
    `Q ${gx} ${b1} ${gx} ${b1 + r}`,
    `V ${b2 - r}`,
  ];

  if (Math.abs(tx - gx) <= r * 2) {
    parts.push(`L ${tx} ${b2}`);
    parts.push(`V ${ty}`);
  } else {
    parts.push(`Q ${gx} ${b2} ${gx + dirFromGutter * r} ${b2}`);
    parts.push(`H ${tx - dirFromGutter * r}`);
    parts.push(`Q ${tx} ${b2} ${tx} ${b2 + r}`);
    parts.push(`V ${ty}`);
  }

  return parts.join(' ');
}

function getRowColumnXs(rowCount: number): number[] {
  if (rowCount <= 1) return [MINDMAP_CENTER_X];
  if (rowCount === 2) return [360, 760];
  if (rowCount === 3) return [210, 560, 910];
  return [154, 424, 696, 966];
}

export function computeMindmapLayout(
  data: MindmapData,
  options: { collapsedBranchIds?: string[] } = {}
): MindmapLayoutResult {
  const collapsedSet = new Set(options.collapsedBranchIds ?? []);
  const branches = data.branches ?? [];
  const count = branches.length;

  // Enforce max 3–4 nodes per horizontal row
  const maxPerRow = count === 4 ? 4 : 3;
  const rows: Array<typeof branches> = [];
  for (let i = 0; i < branches.length; i += maxPerRow) {
    rows.push(branches.slice(i, i + maxPerRow));
  }

  const rootTopY = MINDMAP_CENTER_Y;
  const rootBottomY = rootTopY + ROOT_HALF_H;
  const busY1 = rootBottomY + 28;
  const firstRowBranchY = busY1 + 30 + BRANCH_HALF_H;

  let currentRowY = firstRowBranchY;
  let maxBottomY = rootBottomY + 80;
  let globalBranchIndex = 0;

  const positionedBranches: PositionedBranch[] = [];

  for (let rowIdx = 0; rowIdx < rows.length; rowIdx += 1) {
    const rowBranches = rows[rowIdx];
    const colXs = getRowColumnXs(rowBranches.length);
    const busYForRow = rowIdx === 0 ? busY1 : currentRowY - BRANCH_HALF_H - 28;

    let rowMaxBottom = currentRowY + BRANCH_HALF_H;

    rowBranches.forEach((branch, colIdx) => {
      const bx = colXs[colIdx] ?? MINDMAP_CENTER_X;
      const by = currentRowY;
      const isCollapsed = collapsedSet.has(branch.id);
      const allSubs = branch.subNodes ?? [];
      const visibleSubs = isCollapsed ? [] : allSubs;

      // Sub-nodes branch off a crisp left-inset tree spine inside this column
      const spineX = bx - BRANCH_HALF_W + 18;
      const subCenterX = bx + 12;
      const subLeftEdgeX = subCenterX - SUB_HALF_W;
      const subStartY = by + BRANCH_HALF_H;
      const subStepGap = 62;

      const positionedSubs: PositionedSubNode[] = visibleSubs.map((sub, subIdx) => {
        const sy = subStartY + 34 + subIdx * subStepGap;
        const prevAnchorY =
          subIdx === 0 ? subStartY : subStartY + 34 + (subIdx - 1) * subStepGap;

        return {
          id: sub.id,
          label: sub.label,
          detail: sub.detail,
          x: subCenterX,
          y: sy,
          branchId: branch.id,
          stemPath: buildSubTreeElbowPath(spineX, prevAnchorY, subLeftEdgeX, sy, 10),
        };
      });

      const branchBottom =
        positionedSubs.length > 0
          ? positionedSubs[positionedSubs.length - 1].y + SUB_HALF_H
          : by + BRANCH_HALF_H;
      rowMaxBottom = Math.max(rowMaxBottom, branchBottom);

      const stemPath =
        rowIdx === 0
          ? buildTopDownElbowPath(
              MINDMAP_CENTER_X,
              rootBottomY,
              bx,
              by - BRANCH_HALF_H,
              busY1,
              12
            )
          : buildTier2GutterElbowPath(
              MINDMAP_CENTER_X,
              rootBottomY,
              busY1,
              385,
              busYForRow,
              bx,
              by - BRANCH_HALF_H,
              12
            );

      positionedBranches.push({
        id: branch.id,
        index: globalBranchIndex,
        rowIndex: rowIdx,
        title: branch.title,
        relationLabel: branch.relationLabel,
        summary: branch.summary,
        x: bx,
        y: by,
        totalSubNodeCount: allSubs.length,
        isCollapsed,
        stemPath,
        subNodes: positionedSubs,
      });

      globalBranchIndex += 1;
    });

    maxBottomY = Math.max(maxBottomY, rowMaxBottom);
    currentRowY = rowMaxBottom + 86 + BRANCH_HALF_H;
  }

  const canvasHeight = Math.max(MINDMAP_MIN_HEIGHT, Math.round(maxBottomY + 42));

  return {
    width: MINDMAP_CANVAS_WIDTH,
    height: canvasHeight,
    centerX: MINDMAP_CENTER_X,
    centerY: rootTopY,
    centerLabel: data.centerLabel,
    centerSummary: data.centerSummary,
    branches: positionedBranches,
  };
}
