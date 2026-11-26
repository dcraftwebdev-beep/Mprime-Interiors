// Spring timings for the image compare slider (components/ui/image-compare.tsx).
// snappy: the divider gliding to a press or a key; morph: the handle changing shape and the divider turning.
export const motionTokens = {
  spring: {
    snappy: { type: 'spring' as const, visualDuration: 0.32, bounce: 0.12 },
    morph: { type: 'spring' as const, visualDuration: 0.45, bounce: 0.18 },
  },
};
