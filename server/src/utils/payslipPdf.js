// server/src/services/payslipPdf.js

import PDFDocument from "pdfkit";
import fs from "node:fs";
import path from "node:path";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;

const BLACK = "#202020";
const BORDER = "#292929";
const CONFIDENTIAL_BG = "#D9D9D9";

const number = (value) => {
  const result = Number(value);
  return Number.isFinite(result) ? result : 0;
};

const amount = (value) => `Rs. ${number(value).toFixed(2)}`;

const findLogo = () => {
  const candidates = [
    path.resolve(process.cwd(), "../client/public/logo.png"),
    path.resolve(process.cwd(), "client/public/logo.png"),
    path.resolve(process.cwd(), "../client/dist/logo.png"),
    path.resolve(process.cwd(), "public/logo.png"),
  ];

  return candidates.find((file) => fs.existsSync(file)) || null;
};

const drawText = (
  doc,
  value,
  x,
  y,
  width,
  size = 9,
  bold = false,
  align = "left",
) => {
  doc
    .font(bold ? "Helvetica-Bold" : "Helvetica")
    .fontSize(size)
    .fillColor(BLACK)
    .text(String(value ?? ""), x, y, {
      width,
      height: 18,
      lineBreak: false,
      ellipsis: true,
      align,
    });
};

const drawLine = (doc, x1, y1, x2, y2, width = 0.7) => {
  doc
    .save()
    .lineWidth(width)
    .strokeColor(BORDER)
    .moveTo(x1, y1)
    .lineTo(x2, y2)
    .stroke()
    .restore();
};

const drawRect = (doc, x, y, width, height, lineWidth = 0.8) => {
  doc
    .save()
    .lineWidth(lineWidth)
    .strokeColor(BORDER)
    .rect(x, y, width, height)
    .stroke()
    .restore();
};

const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const monthName = (month, year) => {
  const date = new Date(Number(year), Number(month) - 1, 1);

  return date.toLocaleString("en-IN", {
    month: "long",
  });
};

function getPayrollValues(payroll) {
  const snapshot = payroll.salary_snapshot || {};
  const components = snapshot.components || {};
  const employee = snapshot.employee || {};
  const deductions = payroll.deductions || {};

  const earnings = [
    ["BASIC SALARY", components.basic_salary],
    ["DEARNESS ALLOWANCE", components.dearness_allowance],
    ["MEDICAL ALLOWANCE", components.medical_allowance],
    ["HOUSING RENT ALLOWANCE", components.housing_rent_allowance],
    ["CONVEYANCE ALLOWANCE", components.conveyance_allowance],
  ];

  const deductionRows = [
    ["ESI", deductions.esi],
    ["PF", deductions.pf],
    ["SALARY ADVANCE", deductions.salary_advance],
    ["TDS", deductions.tds],
    ["ADVANCE DEDUCTIONS", deductions.advance_deductions],
    ["OTHER DEDUCTIONS", deductions.other_deductions],
  ];

  const gross = number(
    payroll.gross_earnings ?? payroll.monthly_gross_salary,
  );

  const earningTotal = earnings.reduce(
    (total, item) => total + number(item[1]),
    0,
  );

  const otherEarnings = number(
    components.other_earnings ??
      Math.max(0, gross - earningTotal),
  );

  const deductionTotal = deductionRows.reduce(
    (total, item) => total + number(item[1]),
    0,
  );

  return {
    employee,
    earnings,
    deductionRows,
    otherEarnings,
    gross: number(payroll.gross_earnings ?? gross),
    totalEarnings: number(
      payroll.gross_earnings ?? gross,
    ),
    totalDeductions: number(
      payroll.total_deductions ?? deductionTotal,
    ),
    claim: number(payroll.claim),
    netSalary: number(payroll.net_salary),
  };
}

function drawHeader(doc, payroll, employee) {
  const logoPath = findLogo();

  // Original logo position and proportions.
  if (logoPath) {
    try {
      doc.image(logoPath, 20, 20, {
        fit: [145, 90],
        align: "left",
        valign: "center",
      });
    } catch (error) {
      console.error("Payslip logo could not be loaded:", error.message);
    }
  }

  // Company details.
  drawText(doc, "Vemsio Mapping Solutions", 190, 54, 210, 10);
  drawText(doc, "5th Floor, Gamma Block Alpha City", 190, 68, 210, 10);
  drawText(doc, "Navalur Chennai", 190, 82, 210, 10);
  drawText(doc, "Tamilnadu India - 600130", 190, 96, 210, 10);

  // Confidential label.
  doc
    .save()
    .fillColor(CONFIDENTIAL_BG)
    .rect(354, 51, 158, 25)
    .fill()
    .restore();

  drawRect(doc, 354, 51, 158, 25, 0.8);

  drawText(
    doc,
    "Private & Confidential",
    354,
    58,
    158,
    10,
    false,
    "center",
  );

  drawText(
    doc,
    `Month & Year : ${monthName(payroll.month, payroll.year)} ${payroll.year}`,
    354,
    84,
    205,
    10,
  );

  drawText(doc, "PAY SLIP", 250, 157, 100, 10, false, "center");
}

function drawEmployeeDetails(doc, payroll, employee) {
  const leftX = 52;
  const leftValueX = 210;
  const rightX = 358;
  const rightValueX = 500;

  const rows = [
    [
      "EMPLOYEE NAME",
      employee.name || payroll.employee_name,
      "PAN",
      employee.pan,
    ],
    [
      "EMPLOYEE ID",
      employee.emp_id || payroll.emp_id,
      "BANK NAME",
      employee.bank_name,
    ],
    [
      "DESIGNATION",
      employee.designation || employee.department,
      "BANK A/C",
      employee.account_number,
    ],
    [
      "DATE OF JOINING",
      formatDate(employee.date_of_joining),
      "IFSC CODE",
      employee.ifsc,
    ],
    [
      "DATE OF BIRTH",
      formatDate(employee.date_of_birth),
      "WORKING DAYS",
      payroll.working_days,
    ],
    [
      "",
      "",
      "PAID DAYS",
      payroll.paid_days,
    ],
    [
      "",
      "",
      "LOSS OF DAYS",
      payroll.lop_days,
    ],
    [
      "",
      "",
      "PAID LEAVE AVAILABLE",
      payroll.paid_leave_available,
    ],
  ];

  const startY = 186;
  const rowHeight = 21;

  rows.forEach((row, index) => {
    const y = startY + index * rowHeight;

    drawText(doc, row[0], leftX, y, 155, 9.5, true);
    drawText(doc, row[1], leftValueX, y, 135, 9.5, true);

    drawText(doc, row[2], rightX, y, 140, 9.5, true);
    drawText(doc, row[3], rightValueX, y, 58, 9.5);
  });

  drawLine(doc, 12, 365, 583, 365, 1);
}

function drawSalaryTable(doc, values) {
  const left = 12;
  const right = 583;

  const earningLabelX = 14;
  const earningAmountX = 255;
  const deductionLabelX = 360;
  const deductionAmountX = 495;

  const tableTop = 388;
  const headingY = 397;

  drawLine(doc, left, tableTop, right, tableTop, 0.8);
  drawLine(doc, left, 420, right, 420, 0.8);

  drawText(doc, "EARNING", 80, headingY, 130, 9, false, "center");
  drawText(doc, "AMOUNT", 250, headingY, 100, 9, false, "center");
  drawText(doc, "DEDUCTIONS", 360, headingY, 120, 9, false, "center");
  drawText(doc, "AMOUNT", 490, headingY, 90, 9, false, "center");

  drawLine(doc, 357, tableTop, 357, 590);
  drawLine(doc, 483, tableTop, 483, 590);

  const rowStart = 426;
  const rowHeight = 24;

  const earningRows = [
    ...values.earnings,
    ["OTHER EARNINGS", values.otherEarnings],
  ];

  const deductionRows = [
    ...values.deductionRows,
    ["SALARY ADVANCE YET TO BE RETURN", 0],
  ];

  const count = Math.max(
    earningRows.length,
    deductionRows.length,
  );

  for (let i = 0; i < count; i += 1) {
    const y = rowStart + i * rowHeight;

    const earning = earningRows[i];
    const deduction = deductionRows[i];

    if (earning) {
      drawText(doc, earning[0], earningLabelX, y, 230, 8.7);
      drawText(
        doc,
        amount(earning[1]),
        earningAmountX,
        y,
        95,
        8.7,
      );
    }

    if (deduction) {
      drawText(
        doc,
        deduction[0],
        deductionLabelX,
        y,
        130,
        8.2,
      );

      drawText(
        doc,
        amount(deduction[1]),
        deductionAmountX,
        y,
        85,
        8.7,
      );
    }
  }

  drawLine(doc, left, 590, right, 590, 0.8);

  drawText(doc, "TOTAL EARNING", 55, 609, 170, 9, true);
  drawText(
    doc,
    amount(values.totalEarnings),
    earningAmountX,
    609,
    95,
    9,
    true,
  );

  drawText(doc, "TOTAL DEDUCTION", 365, 609, 125, 9, true);
  drawText(
    doc,
    amount(values.totalDeductions),
    deductionAmountX,
    609,
    85,
    9,
    true,
  );

  drawText(doc, "CLAIM", 405, 650, 80, 9);
  drawText(doc, amount(values.claim), 500, 650, 80, 9);

  drawText(doc, "NET SALARY", 390, 690, 100, 9, true);
  drawText(
    doc,
    amount(values.netSalary),
    500,
    690,
    80,
    9,
    true,
  );

  drawText(doc, "TOTAL", 405, 730, 80, 9, true);
  drawText(
    doc,
    amount(values.netSalary),
    500,
    730,
    80,
    9,
    true,
  );
}

export function buildPayslipPdf(payroll) {
  if (!payroll) {
    throw new Error("Payroll record is required");
  }

  const doc = new PDFDocument({
    size: "A4",
    margins: {
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    },
    autoFirstPage: true,
    compress: true,
    info: {
      Title: `Payslip - ${payroll.employee_name || payroll.emp_id}`,
      Author: "Vemsio Mapping Solutions",
      Subject: "Employee Payslip",
    },
  });

  const chunks = [];

  doc.on("data", (chunk) => chunks.push(chunk));

  const result = new Promise((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const values = getPayrollValues(payroll);

  // Original page border.
  drawRect(doc, 12, 12, PAGE_WIDTH - 24, PAGE_HEIGHT - 24, 1.1);

  drawHeader(doc, payroll, values.employee);
  drawEmployeeDetails(doc, payroll, values);
  drawSalaryTable(doc, values);

  drawText(
    doc,
    "This is a system generated payslip and does not require signature",
    150,
    790,
    300,
    9,
    false,
    "center",
  );

  doc.end();

  return result;
}