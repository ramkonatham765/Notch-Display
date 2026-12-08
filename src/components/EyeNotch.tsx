import React, { useEffect, useRef, useState } from 'react';
import { EyeMood, NotchTaskAnimation } from '../types/vayli';
import { computeEyeGaze } from '../utils/notch';

interface EyeNotchProps {
  mood: EyeMood;
  taskAnimation?: NotchTaskAnimation;
  expanded?: boolean;
  onCycleMood?: () => void;
  size?: 'normal' | 'mini';
}

export const EyeNotch: React.FC<EyeNotchProps> = ({
  mood,
  taskAnimation = 'none',
  onCycleMood,
  size = 'normal',
}) => {
  const containerRef = useRef<HTMLButtonElement>(null);
  const [gaze, setGaze] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [idleOffset, setIdleOffset] = useState<{ dx: number; dy: number }>({
    dx: 0,
    dy: 0,
  });
  const [blinkState, setBlinkState] = useState<'open' | 'squint' | 'closed'>('open');
  const [squish, setSquish] = useState(false);
  const lastMouseMoveRef = useRef<number>(Date.now());

  // Cursor gaze tracking
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      lastMouseMoveRef.current = Date.now();
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      setGaze(computeEyeGaze(e.clientX, e.clientY, cx, cy, 4.2));
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Organic idle saccades (eyes subtly look around if cursor hasn't moved recently)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (Date.now() - lastMouseMoveRef.current < 2200) {
        setIdleOffset({ dx: 0, dy: 0 });
        return;
      }
      const glances = [
        { dx: -2.8, dy: 0.4 },
        { dx: 2.8, dy: -0.4 },
        { dx: 0, dy: 0 },
        { dx: 1.6, dy: 1.2 },
        { dx: -1.6, dy: -0.8 },
      ];
      setIdleOffset(glances[Math.floor(Math.random() * glances.length)]);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  // Natural double & single blinks
  useEffect(() => {
    let t1: number | undefined;
    let t2: number | undefined;
    const interval = window.setInterval(() => {
      setBlinkState('closed');
      t1 = window.setTimeout(() => {
        setBlinkState('open');
        // Occasional quick double-blink
        if (Math.random() > 0.62) {
          t2 = window.setTimeout(() => {
            setBlinkState('closed');
            window.setTimeout(() => setBlinkState('open'), 115);
          }, 150);
        }
      }, 125);
    }, 3400);
    return () => {
      window.clearInterval(interval);
      if (t1) window.clearTimeout(t1);
      if (t2) window.clearTimeout(t2);
    };
  }, []);

  const isMini = size === 'mini';
  const effectiveDx =
    taskAnimation === 'water'
      ? 2.2
      : Date.now() - lastMouseMoveRef.current < 2200
      ? gaze.dx
      : idleOffset.dx;
  const effectiveDy =
    taskAnimation === 'water'
      ? 1.5
      : Date.now() - lastMouseMoveRef.current < 2200
      ? gaze.dy * 0.7
      : idleOffset.dy;

  // Vayli signature white glowing capsule robot eyes
  const eyeColor =
    taskAnimation === 'water'
      ? '#7DD3FC'
      : taskAnimation === 'alarm'
      ? '#FDE047'
      : taskAnimation === 'charging'
      ? '#6EE7B7'
      : '#FFFFFF';

  const isHappyArc =
    taskAnimation === 'water' ||
    taskAnimation === 'charging' ||
    mood === 'happy';

  const renderSingleEye = (index: number) => {
    if (isMini) {
      return (
        <span
          key={index}
          className="block rounded-full transition-all duration-150"
          style={{
            width: 4.5,
            height: blinkState === 'closed' ? 1.5 : 8.5,
            backgroundColor: eyeColor,
          }}
        />
      );
    }

    // Happy / Drinking crescent eyes (^ ^)
    if (isHappyArc && blinkState !== 'closed') {
      return (
        <svg
          key={index}
          viewBox="0 0 18 22"
          className="h-[22px] w-[14px] overflow-visible transition-transform duration-150"
          style={{
            transform: `translate(${effectiveDx * 0.85}px, ${effectiveDy * 0.7}px)`,
          }}
        >
          <path
            d="M 2 13 Q 9 4 16 13"
            fill="none"
            stroke={eyeColor}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </svg>
      );
    }

    const baseHeight =
      blinkState === 'closed'
        ? 2.5
        : mood === 'sleepy'
        ? 7
        : mood === 'focused'
        ? 12
        : taskAnimation === 'alarm'
        ? 20
        : 18;

    const baseWidth =
      mood === 'focused' ? 10 : taskAnimation === 'alarm' ? 10 : 8.5;

    return (
      <span
        key={index}
        className={`relative block rounded-full transition-all duration-150 ease-out ${
          blinkState === 'open' && !squish ? 'animate-eye-breathe' : ''
        }`}
        style={{
          width: baseWidth,
          height: squish ? Math.max(4, baseHeight * 0.55) : baseHeight,
          backgroundColor: eyeColor,
          boxShadow: `0 0 10px ${eyeColor}55`,
          transform: `translate(${effectiveDx}px, ${
            mood === 'sleepy' ? 2.5 : effectiveDy
          }px) ${
            mood === 'curious' && index === 1 && !squish
              ? 'scaleY(1.06)'
              : ''
          }`,
        }}
      >
        {/* Subtle inner specular depth when wide */}
        {blinkState === 'open' && baseHeight >= 14 && (
          <span className="absolute right-1 top-1.5 block h-1.5 w-1 rounded-full bg-sky-200/40" />
        )}
      </span>
    );
  };

  if (isMini) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-6 w-7 items-center justify-center gap-1 rounded-lg bg-[#16181F] ring-1 ring-white/15"
      >
        {[0, 1].map((i) => renderSingleEye(i))}
      </span>
    );
  }

  return (
    <button
      ref={containerRef}
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setSquish(true);
        window.setTimeout(() => setSquish(false), 180);
        onCycleMood?.();
      }}
      title={`Eye Notch (${mood}) — click to cycle expression`}
      aria-label={`Eye Notch display, mood ${mood}, click to change expression`}
      data-testid="eye-notch-display"
      data-mood={mood}
      data-task-animation={taskAnimation}
      className={`group relative flex items-center justify-center gap-2.5 rounded-xl px-2 py-1 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
        taskAnimation === 'alarm' ? 'animate-alarm-shake' : ''
      }`}
    >
      {/* Living Pill Eyes */}
      <span className="flex items-center justify-center gap-2.5">
        {[0, 1].map((idx) => renderSingleEye(idx))}
      </span>

      {/* Task-specific Bot Prop Animations */}
      {taskAnimation === 'water' && (
        <span
          aria-hidden="true"
          data-testid="eye-task-water"
          className="relative ml-0.5 flex items-center"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 animate-sip-cup overflow-visible"
          >
            {/* Tilting Glass of Water */}
            <path
              d="M6 5 L18 5 L16 20 L8 20 Z"
              fill="rgba(56, 189, 248, 0.25)"
              stroke="#7DD3FC"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M7.3 10.5 L16.7 10.5 L15.7 19 L8.3 19 Z"
              fill="#38BDF8"
            />
          </svg>
          <span className="absolute -top-1 left-1 h-1.5 w-1.5 rounded-full bg-sky-300 animate-water-drop" />
        </span>
      )}

      {taskAnimation === 'alarm' && (
        <span
          aria-hidden="true"
          data-testid="eye-task-alarm"
          className="relative ml-0.5 flex items-center justify-center"
        >
          <span className="absolute h-5 w-5 rounded-full border border-amber-400/70 animate-wave-pulse" />
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 animate-alarm-ring text-amber-300"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </span>
      )}

      {taskAnimation === 'calendar' && (
        <span
          aria-hidden="true"
          data-testid="eye-task-calendar"
          className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-[4px] border border-sky-400/70 bg-sky-500/20 font-mono text-[9px] font-bold text-sky-200 animate-pulse"
        >
          {new Date().getDate()}
        </span>
      )}

      {taskAnimation === 'charging' && (
        <span
          aria-hidden="true"
          data-testid="eye-task-charging"
          className="ml-0.5 text-emerald-300 animate-pulse"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4 fill-current">
            <path d="M9.5 1L3 9h4.5L6.5 15 13 7H8.5L9.5 1z" />
          </svg>
        </span>
      )}

      {mood === 'sleepy' && taskAnimation === 'none' && (
        <span
          aria-hidden="true"
          className="ml-0.5 font-mono text-[10px] font-semibold text-slate-400 animate-pulse"
        >
          z
        </span>
      )}
    </button>
  );
};
