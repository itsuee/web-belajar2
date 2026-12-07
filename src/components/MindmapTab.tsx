import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Compass,
  Maximize2,
  Minus,
  Plus,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { MindmapData } from '../types/study';
import {
  BRANCH_HALF_H,
  BRANCH_HALF_W,
  computeMindmapLayout,
  ROOT_HALF_H,
  ROOT_HALF_W,
  SUB_HALF_H,
  SUB_HALF_W,
} from '../utils/mindmapLayout';
import { stripMathForPlainSvg } from '../utils/mathFormat';
import { MathText } from './MathText';

interface MindmapTabProps {
  mindmap: MindmapData;
  lessonTitle: string;
}

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function MindmapTab({ mindmap, lessonTitle }: MindmapTabProps) {
  const [selectedId, setSelectedId] = useState<string>('center');
  const [collapsedBranchIds, setCollapsedBranchIds] = useState<string[]>([]);
  const [zoomScale, setZoomScale] = useState<number>(1);

  useEffect(() => {
    setSelectedId('center');
    setCollapsedBranchIds([]);
    setZoomScale(1);
  }, [mindmap.centerLabel, lessonTitle]);

  const layout = computeMindmapLayout(mindmap, { collapsedBranchIds });
  const selectedBranch =
    layout.branches.find(
      (b) => b.id === selectedId || b.subNodes.some((s) => s.id === selectedId)
    ) ?? null;
  const selectedSub =
    selectedBranch?.subNodes.find((s) => s.id === selectedId) ?? null;

  const toggleBranchCollapse = (branchId: string) => {
    setCollapsedBranchIds((prev) =>
      prev.includes(branchId)
        ? prev.filter((id) => id !== branchId)
        : [...prev, branchId]
    );
  };

  const handleZoomOut = () => {
    setZoomScale((prev) => Math.max(0.7, Number((prev - 0.15).toFixed(2))));
  };

  const handleZoomIn = () => {
    setZoomScale((prev) => Math.min(1.45, Number((prev + 0.15).toFixed(2))));
  };

  const handleFit = () => {
    setZoomScale(1);
  };

  const centerText = stripMathForPlainSvg(layout.centerLabel || lessonTitle);

  return (
    <div data-testid="mindmap-tab" className="space-y-6">
      {/* Header + Zoom & Fit Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[var(--border-hairline)]">
        <div>
          <h3 className="font-serif text-xl sm:text-2xl font-medium text-[var(--text-primary)]">
            Peta Konsep Hierarkis: <MathText text={lessonTitle} />
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
            Alur konsep dari atas ke bawah. Klik simpul untuk rincian, atau tekan + / − untuk buka-tutup cabang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center gap-1 bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-full p-1">
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="Perkecil peta konsep"
              data-testid="mindmap-zoom-out"
              className="inline-flex items-center justify-center w-7 h-7 rounded-full hover:bg-white text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)] px-1.5 tabular-nums min-w-[44px] text-center">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Perbesar peta konsep"
              data-testid="mindmap-zoom-in"
              className="inline-flex items-center justify-center w-7 h-7 rounded-full hover:bg-white text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleFit}
            data-testid="mindmap-fit-btn"
            className="btn-spatial inline-flex items-center gap-1.5 bg-[#FAF9F5] hover:bg-white border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] min-h-[34px] px-3 rounded-full cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[var(--accent-matcha)]" aria-hidden="true" />
            <span>Fit</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedId('center')}
            className={`btn-spatial inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 min-h-[34px] rounded-full cursor-pointer ${
              selectedId === 'center'
                ? 'bg-[var(--accent-matcha)] text-white'
                : 'bg-[#E8F0EA] border border-[#4A7C59]/25 text-[#3D684A]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Pusat</span>
          </button>
        </div>
      </div>

      {/* Color Depth Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#4A7C59]" aria-hidden="true" />
          <span>Konsep Utama</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded-full bg-[#E6EFF5] border border-[#3F6885]/40"
            aria-hidden="true"
          />
          <span>Cabang Inti (Tier 1)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded-full bg-[#F7F1DF] border border-[#967E36]/40"
            aria-hidden="true"
          />
          <span>Sub-Konsep (Tier 2)</span>
        </span>
      </div>

      {/* Top-to-Bottom Orthogonal Elbow Hierarchy SVG Stage */}
      <div className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-3 sm:p-4 overflow-hidden">
        <div className="w-full overflow-x-auto">
          <div
            className="mx-auto min-w-[540px] sm:min-w-0 transition-[width] duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              width: `${Math.round(zoomScale * 100)}%`,
              ...(zoomScale > 1
                ? { minWidth: `${Math.round(720 * zoomScale)}px` }
                : {}),
            }}
          >
            <svg
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label={`Peta konsep hierarkis ${layout.centerLabel}`}
            >
              <defs>
                <pattern
                  id="mindmap-matcha-dots"
                  width="22"
                  height="22"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="2" cy="2" r="0.95" fill="#D5DDD6" />
                </pattern>
              </defs>

              <rect
                width={layout.width}
                height={layout.height}
                rx="18"
                fill="#FAF9F5"
              />
              <rect
                width={layout.width}
                height={layout.height}
                rx="18"
                fill="url(#mindmap-matcha-dots)"
                opacity="0.75"
              />

              {/* 90-degree Orthogonal Elbow Connectors */}
              {layout.branches.map((branch) => {
                const isBranchSelected = selectedBranch?.id === branch.id;
                return (
                  <g key={`stems-${branch.id}`}>
                    <path
                      d={branch.stemPath}
                      fill="none"
                      stroke={isBranchSelected ? '#4A7C59' : '#B7C6BC'}
                      strokeWidth={isBranchSelected ? 2.8 : 2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {branch.subNodes.map((sub) => {
                      const isSubHot =
                        selectedId === sub.id || selectedId === branch.id;
                      return (
                        <path
                          key={`substem-${sub.id}`}
                          d={sub.stemPath}
                          fill="none"
                          stroke={isSubHot ? '#4A7C59' : '#CBD6CF'}
                          strokeWidth={isSubHot ? 2.1 : 1.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      );
                    })}
                  </g>
                );
              })}

              {/* Tier 2 Sub-Concept Cards (#F7F1DF Warm Buttercream) */}
              {layout.branches.map((branch) =>
                branch.subNodes.map((sub) => {
                  const isSelected = selectedId === sub.id;
                  const plainSub = stripMathForPlainSvg(sub.label);
                  const shortSub =
                    plainSub.length > 22
                      ? `${plainSub.slice(0, 20).trim()}…`
                      : plainSub;
                  return (
                    <g
                      key={sub.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Sub-konsep: ${plainSub}`}
                      onClick={() => setSelectedId(sub.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(sub.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <rect
                        x={sub.x - SUB_HALF_W}
                        y={sub.y - SUB_HALF_H}
                        width={SUB_HALF_W * 2}
                        height={SUB_HALF_H * 2}
                        rx="12"
                        fill={isSelected ? '#4A7C59' : '#F7F1DF'}
                        stroke={isSelected ? '#3D684A' : '#C2B078'}
                        strokeWidth={isSelected ? 2.2 : 1.3}
                      />
                      <text
                        x={sub.x}
                        y={sub.y + 4.5}
                        textAnchor="middle"
                        fontSize="12.5"
                        fontWeight="600"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        fill={isSelected ? '#FFFFFF' : '#1F2421'}
                      >
                        {shortSub}
                      </text>
                    </g>
                  );
                })
              )}

              {/* Tier 1 Branch Cards (#E6EFF5 Sky Mist) + (+/-) Collapse Toggle */}
              {layout.branches.map((branch) => {
                const isSelected = selectedId === branch.id;
                const plainTitle = stripMathForPlainSvg(branch.title);
                const shortTitle =
                  plainTitle.length > 22
                    ? `${plainTitle.slice(0, 20).trim()}…`
                    : plainTitle;
                const plainRel = stripMathForPlainSvg(branch.relationLabel);
                const shortRel =
                  plainRel.length > 17
                    ? `${plainRel.slice(0, 15).trim()}…`
                    : plainRel;
                const toggleCx = branch.x + BRANCH_HALF_W - 14;
                const toggleCy = branch.y - BRANCH_HALF_H + 14;

                return (
                  <g key={branch.id}>
                    <g
                      role="button"
                      tabIndex={0}
                      aria-label={`Cabang konsep: ${plainTitle}`}
                      onClick={() => setSelectedId(branch.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(branch.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <rect
                        x={branch.x - BRANCH_HALF_W}
                        y={branch.y - BRANCH_HALF_H}
                        width={BRANCH_HALF_W * 2}
                        height={BRANCH_HALF_H * 2}
                        rx="15"
                        fill={isSelected ? '#3D684A' : '#E6EFF5'}
                        stroke={isSelected ? '#2F5239' : '#7396AE'}
                        strokeWidth={isSelected ? 2.4 : 1.5}
                      />
                      <text
                        x={branch.x - (branch.totalSubNodeCount > 0 ? 10 : 0)}
                        y={branch.y - 7}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                        fill={isSelected ? '#E8F0EA' : '#3B6984'}
                      >
                        {shortRel}
                      </text>
                      <text
                        x={branch.x}
                        y={branch.y + 15}
                        textAnchor="middle"
                        fontSize="13.5"
                        fontWeight="700"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        fill={isSelected ? '#FFFFFF' : '#1F2421'}
                      >
                        {shortTitle}
                      </text>
                    </g>

                    {/* Expand / Collapse (+/-) Button */}
                    {branch.totalSubNodeCount > 0 && (
                      <g
                        role="button"
                        tabIndex={0}
                        data-testid={`mindmap-toggle-${branch.id}`}
                        aria-label={
                          branch.isCollapsed
                            ? `Tampilkan ${branch.totalSubNodeCount} sub-konsep dari ${plainTitle}`
                            : `Sembunyikan sub-konsep dari ${plainTitle}`
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleBranchCollapse(branch.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleBranchCollapse(branch.id);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <circle
                          cx={toggleCx}
                          cy={toggleCy}
                          r="9.5"
                          fill="#FFFFFF"
                          stroke="#4A7C59"
                          strokeWidth="1.4"
                        />
                        {branch.isCollapsed ? (
                          <g stroke="#4A7C59" strokeWidth="1.7" strokeLinecap="round">
                            <line x1={toggleCx - 3.5} y1={toggleCy} x2={toggleCx + 3.5} y2={toggleCy} />
                            <line x1={toggleCx} y1={toggleCy - 3.5} x2={toggleCx} y2={toggleCy + 3.5} />
                          </g>
                        ) : (
                          <line
                            x1={toggleCx - 3.5}
                            y1={toggleCy}
                            x2={toggleCx + 3.5}
                            y2={toggleCy}
                            stroke="#4A7C59"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                          />
                        )}
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Root Concept Node (Top Center — #4A7C59 Matcha Leaf Green) */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`Konsep utama: ${centerText}`}
                onClick={() => setSelectedId('center')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId('center');
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x={layout.centerX - ROOT_HALF_W}
                  y={layout.centerY - ROOT_HALF_H}
                  width={ROOT_HALF_W * 2}
                  height={ROOT_HALF_H * 2}
                  rx="18"
                  fill="#4A7C59"
                  stroke={selectedId === 'center' ? '#1F2421' : '#3D684A'}
                  strokeWidth={selectedId === 'center' ? 2.5 : 1.5}
                />
                <text
                  x={layout.centerX}
                  y={layout.centerY - 9}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#E8F0EA"
                >
                  KONSEP UTAMA
                </text>
                <text
                  x={layout.centerX}
                  y={layout.centerY + 14}
                  textAnchor="middle"
                  fontSize="16"
                  fontWeight="600"
                  fontFamily="Fraunces, Georgia, serif"
                  fill="#FFFFFF"
                >
                  {centerText.length > 26
                    ? `${centerText.slice(0, 24).trim()}…`
                    : centerText}
                </text>
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* 1.0s Slide-Up Detail Drawer */}
      {selectedBranch ? (
        <motion.div
          key={`drawer-${selectedBranch.id}-${selectedSub?.id ?? 'branch'}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, ease: EASE_FLUID }}
          data-testid="mindmap-detail-drawer"
          className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-matcha)]">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Rincian Cabang · <MathText text={selectedBranch.relationLabel} />
              </span>
            </div>

            {selectedBranch.totalSubNodeCount > 0 && (
              <button
                type="button"
                onClick={() => toggleBranchCollapse(selectedBranch.id)}
                className="btn-spatial inline-flex items-center gap-1 bg-white border border-[var(--border-hairline)] rounded-full px-3 py-1 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
              >
                {selectedBranch.isCollapsed ? (
                  <>
                    <Plus className="w-3 h-3 text-[var(--accent-matcha)]" aria-hidden="true" />
                    <span>Tampilkan Sub-Konsep ({selectedBranch.totalSubNodeCount})</span>
                  </>
                ) : (
                  <>
                    <Minus className="w-3 h-3 text-[var(--accent-matcha)]" aria-hidden="true" />
                    <span>Sembunyikan Sub-Konsep</span>
                  </>
                )}
              </button>
            )}
          </div>

          <h4 className="font-serif text-xl font-medium text-[var(--text-primary)]">
            <MathText text={selectedBranch.title} />
          </h4>
          <p className="text-[15px] leading-relaxed text-[var(--text-primary)]">
            <MathText text={selectedBranch.summary} />
          </p>

          {selectedBranch.subNodes.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {selectedBranch.subNodes.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedId(sub.id)}
                  className={`text-left rounded-2xl border p-3.5 text-xs space-y-1 cursor-pointer transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    selectedId === sub.id
                      ? 'bg-[#E8F0EA] border-[#4A7C59]/45'
                      : 'bg-white border-[var(--border-hairline)] hover:border-[#4A7C59]/30'
                  }`}
                >
                  <p className="font-semibold text-[var(--text-primary)]">
                    <MathText text={sub.label} />
                  </p>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    <MathText text={sub.detail} />
                  </p>
                </button>
              ))}
            </div>
          )}
        </motion.div>
      ) : (
        <motion.div
          key="drawer-center"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, ease: EASE_FLUID }}
          data-testid="mindmap-detail-drawer"
          className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6 space-y-2.5"
        >
          <p className="text-xs font-semibold text-[var(--accent-matcha)]">
            Konsep Utama
          </p>
          <h4 className="font-serif text-xl font-medium text-[var(--text-primary)]">
            <MathText text={layout.centerLabel} />
          </h4>
          <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
            <MathText text={layout.centerSummary} />
          </p>
        </motion.div>
      )}
    </div>
  );
}
