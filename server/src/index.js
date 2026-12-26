// import "dotenv/config";
// import express from "express";
// import cors from "cors";
// import helmet from "helmet";
// import rateLimit from "express-rate-limit";
// import mongoose from "mongoose";
// import bcrypt from "bcryptjs";
// import api from "./routes/api.js";
// import { User } from "./models/index.js";
// const app = express();
// app.use(helmet());
// const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:5174,https://vemsio-eta.vercel.app")
//   .split(",")
//   .map((origin) => origin.trim())
//   .filter(Boolean);
// app.use(cors({
//   origin: allowedOrigins,
//   credentials: true
// }));
// app.use(express.json({ limit: "2mb" }));
// app.use("/api/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }));
// app.get("/api/health", (req, res) =>
//   res.json({ ok: true, service: "Vemsio API" }),
// );
// app.use("/api", api);
// app.use((err, req, res, next) => {
//   console.error(err);
//   res
//     .status(err.status || 500)
//     .json({ message: err.message || "Server error" });
// });
// await mongoose.connect(process.env.MONGO_URI);
// if (process.env.ADMIN_PASSWORD) {
//   const exists = await User.findOne({ role: "Admin" });
//   if (!exists) {
//     await User.create({
//       emp_id: process.env.ADMIN_EMP_ID || "admin",
//       name: "System Administrator",
//       department: "Administration",
//       role: "Admin",
//       password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
//     });
//     console.log("Initial admin created from environment variables");
//   }
// }
// const port = process.env.PORT || 5000;
// app.listen(port, () => console.log(`Vemsio API listening on ${port}`));


import dotenv from "dotenv";
// Keep explicit process environment values (for example PORT) ahead of .env.
dotenv.config();
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import api from "./routes/api.js";
import payrollApi from "./routes/payroll.js";
import { User } from "./models/index.js";

const app = express();

app.use(helmet());

const defaultOrigins =
  "http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174,https://vemsio-eta.vercel.app";
const allowedOrigins = [
  ...defaultOrigins.split(","),
  process.env.CLIENT_URL || "",
  ...(process.env.CORS_ORIGINS || "").split(","),
]
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      const localViteOrigin = /^https?:\/\/(localhost|127\.0\.0\.1):517\d{1,2}$/.test(origin || "");
      // Vercel creates deployment aliases for the same Vemsio project. Keep
      // those aliases usable without opening the API to every Vercel app.
      const vemsioVercelOrigin = /^https:\/\/vemsio(?:-[a-z0-9-]+)?\.vercel\.app$/.test(origin || "");
      if (!origin || allowedOrigins.includes(origin) || localViteOrigin || vemsioVercelOrigin) {
        return callback(null, true);
      }
      return callback(new Error("Origin is not allowed by CORS"));
    },
    credentials: true,
    exposedHeaders: ["Content-Disposition"],
  })
);

app.use(express.json({ limit: "2mb" }));

app.use(
  "/api/auth/login",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
  })
);

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "Vemsio API" });
});

let databasePromise;

async function ensureDatabase() {
  if (mongoose.connection.readyState === 1) return;
  if (!databasePromise) {
    databasePromise = mongoose.connect(process.env.MONGO_URI).then(async () => {
      if (process.env.ADMIN_PASSWORD) {
        const adminEmpId = process.env.ADMIN_EMP_ID || "admin";
        const password = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
        const existingAdmin = await User.findOne({ emp_id: adminEmpId });
        if (!existingAdmin) {
          await User.create({
            emp_id: adminEmpId,
            name: "System Administrator",
            department: "Administration",
            role: "Admin",
            password,
            active: true,
          });
          console.log("Initial admin created from environment variables");
        } else if (existingAdmin.role === "Admin") {
          // Keep the bootstrap admin usable when its Vercel password changes.
          existingAdmin.password = password;
          existingAdmin.active = true;
          await existingAdmin.save();
          console.log("Bootstrap admin password synchronized from environment variables");
        }
      }
    });
  }
  await databasePromise;
}

// Database-dependent API routes connect on demand, so /api/health can still
// report whether the Vercel function itself is running.
app.use("/api", async (req, res, next) => {
  try {
    await ensureDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

// Existing API routes
app.use("/api", api);

// Payroll API
app.use("/api/payroll", payrollApi);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);

  res.status(err.status || 500).json({
    message: err.message || "Server error",
  });
});

// Vercel imports the Express app as a serverless function. Local development
// still uses a normal HTTP listener.
export { app };
export default app;

if (!process.env.VERCEL) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => {
    console.log(`Vemsio API listening on ${port}`);
  });
}
