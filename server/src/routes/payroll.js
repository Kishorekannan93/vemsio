import { Router } from "express";
import mongoose from "mongoose";

import {
  User,
  OperatorEntry,
  LeaveRequest,
} from "../models/index.js";

import {
  EmployeeSalary,
  PayrollPeriod,
  Payroll,
} from "../models/payroll.js";

import {
  auth,
  allow,
} from "../middleware/auth.js";

import {
  calculatePayroll,
  calculateApprovedLopDays,
  getMonthBounds,
  money,
} from "../utils/payroll.js";
import { buildPayslipPdf } from "../utils/payslipPdf.js";
import { timeToFloat } from "../utils/time.js";

const router = Router();

router.use(auth);

const validId = (value) =>
  mongoose.isValidObjectId(value);

const validPeriod = (year, month) =>
  Number.isInteger(Number(year)) &&
  Number(year) >= 2000 &&
  Number(year) <= 2200 &&
  Number.isInteger(Number(month)) &&
  Number(month) >= 1 &&
  Number(month) <= 12;

const componentKeys = [
  "basic_salary",
  "dearness_allowance",
  "medical_allowance",
  "housing_rent_allowance",
  "conveyance_allowance",
  "other_earnings",
];

const deductionKeys = [
  "esi",
  "pf",
  "salary_advance",
  "tds",
  "advance_deductions",
  "other_deductions",
];

const payrollRoles = ["Employee", "Project Leader"];
const attendanceThreshold = (_date, shift) =>
  shift === "SATURDAY" ? 300 : shift === "GENERAL" ? 510 : 450;

async function normalAttendanceDays(userId, year, month) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const end = `${year}-${String(month).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
  const rows = await OperatorEntry.find({ user_id: userId, date: { $gte: start, $lte: end }, category: { $ne: "OT" }, status: { $ne: "DELETED" }, deleted_time_log: "00:00" }).select("date shift production_hours").lean();
  const totals = new Map();
  for (const row of rows) {
    const key = `${row.date}|${row.shift || "GENERAL"}`;
    totals.set(key, (totals.get(key) || 0) + Math.round(timeToFloat(row.production_hours) * 60));
  }
  const dates = new Set();
  for (const [key, total] of totals) {
    const [date, shift] = key.split("|");
    if (!dates.has(date) && total >= attendanceThreshold(date, shift)) dates.add(date);
  }
  return dates.size;
}

function approvedLeaveDaysInMonth(rows, year, month) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const end = `${year}-${String(month).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
  let total = 0;
  for (const row of rows.filter((item) => item.status === "Approved")) {
    const from = row.start_date > start ? row.start_date : start;
    const to = row.end_date < end ? row.end_date : end;
    if (from > to) continue;
    if (Array.isArray(row.selected_dates) && row.selected_dates.length) {
      const selected = row.selected_dates.filter((date) => date >= start && date <= end).length;
      total += selected * (row.duration && row.duration !== "Full day" ? 0.5 : 1);
      continue;
    }
    if (row.duration && row.duration !== "Full day") { total += 0.5; continue; }
    const cursor = new Date(`${from}T12:00:00Z`), lastDate = new Date(`${to}T12:00:00Z`);
    while (cursor <= lastDate) { const day = cursor.getUTCDay(); if (day !== 0 && day !== 6) total += 1; cursor.setUTCDate(cursor.getUTCDate() + 1); }
  }
  return total;
}

function paidLeaveUsedThroughMonth(rows, year, month) {
  let used = 0;
  for (let currentMonth = 1; currentMonth <= month; currentMonth += 1) {
    const approved = approvedLeaveDaysInMonth(rows, year, currentMonth);
    const lop = calculateApprovedLopDays(rows, year, currentMonth);
    used += Math.max(0, approved - lop);
  }
  return Math.min(12, Math.round(used * 2) / 2);
}

const roundComponents = (input) =>
  Object.fromEntries(
    componentKeys.map((key) => [
      key,
      money(input?.[key] || 0),
    ])
  );

const roundDeductions = (input) =>
  Object.fromEntries(
    deductionKeys.map((key) => [
      key,
      money(input?.[key] || 0),
    ])
  );

// --------------------------------------------------
// ADMIN: GET EMPLOYEE SALARY CONFIGURATIONS
// --------------------------------------------------

router.get(
  "/salaries",
allow("Admin", "Accounts"),
  async (req, res) => {
    const rows = await EmployeeSalary.find()
      .populate(
        "user_id",
        "emp_id name department role"
      )
      .sort({ updatedAt: -1 });

    res.json(rows);
  }
);

// --------------------------------------------------
// ADMIN: CONFIGURE EMPLOYEE MONTHLY SALARY
// --------------------------------------------------

router.put(
  "/salaries/:userId",
allow("Admin", "Accounts"),
  async (req, res) => {
    if (!validId(req.params.userId)) {
      return res.status(400).json({
        message: "Invalid employee ID.",
      });
    }

    const employee = await User.findById(
      req.params.userId
    ).select("_id emp_id name role monthly_salary basic_salary");

    if (!employee || !payrollRoles.includes(employee.role) || employee.payroll_enabled === false) {
      return res.status(404).json({
        message: "Employee not found.",
      });
    }

    const salary = Number(
      req.body.monthly_gross_salary
    );

    const effectiveFrom = String(
      req.body.effective_from || ""
    ).trim();

    if (!Number.isFinite(salary) || salary <= 0) {
      return res.status(400).json({
        message: "Enter a valid monthly base salary.",
      });
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom) ||
      Number.isNaN(
        Date.parse(`${effectiveFrom}T00:00:00Z`)
      )
    ) {
      return res.status(400).json({
        message: "Enter a valid effective-from date.",
      });
    }

    const rawComponents = req.body.components || {};
    for (const key of componentKeys) {
      if (rawComponents[key] === undefined || rawComponents[key] === "") continue;
      const value = Number(rawComponents[key]);
      if (!Number.isFinite(value) || value < 0) {
        return res.status(400).json({ message: `Invalid earning component: ${key}.` });
      }
    }
    const components = roundComponents(rawComponents);

    const hasComponentBreakdown =
      Object.values(components).some(
        (value) => value > 0
      );

    const componentTotal = money(
      Object.values(components).reduce(
        (sum, value) => sum + value,
        0
      )
    );

    if (
      hasComponentBreakdown &&
      Math.abs(componentTotal - money(salary)) > 0.01
    ) {
      return res.status(400).json({
        message:
          "Earning components must add up to the configured monthly gross salary.",
      });
    }

    const row = await EmployeeSalary.findOneAndUpdate(
      {
        user_id: employee._id,
        effective_from: effectiveFrom,
      },
      {
        $set: {
          monthly_gross_salary: money(salary),
          components,
          effective_from: effectiveFrom,
          updated_by: req.user.id,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    await User.findByIdAndUpdate(employee._id, {
      $set: { monthly_salary: money(salary), basic_salary: components.basic_salary || employee.basic_salary || 0 },
    });

    res.json(row);
  }
);

// --------------------------------------------------
// ADMIN: GET PAYROLL PERIODS
// --------------------------------------------------

router.get(
  "/periods",
allow("Admin", "Accounts"),
  async (req, res) => {
    const periods = await PayrollPeriod.find().sort({
      year: -1,
      month: -1,
    });

    res.json(periods);
  }
);

// --------------------------------------------------
// ADMIN: CONFIGURE MONTHLY WORKING DAYS
// --------------------------------------------------

router.put(
  "/periods/:year/:month",
allow("Admin", "Accounts"),
  async (req, res) => {
    const year = Number(req.params.year);
    const month = Number(req.params.month);
    const workingDays = Number(req.body.working_days);

    if (!validPeriod(year, month)) {
      return res.status(400).json({
        message: "Invalid payroll year or month.",
      });
    }

    if (
      !Number.isInteger(workingDays) ||
      workingDays < 1 ||
      workingDays > 31
    ) {
      return res.status(400).json({
        message:
          "Working days must be a whole number between 1 and 31.",
      });
    }

    const existingPayroll = await Payroll.exists({
      year,
      month,
    });

    if (existingPayroll) {
      return res.status(409).json({
        message:
          "This payroll period already has credited salaries. Its working-day configuration is locked.",
      });
    }

    const period = await PayrollPeriod.findOneAndUpdate(
      {
        year,
        month,
      },
      {
        $set: {
          working_days: workingDays,
          configured_by: req.user.id,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    res.json(period);
  }
);

// --------------------------------------------------
// BUILD PAYROLL PREVIEW
// --------------------------------------------------

async function buildPayrollPreview(
  employee,
  year,
  month,
  deductions,
  claim
) {
  const monthBounds = getMonthBounds(year, month);

  const monthEnd = monthBounds.end;

  let [
    salaryRecord,
    period,
  ] = await Promise.all([
    EmployeeSalary.findOne({
      user_id: employee._id,
      effective_from: {
        $lte: monthEnd,
      },
    }).sort({
      effective_from: -1,
    }),

    PayrollPeriod.findOne({
      year,
      month,
    }),
  ]);

    if (Number(employee.monthly_salary) > 0) {
      salaryRecord = {
        monthly_gross_salary: Number(employee.monthly_salary),
        components: { basic_salary: Number(employee.basic_salary || 0) },
        effective_from: employee.date_of_joining || `${year}-01-01`,
      };
    }

  if (!salaryRecord) {
    throw Object.assign(
      new Error(
        "Admin has not configured this employee monthly salary."
      ),
      {
        status: 409,
      }
    );
  }

  if (!period) {
    throw Object.assign(
      new Error(
        "Admin must configure working days for this payroll month first."
      ),
      {
        status: 409,
      }
    );
  }

  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;

  const leaves = await LeaveRequest.find({
    user_id: employee._id,
    status: "Approved",
    start_date: {
      $lte: yearEnd,
    },
    end_date: {
      $gte: yearStart,
    },
  }).sort({
    start_date: 1,
  });

  const leaveLopDays = calculateApprovedLopDays(
    leaves,
    year,
    month
  );
  const attendanceDays = await normalAttendanceDays(employee._id, year, month);
  const approvedLeaveDays = approvedLeaveDaysInMonth(leaves, year, month);
  const missingLeaveDays = Math.max(
    0,
    Number(period.working_days) - attendanceDays - approvedLeaveDays
  );
  const paidLeaveUsedThroughSelectedMonth = paidLeaveUsedThroughMonth(leaves, year, month);
  // Only approved leave can cover an attendance gap. Never auto-create paid
  // leave for missing days: those days must be requested and approved first.
  const approvedPaidLeaveDays = Math.max(0, approvedLeaveDays - leaveLopDays);
  const paidLeaveDays = approvedPaidLeaveDays;
  const attendanceLopDays = missingLeaveDays;
  const lopDays = leaveLopDays + attendanceLopDays;

  const result = calculatePayroll({
    monthlyGrossSalary:
      salaryRecord.monthly_gross_salary,

    workingDays: period.working_days,

    lopDays,

    deductions,

    claim,
  });

  return {
    employee: {
      id: employee._id,
      emp_id: employee.emp_id,
      name: employee.name,
      department: employee.department,
    },

    year,
    month,

    ...result,

    salary_components: salaryRecord.components,

    salary_effective_from:
      salaryRecord.effective_from,

    attendance_days: attendanceDays,
    approved_leave_days: approvedLeaveDays,
    paid_leave_days: paidLeaveDays,
    approved_paid_leave_days: approvedPaidLeaveDays,
    auto_paid_leave_preview: 0,
    paid_leave_used_through_month: paidLeaveUsedThroughSelectedMonth,
    leave_required_days: missingLeaveDays,
    leave_lop_days: leaveLopDays,
    attendance_lop_days: attendanceLopDays,

    period: {
      start: monthBounds.start,
      end: monthBounds.end,
      working_days: period.working_days,
    },
  };
}

// --------------------------------------------------
// ADMIN: PAYROLL PREVIEW
// --------------------------------------------------

router.post(
  "/preview",
allow("Admin", "Accounts"),
  async (req, res) => {
    const {
      employee_id,
      year,
      month,
    } = req.body;

    if (
      !validId(employee_id) ||
      !validPeriod(Number(year), Number(month))
    ) {
      return res.status(400).json({
        message:
          "Select a valid employee and payroll period.",
      });
    }

    const employee = await User.findById(
      employee_id
    ).select(
      "_id emp_id name department role monthly_salary basic_salary date_of_joining date_of_birth designation pan bank_name account_number ifsc_code branch_name payroll_enabled"
    );

    if (!employee || employee.role === "Admin") {
      return res.status(404).json({
        message: "Employee not found.",
      });
    }

    try {
      const preview = await buildPayrollPreview(
        employee,
        Number(year),
        Number(month),
        roundDeductions(req.body.deductions),
        Number(req.body.claim || 0)
      );

      res.json(preview);
    } catch (error) {
      res.status(error.status || 400).json({
        message: error.message,
      });
    }
  }
);

router.post(
  "/preview-all",
allow("Admin", "Accounts"),
  async (req, res) => {
    const { year, month } = req.body;
    if (!validPeriod(Number(year), Number(month))) {
      return res.status(400).json({ message: "Select a valid payroll period." });
    }
    const employees = await User.find({
      role: { $in: payrollRoles },
      active: true,
      payroll_enabled: { $ne: false },
    }).select("_id emp_id name department role monthly_salary basic_salary date_of_joining date_of_birth designation pan bank_name account_number ifsc_code branch_name payroll_enabled");
    const rows = [];
    const blocked = [];
    for (const employee of employees) {
      try {
        const preview = await buildPayrollPreview(
          employee,
          Number(year),
          Number(month),
          roundDeductions(req.body.deductions),
          Number(req.body.claim || 0),
        );
        rows.push(preview);
        if (preview.leave_required_days > 0) {
          blocked.push({
            employee: { id: employee._id, emp_id: employee.emp_id, name: employee.name },
            leave_required_days: preview.leave_required_days,
            message: `Leave approval required for ${preview.leave_required_days} missing working day${preview.leave_required_days === 1 ? "" : "s"}.`,
          });
        }
      } catch (error) {
        blocked.push({ employee: { id: employee._id, emp_id: employee.emp_id, name: employee.name }, message: error.message });
      }
    }
    const sum = (key) => rows.reduce((total, row) => total + Number(row[key] || 0), 0);
    res.json({
      employee_count: employees.length,
      preview_count: rows.length,
      blocked,
      rows,
      monthly_gross_salary: sum("monthly_gross_salary"),
      attendance_days: sum("attendance_days"),
      working_days: sum("working_days"),
      paid_days: sum("paid_days"),
      lop_days: sum("lop_days"),
      net_salary: sum("net_salary"),
      deductions: { lop_deduction: sum("lop_days") },
    });
  }
);

// --------------------------------------------------
// ADMIN: PROCESS / RECORD PAYROLL CREDIT
// --------------------------------------------------

router.post(
  "/process",
allow("Admin", "Accounts"),
  async (req, res) => {
    const {
      employee_id,
      year,
      month,
    } = req.body;

    if (
      !validId(employee_id) ||
      !validPeriod(Number(year), Number(month))
    ) {
      return res.status(400).json({
        message:
          "Select a valid employee and payroll period.",
      });
    }

    const employee = await User.findById(
      employee_id
    ).select(
      "_id emp_id name department role monthly_salary basic_salary date_of_joining date_of_birth designation pan bank_name account_number ifsc_code branch_name payroll_enabled"
    );

    if (!employee || !payrollRoles.includes(employee.role) || employee.payroll_enabled === false) {
      return res.status(404).json({
        message: "Employee not found.",
      });
    }

    const already = await Payroll.findOne({
      user_id: employee._id,
      year: Number(year),
      month: Number(month),
    });

    if (already) {
      return res.status(409).json({
        message:
          "Salary has already been credited for this employee and month.",
      });
    }

    try {
      const preview = await buildPayrollPreview(
        employee,
        Number(year),
        Number(month),
        roundDeductions(req.body.deductions),
        Number(req.body.claim || 0)
      );

      if (preview.leave_required_days > 0) {
        return res.status(409).json({
          code: "LEAVE_REQUEST_REQUIRED",
          message: `Payroll cannot be generated. Submit and get approval for leave on ${preview.leave_required_days} missing working day${preview.leave_required_days === 1 ? "" : "s"}.`,
          leave_required_days: preview.leave_required_days,
          preview,
        });
      }

      const payroll = await Payroll.create({
        user_id: employee._id,

        emp_id: employee.emp_id,

        employee_name: employee.name,

        year: Number(year),

        month: Number(month),

        working_days: preview.working_days,

        paid_days: preview.paid_days,

        paid_leave_days: preview.paid_leave_days,

        lop_days: preview.lop_days,

        monthly_gross_salary:
          preview.monthly_gross_salary,

        per_day_salary:
          preview.per_day_salary,

        gross_earnings:
          preview.gross_earnings,

        deductions:
          preview.deductions,

        total_deductions:
          preview.total_deductions,

        claim: preview.claim,

        net_salary: preview.net_salary,

        salary_snapshot: {
          components: preview.salary_components,
          effective_from:
            preview.salary_effective_from,
          employee: {
            name: employee.name || "",
            emp_id: employee.emp_id || "",
            department: employee.department || "",
            designation: employee.designation || "",
            date_of_joining: employee.date_of_joining || "",
            date_of_birth: employee.date_of_birth || "",
            pan: employee.pan || "",
            bank_name: employee.bank_name || "",
            account_number: employee.account_number || "",
            ifsc: employee.ifsc_code || employee.ifsc || "",
          },
        },

        credited_by: req.user.id,
        credited_at: req.body.payroll_date ? new Date(`${String(req.body.payroll_date)}T12:00:00Z`) : new Date(),
      });

      payroll.payslip_filename = `${employee.emp_id}-${Number(year)}-${String(month).padStart(2, "0")}-payslip.pdf`;
      payroll.payslip_pdf = await buildPayslipPdf(payroll.toObject());
      payroll.payslip_template_version = 3;
      await payroll.save();

      res.status(201).json({
        message: "Payroll credited and recorded.",
        payroll,
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message:
            "Salary has already been credited for this employee and month.",
        });
      }

      res.status(error.status || 400).json({
        message: error.message,
      });
    }
  }
);

// --------------------------------------------------
// ADMIN: PAYROLL HISTORY
// --------------------------------------------------

router.get(
  "/history",
allow("Admin", "Accounts"),
  async (req, res) => {
    const filter = {};

    if (req.query.year) {
      filter.year = Number(req.query.year);
    }

    if (req.query.month) {
      filter.month = Number(req.query.month);
    }

    if (
      req.query.employee_id &&
      validId(req.query.employee_id)
    ) {
      filter.user_id = req.query.employee_id;
    }

    const rows = await Payroll.find(filter).select("-payslip_pdf").sort({
      year: -1,
      month: -1,
      credited_at: -1,
    });

    res.json(rows);
  }
);

// Bank bulk-transfer export. The field order and empty placeholders mirror the
// supplied bank reference: I/N, employee ID, account, amount, name, purpose,
// payment date, IFSC and bank name, with the intervening empty fields intact.
router.get("/bank-transfer.txt", allow("Admin", "Accounts"), async (req, res) => {
  const year = Number(req.query.year);
  const month = Number(req.query.month);
  if (!validPeriod(year, month)) return res.status(400).json({ message: "Choose a valid payroll year and month." });
  const rows = await Payroll.find({ year, month }).sort({ emp_id: 1 }).lean();
  const users = await User.find({ _id: { $in: rows.map((row) => row.user_id) } })
    .select("emp_id name bank_name account_number ifsc_code")
    .lean();
  const byId = new Map(users.map((user) => [String(user._id), user]));
  const lines = rows.map((row) => {
    const user = byId.get(String(row.user_id)) || {};
    const bank = String(user.bank_name || "").trim();
    const marker = /hdfc/i.test(bank) ? "I" : "N";
    const paidAt = row.credited_at ? new Date(row.credited_at) : new Date(year, month - 1, 1);
    const date = Number.isNaN(paidAt.getTime()) ? "" : `${String(paidAt.getDate()).padStart(2, "0")}/${String(paidAt.getMonth() + 1).padStart(2, "0")}/${paidAt.getFullYear()}`;
    return [marker, user.emp_id || row.emp_id || "", user.account_number || "", Number(row.net_salary || 0).toFixed(2), user.name || row.employee_name || "", "", "", "", "", "", "", "", "", "SALARY", "", "", "", "", "", "", "", date, "", user.ifsc_code || "", bank, "", ""].join(",");
  });
  const body = lines.length ? `${lines.join("\r\n")}\r\n` : "";
  res.set({ "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": `attachment; filename="salary-${year}-${String(month).padStart(2, "0")}.txt"` });
  res.send(body);
});

// --------------------------------------------------
// EMPLOYEE: OWN PAYSLIPS
// ADMIN: ALL PAYSLIPS
// --------------------------------------------------

router.get(
  "/my-payslips",
  async (req, res) => {
    if (["Employee", "Project Leader"].includes(req.user.role)) {
      const rows = await Payroll.find({
        user_id: req.user.id,
      }).select("-payslip_pdf").sort({
        year: -1,
        month: -1,
      });

      return res.json(rows);
    }

    if (["Admin", "Accounts"].includes(req.user.role)) {
      const rows = await Payroll.find().select("-payslip_pdf").sort({
        year: -1,
        month: -1,
        credited_at: -1,
      });

      return res.json(rows);
    }

    return res.status(403).json({
      message:
        "You do not have permission to view payslips.",
    });
  }
);

router.delete(
  "/:id",
allow("Admin", "Accounts"),
  async (req, res) => {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid payslip ID." });
    const deleted = await Payroll.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Payslip not found." });
    res.json({ message: "Payroll record deleted." });
  }
);

// --------------------------------------------------
// EMPLOYEE: OWN PAYSLIP
// ADMIN: ANY PAYSLIP
// --------------------------------------------------

router.get(
  "/payslips/:id",
  async (req, res) => {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid payslip ID.",
      });
    }

    const row = await Payroll.findById(req.params.id).select("-payslip_pdf");

    if (!row) {
      return res.status(404).json({
        message: "Payslip not found.",
      });
    }

    const isOwner =
      ["Employee", "Project Leader"].includes(req.user.role) &&
      String(row.user_id) === String(req.user.id);

    const isAdmin =
      ["Admin", "Accounts"].includes(req.user.role);

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message:
          "You cannot access this payslip.",
      });
    }

    // This endpoint returns payroll data as JSON.
    // PDF generation is not implemented in this batch.
    res.json(row);
  }
);

router.get(
  "/payslips/:id/pdf",
  async (req, res) => {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid payslip ID." });
    const row = await Payroll.findById(req.params.id);
    if (!row) return res.status(404).json({ message: "Payslip not found." });
    const isOwner = ["Employee", "Project Leader"].includes(req.user.role) && String(row.user_id) === String(req.user.id);
    if (!["Admin", "Accounts"].includes(req.user.role) && !isOwner) return res.status(403).json({ message: "You cannot download this payslip." });
    if (!row.payslip_pdf || row.payslip_template_version !== 3) {
      row.payslip_filename = row.payslip_filename || `${row.emp_id}-${row.year}-${String(row.month).padStart(2, "0")}-payslip.pdf`;
      row.payslip_pdf = await buildPayslipPdf(row.toObject());
      row.payslip_template_version = 3;
      await row.save();
    }
    res.set({ "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${row.payslip_filename || "payslip.pdf"}"`, "Content-Length": row.payslip_pdf.length });
    res.send(row.payslip_pdf);
  }
);

export default router;
