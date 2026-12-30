export const STUDIO_EASE = [0.22, 1, 0.36, 1];

export const PAGE_TRANSITION = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: STUDIO_EASE },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.15, ease: STUDIO_EASE },
  },
};

export const REVEAL_VIEWPORT = {
  once: true,
  amount: "some",
};

export const REVEAL_ITEM = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: STUDIO_EASE },
  },
};
