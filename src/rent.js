(() => {
  const el = (k) => document.getElementById(k),
    fmt = (n, dec = 0) =>
      n.toLocaleString("en-IN", { maximumFractionDigits: dec }),
    rs = (v) => "₹" + fmt(v);
  function compute() {
    let m = +el("basis").value,
      x = m / 0.09290304,
      r = Math.max(0, +el("rate").value),
      v = r * x,
      b = m === 2730.64;
    el("slide").value = r;
    el("amount").textContent = el("monthly").textContent = rs(v);
    el("rateRead").textContent =
      (b ? "Built-up" : "Carpet") + " · ₹" + fmt(r, 2) + "/ft²";
    el("year").textContent = rs(v * 12);
    el("formula").textContent =
      fmt(x, 2) + " sq ft × ₹" + fmt(r, 2) + " per sq ft";
    el("other").textContent =
      (b ? "Carpet" : "Built-up") +
      " area would yield " +
      rs(((b ? 2681.02 : 2730.64) * r) / 0.09290304) +
      " per month.";
  }
  el("slide").oninput = () => {
    el("rate").value = el("slide").value;
    compute();
  };
  el("basis").onchange = el("rate").oninput = compute;
  el("rate").onchange = () => {
    el("rate").value = Math.max(0, +el("rate").value);
    compute();
  };
  compute();
})();
