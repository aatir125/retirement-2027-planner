# Retirement 2027 Planner

Seven free, static 2027 retirement and tax planning tools for US users. No
backend, no database, no tracking — everything runs in the browser.

## Tools

1. **Contribution Limit Checker** (`contribution-limit-checker.html`) — 2026 vs
   2027 401(k) and IRA limits, including age 50+ and age 60–63 catch-ups.
2. **Roth vs Traditional** (`roth-vs-traditional.html`) — after-tax value
   comparison given current vs retirement tax bracket, years and return.
3. **Roth Conversion Calculator** (`roth-conversion-calculator.html`) — room
   left in the 12%/22%/24% brackets and the tax cost of converting an amount,
   for 2026 and 2027.
4. **RMD Calculator** (`rmd-calculator.html`) — required minimum distribution
   from the IRS Uniform Lifetime Table (Publication 590-B, Table III), with
   the SECURE 2.0 age 73/75 start rules.
5. **Social Security Estimator** (`social-security-estimator.html`) — PIA from
   AIME with the 90/32/15 formula and the verified 2026/2027 bend points.
6. **HSA & FSA Planner** (`hsa-fsa-planner.html`) — 2026 vs 2027 HSA/FSA
   limits, remaining HSA room, and FSA money at risk on 31 December.
7. **2027 Tax Bracket Explorer** (`tax-bracket-explorer.html`) — marginal
   bracket, federal tax and effective rate for all four filing statuses.

Every page carries the disclaimer "Educational only, not financial advice"
and cites its IRS/SSA figures with dates.

## Key figures (all verified 1 Dec 2026)

- 2027 401(k) limit $25,500 (2026: $24,500); catch-up $8,000 age 50+,
  $11,250 age 60–63 — IRS Notice 2026-66.
- IRA 2027 $7,500; HSA 2027 $4,500 self / $9,000 family; FSA 2027 $3,500,
  carryover $700 — IRS Rev. Proc. 2026-35 / IR-2026-133 (5 Nov 2026).
- Social Security wage base 2027 $192,300 (2026: $184,500); bend points
  2027 $1,340 / $8,077 (2026: $1,286 / $7,749) — SSA 91 FR 67380.
- Standard deduction 2027 $33,200 joint / $16,600 single; 12% bracket top
  (joint) $104,050, 22% top $218,250 — IRS Rev. Proc. 2026-35.
- RMD factors: age 73 = 26.5, 74 = 25.5, 75 = 24.6 — IRS Publication 590-B,
  Table III (in effect since 2022).

## Files

- `index.html` — home page with links to all tools
- `styles.css` — shared styles
- `tools.js` — shared logic (pure functions, UMD export so node can require it)
- `test.js` — node tests for the core maths (not shipped in the site ZIP)
- `sitemap.xml` — all pages
- One HTML file per tool (listed above)

## Deploy to GitHub Pages

1. Create a public repo named `retirement-2027-planner` on GitHub.
2. Upload all files except `test.js` (or upload the provided ZIP contents).
3. In the repo, go to Settings → Pages → Source: Deploy from a branch,
   Branch: `main`, Folder: `/ (root)`. Save.
4. The site will be live at
   `https://aatir125.github.io/retirement-2027-planner/` within a few minutes.

## Tests

Run `node test.js` — 50 tests covering contribution limits, federal tax,
Roth conversion room and tax, Roth vs Traditional, RMD, Social Security PIA
and HSA/FSA. All must pass before publishing.
