import confetti from 'canvas-confetti';

export const triggerConfetti = (originX = 0.5, originY = 0.6) => {
  const colors = ['#6366f1', '#10b981', '#f43f5e', '#fbbf24'];
  
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { x: originX, y: originY },
    colors: colors,
    disableForReducedMotion: true,
    zIndex: 9999,
  });
};

export const triggerSmallConfetti = (originX: number, originY: number) => {
  confetti({
    particleCount: 30,
    spread: 40,
    origin: { x: originX, y: originY },
    startVelocity: 20,
    gravity: 2,
    scalar: 0.5,
    disableForReducedMotion: true,
    zIndex: 9999,
  });
};