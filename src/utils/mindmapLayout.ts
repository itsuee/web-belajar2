import type { MindmapData } from '../types/study.ts';

export const MINDMAP_CANVAS_WIDTH = 1080;
export const MINDMAP_CANVAS_HEIGHT = 760;
export const MINDMAP_CENTER_X = 540;
export const MINDMAP_CENTER_Y = 380;

const CENTER_HALF_W = 114;
const CENTER_HALF_H = 46;
const BRANCH_HALF_W = 98;
const BRANCH_HALF_H = 32;
const SUB_HALF_W = 78;
const SUB_HALF_H = 22;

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
  title: string;
  relationLabel: string;
  summary: string;
  x: number;
  y: number;
  angleRad: number;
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

interface BoxBody {
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  hw: number;
  hh: number;
  fixed?: boolean;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function buildOrganicCurvePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bendSign = 1
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;
  const curve = Math.min(24, dist * 0.12) * bendSign;

  const cx1 = Math.round(x1 + dx * 0.36 + nx * curve);
  const cy1 = Math.round(y1 + dy * 0.36 + ny * curve);
  const cx2 = Math.round(x1 + dx * 0.72 - nx * (curve * 0.45));
  const cy2 = Math.round(y1 + dy * 0.72 - ny * (curve * 0.45));

  return `M ${Math.round(x1)} ${Math.round(y1)} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${Math.round(
    x2
  )} ${Math.round(y2)}`;
}

function relaxNonOverlappingBoxes(bodies: BoxBody[], iterations = 48): void {
  const marginX = 14;
  const marginY = 12;

  for (let step = 0; step < iterations; step += 1) {
    // Gentle spring toward ideal orbital anchor (for non-fixed nodes)
    for (const b of bodies) {
      if (b.fixed) continue;
      b.x += (b.anchorX - b.x) * 0.08;
      b.y += (b.anchorY - b.y) * 0.08;
    }

    // Separate any overlapping bounding boxes along minimum penetration axis
    for (let i = 0; i < bodies.length; i += 1) {
      for (let j = i + 1; j < bodies.length; j += 1) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const reqX = a.hw + b.hw + marginX;
        const reqY = a.hh + b.hh + marginY;
        const overlapX = reqX - Math.abs(dx);
        const overlapY = reqY - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          if (overlapX < overlapY) {
            const sign = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx);
            const push = overlapX + 1;
            if (a.fixed && !b.fixed) {
              b.x += sign * push;
            } else if (!a.fixed && b.fixed) {
              a.x -= sign * push;
            } else if (!a.fixed && !b.fixed) {
              a.x -= sign * push * 0.5;
              b.x += sign * push * 0.5;
            }
          } else {
            const sign = dy === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dy);
            const push = overlapY + 1;
            if (a.fixed && !b.fixed) {
              b.y += sign * push;
            } else if (!a.fixed && b.fixed) {
              a.y -= sign * push;
            } else if (!a.fixed && !b.fixed) {
              a.y -= sign * push * 0.5;
              b.y += sign * push * 0.5;
            }
          }
        }
      }
    }

    // Clamp every movable node safely inside the SVG viewport
    for (const b of bodies) {
      if (b.fixed) continue;
      b.x = clamp(b.x, b.hw + 16, MINDMAP_CANVAS_WIDTH - b.hw - 16);
      b.y = clamp(b.y, b.hh + 16, MINDMAP_CANVAS_HEIGHT - b.hh - 16);
    }
  }
}

export function computeMindmapLayout(data: MindmapData): MindmapLayoutResult {
  const branches = data.branches ?? [];
  const count = branches.length;
  const startAngle = -Math.PI / 2;

  const bodies: BoxBody[] = [
    {
      x: MINDMAP_CENTER_X,
      y: MINDMAP_CENTER_Y,
      anchorX: MINDMAP_CENTER_X,
      anchorY: MINDMAP_CENTER_Y,
      hw: CENTER_HALF_W,
      hh: CENTER_HALF_H,
      fixed: true,
    },
  ];

  const branchDrafts = branches.map((branch, idx) => {
    const angle = startAngle + (idx / Math.max(1, count)) * Math.PI * 2;
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const radiusX = count <= 4 ? 265 : 275;
    const radiusY = count <= 4 ? 175 : 185;

    const bx = clamp(
      MINDMAP_CENTER_X + ux * radiusX,
      BRANCH_HALF_W + 40,
      MINDMAP_CANVAS_WIDTH - BRANCH_HALF_W - 40
    );
    const by = clamp(
      MINDMAP_CENTER_Y + uy * radiusY,
      BRANCH_HALF_H + 85,
      MINDMAP_CANVAS_HEIGHT - BRANCH_HALF_H - 85
    );

    const branchBody: BoxBody = {
      x: bx,
      y: by,
      anchorX: bx,
      anchorY: by,
      hw: BRANCH_HALF_W,
      hh: BRANCH_HALF_H,
    };
    bodies.push(branchBody);

    // Tangential unit vector for spreading sub-nodes cleanly along an arc outside the branch
    const tx = -uy;
    const ty = ux;
    const subList = branch.subNodes ?? [];
    const subCount = subList.length;

    const subBodies = subList.map((sub, subIdx) => {
      const spreadIndex = subCount <= 1 ? 0 : subIdx - (subCount - 1) / 2;
      // Push outward radially, and fan wider when aligned near top/bottom vertical axis
      const outX = Math.abs(ux) < 0.35 ? 112 : 175;
      const outY = Math.abs(uy) < 0.35 ? 92 : 108;
      const tangentialSpacing = Math.abs(ux) < 0.35 ? 168 : 96;

      const sx = clamp(
        bx + ux * outX + tx * spreadIndex * tangentialSpacing,
        SUB_HALF_W + 16,
        MINDMAP_CANVAS_WIDTH - SUB_HALF_W - 16
      );
      const sy = clamp(
        by + uy * outY + ty * spreadIndex * tangentialSpacing,
        SUB_HALF_H + 16,
        MINDMAP_CANVAS_HEIGHT - SUB_HALF_H - 16
      );

      const subBody: BoxBody = {
        x: sx,
        y: sy,
        anchorX: sx,
        anchorY: sy,
        hw: SUB_HALF_W,
        hh: SUB_HALF_H,
      };
      bodies.push(subBody);
      return { sub, subBody };
    });

    return { branch, idx, angle, branchBody, subBodies };
  });

  relaxNonOverlappingBoxes(bodies, 56);

  const positionedBranches: PositionedBranch[] = branchDrafts.map(
    ({ branch, idx, angle, branchBody, subBodies }) => {
      const bx = Math.round(branchBody.x);
      const by = Math.round(branchBody.y);

      const positionedSubs: PositionedSubNode[] = subBodies.map(
        ({ sub, subBody }, subIdx) => {
          const sx = Math.round(subBody.x);
          const sy = Math.round(subBody.y);
          return {
            id: sub.id,
            label: sub.label,
            detail: sub.detail,
            x: sx,
            y: sy,
            branchId: branch.id,
            stemPath: buildOrganicCurvePath(
              bx,
              by,
              sx,
              sy,
              subIdx % 2 === 0 ? 1 : -1
            ),
          };
        }
      );

      return {
        id: branch.id,
        index: idx,
        title: branch.title,
        relationLabel: branch.relationLabel,
        summary: branch.summary,
        x: bx,
        y: by,
        angleRad: angle,
        stemPath: buildOrganicCurvePath(
          MINDMAP_CENTER_X,
          MINDMAP_CENTER_Y,
          bx,
          by,
          idx % 2 === 0 ? 1 : -1
        ),
        subNodes: positionedSubs,
      };
    }
  );

  return {
    width: MINDMAP_CANVAS_WIDTH,
    height: MINDMAP_CANVAS_HEIGHT,
    centerX: MINDMAP_CENTER_X,
    centerY: MINDMAP_CENTER_Y,
    centerLabel: data.centerLabel,
    centerSummary: data.centerSummary,
    branches: positionedBranches,
  };
}
