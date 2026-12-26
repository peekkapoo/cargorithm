/* Helper of lesson T16 (its data are shop.csv in data/k6-shop-products.js) */
Store.files["rhythm.py"] = String.raw`"""Helpers of lesson T16. 662 products that the shop sold from the beginning, 102 weeks (the two weeks at the end of the year, when the shop was closed, are left out)."""
import numpy as np
import pandas as pd

shop = pd.read_csv("shop.csv", dtype={"code": str}).fillna(0)
W = shop.iloc[:, 4:].to_numpy(float)
old = (W > 0).argmax(axis=1) < 13                             # first sale in the first quarter
weeks = np.delete(np.arange(1, 105), [3, 55])                 # week 4 and week 56: closed
X = W[old][:, weeks - 1]                                      # pieces
name = shop["name"][old].to_numpy()
family = shop.family[old].to_numpy()
L = np.log1p(X)                                               # factors become steps (T2)
Z = (L - L.mean(axis=1, keepdims=True)) / L.std(axis=1, keepdims=True)      # each product: mean 0, standard deviation 1
`;
