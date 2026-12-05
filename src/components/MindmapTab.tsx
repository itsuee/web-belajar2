import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Compass, ListTree, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { MindmapData } from '../types/study';
import { computeMindmapLayout } from '../utils/mindmapLayout';
import { stripMathForPlainSvg } from '../utils/mathFormat';
import { MathText } from './MathText';

interface MindmapTabProps {
  mindmap: MindmapData;
  lessonTitle: string;
}

type SelectedItem =
  | { kind: 'center' }
  | { kind: 'branch'; branchId: string }
  | { kind: 'sub'; branchId: string; subId: string };

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

function truncateLabel(text: string, maxChars: number): string {
  const clean = stripMathForPlainSvg(text).trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars - 1).trim()}…`;
}

export function MindmapTab({ mindmap, lessonTitle }: MindmapTabProps) {
  const [viewMode, setViewMode] = useState<'orbital' | 'list'>('orbital');
  const [zoom, setZoom] = useState(1);
  const [selected, setSelected] = useState<SelectedItem>(() => {
    const first = mindmap.branches[0];
    return first ? { kind: 'branch', branchId: first.id } : { kind: 'center' };
  });

  const layout = useMemo(() => computeMindmapLayout(mindmap), [mindmap]);

  const activeBranch = useMemo(() => {
    if (selected.kind === 'center') return null;
    return (
      layout.branches.find((b) => b.id === selected.branchId) ??
      layout.branches[0] ??
      null
    );
  }, [layout.branches, selected]);

  const activeSub = useMemo(() => {
    if (selected.kind !== 'sub' || !activeBranch) return null;
    return activeBranch.subNodes.find((s) => s.id === selected.subId) ?? null;
  }, [activeBranch, selected]);

  const activeBranchId =
    selected.kind === 'center' ? null : activeBranch?.id ?? null;

  const handleResetView = () => {
    setZoom(1);
    const first = layout.branches[0];
    setSelected(first ? { kind: 'branch', branchId: first.id } : { kind: 'center' });
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#EAD8DD]">
        <div className="min-w-0">
          <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#2E2327]">
            Peta Konsep ({layout.branches.length} Cabang Utama)
          </h2>
          <p className="text-sm text-[#6E5B61] mt-0.5">
            Ketuk simpul mana saja untuk melihat keterkaitan antar konsep pada materi{' '}
            <span className="text-[#2E2327] font-medium">{lessonTitle}</span>.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Tampilan peta konsep"
            className="inline-flex items-center bg-[#F8ECEF] border border-[#EAD8DD] rounded-lg p-1 gap-1"
          >
            <button
              type="button"
              onClick={() => setViewMode('orbital')}
              aria-pressed={viewMode === 'orbital'}
              className={`btn-editorial inline-flex items-center gap-1.5 text-xs font-medium min-h-[38px] px-3 py-1.5 rounded-md cursor-pointer whitespace-nowrap ${
                viewMode === 'orbital'
                  ? 'bg-[#B85D74] text-[#FDF7F8]'
                  : 'text-[#6E5B61] hover:text-[#2E2327]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Peta Orbital</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`btn-editorial inline-flex items-center gap-1.5 text-xs font-medium min-h-[38px] px-3 py-1.5 rounded-md cursor-pointer whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-[#B85D74] text-[#FDF7F8]'
                  : 'text-[#6E5B61] hover:text-[#2E2327]'
              }`}
            >
              <ListTree className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Alur Ringkas</span>
            </button>
          </div>

          {viewMode === 'orbital' && (
            <div className="inline-flex items-center gap-1 bg-[#FFFBFB] border border-[#EAD8DD] rounded-lg p-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                aria-label="Perkecil peta konsep"
                className="btn-editorial inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded text-[#6E5B61] hover:text-[#2E2327] cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="text-xs font-mono text-[#6E5B61] tabular-nums px-1.5">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
                aria-label="Perbesar peta konsep"
                className="btn-editorial inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded text-[#6E5B61] hover:text-[#2E2327] cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Atur ulang posisi peta konsep"
                className="btn-editorial inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded text-[#6E5B61] hover:text-[#2E2327] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {viewMode === 'orbital' ? (
        <div className="space-y-5">
          {/* Interactive Botanical Orbital Canvas */}
          <div className="relative bg-[#FFFBFB] border border-[#EAD8DD] rounded-xl overflow-hidden">
            <div className="overflow-x-auto overflow-y-hidden p-2 sm:p-4">
              <div
                className="mx-auto transition-transform duration-500 origin-center"
                style={{
                  transform: `scale(${zoom})`,
                  minWidth: '640px',
                  maxWidth: '920px',
                }}
              >
                <svg
                  viewBox={`0 0 ${layout.width} ${layout.height}`}
                  role="img"
                  aria-label={`Peta konsep orbital untuk ${layout.centerLabel}`}
                  className="w-full h-auto select-none"
                >
                  <defs>
                    <radialGradient id="petalGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#F8ECEF" stopOpacity="0.95" />
                      <stop offset="65%" stopColor="#FDF7F8" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#FDF7F8" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="coreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#B85D74" />
                      <stop offset="100%" stopColor="#A14D63" />
                    </linearGradient>
                  </defs>

                  {/* Soft concentric orbital guide rings */}
                  <circle
                    cx={layout.centerX}
                    cy={layout.centerY}
                    r={260}
                    fill="url(#petalGlow)"
                  />
                  <ellipse
                    cx={layout.centerX}
                    cy={layout.centerY}
                    rx={275}
                    ry={185}
                    fill="none"
                    stroke="#EAD8DD"
                    strokeDasharray="4 6"
                    strokeWidth="1.2"
                    opacity="0.9"
                  />
                  <ellipse
                    cx={layout.centerX}
                    cy={layout.centerY}
                    rx={420}
                    ry={295}
                    fill="none"
                    stroke="#EAD8DD"
                    strokeDasharray="2 7"
                    strokeWidth="1"
                    opacity="0.6"
                  />

                  {/* Secondary twigs & sub-nodes */}
                  {layout.branches.map((branch) => {
                    const isBranchFocused =
                      activeBranchId === null || activeBranchId === branch.id;
                    return branch.subNodes.map((sub) => {
                      const isSubSelected =
                        selected.kind === 'sub' && selected.subId === sub.id;
                      return (
                        <g
                          key={sub.id}
                          style={{
                            opacity: isBranchFocused ? 1 : 0.62,
                            transition: 'opacity 360ms cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        >
                          <path
                            d={sub.stemPath}
                            fill="none"
                            stroke={isSubSelected ? '#B85D74' : '#DFC4CB'}
                            strokeWidth={isSubSelected ? 2.2 : 1.5}
                            strokeLinecap="round"
                          />
                          <g
                            onClick={() =>
                              setSelected({
                                kind: 'sub',
                                branchId: branch.id,
                                subId: sub.id,
                              })
                            }
                            className="cursor-pointer"
                            role="button"
                            tabIndex={0}
                            aria-label={`Sub konsep: ${sub.label}`}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelected({
                                  kind: 'sub',
                                  branchId: branch.id,
                                  subId: sub.id,
                                });
                              }
                            }}
                          >
                            <rect
                              x={sub.x - 74}
                              y={sub.y - 19}
                              width={148}
                              height={38}
                              rx={10}
                              fill={isSubSelected ? '#F8ECEF' : '#FFFBFB'}
                              stroke={isSubSelected ? '#B85D74' : '#EAD8DD'}
                              strokeWidth={isSubSelected ? 1.8 : 1.2}
                            />
                            <text
                              x={sub.x}
                              y={sub.y + 4}
                              textAnchor="middle"
                              fill={isSubSelected ? '#A14D63' : '#2E2327'}
                              fontSize="11.5"
                              fontWeight={isSubSelected ? '600' : '500'}
                              fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                            >
                              {truncateLabel(sub.label, 20)}
                            </text>
                          </g>
                        </g>
                      );
                    });
                  })}

                  {/* Primary organic stems & branch nodes */}
                  {layout.branches.map((branch) => {
                    const isFocused =
                      activeBranchId === null || activeBranchId === branch.id;
                    const isBranchSelected =
                      selected.kind !== 'center' && activeBranch?.id === branch.id;
                    const midX = Math.round((layout.centerX + branch.x) / 2);
                    const midY = Math.round((layout.centerY + branch.y) / 2);

                    return (
                      <g
                        key={branch.id}
                        style={{
                          opacity: isFocused ? 1 : 0.64,
                          transition: 'opacity 360ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      >
                        <path
                          d={branch.stemPath}
                          fill="none"
                          stroke={isBranchSelected ? '#B85D74' : '#C97A7E'}
                          strokeWidth={isBranchSelected ? 2.6 : 1.8}
                          strokeLinecap="round"
                        />
                        {/* Relation connector micro-label */}
                        <rect
                          x={midX - 44}
                          y={midY - 10}
                          width={88}
                          height={20}
                          rx={6}
                          fill="#FDF7F8"
                          stroke="#EAD8DD"
                          strokeWidth="0.9"
                        />
                        <text
                          x={midX}
                          y={midY + 3.5}
                          textAnchor="middle"
                          fill="#6E5B61"
                          fontSize="9.5"
                          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                        >
                          {truncateLabel(branch.relationLabel, 15)}
                        </text>

                        {/* Branch Node Card */}
                        <g
                          onClick={() =>
                            setSelected({ kind: 'branch', branchId: branch.id })
                          }
                          className="cursor-pointer"
                          role="button"
                          tabIndex={0}
                          aria-label={`Cabang ${branch.index + 1}: ${branch.title}`}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelected({ kind: 'branch', branchId: branch.id });
                            }
                          }}
                        >
                          <rect
                            x={branch.x - 94}
                            y={branch.y - 28}
                            width={188}
                            height={56}
                            rx={12}
                            fill={isBranchSelected ? '#F8ECEF' : '#FFFBFB'}
                            stroke={isBranchSelected ? '#B85D74' : '#DFC4CB'}
                            strokeWidth={isBranchSelected ? 2.1 : 1.4}
                          />
                          <text
                            x={branch.x}
                            y={branch.y - 6}
                            textAnchor="middle"
                            fill="#B85D74"
                            fontSize="10"
                            fontWeight="600"
                            fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                          >
                            Cabang {String(branch.index + 1).padStart(2, '0')}
                          </text>
                          <text
                            x={branch.x}
                            y={branch.y + 13}
                            textAnchor="middle"
                            fill="#2E2327"
                            fontSize="13"
                            fontWeight="600"
                            fontFamily="Newsreader, Georgia, serif"
                          >
                            {truncateLabel(branch.title, 23)}
                          </text>
                        </g>
                      </g>
                    );
                  })}

                  {/* Central Botanical Core Node */}
                  <g
                    onClick={() => setSelected({ kind: 'center' })}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`Pusat peta konsep: ${layout.centerLabel}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected({ kind: 'center' });
                      }
                    }}
                  >
                    <rect
                      x={layout.centerX - 108}
                      y={layout.centerY - 40}
                      width={216}
                      height={80}
                      rx={16}
                      fill="url(#coreGrad)"
                      stroke={selected.kind === 'center' ? '#2E2327' : '#FDF7F8'}
                      strokeWidth={selected.kind === 'center' ? 2.2 : 1.5}
                    />
                    <text
                      x={layout.centerX}
                      y={layout.centerY - 12}
                      textAnchor="middle"
                      fill="#FDF7F8"
                      opacity="0.86"
                      fontSize="10"
                      fontWeight="600"
                      fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                    >
                      INTI MATERI
                    </text>
                    <text
                      x={layout.centerX}
                      y={layout.centerY + 11}
                      textAnchor="middle"
                      fill="#FDF7F8"
                      fontSize="15.5"
                      fontWeight="600"
                      fontFamily="Newsreader, Georgia, serif"
                    >
                      {truncateLabel(layout.centerLabel, 24)}
                    </text>
                  </g>
                </svg>
              </div>
            </div>

            {/* Quick Branch Selector Strip */}
            <div className="border-t border-[#EAD8DD] bg-[#FDF7F8]/80 px-4 py-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelected({ kind: 'center' })}
                className={`btn-editorial text-xs font-medium min-h-[36px] px-3 py-1.5 rounded-lg border cursor-pointer whitespace-nowrap ${
                  selected.kind === 'center'
                    ? 'bg-[#B85D74] border-[#B85D74] text-[#FDF7F8]'
                    : 'bg-[#FFFBFB] border-[#EAD8DD] text-[#6E5B61] hover:text-[#2E2327]'
                }`}
              >
                Inti: {truncateLabel(layout.centerLabel, 22)}
              </button>
              {layout.branches.map((b) => {
                const active = selected.kind !== 'center' && activeBranch?.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelected({ kind: 'branch', branchId: b.id })}
                    className={`btn-editorial text-xs font-medium min-h-[36px] px-3 py-1.5 rounded-lg border cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#F8ECEF] border-[#B85D74] text-[#2E2327]'
                        : 'bg-[#FFFBFB] border-[#EAD8DD] text-[#6E5B61] hover:text-[#2E2327]'
                    }`}
                  >
                    {String(b.index + 1).padStart(2, '0')}. {b.title}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editorial Inspector Panel for Selected Node */}
          <AnimatePresence mode="wait">
            <motion.section
              key={
                selected.kind === 'center'
                  ? 'inspector-center'
                  : selected.kind === 'sub'
                  ? `inspector-${selected.subId}`
                  : `inspector-${activeBranch?.id ?? 'none'}`
              }
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.38, ease: EASE_CALM }}
              aria-live="polite"
              className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-5 sm:p-6 space-y-4"
            >
              {selected.kind === 'center' ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#B85D74]">
                    Pusat Peta Konsep
                  </p>
                  <h3 className="font-serif text-xl font-medium text-[#2E2327]">
                    <MathText text={layout.centerLabel} />
                  </h3>
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[#2E2327]">
                    <MathText text={layout.centerSummary} />
                  </p>
                </div>
              ) : activeSub && activeBranch ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#B85D74]">
                      Cabang {String(activeBranch.index + 1).padStart(2, '0')} ·{' '}
                      <MathText text={activeBranch.title} />
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setSelected({ kind: 'branch', branchId: activeBranch.id })
                      }
                      className="text-xs font-medium text-[#B85D74] hover:text-[#A14D63] underline underline-offset-4 cursor-pointer"
                    >
                      Lihat cabang induk
                    </button>
                  </div>
                  <h3 className="font-serif text-xl font-medium text-[#2E2327]">
                    <MathText text={activeSub.label} />
                  </h3>
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[#2E2327]">
                    <MathText text={activeSub.detail} />
                  </p>
                </div>
              ) : activeBranch ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#B85D74]">
                      Cabang {String(activeBranch.index + 1).padStart(2, '0')} ·{' '}
                      {activeBranch.relationLabel}
                    </p>
                    <h3 className="font-serif text-xl font-medium text-[#2E2327]">
                      <MathText text={activeBranch.title} />
                    </h3>
                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#2E2327]">
                      <MathText text={activeBranch.summary} />
                    </p>
                  </div>

                  {activeBranch.subNodes.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      {activeBranch.subNodes.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() =>
                            setSelected({
                              kind: 'sub',
                              branchId: activeBranch.id,
                              subId: sub.id,
                            })
                          }
                          className="btn-editorial text-left bg-[#FFFBFB] hover:bg-[#FDF7F8] border border-[#EAD8DD] rounded-xl p-4 space-y-1 cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-[#B85D74]">
                            <MathText text={sub.label} />
                          </p>
                          <p className="text-xs sm:text-[13px] text-[#6E5B61] leading-relaxed">
                            <MathText text={sub.detail} />
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </motion.section>
          </AnimatePresence>
        </div>
      ) : (
        /* Accessible Editorial Hierarchy View (Alur Ringkas) */
        <div className="space-y-4">
          <div className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-5 sm:p-6 space-y-1.5">
            <p className="text-xs font-semibold text-[#B85D74]">Inti Materi</p>
            <h3 className="font-serif text-xl font-medium text-[#2E2327]">
              <MathText text={layout.centerLabel} />
            </h3>
            <p className="text-sm text-[#6E5B61] leading-relaxed">
              <MathText text={layout.centerSummary} />
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {layout.branches.map((branch) => (
              <section
                key={branch.id}
                className="bg-[#FFFBFB] border border-[#EAD8DD] rounded-xl p-5 space-y-3"
              >
                <div>
                  <p className="text-xs font-semibold text-[#B85D74]">
                    {String(branch.index + 1).padStart(2, '0')} · {branch.relationLabel}
                  </p>
                  <h4 className="font-serif text-lg font-medium text-[#2E2327] mt-0.5">
                    <MathText text={branch.title} />
                  </h4>
                  <p className="text-sm text-[#6E5B61] mt-1 leading-relaxed">
                    <MathText text={branch.summary} />
                  </p>
                </div>

                <ul className="space-y-2 border-t border-[#EAD8DD]/70 pt-3">
                  {branch.subNodes.map((sub) => (
                    <li
                      key={sub.id}
                      className="text-xs sm:text-[13.5px] leading-relaxed text-[#2E2327]"
                    >
                      <span className="font-semibold text-[#2E2327]">
                        <MathText text={sub.label} />:{' '}
                      </span>
                      <span className="text-[#6E5B61]">
                        <MathText text={sub.detail} />
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
