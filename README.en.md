# Marsé

[Français](README.md) | English

**What to buy at the market this week, and what to leave.** Marsé tracks daily prices from the İzmir wholesale market in Turkey, forecasts the next eight weeks, and works out what the vegetables in a dish cost.

**Live, in English and French: [marse-i40c.onrender.com](https://marse-i40c.onrender.com/?lang=en)** (free hosting: the first visit wakes the server up, allow up to a minute)

![Today's stall](docs/captures/etal.png)

The fuller the crate, the cheaper the product compared with its last twelve months.

| A product | A dish | On a phone |
| --- | --- | --- |
| ![Aubergine](docs/captures/produit.png) | ![Thieboudienne](docs/captures/plat.png) | <img src="docs/captures/telephone.png" width="200" alt="The stall on a phone"> |

## What it does

- **The stall**: 26 fruits and vegetables, today's price, and how it compares with the usual one.
- **A product**: a year of prices, the forecast with its range, the cheapest months, and what to use instead.
- **A dish**: 11 dishes from Senegal, Morocco, Tunisia, Ethiopia and Turkey, the cost of their vegetables, and the swap that lowers it.
- **The basket** and tracked prices stay on the device, with no account. The site opens offline after a first visit.

## The data

Prices come from the [İzmir city open data portal](https://acikveri.bizizmir.com/dataset/sebze-ve-meyve-hal-fiyatlari), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): 140,999 prices kept, over 5,937 days, from 2006 to December 2026. A GitHub Actions job adds the daily bulletin, except on Sundays.

Marsé groups the varieties of a product (median), then computes weekly prices.

## How good the forecast is

The model starts from a simple rule, "the price will move as it did at this time in past years", and only learns what that rule misses: three gradient-boosted tree models (scikit-learn) for the low, middle and high ends of the range, whose width is calibrated on the previous year.

I chose its settings on 2019 to 2022, then measured once on 2023 to 2026. For each year, the model only saw earlier prices. 39,813 forecasts, one to eight weeks ahead:

| Method | Average error | Right direction when the price moves by more than 10% |
| --- | --- | --- |
| The price will not move | 21.7% | |
| Same as past years | 20.6% | 68.7% |
| **Marsé** | **19.6%** | **72.1%** |

- Errors are 8.7% smaller than with the first rule (3.8 to 12.0% when resampling whole quarters) and 4.2% smaller than with the second (2.6 to 5.5%).
- Always answering "it will go up" would already get 58.7% of directions right, because of inflation.
- The 80% range contains the true price 79.8% of the time.
- One or two weeks ahead, Marsé does no better than "the price will not move". It becomes useful from week three.
- It does worse than that rule for garlic, dill, okra, mint, onions, potatoes and parsley. Their pages say so.

These figures are from 28 December 2026. The Method page shows the latest ones, measured again every Monday.

## Limits

These are wholesale prices, in İzmir: sellers add their margin. The market publishes no origin, quality or organic label. Quantities for the African dishes come from the recipes in [Saf](https://github.com/Khadimrass/saf); those for the Turkish dishes are home-cooking quantities.

## Running it

```bash
pip install -e ".[dev,modele]"
uvicorn marse.api:app --reload           # the API, on port 8000
cd frontend && npm install && npm run dev # the site, on port 5173
```

```bash
python outils/telecharger.py jour    # fetch missing bulletins
python outils/entrainer.py prevoir   # forecast the next eight weeks
python outils/entrainer.py evaluer   # replay 2023 to today
pytest && (cd frontend && npm test)
```

Or with Docker: `docker build -t marse . && docker run -p 8000:8000 marse`

## Layout

The code and its comments are in French.

- `marse/produits.py`, `marse/plats.py`: what is tracked
- `marse/etal.py`, `marse/api.py`: what the site reads, without numpy or scikit-learn
- `marse/langue.py`, `frontend/src/lib/langue.ts`: both languages, side by side in the code
- `marse/modele/`: the forecast, computed offline
- `outils/`: download, evaluation, forecast
- `frontend/`: React, TypeScript, Vite
