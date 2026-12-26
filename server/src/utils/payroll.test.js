import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePayroll } from './payroll.js';

test('payroll rejects missing or invalid salary', () => {
  assert.throws(() => calculatePayroll({ monthlyGrossSalary: 0, workingDays: 20 }), /salary/i);
  assert.throws(() => calculatePayroll({ monthlyGrossSalary: 'not-a-number', workingDays: 20 }), /salary/i);
});

test('payroll rejects missing or invalid working days', () => {
  assert.throws(() => calculatePayroll({ monthlyGrossSalary: 30000, workingDays: 0 }), /working days/i);
  assert.throws(() => calculatePayroll({ monthlyGrossSalary: 30000, workingDays: 20.5 }), /working days/i);
});

test('payroll calculates per-day salary from configured working days', () => {
  const result = calculatePayroll({ monthlyGrossSalary: 30000, workingDays: 20 });
  assert.equal(result.per_day_salary, 1500);
  assert.equal(result.gross_earnings, 30000);
});

test('payroll applies LOP, deductions and claim with decimal-safe totals', () => {
  const result = calculatePayroll({
    monthlyGrossSalary: 30000,
    workingDays: 20,
    lopDays: 2,
    deductions: { esi: 100.125, pf: 200.125 },
    claim: 50.555,
  });
  assert.equal(result.per_day_salary, 1500);
  assert.equal(result.deductions.lop_deduction, 3000);
  assert.equal(result.total_deductions, 3300.26);
  assert.equal(result.net_salary, 26750.3);
});
