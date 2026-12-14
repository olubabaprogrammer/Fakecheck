export const ANATOMY_COPY = {
  kicker: "FAKECHECK / ANATOMY",
  heading: "Layers of a coded pack",
  title: ["Every layer.", "One code."],
} as const;

export const EXPLODED_SIZE = {
  width: 1344,
  height: 756,
} as const;

export const ANATOMY_PARTS = [
  {
    id: "carton",
    number: "01",
    name: "Outer pack",
    description: "The carton every unit ships in.",
    anchor: { x: 0.7924107142857143, y: 0.3968253968253968 },
    label: { x: 0.79, y: 0.3, attach: "left" },
    tabletSide: "above",
  },
  {
    id: "sleeve",
    number: "02",
    name: "Printed sleeve",
    description: "The brand's printed band around the carton.",
    anchor: { x: 0.588, y: 0.536 },
    label: { x: 0.44, y: 0.76, attach: "top" },
    tabletSide: "below",
  },
  {
    id: "qr",
    number: "03",
    name: "QR code",
    description: "Scan it with any phone to check the pack.",
    anchor: { x: 0.442, y: 0.357 },
    label: { x: 0.4, y: 0.12, attach: "bottom" },
    tabletSide: "above",
  },
  {
    id: "scratch",
    number: "04",
    name: "Scratch panel",
    description: "Hides the printed code until you scratch it.",
    anchor: { x: 0.316, y: 0.459 },
    label: { x: 0.045, y: 0.36, attach: "right" },
    tabletSide: "below",
  },
  {
    id: "blister",
    number: "05",
    name: "Blister pack",
    description:
      "The product itself. A code proves scan history, not safety.",
    anchor: { x: 0.248, y: 0.628 },
    label: { x: 0.22, y: 0.76, attach: "top" },
    tabletSide: "below",
  },
] as const;

export const ANATOMY_TIMING = {
  desktop: {
    shutterEnd: 128,
    dissolveStart: 148,
    dissolveEnd: 244,
    titleInStart: 140,
    titleInEnd: 168,
    titleOutStart: 200,
    titleOutEnd: 232,
    labelStart: 236,
    labelEnd: 274,
    scrollEnd: 320,
  },
  phone: {
    shutterEnd: 104,
    dissolveStart: 122,
    dissolveEnd: 208,
    titleInStart: 116,
    titleInEnd: 142,
    titleOutStart: 176,
    titleOutEnd: 204,
    labelStart: 204,
    labelEnd: 240,
    scrollEnd: 300,
  },
} as const;

export const LABEL_REVEAL = {
  stagger: 0.085,
  duration: 0.62,
} as const;

export const LABEL_RISE = {
  desktop: 9,
  phone: 6,
} as const;

export const LEADER_MODE = {
  minWidth: 1100,
  minAspectRatio: 1.4,
} as const;

export const TABLET_MODE = {
  minWidth: 701,
} as const;

export const TABLET_LABEL = {
  rowGap: 8,
  columnGap: 12,
  pictureGap: 14,
} as const;

export const PHONE_MODE = {
  maxWidth: 700,
} as const;

export const PHONE_MARKER = {
  edgeInset: 8,
  rise: 4,
} as const;

export const LEADER_ELBOW_RATIO = 0.4;
export const LEADER_ELBOW_MIN = 18;
export const LABEL_EDGE_GAP = 20;
export const LABEL_HEADER_GAP = 12;

export type AnatomyPart = (typeof ANATOMY_PARTS)[number];
export type AnatomyPartId = AnatomyPart["id"];
export type LabelAttach = AnatomyPart["label"]["attach"];
export type TabletSide = AnatomyPart["tabletSide"];
