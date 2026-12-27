export const repaymentFrequencies = { monthly: 12, fortnightly: 26, weekly: 52 } as const;
export type RepaymentFrequency = keyof typeof repaymentFrequencies;

export const maximumHomePrice = 100_000_000;

export function numericListingPrice(displayPrice: string) {
  const match = /^\$?\s*(\d+|\d{1,3}(?:,\d{3})+)(?:\.00)?$/.exec(displayPrice.trim());
  const price = Number(match?.[1].replaceAll(",", ""));
  return price > 0 && price <= maximumHomePrice ? price : undefined;
}

export function estimateHomeLoan(principal: number, annualRate: number, years: number, frequency: RepaymentFrequency) {
  const periodsPerYear = repaymentFrequencies[frequency];
  const periods = years * periodsPerYear;
  const rate = annualRate / 100 / periodsPerYear;
  const discount = Math.log1p(rate);
  const repayment = rate === 0 ? principal / periods : principal * rate / -Math.expm1(-periods * discount);
  const total = repayment * periods;
  const balances = Array.from({ length: years + 1 }, (_, year) => {
    if (year === 0) return principal;
    if (year === years) return 0;
    const remaining = periods - year * periodsPerYear;
    return rate === 0 ? repayment * remaining : repayment * -Math.expm1(-remaining * discount) / rate;
  });

  return { repayment, total, interest: Math.max(0, total - principal), balances };
}
