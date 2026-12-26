import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPayslipPdf } from './payslipPdf.js';

test('payslip generator returns a real single-page PDF from payroll snapshot data', async () => {
  const pdf = await buildPayslipPdf({
    employee_name: 'Akash Thirumavalavan', emp_id: '1002', year: 2026, month: 11,
    working_days: 24, paid_days: 24, lop_days: 0, monthly_gross_salary: 20000,
    gross_earnings: 20000, total_deductions: 500, claim: 0, net_salary: 19500,
    salary_snapshot: { components: { basic_salary: 20000 } },
    deductions: { esi: 100, pf: 400 },
  });
  const source = pdf.toString('latin1');
  assert.equal(source.startsWith('%PDF-'), true);
  assert.equal((source.match(/\/Type \/Page\b/g) || []).length, 1);
  assert.equal(source.includes('/Type /Page'), true);
  assert.equal(pdf.length > 1000, true);
  assert.equal(source.includes('%%EOF'), true);
});
