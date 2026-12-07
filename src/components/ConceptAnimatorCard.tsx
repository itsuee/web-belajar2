import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import type { VisualAnimationSpec } from '../types/study';
import { stripMathForPlainSvg } from '../utils/mathFormat';
import { MathText } from './MathText';

interface ConceptAnimatorCardProps {
  animation: VisualAnimationSpec;
  topicTitle: string;
}

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

interface NodeCoord {
  x: number;
  y: number;
}

const SCENE_LAYOUTS: Record<string, NodeCoord[]> = {
  cell_city: [
    { x: 64, y: 54 },
    { x: 186, y: 46 },
    { x: 186, y: 128 },
    { x: 296, y: 88 },
  ],
  balance_scale: [
    { x: 72, y: 112 },
    { x: 180, y: 46 },
    { x: 288, y: 112 },
    { x: 180, y: 132 },
  ],
  signal_wave: [
    { x: 56, y: 88 },
    { x: 138, y: 48 },
    { x: 222, y: 126 },
    { x: 304, y: 88 },
  ],
  network_hub: [
    { x: 180, y: 86 },
    { x: 72, y: 44 },
    { x: 288, y: 44 },
    { x: 180, y: 146 },
  ],
  process_flow: [
    { x: 56, y: 66 },
    { x: 140, y: 116 },
    { x: 224, y: 66 },
    { x: 306, y: 116 },
  ],
};

function getNodeCoords(sceneKind: string, count: number): NodeCoord[] {
  const layout = SCENE_LAYOUTS[sceneKind] ?? SCENE_LAYOUTS.process_flow;
  if (count <= 3) {
    return [
      { x: 66, y: 92 },
      { x: 180, y: 50 },
      { x: 294, y: 92 },
    ];
  }
  return layout.slice(0, count);
}

export function ConceptAnimatorCard({
  animation,
  topicTitle,
}: ConceptAnimatorCardProps) {
  const steps = animation.steps;
  const nodes = animation.nodes;
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isVideoOpen, setIsVideoOpen] = useState(false);

  useEffect(() => {
    setStepIdx(0);
    setIsPlaying(true);
  }, [animation.title, topicTitle]);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!isPlaying || steps.length <= 1) return;
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % steps.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [isPlaying, steps.length]);

  const currentStep = steps[stepIdx] ?? steps[0];
  const coords = getNodeCoords(animation.sceneKind, nodes.length);
  const activeSet = new Set(currentStep?.activeNodeIds ?? []);

  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    animation.videoSearchQuery || `${topicTitle} animasi penjelasan`
  )}`;

  const embedUrl = animation.curatedYoutubeId
    ? `https://www.youtube-nocookie.com/embed/${animation.curatedYoutubeId}?rel=0`
    : null;

  const activeCoord = (() => {
    const firstActiveIndex = nodes.findIndex((n) => activeSet.has(n.id));
    return coords[firstActiveIndex >= 0 ? firstActiveIndex : 0] ?? coords[0];
  })();

  return (
    <>
      <section
        aria-label="Kartu Animasi Konsep"
        data-testid="concept-animator-card"
        className="spatial-card rounded-3xl p-4 sm:p-5"
      >
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-matcha)]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Animasi Penjelasan</span>
            </div>
            <h3 className="font-serif text-lg font-medium text-[var(--text-primary)] leading-snug mt-0.5">
              <MathText text={animation.title} />
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed mt-0.5">
              <MathText text={animation.subtitle} />
            </p>
          </div>
          <span className="font-mono text-[11px] font-medium text-[#3D684A] bg-[#E8F0EA] border border-[#4A7C59]/20 rounded-full px-2.5 py-0.5 tabular-nums shrink-0">
            Langkah {stepIdx + 1}/{Math.max(1, steps.length)}
          </span>
        </div>

        {/* Interactive Matcha & Sky Mist SVG + Framer Motion Stage */}
        <div className="mt-3.5 bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-3 overflow-hidden">
          <svg
            viewBox="0 0 360 176"
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`Diagram animasi ${animation.title}`}
          >
            <defs>
              <pattern
                id="matcha-stage-dots"
                width="16"
                height="16"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="0.85" fill="#D2DCD4" />
              </pattern>
            </defs>
            <rect
              width="360"
              height="176"
              rx="10"
              fill="url(#matcha-stage-dots)"
              opacity="0.7"
            />

            {animation.sceneKind === 'cell_city' && (
              <ellipse
                cx="182"
                cy="90"
                rx="154"
                ry="72"
                fill="#E8F0EA"
                fillOpacity="0.6"
                stroke="#A8C4AF"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
            )}

            {/* Connecting Flow Edges */}
            {coords.map((from, i) => {
              const to = coords[(i + 1) % coords.length];
              if (
                !to ||
                (animation.sceneKind !== 'cell_city' && i === coords.length - 1)
              ) {
                return null;
              }
              const isEdgeHot =
                activeSet.has(nodes[i]?.id ?? '') ||
                activeSet.has(nodes[(i + 1) % nodes.length]?.id ?? '');
              return (
                <g key={`edge-${i}`}>
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={isEdgeHot ? '#4A7C59' : '#CBD6CF'}
                    strokeWidth={isEdgeHot ? 2.2 : 1.5}
                    strokeDasharray={isEdgeHot ? 'none' : '4 4'}
                  />
                  {isEdgeHot && isPlaying && (
                    <motion.circle
                      cx={from.x}
                      cy={from.y}
                      r="3.8"
                      fill="#D47259"
                      initial={{ cx: from.x, cy: from.y, opacity: 0.4 }}
                      animate={{
                        cx: [from.x, to.x],
                        cy: [from.y, to.y],
                        opacity: [0.35, 1, 0.35],
                      }}
                      transition={{
                        duration: 1.8,
                        repeat: Infinity,
                        ease: EASE_FLUID,
                      }}
                    />
                  )}
                </g>
              );
            })}

            {/* Traveling Halo Highlight (1.0s unhurried glide) */}
            {activeCoord && (
              <motion.circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                initial={{ cx: activeCoord.x, cy: activeCoord.y }}
                animate={{ cx: activeCoord.x, cy: activeCoord.y }}
                transition={{ duration: 1.0, ease: EASE_FLUID }}
                r="29"
                fill="#4A7C59"
                fillOpacity="0.12"
                stroke="#4A7C59"
                strokeOpacity="0.4"
                strokeWidth="1.2"
              />
            )}

            {/* Interactive Concept Nodes */}
            {nodes.map((node, i) => {
              const coord = coords[i];
              if (!coord) return null;
              const isActive = activeSet.has(node.id);
              const plainNodeLabel = stripMathForPlainSvg(node.label);
              const shortLabel =
                plainNodeLabel.length > 17
                  ? `${plainNodeLabel.slice(0, 15).trim()}…`
                  : plainNodeLabel;

              return (
                <g
                  key={node.id}
                  onClick={() => {
                    const targetStep = steps.findIndex((s) =>
                      s.activeNodeIds.includes(node.id)
                    );
                    if (targetStep >= 0) {
                      setStepIdx(targetStep);
                      setIsPlaying(false);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <motion.rect
                    x={coord.x - 46}
                    y={coord.y - 18}
                    width="92"
                    height="36"
                    rx="11"
                    animate={{
                      scale: isActive ? 1.04 : 1,
                    }}
                    transition={{ duration: 1.0, ease: EASE_FLUID }}
                    style={{ transformOrigin: `${coord.x}px ${coord.y}px` }}
                    fill={isActive ? '#4A7C59' : '#FFFFFF'}
                    stroke={isActive ? '#3D684A' : '#CFD6D0'}
                    strokeWidth={isActive ? 1.8 : 1.3}
                  />
                  <text
                    x={coord.x}
                    y={coord.y + 4}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    fill={isActive ? '#FFFFFF' : '#1F2421'}
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Animated Step Caption */}
          <motion.div
            key={currentStep?.id ?? stepIdx}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.0, ease: EASE_FLUID }}
            className="mt-2.5 pt-2.5 border-t border-[var(--border-hairline)] space-y-1"
          >
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-2">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                <MathText text={currentStep?.title} />
              </p>
              {currentStep?.flowLabel && (
                <span className="font-mono text-[11px] font-medium text-[#A64D37] sm:shrink-0">
                  {currentStep.flowLabel}
                </span>
              )}
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              <MathText text={currentStep?.caption} />
            </p>
          </motion.div>
        </div>

        {/* Transport Controls + Step Scrubber */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Jeda animasi konsep' : 'Putar animasi konsep'}
              className="btn-spatial inline-flex items-center gap-1.5 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white text-xs font-medium min-h-[36px] px-3.5 rounded-full cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Jeda</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Putar</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setStepIdx(0);
                setIsPlaying(true);
              }}
              aria-label="Ulangi animasi dari langkah pertama"
              className="btn-spatial inline-flex items-center justify-center bg-[#FAF9F5] hover:bg-[#E8F0EA] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-w-[36px] min-h-[36px] rounded-full cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div
            className="flex items-center gap-1"
            role="group"
            aria-label="Pilih tahap animasi"
          >
            {steps.map((step, i) => {
              const active = i === stepIdx;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    setStepIdx(i);
                    setIsPlaying(false);
                  }}
                  aria-label={`Tahap ${i + 1}: ${step.title}`}
                  aria-pressed={active}
                  className={`min-w-[32px] min-h-[34px] px-2 rounded-full text-xs font-mono tabular-nums transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-matcha)] text-white font-semibold'
                      : 'bg-[#FAF9F5] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Curated Video Animation Drawer Trigger */}
        <button
          type="button"
          onClick={() => setIsVideoOpen(true)}
          data-testid="open-video-animation-btn"
          className="btn-spatial mt-3 w-full inline-flex items-center justify-center gap-2 bg-[#E6EFF5] hover:bg-[#DCE9F2] border border-[#3F6885]/20 text-[#1F2421] text-xs font-semibold min-h-[42px] px-3.5 py-2 rounded-full cursor-pointer"
        >
          <Video className="w-3.5 h-3.5 text-[#3B6984]" aria-hidden="true" />
          <span>Tonton Video Animasi Terkait</span>
        </button>
      </section>

      {/* In-App Video Animation Modal */}
      <AnimatePresence>
        {isVideoOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="video-animation-drawer-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.0, ease: EASE_FLUID }}
              onClick={() => setIsVideoOpen(false)}
              className="fixed inset-0 bg-[#1F2421]/30 backdrop-blur-[4px]"
            />

            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 1.0, ease: EASE_FLUID }}
              data-testid="video-animation-drawer"
              className="relative z-10 w-full max-w-lg spatial-card rounded-3xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-matcha)]">
                    Video Animasi Pendukung
                  </p>
                  <h4
                    id="video-animation-drawer-title"
                    className="font-serif text-xl font-medium text-[var(--text-primary)] mt-0.5"
                  >
                    {animation.videoTitleHint || `Video Animasi: ${topicTitle}`}
                  </h4>
                </div>

                <button
                  type="button"
                  onClick={() => setIsVideoOpen(false)}
                  aria-label="Tutup panel video animasi"
                  className="btn-spatial inline-flex items-center justify-center min-w-[40px] min-h-[40px] -mr-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#FAF9F5] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {embedUrl ? (
                <div className="aspect-video w-full rounded-2xl overflow-hidden border border-[var(--border-hairline)] bg-[#FAF9F5]">
                  <iframe
                    src={embedUrl}
                    title={animation.videoTitleHint || topicTitle}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="spatial-butter-callout p-4 space-y-2.5">
                  <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                    Supaya langsung melihat visual gerak 3D-nya, kamu bisa buka video animasi yang paling cocok untuk topik ini di YouTube:
                  </p>
                  <div className="bg-white border border-[var(--border-hairline)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                    Kata kunci pilihan:{' '}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {animation.videoSearchQuery}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <a
                  href={searchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-spatial inline-flex items-center gap-2 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white text-xs font-medium min-h-[42px] px-4 py-2 rounded-full"
                >
                  <span>Cari Video Animasi di YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => setIsVideoOpen(false)}
                  className="btn-spatial text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[42px] px-4 rounded-full cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
