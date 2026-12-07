import { motion } from 'motion/react';
import type { StudyBuddyMode } from '../types/study';

interface CozyStudyBuddyProps {
  mode: StudyBuddyMode;
  compact?: boolean;
}

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function CozyStudyBuddy({ mode, compact = false }: CozyStudyBuddyProps) {
  return (
    <motion.div
      data-testid="cozy-study-buddy"
      data-buddy-mode={mode}
      initial={false}
      animate={{ scale: mode === 'celebrate' ? 1.04 : 1 }}
      transition={{ duration: 1.0, ease: EASE_FLUID }}
      className={`inline-flex items-center justify-center shrink-0 select-none ${
        compact ? 'w-14 h-12' : 'w-20 h-16'
      }`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 112 88"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
      >
        {/* Warm ivory studio desk surface */}
        <rect
          x="10"
          y="64"
          width="92"
          height="10"
          rx="5"
          fill="#F7F1DF"
          stroke="#E6E7E1"
          strokeWidth="1.5"
        />
        {/* Tiny matcha ceramic desk mug during Fokus */}
        {mode === 'focus' && (
          <g>
            <rect
              x="80"
              y="52"
              width="12"
              height="12"
              rx="3.5"
              fill="#FFFFFF"
              stroke="#4A7C59"
              strokeWidth="1.4"
            />
            <path
              d="M92 55.5C94.5 55.5 95.5 57.5 95.5 59C95.5 60.5 94.5 62 92 62"
              stroke="#4A7C59"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Animated cozy bunny at the desk */}
        <g className="animate-buddy-bob">
          {/* Bunny ears */}
          <ellipse
            cx="41"
            cy="20"
            rx="6"
            ry="13"
            transform="rotate(-10 41 20)"
            fill="#FFFFFF"
            stroke="#5F6863"
            strokeWidth="1.6"
          />
          <ellipse
            cx="41.5"
            cy="20.5"
            rx="2.6"
            ry="7.5"
            transform="rotate(-10 41.5 20.5)"
            fill="#F5EAE6"
          />

          <ellipse
            cx="65"
            cy="20"
            rx="6"
            ry="13"
            transform="rotate(10 65 20)"
            fill="#FFFFFF"
            stroke="#5F6863"
            strokeWidth="1.6"
          />
          <ellipse
            cx="64.5"
            cy="20.5"
            rx="2.6"
            ry="7.5"
            transform="rotate(10 64.5 20.5)"
            fill="#F5EAE6"
          />

          {/* Bunny head & torso */}
          <path
            d="M35 45C35 33 43 26 53 26C63 26 71 33 71 45C71 54 67 64 53 64C39 64 35 54 35 45Z"
            fill="#FFFFFF"
            stroke="#5F6863"
            strokeWidth="1.6"
          />

          {/* Warm blush cheeks */}
          <ellipse cx="42.5" cy="48.5" rx="3.5" ry="2.2" fill="#D47259" opacity="0.35" />
          <ellipse cx="63.5" cy="48.5" rx="3.5" ry="2.2" fill="#D47259" opacity="0.35" />

          {/* Face expressions by mode */}
          {mode === 'focus' && (
            <g>
              <circle
                cx="46"
                cy="43"
                r="5.2"
                fill="#E8F0EA"
                fillOpacity="0.65"
                stroke="#4A7C59"
                strokeWidth="1.5"
              />
              <circle
                cx="60"
                cy="43"
                r="5.2"
                fill="#E8F0EA"
                fillOpacity="0.65"
                stroke="#4A7C59"
                strokeWidth="1.5"
              />
              <path d="M51.2 43H54.8" stroke="#4A7C59" strokeWidth="1.5" />
              <circle cx="46.2" cy="43.2" r="1.4" fill="#1F2421" />
              <circle cx="59.8" cy="43.2" r="1.4" fill="#1F2421" />
              <path
                d="M50.5 49C51.8 50.4 54.2 50.4 55.5 49"
                stroke="#1F2421"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
            </g>
          )}

          {mode === 'rest' && (
            <g>
              <path
                d="M42.5 44C44 41.8 47 41.8 48.5 44"
                stroke="#1F2421"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M57.5 44C59 41.8 62 41.8 63.5 44"
                stroke="#1F2421"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M50.5 49C52 50.6 54 50.6 55.5 49"
                stroke="#1F2421"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
            </g>
          )}

          {mode === 'celebrate' && (
            <g>
              <path
                d="M42.5 44.5C44 41.5 47.5 41.5 49 44.5"
                stroke="#1F2421"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M57 44.5C58.5 41.5 62 41.5 63.5 44.5"
                stroke="#1F2421"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M49.5 48.5C51.5 52 54.5 52 56.5 48.5"
                stroke="#D47259"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>

        {/* Desk Props by Mode */}
        {mode === 'focus' && (
          <g>
            <path
              d="M27 56H71L74 64H24L27 56Z"
              fill="#FFFFFF"
              stroke="#4A7C59"
              strokeWidth="1.4"
            />
            <line
              x1="49"
              y1="56.5"
              x2="49"
              y2="63.5"
              stroke="#E6E7E1"
              strokeWidth="1.2"
            />
            <path
              d="M66 49L74 58"
              stroke="#D47259"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        )}

        {mode === 'rest' && (
          <g>
            <rect
              x="44"
              y="52"
              width="18"
              height="12"
              rx="4"
              fill="#E8F0EA"
              stroke="#4A7C59"
              strokeWidth="1.4"
            />
            <path
              d="M62 55C65 55 66 57.5 66 58.8C66 60.4 65 62 62 62"
              stroke="#4A7C59"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d="M49 48C48.2 46 50.5 44.5 49.5 42"
              stroke="#4A7C59"
              strokeWidth="1.3"
              strokeLinecap="round"
              className="animate-tea-steam"
            />
            <path
              d="M56 48C55.2 45.8 57.5 44 56.5 41.5"
              stroke="#D47259"
              strokeWidth="1.3"
              strokeLinecap="round"
              className="animate-tea-steam"
              style={{ animationDelay: '700ms' }}
            />
          </g>
        )}

        {mode === 'celebrate' && (
          <g>
            <path
              d="M24 27C24 24.8 27 24.4 28 26.2C29 24.4 32 24.8 32 27C32 29.8 28 32.5 28 32.5C28 32.5 24 29.8 24 27Z"
              fill="#D47259"
              className="animate-heart-float"
            />
            <path
              d="M78 23C78 21.1 80.5 20.8 81.4 22.3C82.3 20.8 84.8 21.1 84.8 23C84.8 25.3 81.4 27.6 81.4 27.6C81.4 27.6 78 25.3 78 23Z"
              fill="#4A7C59"
              className="animate-heart-float"
              style={{ animationDelay: '450ms' }}
            />
            <path
              d="M27 57H71L74 64H24L27 57Z"
              fill="#FFFFFF"
              stroke="#4A7C59"
              strokeWidth="1.4"
            />
          </g>
        )}
      </svg>
    </motion.div>
  );
}
