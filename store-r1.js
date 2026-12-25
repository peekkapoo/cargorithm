/* R1 and later lessons: a small modelling layer over HiGHS (scipy.optimize), for programs that say `from model import Model`. */
Store.files['model.py'] = String.raw`"""A small modelling layer over the solver HiGHS. You write a model almost as on paper.

    m = Model("workshop")
    x = m.var("daypacks")            # low=0, high=None, whole=False
    y = m.var("travel bags")
    m.add(x + 3 * y <= 90, "cutting")
    m.add(2 * x + 2 * y <= 100, "sewing")
    m.max(400 * x + 600 * y)
    m.solve()                        # "optimal", "infeasible" or "unbounded"
    print(m.value, x.value, m.price("cutting"))
"""
import numpy as np
from scipy.optimize import Bounds, LinearConstraint, linprog, milp
from scipy.sparse import csr_matrix, vstack


class Sum:
    """numbers times variables, plus a constant"""

    def __init__(self, parts=None, const=0.0):
        self.parts, self.const = dict(parts or {}), float(const)

    def __add__(self, other):
        other = make(other)
        parts = dict(self.parts)
        for v, a in other.parts.items():
            parts[v] = parts.get(v, 0.0) + a
        return Sum(parts, self.const + other.const)

    def __mul__(self, number):
        if isinstance(number, Sum):
            raise TypeError("A variable times a variable is not linear. The solver cannot use it.")
        return Sum({v: a * float(number) for v, a in self.parts.items()}, self.const * float(number))

    def __neg__(self):
        return self * -1

    def __sub__(self, other):
        return self + make(other) * -1

    def __rsub__(self, other):
        return make(other) + self * -1

    def __truediv__(self, number):
        return self * (1 / number)

    __radd__, __rmul__ = __add__, __mul__

    def __le__(self, other):
        return Rule(self - other, "<=")

    def __ge__(self, other):
        return Rule(self - other, ">=")

    def __eq__(self, other):
        return Rule(self - other, "==")

    __hash__ = None

    def __bool__(self):
        raise TypeError("A rule has no value before the model is solved. Do not use it in an 'if'.")

    @property
    def value(self):
        return self.const + sum(a * v.value for v, a in self.parts.items())


class Var(Sum):
    def __init__(self, name, low, high, whole):
        self.name, self.low, self.high, self.whole, self._x = name, low, high, whole, None
        self.parts, self.const = {self: 1.0}, 0.0

    def __hash__(self):
        return id(self)

    @property
    def value(self):
        return self._x


class Rule:
    def __init__(self, left, sign):
        self.left, self.sign, self.name = left, sign, ""

    def __bool__(self):
        raise TypeError("A rule is not True or False. Give it to m.add(...).")


def make(x):
    return x if isinstance(x, Sum) else Sum(const=x)


def total(items):
    """the sum of many parts, faster than sum()"""
    parts, const = {}, 0.0
    for x in items:
        x = make(x)
        const += x.const
        for v, a in x.parts.items():
            parts[v] = parts.get(v, 0.0) + a
    return Sum(parts, const)


class Model:
    def __init__(self, name="model"):
        self.name, self.vars_, self.rules, self.goal, self.sense = name, [], [], Sum(), 1
        self.status, self.value, self._price = "not solved", None, {}

    def var(self, name, low=0, high=None, whole=False):
        v = Var(name, -np.inf if low is None else low, np.inf if high is None else high, whole)
        self.vars_.append(v)
        return v

    def vars(self, name, keys, low=0, high=None, whole=False):
        """one variable for each key: vars("stock", range(12)) or vars("trucks", ["Hue", "Vinh"])"""
        return {k: self.var(f"{name}[{k}]", low, high, whole) for k in keys}

    def add(self, rule, name=""):
        if not isinstance(rule, Rule):
            raise TypeError("m.add needs a rule with <=, >= or ==. With numbers only, the rule is already True or False.")
        rule.name = name or f"rule {len(self.rules) + 1}"
        self.rules.append(rule)
        return rule

    def min(self, goal):
        self.goal, self.sense = make(goal), 1

    def max(self, goal):
        self.goal, self.sense = make(goal), -1

    def matrix(self):
        """the model as c, A, lower and upper limits of A x"""
        at = {v: j for j, v in enumerate(self.vars_)}
        c = np.zeros(len(at))
        for v, a in self.goal.parts.items():
            c[at[v]] = a
        r, k, d = [], [], []
        for i, rule in enumerate(self.rules):
            for v, a in rule.left.parts.items():
                r.append(i), k.append(at[v]), d.append(a)
        A = csr_matrix((d, (r, k)), shape=(len(self.rules), len(at)))
        b = np.array([-rule.left.const for rule in self.rules])
        s = np.array([rule.sign for rule in self.rules])
        return c, A, np.where(s == "<=", -np.inf, b), np.where(s == ">=", np.inf, b)

    def solve(self, gap=None, seconds=None, relax=False):
        """gap=0.01: stop when the plan is at most 1% away from the best. seconds: stop after this time. m.bound is what no plan can beat.
        relax=True: forget that numbers must be whole. m.nodes: how many cases the solver had to look at"""
        c, A, low, high = self.matrix()
        lb, ub = np.array([v.low for v in self.vars_], float), np.array([v.high for v in self.vars_], float)
        whole = np.array([v.whole and not relax for v in self.vars_])
        self._price = {}
        if whole.any():
            r = milp(self.sense * c, constraints=LinearConstraint(A, low, high) if self.rules else None,
                     bounds=Bounds(lb, ub), integrality=whole.astype(int),
                     options={k: v for k, v in (("mip_rel_gap", gap), ("time_limit", seconds)) if v is not None})
        else:
            eq, le, ge = low == high, np.isneginf(low), np.isposinf(high)
            Au = vstack([A[le], -A[ge]]) if (le | ge).any() else None
            r = linprog(self.sense * c, A_ub=Au, b_ub=np.r_[high[le], -low[ge]] if Au is not None else None,
                        A_eq=A[eq] if eq.any() else None, b_eq=low[eq] if eq.any() else None,
                        bounds=np.c_[lb, ub], method="highs")
        self.status = {0: "optimal", 1: "stopped early", 2: "infeasible", 3: "unbounded"}.get(r.status, "infeasible or unbounded")
        self.bound, self.nodes = None, int(getattr(r, "mip_node_count", None) or 0)
        if r.x is None or self.status not in ("optimal", "stopped early"):
            self.value = None
            for v in self.vars_:
                v._x = None
            return self.status
        for v, x in zip(self.vars_, r.x):
            v._x = float(round(x)) if (v.whole and not relax) or abs(x - round(x)) < 1e-9 else float(x)
        self.value = float(c @ r.x + self.goal.const)
        bound = getattr(r, "mip_dual_bound", None) if whole.any() else None
        self.bound = self.value if bound is None else float(self.sense * bound + self.goal.const)
        if not whole.any():
            names = [q.name for q in self.rules]
            if Au is not None:
                m = np.r_[r.ineqlin.marginals]
                n = int(le.sum())
                for i, p in zip(np.flatnonzero(le), m[:n]):
                    self._price[names[i]] = float(self.sense * p) + 0.0
                for i, p in zip(np.flatnonzero(ge), m[n:]):
                    self._price[names[i]] = float(-self.sense * p) + 0.0
            if eq.any():
                for i, p in zip(np.flatnonzero(eq), r.eqlin.marginals):
                    self._price[names[i]] = float(self.sense * p) + 0.0
        return self.status

    def price(self, name):
        """how much the goal changes if the right side of this rule grows by 1"""
        if not self._price:
            raise ValueError("No prices. They exist only for a solved model without whole numbers.")
        return self._price[name]

    def slack(self, name):
        """how much is left until the limit"""
        rule = next(q for q in self.rules if q.name == name)
        return abs(rule.left.value)

    def show(self):
        print(f"{self.name}: {self.status}" + ("" if self.value is None else f", {self.value:,.2f}"))
        if self.value is not None:
            for v in self.vars_:
                if abs(v.value) > 1e-9:
                    print(f"  {v.name:<18}{v.value:>12,.2f}")
`;
