import { TimerState } from '../types/vayli';

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatCompactMinutes(totalSeconds: number): string {
  const mins = Math.ceil(Math.max(0, totalSeconds) / 60);
  return `${mins}m`;
}

export function tickTimerState(state: TimerState): {
  next: TimerState;
  completedPhase: boolean;
} {
  if (!state.running) {
    return { next: state, completedPhase: false };
  }

  if (state.mode === 'stopwatch') {
    return {
      next: { ...state, elapsedSeconds: state.elapsedSeconds + 1 },
      completedPhase: false,
    };
  }

  if (state.remainingSeconds > 1) {
    return {
      next: { ...state, remainingSeconds: state.remainingSeconds - 1 },
      completedPhase: false,
    };
  }

  // Hit zero
  if (state.mode === 'countdown') {
    return {
      next: { ...state, remainingSeconds: 0, running: false },
      completedPhase: true,
    };
  }

  // Pomodoro transition
  if (state.phase === 'focus') {
    return {
      next: {
        ...state,
        phase: 'break',
        remainingSeconds: state.breakMinutes * 60,
        running: false,
      },
      completedPhase: true,
    };
  }

  const nextSession =
    state.sessionIndex >= state.totalSessions ? 1 : state.sessionIndex + 1;
  return {
    next: {
      ...state,
      phase: 'focus',
      sessionIndex: nextSession,
      remainingSeconds: state.focusMinutes * 60,
      running: false,
    },
    completedPhase: true,
  };
}
