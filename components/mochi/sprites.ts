export type MochiMood = "idle" | "blink" | "thinking" | "happy";

/** Pastel Pembe palette (mockup option A). "." is transparent. */
export const PALETTE: Record<string, string> = {
  O: "#3a2340", // outline
  F: "#fff4f8", // fur
  P: "#ff9cc5", // inner ear
  E: "#3a2340", // eyes
  W: "#ffffff", // eye shine
  C: "#ffb3d1", // cheeks
  M: "#ff7fb0", // mouth
};

const IDLE = [
  "................",
  "..O..........O..",
  ".OPO........OPO.",
  ".OPPO......OPPO.",
  ".OFFFOOOOOOFFFO.",
  "OFFFFFFFFFFFFFFO",
  "OFFFFFFFFFFFFFFO",
  "OFFEWFFFFFFEWFFO",
  "OFFEEFFFFFFEEFFO",
  "OFCCFFFMMFFFCCFO",
  "OFFFFFFFFFFFFFFO",
  ".OFFFFFFFFFFFFO.",
  "..OOFFFFFFFFOO..",
  "...OFFOOOOFFO...",
  "...OFFO..OFFO...",
  "....OO....OO....",
];

function withRows(base: string[], rows: Record<number, string>): string[] {
  return base.map((row, i) => rows[i] ?? row);
}

export const SPRITES: Record<MochiMood, string[]> = {
  idle: IDLE,
  blink: withRows(IDLE, {
    7: "OFFFFFFFFFFFFFFO",
    8: "OFFEEFFFFFFEEFFO",
  }),
  happy: withRows(IDLE, {
    7: "OFFFEFFFFFFFEFFO",
    8: "OFFEFEFFFFFEFEFO",
    9: "OFCCFFMMMMFFCCFO",
  }),
  thinking: withRows(IDLE, {
    0: "..........E.E.E.",
    7: "OFFEEFFFFFFEEFFO",
    8: "OFFEWFFFFFFEWFFO",
  }),
};
