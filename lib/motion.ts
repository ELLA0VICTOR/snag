export const ease = {
  out: [.22, 1, .36, 1], entrance: [.16, 1, .3, 1],
  inOut: [.65, 0, .35, 1], exit: [.4, 0, 1, 1],
} as const;

export const springs = {
  layout: { type: "spring", mass: 1, stiffness: 420, damping: 38 },
  toggle: { type: "spring", mass: 1, stiffness: 620, damping: 42 },
  drawer: { type: "spring", mass: 1, stiffness: 380, damping: 36 },
} as const;

export const duration = { hero: 1.1, word: .08, reveal: .9, revealPause: .12, route: .56, search: .62, count: .42, swap: .24 } as const;
export const searchHintTiming = { type: 38, variation: 40, erase: 16, full: 2200, empty: 380 } as const;
export const boardEntry = {
  tilt: { stops: [0, .32, .79, 1], values: ["0deg", "29deg", "57deg", "54deg"] },
  turn: { stops: [0, .79, 1], values: ["0deg", "-47deg", "-45deg"] },
  layers: { stops: [0, .48, 1], values: ["3.3px", "5.8px", "5px"] },
  ripple: { start: .04, stagger: .1, crest: .16, settle: .43, lift: "17px", centerLift: "20px" },
};
