/* Final project: products, plants and links of Jordan and Graves (1995). */
Store.files["plants.py"] = String.raw`"""Helpers of the final project: products, plants and links (Jordan and Graves, 1995). A design is a list of links (product, plant), numbered from 0."""
import numpy as np

N = 10
OWN = [(i, i) for i in range(N)]                                        # each product has its own plant
CHAIN = OWN + [(i, (i + 1) % N) for i in range(N)]                      # and the plant of its neighbour: one ring
PAIRS = OWN + [(i, i ^ 1) for i in range(N)]                            # five separate pairs
FULL = [(i, j) for i in range(N) for j in range(N)]                     # every plant can build everything


def demand(n, rng, sd=40, low=20, high=180, rho=0.0, how="again", mean=100):
    """n futures of the ten demands. how: what happens to numbers outside of low and high ("again": draw again, "edge": put them on the edge)"""
    def draw(k):
        return mean + sd * (np.sqrt(rho) * rng.normal(size=(k, 1)) + np.sqrt(1 - rho) * rng.normal(size=(k, N)))
    D = draw(n)
    if how == "edge":
        return np.clip(D, low, high)
    while True:
        bad = ((D < low) | (D > high)).any(axis=1) if rho else (D < low) | (D > high)
        if not bad.any():
            return D
        if rho:
            D[bad] = draw(bad.sum())                                     # dependent demands: draw the whole future again
        else:
            D[bad] = mean + sd * rng.normal(size=bad.sum())


GROUPS = (np.arange(2 ** N)[:, None] >> np.arange(N) & 1).astype(float)  # all 1,024 groups of products


def sales(D, links, capacity=100.0):
    """best possible sales in each future: the smallest of 1,024 limits (max flow = min cut)"""
    A = np.zeros((N, N))
    for product, plant in links:
        A[product, plant] = 1
    reach = (GROUPS @ A > 0) @ np.broadcast_to(np.asarray(capacity, float), N)     # capacity of all plants that a group can use
    return (D @ (1 - GROUPS).T + reach).min(axis=1)
`;
