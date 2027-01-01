# SteelSalesCalculator

Web calculators for steel sales work in civil construction. The interface is
in Portuguese and is designed to stay simple for salespeople: enter the order
measurements, calculate, and print or review the result. Recent calculations
are kept in the browser's local history.

Production: https://steelsalescalculator.vercel.app/

## Calculators

- **Sapatas** — footing reinforcement weight from dimensions, bar count,
  footing count and bar gauge. Odd bar counts are split into whole bars
  crossing both directions.
- **Estribos** — stirrup weight for square, rectangular, triangular and
  circular shapes.
- **Colunas** — column reinforcement and stirrup weight from column length,
  bar gauge and stirrup spacing.
- **Bobininhas** — small coil weight, with optional cuts across the coil
  width.
- **Dobras Especiais** — bent profile weight (UDC, stiffened profile,
  hat profile and angle) with a dimensioned drawing of the section in the
  result.
- **Cortes Especiais** — rectangular 2D nesting for special plate cuts:
  sheet count, piece layout per sheet, utilization, waste, reusable
  remnants, visual cutting plan and a printable production report. Sheets
  are 1200x2000, 1200x3000 and 1200x6000 mm. Pieces with holes go to
  plasma; without holes, the guillotine range confirmed by production is
  2.00 to 19.00 mm. The layout uses guillotine bin packing, so it is
  compatible with straight edge-to-edge cuts; holes and irregular outlines
  are not drawn. Assumptions still to confirm with PCP/production (editable
  in the UI under advanced options and printed in the report): kerf, edge
  margin, whether 90-degree rotation is allowed, minimum reusable remnant
  size, sheet-size priority, remnant stock reuse and pricing.
- **Corte de Perfil W** — one-dimensional cutting-stock calculation for W
  profiles sold in 6 m and 12 m commercial bars. Sales chooses automatic
  mode (mixing 6 m and 12 m to minimize billed length, then bar count),
  six-meters-only or twelve-meters-only. Every remnant goes to the client
  and there is no kerf. The catalog contains 69 PF I/H A572GR50 profiles
  shown by description only (shape, designation and kg/m). The same profile
  may appear with several lengths in one order; different profiles are
  optimized separately and summarized together. The report shows grouped
  bar patterns, a proportional visual cut plan, remnants, utilization and
  weights, and can be printed.

There is also a **Rotas** area for delivery route planning on a map, with
report import. It is loaded on demand, separately from the calculators.

## Stack

- React 18 and TypeScript
- Vite 6
- Tailwind CSS 4
- React Router 6
- Leaflet / React Leaflet and pdf.js (route planning area only)
- Lucide icons

## Running locally

Requires Node.js 24 (the version used in CI; the test runner relies on
Node's built-in type stripping).

```bash
npm ci
npm run dev
```

## Checks

```bash
npm test        # Node's built-in test runner, tests/*.test.ts
npm run lint    # ESLint, zero warnings allowed
npm run build   # type-check and production build
npm run preview # preview the production build
```

GitHub Actions runs tests, lint and build on every pull request and on
pushes to `master`. Production is deployed on Vercel from `master`, with an
SPA fallback so calculator routes also work as direct links.

## Screenshots

![SteelSalesCalculator screenshot](./src/assets/img/screenshots/1710606760935.jpg)
![SteelSalesCalculator screenshot](./src/assets/img/screenshots/1710606760267.png)
![SteelSalesCalculator screenshot](./src/assets/img/screenshots/1710606760590.png)
![SteelSalesCalculator screenshot](./src/assets/img/screenshots/1710606760252.png)
![SteelSalesCalculator screenshot](./src/assets/img/screenshots/1710606760677.png)
![SteelSalesCalculator screenshot](./src/assets/img/screenshots/1710606760371.png)
![SteelSalesCalculator screenshot](./src/assets/img/screenshots/1710606760709.png)
![SteelSalesCalculator screenshot](./src/assets/img/screenshots/1710606760044.png)

## Author

- Luís Gabriel V. Barrichello
- [LinkedIn](https://www.linkedin.com/in/luisgabrielbarrichello/)
- [LB.Dev](https://luisbarrichello.dev.br)
