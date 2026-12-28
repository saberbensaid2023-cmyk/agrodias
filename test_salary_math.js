'use strict';
const assert = require('node:assert/strict');
const { calculate } = require('./public/salary-math.js');

const shortDay = calculate({method:'day',base:65,standardHours:7.5,ordinaryHours:4.5,overtimeHours:0,factor:1});
assert.ok(shortDay);
assert.equal(Number(shortDay.regular.toFixed(2)),39);
assert.equal(Number(shortDay.total.toFixed(2)),39);

const fullDay = calculate({method:'day',base:65,standardHours:7.5,ordinaryHours:7.5,overtimeHours:0,factor:1});
assert.equal(Number(fullDay.total.toFixed(2)),65);

const dayWithOvertime = calculate({method:'day',base:65,standardHours:7.5,ordinaryHours:7.5,overtimeHours:2,factor:1.5});
assert.equal(Number(dayWithOvertime.hourRate.toFixed(4)),8.6667);
assert.equal(Number(dayWithOvertime.overtime.toFixed(2)),26);
assert.equal(Number(dayWithOvertime.total.toFixed(2)),91);

const hourly = calculate({method:'hour',hourlyRate:12,ordinaryHours:6,overtimeHours:2,factor:1.5});
assert.equal(Number(hourly.regular.toFixed(2)),72);
assert.equal(Number(hourly.overtime.toFixed(2)),36);
assert.equal(Number(hourly.total.toFixed(2)),108);

const boxes = calculate({method:'box',quantity:40,unitRate:1.43,overtimeHours:0,overtimeRate:0,factor:1});
assert.equal(Number(boxes.total.toFixed(2)),57.2);
const boxesWithOvertime = calculate({method:'box',quantity:40,unitRate:1.43,overtimeHours:2,overtimeRate:9,factor:1.5});
assert.equal(Number(boxesWithOvertime.total.toFixed(2)),84.2);
const kilos = calculate({method:'kg',quantity:125.5,unitRate:0.42,overtimeHours:0,overtimeRate:0,factor:1});
assert.equal(Number(kilos.total.toFixed(2)),52.71);

for (const input of [
  {method:'day',base:65,standardHours:7.5,ordinaryHours:-1,overtimeHours:0,factor:1},
  {method:'day',base:65,standardHours:7.5,ordinaryHours:8,overtimeHours:0,factor:1},
  {method:'day',base:65,standardHours:0,ordinaryHours:4,overtimeHours:0,factor:1},
  {method:'day',base:65,standardHours:7.5,ordinaryHours:4,overtimeHours:-1,factor:1},
  {method:'hour',hourlyRate:12,ordinaryHours:25,overtimeHours:0,factor:1},
  {method:'box',quantity:0,unitRate:1.43,overtimeHours:0,overtimeRate:0,factor:1},
  {method:'box',quantity:40,unitRate:1.43,overtimeHours:2,overtimeRate:0,factor:1},
  {method:'kg',quantity:40,unitRate:0,overtimeHours:0,overtimeRate:0,factor:1},
  {method:'day',base:65,standardHours:7.5,ordinaryHours:7.5,overtimeHours:2,factor:4}
]) assert.equal(calculate(input), null);

const fs = require('node:fs');
const html = fs.readFileSync('index.html','utf8');
const sw = fs.readFileSync('public/sw.js','utf8');
assert.ok(html.includes('<script src="/salary-math.js"></script>'), 'Salary math must load before the main app script');
assert.ok(html.includes('window.AgroSalaryMath.calculate('), 'The visible salary tracker must use the tested calculation core');
assert.ok(sw.includes("'/salary-math.js'"), 'The calculation core must be included in the PWA shell');
assert.ok(sw.includes("agrodias-shell-v71"), 'The PWA cache must be versioned for the new calculation core');
console.log('PASS salary math: day proration, overtime, hourly, box and kilo modes, invalid inputs and active UI integration');
