// What a monthly investment could grow to. One calculation for both SIP calculators, so a headline and its chart always agree.

export interface GrowthInput {
  monthly: number;
  /** Expected yearly return, in percent. */
  rate: number;
  years: number;
  /** How much the monthly amount rises each year, in percent. */
  stepUp?: number;
}

export interface GrowthPoint { year: number; invested: number; growth: number; value: number }

/** Each instalment goes in at the start of its month, the way Indian SIP calculators count it. */
export function projectGrowth({ monthly, rate, years, stepUp = 0 }: GrowthInput) {
  const monthlyRate = rate / 1200;
  const points: GrowthPoint[] = [{ year: 0, invested: 0, growth: 0, value: 0 }];
  let instalment = monthly;
  let invested = 0;
  let value = 0;
  for (let year = 1; year <= years; year += 1) {
    for (let month = 0; month < 12; month += 1) {
      invested += instalment;
      value = (value + instalment) * (1 + monthlyRate);
    }
    points.push({ year, invested: Math.round(invested), growth: Math.round(value) - Math.round(invested), value: Math.round(value) });
    instalment *= 1 + stepUp / 100;
  }
  const { invested: totalInvested, growth, value: futureValue } = points[points.length - 1];
  return { points, totalInvested, growth, futureValue };
}
