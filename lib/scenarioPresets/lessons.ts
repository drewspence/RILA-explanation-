export const lessons = [
  {
    title: "What if the market goes down a little?",
    view: "explore",
    market: -0.05,
    objective:
      "See what happens when the index decline fits inside the buffer.",
    takeaway:
      "A buffer absorbs a defined first portion of an index loss at the end of the term.",
  },
  {
    title: "What if the market crashes?",
    view: "explore",
    market: -0.25,
    objective: "See how losses beyond the buffer reach the investment.",
    takeaway:
      "A buffer can soften a large decline. You still bear losses beyond it.",
  },
  {
    title: "What if the market goes up?",
    view: "explore",
    market: 0.08,
    objective: "See how a positive index return can translate into a credit.",
    takeaway:
      "Participation determines how much of a gain enters the calculation. An applicable cap sets the ceiling.",
  },
  {
    title: "What am I giving up in exchange for protection?",
    view: "explore",
    market: 0.3,
    objective:
      "Compare a strong index gain with the credit the strategy allows.",
    takeaway:
      "With a cap, some of a strong index gain may stay outside the credit.",
  },
  {
    title: "What if I need my money early?",
    view: "timing",
    market: -0.05,
    objective:
      "See when the end-of-term formula applies and what to check before withdrawing.",
    takeaway:
      "Ask for the insurer’s actual interim withdrawal value and any applicable charges.",
  },
  {
    title: "How much protection should I consider?",
    view: "compare",
    market: -0.25,
    objective:
      "Compare how two sets of terms respond when the same index moves.",
    takeaway:
      "A deeper buffer can soften a larger decline. A lower cap can also limit more of a rally.",
  },
  {
    title: "How could this fit into my portfolio?",
    view: "portfolio",
    market: -0.25,
    objective:
      "Move part of a hypothetical portfolio into the illustrated RILA and compare the result.",
    takeaway:
      "The RILA rules affect only the share allocated to it. The mix can soften losses or limit gains.",
  },
] as const;
