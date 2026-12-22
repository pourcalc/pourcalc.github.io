# PourCalc

Free construction calculators. No signup, no upload, everything runs in the browser.

**Live site: <https://pourcalc.github.io/>**

## What is in here

| Path | What it does |
| --- | --- |
| `index.html` | Hub, lists every calculator |
| `concrete-calculator/` | Concrete volume in cubic yards or cubic metres, 60 lb and 80 lb and 25 kg and 50 kg bag counts, waste allowance, cost |
| `concrete-calculator/10x10-slab/` | Bags and volume for a 10 x 10 ft slab at 3, 4, 5, 6 and 8 inches |
| `concrete-calculator/12x12-slab/` | Bags and volume for a 12 x 12 ft slab at 3, 4, 5, 6 and 8 inches |
| `concrete-calculator/20x20-slab/` | Bags and volume for a 20 x 20 ft slab at 3, 4, 5, 6 and 8 inches |
| `concrete-calculator/4-inch-slab/` | Bags per square foot and by area for a 4 inch slab, from 10 to 1,000 sq ft |
| `concrete-calculator/bags-per-yard/` | Bags per cubic yard for 40, 50, 60, 80 and 90 lb mix |
| `concrete-calculator/bags-per-m3/` | Bags per cubic metre for 20, 25 and 50 kg mix, plus 100 mm slabs |
| `fence-post-concrete-calculator/` | Bags per post and total for 4 x 4 to 6 x 6 posts, hole volume minus the post |
| `gravel-calculator/` | Gravel, stone, sand and topsoil volume and weight, rectangle or circle |
| `mulch-calculator/` | Mulch for beds in cubic yards, 2 cu ft bags and 3 cu ft bags |
| `methodology/` | Every formula, constant, bag yield and rounding rule used |
| `about/` | Who runs PourCalc, how figures are checked and how the site is funded |
| `contact/` | Corrections, questions and calculator requests by email |
| `privacy/` | Data, cookies, hosting logs, web fonts and Google AdSense |
| `terms/` | Terms of use, estimates-only limits and liability |
| `assets/` | Stylesheet, calculator engine, social image |
| `llms.txt` | Plain text summary for AI crawlers |

## How the numbers work

Volume is length times width times depth, with inches converted to feet by dividing by 12.
Cubic feet convert to cubic yards by dividing by 27.

Bag yields used:

| Bag | Yield |
| --- | --- |
| 40 lb | 0.30 ft³ |
| 50 lb | 0.375 ft³ |
| 60 lb | 0.45 ft³ |
| 80 lb | 0.60 ft³ |
| 90 lb | 0.675 ft³ |
| 25 kg | 0.01174 m³ |
| 50 kg | 0.02347 m³ |

Bag counts round up, because a part bag still has to be bought. The default waste
allowance is 10% and is adjustable from 0% to 30%. The fence post calculator subtracts
the post below grade and defaults to 0% waste.

Bulk densities used by the gravel calculator, in kg per cubic metre:

| Material | kg/m³ |
| --- | --- |
| Crushed stone (#57) | 1,720 |
| Pea gravel | 1,680 |
| River rock | 1,600 |
| Sand | 1,600 |
| Decomposed granite | 1,570 |
| Topsoil | 1,300 |

Mulch uses 2 cu ft bags (13.5 per cubic yard) and 3 cu ft bags (9 per cubic yard).

Full detail, including the limits of these estimates, is on the
[methodology page](https://pourcalc.github.io/methodology/).

## Running it locally

Static site, no build step. Any static server works:

```bash
node scripts/serve.mjs site 4321
```

Then open <http://localhost:4321>.

## Editing

- All internal links are relative, so the site works at a domain root and in a
  subfolder without changes.
- Canonicals, `og:url`, the sitemap and `llms.txt` carry the absolute domain.
  If the domain changes, those are the only places to update.
- `.nojekyll` keeps GitHub Pages from running Jekyll over the files.

## Scope

These are material estimates for ordering concrete, not structural advice. Local
codes and an engineer's specification come first on anything load bearing.
