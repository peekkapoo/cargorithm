# Tools

## After every change to a lesson

```bash
node tools/build-index.cjs
```

It writes `app/generated/catalog.js`, `app/generated/words.js` and `lessons/README.md`. It needs only Node.js, and it stops if a source is unknown or used twice.

## Data and packages

These scripts were run once. You need them only if you want to make a file again from the original data, which are not in this repository. The head of each script says how to call it.

| Script | Makes | From |
|---|---|---|
| [`pack-retail.py`](pack-retail.py) | `sql/export.json`, `data/s3-demand.js` | Online Retail, orangeJuice |
| [`pack-week.py`](pack-week.py) | `data/d4-raw-week.js` | Online Retail |
| [`pack-arrivals.py`](pack-arrivals.py) | `data/t6-arrivals.js` | Online Retail |
| [`pack-daily.py`](pack-daily.py) | `data/s8-daily-orders.js` | Online Retail |
| [`pack-weekly.cjs`](pack-weekly.cjs) | `data/d7-export-weeks.js` | `sql/export.json` |
| [`pack-shop.py`](pack-shop.py) | `shop.csv` in `data/k6-shop-products.js` | Online Retail II |
| [`pack-buyers.py`](pack-buyers.py) | `buyers.csv` in `data/k7-customers.js` | Online Retail II |
| [`pack-orders.py`](pack-orders.py) | `planned.csv` and `big.csv` in `data/p5-buying.js` | Online Retail II, `shop.csv`, `many.py` |
| [`pack-crackers.py`](pack-crackers.py) | the purchases in `data/t17-crackers.js` | Cracker, from Ecdat |
| [`pack-mails.py`](pack-mails.py) | the files in `data/k8-email-experiment.js` | Hillstrom |
| [`pack-python.py`](pack-python.py) | `py/pkg/`, `py/chart/`, `py/opt/`, `py/learn/` | The Pyodide 0.27.7 release |
