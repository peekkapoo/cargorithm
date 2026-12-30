# Data

Data sets and small Python modules for the lessons. A file is loaded only when a lesson or a program needs it. The table `FILES` in [`lessons/course.js`](../lessons/course.js) says which lesson loads which file, and `DATA` says which file brings a data set for Python.

The code at the beginning of a name is the lesson that used the file first. The head of each file says exactly what was selected or changed. Short keys such as `ret` point to [`lessons/sources.js`](../lessons/sources.js).

The 46,431 export orders for the SQL lessons are in [`sql/export.json`](../sql/export.json). Their zones and freight prices, in `sql/run.js`, are invented.

## Real data

| File | What it holds | From | Made by | Used in |
|---|---|---|---|---|
| [`d4-raw-week.js`](d4-raw-week.js) | One week of a British online shop with all its faults: 9,395 lines, 17 to 23 January 2011 | Online Retail | [`pack-week.py`](../tools/pack-week.py) | D4 |
| [`d7-export-weeks.js`](d7-export-weeks.js) | 51 weeks of export orders of the same shop. The freight is invented | Online Retail | [`pack-weekly.cjs`](../tools/pack-weekly.cjs) | D7 |
| [`s3-demand.js`](s3-demand.js) | Weekly demand of 500 products and value per customer, and orange juice in Chicago | Online Retail, Dominick's | [`pack-retail.py`](../tools/pack-retail.py) | S3 T5 S4 T6 P1 S5 S6 S7 S9 P2 T12 S11 S12 K1 K2 P3 S18 K5 K8 |
| [`s8-daily-orders.js`](s8-daily-orders.js) | Order lines and orders on 284 working days | Online Retail | [`pack-daily.py`](../tools/pack-daily.py) | S8 |
| [`s16-returns.js`](s16-returns.js) | Goods that came back to the shop | Online Retail |  | S16 |
| [`s19-picking.js`](s19-picking.js) | Orders of the 480 products that were ordered most often | Online Retail |  | S19 |
| [`t6-arrivals.js`](t6-arrivals.js) | The minute of each order on 56 working days | Online Retail | [`pack-arrivals.py`](../tools/pack-arrivals.py) | T6 R1 K2 |
| [`k6-shop-products.js`](k6-shop-products.js) | 1,000 products over 104 weeks, and trips inside Australia | Online Retail II, tsibble | [`pack-shop.py`](../tools/pack-shop.py) | K6 T16 P5 R10 R11 R12 P6 K9 |
| [`k7-customers.js`](k7-customers.js) | 4,220 customers without names or numbers | Online Retail II | [`pack-buyers.py`](../tools/pack-buyers.py) | K7 |
| [`t3-flights.js`](t3-flights.js) | 787 flights from New York to Chicago, June 2013 | Flights 2013 |  | T3 T4 S3 T10 S17 T11 |
| [`k3-flights.js`](k3-flights.js) | 24,000 flights that left New York in 2013, with the weather | Flights 2013 |  | K3 K4 |
| [`k5-m3-series.js`](k5-m3-series.js) | 531 monthly series of the M3 competition | Mcomp |  | K5 |
| [`k8-email-experiment.js`](k8-email-experiment.js) | A real e-mail experiment with 64,000 customers | Hillstrom | [`pack-mails.py`](../tools/pack-mails.py) | K8 |
| [`r2-diet.js`](r2-diet.js) | Stigler's 77 foods with the prices of 1939 | Stigler (1945) |  | R2 R3 |
| [`r5-cities-and-roads.js`](r5-cities-and-roads.js) | 25 cities and 33 roads of Vietnam. The hours are our estimate | Own table |  | R5 R6 R13 P4 |
| [`r6-provinces.js`](r6-provinces.js) | People in 63 provinces, census of 2019 | General Statistics Office |  | R6 R13 P4 |
| [`r7-tours.js`](r7-tours.js) | Well-known test problems for tours | Public collections |  | R7 R13 |
| [`r8-snack-bar.js`](r8-snack-bar.js) | One day at a snack bar: 1,434 arrivals, 110 service times | See `tyl` in the sources |  | R8 R9 |
| [`s10-plastics-sales.js`](s10-plastics-sales.js) | 60 months of sales of a plastics maker | fma |  | S10 K5 |
| [`s14-piston-rings.js`](s14-piston-rings.js) | 40 samples of five piston rings | See `mon` in the sources |  | S14 |
| [`s15-medicine-orders.js`](s15-medicine-orders.js) | 1,529 lines of HIV medicine, 2006 to 2015 | SCMS, USAID |  | S15 |
| [`s20-freight.js`](s20-freight.js) | Freight bills by air, truck and ship of the same program | SCMS, USAID |  | S20 |
| [`t13-input-output.js`](t13-input-output.js) | Input-output table of Chile, 2013 | Banco Central de Chile, leontief |  | T13 |
| [`t17-crackers.js`](t17-crackers.js) | 3,292 purchases of crackers by 136 households | Ecdat | [`pack-crackers.py`](../tools/pack-crackers.py) | T17 |
| [`p7-flexibility.js`](p7-flexibility.js) | Ten products, ten plants and their links | Jordan and Graves (1995) |  | P7 |

## Forecasts made from real data

| File | What it holds | From | Made by | Used in |
|---|---|---|---|---|
| [`p5-buying.js`](p5-buying.js) | Forecasts for eleven Mondays, large order lines, and the judge `buyer.py` | Online Retail II | [`pack-orders.py`](../tools/pack-orders.py) | P5 |
| [`p6-ships.js`](p6-ships.js) | Forecasts for ten weeks, 40 invented ships, and the simulator `warehouse.py` | Online Retail II |  | P6 |
| [`r12-forecasts.js`](r12-forecasts.js) | Six quantiles for 1,000 products, and 250 invented mornings at a bridge | Online Retail II |  | R12 K9 |
| [`k9-model-decay.js`](k9-model-decay.js) | Forecasts of models that were trained once and then left alone, and 1,224 invented changes | Online Retail II |  | K9 |

## Invented cases

| File | What it holds | Used in |
|---|---|---|
| [`base-store.js`](base-store.js) | The small store of stage 0: 8 products, 28 days, from a fixed seed | every page |
| [`d2-forty-shops.js`](d2-forty-shops.js) | A distributor with 40 small shops | every page |
| [`p3-workshop.js`](p3-workshop.js) | The sewing workshop: its people, costs and stock. What the customers wanted is real | P3 |
| [`p4-network.js`](p4-network.js) | The company Sao Mai with its orders, rents and freight. People and roads are real | P4 |
| [`r9-dock.js`](r9-dock.js) | A warehouse that is played event by event, `dock.py` | R9 |

## Helpers: Python modules and small programs

| File | What it holds | Used in |
|---|---|---|
| [`r1-model-layer.js`](r1-model-layer.js) | `model.py`, a small modeling layer over the solver HiGHS | R1 S11 S12 S13 P3 R3 S15 R4 S16 S20 R5 R6 R7 R13 P4 R11 |
| [`d6-git.js`](d6-git.js) | A small Git with real object IDs | D6 |
| [`k4-trees.js`](k4-trees.js) | `trees.py` | K4 |
| [`p2-budget.js`](p2-budget.js) | `planner.py` and the product names | P2 |
| [`r10-order-policy.js`](r10-order-policy.js) | `policy.py`, the best ordering rule for one product | R10 |
| [`r11-packing-teams.js`](r11-packing-teams.js) | `teams.py`, eight packing teams | R11 |
| [`t16-rhythm.js`](t16-rhythm.js) | `rhythm.py`, weekly rhythms | T16 |

## Origin and license

| Name | Origin | License |
|---|---|---|
| Online Retail | Chen, D. (2015), UCI Machine Learning Repository, [10.24432/C5BW33](https://doi.org/10.24432/C5BW33) | CC BY 4.0. Changed: rows selected, tables split, totals built |
| Online Retail II | Chen, D., UCI Machine Learning Repository, as in the R package onlineretail2 | CC BY 4.0. Changed: doubled lines and cancelled orders removed |
| Dominick's | Montgomery (1997), from the R package bayesm. Weekly totals of 58 stores | See the package |
| Flights 2013 | All flights that left New York in 2013, US Bureau of Transportation Statistics, from the R package nycflights13, see `nyc` in the sources | Public domain |
| Mcomp, tsibble, fma | R packages with the M3 competition, Australian tourism and the plastics series | GPL-3 |
| SCMS | Delivery history of USAID | Public data of the US government |
| leontief | R package with the table of the Banco Central de Chile | Apache 2.0 |
| Ecdat, Hillstrom | R package Ecdat, and the MineThatData E-Mail Challenge (2008) | See the source |
