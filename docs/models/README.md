# Versions of the live models

The first page had six versions of its models. Each one is kept here with a picture of every example in its finished state, and as a git tag, so it can be opened or brought back at any time.

| Version | Date | Tag | What is special |
|---|---|---|---|
| [Light and lines](#light-and-lines) | 30 December 2026, 03:07 | [`models-1-light`](https://github.com/peekkapoo/cargorithm/tree/models-1-light) | Four models drawn with points of light. No 3D library, so it is the lightest of all. |
| [First 3D](#first-3d) | 30 December 2026, 03:38 | [`models-2-first-3d`](https://github.com/peekkapoo/cargorithm/tree/models-2-first-3d) | The same four problems as small 3D worlds with buildings, trucks and goods. |
| [Twelve simple 3D models](#twelve-simple-3d-models) | 30 December 2026, 11:13 | [`models-3-simple-3d`](https://github.com/peekkapoo/cargorithm/tree/models-3-simple-3d) | Eight more problems, in four groups. Flat pastel colors on a plate with round corners. |
| [Realistic](#realistic) | 30 December 2026, 12:23 | [`models-4-realistic`](https://github.com/peekkapoo/cargorithm/tree/models-4-realistic) | Real materials, real light and shadows. Beautiful in detail, but heavy and rather dark. |
| [Realistic, brighter](#realistic-brighter) | 30 December 2026, 12:53 | [`models-5-realistic-bright`](https://github.com/peekkapoo/cargorithm/tree/models-5-realistic-bright) | The realistic models with stronger colors, and still parts drawn only once. |
| [Current](#current) | 30 December 2026, 13:50 | [`models-6-current`](https://github.com/peekkapoo/cargorithm/tree/models-6-current) | The simple 3D models, improved: clear routes, a real sea, vehicles that never touch, and labels that hide nothing. |

`git checkout models-3-simple-3d -- app/live.js` brings back the models of one version. Versions 4 and 5 also need `app/live-kit.js`, `app/light` and the line that loads `live-kit.js` in `index.html`.

## Light and lines

Four models drawn with points of light. No 3D library, so it is the lightest of all.

| Truck route | Warehouse place | Container load | Bakery |
|---|---|---|---|
| ![Truck route](1-light/route.webp) | ![Warehouse place](1-light/site.webp) | ![Container load](1-light/cargo.webp) | ![Bakery](1-light/bakery.webp) |


## First 3D

The same four problems as small 3D worlds with buildings, trucks and goods.

| Truck route | Warehouse place | Container load | Bakery |
|---|---|---|---|
| ![Truck route](2-first-3d/route.webp) | ![Warehouse place](2-first-3d/site.webp) | ![Container load](2-first-3d/cargo.webp) | ![Bakery](2-first-3d/bakery.webp) |


## Twelve simple 3D models

Eight more problems, in four groups. Flat pastel colors on a plate with round corners.

| Demand forecast | Late deliveries | Customer groups | Safety stock |
|---|---|---|---|
| ![Demand forecast](3-simple-3d/forecast.webp) | ![Late deliveries](3-simple-3d/late.webp) | ![Customer groups](3-simple-3d/groups.webp) | ![Safety stock](3-simple-3d/safety.webp) |

| Bullwhip effect | Workshop schedule | Order picking | Trucks at the dock |
|---|---|---|---|
| ![Bullwhip effect](3-simple-3d/whip.webp) | ![Workshop schedule](3-simple-3d/shop.webp) | ![Order picking](3-simple-3d/pick.webp) | ![Trucks at the dock](3-simple-3d/dock.webp) |

| Truck route | Warehouse place | Container load | Bakery |
|---|---|---|---|
| ![Truck route](3-simple-3d/route.webp) | ![Warehouse place](3-simple-3d/site.webp) | ![Container load](3-simple-3d/cargo.webp) | ![Bakery](3-simple-3d/bakery.webp) |


## Realistic

Real materials, real light and shadows. Beautiful in detail, but heavy and rather dark.

| Demand forecast | Late deliveries | Customer groups | Safety stock |
|---|---|---|---|
| ![Demand forecast](4-realistic/forecast.webp) | ![Late deliveries](4-realistic/late.webp) | ![Customer groups](4-realistic/groups.webp) | ![Safety stock](4-realistic/safety.webp) |

| Bullwhip effect | Workshop schedule | Order picking | Trucks at the dock |
|---|---|---|---|
| ![Bullwhip effect](4-realistic/whip.webp) | ![Workshop schedule](4-realistic/shop.webp) | ![Order picking](4-realistic/pick.webp) | ![Trucks at the dock](4-realistic/dock.webp) |

| Truck route | Warehouse place | Container load | Bakery |
|---|---|---|---|
| ![Truck route](4-realistic/route.webp) | ![Warehouse place](4-realistic/site.webp) | ![Container load](4-realistic/cargo.webp) | ![Bakery](4-realistic/bakery.webp) |


## Realistic, brighter

The realistic models with stronger colors, and still parts drawn only once.

| Demand forecast | Late deliveries | Customer groups | Safety stock |
|---|---|---|---|
| ![Demand forecast](5-realistic-bright/forecast.webp) | ![Late deliveries](5-realistic-bright/late.webp) | ![Customer groups](5-realistic-bright/groups.webp) | ![Safety stock](5-realistic-bright/safety.webp) |

| Bullwhip effect | Workshop schedule | Order picking | Trucks at the dock |
|---|---|---|---|
| ![Bullwhip effect](5-realistic-bright/whip.webp) | ![Workshop schedule](5-realistic-bright/shop.webp) | ![Order picking](5-realistic-bright/pick.webp) | ![Trucks at the dock](5-realistic-bright/dock.webp) |

| Truck route | Warehouse place | Container load | Bakery |
|---|---|---|---|
| ![Truck route](5-realistic-bright/route.webp) | ![Warehouse place](5-realistic-bright/site.webp) | ![Container load](5-realistic-bright/cargo.webp) | ![Bakery](5-realistic-bright/bakery.webp) |


## Current

The simple 3D models, improved: clear routes, a real sea, vehicles that never touch, and labels that hide nothing.

| Demand forecast | Late deliveries | Customer groups | Safety stock |
|---|---|---|---|
| ![Demand forecast](6-current/forecast.webp) | ![Late deliveries](6-current/late.webp) | ![Customer groups](6-current/groups.webp) | ![Safety stock](6-current/safety.webp) |

| Bullwhip effect | Workshop schedule | Order picking | Trucks at the dock |
|---|---|---|---|
| ![Bullwhip effect](6-current/whip.webp) | ![Workshop schedule](6-current/shop.webp) | ![Order picking](6-current/pick.webp) | ![Trucks at the dock](6-current/dock.webp) |

| Truck route | Warehouse place | Container load | Bakery |
|---|---|---|---|
| ![Truck route](6-current/route.webp) | ![Warehouse place](6-current/site.webp) | ![Container load](6-current/cargo.webp) | ![Bakery](6-current/bakery.webp) |
