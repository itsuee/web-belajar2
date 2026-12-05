import { AnimatePresence, motion } from 'motion/react';
import type { StudyBuddyMode } from '../types/study';

interface CozyStudyBuddyProps {
  mode: StudyBuddyMode;
  compact?: boolean;
  showLabel?: boolean;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

const MODE_COPY: Record<
  StudyBuddyMode,
  { badge: string; ariaLabel: string }
> = {
  focus: {
    badge: 'Teman belajarmu lagi fokus menulis pakai kacamata',
    ariaLabel:
      'Ilustrasi kelinci kecil memakai kacamata sedang fokus menulis di meja belajar',
  },
  rest: {
    badge: 'Lagi rehat sejenak menyeruput teh hangat',
    ariaLabel:
      'Ilustrasi kelinci kecil sedang beristirahat sambil menikmati secangkir teh hangat',
  },
  celebrate: {
    badge: 'Yeay! Satu pencapaian belajar selesai dengan manis',
    ariaLabel:
      'Ilustrasi kelinci kecil merayakan pencapaian belajarmu dengan hati kecil',
  },
};

export function CozyStudyBuddy({
  mode,
  compact = false,
  showLabel = true,
}: CozyStudyBuddyProps) {
  const copy = MODE_COPY[mode];

  return (
    <div
      data-testid="cozy-study-buddy"
      data-buddy-mode={mode}
      className={`inline-flex ${
        compact ? 'flex-row items-center gap-3' : 'flex-col items-center gap-1.5'
      }`}
    >
      <div
        className={`relative flex items-center justify-center ${
          compact ? 'w-[92px] h-[64px]' : 'w-[144px] h-[94px]'
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ opacity: 0, scale: 0.94, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -3 }}
            transition={{ duration: 0.35, ease: EASE_CALM }}
            className="w-full h-full flex items-center justify-center"
          >
            <svg
              viewBox="0 0 180 118"
              role="img"
              aria-label={copy.ariaLabel}
              className="w-full h-full overflow-visible"
            >
              {/* Soft blush halo behind buddy */}
              <ellipse
                cx="90"
                cy="66"
                rx="58"
                ry="38"
                fill={mode === 'rest' ? '#EEF4F1' : '#F8ECEF'}
              />

              {/* Tiny desk lamp on the left */}
              <g stroke="#8E6F79" strokeWidth="2" strokeLinecap="round">
                <path d="M26 92 L26 56 L38 48" fill="none" />
                <path d="M18 92 H34" />
              </g>
              <path
                d="M32 46 C36 40 46 42 48 50 Z"
                fill={mode === 'rest' ? '#DCE8E2' : '#E7B9C6'}
                stroke="#6E5B61"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {mode === 'focus' && (
                <path
                  d="M35 51 L29 70 L53 70 L46 51 Z"
                  fill="#FDF2C8"
                  opacity="0.45"
                />
              )}

              {/* Celebrating floating hearts */}
              {mode === 'celebrate' && (
                <g aria-hidden="true">
                  <path
                    className="animate-heart-float"
                    d="M44 31 C44 27 49 26 51 29.5 C53 26 58 27 58 31 C58 36 51 40 51 40 C51 40 44 36 44 31 Z"
                    fill="#C97A7E"
                  />
                  <path
                    className="animate-heart-float"
                    style={{ animationDelay: '0.5s' }}
                    d="M126 24 C126 20 132 19 134 23 C136 19 142 20 142 24 C142 29.5 134 34 134 34 C134 34 126 29.5 126 24 Z"
                    fill="#B85D74"
                  />
                  <path
                    className="animate-heart-float"
                    style={{ animationDelay: '1s' }}
                    d="M90 11 C90 8.2 94 7.4 95.5 10 C97 7.4 101 8.2 101 11 C101 14.8 95.5 18 95.5 18 C95.5 18 90 14.8 90 11 Z"
                    fill="#DF95A5"
                  />
                </g>
              )}

              {/* Chibi Bunny Character */}
              <g className="animate-buddy-bob">
                {/* Left & Right Bunny Ears */}
                <g>
                  <ellipse
                    cx="73"
                    cy="28"
                    rx="7.5"
                    ry="19"
                    transform={
                      mode === 'celebrate'
                        ? 'rotate(-14 73 28)'
                        : 'rotate(-8 73 28)'
                    }
                    fill="#FFFBFB"
                    stroke="#5B484F"
                    strokeWidth="2"
                  />
                  <ellipse
                    cx="73"
                    cy="29"
                    rx="3.8"
                    ry="12.5"
                    transform={
                      mode === 'celebrate'
                        ? 'rotate(-14 73 28)'
                        : 'rotate(-8 73 28)'
                    }
                    fill="#F3C9D4"
                  />

                  <ellipse
                    cx="107"
                    cy="28"
                    rx="7.5"
                    ry="19"
                    transform={
                      mode === 'celebrate'
                        ? 'rotate(14 107 28)'
                        : 'rotate(8 107 28)'
                    }
                    fill="#FFFBFB"
                    stroke="#5B484F"
                    strokeWidth="2"
                  />
                  <ellipse
                    cx="107"
                    cy="29"
                    rx="3.8"
                    ry="12.5"
                    transform={
                      mode === 'celebrate'
                        ? 'rotate(14 107 28)'
                        : 'rotate(8 107 28)'
                    }
                    fill="#F3C9D4"
                  />
                </g>

                {/* Cozy Knit Sweater Body */}
                <path
                  d="M65 89 C65 73 74 68 90 68 C106 68 115 73 115 89 Z"
                  fill={mode === 'rest' ? '#95B5A6' : '#D98CA0'}
                  stroke="#5B484F"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {/* Sweater collar */}
                <path
                  d="M78 70 Q90 76 102 70"
                  fill="none"
                  stroke="#FFFBFB"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />

                {/* Round Chibi Head */}
                <ellipse
                  cx="90"
                  cy="54"
                  rx="24"
                  ry="20"
                  fill="#FFFBFB"
                  stroke="#5B484F"
                  strokeWidth="2"
                />

                {/* Rosy Cheeks */}
                <ellipse cx="73" cy="58" rx="4.2" ry="2.4" fill="#F2BAC8" />
                <ellipse cx="107" cy="58" rx="4.2" ry="2.4" fill="#F2BAC8" />

                {/* Facial Expressions */}
                {mode === 'focus' && (
                  <g>
                    {/* Tiny round rose glasses */}
                    <circle
                      cx="80.5"
                      cy="53"
                      r="6"
                      fill="#FDF7F8"
                      fillOpacity="0.45"
                      stroke="#8E5665"
                      strokeWidth="1.8"
                    />
                    <circle
                      cx="99.5"
                      cy="53"
                      r="6"
                      fill="#FDF7F8"
                      fillOpacity="0.45"
                      stroke="#8E5665"
                      strokeWidth="1.8"
                    />
                    <line
                      x1="86.5"
                      y1="53"
                      x2="93.5"
                      y2="53"
                      stroke="#8E5665"
                      strokeWidth="1.8"
                    />
                    {/* Focused eyes */}
                    <circle cx="80.5" cy="53.5" r="2.1" fill="#2E2327" />
                    <circle cx="99.5" cy="53.5" r="2.1" fill="#2E2327" />
                    {/* Tiny nose & gentle smile */}
                    <path
                      d="M87.5 57.5 Q90 60 92.5 57.5"
                      fill="none"
                      stroke="#5B484F"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {mode === 'rest' && (
                  <g>
                    {/* Peaceful closed-arc eyes sipping tea */}
                    <path
                      d="M76 53 Q80.5 49.5 85 53"
                      fill="none"
                      stroke="#2E2327"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M95 53 Q99.5 49.5 104 53"
                      fill="none"
                      stroke="#2E2327"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M87.5 57.5 Q90 60 92.5 57.5"
                      fill="none"
                      stroke="#5B484F"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {mode === 'celebrate' && (
                  <g>
                    {/* Happy bright curved eyes & open smile */}
                    <path
                      d="M75.5 53.5 Q80.5 48.5 85.5 53.5"
                      fill="none"
                      stroke="#2E2327"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                    <path
                      d="M94.5 53.5 Q99.5 48.5 104.5 53.5"
                      fill="none"
                      stroke="#2E2327"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                    <path
                      d="M86.5 57 Q90 62 93.5 57 Z"
                      fill="#C97A7E"
                      stroke="#5B484F"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                  </g>
                )}

                {/* Arms & Hands per state */}
                {mode === 'focus' && (
                  <g>
                    <circle
                      cx="72"
                      cy="84"
                      r="4.8"
                      fill="#FFFBFB"
                      stroke="#5B484F"
                      strokeWidth="1.8"
                    />
                    <circle
                      cx="106"
                      cy="84"
                      r="4.8"
                      fill="#FFFBFB"
                      stroke="#5B484F"
                      strokeWidth="1.8"
                    />
                    {/* Tiny rose pencil held in paw */}
                    <line
                      x1="104"
                      y1="84"
                      x2="114"
                      y2="76"
                      stroke="#B85D74"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <circle cx="103" cy="85" r="1.3" fill="#2E2327" />
                  </g>
                )}

                {mode === 'rest' && (
                  <g>
                    {/* Warm ceramic teacup & steam */}
                    <g className="animate-tea-steam">
                      <path
                        d="M86 73 C84 69 88 67 86 63"
                        fill="none"
                        stroke="#9EB8AC"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                      <path
                        d="M94 73 C92 69 96 67 94 63"
                        fill="none"
                        stroke="#9EB8AC"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </g>
                    <path
                      d="M81 78 H99 V85 C99 89 95 91 90 91 C85 91 81 89 81 85 Z"
                      fill="#FDF7F8"
                      stroke="#5B484F"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M99 80 C103 80 103 86 99 86"
                      fill="none"
                      stroke="#5B484F"
                      strokeWidth="1.8"
                    />
                    <circle
                      cx="79"
                      cy="84"
                      r="4.4"
                      fill="#FFFBFB"
                      stroke="#5B484F"
                      strokeWidth="1.8"
                    />
                    <circle
                      cx="101"
                      cy="84"
                      r="4.4"
                      fill="#FFFBFB"
                      stroke="#5B484F"
                      strokeWidth="1.8"
                    />
                  </g>
                )}

                {mode === 'celebrate' && (
                  <g>
                    {/* Raised cheerful paws */}
                    <path
                      d="M68 78 L58 66"
                      stroke="#D98CA0"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="57"
                      cy="64"
                      r="5"
                      fill="#FFFBFB"
                      stroke="#5B484F"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M112 78 L122 66"
                      stroke="#D98CA0"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="123"
                      cy="64"
                      r="5"
                      fill="#FFFBFB"
                      stroke="#5B484F"
                      strokeWidth="1.8"
                    />
                  </g>
                )}
              </g>

              {/* Minimalist Wooden Study Desk Surface */}
              <rect
                x="12"
                y="90"
                width="156"
                height="9"
                rx="4.5"
                fill="#EFE1E5"
                stroke="#6E5B61"
                strokeWidth="1.8"
              />

              {/* Desk props: Open notebook during focus/celebrate, small book stack during rest */}
              {mode === 'rest' ? (
                <g>
                  <rect
                    x="124"
                    y="83"
                    width="24"
                    height="6"
                    rx="2"
                    fill="#E9CBD3"
                    stroke="#6E5B61"
                    strokeWidth="1.5"
                  />
                  <rect
                    x="127"
                    y="77"
                    width="20"
                    height="6"
                    rx="2"
                    fill="#DCE8E2"
                    stroke="#6E5B61"
                    strokeWidth="1.5"
                  />
                </g>
              ) : (
                <g>
                  <path
                    d="M68 89 Q79 86 90 89 Q101 86 112 89 L114 91 H66 Z"
                    fill="#FFFBFB"
                    stroke="#6E5B61"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <rect
                    x="130"
                    y="79"
                    width="14"
                    height="11"
                    rx="3"
                    fill="#F8ECEF"
                    stroke="#6E5B61"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M137 79 V74 M134 76 C134 73 137 72 137 75 C137 72 140 73 140 76"
                    fill="none"
                    stroke="#4F7365"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </g>
              )}
            </svg>
          </motion.div>
        </AnimatePresence>
      </div>

      {showLabel && (
        <span
          className={`text-[11px] font-medium ${
            mode === 'rest'
              ? 'text-[#5C7A6B]'
              : mode === 'celebrate'
              ? 'text-[#B36274]'
              : 'text-[#756769]'
          }`}
        >
          {copy.badge}
        </span>
      )}
    </div>
  );
}
