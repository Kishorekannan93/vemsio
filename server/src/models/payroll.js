import mongoose from "mongoose";

const { Schema, model } = mongoose;

// Employee salary configuration.
// A new record can be created for a new effective date.
// Old salary records remain available for historical payroll.
export const EmployeeSalary = model(
  "EmployeeSalary",
  new Schema(
    {
      user_id: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
      },

      monthly_gross_salary: {
        type: Number,
        required: true,
        min: 0.01,
      },

      components: {
        basic_salary: {
          type: Number,
          default: 0,
          min: 0,
        },

        dearness_allowance: {
          type: Number,
          default: 0,
          min: 0,
        },

        medical_allowance: {
          type: Number,
          default: 0,
          min: 0,
        },

        housing_rent_allowance: {
          type: Number,
          default: 0,
          min: 0,
        },

        conveyance_allowance: {
          type: Number,
          default: 0,
          min: 0,
        },

        other_earnings: {
          type: Number,
          default: 0,
          min: 0,
        },
      },

      effective_from: {
        type: String,
        required: true,
      },

      updated_by: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    },
    {
      timestamps: true,
    }
  ).index(
    {
      user_id: 1,
      effective_from: 1,
    },
    {
      unique: true,
    }
  )
);

// Monthly working-day configuration.
export const PayrollPeriod = model(
  "PayrollPeriod",
  new Schema(
    {
      year: {
        type: Number,
        required: true,
        min: 2000,
        max: 2200,
      },

      month: {
        type: Number,
        required: true,
        min: 1,
        max: 12,
      },

      working_days: {
        type: Number,
        required: true,
        min: 1,
      },

      configured_by: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    },
    {
      timestamps: true,
      strict: true,
    }
  ).index(
    {
      year: 1,
      month: 1,
    },
    {
      unique: true,
    }
  )
);

// Immutable payroll record for each employee and month.
export const Payroll = model(
  "Payroll",
  new Schema(
    {
      user_id: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
      },

      emp_id: {
        type: String,
        required: true,
      },

      employee_name: {
        type: String,
        required: true,
      },

      year: {
        type: Number,
        required: true,
      },

      month: {
        type: Number,
        required: true,
      },

      working_days: {
        type: Number,
        required: true,
      },

      paid_days: {
        type: Number,
        required: true,
      },

      paid_leave_days: {
        type: Number,
        default: 0,
        min: 0,
      },

      lop_days: {
        type: Number,
        required: true,
        min: 0,
      },

      monthly_gross_salary: {
        type: Number,
        required: true,
      },

      per_day_salary: {
        type: Number,
        required: true,
      },

      gross_earnings: {
        type: Number,
        required: true,
      },

      deductions: {
        esi: {
          type: Number,
          default: 0,
          min: 0,
        },

        pf: {
          type: Number,
          default: 0,
          min: 0,
        },

        salary_advance: {
          type: Number,
          default: 0,
          min: 0,
        },

        tds: {
          type: Number,
          default: 0,
          min: 0,
        },

        advance_deductions: {
          type: Number,
          default: 0,
          min: 0,
        },

        other_deductions: {
          type: Number,
          default: 0,
          min: 0,
        },

        lop_deduction: {
          type: Number,
          default: 0,
          min: 0,
        },
      },

      total_deductions: {
        type: Number,
        required: true,
      },

      claim: {
        type: Number,
        default: 0,
      },

      net_salary: {
        type: Number,
        required: true,
      },

      salary_snapshot: {
        type: Schema.Types.Mixed,
        required: true,
      },

      payslip_pdf: {
        type: Buffer,
        default: null,
      },

      payslip_filename: {
        type: String,
        default: "",
      },

      payslip_template_version: {
        type: Number,
        default: 1,
      },

      status: {
        type: String,
        enum: ["Credited"],
        default: "Credited",
      },

      credited_by: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },

      credited_at: {
        type: Date,
        default: Date.now,
      },
    },
    {
      timestamps: true,
    }
  ).index(
    {
      user_id: 1,
      year: 1,
      month: 1,
    },
    {
      unique: true,
    }
  )
);
