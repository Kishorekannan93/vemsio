const money = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export function calculatePayroll({
  monthlyGrossSalary,
  workingDays,
  lopDays = 0,
  deductions = {},
  claim = 0,
}) {
  const salary = Number(monthlyGrossSalary);
  const days = Number(workingDays);
  const lop = Number(lopDays);

  if (!Number.isFinite(salary) || salary <= 0) {
    throw new Error(
      "A valid Admin-configured monthly salary is required."
    );
  }

  if (!Number.isInteger(days) || days < 1 || days > 31) {
    throw new Error(
      "Monthly working days must be between 1 and 31."
    );
  }

  if (!Number.isFinite(lop) || lop < 0 || lop > days) {
    throw new Error(
      "LOP days must be between 0 and the configured working days."
    );
  }

  const perDaySalary = salary / days;

  const lopDeduction = money(perDaySalary * lop);

  const normalized = {
    esi: money(deductions.esi ?? 0),
    pf: money(deductions.pf ?? 0),
    salary_advance: money(deductions.salary_advance ?? 0),
    tds: money(deductions.tds ?? 0),
    advance_deductions: money(
      deductions.advance_deductions ?? 0
    ),
    other_deductions: money(
      deductions.other_deductions ?? 0
    ),
    lop_deduction: lopDeduction,
  };

  for (const [key, value] of Object.entries(normalized)) {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`Invalid deduction: ${key}`);
    }
  }

  const totalDeductions = money(
    Object.values(normalized).reduce(
      (sum, value) => sum + value,
      0
    )
  );

  const normalizedClaim = money(claim ?? 0);

  if (
    !Number.isFinite(normalizedClaim) ||
    normalizedClaim < 0
  ) {
    throw new Error(
      "Claim must be a valid non-negative amount."
    );
  }

  const netSalary = money(
    salary - totalDeductions + normalizedClaim
  );

  if (netSalary < 0) {
    throw new Error(
      "Total deductions cannot exceed gross salary plus claim."
    );
  }

  return {
    working_days: days,
    paid_days: Math.max(0, days - lop),
    lop_days: lop,

    monthly_gross_salary: money(salary),
    per_day_salary: money(perDaySalary),

    gross_earnings: money(salary),

    deductions: normalized,
    total_deductions: totalDeductions,

    claim: normalizedClaim,
    net_salary: netSalary,
  };
}

export function getMonthBounds(year, month) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;

  const lastDay = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate();

  const end = `${year}-${String(month).padStart(2, "0")}-${String(
    lastDay
  ).padStart(2, "0")}`;

  return {
    start,
    end,
    lastDay,
  };
}

// Approved non-unpaid leave consumes the shared annual
// 12-day paid-leave allowance in chronological order.
// Unpaid leave is always LOP.
// Weekends are excluded for full-day leave.
export function calculateApprovedLopDays(
  leaveRequests,
  year,
  month
) {
  const {
    start: monthStart,
    end: monthEnd,
  } = getMonthBounds(year, month);

  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;

  const approved = (leaveRequests || [])
    .filter(
      (row) =>
        row.status === "Approved" &&
        row.start_date <= yearEnd &&
        row.end_date >= yearStart
    )
    .sort(
      (a, b) =>
        a.start_date.localeCompare(b.start_date) ||
        String(a._id).localeCompare(String(b._id))
    );

  let paidEntitlementUsed = 0;
  let monthLop = 0;

  for (const row of approved) {
    const start =
      row.start_date < yearStart
        ? yearStart
        : row.start_date;

    const end =
      row.end_date > yearEnd
        ? yearEnd
        : row.end_date;

    const dates = [];

    if (Array.isArray(row.selected_dates) && row.selected_dates.length) {
      for (const date of row.selected_dates) {
        if (date >= yearStart && date <= yearEnd) {
          dates.push({ date, days: row.duration && row.duration !== "Full day" ? 0.5 : 1 });
        }
      }
    } else if (row.duration && row.duration !== "Full day") {
      dates.push({
        date: start,
        days: 0.5,
      });
    } else {
      const cursor = new Date(`${start}T12:00:00Z`);
      const last = new Date(`${end}T12:00:00Z`);

      while (cursor <= last) {
        const weekday = cursor.getUTCDay();

        if (weekday !== 0 && weekday !== 6) {
          dates.push({
            date: cursor.toISOString().slice(0, 10),
            days: 1,
          });
        }

        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
    }

    for (const item of dates) {
      const isUnpaid = row.leave_type === "Unpaid leave";

      let lopForDate = 0;

      if (isUnpaid) {
        lopForDate = item.days;
      } else {
        const remainingPaid = Math.max(
          0,
          12 - paidEntitlementUsed
        );

        const paidForDate = Math.min(
          item.days,
          remainingPaid
        );

        lopForDate = item.days - paidForDate;

        paidEntitlementUsed += paidForDate;
      }

      if (
        item.date >= monthStart &&
        item.date <= monthEnd
      ) {
        monthLop += lopForDate;
      }
    }
  }

  return Math.round(monthLop * 2) / 2;
}

export { money };
