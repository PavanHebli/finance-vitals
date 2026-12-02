// Tests for cleaning AI text. Run with: bash packages/shared/test.sh
const test = require("node:test");
const assert = require("node:assert/strict");
const { plainMath } = require("../.test-build/aiText.js");

test("a LaTeX formula becomes plain math", () => {
  const input = String.raw`\[ \text{Savings Rate} = \left( \frac{233}{4333} \right) \times 100 \approx 5.4\% \]`;
  assert.equal(plainMath(input).trim(), "Savings Rate = ( 233 ÷ 4333 ) × 100 ≈ 5.4%");
});

test("a fraction with words inside", () => {
  const input = String.raw`\frac{(\text{take-home pay} - \text{expenses})}{\text{take-home pay}}`;
  assert.equal(plainMath(input), "(take-home pay - expenses) ÷ take-home pay");
});

test("normal text, bold and dollar amounts are left alone", () => {
  const input = "Your **savings rate** is 5.4%, about $233 a month.";
  assert.equal(plainMath(input), input);
});
