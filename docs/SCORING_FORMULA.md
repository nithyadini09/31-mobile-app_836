# Household Safety Scoring Formula – HomeSafe Checklist

## Category Weights (Total: 100%)
- **Gas Safety:** 25%
- **Electrical Safety:** 25%
- **Fire Safety:** 25%
- **Child Safety:** 25%

## Item Point Values
- **Safe (`Passed`):** `1.0`
- **Needs Attention:** `0.5`
- **Unsafe (`Failed`):** `0.0`
- **Not Inspected / Uninspected:** `0.0` (never treated as safe)

## Calculation
1. **Category Score (0–100):**
   $$\text{Category Score} = \text{round}\left(\frac{\sum \text{Item Points}}{\text{Total Items in Category}} \times 100\right)$$
   - Empty categories receive `0` and are flagged `isIncomplete: true`.
2. **Overall Score (0–100):**
   $$\text{Overall Score} = \text{round}\left(\sum_{c} \text{Category Score}_c \times 0.25\right)$$
3. **Provisional Status:**
   - If any category has uninspected items (`inspected < total`), `isProvisional` is `true` and the dashboard labels the score as provisional.
4. **History:**
   - Each recalculation appends a timestamped snapshot to `SafetyScoreHistory`.
