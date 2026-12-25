"""Prepares the experiment of lesson K8.

    python3 tools/pack-mails.py <hillstrom.csv>   writes mails.txt and orders2008.csv

The MineThatData E-Mail Analytics And Data Mining Challenge (Hillstrom, 2008): 64,000 customers, three groups by chance.
Three signs for each customer: two for all columns with few values, one for the dollars of the last year (rounded on a scale of logarithms).
"""
import sys
import numpy as np, pandas as pd

h = pd.read_csv(sys.argv[1]).sample(frac=1, random_state=2).reset_index(drop=True)
signs = [chr(i) for i in range(33, 127) if i not in (36, 92, 96)]            # 91 signs, without $, \ and `
columns = [(h["recency"] - 1, 12), (h["mens"] + 2 * h["womens"] - 1, 3), (h["zip_code"].map({"Urban": 0, "Surburban": 1, "Rural": 2}), 3), (h["newbie"], 2),
           (h["channel"].map({"Phone": 0, "Web": 1, "Multichannel": 2}), 3), (h["segment"].map({"No E-Mail": 0, "Mens E-Mail": 1, "Womens E-Mail": 2}), 3), (h["visit"], 2)]
code = 0
for values, n in columns:
    code = code * n + values.to_numpy()
low, high = np.log(29), np.log(h["history"].max())
past = np.round((np.log(h["history"]) - low) / (high - low) * 90).astype(int)
text = "".join(signs[c // 91] + signs[c % 91] + signs[p] for c, p in zip(code, past))
with open("mails.txt", "w") as f:
    f.write("\n".join(text[i:i + 300] for i in range(0, len(text), 300)) + "\n")
buyers = h[h["conversion"] == 1]
with open("orders2008.csv", "w") as f:
    f.write("row,spend\n" + "\n".join(f"{i},{s:g}" for i, s in zip(buyers.index, buyers["spend"])) + "\n")
