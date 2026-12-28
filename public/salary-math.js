(function (root) {
  'use strict';
  function calculate(input) {
    const x = input && typeof input === 'object' ? input : {};
    const method = String(x.method || '');
    const positive = value => Number.isFinite(value) && value > 0;
    const nonnegative = value => Number.isFinite(value) && value >= 0;
    const factor = Number(x.factor);
    if (!Number.isFinite(factor) || factor < 1 || factor > 3) return null;
    const overtimeHours = method === 'kg' ? 0 : Number(x.overtimeHours);
    if (!nonnegative(overtimeHours) || overtimeHours > 16) return null;

    let regular = 0, overtime = 0, rate = 0, base = 0, standard = 0;
    if (method === 'day') {
      base = Number(x.base);
      standard = Number(x.standardHours);
      const ordinaryHours = Number(x.ordinaryHours);
      if (!positive(base) || !positive(standard) || standard > 24 ||
          !nonnegative(ordinaryHours) || ordinaryHours > standard ||
          ordinaryHours + overtimeHours <= 0) return null;
      rate = base / standard;
      regular = ordinaryHours * rate;
      overtime = overtimeHours * rate * factor;
    } else if (method === 'hour') {
      rate = Number(x.hourlyRate);
      const ordinaryHours = Number(x.ordinaryHours);
      if (!positive(rate) || !nonnegative(ordinaryHours) || ordinaryHours > 24 ||
          ordinaryHours + overtimeHours <= 0) return null;
      regular = ordinaryHours * rate;
      overtime = overtimeHours * rate * factor;
    } else if (method === 'box' || method === 'kg') {
      const quantity = Number(x.quantity), unitRate = Number(x.unitRate);
      if (!positive(quantity) || quantity > 100000 || !positive(unitRate)) return null;
      rate = unitRate;
      regular = quantity * unitRate;
      if (method === 'box' && overtimeHours > 0) {
        const overtimeRate = Number(x.overtimeRate);
        if (!positive(overtimeRate)) return null;
        overtime = overtimeHours * overtimeRate * factor;
      }
    } else return null;

    const total = regular + overtime;
    if (![regular, overtime, total, rate].every(Number.isFinite) || total <= 0) return null;
    return { regular, overtime, total, hourRate: rate, ot: overtimeHours, m: method, base, standard };
  }
  const api = Object.freeze({ calculate });
  root.AgroSalaryMath = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
