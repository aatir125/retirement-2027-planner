/* Retirement 2027 Planner — shared logic (pure functions, no DOM).
   Figures: IRS IR-2026-133 / Rev. Proc. 2026-35 (5 Nov 2026) for 2027;
   Rev. Proc. 2025-32 / IRS Notice 2024-80 for 2026; IRS Notice 2026-66
   for 2027 retirement-plan limits; SSA Federal Register notice
   91 FR 67380 (26 Oct 2026) for 2027 bend points; IRS Publication 590-B,
   Appendix B, Table III (Uniform Lifetime Table, in effect since 2022).
   UMD export so node can require() it for tests. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RetirementTools = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function round2(x) { return Math.round(x * 100) / 100; }
  function money(x) {
    return '$' + round2(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /* ---------- Contribution limits ---------- */
  // 2027: IRS Notice 2026-66 (12 Nov 2026). 2026: IRS Notice 2024-80.
  var LIMITS = {
    2026: { k401: 24500, k401Catch50: 8000, k401Catch6063: 11250, ira: 7000, iraCatch50: 1000,
            hsaSelf: 4400, hsaFamily: 8750, hsaCatch55: 1000, fsa: 3400, fsaCarryover: 680 },
    2027: { k401: 25500, k401Catch50: 8000, k401Catch6063: 11250, ira: 7500, iraCatch50: 1000,
            hsaSelf: 4500, hsaFamily: 9000, hsaCatch55: 1000, fsa: 3500, fsaCarryover: 700 }
  };

  // plan: '401k' | 'ira'. Returns {base, catchUp, total, catchUpLabel}
  function contributionLimit(plan, age, year) {
    var L = LIMITS[year];
    if (!L) throw new Error('Year must be 2026 or 2027');
    age = Math.floor(age);
    var base, catchUp = 0, label = 'No catch-up contribution at this age';
    if (plan === '401k') {
      base = L.k401;
      if (age >= 60 && age <= 63) { catchUp = L.k401Catch6063; label = 'Age 60–63 catch-up (SECURE 2.0)'; }
      else if (age >= 50) { catchUp = L.k401Catch50; label = 'Age 50+ catch-up'; }
    } else if (plan === 'ira') {
      base = L.ira;
      if (age >= 50) { catchUp = L.iraCatch50; label = 'Age 50+ catch-up'; }
    } else throw new Error('Plan must be 401k or ira');
    return { base: base, catchUp: catchUp, total: base + catchUp, catchUpLabel: label };
  }

  /* ---------- Federal tax brackets & standard deduction ---------- */
  // 2027: IRS Rev. Proc. 2026-35, section 3.01 (tables) & 3.15 (standard
  // deduction), announced 5 Nov 2026 in IR-2026-133.
  // 2026: IRS Rev. Proc. 2025-32, section 4.01 & standard deduction.
  // Each bracket: [top of bracket (taxable income), rate]. Last top = Infinity.
  var BRACKETS = {
    2027: {
      single:     [[12800, .10], [52025, .12], [109125, .22], [208325, .24], [264550, .32], [661375, .35], [Infinity, .37]],
      joint:      [[25600, .10], [104050, .12], [218250, .22], [416650, .24], [529100, .32], [793650, .35], [Infinity, .37]],
      head:       [[18250, .10], [69650, .12], [109100, .22], [208300, .24], [264550, .32], [661350, .35], [Infinity, .37]],
      separate:   [[12800, .10], [52025, .12], [109125, .22], [208325, .24], [264550, .32], [396825, .35], [Infinity, .37]]
    },
    2026: {
      single:     [[12400, .10], [50400, .12], [105700, .22], [201775, .24], [256225, .32], [640600, .35], [Infinity, .37]],
      joint:      [[24800, .10], [100800, .12], [211400, .22], [403550, .24], [512450, .32], [768700, .35], [Infinity, .37]],
      head:       [[17700, .10], [67450, .12], [105700, .22], [201750, .24], [256200, .32], [640600, .35], [Infinity, .37]],
      separate:   [[12400, .10], [50400, .12], [105700, .22], [201775, .24], [256225, .32], [384350, .35], [Infinity, .37]]
    }
  };
  var STD_DEDUCTION = {
    2027: { single: 16600, joint: 33200, head: 24925, separate: 16600 },
    2026: { single: 16100, joint: 32200, head: 24150, separate: 16100 }
  };

  function taxOnTaxableIncome(taxable, status, year) {
    var table = BRACKETS[year][status];
    if (!table) throw new Error('Unknown filing status or year');
    var tax = 0, prev = 0, marginal = 0.10;
    for (var i = 0; i < table.length; i++) {
      var top = table[i][0], rate = table[i][1];
      if (taxable <= prev) break;
      var inBracket = Math.min(taxable, top) - prev;
      tax += inBracket * rate;
      if (taxable > prev) marginal = rate;
      prev = top;
      if (taxable <= top) break;
    }
    return { tax: round2(tax), marginalRate: marginal };
  }

  // grossIncome = total income before deductions; standard deduction applied.
  function federalTax(grossIncome, status, year) {
    var sd = STD_DEDUCTION[year][status];
    var taxable = Math.max(0, grossIncome - sd);
    var r = taxOnTaxableIncome(taxable, status, year);
    return { gross: grossIncome, standardDeduction: sd, taxable: taxable,
             tax: r.tax, marginalRate: r.marginalRate,
             effectiveRate: grossIncome > 0 ? round2(r.tax / grossIncome * 100) / 100 : 0 };
  }

  // Room left in the 12%, 22% and 24% brackets given current taxable income.
  function conversionRoom(taxableIncome, status, year) {
    var table = BRACKETS[year][status];
    var tops = { '12%': table[1][0], '22%': table[2][0], '24%': table[3][0] };
    var out = {};
    Object.keys(tops).forEach(function (k) { out[k] = Math.max(0, tops[k] - taxableIncome); });
    return out;
  }

  // Tax cost of converting `amount` on top of existing taxable income.
  function conversionTax(amount, taxableIncome, status, year) {
    var before = taxOnTaxableIncome(Math.max(0, taxableIncome), status, year);
    var after = taxOnTaxableIncome(Math.max(0, taxableIncome + amount), status, year);
    return { taxBefore: before.tax, taxAfter: after.tax,
             extraTax: round2(after.tax - before.tax),
             marginalRateAfter: after.marginalRate };
  }

  /* ---------- Roth vs Traditional ---------- */
  // Same pre-tax contribution in both cases. Traditional grows tax-deferred
  // and is taxed at retirement; Roth is taxed now and grows tax-free.
  function rothVsTraditional(contribution, years, annualReturn, nowRate, retireRate) {
    var fv = contribution * Math.pow(1 + annualReturn, years);
    var tradAfterTax = fv * (1 - retireRate);
    var rothAfterTax = contribution * (1 - nowRate) * Math.pow(1 + annualReturn, years);
    return { futureValuePreTax: round2(fv),
             traditionalAfterTax: round2(tradAfterTax),
             rothAfterTax: round2(rothAfterTax),
             traditionalTaxPaid: round2(fv - tradAfterTax),
             rothTaxPaidNow: round2(contribution * nowRate),
             winner: tradAfterTax > rothAfterTax ? 'Traditional' :
                     rothAfterTax > tradAfterTax ? 'Roth' : 'Tie' };
  }

  /* ---------- RMD — IRS Uniform Lifetime Table (Pub 590-B, Table III) ---------- */
  var UNIFORM_LIFETIME = {
    72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0, 79: 21.1,
    80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16.0, 86: 15.2, 87: 14.4,
    88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1, 94: 9.5, 95: 8.9,
    96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4, 101: 6.0, 102: 5.6, 103: 5.2,
    104: 4.9, 105: 4.6, 106: 4.3, 107: 4.1, 108: 3.9, 109: 3.7, 110: 3.5, 111: 3.4,
    112: 3.3, 113: 3.1, 114: 3.0, 115: 2.9, 116: 2.8, 117: 2.7, 118: 2.5, 119: 2.3,
    120: 2.0
  };

  function rmd(balance, age) {
    var factor = UNIFORM_LIFETIME[age];
    if (!factor) throw new Error('Age must be 72 to 120 for the Uniform Lifetime Table');
    var amount = balance / factor;
    return { factor: factor, rmd: round2(amount), pctOfBalance: round2(amount / balance * 100) };
  }

  /* ---------- Social Security PIA ---------- */
  // Bend points: SSA, Cost-of-Living Increase and Other Determinations.
  // 2026: 90 FR 49047 (3 Nov 2025): $1,286 / $7,749.
  // 2027: 91 FR 67380 (26 Oct 2026): $1,340 / $8,077.
  var BEND_POINTS = { 2026: [1286, 7749], 2027: [1340, 8077] };

  function pia(aime, eligibilityYear) {
    var bp = BEND_POINTS[eligibilityYear];
    if (!bp) throw new Error('Eligibility year must be 2026 or 2027');
    var p = 0.90 * Math.min(aime, bp[0])
          + 0.32 * Math.max(0, Math.min(aime, bp[1]) - bp[0])
          + 0.15 * Math.max(0, aime - bp[1]);
    p = Math.floor(p * 10) / 10; // PIA is rounded down to the dime
    return { pia: round2(p), bendPoints: bp,
             replacementRate: aime > 0 ? round2(p / aime * 100) / 100 : 0 };
  }

  // Simplified claiming-age adjustment for someone born 1960 or later (FRA 67):
  // age 62 = 70% of PIA, FRA = 100%, age 70 = 124% of PIA.
  function benefitAtClaimAge(piaAmount, claimAge) {
    var pct = { 62: 0.70, 63: 0.75, 64: 0.80, 65: 0.8667, 66: 0.9333, 67: 1.00,
                68: 1.08, 69: 1.16, 70: 1.24 }[claimAge];
    if (pct === undefined) throw new Error('Claim age must be 62 to 70');
    return round2(piaAmount * pct);
  }

  /* ---------- HSA / FSA ---------- */
  function hsaRoom(coverage, age, year) {
    var L = LIMITS[year];
    var base = coverage === 'family' ? L.hsaFamily : L.hsaSelf;
    var catchUp = age >= 55 ? L.hsaCatch55 : 0;
    return { base: base, catchUp: catchUp, total: base + catchUp };
  }

  function fsaSpendDown(contributed, spent, year) {
    var L = LIMITS[year];
    var remaining = Math.max(0, contributed - spent);
    var carryover = Math.min(remaining, L.fsaCarryover);
    var atRisk = Math.max(0, remaining - L.fsaCarryover);
    return { contributed: contributed, spent: spent, remaining: round2(remaining),
             carryoverMax: L.fsaCarryover, carryover: round2(carryover),
             atRisk: round2(atRisk) };
  }

  return {
    LIMITS: LIMITS, BRACKETS: BRACKETS, STD_DEDUCTION: STD_DEDUCTION,
    UNIFORM_LIFETIME: UNIFORM_LIFETIME, BEND_POINTS: BEND_POINTS,
    round2: round2, money: money,
    contributionLimit: contributionLimit,
    taxOnTaxableIncome: taxOnTaxableIncome, federalTax: federalTax,
    conversionRoom: conversionRoom, conversionTax: conversionTax,
    rothVsTraditional: rothVsTraditional,
    rmd: rmd, pia: pia, benefitAtClaimAge: benefitAtClaimAge,
    hsaRoom: hsaRoom, fsaSpendDown: fsaSpendDown
  };
});
