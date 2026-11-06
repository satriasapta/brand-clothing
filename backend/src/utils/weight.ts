const MIN_CHARGEABLE_WEIGHT_GRAM = 1000;
const WEIGHT_STEP_GRAM = 1000;

/** Berat ongkir: total gram dibulatkan ke atas per 1.000 gram, minimal 1.000 gram. */
export function toChargeableWeight(totalWeightGram: number): number {
  const rounded = Math.ceil(totalWeightGram / WEIGHT_STEP_GRAM) * WEIGHT_STEP_GRAM;
  return Math.max(MIN_CHARGEABLE_WEIGHT_GRAM, rounded);
}
