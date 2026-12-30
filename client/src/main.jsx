import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  ClipboardList,
  ChartNoAxesCombined,
  Wallet,
  LogOut,
  Menu,
  Plus,
  Upload,
  RefreshCw,
  Trash2,
  Search,
  Clock3,
  ChevronRight,
  Activity,
  Target,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  X,
  Smartphone,
  MoreHorizontal,
  CircleHelp,
  CheckCircle2,
  AlertTriangle,
  Filter,
  ArrowUpRight,
  Gauge,
  BarChart3,
  Bell,
  Check,
  XCircle,
  Send,
  Download,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LabelList,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  AreaChart,
  Area,
} from "recharts";
import "./style.css";

const localToday = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
};
const DEFAULT_INVOICE_SETTINGS = {
  company_name: "VEMSIO MAPPING SOLUTIONS PVT LTD",
  company_address_line1: "5th Floor Gamma block Alpha City",
  company_address_line2: "OMR Navalur Chennai",
  company_city: "Chennai",
  company_state: "Tamilnadu",
  company_country: "India",
  company_postal_code: "600130",
  bank_name: "HDFC BANK LTD",
  bank_ifsc: "HDFC0000111",
  bank_swift: "HDFCBINBBHE",
  bank_account_number: "99998754496785",
  bank_account_name: "VEMSIO MAPPING SOLUTIONS PVT LTD",
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("vemsio_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const roleNav = {
  Admin: [
    ["Overview", "overview"],
    ["Leave management", "leave"],
    ["Overtime", "overtime"],
    ["Payroll", "payroll"],
    ["Users", "users"],
    ["Projects", "projects"],
    ["Operator History", "operator"],
    // ["Project Leader", "leader"],
    ["Performance", "performance"],
  ],
  "Project Leader": [
    ["Overview", "overview"],
    ["Leave management", "leave"],
    ["Overtime", "overtime"],
    ["Work Entry", "work"],
    ["Monitoring", "operator"],
    ["Projects", "projects"],
    // ["Reports", "leader"],
    ["Performance", "performance"],
    ["Payslips", "payslips"],
  ],
  Employee: [
    ["Overview", "overview"],
    ["Leave management", "leave"],
    ["Overtime", "overtime"],
    ["Work Entry", "work"],
    ["My History", "operator"],
    ["Payslips", "payslips"],
  ],
  Accounts: [
    ["Overview", "overview"],
    ["Leave management", "leave"],
    ["Accounts Entries", "accounts"],
    ["Payroll", "payroll"],
    ["Payslips", "payslips"],
    ["Projects", "projects"],
  ],
};
const displayRole = (role) => role === "Admin" ? "HR" : role === "Project Leader" ? "Project Manager" : role;
const navIcons = {
  overview: LayoutDashboard,
  users: Users,
  projects: FolderKanban,
  operator: ClipboardList,
  work: Clock3,
  leader: ClipboardList,
  performance: ChartNoAxesCombined,
  accounts: Wallet,
  leave: CalendarDays,
  overtime: Clock3,
};
const palette = ["#167541", "#22a78b", "#f2a541", "#ed6b78", "#4b9be8"];

function Login({ onLogin }) {
  const [emp, setEmp] = useState(""),
    [password, setPassword] = useState(""),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const { data } = await api.post("/auth/login", { emp_id: emp, password });
      localStorage.setItem("vemsio_token", data.token);
      onLogin(data.user);
    } catch (error) {
      setErr(error.response?.data?.message || "Unable to connect to server");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <div className="login-art">
        <div className="login-brand">
    <img className="brand-logo" src="/logo.png" alt="Vemsio logo" />
          <span>
            <b>VEMSIO</b>
            <small>WORKSPACE</small>
          </span>
        </div>
        <div className="scene-panels" aria-hidden="true">
          <i /><i /><i /><i /><i /><i />
          <b className="scene-scan" />
          <div className="gold-dust">{Array.from({ length: 30 }, (_, index) => <i key={index} />)}</div>
          <span className="scene-label scene-label-one">VEMSIO / 2026</span>
          <span className="scene-label scene-label-two">WORKSPACE SYSTEM</span>
        </div>
        <div className="login-visual" aria-hidden="true">
          <div className="visual-kicker">WORKFORCE / PROJECT CONTROL</div>
          <h1>Move work<br /><strong>forward.</strong></h1>
          <p>One focused workspace for every team, project and performance.</p>
          <div className="visual-status"><span className="status-light" /><span>Workspace systems online</span><b>LIVE</b></div>
          <div className="visual-bars"><i /><i /><i /><i /><i /></div>
          <div className="visual-index">VMS<br /><b>01</b></div>
        </div>
        <div className="login-message">
          <span className="eyebrow">VEMSIO WORKSPACE</span>
          <h1>
            Your work.
            <br />
            <em>In one place.</em>
          </h1>
          <p>Projects, people and performance — all in one clear view.</p>
          <div className="login-workspace-card"><CalendarDays size={20}/><span><b>Vemsio VMS</b><small>Workforce and project workspace</small></span><CheckCircle2 size={18}/></div>
        </div>
        <small className="login-foot">
          Vemsio · Workforce & Project Management
        </small>
      </div>
      <div className="login-side">
        <form className="login-card" onSubmit={submit}>
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Sign in to your workspace</h2>
          <p className="muted">
            Use the employee ID and password provided by your administrator.
          </p>
          <label>Employee ID</label>
          <input
            value={emp}
            onChange={(e) => setEmp(e.target.value)}
            placeholder="Enter employee ID"
            autoComplete="username"
            required
          />
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            autoComplete="current-password"
            required
          />
          {err && <p className="error">{err}</p>}
          <button className="primary wide" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"} <ChevronRight size={17} />
          </button>
          <small className="login-help">
            Accounts are created by your administrator.
          </small>
        </form>
      </div>
    </main>
  );
}

function App() {
  const [user, setUser] = useState(null),
    [checking, setChecking] = useState(true);
  useEffect(() => {
    if (localStorage.getItem("vemsio_token"))
      api
        .get("/auth/me")
        .then((r) => setUser(r.data.user))
        .catch(() => localStorage.removeItem("vemsio_token"))
        .finally(() => setChecking(false));
    else setChecking(false);
  }, []);
  function logout() {
    localStorage.removeItem("vemsio_token");
    setUser(null);
  }
  if (checking)
    return (
      <div className="app-loading">
        <span className="loader" />
        Preparing your workspace…
      </div>
    );
  return user ? (
    <Dashboard user={user} logout={logout} />
  ) : (
    <Login onLogin={setUser} />
  );
}

function Dashboard({ user, logout }) {
  const pageStorageKey = `vemsio_page_${user.id || user.emp_id || user.role}`;
  const [page, setPage] = useState(() => localStorage.getItem(pageStorageKey) || "overview"),
    [data, setData] = useState([]),
    [stats, setStats] = useState({}),
    [loading, setLoading] = useState(false);
  const [query, setQuery] = useState(""),
    [historyEmployee, setHistoryEmployee] = useState("all"),
    [historyDate, setHistoryDate] = useState(""),
    [historyYear, setHistoryYear] = useState("all"),
    [projects, setProjects] = useState({ modules: [], availableModules: [], dispatched: [], projectDetails: [] }),
    [invoiceSettings, setInvoiceSettings] = useState(DEFAULT_INVOICE_SETTINGS),
    [nextInvoiceNumber, setNextInvoiceNumber] = useState(""),
    [moduleWorks, setModuleWorks] = useState([]),
    [modal, setModal] = useState(false),
    [editing, setEditing] = useState(null),
    [notice, setNotice] = useState("");
  const [summaryDate, setSummaryDate] = useState(
    localToday(),
  );
  const [summary, setSummary] = useState({
    remaining: "—",
    production: "—",
    capacity: "",
    shift: user.shift || "",
  });
  const [selectedShift, setSelectedShift] = useState(user.shift || "");
  const [menuOpen, setMenuOpen] = useState(false),
    [notifications, setNotifications] = useState({items:[],unread:0}),
    [notificationsOpen, setNotificationsOpen] = useState(false),
    [performanceRange, setPerformanceRange] = useState("30"),
    [selectedInsight, setSelectedInsight] = useState("efficiency"),
    [performanceTrend, setPerformanceTrend] = useState([]);
  const nav = roleNav[user.role] || roleNav.Employee;

  const newestFirst = (items) => [...(Array.isArray(items) ? items : [])].sort((a, b) => {
    const stamp = (row) => {
      if (row?.createdAt) return Date.parse(row.createdAt) || 0;
      if (row?.credited_at) return Date.parse(row.credited_at) || 0;
      if (row?.year && row?.month) return Date.UTC(Number(row.year), Number(row.month) - 1, 1);
      const value = row?.completed_at || row?.date || row?.start_date || row?.updatedAt;
      return value ? Date.parse(`${value}T23:59:59`) || 0 : 0;
    };
    return stamp(b) - stamp(a) || String(b?._id || "").localeCompare(String(a?._id || ""));
  });

  async function load() {
    setLoading(true);
    try {
      const [dash, projectData] = await Promise.all([
        api.get("/dashboard"),
        api.get("/projects"),
      ]);
      setStats(dash.data);
      setProjects(projectData.data);
      if (page === "accounts") {
        const [settings, next] = await Promise.all([api.get("/accounts-invoice-settings"), api.get("/accounts-next-invoice-number")]);
        setInvoiceSettings(settings.data);
        setNextInvoiceNumber(next.data.invoice_number || "");
      }
      const notificationData = await api.get("/notifications");
      setNotifications(notificationData.data);
      if (page === "work") {
        const daily = await api.get("/operator-entries/daily-summary", {
          params: { date: summaryDate, shift: selectedShift || undefined },
        });
        setSummary(daily.data);
      }
      const endpoints = {
        payroll: "/payroll/history",
        payslips: "/payroll/my-payslips",
        users: "/users",
        projects: "/projects",
        operator: "/operator-entries",
        work: "/operator-entries/my",
        leader: "/project-leader-entries",
        performance: "/performance",
        accounts: "/accounts-entries",
        leave: "/leave-requests",
        overtime: "/overtime-requests",
      };
      if (endpoints[page]) {
        let result;
        if (page === "performance") {
          result = await api.get("/performance/analytics", {
            params: { days: performanceRange },
          });
          setPerformanceTrend(result.data.dailyTrend || []);
        } else if (page === "work") {
          // The work screen is a selected-day view; do not mix other dates into it.
          result = await api.get(endpoints[page], { params: { date: summaryDate } });
        } else result = await api.get(endpoints[page]);
        const records = page === "projects"
          ? result.data.modules
          : page === "performance"
            ? result.data.records || []
            : result.data;
        setData(newestFirst(records));
      } else setData([]);
    } catch (error) {
      setNotice(
        error.response?.data?.message ||
          "Could not load data. Check the API connection.",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [page, summaryDate, performanceRange, selectedShift]);
  useEffect(() => {
    localStorage.setItem(pageStorageKey, page);
  }, [page, pageStorageKey]);
  useEffect(() => {
    if (user.role === "Employee" && page === "performance") setPage("overview");
  }, [user.role, page]);
  useEffect(() => {
    const refreshNotifications = async () => {
      try { const {data: next} = await api.get("/notifications"); setNotifications(next); }
      catch { /* Keep the last notification state while offline. */ }
    };
    const timer = window.setInterval(refreshNotifications, 30000);
    return () => window.clearInterval(timer);
  }, []);
  const filtered = useMemo(
    () => data.filter((row) => {
      const textMatch = JSON.stringify(row).toLowerCase().includes(query.toLowerCase());
      const employee = row.emp_id || row.employee_name || row.name || "";
      const rowDate = row.date || row.start_date || row.completed_at || row.credited_at || "";
      const rowYear = row.year || String(rowDate).slice(0, 4);
      return textMatch &&
        (historyEmployee === "all" || employee === historyEmployee) &&
        (!historyDate || String(rowDate).slice(0, 10) === historyDate) &&
        (historyYear === "all" || String(rowYear) === String(historyYear));
    }),
    [data, query, historyEmployee, historyDate, historyYear],
  );
  const historyEmployees = useMemo(() => [...new Set(data.map((row) => row.emp_id || row.employee_name || row.name).filter(Boolean))].sort(), [data]);
  const historyYears = useMemo(() => [...new Set(data.map((row) => row.year || String(row.date || row.start_date || row.completed_at || row.credited_at || "").slice(0, 4)).filter((year) => /^\d{4}$/.test(String(year))))].sort((a, b) => Number(b) - Number(a)), [data]);
  function flash(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4500);
  }
  async function openNotification(item) {
    try {
      if (!item?.read && item?._id) await api.patch(`/notifications/${encodeURIComponent(item._id)}/read`);
    } catch (error) {
      setNotice(error.response?.data?.message || "Notification status could not be updated.");
    } finally {
      setNotifications((current) => ({
        ...current,
        unread: Math.max(0, Number(current?.unread || 0) - (item?.read ? 0 : 1)),
        items: (current?.items || []).map((row) => row._id === item?._id ? { ...row, read: true } : row),
      }));
      setNotificationsOpen(false);
      changePage("leave");
      await load();
    }
  }
  async function remove(kind, id) {
    if (!id || id === "undefined" || id === "null") {
      flash("This record has no valid ID. Refresh the page and try again.");
      return;
    }
    if (!window.confirm("Delete this record? This action cannot be undone."))
      return;
    try {
      await api.delete(`/${kind}/${encodeURIComponent(id)}`);
      flash("Record deleted successfully.");
      await load();
    } catch (error) {
      flash(
        error.response?.data?.message ||
          "Delete failed. Please check the server response.",
      );
    }
  }
  async function downloadInvoice(id) {
    try {
      const response = await api.get(`/accounts-entries/${id}/invoice.pdf`, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      const match = /filename="?([^";]+)"?/i.exec(response.headers["content-disposition"] || "");
      link.download = match?.[1] || "invoice.pdf";
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      flash(error.response?.data?.message || "Could not download invoice");
    }
  }
  function openEdit(row) {
    setEditing(row);
    setModal(true);
  }
  function changePage(next) {
    setPage(next);
    setQuery("");
    setMenuOpen(false);
  }
  const pageTitle =
    page === "overview"
      ? "Overview"
      : nav.find((item) => item[1] === page)?.[0] || page;
  const mobileItems = nav
    .filter((item) =>
      ["overview", "leave", "work", "performance", "accounts", "operator", "payslips"].includes(
        item[1],
      ),
    )
    .slice(0, 4);
  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="drawer-scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`sidebar ${menuOpen ? "sidebar-open mobile-fullscreen-drawer" : ""}`}>
        <div className="brand">
    <img className="brand-logo" src="/logo.png" alt="Vemsio logo" />
          <button
            className="drawer-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>
        <div className="side-label">WORKSPACE</div>
        <nav>
          {nav.map(([label, key]) => (
            <button
              key={key}
              className={page === key ? "active" : ""}
              onClick={() => changePage(key)}
            >
              <NavIcon name={key} />
              <span>{label}</span>
              {page === key && <span className="nav-active-dot" />}
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="avatar">{user.name?.[0]?.toUpperCase() || "U"}</div>
          <div className="user-mini">
            <b>{user.name}</b>
            <small>{user.designation || displayRole(user.role)}</small>
          </div>
          <button
            className="icon-btn logout-btn"
            onClick={logout}
            title="Logout"
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu icon-btn"
              aria-label="Open navigation"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={21} />
            </button>
            <div>
              <span className="eyebrow">VEMSIO / {page.toUpperCase()}</span>
            </div>
          </div>
          <div className="top-actions">
            <span className="online-pill">
              <i /> Connected
            </span>
            <div className="notification-wrap">
              <button className="icon-btn notification-button" onClick={() => setNotificationsOpen((open) => !open)} aria-label={`Notifications, ${notifications.unread} unread`}>
                <Bell size={17} />{notifications.unread > 0 && <span className="notification-count">{notifications.unread > 9 ? "9+" : notifications.unread}</span>}
              </button>
              {notificationsOpen && <div className="notification-panel">
                <div className="notification-head"><div><b>Notifications</b><small>{notifications.unread} unread</small></div><button onClick={async()=>{await api.patch("/notifications/read-all");await load();}}>Mark all read</button></div>
                {notifications.items.length ? notifications.items.slice(0,8).map((item)=><button className={`notification-item ${item.read?"":"unread"}`} key={item._id} onClick={()=>openNotification(item)}><span className="notification-dot"/><span><b>{item.title}</b><small>{item.message}</small><time>{new Date(item.createdAt).toLocaleString()}</time></span></button>) : <div className="notification-empty">You’re all caught up.</div>}
              </div>}
            </div>
            <button
              className="icon-btn refresh-btn"
              onClick={load}
              title="Refresh"
            >
              <RefreshCw size={17} />
            </button>
            <div className="profile-chip">
              <div className="avatar">
                {user.name?.[0]?.toUpperCase() || "U"}
              </div>
              <div>
                <b>{user.name}</b>
                <small>{user.designation || displayRole(user.role)}</small>
              </div>
            </div>
          </div>
        </header>
        <section className="content">
          {notice && (
            <div className="notice">
              <span>{notice}</span>
              <button onClick={() => setNotice("")} aria-label="Dismiss">
                <X size={16} />
              </button>
            </div>
          )}
          {page === "overview" ? (
            <Overview stats={stats} user={user} setPage={changePage} />
          ) : (
            <>
              {page === "payroll" ? (
                <PayrollManagementProfile user={user} rows={data} onChanged={load} flash={flash} />
              ) : page === "payslips" ? (
                <PayslipHistory rows={data} />
              ) : page === "leave" ? (
                <LeaveManagement rows={filtered} user={user} onChanged={load} flash={flash} />
              ) : page === "overtime" ? (
                <OvertimeManagement rows={filtered} user={user} onChanged={load} flash={flash} />
              ) : page === "performance" ? (
                <PerformanceDashboard
                  user={user}
                  rows={filtered}
                  allRows={data}
                  trend={performanceTrend}
                  loading={loading}
                  range={performanceRange}
                  setRange={setPerformanceRange}
                  selectedInsight={selectedInsight}
                  setSelectedInsight={setSelectedInsight}
                />
              ) : (
                <>
                  <div className="section-toolbar">
                    <div>
                      <span className="eyebrow">
                        WORKSPACE / {page.toUpperCase()}
                      </span>
                      <h3>{pageTitle}</h3>
                      <p>
                        {page === "operator"
                          ? "Review submitted work entries and employee activity."
                          : page === "leader"
                            ? "Track project updates and team progress."
                            : page === "accounts"
                              ? "Review project billing and dispatch records."
                              : page === "projects"
                                ? "Browse project modules and estimated delivery effort."
                                : page === "users"
                                  ? "Manage workspace users and role access."
                                  : "Submit and review your daily work."}
                      </p>
                    </div>
                    <div className="toolbar-actions">
                      <div className="search">
                        <Search size={16} />
                        <input
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="Search records…"
                        />
                      </div>
                      {!["projects"].includes(page) && (
                        <div className="history-filter-row">
                          <select value={historyEmployee} onChange={(e) => setHistoryEmployee(e.target.value)} aria-label="Filter by employee">
                            <option value="all">All employees</option>
                            {historyEmployees.map((employee) => <option key={employee} value={employee}>{employee}</option>)}
                          </select>
                          <input type="date" value={historyDate} onChange={(e) => setHistoryDate(e.target.value)} aria-label="Filter by date" />
                          <select value={historyYear} onChange={(e) => setHistoryYear(e.target.value)} aria-label="Filter by year">
                            <option value="all">All years</option>
                            {historyYears.map((year) => <option key={year} value={year}>{year}</option>)}
                          </select>
                        </div>
                      )}
                      {["users", "work", "leader", "accounts"].includes(
                        page,
                      ) && (
                        <button
                          className="primary"
                          onClick={() => {
                            setEditing(null);
                            setModal(true);
                          }}
                        >
                          <Plus size={16} /> <span>Add new</span>
                        </button>
                      )}
                      {page === "projects" && ["Admin", "Project Leader"].includes(user.role) && (
                        <label className="upload-btn">
                          <Upload size={16} /> <span>Import Excel</span>
                          <input
                            type="file"
                            accept=".xlsx,.xls"
                            hidden
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const form = new FormData();
                              form.append("file", file);
                              try {
                                const result = await api.post(
                                  "/projects/import",
                                  form,
                                );
                                flash(result.data.message);
                                load();
                              } catch (error) {
                                flash(
                                  error.response?.data?.message ||
                                    "Import failed",
                                );
                              } finally {
                                e.target.value = "";
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                  {page === "work" && (<>
                    <DailyCapacity
                      summary={summary}
                      date={summaryDate}
                      setDate={setSummaryDate}
                      selectedShift={selectedShift}
                      setSelectedShift={setSelectedShift}
                    />
                  </>)}
                  {loading ? (
                    <div className="loading-panel">
                      <span className="loader" />
                      Loading records…
                    </div>
                  ) : (
                    <DataTable
                      page={page}
                      rows={filtered}
                      user={user}
                      onDelete={remove}
                      onEdit={openEdit}
                      onDownload={page === "accounts" ? downloadInvoice : undefined}
                    />
                  )}
                </>
              )}
            </>
          )}
        </section>
      </main>
      <nav className="mobile-dock" aria-label="Mobile navigation">
        {mobileItems.map(([label, key]) => (
          <button
            key={key}
            className={page === key ? "active" : ""}
            onClick={() => changePage(key)}
          >
            <NavIcon name={key} />
            <span>{label === "Overview" ? "Home" : label}</span>
          </button>
        ))}
        <button onClick={() => setMenuOpen(true)}>
          <MoreHorizontal />
          <span>More</span>
        </button>
      </nav>
      {modal && (
        <EntryModal
          page={page}
          user={user}
          projects={projects}
          editRecord={editing}
          defaultDate={summaryDate}
          selectedShift={selectedShift}
          moduleWorks={moduleWorks}
          invoiceSettings={invoiceSettings}
          nextInvoiceNumber={nextInvoiceNumber}
          flash={flash}
          onClose={() => {
            setModal(false);
            setEditing(null);
          }}
          onSaved={() => {
            setModal(false);
            setEditing(null);
            load();
            flash(editing ? "Updated successfully" : "Saved successfully");
          }}
        />
      )}
    </div>
  );
}

function OvertimeManagement({ rows = [], user, onChanged, flash }) {
  const canApprove = ["Admin", "Project Leader"].includes(user.role);
  const [approved, setApproved] = useState({});
  const [busy, setBusy] = useState("");
  const [otSearch, setOtSearch] = useState("");
  const [otStatus, setOtStatus] = useState("All");
  const [otPage, setOtPage] = useState(0);
  const otPageSize = 8;
  const toMinutes = (value) => {
    const match = String(value || "").match(/^(\d+):([0-5]\d)$/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
  };
  const formatHours = (minutes) => `${Math.floor(Number(minutes || 0) / 60)}h ${Number(minutes || 0) % 60}m`;
  const filteredOtRows = rows.filter((row) => {
    const status = String(row.status || "Pending");
    return (otStatus === "All" || status === otStatus) && (!otSearch || JSON.stringify(row).toLowerCase().includes(otSearch.toLowerCase()));
  });
  const visibleOtRows = filteredOtRows.slice(otPage * otPageSize, (otPage + 1) * otPageSize);
  async function decide(row, decision) {
    const value = decision === "Approved" ? toMinutes(approved[row._id] || `${Math.floor(row.requested_minutes / 60)}:${String(row.requested_minutes % 60).padStart(2, "0")}`) : 0;
    if (decision === "Approved" && (!Number.isInteger(value) || value < 0 || value > row.requested_minutes)) {
      flash("Approved OT must be valid and cannot exceed requested OT.");
      return;
    }
    setBusy(row._id);
    try {
      await api.patch(`/overtime-requests/${row._id}/decision`, { decision, approved_minutes: value });
      flash(`OT ${decision.toLowerCase()} successfully.`);
      await onChanged();
    } catch (error) { flash(error.response?.data?.message || "Could not update OT request"); }
    finally { setBusy(""); }
  }
  const total = rows.filter((row) => row.status === "Approved").reduce((sum, row) => sum + Number(row.approved_minutes || 0), 0);
  return <div className="overtime-page">
    <div className="section-toolbar"><div><span className="eyebrow">WORK ENTRY / OVERTIME</span><h3>Overtime requests</h3><p>{canApprove ? "Review requests and set the final approved OT hours." : "Track your requested and approved overtime separately."}</p></div><div className="payroll-badge">Approved total: {formatHours(total)}</div></div>
    <div className="panel overtime-panel"><div className="table-wrap"><table><thead><tr><th>Date</th><th>Employee</th><th>Project</th><th>Requested OT</th><th>Approved OT</th><th>Status</th><th>Approver</th>{canApprove && <th>Action</th>}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr key={row._id}><td>{row.date}</td><td>{row.employee_name || row.emp_id}</td><td>{row.project_name || "—"}</td><td>{formatHours(row.requested_minutes)}</td><td>{row.status === "Approved" ? formatHours(row.approved_minutes) : row.status === "Rejected" ? "0h 0m" : <input className="ot-approved-input" value={approved[row._id] ?? `${Math.floor(row.requested_minutes / 60)}:${String(row.requested_minutes % 60).padStart(2, "0")}`} onChange={(e) => setApproved((current) => ({ ...current, [row._id]: e.target.value }))} placeholder="HH:MM" />}</td><td><span className={`leave-status status-${String(row.status).toLowerCase()}`}>{row.status}</span></td><td>{row.approver_name || "—"}</td>{canApprove && <td>{row.status === "Pending" ? <div className="row-actions"><button className="approve-btn" disabled={busy === row._id} onClick={() => decide(row, "Approved")}>Approve</button><button className="reject-btn" disabled={busy === row._id} onClick={() => decide(row, "Rejected")}>Reject</button></div> : "—"}</td>}</tr>) : <tr><td colSpan={canApprove ? 8 : 7}><EmptyMini text="No overtime requests yet" /></td></tr>}</tbody></table></div></div>
  </div>;
}

function PayslipHistory({ rows = [] }) {
  const [printingId, setPrintingId] = useState(null);
  const [view, setView] = useState("current"), [historyYear, setHistoryYear] = useState(new Date().getFullYear()), [historyMonth, setHistoryMonth] = useState(new Date().getMonth() + 1), [historySearch, setHistorySearch] = useState(""), [historyPage, setHistoryPage] = useState(0);
  const latest = rows.reduce((result, row) => !result || `${row.year}-${String(row.month).padStart(2, "0")}` > `${result.year}-${String(result.month).padStart(2, "0")}` ? row : result, null);
  const currentRows = latest ? rows.filter((row) => Number(row.year) === Number(latest.year) && Number(row.month) === Number(latest.month)) : [];
  const historyRows = rows.filter((row) => Number(row.year) === Number(historyYear) && Number(row.month) === Number(historyMonth) && JSON.stringify(row).toLowerCase().includes(historySearch.toLowerCase()));
  const displayRows = (view === "current" ? currentRows : historyRows).slice(historyPage * 10, (historyPage + 1) * 10);

  useEffect(() => {
    const finishPrint = () => setPrintingId(null);
    window.addEventListener("afterprint", finishPrint);
    return () => window.removeEventListener("afterprint", finishPrint);
  }, []);

  const printPayslip = async (id) => {
    setPrintingId(id);
    try {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (document.fonts?.ready) await document.fonts.ready;
      const selectedPayslip = document.querySelector(
        `.reference-payslip-item.is-printing .reference-payslip`
      );
      const logo = selectedPayslip?.querySelector(".reference-payslip-logo img");
      if (logo && !logo.complete) {
        await new Promise((resolve) => {
          logo.onload = resolve;
          logo.onerror = resolve;
        });
      } else if (logo?.decode) {
        try { await logo.decode(); } catch { /* use the loaded image as-is */ }
      }
      window.print();
    } catch (error) {
      console.error("Payslip print failed:", error);
      setPrintingId(null);
    }
  };

  const money = (value, blank = false) => {
    if (blank && (value === undefined || value === null || value === "" || Number(value) === 0)) return "";
    return `₹ ${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  };

  const date = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString("en-GB");
  };

  const monthLabel = (month, year) => {
    if (!month || !year) return "";
    return new Date(Number(year), Number(month) - 1, 1)
      .toLocaleString("en", { month: "long" }) + ` ${year}`;
  };

  const renderPayslip = (row) => {
    const snapshot = row.salary_snapshot || {};
    const employee = snapshot.employee || {};
    const components = snapshot.components || {};
    const deductions = row.deductions || {};
    const employeeName = employee.name || row.employee_name || "";
    const earningRows = [
      ["BASIC SALARY", components.basic_salary],
      ["DEARNESS ALLOWANCE", components.dearness_allowance],
      ["MEDICAL ALLOWANCE", components.medical_allowance],
      ["HOUSING RENT ALLOWANCE", components.housing_rent_allowance],
      ["CONVEYANCE ALLOWANCE", components.conveyance_allowance],
    ];
    const deductionRows = [
      ["ESI", deductions.esi, true],
      ["PF", deductions.pf, true],
      ["SALARY ADVANCE", deductions.salary_advance],
      ["TDS", deductions.tds, true],
      ["ADVANCE DEDUCTIONS", deductions.advance_deductions],
    ];
    const otherDeduction = Number(deductions.other_deductions || 0);
    const gross = Number(row.gross_earnings ?? row.monthly_gross_salary ?? 0);
    const componentTotal = earningRows.reduce((sum, item) => sum + Number(item[1] || 0), 0);
    const otherEarnings = Number(components.other_earnings ?? Math.max(0, gross - componentTotal));

    return (
      <div className={`reference-payslip-item${printingId === row._id ? " is-printing" : ""}`} key={row._id}>
        <div className="payslip-summary-card">
          <div className="payslip-summary-main">
            <div className="payslip-summary-icon"><ClipboardList size={21} /></div>
            <div className="payslip-summary-copy">
              <strong>{monthLabel(row.month, row.year)} Payslip</strong>
              <span>{employeeName || "Employee"}</span>
              <small>Employee ID: {employee.emp_id || row.emp_id || "—"}</small>
            </div>
          </div>
          <div className="payslip-summary-net">
            <small>Net salary</small>
            <strong>{money(row.net_salary)}</strong>
          </div>
          <button type="button" className="reference-payslip-download" onClick={() => printPayslip(row._id)} disabled={printingId === row._id}>
            <Download size={15} /> {printingId === row._id ? "Preparing..." : "Download Payslip"}
          </button>
        </div>

        <article className="reference-payslip" aria-hidden="true">
          <header className="reference-payslip-header">
            <div className="reference-payslip-logo">
    <img src="/logo.webp" alt="Vemsio Mapping Solutions logo" />
            </div>
            <div className="reference-payslip-company">
              <strong>Vemsio Mapping Solutions</strong>
              <strong>5th Floor Gamma Block Alpha City</strong>
              <strong>Navalur Chennai</strong>
              <strong>Tamilnadu India - 600130</strong>
            </div>
            <div className="reference-payslip-confidential">
              <strong>Private &amp; confidential</strong>
              <strong>Month &amp; Year : {monthLabel(row.month, row.year)}</strong>
            </div>
          </header>

          <div className="reference-payslip-title">PAY SLIP</div>

          <section className="reference-payslip-employee">
            <div className="reference-payslip-employee-left">
              <div><b>EMPLOYEE NAME</b><strong>{employeeName}</strong></div>
              <div><b>EMPLOYEE ID</b><strong>{employee.emp_id || row.emp_id || ""}</strong></div>
              <div><b>DESIGNATION</b><strong>{employee.designation || employee.department || ""}</strong></div>
              <div><b>DATE OF JOINING</b><strong>{date(employee.date_of_joining)}</strong></div>
              <div><b>DATE OF BIRTH</b><strong>{date(employee.date_of_birth)}</strong></div>
            </div>
            <div className="reference-payslip-employee-right">
              <div><b>PAN</b><span>{employee.pan || ""}</span></div>
              <div><b>BANK NAME</b><span>{employee.bank_name || ""}</span></div>
              <div><b>BANK A/C</b><span>{employee.account_number || ""}</span></div>
              <div><b>IFSC CODE</b><span>{employee.ifsc || ""}</span></div>
              <div><b>WORKING DAYS</b><strong>{row.working_days ?? ""}</strong></div>
              <div><b>PAID DAYS</b><strong>{row.paid_days ?? ""}</strong></div>
              <div><b>LOSS OF DAYS</b><strong>{row.lop_days ?? ""}</strong></div>
              <div><b>PAID LEAVE AVAILABLE</b><strong>{row.paid_leave_days > 0 ? row.paid_leave_days : (employee.paid_leave_available ?? row.paid_leave_available ?? (row.attendance_days === 0 ? row.paid_days : 0))}</strong></div>
            </div>
          </section>

          <div className="reference-payslip-gap" />

          <section className="reference-payslip-financial">
            <table className="reference-payslip-financial-table">
              <colgroup>
                <col /><col /><col /><col />
              </colgroup>
              <thead>
                <tr>
                  <th>EARNING</th><th>AMOUNT</th><th>DEDUCTIONS</th><th>AMOUNT</th>
                </tr>
              </thead>
              <tbody>
                {earningRows.map(([label, value], index) => {
                  const [deductionLabel, deductionValue, blank] = deductionRows[index] || ["", 0, true];
                  return (
                    <tr key={label}>
                      <td>{label}</td><td>{money(value)}</td>
                      <td>{deductionLabel}</td><td>{money(deductionValue, blank)}</td>
                    </tr>
                  );
                })}
                <tr>
                  <td>OTHER EARNINGS</td><td>{otherEarnings ? money(otherEarnings) : ""}</td>
                  <td>Salary advance yet to be return</td><td>{money(otherDeduction)}</td>
                </tr>
                <tr className="reference-payslip-financial-total">
                  <th>TOTAL EARNING</th><th>{money(row.gross_earnings ?? gross)}</th>
                  <th>TOTAL DEDUCTION</th><th>{money(row.total_deductions)}</th>
                </tr>
                <tr className="reference-payslip-financial-summary">
                  <td colSpan="2" rowSpan="3"></td><th>CLAIM</th><td>{money(row.claim)}</td>
                </tr>
                <tr className="reference-payslip-financial-summary">
                  <th>NET SALARY</th><td>{money(row.net_salary)}</td>
                </tr>
                <tr className="reference-payslip-financial-summary">
                  <th>TOTAL</th><td>{money(row.net_salary)}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <footer className="reference-payslip-footer">
            This is a system generated payslip and does not requires signature
          </footer>
        </article>
      </div>
    );
  };

  return (
    <div className="reference-payslip-page">
      <div className="section-toolbar reference-payslip-toolbar">
        <div>
          <span className="eyebrow">MY PAYROLL</span>
          <h3>My payslips</h3>
          <p>View the latest month here. Older payslips are available in filtered history.</p>
        </div>
        <div className="history-tabs"><button type="button" className={view === "current" ? "active" : ""} onClick={() => { setView("current"); setHistoryPage(0); }}>Current month</button><button type="button" className={view === "history" ? "active" : ""} onClick={() => { setView("history"); setHistoryPage(0); }}>Payslip history</button></div>
      </div>
      {view === "history" && <div className="panel history-filter-panel"><div className="payroll-fields history-filter-fields"><label>Year<input type="number" value={historyYear} onChange={(e) => { setHistoryYear(e.target.value); setHistoryPage(0); }} /></label><label>Month<select value={historyMonth} onChange={(e) => { setHistoryMonth(e.target.value); setHistoryPage(0); }}>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i}>{new Date(2000, i, 1).toLocaleString("en", { month: "long" })}</option>)}</select></label><label>Search<input value={historySearch} onChange={(e) => { setHistorySearch(e.target.value); setHistoryPage(0); }} placeholder="Employee or ID" /></label></div></div>}
      {displayRows.length ? (
        <div className="reference-payslip-list">
          {displayRows.map(renderPayslip)}
          <NumberedPagination page={historyPage} totalPages={Math.ceil((view === "current" ? currentRows : historyRows).length / 10)} onPageChange={setHistoryPage}/>
        </div>
      ) : (
        <div className="panel"><EmptyMini text="No processed payslips yet" /></div>
      )}
    </div>
  );
}

function PayrollAdjustments({ deductions, setDeductions, claim, setClaim }) {
  return <details className="panel payroll-adjustments"><summary>Deductions and claim (optional)</summary><div className="payroll-fields">{Object.keys(deductions).map((key) => <label key={key}>{key.replaceAll("_", " ")}<input type="number" min="0" step="0.01" value={deductions[key]} onChange={(e) => setDeductions((current) => ({ ...current, [key]: e.target.value }))} /></label>)}<label>Applicable claim<input type="number" min="0" step="0.01" value={claim} onChange={(e) => setClaim(e.target.value)} /></label></div><p className="muted">Enter values, then click Preview payroll again to recalculate the breakdown.</p></details>;
}

function PayrollManagementProfile({ user, rows: allRows, onChanged, flash }) {
  const [employees, setEmployees] = useState([]), [periods, setPeriods] = useState([]);
  const [employeeId, setEmployeeId] = useState("ALL"), [year, setYear] = useState(new Date().getFullYear()), [month, setMonth] = useState(new Date().getMonth() + 1), [days, setDays] = useState(""), [payrollDate, setPayrollDate] = useState(localToday());
  const [preview, setPreview] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [deductions, setDeductions] = useState({ esi: "", pf: "", salary_advance: "", tds: "", advance_deductions: "", other_deductions: "" }), [claim, setClaim] = useState("");
  const [historySearch, setHistorySearch] = useState(""), [historyEmployee, setHistoryEmployee] = useState("ALL");
  const [employeePage, setEmployeePage] = useState(0), [historyOpen, setHistoryOpen] = useState(false), [historyYear, setHistoryYear] = useState(new Date().getFullYear()), [historyMonth, setHistoryMonth] = useState(new Date().getMonth() + 1), [historyPage, setHistoryPage] = useState(0);
  useEffect(() => { Promise.all([api.get("/users"), api.get("/payroll/periods")]).then(([u, p]) => { setEmployees(u.data.filter((x) => ["Employee", "Project Leader"].includes(x.role))); setPeriods(p.data); }).catch((e) => setError(e.response?.data?.message || "Could not load payroll setup")); }, []);
  const allPayrollEmployees = employees.filter((e) => e.active !== false);
  const activeEmployees = allPayrollEmployees.filter((e) => e.payroll_enabled !== false);
  const hiddenEmployees = allPayrollEmployees.filter((e) => e.payroll_enabled === false);
  const period = periods.find((p) => p.year === Number(year) && p.month === Number(month));
  useEffect(() => { setDays(period ? String(period.working_days) : ""); }, [period?.year, period?.month, period?.working_days]);
  const rows = allRows.filter((row) => Number(row.year) === Number(year) && Number(row.month) === Number(month) && JSON.stringify(row).toLowerCase().includes(historySearch.toLowerCase()));
  const pageSize = 10;
  const visibleEmployees = allPayrollEmployees.slice(employeePage * pageSize, (employeePage + 1) * pageSize);
  const historyRows = allRows.filter((row) => Number(row.year) === Number(historyYear) && Number(row.month) === Number(historyMonth) && (historyEmployee === "ALL" || String(row.emp_id || row.employee_name || "") === historyEmployee) && JSON.stringify(row).toLowerCase().includes(historySearch.toLowerCase()));
  const visibleHistoryRows = historyRows.slice(historyPage * pageSize, (historyPage + 1) * pageSize);
  const credited = new Set(allRows.filter((row) => Number(row.year) === Number(year) && Number(row.month) === Number(month)).map((row) => String(row.user_id)));
  const input = (id) => ({ employee_id: id, year: Number(year), month: Number(month), payroll_date: payrollDate, deductions: Object.fromEntries(Object.entries(deductions).map(([key, value]) => [key, Number(value || 0)])), claim: Number(claim || 0) });
  async function configure(e) { e.preventDefault(); setError(""); try { const { data } = await api.put(`/payroll/periods/${year}/${month}`, { working_days: Number(days) }); setPeriods((v) => [...v.filter((p) => !(p.year === data.year && p.month === data.month)), data]); setDays(String(data.working_days)); flash("Working days saved."); } catch (e) { setError(e.response?.data?.message || "Could not save working days"); } }
  async function previewSelected() { if (employeeId === "ALL") return previewAll(); setBusy(true); setError(""); try { const { data } = await api.post("/payroll/preview", input(employeeId)); setPreview(data); if (data.leave_required_days > 0) setError(`Leave approval required for ${data.leave_required_days} missing working day${data.leave_required_days === 1 ? "" : "s"} before payroll generation.`); } catch (e) { setPreview(null); setError(e.response?.data?.message || "Could not calculate payroll"); } finally { setBusy(false); } }
  async function previewAll() { setBusy(true); setError(""); try { const { data } = await api.post("/payroll/preview-all", input("ALL")); setPreview(data); if (data.blocked?.length) setError(data.blocked.map((row) => `${row.employee.name}: ${row.message}`).join(" | ")); } catch (e) { setPreview(null); setError(e.response?.data?.message || "Could not calculate payroll"); } finally { setBusy(false); } }
  async function creditSelected() { if (employeeId === "ALL") return flash("Use Generate all employees after resolving the leave requests shown in the preview."); if (!preview || !window.confirm(`Generate payroll of ₹${preview.net_salary.toFixed(2)}?`)) return; setBusy(true); try { await api.post("/payroll/process", input(employeeId)); setPreview(null); flash("Payroll generated."); await onChanged(); } catch (e) { setError(e.response?.data?.message || "Payroll generation failed"); } finally { setBusy(false); } }
  async function downloadBankFile() { try { const response = await api.get(`/payroll/bank-transfer.txt?year=${year}&month=${month}`, { responseType: "blob" }); const url = URL.createObjectURL(response.data); const link = document.createElement("a"); link.href = url; link.download = `salary-${year}-${String(month).padStart(2, "0")}.txt`; link.click(); URL.revokeObjectURL(url); } catch (e) { setError(e.response?.data?.message || "Could not download bank TXT"); } }
  async function creditAll() { const pending = activeEmployees.filter((e) => !credited.has(String(e._id))); if (!pending.length) return flash("All visible employees are already processed."); if (!window.confirm(`Generate payroll for ${pending.length} employees?`)) return; setBusy(true); const failed = []; for (const employee of pending) { try { await api.post("/payroll/process", input(employee._id)); } catch (e) { failed.push(`${employee.name}: ${e.response?.data?.message || "failed"}`); } } setBusy(false); await onChanged(); if (failed.length) setError(failed.join(" | ")); else { flash("Payroll generated for all visible employees."); await downloadBankFile(); } }
  async function togglePayroll(employee) { try { const enabled = employee.payroll_enabled === false; await api.put(`/users/${employee._id}`, { payroll_enabled: enabled }); setEmployees((list) => list.map((item) => item._id === employee._id ? { ...item, payroll_enabled: enabled } : item)); } catch (e) { setError(e.response?.data?.message || "Could not update payroll visibility"); } }
  return <div className="payroll-page"><PayrollAdjustments deductions={deductions} setDeductions={setDeductions} claim={claim} setClaim={setClaim} /><div className="section-toolbar"><div><span className="eyebrow">ADMIN · PAYROLL</span><h3>Payroll from employee profiles</h3><p>Salary is read automatically from Users. Configure the period first.</p></div><div className="payroll-history-search"><input value={historySearch} onChange={(e) => setHistorySearch(e.target.value)} placeholder="Search payroll history" /></div></div><form className="panel payroll-setup" onSubmit={configure}><h3>1. Payroll period</h3><div className="payroll-fields"><label>Year<input type="number" value={year} onChange={(e) => setYear(e.target.value)} required /></label><label>Month<select value={month} onChange={(e) => setMonth(e.target.value)}>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i}>{new Date(2000, i, 1).toLocaleString("en", { month: "long" })}</option>)}</select></label><label>Working days<input type="number" min="1" max="31" value={days} onChange={(e) => setDays(e.target.value)} required /></label><label>Payroll date<input type="date" value={payrollDate} onChange={(e) => setPayrollDate(e.target.value)} required /></label></div><button className="primary">Save working days</button></form><div className="panel payroll-setup"><h3>2. Generate payroll</h3><p className="muted">Employee and Project Manager salary comes from their User profile. Accounts and Admin are excluded.</p><div className="payroll-fields"><label>Employee<select value={employeeId} onChange={(e) => { setEmployeeId(e.target.value); setPreview(null); }}><option value="ALL">All Employees</option>{activeEmployees.map((e) => <option key={e._id} value={e._id}>{e.emp_id} · {e.name} · ₹{Number(e.monthly_salary || 0).toFixed(2)}</option>)}</select></label><button type="button" className="primary" disabled={busy} onClick={previewSelected}>{employeeId === "ALL" ? "Preview all employees" : "Preview selected"}</button><button type="button" className="primary" disabled={busy} onClick={employeeId === "ALL" ? creditAll : creditSelected}>{busy ? "Generating…" : employeeId === "ALL" ? "Generate all employees" : "Generate selected"}</button><button type="button" className="secondary" disabled={busy} onClick={downloadBankFile}>Download bank TXT</button></div>{preview && <div className="payroll-preview"><div><span>Salary from profile</span><b>₹{preview.monthly_gross_salary.toFixed(2)}</b></div><div><span>Attendance days</span><b>{preview.attendance_days}</b></div><div><span>Working days</span><b>{preview.working_days}</b></div><div><span>Paid days</span><b>{preview.paid_days}</b></div><div><span>LOP days</span><b>{preview.lop_days}</b></div><div className="payroll-net"><span>Net salary</span><b>₹{preview.net_salary.toFixed(2)}</b></div><button type="button" className="primary" onClick={creditSelected}>Confirm and credit</button></div>}</div><div className="panel payroll-history"><h3>Payroll visibility</h3><p className="muted">Hide a person to exclude them from All Employees. Unhide to process them manually.</p><div className="table-wrap"><table><thead><tr><th>Employee</th><th>Role</th><th>Profile salary</th><th>Status</th><th>Action</th></tr></thead><tbody>{visibleEmployees.map((e) => <tr key={e._id}><td>{e.emp_id} · {e.name}</td><td>{displayRole(e.role)}</td><td>₹{Number(e.monthly_salary || 0).toFixed(2)}</td><td>{e.payroll_enabled === false ? "Hidden" : "Visible"}</td><td><button className="secondary" onClick={() => togglePayroll(e)}>{e.payroll_enabled === false ? "Unhide" : "Hide"}</button></td></tr>)}</tbody></table></div><div className="history-pagination"><button type="button" className="secondary" disabled={employeePage === 0} onClick={() => setEmployeePage((page) => Math.max(0, page - 1))}>Previous</button><span>Page {employeePage + 1} of {Math.max(1, Math.ceil(activeEmployees.length / pageSize))}</span><button type="button" className="secondary" disabled={(employeePage + 1) * pageSize >= activeEmployees.length} onClick={() => setEmployeePage((page) => page + 1)}>Next</button></div>{hiddenEmployees.length ? <p className="muted">Hidden: {hiddenEmployees.map((e) => e.name).join(", ")}</p> : null}</div>{error && <p className="error">{error}</p>}<div className="panel payroll-history"><h3>Current month payroll · {new Date(Number(year), Number(month) - 1, 1).toLocaleString("en", { month: "long", year: "numeric" })}</h3><DataTable page="payroll" rows={rows} user={user} onDelete={() => {}} onEdit={() => {}} /></div><details className="panel payroll-history" open={historyOpen} onToggle={(event) => setHistoryOpen(event.currentTarget.open)}><summary><b>Payroll history</b><span className="muted">Older months are kept here</span></summary><div className="payroll-fields history-filter-fields"><label>Year<input type="number" value={historyYear} onChange={(e) => { setHistoryYear(e.target.value); setHistoryPage(0); }} /></label><label>Month<select value={historyMonth} onChange={(e) => { setHistoryMonth(e.target.value); setHistoryPage(0); }}>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i}>{new Date(2000, i, 1).toLocaleString("en", { month: "long" })}</option>)}</select></label><label>Search<input value={historySearch} onChange={(e) => { setHistorySearch(e.target.value); setHistoryPage(0); }} placeholder="Employee or ID" /></label></div><DataTable page="payroll" rows={visibleHistoryRows} user={user} onDelete={() => {}} onEdit={() => {}} /><div className="history-pagination"><button type="button" className="secondary" disabled={historyPage === 0} onClick={() => setHistoryPage((page) => Math.max(0, page - 1))}>Previous</button><span>Page {historyPage + 1} of {Math.max(1, Math.ceil(historyRows.length / pageSize))}</span><button type="button" className="secondary" disabled={(historyPage + 1) * pageSize >= historyRows.length} onClick={() => setHistoryPage((page) => page + 1)}>Next</button></div></details></div>;
}

function PayrollManagement({ user, rows: allRows, onChanged, flash }) {
  const [employees, setEmployees] = useState([]), [periods, setPeriods] = useState([]), [salaries, setSalaries] = useState([]);
  const [employeeId, setEmployeeId] = useState(""), [year, setYear] = useState(new Date().getFullYear()), [month, setMonth] = useState(new Date().getMonth() + 1), [days, setDays] = useState("");
  const [preview, setPreview] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [deductions, setDeductions] = useState({ esi: "", pf: "", salary_advance: "", tds: "", advance_deductions: "", other_deductions: "" });
  const [claim, setClaim] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [historyYear, setHistoryYear] = useState(new Date().getFullYear());
  const [historyMonth, setHistoryMonth] = useState(new Date().getMonth() + 1);
  const [salaryForm, setSalaryForm] = useState({ employeeId: "", monthly_gross_salary: "", effective_from: "", basic_salary: "", dearness_allowance: "", medical_allowance: "", housing_rent_allowance: "", conveyance_allowance: "", other_earnings: "" });
  const setSalary = (key, value) => setSalaryForm((current) => ({ ...current, [key]: value }));
  useEffect(() => {
    Promise.all([api.get("/users"), api.get("/payroll/periods"), api.get("/payroll/salaries")])
      .then(([u, p, s]) => { setEmployees(u.data.filter((x) => x.role !== "Admin")); setPeriods(p.data); setSalaries(s.data); })
      .catch((e) => setError(e.response?.data?.message || "Could not load payroll setup"));
  }, []);
  const period = periods.find((p) => p.year === Number(year) && p.month === Number(month));
  useEffect(() => { setDays(period ? String(period.working_days) : ""); }, [period?.year, period?.month, period?.working_days]);
  const componentKeys = ["basic_salary", "dearness_allowance", "medical_allowance", "housing_rent_allowance", "conveyance_allowance", "other_earnings"];
  const componentTotal = componentKeys.reduce((sum, key) => sum + Number(salaryForm[key] || 0), 0);
  const creditedRows = allRows.filter((row) => Number(row.year) === Number(historyYear) && Number(row.month) === Number(historyMonth) && JSON.stringify(row).toLowerCase().includes(historySearch.toLowerCase()));
  const rows = creditedRows;
  useEffect(() => { setHistoryYear(Number(year)); setHistoryMonth(Number(month)); }, [year, month]);
  async function configure(e) {
    e.preventDefault(); setError("");
    try { const { data } = await api.put(`/payroll/periods/${year}/${month}`, { working_days: Number(days) }); setPeriods((v) => [...v.filter((p) => !(p.year === data.year && p.month === data.month)), data]); setDays(String(data.working_days)); flash("Payroll working days saved."); }
    catch (e) { setError(e.response?.data?.message || "Could not save period"); }
  }
  async function saveSalary(e) {
    e.preventDefault(); setError("");
    const gross = Number(salaryForm.monthly_gross_salary);
    if (!salaryForm.employeeId || !Number.isFinite(gross) || gross <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(salaryForm.effective_from)) { setError("Select an employee, enter a valid gross salary and effective date."); return; }
    const hasBreakdown = componentKeys.some((key) => Number(salaryForm[key] || 0) > 0);
    if (hasBreakdown && Math.abs(componentTotal - gross) > 0.01) { setError("Earning components must add up to the gross salary."); return; }
    try {
      const { data } = await api.put(`/payroll/salaries/${salaryForm.employeeId}`, { monthly_gross_salary: gross, effective_from: salaryForm.effective_from, components: Object.fromEntries(componentKeys.map((key) => [key, Number(salaryForm[key] || 0)])) });
      const selectedEmployee = employees.find((employee) => employee._id === salaryForm.employeeId);
      const displayRow = { ...data, user_id: selectedEmployee || data.user_id };
      setSalaries((current) => [displayRow, ...current.filter((row) => !(String(row.user_id?._id || row.user_id) === salaryForm.employeeId && row.effective_from === data.effective_from))]);
      setSalaryForm({ employeeId: "", monthly_gross_salary: "", effective_from: "", basic_salary: "", dearness_allowance: "", medical_allowance: "", housing_rent_allowance: "", conveyance_allowance: "", other_earnings: "" });
      flash("Salary configuration saved with effective date.");
    } catch (e) { setError(e.response?.data?.message || "Could not save salary configuration"); }
  }
  const payrollInput = () => ({ employee_id: employeeId, year: Number(year), month: Number(month), deductions: Object.fromEntries(Object.entries(deductions).map(([key, value]) => [key, Number(value || 0)])), claim: Number(claim || 0) });
  async function makePreview() { setBusy(true); setError(""); try { const { data } = await api.post("/payroll/preview", payrollInput()); setPreview(data); } catch (e) { setPreview(null); setError(e.response?.data?.message || "Could not calculate payroll"); } finally { setBusy(false); } }
  async function credit() { if (!preview || !window.confirm(`Confirm payroll credit of ₹${preview.net_salary.toFixed(2)}?`)) return; setBusy(true); try { await api.post("/payroll/process", payrollInput()); flash("Payroll credited and recorded."); setPreview(null); await onChanged(); } catch (e) { setError(e.response?.data?.message || "Payroll credit failed"); } finally { setBusy(false); } }
  async function downloadPayslip(id) { try { const response = await api.get(`/payroll/payslips/${id}/pdf`, { responseType: "blob" }); const url = URL.createObjectURL(response.data); const link = document.createElement("a"); link.href = url; link.download = "payslip.pdf"; link.click(); URL.revokeObjectURL(url); } catch (e) { setError(e.response?.data?.message || "Could not download payslip"); } }
  async function deletePayroll(id) { if (!window.confirm("Delete this payroll record? This action cannot be undone.")) return; try { await api.delete(`/payroll/${id}`); flash("Payroll record deleted."); await onChanged(); } catch (e) { setError(e.response?.data?.message || "Could not delete payroll"); } }
  return <div className="payroll-page"><PayrollAdjustments deductions={deductions} setDeductions={setDeductions} claim={claim} setClaim={setClaim} />
    <div className="section-toolbar"><div><span className="eyebrow">ADMIN · PAYROLL</span><h3>Salary and payroll configuration</h3><p>Configure employee salary and monthly working days before payroll processing.</p></div><div className="payroll-history-search"><input value={historySearch} onChange={(e) => setHistorySearch(e.target.value)} placeholder="Search credited payroll" /></div></div>
    <form className="panel payroll-setup salary-config-card" onSubmit={saveSalary}>
      <div className="payroll-card-heading"><div><span className="eyebrow">SALARY MASTER</span><h3>Set employee monthly salary</h3><p className="muted">Only the normal gross salary is required. Effective-date history keeps previous payroll unchanged.</p></div><span className="payroll-badge">Admin only</span></div>
      <div className="payroll-fields salary-main-fields"><label>Employee<select value={salaryForm.employeeId} onChange={(e) => setSalary("employeeId", e.target.value)} required><option value="">Select employee</option>{employees.map((e) => <option key={e._id} value={e._id}>{e.emp_id} · {e.name}</option>)}</select></label><label>Monthly gross salary<input type="number" min="0.01" step="0.01" placeholder="Enter salary amount" value={salaryForm.monthly_gross_salary} onChange={(e) => setSalary("monthly_gross_salary", e.target.value)} required /></label><label>Effective from<input type="date" value={salaryForm.effective_from} onChange={(e) => setSalary("effective_from", e.target.value)} required /></label></div>
      <details className="salary-components"><summary>Optional earning breakdown</summary><p className="muted">Use this only when the component values are known. Their total must match gross salary.</p><div className="payroll-fields">{componentKeys.map((key) => <label key={key}>{key.replaceAll("_", " ")}<input type="number" min="0" step="0.01" value={salaryForm[key]} onChange={(e) => setSalary(key, e.target.value)} /></label>)}</div><p className="muted">Component total: ₹{componentTotal.toFixed(2)}</p></details>
      <button className="primary">Save salary configuration</button>
    </form>
    <div className="panel payroll-history"><h3>Salary history</h3>{salaries.length ? <div className="table-wrap"><table><thead><tr><th>Employee</th><th>Gross salary</th><th>Effective from</th><th>Components</th></tr></thead><tbody>{salaries.map((row) => <tr key={row._id}><td>{row.user_id?.emp_id || "—"} · {row.user_id?.name || "—"}</td><td>₹{Number(row.monthly_gross_salary).toFixed(2)}</td><td>{row.effective_from}</td><td>₹{Object.values(row.components || {}).reduce((sum, value) => sum + Number(value || 0), 0).toFixed(2)}</td></tr>)}</tbody></table></div> : <EmptyMini text="No salary configured yet" />}</div>
    <div className="payroll-grid"><form className="panel payroll-setup" onSubmit={configure}><h3>Payroll period</h3><div className="payroll-fields"><label>Year<input type="number" min="2000" max="2200" value={year} onChange={(e) => setYear(e.target.value)} /></label><label>Month<select value={month} onChange={(e) => setMonth(e.target.value)}>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i}>{new Date(2000, i, 1).toLocaleString("en", { month: "long" })}</option>)}</select></label><label>Working days<input type="number" min="1" max="31" value={days} onChange={(e) => setDays(e.target.value)} required /></label></div><button className="primary">Save working days</button><p className="muted">Working days are required before preview and lock after a credit.</p></form><div className="panel payroll-setup"><h3>Review employee payroll</h3><div className="payroll-fields"><label>Employee<select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} required><option value="">Select employee</option>{employees.map((e) => <option key={e._id} value={e._id}>{e.emp_id} · {e.name}</option>)}</select></label><button type="button" className="primary" disabled={!employeeId || busy} onClick={makePreview}>{busy ? "Calculating…" : "Preview payroll"}</button></div>{preview && <div className="payroll-preview"><div><span>Monthly salary</span><b>₹{preview.monthly_gross_salary.toFixed(2)}</b></div><div><span>Working days</span><b>{preview.working_days}</b></div><div><span>Per day salary</span><b>₹{preview.per_day_salary.toFixed(2)}</b></div><div><span>Paid days</span><b>{preview.paid_days}</b></div><div><span>LOP days</span><b>{preview.lop_days}</b></div><div><span>Gross earnings</span><b>₹{preview.gross_earnings.toFixed(2)}</b></div><div><span>Total deductions</span><b>₹{preview.total_deductions.toFixed(2)}</b></div><div><span>LOP deduction</span><b>₹{preview.deductions.lop_deduction.toFixed(2)}</b></div><div><span>ESI / PF</span><b>₹{(Number(preview.deductions.esi || 0) + Number(preview.deductions.pf || 0)).toFixed(2)}</b></div><div className="payroll-net"><span>Net salary</span><b>₹{preview.net_salary.toFixed(2)}</b></div><button type="button" className="primary" disabled={busy} onClick={credit}>Confirm and credit salary</button></div>}</div></div>{error && <p className="error">{error}</p>}<div className="panel payroll-history"><h3>Credited payroll history</h3><DataTable page="payroll" rows={rows} user={user} onDelete={() => {}} onEdit={() => {}} /></div>
  </div>;
}

function LeaveDatePicker({ selectedDates, onChange, duration }) {
  const [calendarMonth, setCalendarMonth] = useState(new Date().toISOString().slice(0, 7));
  const [year, month] = calendarMonth.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = first.getUTCDay();
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((offset + lastDay) / 7) * 7 }, (_, index) => {
    const day = index - offset + 1;
    if (day < 1 || day > lastDay) return null;
    return `${calendarMonth}-${String(day).padStart(2, "0")}`;
  });
  const toggle = (date) => {
    if (!date) return;
    if (duration !== "Full day") return onChange(selectedDates.includes(date) ? [] : [date]);
    onChange(selectedDates.includes(date) ? selectedDates.filter((item) => item !== date) : [...selectedDates, date].sort());
  };
  return <div className="leave-date-picker">
    <div className="leave-calendar-head"><button type="button" className="secondary" onClick={() => { const d = new Date(Date.UTC(year, month - 2, 1)); setCalendarMonth(d.toISOString().slice(0, 7)); }}>‹</button><b>{first.toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" })}</b><button type="button" className="secondary" onClick={() => { const d = new Date(Date.UTC(year, month, 1)); setCalendarMonth(d.toISOString().slice(0, 7)); }}>›</button></div>
    <div className="leave-calendar-weekdays">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <b key={day}>{day}</b>)}</div>
    <div className="leave-calendar-grid">{cells.map((date, index) => <button type="button" key={date || `blank-${index}`} className={`${date && selectedDates.includes(date) ? "selected" : ""}`} disabled={!date} onClick={() => toggle(date)}>{date ? Number(date.slice(-2)) : ""}</button>)}</div>
    <small>Select any dates you want to request. Payroll working days are controlled separately.</small>
  </div>;
}

function LeaveManagement({ rows, user, onChanged, flash }) {
  const [form, setForm] = useState({leave_type:"Annual leave",start_date:"",end_date:"",selected_dates:[],duration:"Full day",reason:""});
  const [saving, setSaving] = useState(false);
    const [filter, setFilter] = useState("All requests");
  const [requestSearch, setRequestSearch] = useState("");
    const [requestDate, setRequestDate] = useState("");
    const [requestEmployee, setRequestEmployee] = useState("");
  const [leavePage, setLeavePage] = useState(0);
  const leavePageSize = 8;
    useEffect(() => { setFilter("All requests"); setRequestDate(""); }, []);
  const [reviewNote, setReviewNote] = useState({});
  const [leaveSummary, setLeaveSummary] = useState(null);
  const [leaveYear, setLeaveYear] = useState(new Date().getFullYear());
  useEffect(()=>{const params={year:leaveYear};if(canReview&&rows[0]&&String(rows[0].user_id)===String(rows[0]._id)){};api.get("/leave-balance",{params}).then(r=>setLeaveSummary(r.data)).catch(()=>setLeaveSummary(null));},[leaveYear,user.id,rows.length]);
    const canReview = ["Admin", "Project Leader"].includes(user.role);
    const today = localToday();
    const scopedRows = canReview
      ? (requestEmployee ? rows.filter((row) => String(row.user_id?._id || row.user_id?.id || row.user_id || "") === String(requestEmployee)) : rows)
      : rows.filter((row) => String(row.user_id?._id || row.user_id?.id || row.user_id || "") === String(user.id));
    const visible = scopedRows.filter((row) => {
    const text = JSON.stringify(row).toLowerCase();
    const status = String(row.status || "Pending");
    const statusMatch = filter === "All requests" || status === filter;
      const yearMatch = String(row.start_date || "").startsWith(String(leaveYear));
      const rowEmployeeId = String(row.user_id?._id || row.user_id?.id || row.user_id || "");
      const employeeMatch = !requestEmployee || rowEmployeeId === String(requestEmployee);
      const dateMatch = !requestDate || String(row.start_date || "").startsWith(requestDate) || String(row.end_date || "").startsWith(requestDate) || (String(row.start_date || "") < `${requestDate}-32` && String(row.end_date || "") > `${requestDate}-01`);
    const searchMatch = !requestSearch || text.includes(requestSearch.toLowerCase());
    return statusMatch && yearMatch && dateMatch && searchMatch;
  });
  const count = (status) => rows.filter((row) => String(row.status || "Pending") === status).length;
  const requestDates = (row) => Array.isArray(row.selected_dates) && row.selected_dates.length ? row.selected_dates : [row.start_date, ...(row.end_date && row.end_date !== row.start_date ? [`${row.start_date} – ${row.end_date}`] : [])].filter(Boolean);
  const pagedVisible = visible.slice(leavePage * leavePageSize, (leavePage + 1) * leavePageSize);
  useEffect(() => { setLeavePage(0); }, [filter, requestSearch, requestDate, requestEmployee, leaveYear]);
  async function submit(e) {
    e.preventDefault(); setSaving(true);
    try {
      if (!form.selected_dates.length) { flash("Select at least one leave date from the calendar."); setSaving(false); return; }
      const {data} = await api.post("/leave-requests", form);
      setForm({leave_type:"Annual leave",start_date:"",end_date:"",selected_dates:[],duration:"Full day",reason:""});
      flash(`Leave request submitted · ${data.days} working day${data.days === 1 ? "" : "s"}`); await onChanged();
    } catch (error) { flash(error.response?.data?.message || "Could not submit leave request"); }
    finally { setSaving(false); }
  }
  async function decide(row, decision) {
    try { await api.patch(`/leave-requests/${row._id}/decision`, {decision,note:reviewNote[row._id]||""}); flash(`Request ${decision.toLowerCase()}.`); await onChanged(); }
    catch (error) { flash(error.response?.data?.message || "Could not update request"); }
  }
  async function cancel(row) {
    try { await api.patch(`/leave-requests/${row._id}/cancel`); flash("Leave request cancelled."); await onChanged(); }
    catch (error) { flash(error.response?.data?.message || "Could not cancel request"); }
  }
    return <div className={`leave-page ${user.role === "Admin" ? "leave-admin-page" : "leave-personal-page"}`}>
    <div className="leave-intro"><div><span className="eyebrow">TIME AWAY · REQUESTS & APPROVALS</span><h1>Leave management</h1><p>Request time away, follow every decision and keep your team informed.</p></div><div className="leave-policy-note"><CalendarDays size={18}/><span><b>Working days</b><small>Weekends are excluded from day totals.</small></span></div></div>
    <section className="leave-summary"><div className="leave-stat"><span>Annual paid leave · <select aria-label="Leave year" value={leaveYear} onChange={e=>setLeaveYear(Number(e.target.value))}>{[leaveYear-1,leaveYear,leaveYear+1].map(y=><option key={y}>{y}</option>)}</select></span><b>{leaveSummary?.annual_entitlement??12} days</b><small>Calendar-year allowance</small></div><div className="leave-stat"><span>Paid leave used</span><b>{leaveSummary?.paid_used??0} days</b><small>Approved paid leave</small></div><div className="leave-stat"><span>Paid leave remaining</span><b>{leaveSummary?.paid_remaining??12} days</b><small>Available in {leaveYear}</small></div><div className="leave-stat"><span>Approved LOP</span><b>{leaveSummary?.approved_lop??0} days</b><small>Unpaid + excess approved leave</small></div></section>
    <div className="leave-summary">
      {[ ["Pending",count("Pending"),"Awaiting review"], ["Approved",count("Approved"),"Confirmed time away"], ["Rejected",count("Rejected"),"Reviewed requests"], ["Cancelled",count("Cancelled"),"Withdrawn requests"] ].map(([label,value,caption])=><div className="leave-stat" key={label}><span>{label}</span><b>{value}</b><small>{caption}</small></div>)}
    </div>
    <div className={`leave-layout ${user.role === "Admin" ? "leave-admin-layout" : ""}`}>
      {user.role !== "Admin" && <form className="leave-form panel" onSubmit={submit}>
        <div className="panel-heading"><div><span className="eyebrow">NEW REQUEST</span><h3>Request leave</h3><p>Choose dates and share a short reason with your approver.</p></div></div>
        <div className="leave-fields">
          <label>Leave type<select value={form.leave_type} onChange={e=>setForm({...form,leave_type:e.target.value})}>{["Annual leave","Sick leave","Personal leave","Unpaid leave","Parental leave","Bereavement leave","Compensatory leave"].map(x=><option key={x}>{x}</option>)}</select></label>
          <label>Duration<select value={form.duration} onChange={e=>setForm({...form,duration:e.target.value,end_date:e.target.value==="Full day"?form.end_date:(form.start_date||form.end_date)})}><option>Full day</option><option>First half</option><option>Second half</option></select></label>
          <div className="leave-calendar-field"><span>Leave dates</span><LeaveDatePicker selectedDates={form.selected_dates} duration={form.duration} onChange={(dates)=>setForm({...form,selected_dates:dates,start_date:dates[0]||"",end_date:dates[dates.length-1]||""})}/><b>{form.selected_dates.length ? `${form.selected_dates.length} date${form.selected_dates.length === 1 ? "" : "s"} selected` : "No dates selected"}</b></div>
          <label className="leave-reason">Reason<textarea value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})} placeholder="Add context for your approver" minLength={5} maxLength={1000} rows={4} required /></label>
        </div>
        <div className="leave-form-foot"><small>Requests are visible to Admin and Project Leader approvers.</small><button className="primary" disabled={saving}>{saving?"Submitting…":<><Send size={15}/> Submit request</>}</button></div>
      </form>}
          <section className="leave-list panel">
            <div className="leave-request-filters">
              <label>Year<select value={leaveYear} onChange={(event) => setLeaveYear(Number(event.target.value))}>{Array.from({ length: 6 }, (_, index) => new Date().getFullYear() + index).map((year) => <option key={year} value={year}>{year}</option>)}</select></label>
              <label>Month<input type="month" value={requestDate} onChange={(event) => setRequestDate(event.target.value)} /></label>
              <label>Employee<select value={requestEmployee} onChange={(event) => setRequestEmployee(event.target.value)}><option value="">All employees</option>{[...new Map(rows.map((row) => { const id = String(row.user_id?._id || row.user_id?.id || row.user_id || ""); const name = row.user_name || row.employee_name || row.user?.name || id; return [id, name]; })).entries()].map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
              <label>Search<input value={requestSearch} onChange={(event) => setRequestSearch(event.target.value)} placeholder="Search requests" /></label>
            </div>
        <div className="panel-heading leave-list-head"><div><span className="eyebrow">LEAVE REGISTER</span><h3>{canReview?"Team requests":"My requests"}</h3><p>{canReview?"Review requests from your workspace and record a decision.":"Your request history and current status."}</p></div><label className="leave-filter"><span>Show</span><select value={filter} onChange={e=>setFilter(e.target.value)}>{["All requests","Pending","Approved","Rejected","Cancelled"].map(x=><option key={x}>{x}</option>)}</select></label></div>
        {visible.length ? <><div className="leave-records">{pagedVisible.map(row=><article className="leave-record" key={row._id}>
          <div className="leave-record-top"><div><span className={`leave-status status-${String(row.status || "Pending").toLowerCase()}`}>{String(row.status || "Pending")}</span><h4>{row.leave_type || "Leave request"}</h4>{canReview&&<span className="leave-person">{row.employee_name || "Unknown employee"} · {row.emp_id || "—"}{row.department?` · ${row.department}`:""}</span>}</div><b className="leave-days">{row.days ?? 0} <small>day{Number(row.days)===1?"":"s"}</small></b></div>
          {String(row.status || "Pending")==="Approved"&&<div className="leave-decision">Paid leave: {row.paid_days??0} days · LOP: {row.lop_days??0} days</div>}
          <div className="leave-meta"><span><CalendarDays size={14}/>{row.start_date}{row.end_date!==row.start_date?` – ${row.end_date}`:""}{row.duration!=="Full day"?` · ${row.duration}`:""}</span><span>Submitted {new Date(row.createdAt).toLocaleDateString()}</span></div>
          <details className="leave-date-details"><summary>View selected leave dates ({requestDates(row).length})</summary><div className="leave-date-list">{requestDates(row).map((date, index) => <span key={`${row._id}-${index}`}>{date}</span>)}</div></details>
          <p className="leave-reason-text">{row.reason}</p>
          {!['Pending','Cancelled'].includes(String(row.status || "Pending"))&&<div className="leave-decision">{row.reviewer_name?`Reviewed by ${row.reviewer_name}`:"Decision recorded"}{row.decision_note?` · ${row.decision_note}`:""}</div>}
          {canReview&&String(row.status || "Pending")==="Pending"&&String(row.user_id)!==String(user.id)&&<div className="leave-review"><input aria-label="Decision note" placeholder="Optional note for employee" value={reviewNote[row._id]||""} onChange={e=>setReviewNote({...reviewNote,[row._id]:e.target.value})}/><button className="approve-btn" onClick={()=>decide(row,"Approved")}><Check size={15}/> Approve</button><button className="reject-btn" onClick={()=>decide(row,"Rejected")}><XCircle size={15}/> Reject</button></div>}
          {!canReview&&String(row.status || "Pending")==="Pending"&&String(row.user_id)===String(user.id)&&<button className="cancel-leave" onClick={()=>cancel(row)}>Cancel request</button>}
        </article>)}</div><NumberedPagination page={leavePage} totalPages={Math.ceil(visible.length / leavePageSize)} onPageChange={setLeavePage}/></>:<div className="leave-empty"><CalendarDays size={23}/><b>No {filter.toLowerCase()} found</b><span>Requests will appear here as they are submitted.</span></div>}
      </section>
    </div>
  </div>;
}

function NavIcon({ name }) {
  const Icon = navIcons[name] || LayoutDashboard;
  return <Icon size={18} strokeWidth={1.9} />;
}

function Overview({ stats, user, setPage }) {
  const employee = user.role === "Employee";
  const cards = employee
    ? [
        ["My work entries", stats.entries, "operator", ClipboardList],
        ["Active projects", stats.projects, "projects", FolderKanban],
      ]
    : [
        ["Total users", stats.users, "users", Users],
        ["Active projects", stats.projects, "projects", FolderKanban],
        ["Work entries", stats.entries, "operator", ClipboardList],
        ...(user.role !== "Project Leader"
          ? [["Accounts records", stats.accounts, "accounts", Wallet]]
          : []),
      ];
  return (
    <div className="overview-page">
      <div className="welcome">
        <div>
          <span className="eyebrow">YOUR WORKSPACE AT A GLANCE</span>
          <h1>
            Welcome, {user.role === "Admin" ? "HR" : user.name.split(" ")[0]}
          </h1>
          <p>Here’s the latest snapshot of your workspace.</p>
        </div>
        <div className="date-chip">
          <CalendarDays size={16} />
          {new Date().toLocaleDateString("en-IN", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </div>
      </div>
      <div className="stats-grid">
        {cards.map(([title, value, target, Icon], index) => (
          <button
            className={`stat-card stat-${index}`}
            key={title}
            onClick={() => setPage(target)}
          >
            <div className="stat-top">
              <span>{title}</span>
              <span className="stat-icon">
                <Icon size={18} />
              </span>
            </div>
            <strong>{value ?? "—"}</strong>
            <small>
              Open details <ArrowUpRight size={13} />
            </small>
          </button>
        ))}
      </div>
      <div className="overview-grid">
        <div className="panel modules-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">QUICK ACCESS</span>
              <h3>Workspace modules</h3>
              <p>Open a workspace area.</p>
            </div>
            <FolderKanban size={20} />
          </div>
          <div className="quick-grid">
            {(roleNav[user.role] || roleNav.Employee)
              .filter((item) => item[1] !== "overview")
              .map(([label, key]) => (
                <button onClick={() => setPage(key)} key={key}>
                  <span className="quick-icon">
                    <NavIcon name={key} />
                  </span>
                  <span>
                    <b>{label}</b>
                    <small>
                      Open workspace <ChevronRight size={12} />
                    </small>
                  </span>
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ModuleProgress({ rows = [], loading = false }) {
  return (
    <section className="panel module-progress-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">MODULE TRACKING</span>
          <h3>My module progress</h3>
          <p>Actual time is accumulated per employee and module.</p>
        </div>
      </div>
      {loading ? <div className="loading-panel"><span className="loader" /> Loading module progress…</div> : rows.length ? (
        <div className="module-progress-list">
          {rows.map((row) => {
            const estimated = Math.max(0, Number(String(row.estimated_time || "00:00").split(":")[0]) + Number(String(row.estimated_time || "00:00").split(":")[1] || 0) / 60);
            const actual = Number(row.actual_minutes || 0) / 60;
            const progress = estimated > 0 ? Math.min(100, Math.round((actual / estimated) * 100)) : 0;
            return <div className="module-progress-row" key={row._id}>
              <div><b>{row.project_name} · {row.model_no}</b><small>Estimate {row.estimated_time} · Actual {actual.toFixed(2)}h</small></div>
              <div className="module-progress-bar"><i style={{width:`${progress}%`}} /></div>
              <span className={`leave-status ${row.status === "Complete" ? "status-approved" : "status-pending"}`}>{row.status}</span>
            </div>;
          })}
        </div>
      ) : <div className="empty-state"><div><ClipboardList size={22}/></div><b>No module progress yet</b><span>Submit a work entry to start tracking a module.</span></div>}
    </section>
  );
}

function DailyCapacity({ summary, date, selectedShift, setSelectedShift }) {
  const shiftNames = { GENERAL: "General Shift", FIRST: "First Shift", SECOND: "Second Shift", SATURDAY: "Saturday Shift" };
  const hasShift = Boolean(summary.shift);
  return <div className="daily-capacity">
    <div className="capacity-head"><div><span className="eyebrow">TODAY'S TIME BALANCE</span><b>Daily production balance</b><small>{hasShift ? `${summary.capacity} capacity · ${shiftNames[summary.shift] || "Selected Shift"} · today` : "Select a shift before viewing today's capacity"}</small></div><div className="capacity-controls"><label className="shift-control"><span>Shift</span><select value={selectedShift || ""} onChange={(e)=>setSelectedShift(e.target.value)} required><option value="">Select shift</option><option value="GENERAL">General Shift · 08:30</option><option value="FIRST">First Shift · 07:30</option><option value="SECOND">Second Shift · 07:30</option><option value="SATURDAY">Saturday Shift · 05:00</option></select></label><label className="date-control"><CalendarDays size={15}/><input aria-label="Today's work date" type="date" value={date} disabled readOnly/></label></div></div>
    <div className="capacity-cards"><div><small>Remaining</small><strong>{hasShift ? summary.remaining : "—"}</strong></div><div><small>Production used</small><strong>{hasShift ? summary.production : "—"}</strong></div></div>
  </div>;
}

function LegacyDailyCapacity({ summary, date, setDate }) {
  const shiftNames = { GENERAL: "General Shift", FIRST: "First Shift", SECOND: "Second Shift", SATURDAY: "Saturday Shift" };
  return (
    <div className="daily-capacity">
      <div className="capacity-head">
        <div>
          <span className="eyebrow">TODAY'S TIME BALANCE</span>
          <b>Daily production balance</b>
          <small>{summary.capacity || "08:30"} capacity · {shiftNames[summary.shift || shift || "GENERAL"] || "General Shift"} · selected date</small>
        </div>
        <label className="date-control">
          <CalendarDays size={15} />
          <input
            aria-label="Work date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
      </div>
      <div className="capacity-cards">
        <div>
          <small>Remaining</small>
          <strong>{summary.remaining}</strong>
        </div>
        <div>
          <small>Production used</small>
          <strong>{summary.production}</strong>
        </div>
      </div>
    </div>
  );
}

function minutes(value) {
  if (!value || typeof value !== "string") return 0;
  const [h, m] = value.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
function hoursLabel(min) {
  return `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}m`;
}
function PerformanceDashboard({
  user,
  rows,
  allRows,
  trend,
  loading,
  range,
  setRange,
  selectedInsight,
  setSelectedInsight,
}) {
  const [employeeFilter, setEmployeeFilter] = useState("all"),
    [projectFilter, setProjectFilter] = useState("all"),
    [moduleFilter, setModuleFilter] = useState("all"),
    [performancePage, setPerformancePage] = useState(0);
  const performancePageSize = 8;
  useEffect(() => {
    setPerformancePage(0);
  }, [employeeFilter, projectFilter, moduleFilter, range]);
  const employees = useMemo(
    () => [...new Set(allRows.map((r) => r.emp_id).filter(Boolean))].sort(),
    [allRows],
  );
  const projects = useMemo(
    () =>
      [...new Set(allRows.map((r) => r.project_name).filter(Boolean))].sort(),
    [allRows],
  );
  const modules = useMemo(
    () => [...new Set(allRows
      .filter((r) => projectFilter === "all" || r.project_name === projectFilter)
      .map((r) => r.model_no)
      .filter(Boolean))].sort(),
    [allRows, projectFilter],
  );
  const scopedRows = useMemo(
    () =>
      allRows.filter(
        (r) =>
          (employeeFilter === "all" || r.emp_id === employeeFilter) &&
          (projectFilter === "all" || r.project_name === projectFilter) &&
          (moduleFilter === "all" || r.model_no === moduleFilter),
      ),
    [allRows, employeeFilter, projectFilter, moduleFilter],
  );
  const trendFiltered = useMemo(
    () =>
      trend
        .filter(
          (r) =>
            (employeeFilter === "all" || r.emp_id === employeeFilter) &&
            (projectFilter === "all" || r.project_name === projectFilter) &&
            (moduleFilter === "all" || r.model_no === moduleFilter),
        )
        .reduce((acc, r) => {
          const item = acc.find((x) => x.date === r.date);
          if (item) {
            item.estimated += Number(r.estimated || 0);
            item.actual += Number(r.actual || r.actual_hours || r.hours || 0);
            item.hours = +item.actual.toFixed(2);
            item.performance = item.estimated > 0 ? +(((item.estimated - item.actual) / item.estimated) * 100).toFixed(2) : null;
          } else {
            const estimated = Number(r.estimated || r.estimated_hours || 0);
            const actual = Number(r.actual || r.actual_hours || r.hours || 0);
            acc.push({ date: r.date, hours: actual, estimated, actual, performance: estimated > 0 ? +(((estimated - actual) / estimated) * 100).toFixed(2) : null });
          }
          return acc;
        }, []),
    [trend, employeeFilter, projectFilter, moduleFilter],
  );
  const tableRows = useMemo(
    () =>
      rows.filter(
        (r) =>
          (employeeFilter === "all" || r.emp_id === employeeFilter) &&
          (projectFilter === "all" || r.project_name === projectFilter) &&
          (moduleFilter === "all" || r.model_no === moduleFilter),
      ),
    [rows, employeeFilter, projectFilter, moduleFilter],
  );
  const totals = useMemo(() => {
    const estimated = scopedRows.reduce((s, r) => s + minutes(r.estimated), 0),
      actual = scopedRows.reduce((s, r) => s + minutes(r.taken), 0);
    const faster = scopedRows.filter((r) => Number(r.performance) > 0).length;
    const onTrack = scopedRows.filter((r) => Number(r.performance) <= 0 && Number(r.performance) >= -5).length;
    const needs = scopedRows.filter((r) => Number(r.performance) < -5).length;
    const performance = estimated > 0 ? +(((estimated - actual) / estimated) * 100).toFixed(2) : null;
    return {
      estimated,
      actual,
      faster,
      onTrack,
      needs,
      count: scopedRows.length,
      variance: performance,
      performance,
    };
  }, [scopedRows]);
  const statusData = useMemo(() => {
    const groups = [
      ["Excellent", 0],
      ["Good", 0],
      ["On Track", 0],
      ["Fair", 0],
      ["Needs Improvement", 0],
      ["Time Logged / No Data", 0],
    ];
    scopedRows.forEach((r) => {
      const performance = Number(r.performance);
      let i = performance >= 20
        ? 0
        : performance > 0
          ? 1
          : performance >= -5
            ? 2
            : performance > -20
              ? 3
              : Number.isFinite(performance)
                ? 4
                : 5;
      groups[i][1]++;
    });
    return groups
      .filter((x) => x[1] > 0)
      .map(([name, value]) => ({ name, value }));
  }, [scopedRows]);
  const employeeData = useMemo(() => {
    const map = new Map();
    scopedRows.forEach((r) => {
      const k = r.emp_id || "Unknown";
      if (!map.has(k))
        map.set(k, { employee: k, estimated: 0, actual: 0, entries: 0 });
      const v = map.get(k);
      v.estimated += minutes(r.estimated);
      v.actual += minutes(r.taken);
      v.entries += Number(r.entry_count || 0);
    });
    return [...map.values()]
      .map((x) => ({
        ...x,
        estimatedHours: +(x.estimated / 60).toFixed(1),
        actualHours: +(x.actual / 60).toFixed(1),
        variance: x.estimated
          ? +(((x.estimated - x.actual) / x.estimated) * 100).toFixed(2)
          : null,
      }))
      .sort((a, b) => (b.variance ?? -999) - (a.variance ?? -999));
  }, [scopedRows]);
  const projectData = useMemo(() => {
    const map = new Map();
    scopedRows.forEach((r) => {
      const k = r.project_name || "Unassigned";
      if (!map.has(k)) map.set(k, { project: k, estimated: 0, actual: 0 });
      const v = map.get(k);
      v.estimated += minutes(r.estimated);
      v.actual += minutes(r.taken);
    });
    return [...map.values()]
      .map((x) => ({
        ...x,
        estimatedHours: +(x.estimated / 60).toFixed(1),
        actualHours: +(x.actual / 60).toFixed(1),
      }))
      .sort((a, b) => b.actual - a.actual)
      .slice(0, 7);
  }, [scopedRows]);
  const selected =
    scopedRows.find((r) => r.status?.startsWith("Needs Improvement")) ||
    scopedRows.find((r) => r.status?.startsWith("Fair"));
  const bestModule = useMemo(() => [...scopedRows].filter((r) => Number.isFinite(Number(r.performance))).sort((a,b) => b.performance - a.performance)[0], [scopedRows]);
  const worstModule = useMemo(() => [...scopedRows].filter((r) => Number.isFinite(Number(r.performance))).sort((a,b) => a.performance - b.performance)[0], [scopedRows]);
  const moduleData = useMemo(() => scopedRows.map((r) => ({
    name: `${r.emp_id || "Employee"} · ${r.model_no || "Module"}`,
    module: r.model_no || "Module",
    estimated: +(minutes(r.estimated) / 60).toFixed(2),
    actual: +(minutes(r.taken) / 60).toFixed(2),
    performance: Number.isFinite(Number(r.performance)) ? Number(r.performance) : null,
  })), [scopedRows]);
  const insights = {
    efficiency: {
      title: "Estimated vs actual time",
      body: "This compares the estimated time recorded for each employee / project / module group with the actual time logged. When actual time is lower than the estimate, the group is faster than its target. When actual time is higher, it needs review. The estimate follows the existing VMS performance calculation; it is not a newly invented target.",
      strength:
        `${totals.variance > 0 ? `Across the visible records, actual time is ${totals.variance}% below the summed estimate.` : totals.variance < 0 ? `Across the visible records, actual time is ${Math.abs(totals.variance)}% above the summed estimate.` : "The summed actual time matches the summed estimate."}${bestModule ? ` Best module: ${bestModule.project_name} / ${bestModule.model_no} (${bestModule.performance.toFixed(2)}%).` : ""}${worstModule ? ` Worst module: ${worstModule.project_name} / ${worstModule.model_no} (${worstModule.performance.toFixed(2)}%).` : ""}`,
    },
    people: {
      title: "Employee comparison",
      body: "Each bar compares the summed estimate and actual time for an employee across the currently loaded performance records. Use this to spot employees whose actual time is consistently above their estimates. This is a time comparison, not a judgement of individual effort or work quality.",
      strength: employeeData.length
        ? `${employeeData[0]?.variance !== null ? `Best time variance: ${employeeData[0].employee} (${employeeData[0].variance}% vs estimate). ` : ""}${employeeData.at(-1)?.variance !== null ? `Highest review priority: ${employeeData.at(-1).employee} (${employeeData.at(-1).variance}% vs estimate).` : ""} ${employeeData.length} employee groups are represented.`
        : "There are no employee records for this period.",
    },
    projects: {
      title: "Project workload",
      body: "Projects are ranked by actual hours recorded. Compare estimated and actual hours to see where the largest amount of logged work sits and which projects may need a closer review.",
      strength: projectData.length
        ? `The chart shows ${projectData.length} project groups with recorded time.`
        : "There are no project records for this period.",
    },
    trend: {
      title: "Daily performance",
      body: "Daily performance uses the aggregated completed-module formula for each date. Raw values are retained; the chart only limits its visual axis to the -100% to +100% range.",
      strength: trendFiltered.length
        ? `${trendFiltered.length} dates have recorded work time in this period.`
        : "There is no daily work data for this period.",
    },
    status: {
      title: "Performance status mix",
      body: "The status distribution uses the existing VMS performance thresholds: Excellent means at least 20% faster; Good means faster; On Track is within ±5%; Fair means up to 20% slower; Needs Improvement means more than 20% slower. Time Logged / No Data means a valid estimate is not available.",
      strength: `${totals.faster} groups are Excellent or Good, ${totals.onTrack} are On Track, and ${totals.needs} are Fair or Needs Improvement.`,
    },
  };
  const employeeSummary = employeeData.map((item) => ({ ...item, performance: item.variance }));
  const basePerformanceChartData = employeeFilter === "all"
    ? employeeSummary.map((item) => ({ ...item, name: item.employee, performance: item.performance ?? 0 }))
    : moduleData.map((item) => ({ ...item, name: item.module, performance: item.performance ?? 0 }));
  const performanceChartData = basePerformanceChartData.slice(
    performancePage * performancePageSize,
    (performancePage + 1) * performancePageSize,
  );
  const downloadPerformanceChart = () => {
    const svg = document.querySelector(".performance-single-chart svg");
    if (!svg) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "vemsio-performance-chart.svg";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="performance-page">
      <div className="performance-heading">
        <div><span className="eyebrow">WORKFORCE ANALYTICS</span><h1>Performance</h1><p>Daily performance and module-wise employee results.</p></div>
        <div className="performance-chart-actions"><button type="button" className="secondary" onClick={downloadPerformanceChart}><Download size={14}/> Download chart</button><button type="button" className="secondary" onClick={() => window.print()}>Print chart</button></div>
        <div className="performance-filter-row">
          <label className="range-select"><CalendarDays size={16}/><select value={range} onChange={(e) => setRange(e.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="all">All time</option></select></label>
          <label className="range-select"><FolderKanban size={15}/><select value={projectFilter} onChange={(e) => { setProjectFilter(e.target.value); setModuleFilter("all"); }}><option value="all">All projects</option>{projects.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
          <label className="range-select"><ClipboardList size={15}/><select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)}><option value="all">All modules</option>{modules.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
          <label className="range-select"><Users size={15}/><select value={employeeFilter} onChange={(e) => setEmployeeFilter(e.target.value)}><option value="all">All employees</option>{employees.map((id) => <option key={id} value={id}>{id}</option>)}</select></label>
        </div>
      </div>
      {loading ? <div className="loading-panel"><span className="loader"/> Loading performance…</div> : <>
        <div className="performance-kpis"><MetricCard label="Performance" value={totals.performance === null ? "—" : `${totals.performance.toFixed(2)}%`} caption={employeeFilter === "all" ? "Daily aggregate" : `${employeeFilter} overall`} icon={TrendingUp} tone="positive"/><MetricCard label="Completed modules" value={totals.count} caption="Valid completed modules" icon={Gauge}/><MetricCard label="Estimated hours" value={hoursLabel(totals.estimated)} caption="Summed estimate" icon={Target}/><MetricCard label="Actual hours" value={hoursLabel(totals.actual)} caption="Summed actual" icon={Clock3}/></div>
        <div className={`panel performance-single-chart ${employeeFilter === "all" ? "" : "module-performance-chart"}`}><div className="panel-heading"><div><span className="eyebrow">PERFORMANCE</span><h3>{employeeFilter === "all" ? "Employee performance" : `${employeeFilter} module performance`}</h3><p>{employeeFilter === "all" ? "Select an employee above to inspect module-wise results." : "Select a module row to inspect the full result."}</p></div></div>{basePerformanceChartData.length > 12 ? <div className="performance-compact-list">{performanceChartData.map((item) => <button type="button" className="performance-compact-row" key={item.name} onClick={() => employeeFilter === "all" && setEmployeeFilter(item.employee || item.name)}><span className="performance-compact-name">{item.name}</span><b className={Number(item.performance) < 0 ? "negative" : "positive"}>{item.performance === null ? "—" : `${Number(item.performance).toFixed(2)}%`}</b></button>)}<NumberedPagination page={performancePage} totalPages={Math.ceil(basePerformanceChartData.length / performancePageSize)} onPageChange={setPerformancePage}/></div> : <><div className="chart-legend"><span><i className="legend-actual"/> Performance %</span><small>Hover a bar for the exact value</small></div><div className="chart-area chart-tall"><ResponsiveContainer width="100%" height="100%"><BarChart data={performanceChartData} margin={{left:2,right:8,top:12,bottom:10}}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dce9df"/><XAxis dataKey="name" interval="preserveStartEnd" axisLine={false} tickLine={false} tick={{fontSize:9,fill:"#294637"}}/><YAxis domain={[-100,100]} axisLine={false} tickLine={false} width={38} tick={{fontSize:10,fill:"#537060"}}/><Tooltip formatter={(v) => `${Number(v).toFixed(2)}%`} contentStyle={{border:"1px solid #d8c99f",borderRadius:8,fontSize:12}}/><Bar dataKey="performance" name="Performance" radius={[6,6,6,6]} maxBarSize={46}>{performanceChartData.map((item, index) => <Cell key={`${item.name || "bar"}-${index}`} fill={Number(item.performance) < 0 ? "#b8753d" : "#0d5a3d"}/>)}</Bar></BarChart></ResponsiveContainer></div></>}</div>
        <div className="performance-detail-grid"><div className="panel"><h3>Employee performance</h3>{employeeSummary.length ? employeeSummary.map((item) => <div className="performance-detail-row" key={item.employee}><span>{item.employee}</span><b>{item.performance === null ? "—" : `${Number(item.performance).toFixed(2)}%`}</b></div>) : <EmptyMini text="No employee performance data"/>}</div><div className="panel"><h3>Module performance</h3>{moduleData.length ? moduleData.map((item) => <div className="performance-detail-row" key={`${item.name}-${item.module}`}><span>{item.name}</span><b>{item.performance === null ? "—" : `${item.performance.toFixed(2)}%`}</b></div>) : <EmptyMini text="Select an employee to view modules"/>}</div></div>
      </>}
    </div>
  );
  return (
    <div className="performance-page">
      <div className="performance-heading">
        <div>
          <span className="eyebrow">WORKFORCE ANALYTICS</span>
          <h1>Performance overview</h1>
          <p>
            Understand delivery pace, project workload and where the team may
            need support.
          </p>
        </div>
        <label className="range-select">
          <CalendarDays size={16} />
          <select value={range} onChange={(e) => setRange(e.target.value)}>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="all">All time</option>
          </select>
        </label>
        <label className="range-select">
          <Users size={15} />
          <select
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
          >
            <option value="all">All employees</option>
            {employees.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>
        <label className="range-select">
          <FolderKanban size={15} />
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
          >
            <option value="all">All projects</option>
            {projects.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {loading ? (
        <div className="loading-panel">
          <span className="loader" />
          Building performance insights…
        </div>
      ) : (
        <>
          {projectFilter !== "all" && <div className="panel project-performance-breakdown"><div className="panel-heading"><div><span className="eyebrow">PROJECT PERFORMANCE</span><h3>{projectFilter}</h3><p>{moduleFilter === "all" ? "Employees and time recorded for this project." : `Employee results for module ${moduleFilter}.`}</p></div>{employeeData[0] && <div className="best-employee-badge"><small>Best employee</small><b>{employeeData[0].employee}</b><span>{employeeData[0].variance === null ? "—" : `${employeeData[0].variance.toFixed(2)}%`}</span></div>}</div><div className="project-employee-list">{employeeData.length ? employeeData.map((item, index) => <div className={`project-employee-row ${index === 0 ? "best" : ""}`} key={item.employee}><div><b>{item.employee}</b><small>{item.entries} completed module{item.entries === 1 ? "" : "s"}</small></div><div><span>{item.estimatedHours}h estimated</span><span>{item.actualHours}h actual</span><strong>{item.variance === null ? "—" : `${item.variance.toFixed(2)}%`}</strong></div></div>) : <EmptyMini text="No completed employee work for this selection"/>}</div></div>}         <div className="performance-kpis">
            <MetricCard
              label="Completed modules"
              value={totals.count}
              caption="Valid completed modules"
              icon={Gauge}
            />
            <MetricCard
              label="Estimated time"
              value={hoursLabel(totals.estimated)}
              caption="Combined estimate"
              icon={Target}
            />
            <MetricCard
              label="Actual time"
              value={hoursLabel(totals.actual)}
              caption="Time logged"
              icon={Clock3}
            />
            <MetricCard
              label="Overall performance"
              value={totals.performance === null ? "—" : `${totals.performance.toFixed(2)}%`}
              caption="Raw aggregate formula"
              icon={TrendingUp}
              tone="positive"
            />
          </div>
          <div className="performance-grid">
            <ChartPanel
              title="Estimated vs actual"
              subtitle="Overall time comparison"
              icon={BarChart3}
              onClick={() => setSelectedInsight("efficiency")}
              active={selectedInsight === "efficiency"}
            >
              <div className="chart-legend">
                <span>
                  <i className="legend-estimate" /> Estimated
                </span>
                <span>
                  <i className="legend-actual" /> Actual
                </span>
              </div>
              <div className="chart-area">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[
                      {
                        name: "Total",
                        Estimated: +(totals.estimated / 60).toFixed(1),
                        Actual: +(totals.actual / 60).toFixed(1),
                      },
                    ]}
                    barGap={12}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#edf0f5"
                    />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} width={38} />
                    <Tooltip formatter={(v) => `${v} hrs`} />
                    <Bar
                      dataKey="Estimated"
                      fill="#b7ddc3"
                      radius={[7, 7, 0, 0]}
                      maxBarSize={52}
                    />
                    <Bar
                      dataKey="Actual"
                      fill="#167541"
                      radius={[7, 7, 0, 0]}
                      maxBarSize={52}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>
            <ChartPanel
              title="Performance status"
              subtitle="How the recorded groups are classified"
              icon={Activity}
              onClick={() => setSelectedInsight("status")}
              active={selectedInsight === "status"}
            >
              <div className="status-chart">
                <div className="donut-wrap">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="62%"
                        outerRadius="88%"
                        paddingAngle={3}
                        stroke="none"
                      >
                        {statusData.map((entry, index) => (
                          <Cell
                            key={entry.name}
                            fill={palette[index % palette.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="donut-center">
                    <b>{totals.count}</b>
                    <small>groups</small>
                  </div>
                </div>
                <div className="status-legend">
                  {statusData.length ? (
                    statusData.map((s, i) => (
                      <div key={s.name}>
                        <i
                          style={{ background: palette[i % palette.length] }}
                        />
                        <span>{s.name}</span>
                        <b>{s.value}</b>
                      </div>
                    ))
                  ) : (
                    <EmptyMini text="No performance data" />
                  )}
                </div>
              </div>
            </ChartPanel>
            <ChartPanel
              title="Employee comparison"
              subtitle="Estimated and actual hours by employee"
              icon={Users}
              onClick={() => setSelectedInsight("people")}
              active={selectedInsight === "people"}
              wide
            >
              <div className="chart-area chart-tall">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={employeeData.slice(0, 8)}
                    margin={{ left: 0, right: 8, top: 8, bottom: 8 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#edf0f5"
                    />
                    <XAxis
                      dataKey="employee"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis axisLine={false} tickLine={false} width={38} />
                    <Tooltip formatter={(v) => `${v} hrs`} />
                    <Legend />
                    <Bar
                      dataKey="estimatedHours"
                      name="Estimated"
                      fill="#b7ddc3"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="actualHours"
                      name="Actual"
                      fill="#22a78b"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>
            <ChartPanel
              title="Project workload"
              subtitle="Projects with the highest logged hours"
              icon={FolderKanban}
              onClick={() => setSelectedInsight("projects")}
              wide
            >
              <div className="chart-area chart-tall">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={projectData}
                    layout="vertical"
                    margin={{ left: 8, right: 12, top: 6, bottom: 6 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="#edf0f5"
                    />
                    <XAxis type="number" axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="project"
                      width={118}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip formatter={(v) => `${v} hrs`} />
                    <Legend />
                    <Bar
                      dataKey="estimatedHours"
                      name="Estimated"
                      fill="#b7ddc3"
                      radius={[0, 6, 6, 0]}
                    />
                    <Bar
                      dataKey="actualHours"
                      name="Actual"
                      fill="#4b9be8"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>
            <ChartPanel
              title="Daily performance"
              subtitle="Aggregated completed modules · selected filters and period"
              icon={TrendingUp}
              onClick={() => setSelectedInsight("trend")}
              active={selectedInsight === "trend"}
              wide
            >
              <div className="chart-area chart-tall">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={trendFiltered}
                    margin={{ left: 0, right: 10, top: 8, bottom: 8 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#edf0f5"
                    />
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis domain={[-100, 100]} axisLine={false} tickLine={false} width={38} />
                    <Tooltip formatter={(v) => `${v}%`} />
                    <Bar
                      dataKey="performance"
                      name="Performance"
                      fill="#167541"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={44}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>
          </div>
          <div className="insight-panel">
            <div className="insight-head">
              <div className="insight-icon">
                <CircleHelp size={19} />
              </div>
              <div>
                <span className="eyebrow">GRAPH EXPLANATION</span>
                <h3>{insights[selectedInsight].title}</h3>
              </div>
              <span className="tap-hint">Select a graph to learn more</span>
            </div>
            <p>{insights[selectedInsight].body}</p>
            <div className="insight-takeaway">
              <BarChart3 size={16} />
              <span>{insights[selectedInsight].strength}</span>
            </div>
          </div>
          <div className="performance-table panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">DETAIL VIEW</span>
                <h3>Performance records</h3>
                <p>
                  Search and review each employee, project and module group.
                </p>
              </div>
              <span className="record-count">{rows.length} records</span>
            </div>
            <DataTable
              page="performance"
              rows={tableRows}
              user={{ role: "Performance Viewer" }}
              onDelete={() => {}}
              onEdit={() => {}}
            />
          </div>
          <div className="performance-footnote">
            <AlertTriangle size={15} /> Insights are based on available
            work-entry data and the original VMS performance thresholds. Empty
            periods are not estimated or filled with sample data.
          </div>
        </>
      )}
    </div>
  );
}
function MetricCard({ label, value, caption, icon: Icon, tone }) {
  return (
    <div className="metric-card">
      <span className={`metric-icon ${tone || ""}`}>
        <Icon size={18} />
      </span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
        <span>{caption}</span>
      </div>
    </div>
  );
}
function ChartPanel({
  title,
  subtitle,
  icon: Icon,
  children,
  onClick,
  active,
  wide,
}) {
  return (
    <button
      className={`chart-panel ${wide ? "chart-wide" : ""} ${active ? "chart-selected" : ""}`}
      onClick={onClick}
    >
      <div className="chart-panel-head">
        <div className="chart-title-icon">
          <Icon size={17} />
        </div>
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <span className="chart-open">
          <ArrowUpRight size={15} />
        </span>
      </div>
      <div className="chart-content">{children}</div>
    </button>
  );
}
function EmptyMini({ text }) {
  return <span className="empty-mini">{text}</span>;
}

function NumberedPagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, index) => index);
  return <nav className="numbered-pagination" aria-label="Pagination">
    <button type="button" className="secondary" disabled={page === 0} onClick={() => onPageChange(page - 1)}>‹</button>
    {pages.map((item) => <button type="button" key={item} className={item === page ? "active" : ""} onClick={() => onPageChange(item)}>{item + 1}</button>)}
    <button type="button" className="secondary" disabled={page === totalPages - 1} onClick={() => onPageChange(page + 1)}>›</button>
  </nav>;
}

function DataTable({ page, rows, user, onDelete, onEdit, onDownload }) {
  const [tablePage, setTablePage] = useState(0);
  const [expandedHistoryRow, setExpandedHistoryRow] = useState(null);
  const tablePageSize = 10;
  const pagedRows = rows.slice(tablePage * tablePageSize, (tablePage + 1) * tablePageSize);
  useEffect(() => { setTablePage(0); }, [page, rows.length]);
  const downloadPayslip = onDownload || (async (id) => { const response = await api.get(`/payroll/payslips/${id}/pdf`, { responseType: "blob" }); const url = URL.createObjectURL(response.data); const link = document.createElement("a"); link.href = url; const match = /filename="?([^";]+)"?/i.exec(response.headers["content-disposition"] || ""); link.download = match?.[1] || "payslip.pdf"; link.click(); URL.revokeObjectURL(url); });
  const columns =
    {
      users: ["emp_id", "name", "department", "role", "active"],
      projects: [
        "project_name",
        "model_no",
        "total_estimated_hours",
        "module_estimated_time",
        "start_date",
        "delivery_date",
      ],
      operator: [
        "date",
        "emp_id",
        "name",
        "department",
        "shift",
        "project_name",
        "model_no",
        "estimated_time",
        "time_taken",
        "production_hours",
        "extra_hours",
        "status",
        "remarks",
      ],
      work: [
        "date",
        "category",
        "shift",
        "project_name",
        "model_no",
        "estimated_time",
        "time_taken",
        "status",
        "remarks",
      ],
      leader: [
        "date",
        "project_name",
        "operator_name",
        "total_hours",
        "comments",
      ],
      performance: [
        "emp_id",
        "project_name",
        "model_no",
        "entry_count",
        "estimated",
        "taken",
        "status",
      ],
      payroll: [
        "year", "month", "emp_id", "employee_name", "working_days",
        "paid_days", "lop_days", "monthly_gross_salary", "per_day_salary",
        "gross_earnings", "total_deductions", "net_salary", "status", "credited_at",
      ],
      accounts: [
        "invoice_number",
        "project_name",
        "start_date",
        "estimated_hours",
        "delivery_schedule",
        "dispatched",
        "hours_taken",
        "hours_difference",
        "invoice_date",
        "payment_date",
      ],
    }[page] || [];
  const showDownload = page === "payroll" || page === "accounts";
  const showAdminDelete = page === "payroll" && user.role === "Admin";
  const showActions =
    page !== "payroll" && (user.role === "Admin" ||
    page === "accounts" ||
    page === "leader" ||
    (page === "work" && (user.role === "Admin" || user.role === "Project Leader")) ||
      (page === "operator" &&
      (user.role === "Admin" || user.role === "Project Leader")));
  const [expandedProjects, setExpandedProjects] = useState({});
  if (page === "projects") {
    const groupedProjects = [...rows.reduce((map, row) => {
      const name = row.project_name || "Unnamed project";
      if (!map.has(name)) map.set(name, []);
      map.get(name).push(row);
      return map;
    }, new Map()).entries()];
    const toggleProject = (name) => setExpandedProjects((current) => ({ ...current, [name]: !current[name] }));
    return (
      <div className="table-wrap project-grouped-table">
        <table>
          <thead><tr><th>Project</th><th>Modules</th><th>Total estimated hours</th><th>Start date</th><th>Delivery date</th><th>Actions</th></tr></thead>
          <tbody>
            {groupedProjects.map(([name, modules]) => {
              const expanded = Boolean(expandedProjects[name]);
              return <React.Fragment key={name}>
                <tr className="project-summary-row" onClick={() => toggleProject(name)}>
                  <td data-label="Project"><button type="button" className={`project-expand ${expanded ? "expanded" : ""}`} aria-label={`${expanded ? "Hide" : "Show"} modules for ${name}`}><ChevronRight size={18}/></button><strong>{name}</strong></td>
                  <td data-label="Modules"><b>{modules.length}</b> module{modules.length === 1 ? "" : "s"}</td>
                  <td data-label="Total estimated hours">{modules.reduce((sum, row) => sum + Number(row.total_estimated_hours || 0), 0)}</td>
                  <td data-label="Start date">{modules[0]?.start_date || "—"}</td>
                  <td data-label="Delivery date">{modules[0]?.delivery_date || "—"}</td>
                  <td data-label="Actions"><span className="project-summary-hint">Click to view modules</span></td>
                </tr>
                {expanded && modules.map((row, moduleIndex) => <tr className="project-module-row" key={row._id || `${name}-${moduleIndex}`}>
                  <td data-label="Project"><span className="module-indent">↳</span>{row.project_name || "—"}</td>
                  <td data-label="Module"><strong>{row.model_no || "—"}</strong><small className="module-time">{row.module_estimated_time || "—"}</small></td>
                  <td data-label="Total estimated hours">{row.total_estimated_hours ?? "—"}</td>
                  <td data-label="Start date">{row.start_date || "—"}</td>
                  <td data-label="Delivery date">{row.delivery_date || "—"}</td>
                   <td data-label="Actions">{user.role === "Admin" && <button className="delete-btn" onClick={(event) => { event.stopPropagation(); onDelete("projects", row._id); }} title="Delete module"><Trash2 size={15}/></button>}</td>
                </tr>)}
              </React.Fragment>;
            })}
          </tbody>
        </table>
        {!rows.length && <div className="empty-state"><div><Search size={22}/></div><b>No records found</b><span>Try changing your search or check back after data is added.</span></div>}
      </div>
    );
  }
  return (
    <div className="table-wrap">
      <table className={`data-table-${page}`}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col}>{col.replaceAll("_", " ")}</th>
            ))}
            {(showActions || showDownload || showAdminDelete) && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {pagedRows.map((row, index) => (
            <tr key={row._id || index} className={page === "operator" ? `history-row ${expandedHistoryRow === (row._id || index) ? "is-expanded" : ""}` : ""} onClick={page === "operator" ? () => setExpandedHistoryRow((current) => current === (row._id || index) ? null : (row._id || index)) : undefined}>
              {columns.map((col) => (
                <td key={col} data-label={col.replaceAll("_", " ")}>
                  {col === "active"
                    ? row[col]
                      ? "Active"
                      : "Inactive"
                    : col === "month"
                      ? new Date(2000, Number(row[col]) - 1, 1).toLocaleString("en", { month: "short" })
                    : ["monthly_gross_salary", "per_day_salary", "gross_earnings", "total_deductions", "net_salary"].includes(col)
                      ? `₹${Number(row[col] || 0).toFixed(2)}`
                    : col === "credited_at"
                      ? (row[col] ? new Date(row[col]).toLocaleDateString() : "—")
                    : col === "role"
                      ? displayRole(row[col])
                    : col === "shift"
                      ? ({ GENERAL: "General Shift", FIRST: "First Shift", SECOND: "Second Shift", SATURDAY: "Saturday Shift" }[row[col]] || row[col] || "—")
                      : (row[col] ?? "—")}
                </td>
              ))}
              {(showActions || showDownload || showAdminDelete) && (
                <td data-label="Actions">
                  <div className="row-actions">
                    {showDownload && <button className="edit-btn" onClick={() => onDownload?.(row._id)}>{page === "accounts" ? "Download invoice" : "Download PDF"}</button>}
                    {showAdminDelete && <button className="delete-btn" onClick={async () => { if (!window.confirm("Delete this payroll record? This action cannot be undone.")) return; try { await api.delete(`/payroll/${row._id}`); window.location.reload(); } catch (error) { window.alert(error.response?.data?.message || "Could not delete payroll"); } }} title="Delete payroll"><Trash2 size={15} /></button>}
                    {((page === "users" && user.role === "Admin") ||
                      (page === "accounts" ||
                      (page === "work" && (user.role === "Admin" || user.role === "Project Leader")) ||
                      (page === "operator" &&
                        (user.role === "Admin" || user.role === "Project Leader")))) && (
                      <button className="edit-btn" onClick={() => onEdit(row)}>
                        Edit
                      </button>
                    )}
                   {((user.role === "Admin" && page !== "payroll") ||
                      (page === "operator" && user.role === "Project Leader") ||
                      page === "accounts" ||
                      page === "leader") && (
                      <button
                        className="delete-btn"
                        onClick={() =>
                          onDelete(
                            row.is_ot
                              ? "overtime-requests"
                              : page === "operator"
                                ? "operator-entries"
                              : page === "work"
                                ? "operator-entries"
                              : page === "leader"
                                ? "project-leader-entries"
                                : page === "accounts"
                                  ? "accounts-entries"
                                  : "users",
                            row.is_ot ? String(row._id).replace(/^ot-/, "") : row._id,
                          )
                        }
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <NumberedPagination page={tablePage} totalPages={Math.ceil(rows.length / tablePageSize)} onPageChange={setTablePage} />
      {!rows.length && (
        <div className="empty-state">
          <div>
            <Search size={22} />
          </div>
          <b>No records found</b>
          <span>
            Try changing your search or check back after data is added.
          </span>
        </div>
      )}
    </div>
  );
}

function EntryModal({
  page,
  user,
  projects,
  editRecord,
  defaultDate,
  selectedShift = "",
  moduleWorks = [],
  invoiceSettings = null,
  nextInvoiceNumber = "",
  flash,
  onClose,
  onSaved,
}) {
  const projectModules = Array.isArray(projects) ? projects : (projects?.modules || []);
  const availableProjectModules = Array.isArray(projects)
    ? projectModules
    : (projects?.availableModules || projectModules);
  const projectDetails = Array.isArray(projects) ? [] : (projects?.projectDetails || []);
  const dispatchedProjects = Array.isArray(projects) ? [] : (projects?.dispatched || []);
  const [form, setForm] = useState(() =>
    editRecord
      ? {
          ...editRecord,
          status: editRecord.status === "Comp" ? "Complete" : editRecord.status,
        }
      : {
          date: defaultDate || localToday(),
          status: "In hand",
          shift: selectedShift || "",
          dispatched: "NO",
          invoice_number: nextInvoiceNumber,
          currency: "INR",
          ...(page === "accounts" ? DEFAULT_INVOICE_SETTINGS : {}),
        },
  );
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [sharedWarning, setSharedWarning] = useState(false);
  const set = (key, value) =>
    setForm((previous) => ({ ...previous, [key]: value }));
  const special = [
    "Office meeting", "Celebration", "System problem", "Training",
    "Power cut", "Permission", "Late", "Project discussion", "Half day Leave",
  ];
  const models = availableProjectModules.filter((p) => p.project_name === form.project_name);
  const selectedModule = projectModules.find(
    (p) => p.project_name === form.project_name && p.model_no === form.model_no,
  );
  const selectedTracking = moduleWorks.find((row) => row.project_name === form.project_name && row.model_no === form.model_no);
  const availableAccountProjects = projectDetails.filter(
    (project) => !dispatchedProjects.some(
      (name) => String(name).trim().toLowerCase() === String(project.project_name).trim().toLowerCase()
    ) || (editRecord && editRecord.project_name === project.project_name),
  );
  const selectedAccountProject = projectDetails.find(
    (project) => project.project_name === form.project_name,
  );

  useEffect(() => {
    if (page !== "accounts" || editRecord || !form.project_name) return;
    if (selectedAccountProject) {
      setForm((previous) => ({
        ...previous,
        start_date: selectedAccountProject.start_date || "",
        estimated_hours: Number(selectedAccountProject.estimated_hours || 0),
        delivery_schedule: selectedAccountProject.delivery_schedule || "",
        hours_taken: Number(selectedAccountProject.hours_taken || 0),
        hours_difference: Number(selectedAccountProject.hours_difference || 0),
        item_project_name: selectedAccountProject.project_name || "",
        item_description: selectedAccountProject.project_name || "",
        item_quantity: previous.item_quantity || 1,
        item_unit_price: previous.item_unit_price || Number(selectedAccountProject.estimated_hours || 0),
        item_amount: previous.item_amount || Number(selectedAccountProject.estimated_hours || 0),
        subtotal: previous.subtotal || Number(selectedAccountProject.estimated_hours || 0),
      }));
    }
  }, [page, form.project_name, editRecord, projects]);

  useEffect(() => {
    if (page !== "accounts" || !invoiceSettings) return;
    const keys = ["company_name", "company_address_line1", "company_address_line2", "company_city", "company_state", "company_country", "company_postal_code", "bank_name", "bank_ifsc", "bank_swift", "bank_account_number", "bank_account_name"];
    const defaults = { ...DEFAULT_INVOICE_SETTINGS, ...invoiceSettings };
    setForm((previous) => keys.reduce((next, key) => next[key] ? next : { ...next, [key]: defaults[key] || "" }, { ...previous }));
  }, [page, invoiceSettings]);

  useEffect(() => {
    if (editRecord || page === "accounts") return;
    if (selectedModule) set("estimated_time", selectedModule.module_estimated_time);
    else if (special.includes(form.project_name)) set("estimated_time", "00:00");
    else set("estimated_time", "");
  }, [form.project_name, form.model_no]);

  async function submit(e, confirmedShared = false) {
    if (e?.preventDefault) e.preventDefault();
    setBusy(true);
    setError("");
    try {
      let path, body = { ...form };
      if (page === "work") body.confirm_shared_module = confirmedShared;
      if (page === "work" && body.category !== "OT" && !body.shift) {
        setError("Select a shift in Today's Time Balance before adding work.");
        setBusy(false);
        return;
      }
      if (page === "users") path = "/users";
      else if (page === "work" || page === "operator") {
        path = editRecord?.is_ot
          ? `/overtime-requests/${String(editRecord._id).replace(/^ot-/, "")}`
          : "/operator-entries";
      }
      else if (page === "leader") {
        path = "/project-leader-entries";
        body.total_hours = Number(form.total_hours);
      } else if (page === "accounts") {
        path = "/accounts-entries";
        body = { ...form, project_name: form.project_name, dispatched: form.dispatched || "NO" };
      }
      if (editRecord && (page === "operator" || page === "work"))
        await api.put(
          editRecord.is_ot
            ? `/operator-entries/${String(editRecord._id).replace(/^ot-/, "")}`
            : `/operator-entries/${editRecord._id}`,
          body,
        );
      else if (editRecord && page === "users")
        await api.put(`/users/${editRecord._id}`, body);
      else if (editRecord && page === "accounts")
        await api.put(`/accounts-entries/${editRecord._id}`, body);
      else await api.post(path, body);
      onSaved();
    } catch (error) {
      if (page === "work" && error.response?.data?.code === "MODULE_ALREADY_SELECTED") {
        setSharedWarning(true);
        setError("");
      } else setError(error.response?.data?.message || "Unable to save record");
    } finally {
      setBusy(false);
    }
  }
  async function saveInvoiceDefaults() {
    try {
      const keys = ["company_name", "company_address_line1", "company_address_line2", "company_city", "company_state", "company_country", "company_postal_code", "bank_name", "bank_ifsc", "bank_swift", "bank_account_number", "bank_account_name"];
      await api.put("/accounts-invoice-settings", Object.fromEntries(keys.map((key) => [key, form[key] || ""])),);
      flash?.("Company and bank defaults saved.");
    } catch (error) { setError(error.response?.data?.message || "Could not save invoice defaults"); }
  }

  const fields = {
    users: [
      ["emp_id", "Employee ID"], ["name", "Full name"], ["department", "Department"],
      ["role", "Role", "select", ["Admin", "Project Leader", "Employee", "Accounts"]],
      ["designation", "Designation"], ["date_of_birth", "Date of birth", "date"], ["date_of_joining", "Joining date", "date"], ["blood_group", "Blood group"],
      ["monthly_salary", "Monthly salary", "number"],
      ["pan", "PAN number"],
      ["bank_name", "Bank name"], ["account_holder_name", "Account holder name"], ["account_number", "Account number"], ["ifsc_code", "IFSC code"], ["branch_name", "Branch name"],
      ["password", "Password", "password"],
    ],
    operator: [
      ["estimated_time", "Estimated time (from project Excel)", "readonly"],
      ["time_taken", "Time taken (HH:MM)"],
      ["status", "Status", "select", ["In hand", "Complete", "QC", "QA"]],
      ["remarks", "Remarks"],
    ],
    work: [
      ["date", "Date", "date"],
      ["category", "Entry category", "select", ["Normal", "Sharing", "OT"]],
      ["project_name", "Project", "select", [...new Set([...availableProjectModules.map((p) => p.project_name), ...special])]],
      ["model_no", "Model / Module", "select", special.includes(form.project_name) ? ["N/A"] : models.map((p) => p.model_no)],
      ["activity", "Activity", "select", selectedModule?.activities || []],
      ["estimated_time", "Estimated time (from project Excel)", "readonly"],
      ["time_taken", "Time taken (HH:MM)"],
      ["requested_ot_hours", "Requested OT hours (HH:MM)"],
      ["status", "Status", "select", ["In hand", "Complete", "QC", "QA"]],
      ["remarks", "Remarks"],
    ],
    leader: [
      ["project_name", "Project"], ["operator_name", "Employee name"],
      ["date", "Date", "date"], ["total_hours", "Total hours", "number"], ["comments", "Comments"],
    ],
    accounts: [
      ["__section", "Project information"],
      ["project_name", "Project Name", "select", availableAccountProjects.map((p) => p.project_name)],
      ["start_date", "Start Date", "date", null, "readonly"],
      ["estimated_hours", "Estimated Hours", "number", null, "readonly"],
      ["delivery_schedule", "Delivery Schedule", "date"],
      ["dispatched", "Dispatched", "select", ["NO", "YES"]],
      ["hours_taken", "Hours Taken", "number", null, "readonly"],
      ["hours_difference", "Hours Difference", "number", null, "readonly"],
      ["__section", "Company details"],
      ["company_name", "Company Name"], ["company_address_line1", "Address Line 1"], ["company_address_line2", "Address Line 2"],
      ["company_city", "City"], ["company_state", "State"], ["company_country", "Country"], ["company_postal_code", "Postal Code"],
      ["__section", "Invoice details"],
      ["invoice_number", "Invoice Number"], ["invoice_date", "Invoice Date", "date"], ["po_number", "PO Number"],
      ["currency", "Currency", "select", ["INR", "USD", "AED", "EUR"]],
      ["__section", "Bill to"],
      ["bill_to_client_name", "Client Name"], ["bill_to_company_name", "Client Company Name"], ["bill_to_address_line1", "Address Line 1"], ["bill_to_address_line2", "Address Line 2"],
      ["bill_to_city", "City"], ["bill_to_postal_code", "Postal Code"], ["bill_to_country", "Country"],
      ["__section", "For"],
      ["for_recipient_name", "Recipient Name"], ["for_company_name", "Recipient Company Name"], ["for_address_line1", "Address Line 1"], ["for_address_line2", "Address Line 2"],
      ["for_city", "City"], ["for_postal_code", "Postal Code"], ["for_country", "Country"],
      ["__section", "Item details"],
      ["item_description", "Item Description", "text", null, "readonly"], ["item_project_name", "Item Project Name", "text", null, "readonly"], ["item_quantity", "Quantity", "number"], ["item_unit_price", "Unit Price", "number"], ["item_amount", "Amount", "number"], ["subtotal", "Subtotal", "number"],
      ["__section", "Company bank details"],
      ["bank_name", "Bank Name"], ["bank_ifsc", "RTGS / NEFT / IFSC Code"], ["bank_swift", "SWIFT Code"], ["bank_account_number", "Account Number"], ["bank_account_name", "Account Name"],
      ["payment_date", "Payment Date", "date"],
    ],
  }[page] || [];

  useEffect(() => {
    if (page === "work") set("actual_hours", selectedTracking ? `${(Number(selectedTracking.actual_minutes || 0) / 60).toFixed(2)} hours` : "0.00 hours");
  }, [page, selectedTracking?._id, selectedTracking?.actual_minutes]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">WORKSPACE RECORD</span>
            <h3>{editRecord ? (page === "accounts" ? "Edit Accounts Entry" : "Edit work entry") : page === "work" ? "Submit work entry" : page === "accounts" ? "Add Accounts Entry" : `Add ${page}`}</h3>
            <p>{page === "accounts" ? "Project details and working hours are loaded automatically from project and employee records." : "Enter the details below. Required fields are marked by the browser."}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="form-grid">
          {fields.filter(([key]) => page !== "work" || (key !== "time_taken" && key !== "requested_ot_hours") || (form.category === "OT" ? key === "requested_ot_hours" : key === "time_taken")).map(([key, label, type = "text", options, access]) => key.startsWith("__section") ? (
            <div className="form-section-title" key={key + label}>{label}</div>
          ) : (
            <label key={key}>
              {label}
              {type === "select" ? (
                <select
                  required={["role", "project_name", "status"].includes(key) || (page === "work" && key === "shift") || (page === "accounts" && ["invoice_date", "currency"].includes(key))}
                  disabled={page === "accounts" && editRecord && key === "project_name"}
                  value={form[key] || ""}
                  onChange={(e) => set(key, e.target.value)}
                >
                  <option value="">Select…</option>
                  {options?.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              ) : (
                <input
                  required={["emp_id", "name", "role", "project_name", "model_no"].includes(key) || (page === "work" && ((form.category === "OT" && key === "requested_ot_hours") || (form.category !== "OT" && key === "time_taken"))) || (key === "password" && !editRecord) || (page === "accounts" && ["item_description", "item_amount"].includes(key))}
                  readOnly={type === "readonly" || access === "readonly" || (key === "date" && page === "work")}
                  className={type === "readonly" || access === "readonly" ? "readonly-field" : ""}
                  type={["date", "number", "password"].includes(type) ? type : "text"}
                  min={type === "number" ? "0" : undefined}
                  step={type === "number" ? "0.01" : undefined}
                  pattern={key === "time_taken" ? "[0-9]{1,3}:[0-5][0-9]" : undefined}
                  value={form[key] ?? ""}
                  onChange={(e) => set(key, e.target.value)}
                  placeholder={type === "readonly" || access === "readonly" ? "Auto calculated" : label}
                />
              )}
            </label>
          ))}
        </div>
        {page === "accounts" && !editRecord && !form.project_name && (
          <p className="empty-mini">Select a project to load its original Excel details and total employee time.</p>
        )}
        {error && <p className="error">{error}</p>}
        {sharedWarning && <div className="notice"><span>This module is already selected by another employee. Do you want to continue?</span><button type="button" className="secondary" onClick={()=>setSharedWarning(false)}>Cancel</button><button type="button" className="primary" onClick={()=>{setSharedWarning(false);submit(null,true);}}>Continue</button></div>}
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          {page === "accounts" && <button type="button" className="secondary" onClick={saveInvoiceDefaults}>Save company/bank defaults</button>}
          <button className="primary" disabled={busy || (page === "accounts" && !form.project_name)}>{busy ? "Saving…" : editRecord ? "Update record" : "Save record"}</button>
        </div>
      </form>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
