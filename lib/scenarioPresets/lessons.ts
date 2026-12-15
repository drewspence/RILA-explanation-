export const lessons = [
  {
    title: "What if the market goes down a little?",
    view: "explore",
    market: -0.05,
    takeaway: "The buffer covers the first part of a decline at term end.",
  },
  {
    title: "What if the market crashes?",
    view: "explore",
    market: -0.25,
    takeaway: "You bear the loss beyond the buffer.",
  },
  {
    title: "What if the market goes up?",
    view: "explore",
    market: 0.08,
    takeaway: "Participation sets your share of the gain, up to any cap.",
  },
  {
    title: "What am I giving up in exchange for protection?",
    view: "explore",
    market: 0.3,
    takeaway: "The cap limits how much of a rally you can earn.",
  },
  {
    title: "What if I need my money early?",
    view: "timing",
    market: -0.05,
    takeaway: "Check the withdrawal value and surrender charges.",
  },
  {
    title: "How much protection should I consider?",
    view: "compare",
    market: -0.25,
    takeaway: "A larger buffer may come with a lower cap.",
  },
  {
    title: "How could this fit into my portfolio?",
    view: "portfolio",
    market: -0.25,
    takeaway: "Only the RILA share gets the buffer and cap.",
  },
  {
    title: "How do different strategies work together?",
    view: "allocation",
    market: -0.18,
    takeaway: "Each strategy contributes according to its weight.",
  },
  {
    title: "How does downside protection affect compounding?",
    view: "cycle",
    market: 0,
    takeaway: "Smaller losses can help a recovery. Caps can limit growth.",
  },
] as const;
