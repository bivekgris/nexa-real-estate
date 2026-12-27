"use client";

import { useState } from "react";
import { estimateHomeLoan, maximumHomePrice, repaymentFrequencies, type RepaymentFrequency } from "@/lib/home-loan";
import styles from "@/app/properties/[id]/property-detail.module.css";

const dollars = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
const repaymentDollars = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", minimumFractionDigits: 2 });
const labels = { monthly: "Monthly", fortnightly: "Fortnightly", weekly: "Weekly" } as const;
const frequencyOptions = Object.keys(repaymentFrequencies) as RepaymentFrequency[];

export function HomeLoanCalculator({ propertyPrice }: { propertyPrice?: number }) {
  const [price, setPrice] = useState(propertyPrice?.toString() ?? "");
  const [deposit, setDeposit] = useState(propertyPrice ? String(Math.round(propertyPrice * 0.2)) : "0");
  const [rate, setRate] = useState("6");
  const [term, setTerm] = useState("30");
  const [frequency, setFrequency] = useState<RepaymentFrequency>("monthly");
  const [year, setYear] = useState(5);
  const amount = Number(price);
  const depositAmount = Number(deposit);
  const ratePercent = Number(rate);
  const years = Number(term);
  const principal = amount - depositAmount;
  const valid = amount > 0 && amount <= maximumHomePrice && deposit !== "" && depositAmount >= 0 && principal > 0
    && rate !== "" && ratePercent >= 0 && ratePercent <= 30 && Number.isInteger(years) && years >= 1 && years <= 40;
  const estimate = valid ? estimateHomeLoan(principal, ratePercent, years, frequency) : null;
  const selectedYear = Math.min(year, years);

  return (
    <section className={styles.loan} id="loan-calculator" aria-labelledby="loan-title">
      <header className={styles.loanHeader}>
        <h2 id="loan-title">Home loan repayments</h2>
        <p>Estimate the repayments on this property in Australian dollars.</p>
      </header>
      <div className={styles.loanGrid}>
        <fieldset className={styles.loanInputs}>
          <legend className="sr-only">Home loan details</legend>
          <label>Property price ($)<input type="number" inputMode="decimal" min={1} max={maximumHomePrice} step={1} value={price} placeholder="e.g. 650000" onChange={(event) => setPrice(event.target.value)} /></label>
          <label>Deposit ($)<input type="number" inputMode="decimal" min={0} max={Math.max(0, amount - 1)} step={1} value={deposit} onChange={(event) => setDeposit(event.target.value)} /></label>
          <label>Annual interest rate (%)<input type="number" inputMode="decimal" min={0} max={30} step={0.01} value={rate} onChange={(event) => setRate(event.target.value)} /></label>
          <label>Loan term (years)<input type="number" inputMode="numeric" min={1} max={40} step={1} value={term} onChange={(event) => setTerm(event.target.value)} /></label>
          <label className={styles.loanFrequency}>Repayment frequency<select value={frequency} onChange={(event) => setFrequency(event.target.value as RepaymentFrequency)}>
            {frequencyOptions.map((option) => <option key={option} value={option}>{labels[option]}</option>)}
          </select></label>
        </fieldset>
        <div className={styles.loanResult}>
          {estimate ? (
            <>
              <p className={styles.loanTotal} aria-live="polite"><span>{labels[frequency]} repayment</span> <strong>{repaymentDollars.format(estimate.repayment)}</strong></p>
              <dl>
                {frequencyOptions.filter((option) => option !== frequency).map((option) => (
                  <div key={option}><dt>{labels[option]}</dt><dd>{repaymentDollars.format(estimateHomeLoan(principal, ratePercent, years, option).repayment)}</dd></div>
                ))}
                <div><dt>Amount borrowed</dt><dd>{dollars.format(principal)}</dd></div>
                <div><dt>Total interest</dt><dd>{dollars.format(estimate.interest)}</dd></div>
                <div><dt>Total repaid</dt><dd>{dollars.format(estimate.total)}</dd></div>
              </dl>
            </>
          ) : <p role="status">{price ? "Use a deposit below the property price, a rate from 0 to 30%, and a term from 1 to 40 years." : "Enter a property price to see your estimated repayments."}</p>}
        </div>
      </div>
      {estimate && (
        <figure className={styles.balance}>
          <figcaption>Estimated loan balance over time</figcaption>
          <div className={styles.balanceBars} aria-hidden="true">
            {estimate.balances.map((balance, index) => <span key={index} data-selected={index === selectedYear} style={{ height: `${balance / principal * 100}%` }} />)}
          </div>
          <div className={styles.balanceAxis} aria-hidden="true"><span>Start</span><span>{years} {years === 1 ? "year" : "years"}</span></div>
          <label className={styles.balanceControl}>
            <span>Balance at {selectedYear === 0 ? "the start" : `year ${selectedYear}`}</span>
            <output>{dollars.format(estimate.balances[selectedYear])}</output>
            <input type="range" min={0} max={years} value={selectedYear} aria-label="Year on the loan balance chart" aria-valuetext={`Year ${selectedYear}, ${dollars.format(estimate.balances[selectedYear])} remaining`} onChange={(event) => setYear(Number(event.target.value))} />
          </label>
        </figure>
      )}
      <p className={styles.loanAssumptions}>Estimates use principal and interest at a constant rate. Purchase costs, lender fees and changes in interest rates are excluded.</p>
    </section>
  );
}
