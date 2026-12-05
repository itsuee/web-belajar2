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

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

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

  // Reset to step 0 when switching lessons
  useEffect(() => {
    setStepIdx(0);
    setIsPlaying(true);
  }, [animation.title, topicTitle]);

  // Respect prefers-reduced-motion for auto-play initial state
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
    }, 3400);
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
        className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-4 sm:p-5"
      >
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E5D6D3]">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#B36274]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Animasi Penjelasan</span>
            </div>
            <h3 className="font-serif text-lg font-medium text-[#2D2627] leading-snug mt-0.5">
              <MathText text={animation.title} />
            </h3>
            <p className="text-xs text-[#756769] leading-relaxed mt-0.5">
              <MathText text={animation.subtitle} />
            </p>
          </div>
        </div>

        {/* Interactive SVG + Framer Motion Stage */}
        <div className="mt-3.5 bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg p-3 overflow-hidden">
          <svg
            viewBox="0 0 360 176"
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`Diagram animasi ${animation.title}`}
          >
            {/* Soft Kinfolk Background Grid Accent */}
            <defs>
              <pattern
                id="kinfolk-dots"
                width="16"
                height="16"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="0.8" fill="#E5D6D3" />
              </pattern>
            </defs>
            <rect width="360" height="176" rx="8" fill="url(#kinfolk-dots)" opacity="0.55" />

            {/* Cell outer contour when cell_city */}
            {animation.sceneKind === 'cell_city' && (
              <ellipse
                cx="182"
                cy="90"
                rx="154"
                ry="72"
                fill="#FAF5F4"
                fillOpacity="0.55"
                stroke="#E5D6D3"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
            )}

            {/* Connecting Flow Edges */}
            {coords.map((from, i) => {
              const to = coords[(i + 1) % coords.length];
              if (!to || (animation.sceneKind !== 'cell_city' && i === coords.length - 1)) {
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
                    stroke={isEdgeHot ? '#B36274' : '#E5D6D3'}
                    strokeWidth={isEdgeHot ? 2.2 : 1.5}
                    strokeDasharray={isEdgeHot ? 'none' : '4 4'}
                  />
                  {isEdgeHot && isPlaying && (
                    <motion.circle
                      r="3.8"
                      fill="#B36274"
                      initial={{ cx: from.x, cy: from.y, opacity: 0.4 }}
                      animate={{
                        cx: [from.x, to.x],
                        cy: [from.y, to.y],
                        opacity: [0.35, 1, 0.35],
                      }}
                      transition={{
                        duration: 1.8,
                        repeat: Infinity,
                        ease: EASE_CALM,
                      }}
                    />
                  )}
                </g>
              );
            })}

            {/* Traveling Halo Highlight */}
            {activeCoord && (
              <motion.circle
                animate={{ cx: activeCoord.x, cy: activeCoord.y }}
                transition={{ duration: 0.55, ease: EASE_CALM }}
                r="28"
                fill="#B36274"
                fillOpacity="0.1"
                stroke="#B36274"
                strokeOpacity="0.35"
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
                    rx="10"
                    animate={{
                      scale: isActive ? 1.05 : 1,
                    }}
                    transition={{ duration: 0.35, ease: EASE_CALM }}
                    style={{ transformOrigin: `${coord.x}px ${coord.y}px` }}
                    fill={isActive ? '#B36274' : '#FFFDFB'}
                    stroke={isActive ? '#9E5162' : '#E5D6D3'}
                    strokeWidth={isActive ? 1.8 : 1.3}
                  />
                  <text
                    x={coord.x}
                    y={coord.y + 4}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill={isActive ? '#FFFDFB' : '#2D2627'}
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Animated Step Caption */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep?.id ?? stepIdx}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.28, ease: EASE_CALM }}
              className="mt-2.5 pt-2.5 border-t border-[#F0E6E4] space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#2D2627]">
                  <MathText text={currentStep?.title} />
                </p>
                {currentStep?.flowLabel && (
                  <span className="text-[11px] font-medium text-[#5C7A6B] bg-[#E7EFEA] px-2 py-0.5 rounded-full shrink-0">
                    {currentStep.flowLabel}
                  </span>
                )}
              </div>
              <p className="text-xs leading-relaxed text-[#756769]">
                <MathText text={currentStep?.caption} />
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Transport Controls + Step Scrubber */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Jeda animasi konsep' : 'Putar animasi konsep'}
              className="btn-editorial inline-flex items-center gap-1.5 bg-[#FFFDFB] hover:bg-[#FAF5F4] border border-[#E5D6D3] text-[#2D2627] text-xs font-medium min-h-[34px] px-3 rounded-lg cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-[#B36274]" aria-hidden="true" />
                  <span>Jeda</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-[#B36274]" aria-hidden="true" />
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
              className="btn-editorial inline-flex items-center justify-center bg-[#FFFDFB] hover:bg-[#FAF5F4] border border-[#E5D6D3] text-[#756769] hover:text-[#2D2627] min-w-[34px] min-h-[34px] rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Clickable Step Scrubber */}
          <div className="flex items-center gap-1" role="group" aria-label="Pilih tahap animasi">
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
                  className={`min-w-[28px] h-7 px-2 rounded-md text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#B36274] text-[#FFFDFB] font-semibold'
                      : 'bg-[#FFFDFB] border border-[#E5D6D3] text-[#756769] hover:text-[#2D2627]'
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
          className="btn-editorial mt-3 w-full inline-flex items-center justify-center gap-2 bg-[#FFFDFB] hover:bg-[#FAF5F4] border border-[#E5D6D3] text-[#B36274] hover:text-[#9E5162] text-xs font-medium min-h-[40px] px-3.5 py-2 rounded-lg cursor-pointer"
        >
          <Video className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tonton Video Animasi Terkait</span>
        </button>
      </section>

      {/* In-App Video Animation Drawer / Modal (Zero window.open) */}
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
              transition={{ duration: 0.25 }}
              onClick={() => setIsVideoOpen(false)}
              className="fixed inset-0 bg-[#2D2627]/35"
            />

            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.32, ease: EASE_CALM }}
              data-testid="video-animation-drawer"
              className="relative z-10 w-full max-w-lg bg-[#FFFDFB] border border-[#E5D6D3] rounded-xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F0E6E4]">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#B36274]">
                    Video Animasi Pendukung
                  </p>
                  <h4
                    id="video-animation-drawer-title"
                    className="font-serif text-xl font-medium text-[#2D2627] mt-0.5"
                  >
                    {animation.videoTitleHint || `Video Animasi: ${topicTitle}`}
                  </h4>
                </div>

                <button
                  type="button"
                  onClick={() => setIsVideoOpen(false)}
                  aria-label="Tutup panel video animasi"
                  className="btn-editorial inline-flex items-center justify-center min-w-[38px] min-h-[38px] rounded-lg text-[#756769] hover:text-[#2D2627] hover:bg-[#F7EFEF] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {embedUrl ? (
                <div className="aspect-video w-full rounded-lg overflow-hidden border border-[#E5D6D3] bg-[#F7EFEF]">
                  <iframe
                    src={embedUrl}
                    title={animation.videoTitleHint || topicTitle}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-lg p-4 space-y-2.5">
                  <p className="text-sm text-[#2D2627] leading-relaxed">
                    Supaya langsung melihat visual gerak 3D-nya, kamu bisa buka
                    video animasi yang paling cocok untuk topik ini di YouTube:
                  </p>
                  <div className="bg-[#FFFDFB] border border-[#E5D6D3] rounded-md px-3.5 py-2.5 text-xs text-[#756769]">
                    Kata kunci pilihan:{' '}
                    <span className="font-medium text-[#2D2627]">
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
                  className="btn-editorial inline-flex items-center gap-2 bg-[#B36274] hover:bg-[#9E5162] text-[#FFFDFB] text-xs font-medium min-h-[40px] px-4 py-2 rounded-lg"
                >
                  <span>Cari Video Animasi di YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => setIsVideoOpen(false)}
                  className="btn-editorial text-xs font-medium text-[#756769] hover:text-[#2D2627] min-h-[40px] px-3 rounded-lg cursor-pointer"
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
