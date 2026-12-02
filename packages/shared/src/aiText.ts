// Cleans AI-written text before it is shown. Some models write formulas in
// LaTeX (\[ \frac{233}{4333} \times 100 \]) even when told not to, and neither
// app can display LaTeX, so it would show as raw symbols. This turns the
// common pieces into plain math: \frac{a}{b} -> a ÷ b, \times -> ×, and the
// \[ \] / \( \) markers are removed. Used by every place that shows AI text.

export function plainMath(text: string): string {
  let out = text;
  // \text{savings rate} -> savings rate (first, so \frac sees plain words)
  out = out.replace(/\\text\{([^{}]*)\}/g, "$1");
  // \frac{a}{b} -> a ÷ b. Repeated, for a fraction inside a fraction.
  for (let i = 0; i < 3; i++) {
    out = out.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1 ÷ $2");
  }
  out = out
    .replace(/\\left|\\right/g, "")
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\approx/g, "≈")
    .replace(/\\cdot/g, "·")
    .replace(/\\%/g, "%")
    .replace(/\\\$/g, "$")
    // The display markers themselves.
    .replace(/\\\[|\\\]|\\\(|\\\)/g, "");
  return out;
}
