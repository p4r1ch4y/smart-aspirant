// canvas-confetti is loaded on first use so it stays out of the main bundle.
const loadConfetti = async () => (await import('canvas-confetti')).default;

export const triggerConfetti = async (originX = 0.5, originY = 0.6) => {
  const colors = ['#6366f1', '#10b981', '#f43f5e', '#fbbf24'];
  try {
    const confetti = await loadConfetti();
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { x: originX, y: originY },
      colors: colors,
      disableForReducedMotion: true,
      zIndex: 9999,
    });
  } catch {
    // Decoration only; never block the action that triggered it.
  }
};

export const triggerSmallConfetti = async (originX: number, originY: number) => {
  try {
    const confetti = await loadConfetti();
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
  } catch {
    // Decoration only.
  }
};
