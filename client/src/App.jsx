import { useState, useEffect, useCallback, useRef, useReducer } from "react";
import CharliView from "./charli/CharliView.jsx";
import { returnNotice } from "./charli/google.mjs";
import { endKeptSession } from "./charli/keep.mjs";
import { localDateOf } from "./charli/session.mjs";
import { DEFAULT_VIEW, navGroups, viewFor } from "./nav.mjs";
import { gridCols, IPHONE_TYPING_CSS } from "./layout.mjs";
import { useIsPhone } from "./useIsPhone.js";
import { onScreenOf, prepareScreenFor } from "./charlieNav.mjs";
import { DOCK_WIDTH } from "./homeLayout.mjs";
import { useHomeLayout } from "./useHomeLayout.js";
import { OVERVIEW_COPY, opportunityCount, ratesHeading, tileFigureSize } from "./overview.mjs";
import { loadCalls } from "./calls.mjs";
import { feedbackCanSend, FEEDBACK_THANKS, FEEDBACK_MAX } from "./feedback.mjs";
import ProfileView from "./profile/ProfileView.jsx";
import { resyncPush, forgetDevice } from "./push/push.mjs";
import { OPEN_URL, openedFromNotification, withoutOpenMark, isOpenMessage } from "./push/open.mjs";
import { emailChangedNotice, loadProfile, profileCheckDue, profileLanding, nextProfilePrompt, stillNeededLine, PROFILE_WELCOME } from "./profile/profile.mjs";
import { resetTokenFrom, newPasswordProblem, forgotSentText, linkCheckOutcome, prefillEmail, PASSWORD_CHANGED_NOTICE } from "./auth/reset.mjs";
import { signupTokenFrom, inviteTokenFrom, signupSentText, signupCheckOutcome, inviteCheckOutcome, finishSignupProblem, browserTimeZone, registerBody } from "./auth/signup.mjs";
import ImportView from "./import/ImportView.jsx";
import {
  gateScreen, bannerText, billingLines, registerExtras, removeConfirmText, testerPriceLine, createGateWatch, stillFinishing, overviewChip,
  publicFlags, SPEC_LINE, RETURNING_LINE, LO_LOCKED_LINE, FREE_ENDED_HEADING, legalPageFor,
} from "./billing/billing.mjs";
import * as termsDoc from "./legal/terms.mjs";
import * as privacyDoc from "./legal/privacy.mjs";
import { analyze, pmiNote } from "./refiAnalysis.mjs";
import { targetStatusLine, closestToTarget, isAtTarget, targetToSave, ratesMayMoveTargets, replaceClient } from "./targets.mjs";
import { FACE } from "./charli/face.mjs";
import { PROGRAM_OPTIONS, OCCUPANCY_OPTIONS, badgeFor, balanceLine, valueLine, creditScoreForPost, creditScoreText, showsPmiBox, withGovGuard, govRefiNote } from "./upgrades.mjs";
import { equityAt, monthsToSubEightyLTV, pricedToday } from "./equity.mjs";
import {
  WINDOW_DAYS, MAX_CHILDREN, CONTACT_OPTIONS, MONTH_NAMES, EMPTY_CHILD, occasionsFor, upcomingDates, occasionText, localToday, dayLabel, awayLabel,
  personalRows, personalToForm, formToPersonal, daysInMonth,
} from "./personal.mjs";
import CalculatorsView from "./CalculatorsView.jsx";
import { prefillFrom } from "./calculatorsPage.mjs";
import { COMPOSE_LINKS, isEmailed, emailRequest, sentRequest, refusalLine, safeComposeLinks } from "./emails.mjs";

// ---------------------------------------------------------------------------
// Loan helpers
// ---------------------------------------------------------------------------
const LOAN_LABELS = { "30yr_fixed": "30-Yr Fixed", "15yr_fixed": "15-Yr Fixed", "5_1_arm": "5/1 ARM" };

// Refi pricing (calcPayment, LLPA, closing costs, analyze) lives in refiAnalysis.mjs.

const $c = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
const $r = (n) => `${(+n).toFixed(2)}%`;

// ---------------------------------------------------------------------------
// Design tokens
// ---------------------------------------------------------------------------
const C = {
  bg: "#15294f", surface: "#1d3359", surfaceHi: "#243c66",
  border: "#324c77", text: "#dce9f5", muted: "#7496b6", mutedHi: "#a6c2db",
  amber: "#f59e0b", amberBg: "#1a1200",
  green: "#22c55e", greenBg: "#041a0e",
  red: "#f87171", redBg: "#200b0b",
  blue: "#60a5fa", purple: "#a78bfa",
};

// Phone-only style additions: the desktop style object is untouched, a phone adds to it.
const ph = (isPhone, extra) => (isPhone ? extra : null);
const card = { background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "1.5rem" };
const mono = { fontFamily: "'JetBrains Mono', monospace" };
const TOP_BAR = 52;   // the header bar's height (px); Home's docked Charlie column sits right under it
const inputStyle = { background: C.surfaceHi, border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 14px", color: C.text, fontFamily: "inherit", fontSize: 14, width: "100%", outline: "none", boxSizing: "border-box" };
const btnPrimary = { background: C.amber, color: "#000", border: "none", borderRadius: 8, padding: "11px 24px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit" };
const btnGhost = { background: "transparent", color: C.muted, border: `1px solid ${C.border}`, borderRadius: 8, padding: "11px 20px", fontSize: 14, cursor: "pointer", fontFamily: "inherit" };
const btnDanger = { background: C.redBg, color: C.red, border: `1px solid #4a1414`, borderRadius: 8, padding: "11px 20px", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };

// ---------------------------------------------------------------------------
// Micro components
// ---------------------------------------------------------------------------
const Icon = ({ name, size = 18, color = "currentColor" }) => {
  const paths = {
    dashboard: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
    users:     "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
    trending:  "M23 6l-9.5 9.5-5-5L1 18M17 6h6v6",
    calculator: "M4 2h16v20H4zM8 6h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 19h2M12 19h2M16 15v4",
    plus:      "M12 5v14M5 12h14",
    refresh:   "M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
    arrow:     "M19 12H5M12 5l-7 7 7 7",
    check:     "M20 6L9 17l-5-5",
    phone:     "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.07 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 8.96a16 16 0 0 0 6.12 6.13l1.32-1.32a2 2 0 0 1 2.11-.45c.9.364 1.84.6 2.8.7A2 2 0 0 1 22 16.92z",
    mail:      "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6",
    alert:     "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01",
    star:      "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2",
    edit:      "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
    trash:     "M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6",
    search:    "M21 21l-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z",
    x:         "M18 6L6 18M6 6l12 12",
    bell:      "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0",
    upload:    "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12",
    logout:    "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
    mic:       "M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8",
    card:      "M3 5h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM1 10h22",
    user:      "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
};

const PriorityBadge = ({ priority, good }) => {
  if (!good) return <span style={{ color: C.muted, fontSize: 12, fontWeight: 600 }}>Monitoring</span>;
  const cfg = priority === "high"
    ? { bg: C.redBg, color: C.red, label: "🔥 High Priority" }
    : { bg: C.amberBg, color: C.amber, label: "⚡ Refi Ready" };
  return <span style={{ background: cfg.bg, color: cfg.color, borderRadius: 6, padding: "3px 10px", fontSize: 12, fontWeight: 700 }}>{cfg.label}</span>;
};

const TreasurySparkline = ({ history }) => {
  if (!history || history.length < 2) return null;
  const vals = history.map(h => h.value);
  const min = Math.min(...vals), max = Math.max(...vals);
  const range = max - min || 0.01;
  const W = 140, H = 40;
  const points = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * W;
    const y = H - ((v - min) / range) * (H - 4) - 2;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width={W} height={H} style={{ display: "block" }}>
      <polyline points={points} fill="none" stroke={C.purple} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
};

const TreasuryWidget = ({ treasury }) => {
  const isPhone = useIsPhone();
  if (!treasury) return null;
  const { current, previous, history } = treasury;
  const delta = current && previous ? (current.value - previous.value) : null;
  const isUp = delta > 0, isDown = delta < 0;
  const deltaColor = isUp ? C.red : isDown ? C.green : C.muted;
  const deltaLabel = delta !== null ? `${isUp ? "▲" : "▼"} ${Math.abs(delta).toFixed(2)}` : "";
  return (
    <div style={{ ...card, background: "#0d0a1f", borderColor: "#2a1f4a", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem", ...ph(isPhone, { flexWrap: "wrap", gap: "1rem" }) }}>
      <div>
        <div style={{ color: C.purple, fontSize: 11, fontWeight: 700, letterSpacing: "0.5px", textTransform: "uppercase", marginBottom: 6 }}>📈 10-Year Treasury Yield</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
          <span style={{ ...mono, fontSize: 32, fontWeight: 700, color: C.purple }}>{current ? `${current.value.toFixed(2)}%` : "—"}</span>
          {deltaLabel && <span style={{ ...mono, fontSize: 14, fontWeight: 600, color: deltaColor }}>{deltaLabel}</span>}
        </div>
        <div style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>{current?.date} · Federal Reserve (FRED)</div>
      </div>
      <div style={{ textAlign: isPhone ? "left" : "right" }}>
        <div style={{ color: C.muted, fontSize: 11, marginBottom: 8 }}>30-day trend</div>
        <TreasurySparkline history={history} />
        <div style={{ color: C.muted, fontSize: 11, marginTop: 6 }}>Mortgage rates follow the 10-yr</div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Notification Bell
// ---------------------------------------------------------------------------
const NotificationBell = () => {
  const isPhone = useIsPhone();
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const dropRef = useRef(null);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications/unread-count");
      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.count || 0);
      }
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
    const iv = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(iv);
  }, [fetchUnreadCount]);

  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const openBell = async () => {
    setOpen(prev => !prev);
    if (!open) {
      setLoadingNotifs(true);
      try {
        const res = await fetch("/api/notifications");
        if (res.ok) {
          const data = await res.json();
          setNotifications(Array.isArray(data.notifications) ? data.notifications.slice(0, 10) : []);
        }
      } catch { /* silent */ } finally {
        setLoadingNotifs(false);
      }
    }
  };

  const markAllRead = async () => {
    try {
      await fetch("/api/notifications/read-all", { method: "POST" });
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch { /* silent */ }
  };

  const timeAgo = (ts) => {
    if (!ts) return "";
    const diff = Date.now() - new Date(ts).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  };

  return (
    <div ref={dropRef} style={{ position: "relative" }}>
      <button
        onClick={openBell}
        style={{ position: "relative", background: "transparent", border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", cursor: "pointer", color: C.mutedHi, display: "flex", alignItems: "center" }}
      >
        <Icon name="bell" size={18} color={C.mutedHi} />
        {unreadCount > 0 && (
          <span style={{ position: "absolute", top: -5, right: -5, background: C.red, color: "#fff", borderRadius: "50%", width: 18, height: 18, fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", width: isPhone ? "calc(100vw - 32px)" : 360, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, boxShadow: "0 8px 32px rgba(0,0,0,0.5)", zIndex: 1000 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: `1px solid ${C.border}` }}>
            <span style={{ fontWeight: 700, fontSize: 14, color: C.text }}>Notifications</span>
            {unreadCount > 0 && (
              <button onClick={markAllRead} style={{ background: "none", border: "none", color: C.amber, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
                Mark all read
              </button>
            )}
          </div>
          <div style={{ maxHeight: 360, overflowY: "auto" }}>
            {loadingNotifs ? (
              <div style={{ padding: "2rem", textAlign: "center", color: C.muted, fontSize: 13 }}>Loading…</div>
            ) : notifications.length === 0 ? (
              <div style={{ padding: "2rem", textAlign: "center", color: C.muted, fontSize: 13 }}>No notifications yet</div>
            ) : notifications.map((n, i) => (
              <div key={n.id || i} style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}`, background: n.read ? "transparent" : `${C.surfaceHi}` }}>
                {!n.read && <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: C.amber, marginRight: 8, verticalAlign: "middle" }} />}
                <div style={{ color: C.text, fontSize: 13, marginBottom: 3 }}>{n.message || n.body || "New notification"}</div>
                <div style={{ color: C.muted, fontSize: 11 }}>{timeAgo(n.createdAt || n.created_at)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------
const RefiRadarLogo = ({ compact }) => (
  <div style={compact ? { width: 88, flexShrink: 0 } : { marginBottom: "1.5rem" }}>
    <svg width="204" height="96" viewBox="0 0 680 320" xmlns="http://www.w3.org/2000/svg" style={{ display: "block", width: "100%" }}>
      <rect x="0" y="0" width="680" height="320" rx="12" fill="#15294f"/>
      <g transform="translate(340, 155)">
        <circle cx="0" cy="0" r="148" fill="none" stroke="#4a7a9b" strokeWidth="1.2" opacity="0.35"/>
        <circle cx="0" cy="0" r="120" fill="none" stroke="#4a7a9b" strokeWidth="1.2" opacity="0.45"/>
        <circle cx="0" cy="0" r="90"  fill="none" stroke="#5a8aab" strokeWidth="1.5" opacity="0.55"/>
        <circle cx="0" cy="0" r="62"  fill="none" stroke="#6a9abb" strokeWidth="1.5" opacity="0.65"/>
        <circle cx="0" cy="0" r="36"  fill="none" stroke="#7aaacb" strokeWidth="2"   opacity="0.75"/>
        <line x1="-148" y1="0" x2="148" y2="0" stroke="#4a7a9b" strokeWidth="0.75" opacity="0.4"/>
        <line x1="0" y1="-148" x2="0" y2="148" stroke="#4a7a9b" strokeWidth="0.75" opacity="0.4"/>
        <line x1="-105" y1="-105" x2="105" y2="105" stroke="#4a7a9b" strokeWidth="0.4" opacity="0.2"/>
        <line x1="105" y1="-105" x2="-105" y2="105" stroke="#4a7a9b" strokeWidth="0.4" opacity="0.2"/>
        <line x1="0" y1="0" x2="126" y2="-75" stroke="#8aafc9" strokeWidth="1.5" opacity="0.7"/>
        <path d="M0 0 L126 -75 A148 148 0 0 0 80 -124 Z" fill="#8aafc9" opacity="0.04"/>
        <circle cx="100" cy="-58" r="6"  fill="#8aafc9" opacity="0.85"/>
        <circle cx="100" cy="-58" r="11" fill="none" stroke="#8aafc9" strokeWidth="1" opacity="0.3"/>
        <circle cx="54"  cy="34"  r="4.5" fill="#8aafc9" opacity="0.55"/>
        <circle cx="-70" cy="-44" r="3.5" fill="#8aafc9" opacity="0.4"/>
        <circle cx="-30" cy="80"  r="3"   fill="#8aafc9" opacity="0.3"/>
        <circle cx="0"   cy="0"   r="4"   fill="#8aafc9" opacity="0.8"/>
        <circle cx="0"   cy="0"   r="8"   fill="none" stroke="#8aafc9" strokeWidth="1" opacity="0.3"/>
      </g>
      <text x="340" y="140" textAnchor="middle" fontFamily="Georgia, serif" fontSize="56" fontWeight="700" fill="#fbbf24" letterSpacing="-1" paintOrder="stroke" stroke="#15294f" strokeWidth="8" strokeLinejoin="round">Broker Radar&#8482;</text>
      <line x1="80"  y1="162" x2="205" y2="162" stroke="#193048" strokeWidth="0.75"/>
      <line x1="475" y1="162" x2="600" y2="162" stroke="#193048" strokeWidth="0.75"/>
      <text x="340" y="182" textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fontWeight="700" fill="#e6f0fa" letterSpacing="3.5" paintOrder="stroke" stroke="#15294f" strokeWidth="5" strokeLinejoin="round">BROKER INTELLIGENCE PLATFORM</text>
      <text x="340" y="214" textAnchor="middle" fontFamily="sans-serif" fontSize="14" fontWeight="700" fill="#b8cfe3" letterSpacing="2" paintOrder="stroke" stroke="#15294f" strokeWidth="4" strokeLinejoin="round">A PRODUCT OF IGNITE BUSINESS SOLUTIONS</text>
    </svg>
  </div>
);

const Sidebar = ({ view, setView, refiCount, user, onLogout, billingOn, feedbackOn, isPhone, drawerOpen }) => {
  const { main: nav, broker: brokerNav, bottom: bottomNav } = navGroups(user?.role, { billing: billingOn });
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const isBrokerActive = (id) => {
    if (id === "team") return view === "team" || view === "lo-portal";
    return view === id;
  };

  const initials = user ? `${(user.firstName || "?")[0]}${(user.lastName || "")[0] || ""}`.toUpperCase() : "??";
  const shortName = user ? (user.lastName ? `${user.firstName} ${user.lastName[0]}.` : user.firstName) : "";

  return (
    <aside
      aria-hidden={isPhone && !drawerOpen ? true : undefined}
      data-testid="sidebar"
      style={{ width: 220, minHeight: "100vh", background: C.bg, borderRight: `1px solid ${C.border}`, padding: "1.5rem 1rem", display: "flex", flexDirection: "column", flexShrink: 0,
        ...ph(isPhone, { position: "fixed", top: 0, bottom: 0, left: drawerOpen ? 0 : -320, zIndex: 200, width: "min(80vw, 280px)", minHeight: 0, overflowY: "auto", visibility: drawerOpen ? "visible" : "hidden", transition: "left 0.2s ease, visibility 0.2s" }) }}>
      <RefiRadarLogo />
      {nav.map(({ id, label, icon }) => {
        const active = view === id || (view === "client-detail" && id === "clients") || (view === "edit" && id === "clients");
        return (
          <button key={id} onClick={() => setView(id)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 9, background: active ? C.surfaceHi : "transparent", color: active ? C.text : C.muted, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: active ? 600 : 400, marginBottom: 4, width: "100%", textAlign: "left" }}>
            <Icon name={icon} size={16} color={active ? C.amber : C.muted} />
            {label}
            {id === "clients" && refiCount > 0 && (
              <span style={{ marginLeft: "auto", background: C.red, color: "#fff", borderRadius: 10, padding: "1px 7px", fontSize: 11, fontWeight: 700 }}>{refiCount}</span>
            )}
          </button>
        );
      })}

      {brokerNav.length > 0 && (
        <>
          <div style={{ borderTop: `1px solid ${C.border}`, margin: "8px 0" }} />
          {brokerNav.map(({ id, label, icon }) => {
            const active = isBrokerActive(id);
            return (
              <button key={id} onClick={() => setView(id)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 9, background: active ? C.surfaceHi : "transparent", color: active ? C.text : C.muted, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: active ? 600 : 400, marginBottom: 4, width: "100%", textAlign: "left" }}>
                <Icon name={icon} size={16} color={active ? C.amber : C.muted} />
                {label}
              </button>
            );
          })}
        </>
      )}

      <div style={{ marginTop: "auto" }}>
        {feedbackOpen && feedbackOn && (
          <div style={isPhone ? { position: "fixed", left: 16, bottom: 16, width: "calc(100vw - 32px)", zIndex: 60 } : { position: "fixed", left: 236, bottom: 20, width: 340, maxWidth: "calc(100vw - 252px)", zIndex: 60 }}>
            <FeedbackPanel page={view} onClose={() => setFeedbackOpen(false)} />
          </div>
        )}
        {bottomNav.map(({ id, label, icon }) => {
          const active = view === id;
          return (
            <button key={id} onClick={() => setView(id)} data-testid={`nav-${id}`} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 9, background: active ? C.surfaceHi : "transparent", color: active ? C.text : C.muted, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: active ? 600 : 400, marginBottom: 4, width: "100%", textAlign: "left" }}>
              <Icon name={icon} size={16} color={active ? C.amber : C.muted} />
              {label}
            </button>
          );
        })}
        {user && feedbackOn && (
          <button onClick={() => setFeedbackOpen((open) => !open)} data-testid="nav-feedback" style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 9, background: feedbackOpen ? C.surfaceHi : "transparent", color: feedbackOpen ? C.text : C.muted, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: feedbackOpen ? 600 : 400, marginBottom: 4, width: "100%", textAlign: "left" }}>
            <Icon name="edit" size={16} color={feedbackOpen ? C.amber : C.muted} />
            Send feedback
          </button>
        )}
        {user && (
          <div style={{ padding: "10px 8px", borderTop: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <button onClick={() => setView("profile")} title="Your profile" aria-label={`Your profile, ${shortName}, ${user.role}`} data-testid="sidebar-profile" style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0, margin: "-4px 0 -4px -4px", padding: 4, borderRadius: 9, background: view === "profile" ? C.surfaceHi : "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left", color: "inherit" }}>
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: C.amber, color: "#000", fontWeight: 700, fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{initials}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: C.text, fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{shortName}</div>
                <div style={{ color: C.muted, fontSize: 11, textTransform: "capitalize" }}>{user.role}</div>
              </div>
            </button>
            <button onClick={onLogout} title="Sign out" style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, padding: 4, display: "flex", alignItems: "center" }}>
              <Icon name="logout" size={15} color={C.muted} />
            </button>
          </div>
        )}
        <div style={{ padding: "0.5rem", borderTop: `1px solid ${C.border}` }}>
          <div style={{ color: C.muted, fontSize: 11, textAlign: "center" }}>© 2026 Broker Radar</div>
        </div>
      </div>
    </aside>
  );
};

// The line after the emailed confirm link (/?emailChanged=1 or =0). The person may not be signed in when they land here, so it is
// drawn over the sign-in page too.
const NoticeBanner = ({ notice, onClose }) => notice && (
  <div role="status" data-testid="email-changed-notice" style={{ position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 100, width: "max-content", maxWidth: "calc(100vw - 32px)", display: "flex", alignItems: "flex-start", gap: 12, background: notice.bad ? C.redBg : C.greenBg, border: `1px solid ${notice.bad ? C.red : C.green}`, color: notice.bad ? C.red : C.green, borderRadius: 10, padding: "10px 14px", fontSize: 13.5, lineHeight: 1.45 }}>
    <span>{notice.text}{notice.sub && <span style={{ display: "block", marginTop: 4 }}>{notice.sub}</span>}</span>
    {notice.action && <button onClick={notice.action.onClick} style={{ background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 700, padding: 0, flexShrink: 0 }}>{notice.action.label}</button>}
    <button onClick={onClose} aria-label="Dismiss" style={{ background: "none", border: "none", cursor: "pointer", padding: 2, display: "flex", flexShrink: 0 }}>
      <Icon name="x" size={14} color={notice.bad ? C.red : C.green} />
    </button>
  </div>
);

// Profile first (round 2, item 2): at the top of the Profile page when the sign-in found the profile incomplete. It names what is still
// needed and goes as soon as nothing is; "Skip for now" goes Home for the rest of this page visit. DRAFT wording for Bill.
const ProfilePrompt = ({ missing, onSkip }) => (
  <div role="status" data-testid="profile-prompt" style={{ ...card, padding: "1.1rem", maxWidth: 720, marginBottom: "1.25rem" }}>
    <div style={{ fontSize: 14, fontWeight: 600, color: C.text, lineHeight: 1.5 }}>{PROFILE_WELCOME}</div>
    <div style={{ fontSize: 13, color: C.mutedHi, lineHeight: 1.5, marginTop: 4 }}>{stillNeededLine(missing)}</div>
    <button onClick={onSkip} data-testid="profile-prompt-skip" style={{ background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 700, padding: 0, marginTop: 10 }}>Skip for now</button>
  </div>
);

// ---------------------------------------------------------------------------
// Auth pages
// ---------------------------------------------------------------------------
const AuthCard = ({ children }) => {
  const isPhone = useIsPhone();
  return (
  <div style={{ minHeight: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: isPhone ? "1rem" : "2rem" }}>
    <div style={{ width: "100%", maxWidth: 440 }}>
      <div style={{ marginBottom: "2rem", textAlign: "center" }}>
        <RefiRadarLogo />
      </div>
      <div style={{ ...card }}>
        {children}
      </div>
    </div>
  </div>
  );
};

const AuthField = ({ label, type = "text", value, onChange, placeholder, disabled, readOnly }) => (
  <div style={{ marginBottom: "1rem" }}>
    <label style={{ display: "block", fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</label>
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
      readOnly={readOnly}
      style={{ ...inputStyle, opacity: (disabled || readOnly) ? 0.6 : 1, cursor: readOnly ? "default" : "text" }}
    />
  </div>
);

const PRICE_LINE = "14 days free, then $99 a month, plus $49 for each additional user. Cancel anytime.";

// The sign-up price line, shown above the fields only when billing is on.
const PriceLine = () => (
  <div style={{ fontSize: 11, color: C.muted, marginBottom: "1rem" }}>{PRICE_LINE}</div>
);

// "I agree to the Terms of Service and Privacy Policy": a plain checkbox; the two names open the documents in a new tab.
const TermsTick = ({ checked, onChange, disabled }) => (
  <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 13, color: C.mutedHi, marginBottom: "1rem", cursor: "pointer" }}>
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} disabled={disabled} style={{ marginTop: 3, accentColor: C.amber }} />
    <span>
      I agree to the{" "}
      <a href="/terms" target="_blank" rel="noopener noreferrer" style={{ color: C.amber }}>Terms of Service</a>
      {" "}and{" "}
      <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: C.amber }}>Privacy Policy</a>
    </span>
  </label>
);

// The Terms of Service or Privacy Policy, for /terms and /privacy: open to anyone, signed in or not, and only while billing is on
// (legalPageFor; with billing off those paths are the normal app).
const LegalPage = ({ doc, title }) => {
  const isPhone = useIsPhone();
  const back = () => { if (window.history.length > 1) window.history.back(); else window.location.assign("/"); };
  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", padding: isPhone ? "1rem" : "2rem" }}>
      <div style={{ width: "100%", maxWidth: 720 }}>
        <div style={{ marginBottom: "2rem", textAlign: "center" }}>
          <RefiRadarLogo />
        </div>
        <div style={{ ...card }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, marginBottom: 4 }}>{title}</h1>
          <div style={{ fontSize: 12, color: C.muted, marginBottom: "1.5rem" }}>Version {doc.VERSION}</div>
          {doc.SECTIONS.map(sec => (
            <div key={sec.heading} style={{ marginBottom: "1.25rem" }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 8 }}>{sec.heading}</h2>
              {sec.paragraphs.map((para, i) => (
                <p key={i} style={{ fontSize: 13, color: C.mutedHi, lineHeight: 1.6, marginBottom: 8 }}>{para}</p>
              ))}
            </div>
          ))}
          <button onClick={back} style={{ background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>Back</button>
        </div>
      </div>
    </div>
  );
};

const LoginPage =({ onLogin, goRegister, goForgot }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || data.error || "Invalid credentials"); return; }
      onLogin(data.user);
    } catch {
      setError("Network error — please try again");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, marginBottom: "1.5rem", textAlign: "center" }}>Sign In</h2>
      {error && (
        <div style={{ background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "10px 14px", color: C.red, fontSize: 13, marginBottom: "1rem", display: "flex", gap: 8, alignItems: "center" }}>
          <Icon name="alert" size={14} color={C.red} /> {error}
        </div>
      )}
      <form onSubmit={submit}>
        <AuthField label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" disabled={loading} />
        <AuthField label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" disabled={loading} />
        {/* type="button": this sits inside the form, and a plain button would submit it. The email typed so far goes along, so the next page has it filled in. */}
        <div style={{ textAlign: "right", marginTop: -8 }}>
          <button type="button" onClick={() => goForgot(email)} disabled={loading} style={{ background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 12 }}>
            Forgot password?
          </button>
        </div>
        <button type="submit" disabled={loading} style={{ ...btnPrimary, width: "100%", marginTop: 8, opacity: loading ? 0.6 : 1 }}>
          {loading ? "Signing in…" : "Sign In"}
        </button>
      </form>
      <div style={{ textAlign: "center", marginTop: "1.25rem", fontSize: 13, color: C.muted }}>
        Don't have an account?{" "}
        <button onClick={goRegister} style={{ background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>
          Register your brokerage
        </button>
      </div>
    </AuthCard>
  );
};

const RegisterPage = ({ goLogin, enabled }) => {
  const isPhone = useIsPhone();
  const extras = registerExtras(enabled);
  const [terms, setTerms] = useState(false);
  const [testerCode, setTesterCode] = useState("");
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", orgName: "" });
  const [sentTo, setSentTo] = useState(null);   // set once the server took the request: nothing is signed in until the emailed link is opened
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registerBody(form, { billing: extras.showTerms, terms, testerCode, timeZone: browserTimeZone() })),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || data.error || "Registration failed"); return; }
      setSentTo(form.email.trim());
    } catch {
      setError("Network error — please try again");
    } finally {
      setLoading(false);
    }
  };

  if (sentTo !== null) {
    return (
      <AuthCard>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, marginBottom: "1.5rem", textAlign: "center" }}>Check your email</h2>
        <div role="status" style={{ color: C.text, fontSize: 14, lineHeight: 1.6 }}>{signupSentText(sentTo)}</div>
        <div style={{ textAlign: "center", marginTop: "1.25rem", fontSize: 13, color: C.muted }}>
          <button onClick={goLogin} style={{ background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>
            Back to sign in
          </button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, marginBottom: "1.5rem", textAlign: "center" }}>Start Your Free Trial</h2>
      {error && (
        <div style={{ background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "10px 14px", color: C.red, fontSize: 13, marginBottom: "1rem", display: "flex", gap: 8, alignItems: "center" }}>
          <Icon name="alert" size={14} color={C.red} /> {error}
        </div>
      )}
      {extras.showPrice && <PriceLine />}
      <form onSubmit={submit}>
        <div style={{ display: "grid", gridTemplateColumns: gridCols(2, isPhone), gap: "0 1rem" }}>
          <AuthField label="First Name" value={form.firstName} onChange={e => set("firstName", e.target.value)} placeholder="Jane" disabled={loading} />
          <AuthField label="Last Name" value={form.lastName} onChange={e => set("lastName", e.target.value)} placeholder="Smith" disabled={loading} />
        </div>
        <AuthField label="Email" type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="you@yourbrokerage.com" disabled={loading} />
        <AuthField label="Password" type="password" value={form.password} onChange={e => set("password", e.target.value)} placeholder="Choose a strong password" disabled={loading} />
        <AuthField label="Brokerage Name" value={form.orgName} onChange={e => set("orgName", e.target.value)} placeholder="Premier Mortgage Group" disabled={loading} />
        <div style={{ fontSize: 11, color: C.muted, marginBottom: "1rem" }}>Your company name — e.g. Premier Mortgage Group</div>
        {extras.showTesterCode && <AuthField label="Tester code (optional)" value={testerCode} onChange={e => setTesterCode(e.target.value)} disabled={loading} />}
        {extras.showTerms && <TermsTick checked={terms} onChange={setTerms} disabled={loading} />}
        <button type="submit" disabled={loading} style={{ ...btnPrimary, width: "100%", opacity: loading ? 0.6 : 1 }}>
          {loading ? "Sending…" : "Start 14-Day Free Trial"}
        </button>
      </form>
      <div style={{ textAlign: "center", marginTop: "1.25rem", fontSize: 13, color: C.muted }}>
        Already have an account?{" "}
        <button onClick={goLogin} style={{ background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>
          Sign in
        </button>
      </div>
    </AuthCard>
  );
};

const AcceptInvitePage = ({ token, onLogin, enabled }) => {
  const extras = registerExtras(enabled);
  const [terms, setTerms] = useState(false);
  const [inviteInfo, setInviteInfo] = useState(null);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [inviteError, setInviteError] = useState("");
  const [canRetry, setCanRetry] = useState(false);   // the CHECK failed (network, host), not the invitation: asking again can work
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // The token is held in App's state (the address was cleaned at once), so "Try again" can run the same check again with it.
  const checkInvite = useCallback(async () => {
    setLoadingInfo(true);
    setInviteError("");
    setCanRetry(false);
    try {
      const res = await fetch("/api/auth/invite/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      let data = null;
      try { data = await res.json(); } catch { /* no body */ }
      const outcome = inviteCheckOutcome(res.status, data);
      if (outcome.kind === "ok") { setInviteInfo(outcome.info); return; }
      setInviteError(outcome.text);
      setCanRetry(outcome.kind === "retry");
    } catch {
      setInviteError("Network error — please try again");
      setCanRetry(true);
    } finally {
      setLoadingInfo(false);
    }
  }, [token]);

  useEffect(() => { checkInvite(); }, [checkInvite]);

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) { setSubmitError("Passwords do not match"); return; }
    if (password.length < 8) { setSubmitError("Password must be at least 8 characters"); return; }
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/auth/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(extras.showTerms ? { token, password, acceptTerms: terms } : { token, password }),
      });
      const data = await res.json();
      if (res.status === 410) { setInviteError(data.error || "This invitation has expired or was already used."); setCanRetry(false); return; }   // used or replaced since the page opened
      if (!res.ok) { setSubmitError(data.message || data.error || "Failed to accept invite"); return; }
      window.history.replaceState({}, "", "/");
      onLogin(data.user);
    } catch {
      setSubmitError("Network error — please try again");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInfo) {
    return (
      <AuthCard>
        <div style={{ textAlign: "center", color: C.muted, padding: "2rem" }}>Loading invite details…</div>
      </AuthCard>
    );
  }

  if (inviteError) {
    return (
      <AuthCard>
        <div style={{ background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "1rem", color: C.red, textAlign: "center" }}>
          <Icon name="alert" size={16} color={C.red} />
          <div style={{ marginTop: 8 }}>{inviteError}</div>
        </div>
        {canRetry && <button onClick={checkInvite} style={{ ...btnPrimary, width: "100%", marginTop: "1.25rem" }}>Try again</button>}
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
        <div style={{ color: C.amber, fontSize: 13, fontWeight: 600, marginBottom: 8 }}>You've been invited to join</div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: C.text }}>{inviteInfo?.orgName}</h2>
      </div>
      <div style={{ background: C.surfaceHi, border: `1px solid ${C.border}`, borderRadius: 8, padding: "12px 16px", marginBottom: "1.25rem" }}>
        <div style={{ fontSize: 12, color: C.muted, marginBottom: 4 }}>Name</div>
        <div style={{ color: C.text, fontWeight: 600 }}>{inviteInfo?.firstName} {inviteInfo?.lastName}</div>
        <div style={{ fontSize: 12, color: C.muted, marginTop: 8, marginBottom: 4 }}>Email</div>
        <div style={{ color: C.text }}>{inviteInfo?.email}</div>
      </div>
      {submitError && (
        <div style={{ background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "10px 14px", color: C.red, fontSize: 13, marginBottom: "1rem" }}>
          {submitError}
        </div>
      )}
      <form onSubmit={submit}>
        <AuthField label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Choose a strong password" disabled={submitting} />
        <AuthField label="Confirm Password" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Repeat password" disabled={submitting} />
        {extras.showTerms && <TermsTick checked={terms} onChange={setTerms} disabled={submitting} />}
        <button type="submit" disabled={submitting} style={{ ...btnPrimary, width: "100%", opacity: submitting ? 0.6 : 1 }}>
          {submitting ? "Joining…" : "Set Password & Join"}
        </button>
      </form>
    </AuthCard>
  );
};

// "Finish creating your account": opened by the emailed sign-up link, whose token App read from the address. Opening it only checks the
// token (an email scanner may open it first), so the account is made, and the link used up, only by the button, and only with the
// password chosen at sign-up (so whoever asked for the link can't hand the address's owner an account with a password they know). A
// wrong password is a 400 whose line shows in the red box, and the link stays good. A good press signs this device in (onDone gets
// the user).
const FinishSignupPage = ({ token, onDone, goRegister }) => {
  const [info, setInfo] = useState(null);            // { email, orgName } once the token checks out
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [linkError, setLinkError] = useState("");    // the link is no good (expired, used) or could not be checked
  const [canRetry, setCanRetry] = useState(false);   // the CHECK failed (network, host), not the link: asking again can work
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [testerUser, setTesterUser] = useState(null);   // set when the new account got a free test month: a card says so before the app opens

  const checkLink = useCallback(async () => {
    setLoadingInfo(true);
    setLinkError("");
    setCanRetry(false);
    try {
      const res = await fetch("/api/auth/register/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      let data = null;
      try { data = await res.json(); } catch { /* no body */ }
      const outcome = signupCheckOutcome(res.status, data);
      if (outcome.kind === "ok") { setInfo({ email: outcome.email, orgName: outcome.orgName }); return; }
      setLinkError(outcome.text);
      setCanRetry(outcome.kind === "retry");
    } catch {
      setLinkError("Network error — please try again");
      setCanRetry(true);
    } finally {
      setLoadingInfo(false);
    }
  }, [token]);

  useEffect(() => { checkLink(); }, [checkLink]);

  const create = async (e) => {
    e.preventDefault();
    const problem = finishSignupProblem(password);
    if (problem) { setSubmitError(problem); return; }
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/auth/register/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (res.status === 410) { setLinkError(data.error || "This link has expired or was already used."); setCanRetry(false); return; }   // used or replaced since the page opened
      if (!res.ok) { setSubmitError(data.error || "Couldn't create your account — please try again"); return; }
      if (data.tester) setTesterUser(data.user); else onDone(data.user);
    } catch {
      setSubmitError("Network error — please try again");
    } finally {
      setSubmitting(false);
    }
  };

  if (testerUser) {
    return (
      <AuthCard>
        <div role="status" style={{ color: C.text, fontSize: 14, lineHeight: 1.6, marginBottom: "1.25rem", textAlign: "center" }}>Your free test month starts now — no card needed. We'll ask for a card before it ends.</div>
        <button onClick={() => onDone(testerUser)} style={{ ...btnPrimary, width: "100%" }}>Start testing</button>
      </AuthCard>
    );
  }

  if (loadingInfo) {
    return (
      <AuthCard>
        <div style={{ textAlign: "center", color: C.muted, padding: "2rem" }}>Checking your link…</div>
      </AuthCard>
    );
  }

  if (linkError) {
    return (
      <AuthCard>
        <div style={{ background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "1rem", color: C.red, textAlign: "center", marginBottom: "1.25rem" }}>
          <Icon name="alert" size={16} color={C.red} />
          <div style={{ marginTop: 8 }}>{linkError}</div>
        </div>
        {canRetry
          ? <button onClick={checkLink} style={{ ...btnPrimary, width: "100%" }}>Try again</button>
          : <button onClick={goRegister} style={{ ...btnPrimary, width: "100%" }}>Start again</button>}
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, marginBottom: "1.5rem", textAlign: "center" }}>Finish creating your account</h2>
      <div style={{ background: C.surfaceHi, border: `1px solid ${C.border}`, borderRadius: 8, padding: "12px 16px", marginBottom: "1.25rem" }}>
        <div style={{ fontSize: 12, color: C.muted, marginBottom: 4 }}>Email</div>
        <div style={{ color: C.text }}>{info?.email}</div>
        <div style={{ fontSize: 12, color: C.muted, marginTop: 8, marginBottom: 4 }}>Brokerage</div>
        <div style={{ color: C.text, fontWeight: 600 }}>{info?.orgName}</div>
      </div>
      {submitError && (
        <div style={{ background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "10px 14px", color: C.red, fontSize: 13, marginBottom: "1rem" }}>
          {submitError}
        </div>
      )}
      <form onSubmit={create}>
        <AuthField label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="The password you chose when you signed up" disabled={submitting} />
        <button type="submit" disabled={submitting} style={{ ...btnPrimary, width: "100%", opacity: submitting ? 0.6 : 1 }}>
          {submitting ? "Creating…" : "Create my account"}
        </button>
      </form>
      <div style={{ textAlign: "center", marginTop: "1.25rem", fontSize: 13, color: C.muted }}>
        <button onClick={goRegister} style={{ background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>
          Start again
        </button>
      </div>
    </AuthCard>
  );
};

// "Reset your password": opened from Sign In's "Forgot password?". Every 200 shows the same words, which say "if there's an account",
// so the page never tells whether the address has one. The words after sending come from reset.mjs. `initialEmail` fills the box when
// the address is already known (typed on Sign In, or the account's own address when its saved link was used up).
const ForgotPasswordPage = ({ goLogin, initialEmail = "" }) => {
  const [email, setEmail] = useState(initialEmail);
  const [sentTo, setSentTo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const asked = email.trim();   // the server matches the trimmed address, so the page shows that one
    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: asked }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Something went wrong — please try again"); return; }
      setSentTo(asked);
    } catch {
      setError("Network error — please try again");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, marginBottom: "1.5rem", textAlign: "center" }}>Reset your password</h2>
      {error && (
        <div style={{ background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "10px 14px", color: C.red, fontSize: 13, marginBottom: "1rem", display: "flex", gap: 8, alignItems: "center" }}>
          <Icon name="alert" size={14} color={C.red} /> {error}
        </div>
      )}
      {sentTo !== null ? (
        <div role="status" style={{ color: C.text, fontSize: 14, lineHeight: 1.6 }}>{forgotSentText(sentTo)}</div>
      ) : (
        <>
          <div style={{ color: C.muted, fontSize: 14, lineHeight: 1.5, marginBottom: "1.25rem", textAlign: "center" }}>
            Enter the email you sign in with and we'll send you a link.
          </div>
          <form onSubmit={submit}>
            <AuthField label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" disabled={loading} />
            <button type="submit" disabled={loading} style={{ ...btnPrimary, width: "100%", marginTop: 8, opacity: loading ? 0.6 : 1 }}>
              {loading ? "Sending…" : "Send reset link"}
            </button>
          </form>
        </>
      )}
      <div style={{ textAlign: "center", marginTop: "1.25rem", fontSize: 13, color: C.muted }}>
        <button onClick={goLogin} style={{ background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>
          Back to sign in
        </button>
      </div>
    </AuthCard>
  );
};

// "Choose a new password": opened by the emailed link, whose token App read from the address. Opening it only checks the token (an
// email scanner may open it first), so the link is used up only by saving. A good save signs this device in (onDone gets the user).
const ResetPasswordPage = ({ token, onDone, goForgot }) => {
  const [email, setEmail] = useState(null);          // the account's address, once the token checks out
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [linkError, setLinkError] = useState("");    // the link is no good (expired, used, replaced) or could not be checked
  const [canRetry, setCanRetry] = useState(false);   // the CHECK failed (network, host), not the link: asking again can work
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // The token is held in App's state (the address was cleaned at once), so "Try again" can run the same check again with it.
  const checkLink = useCallback(async () => {
    setLoadingInfo(true);
    setLinkError("");
    setCanRetry(false);
    try {
      const res = await fetch("/api/auth/reset/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      let data = null;
      try { data = await res.json(); } catch { /* no body */ }
      const outcome = linkCheckOutcome(res.status, data);
      if (outcome.kind === "ok") { setEmail(outcome.email); return; }
      setLinkError(outcome.text);
      setCanRetry(outcome.kind === "retry");
    } catch {
      setLinkError("Network error — please try again");
      setCanRetry(true);
    } finally {
      setLoadingInfo(false);
    }
  }, [token]);

  useEffect(() => { checkLink(); }, [checkLink]);

  const submit = async (e) => {
    e.preventDefault();
    const problem = newPasswordProblem(password, confirm);
    if (problem) { setSubmitError(problem); return; }
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (res.status === 410) { setLinkError(data.error || "This link has expired or was already used."); return; }   // used or replaced since the page opened
      if (!res.ok) { setSubmitError(data.error || "Couldn't save the new password — please try again"); return; }
      onDone(data.user);
    } catch {
      setSubmitError("Network error — please try again");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInfo) {
    return (
      <AuthCard>
        <div style={{ textAlign: "center", color: C.muted, padding: "2rem" }}>Checking your link…</div>
      </AuthCard>
    );
  }

  if (linkError) {
    return (
      <AuthCard>
        <div style={{ background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "1rem", color: C.red, textAlign: "center", marginBottom: "1.25rem" }}>
          <Icon name="alert" size={16} color={C.red} />
          <div style={{ marginTop: 8 }}>{linkError}</div>
        </div>
        {/* `email` is known only when the open-time check passed and the SAVE then found the link used up: that one opens the request page
            with the address filled in. When the check itself found the link gone, no address is known and the box opens empty. */}
        {canRetry ? (
          <>
            <button onClick={checkLink} style={{ ...btnPrimary, width: "100%" }}>Try again</button>
            <div style={{ textAlign: "center", marginTop: "1.25rem", fontSize: 13, color: C.muted }}>
              <button onClick={() => goForgot(email)} style={{ background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>
                Send a new link
              </button>
            </div>
          </>
        ) : (
          <button onClick={() => goForgot(email)} style={{ ...btnPrimary, width: "100%" }}>Send a new link</button>
        )}
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, marginBottom: 8, textAlign: "center" }}>Choose a new password</h2>
      <div style={{ color: C.muted, fontSize: 14, marginBottom: "1.5rem", textAlign: "center" }}>{email}</div>
      {submitError && (
        <div style={{ background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "10px 14px", color: C.red, fontSize: 13, marginBottom: "1rem" }}>
          {submitError}
        </div>
      )}
      <form onSubmit={submit}>
        <AuthField label="New password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" disabled={submitting} />
        <AuthField label="Confirm new password" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Repeat password" disabled={submitting} />
        <button type="submit" disabled={submitting} style={{ ...btnPrimary, width: "100%", marginTop: 8, opacity: submitting ? 0.6 : 1 }}>
          {submitting ? "Saving…" : "Save new password"}
        </button>
      </form>
    </AuthCard>
  );
};

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
// A tile takes its share of the row and its figure stays whole on one line: the tile is a CSS size container, and the figure's size
// comes from the tile's width and the figure's length (tileFigureSize: 28px, 20px on a phone, smaller only when it would not fit).
// `dense`: four across beside Charlie's column on a wide screen, so a tighter padding and label.
const StatCard = ({ label, value, sub, accent, dense = false }) => {
  const isPhone = useIsPhone();
  const tight = dense && !isPhone;
  return (
  <div style={{ ...card, flex: 1, minWidth: 0, containerType: "inline-size", ...(tight ? { padding: "0.95rem 1rem" } : null), ...ph(isPhone, { padding: "1rem", minWidth: 0 }) }}>
    <div style={{ color: C.muted, fontSize: tight ? 11 : 12, fontWeight: 600, letterSpacing: "0.5px", textTransform: "uppercase", marginBottom: 8 }}>{label}</div>
    <div style={{ ...mono, fontSize: tileFigureSize(value, isPhone ? { max: 20, min: 13 } : undefined), fontWeight: 700, color: accent || C.text, marginBottom: 4, whiteSpace: "nowrap" }}>{value}</div>
    {sub && <div style={{ color: C.muted, fontSize: 13 }}>{sub}</div>}
  </div>
  );
};

const OpportunityRow = ({ client, a, onClick }) => {
  const isPhone = useIsPhone();
  return (
  <div onClick={onClick} style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem 1.25rem", borderRadius: 10, border: `1px solid ${C.border}`, background: C.surfaceHi, marginBottom: 8, cursor: "pointer", ...ph(isPhone, { flexWrap: "wrap", gap: "0.5rem 0.75rem", padding: "0.9rem 1rem" }) }}>
    <div style={{ flex: 1, ...ph(isPhone, { flex: "1 1 100%", minWidth: 0 }) }}>
      <div style={{ fontWeight: 600, color: C.text, marginBottom: 2 }}>{client.name}</div>
      <div style={{ fontSize: 13, color: C.muted }}>{LOAN_LABELS[client.loanType]} · {$c(client.loanBalance)} balance</div>
    </div>
    <div style={{ textAlign: "right" }}>
      <div style={{ ...mono, color: C.green, fontWeight: 700, fontSize: 18 }}>{$c(a.monthlySavings)}<span style={{ fontSize: 12, fontWeight: 400 }}>/mo</span></div>
      <div style={{ fontSize: 12, color: C.muted }}>saves {$r(a.rateDelta)} rate</div>
    </div>
    <PriorityBadge priority={a.priority} good={a.good} />
    <div style={{ color: C.muted }}>›</div>
  </div>
  );
};

const OrgStatsCard = ({ billingOn }) => {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    fetch("/api/org/stats").then(r => r.ok ? r.json() : null).then(d => { if (d) setStats(d.stats ?? d); }).catch(() => {});
  }, []);
  if (!stats) return null;

  // The plan chip shows only with billing on: with billing off the live site has never shown one (I2).
  const chip = overviewChip(stats, billingOn);

  return (
    <div style={{ ...card, background: "#0a1525", borderColor: "#1e3a5a", marginBottom: "1.5rem", display: "flex", gap: "2rem", alignItems: "center", flexWrap: "wrap" }}>
      <div style={{ color: C.blue, fontSize: 11, fontWeight: 700, letterSpacing: "0.5px", textTransform: "uppercase" }}>Shop Overview</div>
      <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap" }}>
        <div>
          <span style={{ ...mono, fontSize: 22, fontWeight: 700, color: C.text }}>{stats.loCount ?? 0}</span>
          <span style={{ color: C.muted, fontSize: 13, marginLeft: 6 }}>Loan Officers</span>
        </div>
        <div>
          <span style={{ ...mono, fontSize: 22, fontWeight: 700, color: C.text }}>{stats.totalClients ?? 0}</span>
          <span style={{ color: C.muted, fontSize: 13, marginLeft: 6 }}>Total Clients</span>
        </div>
        {chip && (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ background: C.amberBg, color: C.amber, borderRadius: 6, padding: "2px 10px", fontSize: 12, fontWeight: 700 }}>
              {chip.label}
            </span>
            {chip.trialEnd && <span style={{ color: C.muted, fontSize: 12 }}>expires {chip.trialEnd}</span>}
          </div>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Portfolio Equity Card (dashboard)
// ---------------------------------------------------------------------------
const PortfolioEquityCard = ({ clients, clientsLoading }) => {
  const isPhone = useIsPhone();
  if (clientsLoading) return null;
  if (!clients || clients.length === 0) return null;

  const now5 = clients.map(c => ({
    now:  equityAt(c, 0),
    yr5:  equityAt(c, 5),
  }));

  const totalEquityNow    = now5.reduce((s, e) => s + e.now.equity, 0);
  const totalEquity5yr    = now5.reduce((s, e) => s + e.yr5.equity, 0);
  const totalCashOut      = now5.reduce((s, e) => s + e.now.cashOut, 0);
  const gain5yr           = totalEquity5yr - totalEquityNow;
  const avgLtv            = now5.reduce((s, e) => s + e.now.ltvPct, 0) / now5.length;

  // LTV health bar color
  const ltvColor = avgLtv > 85 ? C.red : avgLtv > 75 ? C.amber : C.green;

  return (
    <div style={{ ...card, background: "#0a1628", borderColor: "#1e3a5f", marginBottom: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", ...ph(isPhone, { flexWrap: "wrap", gap: 8 }) }}>
        <div style={{ color: C.blue, fontSize: 12, fontWeight: 700, letterSpacing: "0.5px", textTransform: "uppercase" }}>
          🏡 Portfolio Equity Snapshot · 3.5% Annual Appreciation
        </div>
        <div style={{ color: C.muted, fontSize: 12 }}>{clients.length} clients</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: gridCols(4, isPhone), gap: "1.5rem", marginBottom: "1.25rem", ...ph(isPhone, { gap: "1rem" }) }}>
        {[
          ["Total Equity Today",      $c(totalEquityNow),  C.blue,   "combined across portfolio"],
          ["Projected in 5 Years",    $c(totalEquity5yr),  C.purple, `+${$c(gain5yr)} projected gain`],
          ["Cash-Out Potential",      $c(totalCashOut),    C.green,  "available at 80% LTV today"],
          ["Avg Portfolio LTV",       `${avgLtv.toFixed(1)}%`, ltvColor, avgLtv <= 80 ? "below PMI threshold" : "above 80% — PMI zone"],
        ].map(([label, val, accent, sub]) => (
          <div key={label}>
            <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>{label}</div>
            <div style={{ ...mono, fontSize: 22, fontWeight: 700, color: accent, marginBottom: 2 }}>{val}</div>
            <div style={{ fontSize: 12, color: C.muted }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* LTV distribution bar */}
      <div>
        <div style={{ fontSize: 11, color: C.muted, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>LTV Distribution</div>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          {now5.map((e, i) => {
            const ltv = e.now.ltvPct;
            const col = ltv > 85 ? C.red : ltv > 75 ? C.amber : C.green;
            return (
              <div key={i} title={`${clients[i]?.name}: ${ltv.toFixed(1)}% LTV`}
                style={{ flex: 1, height: 8, borderRadius: 4, background: col, opacity: 0.75 }} />
            );
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.muted, marginTop: 4, ...ph(isPhone, { flexWrap: "wrap", gap: "4px 12px" }) }}>
          <span><span style={{ color: C.green }}>■</span> &lt;75% LTV (strong)</span>
          <span><span style={{ color: C.amber }}>■</span> 75–85% (watch)</span>
          <span><span style={{ color: C.red }}>■</span> &gt;85% (PMI / high risk)</span>
        </div>
      </div>
    </div>
  );
};

// The Overview: Home's left column beside Charlie's dock, or under her card when stacked (HomeView). `layout` is useHomeLayout()'s
// value: "wide" keeps the 4-across tile rows; a narrower layout (and the phone, as before) puts them 2-across. `allOpps` is the
// sweep's count (the number Charlie uses) or null; `allOppsLoading` while it is being asked for. `afterHeader` is drawn under the
// greeting row (Charlie's card, when stacked).
const DATES_SHOWN = 6;   // rows of Dates Coming Up before "Show all"
const Dashboard = ({ scored, refiReady, rates, ratesLoading, totalSavings, fetchRates, setView, setSelected, treasury, clientsLoading, user, billingOn, layout = "wide", allOpps = null, allOppsLoading = false, afterHeader = null, onClientUpdated }) => {
  const isPhone = useIsPhone();
  const topOpps = scored.filter(c => c.a?.good).slice(0, 5);
  const hour = new Date().getHours();
  const timeOfDay = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const greeting = `Good ${timeOfDay}, ${user?.firstName || "there"} 👋`;
  const dense = layout === "wide";
  const tileRow = (marginBottom) => (isPhone || layout !== "wide"
    ? { display: "grid", gridTemplateColumns: gridCols(4, true), gap: "1rem", marginBottom }
    : { display: "flex", gap: "1rem", marginBottom });
  const opps = ratesLoading || allOppsLoading ? null : allOpps;
  const [datesOpen, setDatesOpen] = useState(false);
  // A date's email, by row key: { loading } while the server sets it up, then { email } or { code }; `sent` is "saving" or
  // "failed" once Mark sent is pressed (a Mark sent that worked folds the row's email away: the row then reads Emailed). The server
  // sets the email up (POST /api/clients/:id/email) and sends nothing; its links are checked as Charlie's card checks them.
  const [mails, setMails] = useState({});
  const putMail = (key, next) => setMails(m => ({ ...m, [key]: next === null ? undefined : { ...(m[key] || {}), ...next } }));
  const openEmail = async (key, o) => {
    if (mails[key] && !mails[key].loading) { putMail(key, null); return; }   // a second press folds it away
    const ask = emailRequest(o);
    if (!ask) return;
    putMail(key, { loading: true });
    try {
      const res = await fetch(`/api/clients/${o.clientId}/email`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ask) });
      const data = await res.json().catch(() => ({}));
      const links = res.ok && data.success && data.email ? safeComposeLinks(data.email.links) : null;
      putMail(key, links ? { loading: false, email: { ...data.email, links } } : { loading: false, code: data.code || "error" });
    } catch {
      putMail(key, { loading: false, code: "error" });
    }
  };
  const markSent = async (key, o) => {
    const ask = sentRequest(o);
    if (!ask) return;
    putMail(key, { sent: "saving" });
    try {
      const res = await fetch(`/api/clients/${o.clientId}/email-sent`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ask) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        putMail(key, null);
        if (data.client && onClientUpdated) onClientUpdated(data.client);   // its occasionEmails turn the row's button into Emailed
      } else {
        putMail(key, { sent: "failed" });
      }
    } catch {
      putMail(key, { sent: "failed" });
    }
  };
  const smallBtn = { background: C.surfaceHi, color: C.mutedHi, border: `1px solid ${C.border}`, borderRadius: 8, padding: "7px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };

  return (
    <div style={{ animation: "fadeIn 0.35s ease" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2rem", ...ph(isPhone, { flexWrap: "wrap", gap: 12, marginBottom: "1.25rem" }) }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: C.text, marginBottom: 4 }}>{greeting}</h1>
          <div style={{ color: C.muted, fontSize: 14 }}>{new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>
        </div>
        <button onClick={fetchRates} disabled={ratesLoading} style={{ display: "flex", alignItems: "center", gap: 8, background: C.surfaceHi, border: `1px solid ${C.border}`, borderRadius: 8, padding: "9px 16px", color: C.muted, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>
          <Icon name="refresh" size={14} color={ratesLoading ? C.amber : C.muted} />
          {ratesLoading ? "Fetching rates..." : "Refresh Rates"}
        </button>
      </div>

      {afterHeader}

      {user?.role === "broker" && <OrgStatsCard billingOn={billingOn} />}

      <TreasuryWidget treasury={treasury} />

      <div style={tileRow("1rem")}>
        <StatCard label={OVERVIEW_COPY.refiReadyLabel} value={ratesLoading || clientsLoading ? "—" : refiReady.length} sub={OVERVIEW_COPY.refiReadySub} accent={refiReady.length > 0 ? C.amber : C.muted} dense={dense} />
        <StatCard label={OVERVIEW_COPY.allOppsLabel} value={opps === null ? "—" : opps} sub={OVERVIEW_COPY.allOppsSub} accent={opps > 0 ? C.amber : C.muted} dense={dense} />
        <StatCard label={OVERVIEW_COPY.savingsLabel} value={ratesLoading || clientsLoading ? "—" : $c(totalSavings / 12)} sub={OVERVIEW_COPY.savingsSub} accent={C.green} dense={dense} />
        <StatCard label="Daily Rate (30-Yr)" value={ratesLoading ? "Loading..." : (rates ? $r(rates.rate_30yr_fixed) : "—")} sub={rates?.source || "national average"} accent={C.blue} dense={dense} />
      </div>

      {/* Equity tile row */}
      {!clientsLoading && scored.length > 0 && (() => {
        const totalEquity   = scored.reduce((s, c) => s + equityAt(c, 0).equity, 0);
        const equity5yr     = scored.reduce((s, c) => s + equityAt(c, 5).equity, 0);
        const totalCashOut  = scored.reduce((s, c) => s + equityAt(c, 0).cashOut, 0);
        const avgLtv        = scored.reduce((s, c) => s + equityAt(c, 0).ltvPct, 0) / scored.length;
        const ltvColor      = avgLtv > 85 ? C.red : avgLtv > 75 ? C.amber : C.green;
        return (
          <div style={tileRow("2rem")}>
            <StatCard label="🏡 Portfolio Equity" value={$c(totalEquity)} sub="combined today · 3.5%/yr" accent={C.blue} dense={dense} />
            <StatCard label="📈 Equity in 5 Years" value={$c(equity5yr)} sub={`+${$c(equity5yr - totalEquity)} projected gain`} accent={C.purple} dense={dense} />
            <StatCard label="💰 Cash-Out Potential" value={$c(totalCashOut)} sub="available at 80% LTV" accent={C.green} dense={dense} />
            <StatCard label="📊 Avg Portfolio LTV" value={`${avgLtv.toFixed(1)}%`} sub={avgLtv <= 80 ? "below PMI threshold ✓" : "above 80% — PMI zone"} accent={ltvColor} dense={dense} />
          </div>
        );
      })()}

      {rates && !ratesLoading && (
        <div style={{ ...card, display: "flex", gap: "2rem", alignItems: "center", flexWrap: "wrap", marginBottom: "2rem", background: C.amberBg, borderColor: "#3a2800" }}>
          <div style={{ color: C.amber, fontSize: 12, fontWeight: 700, letterSpacing: "0.5px", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: rates.source?.startsWith("Estimated") ? C.muted : C.green, display: "inline-block" }} />
            {ratesHeading(rates.source)}
          </div>
          {[["30-Yr Fixed", rates.rate_30yr_fixed], ["15-Yr Fixed", rates.rate_15yr_fixed], ["5/1 ARM", rates.rate_5_1_arm]].map(([label, val]) => (
            <div key={label} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ color: C.muted, fontSize: 13 }}>{label}</span>
              <span style={{ ...mono, color: C.amber, fontWeight: 700, fontSize: 18 }}>{$r(val)}</span>
            </div>
          ))}
          <div style={{ marginLeft: "auto", color: C.muted, fontSize: 12 }}>via {rates.source}</div>
        </div>
      )}

      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: C.text }}>Top Refi Opportunities</h2>
          {refiReady.length > 5 && <button onClick={() => setView("clients")} style={{ color: C.amber, fontSize: 13, background: "none", border: "none", cursor: "pointer" }}>View all →</button>}
        </div>
        {ratesLoading || clientsLoading ? (
          <div style={{ ...card, textAlign: "center", padding: "3rem", color: C.muted }}>
            {clientsLoading ? "Loading client portfolio…" : "Analyzing portfolio with the latest daily rates…"}
          </div>
        ) : topOpps.length === 0 ? (
          <div style={{ ...card, textAlign: "center", padding: "3rem", color: C.muted }}>No strong refi opportunities right now.</div>
        ) : (
          topOpps.map(c => <OpportunityRow key={c.id} client={c} a={c.a} onClick={() => { setSelected(c); setView("client-detail"); }} />)
        )}
      </div>

      {/* Dates coming up: birthdays and anniversaries from the clients' personal details and close dates. Reminders only. */}
      {!clientsLoading && (() => {
        const dates = upcomingDates(scored, localToday());
        const shown = datesOpen ? dates : dates.slice(0, DATES_SHOWN);
        return (
          <div data-testid="dates-coming-up" style={{ marginTop: "2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: C.text }}>Dates Coming Up</h2>
              {dates.length > DATES_SHOWN && (
                <button onClick={() => setDatesOpen(o => !o)} style={{ color: C.amber, fontSize: 13, background: "none", border: "none", cursor: "pointer" }}>
                  {datesOpen ? "Show fewer" : `Show all ${dates.length}`}
                </button>
              )}
            </div>
            {dates.length === 0 ? (
              <div style={{ ...card, textAlign: "center", padding: "2rem", color: C.muted }}>
                No birthdays or anniversaries in the next {WINDOW_DAYS} days. Add them on a client's Edit page.
              </div>
            ) : (
              <div style={{ ...card, padding: 0, overflow: "hidden" }}>
                {shown.map((o, i) => {
                  const key = `${o.clientId}-${o.kind}-${o.who || ""}-${o.date}`;
                  const client = scored.find(x => x.id === o.clientId);
                  const mail = mails[key];
                  return (
                    <div key={key} data-testid="date-row" style={{ borderTop: i ? `1px solid ${C.border}` : "none" }}>
                      {/* the row opens the client page; the Email button beside it (not inside it) sets up the date's email */}
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <button
                          onClick={() => { if (client) { setSelected(client); setView("client-detail"); } }}
                          style={{ display: "flex", flex: 1, minWidth: 0, textAlign: "left", gap: 14, alignItems: "center", padding: "12px 12px 12px 18px", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", color: C.text }}
                        >
                          <div style={{ width: 104, flex: "none" }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: o.daysAway <= 1 ? C.amber : C.text }}>{awayLabel(o.daysAway)}</div>
                            <div style={{ fontSize: 12, color: C.muted }}>{dayLabel(o.date)}</div>
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 14, fontWeight: 600 }}>{o.clientName}</div>
                            <div style={{ fontSize: 13, color: C.mutedHi }}>{occasionText(o)}</div>
                          </div>
                        </button>
                        <div style={{ flex: "none", paddingRight: 18 }}>
                          {isEmailed(client, o) ? (
                            <span data-testid="date-emailed" style={{ color: C.green, fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}><Icon name="check" size={14} color={C.green} />Emailed</span>
                          ) : (
                            <button data-testid="date-email" aria-label={`Email ${o.clientName}`} aria-expanded={Boolean(mail)} onClick={() => openEmail(key, o)} disabled={Boolean(mail && mail.loading)} style={{ ...smallBtn, opacity: mail && mail.loading ? 0.6 : 1 }}>Email</button>
                          )}
                        </div>
                      </div>
                      {mail && !mail.loading && (
                        <div data-testid="date-email-panel" style={{ padding: "0 18px 14px" }}>
                          {mail.email ? (
                            <>
                              <dl style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "4px 14px", margin: "0 0 12px", fontSize: 13 }}>
                                <dt style={{ color: C.muted }}>To</dt>
                                <dd style={{ margin: 0, color: C.text, overflowWrap: "anywhere" }}>{mail.email.to}</dd>
                                <dt style={{ color: C.muted }}>Subject</dt>
                                <dd style={{ margin: 0, color: C.text, overflowWrap: "anywhere" }}>{mail.email.subject}</dd>
                                <dt style={{ color: C.muted }}>Message</dt>
                                <dd style={{ margin: 0, color: C.text, overflowWrap: "anywhere", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{mail.email.body}</dd>
                              </dl>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                {COMPOSE_LINKS.map(([k, label]) => (
                                  <a key={k} href={mail.email.links[k]} target="_blank" rel="noopener noreferrer" style={{ ...smallBtn, display: "inline-flex", alignItems: "center", textDecoration: "none" }}>{label}</a>
                                ))}
                                <button data-testid="date-mark-sent" onClick={() => markSent(key, o)} disabled={mail.sent === "saving"} style={{ ...smallBtn, opacity: mail.sent === "saving" ? 0.6 : 1 }}>
                                  Mark sent
                                </button>
                              </div>
                              {mail.sent === "failed" && <div style={{ color: C.red, fontSize: 13, marginTop: 8 }}>Couldn't mark it sent. Try again.</div>}
                            </>
                          ) : (
                            <div style={{ color: C.mutedHi, fontSize: 13 }}>{refusalLine(mail.code)}</div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <div style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>Reminders only. Nothing is sent to clients.</div>
          </div>
        );
      })()}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Home: the Overview with Charlie docked beside it
// ---------------------------------------------------------------------------
// `layout` is useHomeLayout()'s value. "wide" and "laptop": the Overview on the left and Charlie's column on the right (DOCK_WIDTH),
// sticky under the top bar, one screen tall with its own scroll, while the Overview scrolls with the page. "stacked" (tablet and
// phone): her card under the greeting row, then the rest of the Overview. `charlie` is the CharliView (mode "dock") App builds, keyed
// by the day like the corner drawer's, so both show the one kept conversation; the rest of the props are the Overview's.
// "All opportunities" is POST /api/sweeps with the page's rates: read-only and scoped like Charlie's own sweep (a broker's whole shop,
// a loan officer's own book), so it is the number she says. Asked when the rates arrive and again whenever they change.
const HomeView = ({ layout, charlie, rates, ...overview }) => {
  const isPhone = useIsPhone();
  const [allOpps, setAllOpps] = useState(null);
  const [allOppsLoading, setAllOppsLoading] = useState(false);

  useEffect(() => {
    setAllOpps(null);
    setAllOppsLoading(Boolean(rates));
    if (!rates) return undefined;
    let alive = true;
    fetch("/api/sweeps", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rates }) })
      .then((r) => r.json())
      .then((d) => { if (alive) setAllOpps(opportunityCount(d)); })
      .catch(() => { /* "—" */ })
      .finally(() => { if (alive) setAllOppsLoading(false); });
    return () => { alive = false; };
  }, [rates]);

  const overviewProps = { ...overview, rates, layout, allOpps, allOppsLoading };
  if (layout === "stacked") {
    return <Dashboard {...overviewProps} afterHeader={<div style={{ marginBottom: isPhone ? "1.25rem" : "1.5rem" }}>{charlie}</div>} />;
  }
  return (
    <div data-testid="home" style={{ display: "flex", alignItems: "flex-start" }}>
      <div style={{ flex: 1, minWidth: 0, padding: "1.75rem 1.75rem 2rem" }}>
        <Dashboard {...overviewProps} />
      </div>
      <aside data-testid="home-dock" aria-label="Charlie" style={{ width: DOCK_WIDTH[layout], flex: "none", position: "sticky", top: TOP_BAR, height: `calc(100vh - ${TOP_BAR}px)`, overflowY: "auto", background: "#132649", borderLeft: `1px solid ${C.border}`, padding: "18px 18px 14px" }}>
        {charlie}
      </aside>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Client Row (clickable horizontal card — matches original "opportunity" style)
// ---------------------------------------------------------------------------
const ClientRow = ({ client: c, onClick }) => {
  const isPhone = useIsPhone();
  const a = c.a;
  const stripe = a?.good ? (a.priority === "high" ? C.red : C.amber) : C.border;
  const hasSavings = a && a.monthlySavings > 0;

  return (
    <div
      onClick={onClick}
      className="client-tile"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "1rem",
        padding: "1rem 1.25rem",
        borderRadius: 12,
        border: `1px solid ${C.border}`,
        borderLeft: `3px solid ${stripe}`,
        background: C.surfaceHi,
        cursor: "pointer",
        ...ph(isPhone, { flexWrap: "wrap", gap: "0.5rem 0.75rem", padding: "0.9rem 1rem" }),
      }}
    >
      <div style={{ flex: 1, minWidth: 0, ...ph(isPhone, { flex: "1 1 100%" }) }}>
        <div style={{ fontWeight: 600, color: C.text, marginBottom: 2, fontSize: 15 }}>{c.name}</div>
        <div style={{ fontSize: 13, color: C.muted }}>
          {LOAN_LABELS[c.loanType]} · {$c(c.loanBalance)} balance · {$r(c.currentRate)}
        </div>
      </div>
      <div style={{ textAlign: "right" }}>
        {hasSavings ? (
          <>
            <div style={{ ...mono, color: C.green, fontWeight: 700, fontSize: 18 }}>
              {$c(a.monthlySavings)}<span style={{ fontSize: 12, fontWeight: 400 }}>/mo</span>
            </div>
            <div style={{ fontSize: 12, color: C.muted }}>saves {$r(a.rateDelta)} rate</div>
          </>
        ) : (
          <>
            <div style={{ ...mono, color: C.blue, fontWeight: 700, fontSize: 16 }}>{$c(equityAt(c, 0).equity)}</div>
            <div style={{ fontSize: 12, color: C.muted }}>equity</div>
          </>
        )}
      </div>
      {isAtTarget(c.target) && (
        <span style={{ background: C.surfaceHi, border: `1px solid ${C.border}`, color: C.green, borderRadius: 999, padding: "5px 12px", fontSize: 12, fontWeight: 600 }}>At target</span>
      )}
      <PriorityBadge priority={a?.priority} good={a?.good} />
      <div style={{ color: C.muted, fontSize: 18 }}>›</div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Clients list (with search)
// ---------------------------------------------------------------------------
const Clients = ({ scored, setSelected, setView }) => {
  const isPhone = useIsPhone();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = scored.filter(c => {
    const matchFilter = filter === "all" ? true : filter === "refi" ? c.a?.good : !c.a?.good;
    const q = search.trim().toLowerCase();
    const matchSearch = !q || c.name.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q) || c.phone?.includes(q);
    return matchFilter && matchSearch;
  });

  return (
    <div style={{ animation: "fadeIn 0.35s ease" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", ...ph(isPhone, { flexWrap: "wrap", gap: 12 }) }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text }}>All Clients</h1>
        <div style={{ display: "flex", gap: 8 }}>
          {[["all", "All"], ["refi", "Refi Ready"], ["watch", "Monitoring"]].map(([id, label]) => (
            <button key={id} onClick={() => setFilter(id)} style={{ background: filter === id ? C.amber : C.surfaceHi, color: filter === id ? "#000" : C.muted, border: `1px solid ${filter === id ? C.amber : C.border}`, borderRadius: 7, padding: "7px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{label}</button>
          ))}
        </div>
      </div>

      <div style={{ position: "relative", marginBottom: "1rem" }}>
        <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: C.muted, pointerEvents: "none" }}>
          <Icon name="search" size={15} color={C.muted} />
        </span>
        <input
          type="text"
          placeholder="Search by name, email, or phone…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ ...inputStyle, paddingLeft: 36 }}
        />
        {search && (
          <button onClick={() => setSearch("")} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: C.muted, padding: 0 }}>
            <Icon name="x" size={14} color={C.muted} />
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div style={{ ...card, padding: "3rem", textAlign: "center", color: C.muted }}>
          {search ? `No clients matching "${search}"` : "No clients in this category."}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          {filtered.map(c => (
            <ClientRow key={c.id} client={c} onClick={() => { setSelected(c); setView("client-detail"); }} />
          ))}
        </div>
      )}
      {filtered.length > 0 && (
        <div style={{ color: C.muted, fontSize: 12, marginTop: 12, textAlign: "right" }}>
          {filtered.length} client{filtered.length !== 1 ? "s" : ""}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Client Detail (with edit + delete)
// ---------------------------------------------------------------------------
const ClientDetail = ({ client, rates, setView, onDelete, onUpdated, onOpenCalculator }) => {
  const isPhone = useIsPhone();
  // Priced on today's balance and cautious value (the Upgrades and Equity Projection cards' figures). FHA, VA, USDA: never refi-ready here.
  const a = withGovGuard(analyze(pricedToday(client), rates), client.loanProgram);
  const govNote = govRefiNote(client.loanProgram);
  const [targetInput, setTargetInput] = useState(client.target ? client.target.rate.toFixed(3) : "");
  const [targetSaving, setTargetSaving] = useState(false);
  const [targetError, setTargetError] = useState("");
  const targetField = useRef(null);   // its validity says when something was typed that the number field can't read (value "")
  const shownTargetRate = client.target ? client.target.rate : null;
  useEffect(() => { setTargetInput(shownTargetRate != null ? shownTargetRate.toFixed(3) : ""); }, [shownTargetRate]);   // Charlie changed it

  const saveTarget = async (targetRate) => {
    setTargetSaving(true);
    setTargetError("");
    try {
      const res = await fetch(`/api/clients/${client.id}/target`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ targetRate }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.client) {
        setTargetInput(data.client.target ? data.client.target.rate.toFixed(3) : "");
        if (onUpdated) onUpdated(data.client);
      } else {
        setTargetError(data.error || "Could not save the target rate. Try again.");
      }
    } catch {
      setTargetError("Could not save the target rate. Try again.");
    } finally {
      setTargetSaving(false);
    }
  };
  // A client at target who isn't on Sweeps had no one-tap way to log the call (Bill 2026-11-10): the same route as Sweeps' Log
  // contact, and its answer carries the handled target, so the badge and Rate Watch row clear at once.
  const logTargetContact = async () => {
    setTargetSaving(true);
    setTargetError("");
    try {
      const res = await fetch(`/api/clients/${client.id}/contact`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.client) {
        if (onUpdated) onUpdated(data.client);
      } else {
        setTargetError(data.error || "Could not log the contact. Try again.");
      }
    } catch {
      setTargetError("Could not log the contact. Try again.");
    } finally {
      setTargetSaving(false);
    }
  };
  // A "New" upgrade clears once a reached contact is logged: the same route, and its answer carries the cleared upgrades view.
  const [upgradeLogging, setUpgradeLogging] = useState(false);
  const [upgradeLogError, setUpgradeLogError] = useState("");
  const logUpgradeContact = async () => {
    setUpgradeLogging(true);
    setUpgradeLogError("");
    try {
      const res = await fetch(`/api/clients/${client.id}/contact`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.client) {
        if (onUpdated) onUpdated(data.client);
      } else {
        setUpgradeLogError(data.error || "Could not log the contact. Try again.");
      }
    } catch {
      setUpgradeLogError("Could not log the contact. Try again.");
    } finally {
      setUpgradeLogging(false);
    }
  };
  // An empty field saves nothing; one that is not a number says why and never reaches the server (a NaN would clear the target).
  const onSaveTarget = () => {
    const badInput = Boolean(targetField.current && targetField.current.validity && targetField.current.validity.badInput);
    const plan = targetToSave(targetInput, { badInput });
    if (plan.error) { setTargetError(plan.error); return; }
    if (plan.send) saveTarget(plan.targetRate);
  };
  const statusLine = targetStatusLine(client.target, new Date());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/clients/${client.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      onDelete(client.id);
      setView("clients");
    } catch (err) {
      console.error(err);
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div style={{ animation: "fadeIn 0.3s ease", maxWidth: 720 }}>
      <button onClick={() => setView("clients")} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 14, marginBottom: "1.5rem", fontFamily: "inherit" }}>
        <Icon name="arrow" size={14} /> Back to Clients
      </button>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", ...ph(isPhone, { flexWrap: "wrap", gap: 12 }) }}>
        <div style={ph(isPhone, { minWidth: 0, overflowWrap: "anywhere" })}>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: C.text, marginBottom: 4 }}>{client.name}</h1>
          {client.closeDate && (
            <div style={{ color: C.muted, fontSize: 14 }}>Closed {new Date(client.closeDate + "T12:00:00").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</div>
          )}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", ...ph(isPhone, { flexWrap: "wrap" }) }}>
          {a && <PriorityBadge priority={a.priority} good={a.good} />}
          {client.doNotEmail && (
            <span style={{ background: C.surfaceHi, border: `1px solid ${C.border}`, color: C.mutedHi, borderRadius: 999, padding: "5px 12px", fontSize: 12, fontWeight: 600 }}>Do not email</span>
          )}
          <button
            onClick={() => setView("edit")}
            style={{ display: "flex", alignItems: "center", gap: 6, background: C.surfaceHi, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 14px", color: C.mutedHi, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}
          >
            <Icon name="edit" size={14} color={C.mutedHi} /> Edit
          </button>
          {!confirmDelete ? (
            <button onClick={() => setConfirmDelete(true)} style={{ display: "flex", alignItems: "center", gap: 6, background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "8px 14px", color: C.red, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              <Icon name="trash" size={14} color={C.red} /> Delete
            </button>
          ) : (
            <div style={{ display: "flex", gap: 6, alignItems: "center", ...ph(isPhone, { flexWrap: "wrap" }) }}>
              <span style={{ color: C.muted, fontSize: 13 }}>Confirm?</span>
              <button onClick={handleDelete} disabled={deleting} style={{ background: C.red, color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", opacity: deleting ? 0.6 : 1 }}>{deleting ? "…" : "Yes, delete"}</button>
              <button onClick={() => setConfirmDelete(false)} style={{ ...btnGhost, padding: "8px 12px", fontSize: 13 }}>Cancel</button>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem", ...ph(isPhone, { flexDirection: "column" }) }}>
        {[["phone", "Phone", client.phone || "—"], ["mail", "Email", client.email || "—"], ["star", "Credit Score", creditScoreText(client)]].map(([icon, label, val]) => (
          <div key={label} style={{ ...card, flex: 1, display: "flex", alignItems: "center", gap: 10 }}>
            <Icon name={icon} size={16} color={C.amber} />
            <div style={ph(isPhone, { minWidth: 0, overflowWrap: "anywhere" })}>
              <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</div>
              <div style={{ color: C.text, fontSize: 14, fontWeight: 600 }}>{val}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ ...card, marginBottom: "1.5rem" }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: "1rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>Current Loan Details</h3>
        <div style={{ display: "grid", gridTemplateColumns: gridCols(3, isPhone), gap: "1rem" }}>
          {[
            ["Loan Type", LOAN_LABELS[client.loanType]],
            ["Current Rate", $r(client.currentRate)],
            ["Remaining Balance", $c(client.loanBalance)],
            ["Property Value", $c(client.propertyValue)],
            ["LTV today", a ? `${a.ltv.toFixed(1)}%` : "—"],
            ["Est. Monthly Pmt", a ? $c(a.curPmt) : "—"],
          ].map(([label, val]) => (
            <div key={label}>
              <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>{label}</div>
              <div style={{ ...mono, color: C.text, fontSize: 16, fontWeight: 600 }}>{val}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ ...card, marginBottom: "1.5rem" }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: "1rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>Target rate</h3>
        <div style={{ display: "flex", gap: 8, alignItems: "center", ...ph(isPhone, { flexWrap: "wrap" }) }}>
          <input
            type="number" step="0.001" inputMode="decimal" placeholder="6.000" aria-label="Target rate"
            ref={targetField} value={targetInput} onChange={e => setTargetInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !targetSaving) onSaveTarget(); }}
            style={{ ...inputStyle, width: 140, ...ph(isPhone, { width: "100%" }) }}
          />
          <button onClick={onSaveTarget} disabled={targetSaving} style={{ ...btnPrimary, opacity: targetSaving ? 0.6 : 1 }}>Save</button>
          {client.target && (
            <button onClick={() => saveTarget(null)} disabled={targetSaving} style={{ ...btnGhost, opacity: targetSaving ? 0.6 : 1 }}>Clear</button>
          )}
          {isAtTarget(client.target) && (
            <button onClick={logTargetContact} disabled={targetSaving} style={{ ...btnGhost, color: C.green, opacity: targetSaving ? 0.6 : 1 }}>Log contact</button>
          )}
        </div>
        {targetError && <div style={{ color: C.red, fontSize: 13, marginTop: 8 }}>{targetError}</div>}
        {statusLine && <div style={{ color: C.muted, fontSize: 13, marginTop: 8 }}>{statusLine}</div>}
      </div>

      {a ? (
        <div style={{ ...card, background: a.good ? C.greenBg : C.surface, borderColor: a.good ? "#0f4a25" : C.border }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: "1rem", ...ph(isPhone, { flexWrap: "wrap" }) }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: C.text, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              {a.good ? "Refi Opportunity Analysis" : "Refi Analysis"}
            </h3>
            <button onClick={() => onOpenCalculator(client)} style={{ ...btnGhost, padding: "6px 12px", fontSize: 13 }}>Open in calculator</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: gridCols(3, isPhone), gap: "1.25rem" }}>
            {[
              ["Est. Client Rate",    $r(a.effRate),                     C.blue],
              ["Rate Savings",        `${a.rateDelta.toFixed(2)}%`,      a.rateDelta >= 0.5 ? C.green : C.muted],
              ["New Monthly Payment", $c(a.newPmt),                      C.text],
              ["Monthly Savings",     $c(a.monthlySavings),              a.monthlySavings > 0 ? C.green : C.red],
              ["Annual Savings",      $c(a.annualSavings),               a.annualSavings > 0 ? C.green : C.red],
              ["Break-Even",          a.breakEven < 999 ? `${a.breakEven} months` : "N/A", a.breakEven <= 24 ? C.green : a.breakEven <= 36 ? C.amber : C.red],
            ].map(([label, val, accent]) => (
              <div key={label}>
                <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>{label}</div>
                <div style={{ ...mono, color: accent || C.text, fontSize: 20, fontWeight: 700 }}>{val}</div>
              </div>
            ))}
          </div>
          {pmiNote(a) && <div style={{ marginTop: "1.25rem", fontSize: 13, color: C.muted }}>{pmiNote(a)}</div>}
          {govNote && <div style={{ marginTop: "1.25rem", fontSize: 13, color: C.muted }}>{govNote}</div>}
          {a.good && (
            <div style={{ marginTop: "1.25rem", padding: "1rem", background: `${C.greenBg}88`, borderRadius: 8, borderLeft: `3px solid ${C.green}` }}>
              <div style={{ color: C.green, fontWeight: 700, marginBottom: 4 }}>Recommendation</div>
              <div style={{ color: C.mutedHi, fontSize: 14 }}>
                {client.name.split(" ")[0]} could save <strong style={{ color: C.green }}>{$c(a.monthlySavings)}/month</strong> by refinancing from {a.armToFixed ? `a 5/1 ARM at ${$r(client.currentRate)}` : $r(client.currentRate)} to an estimated {a.armToFixed ? `${$r(a.effRate)} 30-year fixed` : $r(a.effRate)} ({a.baseLabel} {$r(a.base)}{a.rateAdj > 0 ? ` + ${a.rateAdj.toFixed(3).replace(/0+$/, "").replace(/\.$/, "")}% credit/LTV pricing` : ""}). Break-even in {a.breakEven} months on ~{$c(a.closingCosts)} closing costs.
              </div>
            </div>
          )}
        </div>
      ) : (
        <div style={{ ...card, textAlign: "center", color: C.muted, padding: "2rem" }}>
          Fetch the latest rates to see refi analysis.
          <div style={{ marginTop: 12 }}><button onClick={() => onOpenCalculator(client)} style={{ ...btnGhost, padding: "6px 12px", fontSize: 13 }}>Open in calculator</button></div>
        </div>
      )}

      {/* ── Upgrades ──────────────────────────────────────────────────── */}
      {client.upgrades && (
        <div style={{ ...card, marginTop: "1.5rem" }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: "1rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>Upgrades</h3>
          {client.upgrades.lenses.map((l) => {
            const m = LENS_META[l.lens] || LENS_META.drop_pmi;
            return (
              <div key={l.lens} style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
                <span style={{ background: m.bg, color: m.color, borderRadius: 6, padding: "3px 9px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>{l.label || m.label}</span>
                {l.isNew && <NewChip />}
                <div style={{ flex: 1, minWidth: 200, fontSize: 13.5, color: C.mutedHi }}>{l.detail}</div>
              </div>
            );
          })}
          {client.upgrades.lenses.some((l) => l.isNew) && (
            <div style={{ marginBottom: 10 }}>
              <button onClick={logUpgradeContact} disabled={upgradeLogging} style={{ background: C.surfaceHi, color: C.mutedHi, border: `1px solid ${C.border}`, borderRadius: 8, padding: "7px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Log contact</button>
              {upgradeLogError && <div style={{ color: C.red, fontSize: 13, marginTop: 8 }}>{upgradeLogError}</div>}
            </div>
          )}
          {client.upgrades.gaps.map((g, i) => (
            <div key={i} style={{ fontSize: 13, color: C.muted, marginBottom: 6 }}>{g}</div>
          ))}
          {[balanceLine(client.upgrades.today), valueLine(client.upgrades.today)].filter(Boolean).map((t) => (
            <div key={t} style={{ fontSize: 12.5, color: C.muted, marginTop: 6 }}>{t}</div>
          ))}
        </div>
      )}

      {/* ── Equity Projection ─────────────────────────────────────────── */}
      {(() => {
        const now   = equityAt(client, 0);
        const yr1   = equityAt(client, 1);
        const yr3   = equityAt(client, 3);
        const yr5   = equityAt(client, 5);
        const yr10  = equityAt(client, 10);
        const pmiMonths = monthsToSubEightyLTV(client);
        const ltvColor  = now.ltvPct > 85 ? C.red : now.ltvPct > 75 ? C.amber : C.green;

        return (
          <div style={{ ...card, marginTop: "1.5rem", background: "#0a1628", borderColor: "#1e3a5f" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", ...ph(isPhone, { flexWrap: "wrap", gap: 4 }) }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, color: C.text, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                🏡 Equity Projection
              </h3>
              <span style={{ fontSize: 12, color: C.muted }}>3.5% annual appreciation</span>
            </div>

            {/* Current equity bar */}
            <div style={{ marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8, ...ph(isPhone, { flexWrap: "wrap", gap: 8 }) }}>
                <div>
                  <span style={{ ...mono, fontSize: 28, fontWeight: 700, color: C.blue }}>{$c(now.equity)}</span>
                  <span style={{ color: C.muted, fontSize: 14, marginLeft: 8 }}>current equity ({now.equityPct.toFixed(1)}%)</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ ...mono, color: ltvColor, fontWeight: 700 }}>{now.ltvPct.toFixed(1)}% LTV</div>
                  {now.cashOut > 0 && <div style={{ color: C.green, fontSize: 12 }}>{$c(now.cashOut)} cash-out available</div>}
                </div>
              </div>
              {/* LTV bar */}
              <div style={{ height: 10, borderRadius: 6, background: C.surfaceHi, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min(100, now.equityPct)}%`, background: ltvColor, borderRadius: 6, transition: "width 0.6s ease" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.muted, marginTop: 4 }}>
                <span>0%</span><span>Equity →</span><span>100%</span>
              </div>
            </div>

            {/* Projection table */}
            <div style={ph(isPhone, { overflowX: "auto" })}>
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "1.25rem", ...ph(isPhone, { minWidth: 520 }) }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                  {["", "Property Value", "Loan Balance", "Equity", "LTV", "Cash-Out @ 80%"].map(h => (
                    <th key={h} style={{ padding: "8px 12px", textAlign: h === "" ? "left" : "right", fontSize: 11, color: C.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[["Today", now], ["+1 Year", yr1], ["+3 Years", yr3], ["+5 Years", yr5], ["+10 Years", yr10]].map(([label, e], i) => {
                  const rowLtvColor = e.ltvPct > 85 ? C.red : e.ltvPct > 75 ? C.amber : C.green;
                  return (
                    <tr key={label} style={{ borderBottom: `1px solid ${C.border}44`, background: i === 0 ? `${C.surfaceHi}66` : "transparent" }}>
                      <td style={{ padding: "10px 12px", color: i === 0 ? C.text : C.mutedHi, fontWeight: i === 0 ? 700 : 400, fontSize: 13 }}>{label}</td>
                      <td style={{ padding: "10px 12px", ...mono, color: C.mutedHi, fontSize: 13, textAlign: "right" }}>{$c(e.futVal)}</td>
                      <td style={{ padding: "10px 12px", ...mono, color: C.muted, fontSize: 13, textAlign: "right" }}>{$c(e.futBal)}</td>
                      <td style={{ padding: "10px 12px", ...mono, color: C.blue, fontWeight: 700, fontSize: 13, textAlign: "right" }}>{$c(e.equity)}</td>
                      <td style={{ padding: "10px 12px", ...mono, color: rowLtvColor, fontWeight: 600, fontSize: 13, textAlign: "right" }}>{e.ltvPct.toFixed(1)}%</td>
                      <td style={{ padding: "10px 12px", ...mono, color: e.cashOut > 0 ? C.green : C.muted, fontSize: 13, textAlign: "right" }}>{e.cashOut > 0 ? $c(e.cashOut) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>

            {/* PMI milestone */}
            {showsPmiBox(client.loanProgram, pmiMonths) && (
              <div style={{ padding: "0.75rem 1rem", borderRadius: 8, background: pmiMonths === 0 ? C.greenBg : C.amberBg, borderLeft: `3px solid ${pmiMonths === 0 ? C.green : C.amber}` }}>
                {pmiMonths === 0
                  ? <span style={{ color: C.green, fontSize: 13, fontWeight: 600 }}>✓ LTV already below 80% — no PMI exposure</span>
                  : <span style={{ color: C.amber, fontSize: 13 }}>
                      <strong style={{ color: C.amber }}>PMI removal:</strong> LTV drops below 80% in approximately <strong style={{ color: C.amber }}>{pmiMonths < 12 ? `${pmiMonths} months` : `${(pmiMonths / 12).toFixed(1)} years`}</strong> (combined paydown + appreciation at 3.5%/yr)
                    </span>
                }
              </div>
            )}
          </div>
        );
      })()}

      {/* ── Personal ──────────────────────────────────────────────────── */}
      {(() => {
        const rows = personalRows(client.personal);
        const next = occasionsFor(client, localToday(), 366)[0] || null;
        return (
          <div data-testid="personal-card" style={{ ...card, marginTop: "1.5rem" }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: "1rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>Personal</h3>
            {next && (
              <div style={{ marginBottom: "1rem", fontSize: 14, color: C.mutedHi }}>
                <span style={{ color: C.muted }}>Next date: </span>
                <strong style={{ color: C.text }}>{occasionText(next)}</strong> · {dayLabel(next.date)} ({awayLabel(next.daysAway).toLowerCase()})
              </div>
            )}
            {rows.length > 0 ? (
              <div style={{ display: "grid", gridTemplateColumns: gridCols(3, isPhone), gap: "1.25rem" }}>
                {rows.map(([label, val]) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>{label}</div>
                    <div style={{ color: C.text, fontSize: 14 }}>{val}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: C.muted, fontSize: 13 }}>No personal details yet. Add a birthday, an anniversary or family with Edit.</div>
            )}
            <div style={{ color: C.muted, fontSize: 12, marginTop: "1rem" }}>For reminders only. Never used in the numbers.</div>
          </div>
        );
      })()}

      {client.notes && (
        <div style={{ ...card, marginTop: "1rem", borderLeft: `3px solid ${C.amber}` }}>
          <div style={{ fontSize: 11, color: C.amber, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Notes</div>
          <div style={{ color: C.text, fontSize: 14 }}>{client.notes}</div>
        </div>
      )}

      <ClientCalls clientId={client.id} />
    </div>
  );
};

// The calls logged for this client (Charlie's "with your notes" and the Sweeps page's Log contact), newest first. The notes are the
// broker's own words, shown here and nowhere else (spec 5.4), as plain text.
const ClientCalls = ({ clientId }) => {
  const [state, setState] = useState({ calls: null, error: null });
  useEffect(() => {
    let live = true;
    setState({ calls: null, error: null });
    loadCalls(fetch, clientId).then((r) => { if (live) setState(r.ok ? { calls: r.calls, error: null } : { calls: [], error: r.error }); });
    return () => { live = false; };
  }, [clientId]);
  const { calls, error } = state;
  return (
    <div data-testid="client-calls" style={{ ...card, marginTop: "1rem" }}>
      <div style={{ fontSize: 11, color: C.amber, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 8 }}>Calls</div>
      {calls === null ? <div style={{ color: C.muted, fontSize: 13 }}>Loading…</div>
        : error ? <div style={{ color: C.red, fontSize: 13 }}>{error}</div>
        : calls.length === 0 ? <div style={{ color: C.muted, fontSize: 13 }}>No calls logged yet.</div>
        : calls.map((c, i) => (
          <div key={c.key} style={{ padding: "8px 0", borderTop: i ? `1px solid ${C.border}` : "none" }}>
            <div style={{ display: "flex", gap: 10, alignItems: "baseline", fontSize: 13 }}>
              <span style={{ ...mono, color: C.muted }}>{c.date}</span>
              <span style={{ color: c.outcome === "reached" ? C.green : C.amber, fontWeight: 600 }}>{c.label}</span>
            </div>
            {c.notes && <div style={{ color: C.text, fontSize: 14, marginTop: 4, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{c.notes}</div>}
          </div>
        ))}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Rate Watch
// ---------------------------------------------------------------------------
const RateWatch = ({ rates, ratesLoading, fetchRates, lastFetched, ratesError, treasury, clients = [] }) => {
  const isPhone = useIsPhone();
  const closest = closestToTarget(clients);
  const shortWord = { handled: "Contacted", already_below: "Already below", unpriceable: "No estimate", no_rates: "No estimate" };
  return (
  <div style={{ animation: "fadeIn 0.35s ease", maxWidth: 640 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", ...ph(isPhone, { flexWrap: "wrap", gap: 12 }) }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text }}>Rate Watch</h1>
      <button onClick={fetchRates} disabled={ratesLoading} style={{ ...btnPrimary, display: "flex", alignItems: "center", gap: 8, opacity: ratesLoading ? 0.6 : 1 }}>
        <Icon name="refresh" size={14} color="#000" />
        {ratesLoading ? "Fetching..." : "Refresh Now"}
      </button>
    </div>
    <TreasuryWidget treasury={treasury} />
    {ratesError && (
      <div style={{ ...card, background: C.redBg, borderColor: "#4a1414", color: C.red, marginBottom: "1rem", display: "flex", gap: 10, alignItems: "center" }}>
        <Icon name="alert" size={16} color={C.red} /> {ratesError}
      </div>
    )}
    {rates && (
      <div style={{ ...card, background: C.amberBg, borderColor: "#3a2800" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem", ...ph(isPhone, { flexWrap: "wrap", gap: 4 }) }}>
          <span style={{ fontSize: 12, color: C.amber, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>
            {rates.source?.startsWith("Estimated") ? "Estimated Rates" : "Daily Mortgage Rates"}
          </span>
          <span style={{ fontSize: 12, color: C.muted }}>Source: {rates.source}</span>
        </div>
        {[["30-Year Fixed", rates.rate_30yr_fixed], ["15-Year Fixed", rates.rate_15yr_fixed], ["5/1 ARM", rates.rate_5_1_arm]].map(([label, val]) => (
          <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem 0", borderBottom: `1px solid #2a1800` }}>
            <div style={{ color: C.text, fontWeight: 600 }}>{label}</div>
            <div style={{ ...mono, fontSize: 32, fontWeight: 700, color: C.amber }}>{$r(val)}</div>
          </div>
        ))}
        {lastFetched && <div style={{ textAlign: "center", color: C.muted, fontSize: 12, marginTop: 12 }}>Last updated: {lastFetched.toLocaleTimeString()}</div>}
      </div>
    )}
    {closest.length > 0 && (
      <div style={{ ...card, marginTop: "1rem" }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: "1rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>Closest to target</h3>
        {closest.map((c, i) => (
          <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "0.75rem 0", borderTop: i ? `1px solid ${C.border}` : "none", ...ph(isPhone, { flexWrap: "wrap", gap: 4 }) }}>
            <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
              <div style={{ color: C.text, fontWeight: 600, fontSize: 14 }}>{c.name}{c.target.ownerName ? ` · ${c.target.ownerName}` : ""}</div>
              <div style={{ color: C.muted, fontSize: 12 }}>Target {c.target.rate.toFixed(3)}%</div>
            </div>
            <div style={{ textAlign: "right" }}>
              {c.target.state === "at_target" ? (
                <div style={{ color: C.green, fontWeight: 700, fontSize: 14 }}>At target</div>
              ) : c.target.state === "watching" ? (
                <>
                  <div style={{ ...mono, color: C.text, fontSize: 14, fontWeight: 600 }}>Est. {c.target.estRate.toFixed(3)}%</div>
                  <div style={{ color: C.muted, fontSize: 12 }}>Gap {c.target.gap.toFixed(3)}</div>
                </>
              ) : (
                <div style={{ color: C.muted, fontSize: 13 }}>{shortWord[c.target.state] || ""}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
  );
};

// ---------------------------------------------------------------------------
// Shared client form (Add + Edit)
// ---------------------------------------------------------------------------
const EMPTY_FORM = { name: "", email: "", phone: "", loanType: "30yr_fixed", currentRate: "", loanBalance: "", propertyValue: "", closeDate: "", creditScore: "", notes: "", doNotEmail: false,
  loanProgram: "", monthlyMi: "", originalAmount: "", originalValue: "", propertyZip: "", occupancy: "",
  personal: personalToForm(null) };

// The six upgrade keys are always sent: a key left out of a PUT keeps the stored value, "" or null clears it.
const numOrNull = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
const upgradeFields = (form) => ({
  loanProgram:    form.loanProgram || "",
  monthlyMi:      numOrNull(form.monthlyMi),
  originalAmount: numOrNull(form.originalAmount),
  originalValue:  numOrNull(form.originalValue),
  propertyZip:    (form.propertyZip || "").trim(),
  occupancy:      form.occupancy || "",
});
// The personal details as the server takes them (personal.mjs); the form has already checked them.
const personalField = (form) => ({ personal: formToPersonal(form.personal).value });
// What a refused save says about the personal details, for the form to show: { personal: "why" }, or null.
const personalRefusal = (data) => (data && data.errors && typeof data.errors.personal === "string" ? { personal: data.errors.personal } : null);

function clientToForm(c) {
  return {
    name:          c.name || "",
    email:         c.email || "",
    phone:         c.phone || "",
    loanType:      c.loanType || "30yr_fixed",
    currentRate:   c.currentRate != null ? String(c.currentRate) : "",
    loanBalance:   c.loanBalance != null ? String(c.loanBalance) : "",
    propertyValue: c.propertyValue != null ? String(c.propertyValue) : "",
    closeDate:     c.closeDate || "",
    // A defaulted 700 is not a known score: show it blank so saving doesn't make it "known".
    creditScore:   c.creditScore != null && c.creditScoreKnown !== false ? String(c.creditScore) : "",
    notes:         c.notes || "",
    doNotEmail:    c.doNotEmail === true,
    loanProgram:    c.loanProgram || "",
    monthlyMi:      c.monthlyMi != null ? String(c.monthlyMi) : "",
    originalAmount: c.originalAmount != null ? String(c.originalAmount) : "",
    originalValue:  c.originalValue != null ? String(c.originalValue) : "",
    propertyZip:    c.propertyZip || "",
    occupancy:      c.occupancy || "",
    personal:       personalToForm(c.personal),
  };
}

const ClientForm = ({ initial, onSave, onCancel, title, saving }) => {
  const isPhone = useIsPhone();
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  // Personal: open when the client already has some, closed (one line) when not.
  const P = form.personal || personalToForm(null);
  const [showPersonal, setShowPersonal] = useState(() => personalRows(formToPersonal(P).value).length > 0);
  const setP = (k, v) => setForm(p => ({ ...p, personal: { ...(p.personal || personalToForm(null)), [k]: v } }));
  const setChild = (i, patch) => setP("children", P.children.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Required";
    if (!form.currentRate || isNaN(+form.currentRate)) e.currentRate = "Valid rate required";
    if (!form.loanBalance || isNaN(+form.loanBalance)) e.loanBalance = "Valid balance required";
    if (!form.propertyValue || isNaN(+form.propertyValue)) e.propertyValue = "Required";
    const personal = formToPersonal(P);
    if (personal.error) e.personal = personal.error;
    return e;
  };

  const submit = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); if (e.personal) setShowPersonal(true); return; }
    setErrors({});
    // a save the server refused over the personal details comes back as { personal: "why" }
    const refused = await onSave(form);
    if (refused && refused.personal) { setErrors({ personal: refused.personal }); setShowPersonal(true); }
  };

  const lbl = { display: "block", fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" };
  // A month and a day, as two picks; a day the new month does not have is cleared.
  const picks = (value, onChange, name) => (
    <>
      <select aria-label={`${name} month`} value={value.m}
        onChange={e => onChange({ m: e.target.value, d: Number(value.d) > daysInMonth(e.target.value) ? "" : value.d })} style={{ ...inputStyle, flex: 3, minWidth: 0 }}>
        <option value="">Month</option>
        {MONTH_NAMES.map((n, i) => <option key={n} value={String(i + 1)}>{n}</option>)}
      </select>
      <select aria-label={`${name} day`} value={value.d} onChange={e => onChange({ ...value, d: e.target.value })} style={{ ...inputStyle, flex: 2, minWidth: 0 }}>
        <option value="">Day</option>
        {Array.from({ length: daysInMonth(value.m) }, (_, i) => <option key={i + 1} value={String(i + 1)}>{i + 1}</option>)}
      </select>
    </>
  );
  const yearInput = (value, onChange, name) => (
    <input aria-label={name} placeholder="Year (optional)" inputMode="numeric" maxLength={4} value={value} onChange={e => onChange(e.target.value)} style={{ ...inputStyle, flex: 3, minWidth: 0 }} />
  );
  const pDate = (key, label, yearKey) => (
    <div>
      <label style={lbl}>{label}</label>
      <div style={{ display: "flex", gap: 8 }}>
        {picks(P[key], v => setP(key, v), label)}
        {yearKey && yearInput(P[yearKey], v => setP(yearKey, v), `${label} year`)}
      </div>
    </div>
  );
  const pField = (key, label, placeholder, maxLength, type = "text") => (
    <div>
      <label style={lbl}>{label}</label>
      <input type={type} aria-label={label} placeholder={placeholder} maxLength={maxLength} value={P[key]} onChange={e => setP(key, e.target.value)} style={{ ...inputStyle }} />
    </div>
  );

  const select = (key, label, options) => (
    <div>
      <label style={{ display: "block", fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</label>
      <select value={form[key]} onChange={e => set(key, e.target.value)} style={{ ...inputStyle }}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );

  const field = (key, label, placeholder, type = "text") => (
    <div>
      <label style={{ display: "block", fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</label>
      <input type={type} placeholder={placeholder} value={form[key]} onChange={e => set(key, e.target.value)} style={{ ...inputStyle, borderColor: errors[key] ? C.red : C.border }} />
      {errors[key] && <div style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{errors[key]}</div>}
    </div>
  );

  return (
    <div style={{ animation: "fadeIn 0.35s ease", maxWidth: 620 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, marginBottom: "1.5rem" }}>{title}</h1>
      <div style={{ ...card }}>
        <div style={{ display: "grid", gridTemplateColumns: gridCols(2, isPhone), gap: "1.25rem", marginBottom: "1.25rem" }}>
          {field("name", "Full Name", "John & Jane Smith")}
          {field("email", "Email", "jsmith@email.com", "email")}
          {field("phone", "Phone", "(555) 000-0000", "tel")}
          <div>
            <label style={{ display: "block", fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>Loan Type</label>
            <select value={form.loanType} onChange={e => set("loanType", e.target.value)} style={{ ...inputStyle }}>
              <option value="30yr_fixed">30-Year Fixed</option>
              <option value="15yr_fixed">15-Year Fixed</option>
              <option value="5_1_arm">5/1 ARM</option>
            </select>
          </div>
          {select("loanProgram", "Loan Program", PROGRAM_OPTIONS)}
          {field("monthlyMi", "Monthly Mortgage Insurance ($)", "leave blank if you don't know", "number")}
          {field("originalAmount", "Original Loan Amount ($)", "400000", "number")}
          {field("originalValue", "Original Home Value ($)", "500000", "number")}
          {field("propertyZip", "Property ZIP", "85254")}
          {select("occupancy", "Occupancy", OCCUPANCY_OPTIONS)}
          {field("currentRate", "Current Rate (%)", "7.25", "number")}
          {field("loanBalance", "Remaining Balance ($)", "350000", "number")}
          {field("propertyValue", "Property Value ($) — today's value, if you know it", "500000", "number")}
          {field("creditScore", "Credit Score", "760", "number")}
          {field("closeDate", "Original Close Date", "", "date")}
        </div>
        <div style={{ marginBottom: "1.5rem" }}>
          <label style={{ display: "block", fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>Notes</label>
          <textarea placeholder="Notes about this client…" value={form.notes} onChange={e => set("notes", e.target.value)} rows={3} style={{ ...inputStyle, resize: "vertical" }} />
        </div>
        {/* Personal: optional, typed by hand, for reminders only (never priced, never imported). */}
        <div data-testid="personal-section" style={{ borderTop: `1px solid ${C.border}`, paddingTop: "1.25rem", marginBottom: "1.5rem" }}>
          <button type="button" onClick={() => setShowPersonal(s => !s)} aria-expanded={showPersonal}
            style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", color: C.text, fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>
            {showPersonal ? "▾" : "▸"} Personal <span style={{ color: C.muted, fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>(optional)</span>
          </button>
          <div style={{ color: C.muted, fontSize: 13, marginTop: 6 }}>Birthdays, anniversaries and family, for reminders only. Never used in the numbers.</div>
          {errors.personal && <div role="alert" style={{ color: C.red, fontSize: 13, marginTop: 8 }}>{errors.personal}</div>}
          {showPersonal && (
            <div style={{ marginTop: "1.25rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: gridCols(2, isPhone), gap: "1.25rem", marginBottom: "1.25rem" }}>
                {pDate("birthday", "Birthday")}
                <div>
                  <label style={lbl}>Preferred contact</label>
                  <select aria-label="Preferred contact" value={P.preferredContact} onChange={e => setP("preferredContact", e.target.value)} style={{ ...inputStyle }}>
                    {CONTACT_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
                {pField("spouseName", "Spouse / co-borrower", "Their name", 120)}
                {pDate("spouseBirthday", "Spouse's birthday")}
                {pDate("anniversary", "Wedding anniversary", "anniversaryYear")}
                {pField("purchaseDate", "Home purchase date", "", undefined, "date")}
                {pField("referredBy", "Referred by", "Who sent them to you", 120)}
                {pField("pets", "Pets", "Names", 200)}
                {pField("retirementYear", "Planned retirement year", "2041", 4)}
              </div>
              <label style={lbl}>Children</label>
              {P.children.map((child, i) => (
                <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center", flexWrap: isPhone ? "wrap" : "nowrap" }}>
                  <input aria-label={`Child ${i + 1} name`} placeholder="Name" maxLength={60} value={child.name} onChange={e => setChild(i, { name: e.target.value })}
                    style={{ ...inputStyle, flex: 4, minWidth: isPhone ? "100%" : 0 }} />
                  {picks(child.birthday, b => setChild(i, { birthday: b }), `Child ${i + 1} birthday`)}
                  {yearInput(child.birthYear, v => setChild(i, { birthYear: v }), `Child ${i + 1} birth year`)}
                  <button type="button" aria-label={`Remove child ${i + 1}`} onClick={() => setP("children", P.children.filter((_, j) => j !== i))}
                    style={{ ...btnGhost, padding: "9px 12px", flex: isPhone ? "1 0 100%" : "none" }}>Remove</button>
                </div>
              ))}
              {P.children.length < MAX_CHILDREN && (
                <button type="button" onClick={() => setP("children", [...P.children, { ...EMPTY_CHILD, birthday: { m: "", d: "" } }])} style={{ ...btnGhost, padding: "9px 14px" }}>+ Add child</button>
              )}
            </div>
          )}
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1.5rem", color: C.mutedHi, fontSize: 14, cursor: "pointer" }}>
          <input type="checkbox" checked={!!form.doNotEmail} onChange={e => set("doNotEmail", e.target.checked)} style={{ width: 18, height: 18, accentColor: C.amber }} />
          Do not email this client
        </label>
        <div style={{ display: "flex", gap: "1rem" }}>
          <button onClick={submit} disabled={saving} style={{ ...btnPrimary, opacity: saving ? 0.6 : 1 }}>
            {saving ? "Saving…" : "Save Client"}
          </button>
          <button onClick={onCancel} style={btnGhost}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

// Add Client (POST)
const AddClient = ({ setClients, setView }) => {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (form) => {
    setSaving(true);
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name:          form.name,
          email:         form.email,
          phone:         form.phone,
          loanType:      form.loanType,
          currentRate:   parseFloat(form.currentRate),
          loanBalance:   parseFloat(form.loanBalance),
          propertyValue: parseFloat(form.propertyValue),
          closeDate:     form.closeDate,
          creditScore:   creditScoreForPost(form.creditScore),
          notes:         form.notes,
          doNotEmail:    form.doNotEmail === true,
          ...upgradeFields(form),
          ...personalField(form),
        }),
      });
      const data = await res.json();
      if (!data.success && personalRefusal(data)) return personalRefusal(data);
      if (!data.success) throw new Error(JSON.stringify(data.errors));
      setClients(prev => [...prev, data.client]);
      setSaved(true);
      setTimeout(() => { setSaved(false); setView("clients"); }, 1200);
    } catch (err) {
      console.error("Add client error:", err);
    } finally {
      setSaving(false);
    }
  };

  if (saved) return (
    <div style={{ animation: "fadeIn 0.35s ease", maxWidth: 620 }}>
      <div style={{ ...card, background: C.greenBg, borderColor: "#0f4a25", color: C.green, display: "flex", gap: 10, alignItems: "center" }}>
        <Icon name="check" size={16} color={C.green} /> Client saved! Redirecting…
      </div>
    </div>
  );

  return (
    <ClientForm
      title="Add New Client"
      initial={EMPTY_FORM}
      onSave={handleSave}
      onCancel={() => setView("clients")}
      saving={saving}
    />
  );
};

// Edit Client (PUT)
const EditClient = ({ client, setClients, setSelected, setView }) => {
  const [saving, setSaving] = useState(false);

  const handleSave = async (form) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/clients/${client.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name:          form.name,
          email:         form.email,
          phone:         form.phone,
          loanType:      form.loanType,
          currentRate:   parseFloat(form.currentRate),
          loanBalance:   parseFloat(form.loanBalance),
          propertyValue: parseFloat(form.propertyValue),
          closeDate:     form.closeDate,
          creditScore:   creditScoreForPost(form.creditScore),
          notes:         form.notes,
          doNotEmail:    form.doNotEmail === true,
          ...upgradeFields(form),
          ...personalField(form),
        }),
      });
      const data = await res.json();
      if (!data.success && personalRefusal(data)) return personalRefusal(data);
      if (!data.success) throw new Error(JSON.stringify(data.errors));
      setClients(prev => prev.map(c => c.id === client.id ? data.client : c));
      setSelected(data.client);
      setView("client-detail");
    } catch (err) {
      console.error("Edit client error:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ClientForm
      title={`Edit — ${client.name}`}
      initial={clientToForm(client)}
      onSave={handleSave}
      onCancel={() => setView("client-detail")}
      saving={saving}
    />
  );
};

// ---------------------------------------------------------------------------
// My Team view (broker only)
// ---------------------------------------------------------------------------
const MyTeam = ({ setView, setSelectedLO, billingOn }) => {
  const isPhone = useIsPhone();
  const [los, setLos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ firstName: "", lastName: "", email: "" });
  const [inviting, setInviting] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [removeError, setRemoveError] = useState("");

  useEffect(() => {
    fetch("/api/org/los")
      .then(r => r.ok ? r.json() : { los: [] })
      .then(data => setLos(Array.isArray(data.los) ? data.los : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const sendInvite = async (e) => {
    e.preventDefault();
    setInviting(true);
    setInviteError("");
    setInviteSuccess("");
    try {
      const res = await fetch("/api/auth/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inviteForm),
      });
      const data = await res.json();
      if (!res.ok) { setInviteError(data.message || data.error || "Failed to send invite"); return; }
      setInviteSuccess(`Invitation sent to ${inviteForm.email}`);
      setInviteForm({ firstName: "", lastName: "", email: "" });
      // Refresh LO list
      const r2 = await fetch("/api/org/los");
      if (r2.ok) { const d2 = await r2.json(); setLos(Array.isArray(d2.los) ? d2.los : []); }
    } catch {
      setInviteError("Network error — please try again");
    } finally {
      setInviting(false);
    }
  };

  const setF = (k, v) => setInviteForm(p => ({ ...p, [k]: v }));

  // Remove an accepted loan officer or cancel a pending invitation, after a confirm; then the list is read again.
  const removeLo = async (lo) => {
    if (lo.role === "broker") return;
    if (!window.confirm(removeConfirmText(lo, { billingOn }))) return;
    setRemoveError("");
    try {
      const res = await fetch(`/api/org/los/${lo.id}`, { method: "DELETE" });
      let data = null;
      try { data = await res.json(); } catch { /* no body */ }
      if (!res.ok) { setRemoveError((data && (data.message || data.error)) || "Couldn't remove that person — please try again"); return; }
      const r2 = await fetch("/api/org/los");
      if (r2.ok) { const d2 = await r2.json(); setLos(Array.isArray(d2.los) ? d2.los : []); }
    } catch {
      setRemoveError("Network error — please try again");
    }
  };

  return (
    <div style={{ animation: "fadeIn 0.35s ease" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", ...ph(isPhone, { flexWrap: "wrap", gap: 12 }) }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text }}>My Team</h1>
        <button onClick={() => { setShowInvite(p => !p); setInviteSuccess(""); setInviteError(""); }} style={{ ...btnPrimary, display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name="plus" size={14} color="#000" /> Invite Loan Officer
        </button>
      </div>

      {showInvite && (
        <div style={{ ...card, marginBottom: "1.5rem", borderColor: C.amber }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: "1rem" }}>Invite a Loan Officer</h3>
          {inviteSuccess && (
            <div style={{ background: C.greenBg, border: `1px solid #0f4a25`, borderRadius: 8, padding: "10px 14px", color: C.green, fontSize: 13, marginBottom: "1rem", display: "flex", gap: 8, alignItems: "center" }}>
              <Icon name="check" size={14} color={C.green} /> {inviteSuccess}
            </div>
          )}
          {inviteError && (
            <div style={{ background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "10px 14px", color: C.red, fontSize: 13, marginBottom: "1rem" }}>
              {inviteError}
            </div>
          )}
          <form onSubmit={sendInvite}>
            <div style={{ display: "grid", gridTemplateColumns: gridCols(3, isPhone), gap: "1rem", marginBottom: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>First Name</label>
                <input value={inviteForm.firstName} onChange={e => setF("firstName", e.target.value)} style={inputStyle} placeholder="Jane" disabled={inviting} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>Last Name</label>
                <input value={inviteForm.lastName} onChange={e => setF("lastName", e.target.value)} style={inputStyle} placeholder="Smith" disabled={inviting} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>Email</label>
                <input type="email" value={inviteForm.email} onChange={e => setF("email", e.target.value)} style={inputStyle} placeholder="jane@brokerage.com" disabled={inviting} />
              </div>
            </div>
            <div style={{ display: "flex", gap: "1rem" }}>
              <button type="submit" disabled={inviting} style={{ ...btnPrimary, opacity: inviting ? 0.6 : 1 }}>
                {inviting ? "Sending…" : "Send Invitation"}
              </button>
              <button type="button" onClick={() => setShowInvite(false)} style={btnGhost}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {removeError && (
        <div style={{ background: C.redBg, border: `1px solid #4a1414`, borderRadius: 8, padding: "10px 14px", color: C.red, fontSize: 13, marginBottom: "1rem" }}>
          {removeError}
        </div>
      )}
      <div style={{ ...card, padding: 0, overflow: "hidden", ...ph(isPhone, { overflowX: "auto" }) }}>
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center", color: C.muted }}>Loading team…</div>
        ) : los.length === 0 ? (
          <div style={{ padding: "3rem", textAlign: "center", color: C.muted }}>No loan officers yet. Invite your first LO above.</div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", ...ph(isPhone, { minWidth: 620 }) }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                {["Name", "Email", "Clients", "Status", "Action"].map(h => (
                  <th key={h} style={{ padding: "12px 16px", textAlign: "left", color: C.muted, fontSize: 12, fontWeight: 600, letterSpacing: "0.5px", textTransform: "uppercase" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {los.map((lo, i) => (
                <tr key={lo.id} style={{ borderBottom: `1px solid ${C.border}`, background: i % 2 === 0 ? "transparent" : `${C.surfaceHi}44` }}>
                  <td style={{ padding: "14px 16px", fontWeight: 600, color: C.text }}>{lo.firstName} {lo.lastName}</td>
                  <td style={{ padding: "14px 16px", color: C.mutedHi, fontSize: 13 }}>{lo.email}</td>
                  <td style={{ padding: "14px 16px", ...mono, color: C.text }}>{lo.clientCount ?? 0}</td>
                  <td style={{ padding: "14px 16px" }}>
                    {lo.inviteAccepted
                      ? <span style={{ background: C.greenBg, color: C.green, borderRadius: 6, padding: "3px 10px", fontSize: 12, fontWeight: 700 }}>Active</span>
                      : <span style={{ background: C.amberBg, color: C.amber, borderRadius: 6, padding: "3px 10px", fontSize: 12, fontWeight: 700 }}>Invite Pending</span>
                    }
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <button
                      onClick={() => { setSelectedLO(lo); setView("lo-portal"); }}
                      style={{ background: C.surfaceHi, border: `1px solid ${C.border}`, borderRadius: 7, padding: "6px 14px", color: C.mutedHi, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}
                    >
                      View Portal
                    </button>
                    {lo.role !== "broker" && (
                      <button
                        onClick={() => removeLo(lo)}
                        style={{ background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 13, marginLeft: 12 }}
                      >
                        {lo.inviteAccepted ? "Remove" : "Cancel invitation"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// LO Portal view (broker only)
// ---------------------------------------------------------------------------
const LOPortal = ({ lo, rates, setView }) => {
  const isPhone = useIsPhone();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alertedClients, setAlertedClients] = useState({});
  const [confirmAlert, setConfirmAlert] = useState(null);
  const [alertToast, setAlertToast] = useState("");

  useEffect(() => {
    fetch(`/api/org/los/${lo.id}/clients`)
      .then(r => r.ok ? r.json() : [])
      .then(data => setClients(Array.isArray(data) ? data : (data.clients || [])))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [lo.id]);

  const scored = clients.map(c => ({ ...c, a: withGovGuard(analyze(pricedToday(c), rates), c.loanProgram) }));

  const sendAlert = async (client) => {
    const a = client.a;
    try {
      await fetch("/api/org/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loId: lo.id, clientId: client.id, monthlySavings: a?.monthlySavings }),
      });
      setAlertedClients(prev => ({ ...prev, [client.id]: true }));
      setConfirmAlert(null);
      setAlertToast(`Alert sent to ${lo.firstName} ${lo.lastName}`);
      setTimeout(() => setAlertToast(""), 3000);
    } catch { /* silent */ }
  };

  return (
    <div style={{ animation: "fadeIn 0.35s ease" }}>
      {alertToast && (
        <div style={{ position: "fixed", top: 20, right: 20, background: C.greenBg, border: `1px solid #0f4a25`, borderRadius: 10, padding: "12px 20px", color: C.green, fontWeight: 600, fontSize: 14, zIndex: 2000, display: "flex", gap: 8, alignItems: "center" }}>
          <Icon name="check" size={14} color={C.green} /> {alertToast}
        </div>
      )}

      <button onClick={() => setView("team")} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 14, marginBottom: "1.5rem", fontFamily: "inherit" }}>
        <Icon name="arrow" size={14} /> My Team
      </button>

      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, marginBottom: 4 }}>{lo.firstName} {lo.lastName}'s Clients</h1>
        <div style={{ color: C.muted, fontSize: 14 }}>{lo.clientCount ?? clients.length} clients</div>
      </div>

      <div style={{ ...card, padding: 0, overflow: "hidden", ...ph(isPhone, { overflowX: "auto" }) }}>
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center", color: C.muted }}>Loading clients…</div>
        ) : scored.length === 0 ? (
          <div style={{ padding: "3rem", textAlign: "center", color: C.muted }}>This LO has no clients yet.</div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", ...ph(isPhone, { minWidth: 760 }) }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                {["Client", "Loan Type", "Current Rate", "Monthly Savings", "Status", "Action"].map(h => (
                  <th key={h} style={{ padding: "12px 16px", textAlign: "left", color: C.muted, fontSize: 12, fontWeight: 600, letterSpacing: "0.5px", textTransform: "uppercase" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {scored.map((c, i) => (
                <tr key={c.id} style={{ borderBottom: `1px solid ${C.border}`, background: i % 2 === 0 ? "transparent" : `${C.surfaceHi}44` }}>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ fontWeight: 600, color: C.text, fontSize: 14 }}>{c.name}</div>
                    <div style={{ fontSize: 12, color: C.muted }}>{c.email}</div>
                  </td>
                  <td style={{ padding: "14px 16px", color: C.mutedHi, fontSize: 13 }}>{LOAN_LABELS[c.loanType]}</td>
                  <td style={{ padding: "14px 16px", ...mono, color: C.red, fontWeight: 600 }}>{$r(c.currentRate)}</td>
                  <td style={{ padding: "14px 16px", ...mono, color: c.a?.monthlySavings > 0 ? C.green : C.muted, fontWeight: 700 }}>{c.a ? $c(c.a.monthlySavings) : "—"}</td>
                  <td style={{ padding: "14px 16px" }}><PriorityBadge priority={c.a?.priority} good={c.a?.good} /></td>
                  <td style={{ padding: "14px 16px" }}>
                    {c.a?.good && (
                      alertedClients[c.id] ? (
                        <span style={{ color: C.green, fontSize: 12, fontWeight: 600 }}>✓ Alerted</span>
                      ) : confirmAlert === c.id ? (
                        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                          <button onClick={() => sendAlert(c)} style={{ background: C.amber, color: "#000", border: "none", borderRadius: 6, padding: "5px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Confirm</button>
                          <button onClick={() => setConfirmAlert(null)} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>Cancel</button>
                        </div>
                      ) : (
                        <button onClick={() => setConfirmAlert(c.id)} style={{ background: C.amberBg, border: `1px solid #3a2800`, borderRadius: 6, padding: "5px 12px", color: C.amber, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                          Alert LO
                        </button>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// App root
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Sweeps — AI opportunity engine (results computed server-side, deterministic)
// ---------------------------------------------------------------------------
const LENS_META = {
  rate_term:    { label: "Rate & Term", color: C.amber,  bg: C.amberBg },
  cash_out:     { label: "Cash-Out",    color: C.green,  bg: C.greenBg },
  arm_to_fixed: { label: "ARM → Fixed", color: C.blue,   bg: "#0b1f3a" },
  term_swap:    { label: "Term Swap",   color: C.purple, bg: "#1a1230" },
  fha_to_conv:    { label: "FHA → Conventional", color: C.green,  bg: C.greenBg },
  fha_streamline: { label: "FHA Streamline",         color: C.amber,  bg: C.amberBg },
  va_irrrl:       { label: "VA IRRRL",               color: C.blue,   bg: "#0b1f3a" },
  usda_to_conv:   { label: "USDA → Conventional", color: C.purple, bg: "#1a1230" },
  drop_pmi:       { label: "Drop PMI",               color: C.muted,  bg: C.surfaceHi },
};
const NewChip = () => <span style={{ background: C.amberBg, color: C.amber, borderRadius: 6, padding: "3px 9px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>New</span>;
const PRI_BADGE = {
  high:   { bg: C.redBg,   color: C.red,   label: "High" },
  medium: { bg: C.amberBg, color: C.amber, label: "Medium" },
  low:    { bg: "transparent", color: C.muted, label: "Monitor" },
};
const fmtHeadline = (o) =>
  o.unit === "%" ? `${(+o.headline).toFixed(2)}%` : (o.unit === "$/mo" ? `${$c(o.headline)}/mo` : $c(o.headline));

const SweepsView = ({ rates, clients, setSelected, setView, onClientUpdated }) => {
  const isPhone = useIsPhone();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [logged, setLogged] = useState({});

  const run = useCallback(async () => {
    if (!rates) return;
    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/sweeps", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rates }) });
      const d = await res.json();
      if (d.success) setData(d); else setError(d.error || "Sweep failed");
    } catch { setError("Server error running the sweep"); }
    finally { setLoading(false); }
  }, [rates]);

  useEffect(() => { if (rates && !data) run(); }, [rates, data, run]);

  const openClient = (id) => { const c = clients.find(x => x.id === id); if (c) { setSelected(c); setView("client-detail"); } };
  const logContact = async (id) => {
    try {
      const res = await fetch(`/api/clients/${id}/contact`, { method: "POST" });
      const d = await res.json();
      if (d.success) {
        setLogged(p => ({ ...p, [id]: true }));
        if (d.client && onClientUpdated) onClientUpdated(d.client);   // the call handles a target: "At target" leaves the list
      }
    } catch { /* ignore */ }
  };

  return (
    <div style={{ animation: "fadeIn 0.3s ease", maxWidth: 960 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", ...ph(isPhone, { flexWrap: "wrap", gap: 12 }) }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Sweeps</h1>
          <div style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>Scans your whole book for refinance, cash-out, ARM, and term opportunities — plus 6-month check-ins.</div>
        </div>
        <button onClick={run} disabled={loading || !rates} style={{ display: "flex", alignItems: "center", gap: 8, background: C.amber, color: "#0f2040", border: "none", borderRadius: 9, padding: "10px 18px", fontWeight: 600, fontSize: 14, cursor: loading ? "default" : "pointer", opacity: (loading || !rates) ? 0.6 : 1, fontFamily: "inherit" }}>
          <Icon name="search" size={15} color="#0f2040" />{loading ? "Sweeping…" : "Run a Sweep"}
        </button>
      </div>

      {!rates && <div style={card}>Waiting for today&rsquo;s rates…</div>}
      {error && <div style={{ ...card, borderColor: "#4a1414", color: C.red }}>{error}</div>}

      {data && (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: "1.75rem" }}>
            {Object.entries(LENS_META).map(([k, m]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 14px" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: m.color }} />
                <span style={{ fontSize: 13, color: C.mutedHi }}>{m.label}</span>
                <span style={{ ...mono, fontSize: 15, fontWeight: 700, color: m.color }}>{data.byLens?.[k] || 0}</span>
              </div>
            ))}
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 14px" }}>
              <Icon name="phone" size={13} color={C.muted} />
              <span style={{ fontSize: 13, color: C.mutedHi }}>Check-ins due</span>
              <span style={{ ...mono, fontSize: 15, fontWeight: 700, color: C.text }}>{data.counts.checkInsDue}</span>
            </div>
          </div>

          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: "0.75rem" }}>Opportunities ({data.counts.withOpportunity})</h2>
          {data.opportunities.length === 0 ? (
            <div style={{ ...card, color: C.muted }}>No strong opportunities at today&rsquo;s rates. Keep monitoring.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: "2rem" }}>
              {data.opportunities.map((r) => {
                const o = r.best; const m = LENS_META[o.lens]; const p = PRI_BADGE[o.priority];
                return (
                  <div key={r.clientId} onClick={() => openClient(r.clientId)} style={{ display: "flex", alignItems: "center", gap: 14, background: C.surface, border: `1px solid ${o.priority === "high" ? "#3a5a8a" : C.border}`, borderRadius: 11, padding: "13px 16px", cursor: "pointer", ...ph(isPhone, { flexWrap: "wrap", gap: "8px 10px", padding: "12px" }) }}>
                    <span style={{ background: m.bg, color: m.color, borderRadius: 6, padding: "3px 9px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>{m.label}</span>
                    <div style={{ flex: 1, minWidth: 0, ...ph(isPhone, { flex: "1 1 100%", order: 1 }) }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{r.name}{r.opportunities.length > 1 && <span style={{ color: C.muted, fontWeight: 400, fontSize: 12 }}>  +{r.opportunities.length - 1} more</span>}</div>
                      <div style={{ fontSize: 12.5, color: C.muted, marginTop: 2 }}>{o.detail}</div>
                    </div>
                    <div style={{ ...mono, fontSize: 16, fontWeight: 700, color: m.color, whiteSpace: "nowrap" }}>{fmtHeadline(o)}</div>
                    <span style={{ background: p.bg, color: p.color, borderRadius: 6, padding: "3px 9px", fontSize: 11, fontWeight: 700 }}>{p.label}</span>
                  </div>
                );
              })}
            </div>
          )}

          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: "0.75rem" }}>Upgrades ({data.counts.withUpgrade})</h2>
          {(data.upgrades || []).length === 0 ? (
            <div style={{ ...card, color: C.muted, marginBottom: "2rem" }}>No upgrades at today&rsquo;s rates.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: "2rem" }}>
              {data.upgrades.map((r) => {
                const o = r.bestUpgrade; const m = LENS_META[o.lens] || LENS_META.drop_pmi; const bd = badgeFor(o); const p = PRI_BADGE[bd.tone];
                return (
                  <div key={r.clientId} onClick={() => openClient(r.clientId)} style={{ display: "flex", alignItems: "center", gap: 14, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 11, padding: "13px 16px", cursor: "pointer", ...ph(isPhone, { flexWrap: "wrap", gap: "8px 10px", padding: "12px" }) }}>
                    <span style={{ background: m.bg, color: m.color, borderRadius: 6, padding: "3px 9px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>{m.label}</span>
                    {o.isNew && <NewChip />}
                    <div style={{ flex: 1, minWidth: 0, ...ph(isPhone, { flex: "1 1 100%", order: 1 }) }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{r.name}{r.upgrades.length > 1 && <span style={{ color: C.muted, fontWeight: 400, fontSize: 12 }}>  +{r.upgrades.length - 1} more</span>}</div>
                      <div style={{ fontSize: 12.5, color: C.muted, marginTop: 2 }}>{o.detail}</div>
                    </div>
                    <div style={{ ...mono, fontSize: 16, fontWeight: 700, color: m.color, whiteSpace: "nowrap" }}>{fmtHeadline(o)}</div>
                    <span style={{ background: p.bg, color: p.color, borderRadius: 6, padding: "3px 9px", fontSize: 11, fontWeight: 700 }}>{bd.label}</span>
                  </div>
                );
              })}
            </div>
          )}

          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: "0.75rem" }}>Check-ins due ({data.counts.checkInsDue})</h2>
          {data.checkIns.length === 0 ? (
            <div style={{ ...card, color: C.muted }}>Everyone has been contacted in the last 6 months.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {data.checkIns.map((r) => (
                <div key={r.clientId} style={{ display: "flex", alignItems: "center", gap: 14, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 11, padding: "12px 16px", ...ph(isPhone, { flexWrap: "wrap", gap: 10 }) }}>
                  <div style={{ flex: 1, ...ph(isPhone, { minWidth: 0 }) }}>
                    <div style={{ fontSize: 14, fontWeight: 600, cursor: "pointer" }} onClick={() => openClient(r.clientId)}>{r.name}</div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>Last touch ~{r.checkIn.monthsSince} months ago</div>
                  </div>
                  {logged[r.clientId] ? (
                    <span style={{ color: C.green, fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}><Icon name="check" size={14} color={C.green} />Logged</span>
                  ) : (
                    <button onClick={() => logContact(r.clientId)} style={{ background: C.surfaceHi, color: C.mutedHi, border: `1px solid ${C.border}`, borderRadius: 8, padding: "7px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Log contact</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Billing: the gate pages, the Billing page
// ---------------------------------------------------------------------------
const errorBox = (text) => text && <div role="alert" style={{ background: C.redBg, border: `1px solid ${C.red}`, color: C.red, borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: "1rem" }}>{text}</div>;
const textButton = { background: "none", border: "none", color: C.amber, cursor: "pointer", fontFamily: "inherit", fontSize: 13, padding: 0 };
const EXPORT_URL = "/api/billing/export.csv";

// Opens Stripe's card page (or portal): POST, then follow the address it sends back.
async function openStripe(path) {
  const res = await fetch(path, { method: "POST" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) throw new Error(data.error || "Couldn't reach the payment service. Please try again.");
  window.location.assign(data.url);
}

// The "Send feedback" panel (every signed-in user, also on the lock pages): a textarea and Send. `page` is the view id or gate screen name.
const FeedbackPanel = ({ page, onClose }) => {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const submit = async () => {
    const problem = feedbackCanSend(text);
    if (problem) { setError(problem); return; }
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: text, page }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || "Something went wrong. Please try again.");
      setSent(true); setText("");
    } catch (e) { setError(e.message || "Something went wrong. Please try again."); }
    setBusy(false);
  };
  return (
    <div style={{ ...card, padding: "1rem" }} data-testid="feedback-panel">
      {sent ? (
        <div role="status" style={{ color: C.green, fontSize: 14, lineHeight: 1.5, marginBottom: 12 }}>{FEEDBACK_THANKS}</div>
      ) : (<>
        {errorBox(error)}
        <textarea value={text} onChange={(e) => { setText(e.target.value); setError(""); }} rows={5} maxLength={FEEDBACK_MAX + 500} aria-label="Your feedback" placeholder="What's on your mind?" style={{ width: "100%", boxSizing: "border-box", background: C.bg, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: 10, fontFamily: "inherit", fontSize: 13.5, resize: "vertical", marginBottom: 12 }} />
      </>)}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {!sent && <button onClick={submit} disabled={busy} style={{ ...btnPrimary, padding: "8px 18px", opacity: busy ? 0.6 : 1 }}>Send</button>}
        <button onClick={onClose} style={textButton}>{sent ? "Close" : "Cancel"}</button>
      </div>
    </div>
  );
};

const BillingGate = ({ screen, onSignOut, onRecheck, feedbackOn }) => {
  const isPhone = useIsPhone();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const go = async (work) => {
    setBusy(true); setError("");
    try { await work(); } catch (e) { setError(e.message || "Something went wrong. Please try again."); setBusy(false); }
  };
  const addCard = () => go(() => openStripe("/api/billing/card"));
  const accept = () => go(async () => {
    const res = await fetch("/api/auth/terms/accept", { method: "POST" });
    if (!res.ok) throw new Error("Couldn't save that. Please try again.");
    await onRecheck();
    setBusy(false);
  });
  const heading = { fontSize: 20, fontWeight: 700, marginBottom: 12, color: C.text };
  const para = { color: C.muted, fontSize: 14, lineHeight: 1.6, marginBottom: "1.25rem" };
  const exportLink = <a href={EXPORT_URL} download style={{ ...textButton, textDecoration: "none" }}>Download my clients (CSV)</a>;
  const signOut = <button onClick={onSignOut} style={textButton}>Sign out</button>;
  // Send feedback only when it has an inbox (FEEDBACK_TO): otherwise there is no button at all (I2).
  const feedbackButton = feedbackOn && <button onClick={() => setFeedbackOpen((open) => !open)} style={textButton}>Send feedback</button>;
  const feedbackPanel = feedbackOn && feedbackOpen && <div style={{ marginTop: "1rem" }}><FeedbackPanel page={screen} onClose={() => setFeedbackOpen(false)} /></div>;
  return (
    <AuthCard>
      {screen === "terms" && (<>
        <div style={heading}>We've updated our terms</div>
        <div style={para}>Please read the <a href="/terms" target="_blank" rel="noreferrer" style={{ color: C.amber }}>Terms of Service</a> and <a href="/privacy" target="_blank" rel="noreferrer" style={{ color: C.amber }}>Privacy Policy</a>, then agree to keep using Broker Radar.</div>
        {errorBox(error)}
        <button onClick={accept} disabled={busy} style={{ ...btnPrimary, width: "100%", opacity: busy ? 0.6 : 1 }}>I agree</button>
        <div style={{ textAlign: "center", marginTop: "1rem" }}>{signOut}</div>
      </>)}
      {screen === "start_trial" && (<>
        <div style={heading}>Start your free trial</div>
        <div style={para}>{SPEC_LINE}</div>
        {errorBox(error)}
        <button onClick={addCard} disabled={busy} style={{ ...btnPrimary, width: "100%", opacity: busy ? 0.6 : 1 }}>Add card and start trial</button>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1rem", ...ph(isPhone, { flexWrap: "wrap", gap: 12 }) }}>{exportLink}{feedbackButton}{signOut}</div>
        {feedbackPanel}
      </>)}
      {screen === "free_ended" && (<>
        <div style={heading}>{FREE_ENDED_HEADING}</div>
        <div style={para}>{RETURNING_LINE}</div>
        {errorBox(error)}
        <button onClick={addCard} disabled={busy} style={{ ...btnPrimary, width: "100%", opacity: busy ? 0.6 : 1 }}>Add card</button>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1rem", ...ph(isPhone, { flexWrap: "wrap", gap: 12 }) }}>{exportLink}{feedbackButton}{signOut}</div>
        {feedbackPanel}
      </>)}
      {screen === "ended" && (<>
        <div style={heading}>Your subscription has ended</div>
        <div style={para}>{RETURNING_LINE}</div>
        {errorBox(error)}
        <button onClick={addCard} disabled={busy} style={{ ...btnPrimary, width: "100%", opacity: busy ? 0.6 : 1 }}>Restart subscription</button>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1rem", ...ph(isPhone, { flexWrap: "wrap", gap: 12 }) }}>{exportLink}{feedbackButton}{signOut}</div>
        {feedbackPanel}
      </>)}
      {screen === "lo_locked" && (<>
        <div style={para}>{LO_LOCKED_LINE}</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 20 }}>{feedbackButton}{signOut}</div>
        {feedbackPanel}
      </>)}
    </AuthCard>
  );
};

const BillingView = ({ billing, onRefresh }) => {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { onRefresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!billing || !billing.enabled) return null;
  const open = async (path) => {
    setBusy(true); setError("");
    try { await openStripe(path); } catch (e) { setError(e.message); setBusy(false); }
  };
  const priceLine = testerPriceLine(billing, Date.now());   // a tester month with no card: the charge adding one starts (I4)
  return (
    <div style={{ maxWidth: 560 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: "1.25rem" }}>Billing</h1>
      <div style={{ ...card }}>
        {billingLines(billing, Date.now()).map((line) => <div key={line} style={{ fontSize: 14, lineHeight: 1.6, marginBottom: 8, color: C.text }}>{line}</div>)}
        {priceLine && <div style={{ fontSize: 14, lineHeight: 1.6, marginBottom: 8, color: C.muted }}>{priceLine}</div>}
        {errorBox(error)}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: "1rem", flexWrap: "wrap" }}>
          {billing.hasCustomer
            ? <button onClick={() => open("/api/billing/portal")} disabled={busy} style={{ ...btnPrimary, opacity: busy ? 0.6 : 1 }}>Manage billing</button>
            : !billing.exempt && <button onClick={() => open("/api/billing/card")} disabled={busy} style={{ ...btnPrimary, opacity: busy ? 0.6 : 1 }}>Add card</button>}
          <a href={EXPORT_URL} download style={{ ...textButton, textDecoration: "none" }}>Download my clients (CSV)</a>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const isPhone = useIsPhone();
  const [navOpen, setNavOpen] = useState(false);   // phone only: the Sidebar as a drawer
  useEffect(() => {
    if (!isPhone) setNavOpen(false);
  }, [isPhone]);
  useEffect(() => {
    if (!navOpen) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setNavOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);
  const [authState, setAuthState] = useState("loading"); // "loading" | "unauthenticated" | "authenticated"
  const [user, setUser] = useState(null);
  const [billingPublicOn, setBillingPublicOn] = useState(false);   // GET /api/billing/public, read once at boot; a failure means off
  const [feedbackOn, setFeedbackOn] = useState(false);             // the same read: Send feedback has an inbox (FEEDBACK_TO)
  const [billingPublicRead, setBillingPublicRead] = useState(false); // that read is back (or failed): /terms and /privacy wait for it
  const [billingState, setBillingState] = useState(null);  // { access, billing, role } from /api/billing/status; null = unknown (the app shows)
  const [finishing, setFinishing] = useState(false);        // back from Stripe (?billing=done), waiting for the subscription to land
  const [bannerShut, setBannerShut] = useState(false);
  const billingReturn = useRef(null);                       // "done" | "cancelled" from the address, until the next status read uses it
  const [authView, setAuthView] = useState("login"); // "login" | "register" | "finish-signup" | "accept-invite" | "forgot" | "reset"
  const [inviteToken, setInviteToken] = useState(null);
  const [resetToken, setResetToken] = useState(null);   // from the emailed link's #reset= fragment
  const [signupToken, setSignupToken] = useState(null); // from the emailed link's #signup= fragment
  const [forgotEmail, setForgotEmail] = useState("");     // what the "Reset your password" box opens with

  const [view, showView] = useState(DEFAULT_VIEW);
  const setView = useCallback((next) => showView(viewFor(next)), []);   // the old "overview" lands on Home
  const homeLayout = useHomeLayout();                       // Home's shape: "wide" | "laptop" (Charlie docked) | "stacked"
  const [panelOpen, setPanelOpen] = useState(false);       // the corner Charlie panel, on every page but Home
  const cornerRef = useRef(null);
  const [clients, setClients] = useState([]);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [rates, setRates] = useState(null);
  const [ratesLoading, setRatesLoading] = useState(false);
  const [ratesError, setRatesError] = useState(null);
  const [lastFetched, setLastFetched] = useState(null);
  const [selected, setSelected] = useState(null);
  const [calcPrefill, setCalcPrefill] = useState(null);   // what "Open in calculator" filled in; never saved, gone when the page is left
  const [treasury, setTreasury] = useState(null);
  const [selectedLO, setSelectedLO] = useState(null);
  const [googleNotice, setGoogleNotice] = useState(null);   // the line for the Profile page after Google sent the browser back
  const [emailNotice, setEmailNotice] = useState(null);     // { text, bad } after the emailed confirm link sent the browser back
  const [profileAsk, setProfileAsk] = useState(null);       // what the profile still lacks (the Profile page's banner), null when nothing is asked
  const profileSkippedBy = useRef(null);                     // the user id that chose "Skip for now": no more asking this page visit
  const notificationOpen = useRef(false);                    // this page visit was opened from a rate notification: it lands on Home (until sign-out)

  // Google's consent screen sends the browser back to /?google=connected|denied|scope|error: open the Profile page (where the Google
  // connection is) with that line, once, and take the parameter out of the address so a reload does not repeat it.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("google")) return;
    const text = returnNotice(url.search);
    url.searchParams.delete("google");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    if (text) { setGoogleNotice(text); setView("profile"); }
  }, []);

  // Stripe sends the browser back to /?billing=done or =cancelled: remember which and take it out of the address. The status read after
  // /me (or sign-in) uses it: done waits for the subscription to land, cancelled just shows the gate again.
  useEffect(() => {
    const url = new URL(window.location.href);
    const found = url.searchParams.get("billing");
    if (found === null) return;
    url.searchParams.delete("billing");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    if (found === "done" || found === "cancelled") billingReturn.current = found;
  }, []);

  // The link mailed to a new login address sends the browser to /?emailChanged=1 (done) or =0 (did not work), signed in or not: show
  // that line once, and take the parameter out of the address.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("emailChanged")) return;
    const found = emailChangedNotice(url.search);
    url.searchParams.delete("emailChanged");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    if (found) setEmailNotice(found);
  }, []);

  // A tap on a rate notification sends the browser to /?from=notification (public/sw.js): remember it, so this visit lands on Home
  // whatever the profile still lacks (profileLanding), and take the mark out of the address so a reload does not repeat it.
  useEffect(() => {
    if (!openedFromNotification(window.location.search)) return;
    notificationOpen.current = true;
    window.history.replaceState({}, "", withoutOpenMark(window.location.href));
  }, []);

  // Where the service worker cannot move this window to Home itself, it posts a message and the page goes there: the same reload, so
  // the briefing is rebuilt with fresh rates.
  useEffect(() => {
    const workers = window.navigator && window.navigator.serviceWorker;
    if (!workers || !workers.addEventListener) return undefined;
    const onMessage = (event) => { if (isOpenMessage(event.data)) window.location.replace(OPEN_URL); };
    workers.addEventListener("message", onMessage);
    return () => workers.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    fetch("/api/billing/public")
      .then(r => r.ok ? r.json() : null)
      .then(d => { const flags = publicFlags(d); setBillingPublicOn(flags.billing); setFeedbackOn(flags.feedback); })
      .catch(() => {})
      .finally(() => setBillingPublicRead(true));
  }, []);

  // Billing status for the signed-in user; null when it can't be read (network, 5xx): the app then shows, the server gate still guards.
  const readBilling = useCallback(async () => {
    try {
      const res = await fetch("/api/billing/status");
      if (!res.ok) return null;
      const d = await res.json();
      return d && d.access ? { access: d.access, billing: d.billing ?? null, role: d.role } : null;
    } catch { return null; }
  }, []);
  const refreshBilling = useCallback(async () => { const st = await readBilling(); if (st) setBillingState(st); return st; }, [readBilling]);

  // A 402 in the middle of a session (a trial ended, a payment failed, the terms changed) shows the gate (I3): every response from
  // our /api/ goes past one watch, and a 402 reads the billing status once (a burst of them reads it once), so the gate page appears:
  // "terms" for everyone, "lo_locked" for a loan officer. One wrapper, put back as it was when App unmounts.
  useEffect(() => {
    const original = window.fetch;
    const watch = createGateWatch({ onGate: refreshBilling });
    window.fetch = async (...args) => {
      const res = await original.apply(window, args);
      watch.saw(args[0], res.status, window.location.origin);
      return res;
    };
    return () => { watch.stop(); window.fetch = original; };
  }, [refreshBilling]);

  // Profile first (round 2, item 2): with the billing status `st` read for the signed-in user `who`, one profile read when the check is
  // due (profileCheckDue: the gate open, no "Skip for now" by this user this page visit), and the landing it decides (profileLanding:
  // Profile under its banner when something is missing; otherwise the landing stays). -> { view, ask }
  const profileLandingFor = useCallback(async (who, st) => {
    const role = st?.role ?? who?.role;
    const check = { gateOpen: gateScreen(st?.access, role, st?.billing) === null, userId: who?.id ?? null, skippedBy: profileSkippedBy.current };
    const res = profileCheckDue(check) ? await loadProfile(fetch) : null;
    return profileLanding({ ...check, res, role, fromNotification: notificationOpen.current });
  }, []);

  // After sign-in (or /me): read the billing status, then show the app or a gate. Back from Stripe: read it up to 10 times, a second
  // apart, while the access is still closed (M5: the webhook may land a moment later than the broker does). Then the profile check
  // above, before the app shows, so Home never flashes first. `who` is the signed-in user.
  const enterApp = useCallback(async (who) => {
    let st = await readBilling();
    if (billingReturn.current === "done" && st) {
      setFinishing(true);
      for (let i = 0; i < 10 && stillFinishing(st); i++) {
        await new Promise((r) => setTimeout(r, 1000));
        st = (await readBilling()) || st;
      }
      setFinishing(false);
    }
    billingReturn.current = null;
    const land = await profileLandingFor(who, st);
    setProfileAsk(land.ask);
    if (land.view) setView(land.view);
    setBillingState(st);
    setBannerShut(false);
    setAuthState("authenticated");
  }, [readBilling, profileLandingFor]);

  // "I agree" on the terms page (fix pass, Ruling 36 item 3): the status is read again and, when the gate opens, the same profile
  // check as a sign-in runs before the app shows. This is every pre-billing user's first visit after billing is switched on.
  // An unreadable status leaves the gate as it was (refreshBilling's rule).
  const recheckAfterTerms = useCallback(async () => {
    const st = await readBilling();
    if (!st) return st;
    const land = await profileLandingFor(user, st);
    setProfileAsk(land.ask);
    if (land.view) setView(land.view);
    setBillingState(st);
    return st;
  }, [readBilling, profileLandingFor, user]);

  // Check for a password-reset link first, then an accept-invite token. The reset link is <site>/#reset=<token>: the token is in the
  // fragment so it never reaches the server's request log. It is taken out of the address at once, so it does not stay in the address
  // bar or the browser history; the page keeps it in state. Someone already signed in who opens the link still gets the reset page
  // (it is for whoever has the link), and a good save signs them in as that account.
  useEffect(() => {
    // Order: #signup=, #reset=, the invitation (#invite=, else a legacy ?token=), then /me. Each found link is taken out of the address
    // at once and kept in state; someone already signed in who opens one still gets that page.
    const signupFound = signupTokenFrom(window.location.hash);
    if (signupFound) {
      window.history.replaceState({}, "", window.location.pathname + window.location.search);
      setSignupToken(signupFound);
      setAuthView("finish-signup");
      setAuthState("unauthenticated");
      return;
    }
    const resetFound = resetTokenFrom(window.location.hash);
    if (resetFound) {
      window.history.replaceState({}, "", window.location.pathname + window.location.search);
      setResetToken(resetFound);
      setAuthView("reset");
      setAuthState("unauthenticated");
      return;
    }
    const inviteFound = inviteTokenFrom(window.location.hash, window.location.search);
    if (inviteFound) {
      // a fragment link is cleaned like #reset=; a legacy ?token= link goes back to the bare site
      if (inviteTokenFrom(window.location.hash, "")) window.history.replaceState({}, "", window.location.pathname + window.location.search);
      else window.history.replaceState({}, "", "/");
      setInviteToken(inviteFound);
      setAuthView("accept-invite");
      setAuthState("unauthenticated");
      return;
    }
    // Bootstrap auth
    fetch("/api/auth/me")
      .then(async (res) => {
        if (res.status === 401) { setAuthState("unauthenticated"); return; }
        const data = await res.json();
        if (data.user) { setUser(data.user); await enterApp(data.user); }
        else { setAuthState("unauthenticated"); }
      })
      .catch(() => setAuthState("unauthenticated"));
  }, [enterApp]);

  // Charlie is docked on Home: going there takes the panel away (only one Charlie screen is live at a time: one mic, one greeting).
  useEffect(() => { if (view === "home") setPanelOpen(false); }, [view]);

  // Calculators opened from a client's page: fill in from that client; leaving the page forgets it.
  const openCalculator = useCallback((client) => {
    setCalcPrefill({ ...prefillFrom(client), stamp: Date.now() });
    setView("calculators");
    window.scrollTo(0, 0);
  }, [setView]);
  useEffect(() => { if (view !== "calculators") setCalcPrefill(null); }, [view]);

  const closePanel = useCallback(() => {
    setPanelOpen(false);
    window.requestAnimationFrame(() => { if (cornerRef.current) cornerRef.current.focus(); });   // focus goes back to the button that opened it
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    setAuthState("loading");   // the loading screen stays up until the billing status (and the profile) is read
    enterApp(userData);
    setView(DEFAULT_VIEW);     // set now; enterApp's later "profile" (an incomplete profile) comes after it
    setPanelOpen(false);
    setGoogleNotice(null);   // a Google result from before this sign-in is stale
    setEmailNotice(null);    // and so is the line about the emailed link: they have signed in
    endKeptSession();        // and so is any Charli conversation: a sign-in starts a fresh one
    setRates(null);          // and the rates (a session that expired, then a sign-in, too): Home waits for this sign-in's own
  };

  // Opens "Reset your password" with the address filled in when it is known (typed on Sign In, or the account's own address when its
  // saved link was used up); prefillEmail turns anything else, such as nothing at all, into an empty box.
  const goForgot = (knownEmail) => { setForgotEmail(prefillEmail(knownEmail)); setAuthView("forgot"); };

  // A reset saved: sign in on this device, THEN show the one-time note (handleLogin clears any older note, so the order matters).
  const handleResetDone = (userData) => {
    handleLogin(userData);
    setEmailNotice({ text: PASSWORD_CHANGED_NOTICE, bad: false });
    setResetToken(null);
  };

  // An account made from the emailed link: sign in on this device, then forget the link's token.
  const handleSignupDone = (userData) => {
    handleLogin(userData);
    setSignupToken(null);
  };

  const handleLogout = async () => {
    // this browser stops getting this user's pings: its device is removed while the session still counts (never throws, never waits long)
    try { await Promise.race([forgetDevice({ navigator: window.navigator, fetchFn: fetch }), new Promise((resolve) => setTimeout(resolve, 3000))]); } catch { /* ignore */ }
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch { /* ignore */ }
    endKeptSession();
    notificationOpen.current = false;   // the next sign-in in this visit is an ordinary one
    setUser(null);
    setBillingState(null);
    setProfileAsk(null);
    setAuthState("unauthenticated");
    setAuthView("login");
    setClients([]);
    setRates(null);   // the next sign-in must not build its briefing from this session's rates: Home waits for fresh ones
  };

  // The Profile page saved something: App's copy of the user (the sidebar shows the name) follows it.
  const handleUserChanged = useCallback((patch) => {
    setUser((u) => (u && Object.keys(patch).some((k) => u[k] !== patch[k]) ? { ...u, ...patch } : u));
  }, []);

  // The Profile page took the profile (a read or a save): the banner follows what is still missing, and goes once nothing is.
  const userRole = user?.role;
  const handleProfileTaken = useCallback((profile) => {
    setProfileAsk((ask) => nextProfilePrompt(ask, profile, userRole));
  }, [userRole]);

  // "Skip for now": Home, and no more asking for the rest of this page visit (in memory only).
  const skipProfile = () => {
    profileSkippedBy.current = user?.id ?? null;
    setProfileAsk(null);
    setView(DEFAULT_VIEW);
  };

  const gate = authState === "authenticated" ? gateScreen(billingState?.access, billingState?.role ?? user?.role, billingState?.billing) : null;
  const appOpen = authState === "authenticated" && !gate;
  const billingOn = Boolean(billingState?.billing?.enabled);

  // Load clients once the app is open
  useEffect(() => {
    if (!appOpen) return;
    setClientsLoading(true);
    fetch("/api/clients")
      .then(async (r) => {
        if (r.status === 401) { setUser(null); setAuthState("unauthenticated"); return; }
        const data = await r.json();
        if (data.success) setClients(data.clients);
      })
      .catch(err => console.error("Failed to load clients:", err))
      .finally(() => setClientsLoading(false));
  }, [appOpen]);

  // Charlie changed a client (a target rate, a logged call), or a day of live rates came in (the list's target check runs on it):
  // re-read the list, and the open client page with it.
  const selectedIdRef = useRef(null);
  selectedIdRef.current = selected ? selected.id : null;
  const reloadClients = useCallback(async () => {
    const r = await fetch("/api/clients");
    const data = await r.json();
    if (!data.success) return null;
    setClients(data.clients);
    const id = selectedIdRef.current;
    if (id != null) {
      const fresh = data.clients.find(x => x.id === id);
      if (fresh) setSelected(fresh);
    }
    return data.clients;
  }, []);

  // Charlie opens screens: the session asks what is open (screenNow) and has the app prepare one (prepareScreen).
  // The kept session holds the first view's callbacks, so both are stable and read refs that are current on every render.
  const navRef = useRef({});
  navRef.current = { clients, user, billingOn, view, selectedId: selectedIdRef.current, isPhone };
  const importHasFile = useRef(false);
  const onImportFileState = useCallback((has) => { importHasFile.current = Boolean(has); }, []);
  const screenNow = useCallback(() => {
    const n = navRef.current;
    return onScreenOf({ view: n.view, selectedId: n.selectedId, importHasFile: importHasFile.current });
  }, []);
  // The decision is charlieNav.mjs prepareScreenFor's (the form checked again after the list reload; go() scrolls to the top).
  const prepareScreen = useCallback(async (screen) => {
    const n = navRef.current;
    return prepareScreenFor(screen, {
      screenNow, clients: n.clients, reloadClients, role: n.user?.role, billingOn: n.billingOn,
      isPhone: () => navRef.current.isPhone, setSelected, setView, setPanelOpen, scrollTo: (x, y) => window.scrollTo(x, y),
    });
  }, [reloadClients, setView, screenNow]);
  const handleClientUpdated = (client) => {
    setClients(prev => prev.map(x => (x.id === client.id ? client : x)));
    setSelected(client);
  };
  // A route's answer for one client, put into the list (the Sweeps page's Log contact: its answer is handled, not At target).
  const applyClient = useCallback((client) => setClients(prev => replaceClient(prev, client)), []);

  const ratesAskedOn = useRef(null);   // the local day rates were last asked for (see the new-day check below)
  const fetchRates = useCallback(async () => {
    ratesAskedOn.current = localDateOf(new Date());
    setRatesLoading(true);
    setRatesError(null);
    try {
      const res = await fetch("/api/rates", { method: "POST", headers: { "Content-Type": "application/json" } });
      const data = await res.json();
      if (data.rates) {
        setRates(data.rates);
        setLastFetched(new Date());
        if (!data.success) setRatesError(data.error || "Could not fetch the latest rates — showing estimates");
      }
      // The list loaded before these rates did: read it again so its target check runs on the day just stored (Refresh Now too).
      if (ratesMayMoveTargets(data)) reloadClients().catch(err => console.error("Failed to reload clients:", err));
    } catch {
      setRatesError("Server error — showing estimated rates");
      setRates({ rate_30yr_fixed: 6.87, rate_15yr_fixed: 6.18, rate_5_1_arm: 6.52, date: new Date().toISOString().split("T")[0], source: "Estimated — server error" });
      setLastFetched(new Date());
    } finally {
      setRatesLoading(false);
    }
  }, [reloadClients]);

  const fetchTreasury = useCallback(async () => {
    try {
      const res = await fetch("/api/treasury");
      const data = await res.json();
      if (data.success) setTreasury(data);
    } catch (err) {
      console.error("Treasury fetch error:", err.message);
    }
  }, []);

  useEffect(() => {
    if (!appOpen) return;
    fetchRates();
    fetchTreasury();
  }, [appOpen, fetchRates, fetchTreasury]);
  // Rate-drop notifications: once signed in, tell the server this browser's current push address again (it never asks for permission).
  useEffect(() => {
    if (appOpen) resyncPush({ navigator: window.navigator, Notification: window.Notification, fetchFn: fetch });
  }, [appOpen]);

  // The device's local day, read on every render. A tab left open past midnight renders again when it comes back into view or takes
  // focus (no timers that wake the device), or when Charlie finds its briefing is yesterday's (onStale). Charlie's screens are keyed
  // by the day, so the new day's render builds a fresh session and briefing (keep.mjs keeps one per user and day), and Charlie gets
  // only rates fetched today: until they are fetched again, once, the new day's briefing waits for them.
  const today = localDateOf(new Date());
  const [, renderAgain] = useReducer((n) => n + 1, 0);
  const renderedDay = useRef(today);
  renderedDay.current = today;
  useEffect(() => {
    const look = () => { if (localDateOf(new Date()) !== renderedDay.current) renderAgain(); };
    document.addEventListener("visibilitychange", look);
    window.addEventListener("focus", look);
    return () => { document.removeEventListener("visibilitychange", look); window.removeEventListener("focus", look); };
  }, []);
  const ratesFetchedOn = lastFetched ? localDateOf(lastFetched) : null;
  const charlieRates = ratesFetchedOn === today ? rates : null;
  useEffect(() => {
    if (!appOpen || !ratesFetchedOn || ratesFetchedOn === today || ratesAskedOn.current === today) return;
    fetchRates();
  }, [appOpen, ratesFetchedOn, today, fetchRates]);

  const handleDeleteClient = useCallback((id) => {
    setClients(prev => prev.filter(c => c.id !== id));
  }, []);

  const scored = clients
    .map(c => ({ ...c, a: withGovGuard(analyze(pricedToday(c), rates), c.loanProgram) }))   // FHA, VA, USDA: never refi-ready (their Upgrades cover them)
    .sort((a, b) => (b.a?.good ? 1 : 0) - (a.a?.good ? 1 : 0) || (b.a?.rateDelta || 0) - (a.a?.rateDelta || 0));

  const refiReady = scored.filter(c => c.a?.good);
  const totalSavings = refiReady.reduce((s, c) => s + (c.a?.annualSavings || 0), 0);

  const globalStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    input:focus, select:focus, textarea:focus { border-color: #f59e0b !important; }
    ${IPHONE_TYPING_CSS}
    tr:hover td { background: rgba(15,32,53,0.6) !important; }
    .client-tile { transition: transform 0.15s ease, box-shadow 0.15s ease; }
    .client-tile:hover { transform: translateY(-3px); box-shadow: 0 8px 24px rgba(0,0,0,0.35); }
  `;

  // The legal pages come before any sign-in check, and show for signed-in people too, but only while billing is on: with billing off
  // /terms and /privacy are the normal app. They wait (the spinner) for the public read, so neither flashes first.
  const legal = legalPageFor(window.location.pathname, billingPublicRead ? billingPublicOn : null);
  if (legal === "terms" || legal === "privacy") {
    return (
      <div style={{ fontFamily: "'Sora', 'Segoe UI', sans-serif", background: C.bg, minHeight: "100vh", color: C.text }}>
        <style>{globalStyles}</style>
        <LegalPage doc={legal === "terms" ? termsDoc : privacyDoc} title={legal === "terms" ? "Terms of Service" : "Privacy Policy"} />
      </div>
    );
  }

  // Loading spinner
  if (authState === "loading" || legal === "wait") {
    return (
      <div style={{ fontFamily: "'Sora', 'Segoe UI', sans-serif", background: C.bg, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <style>{globalStyles}</style>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 40, height: 40, border: `3px solid ${C.border}`, borderTopColor: C.amber, borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 16px" }} />
          <div style={{ color: C.muted, fontSize: 14 }}>{finishing ? "Finishing up…" : "Loading Broker Radar…"}</div>
        </div>
      </div>
    );
  }

  // Unauthenticated
  if (authState === "unauthenticated") {
    return (
      <div style={{ fontFamily: "'Sora', 'Segoe UI', sans-serif", background: C.bg, minHeight: "100vh", color: C.text }}>
        <style>{globalStyles}</style>
        <NoticeBanner notice={emailNotice} onClose={() => setEmailNotice(null)} />
        {authView === "finish-signup" && signupToken
          ? <FinishSignupPage token={signupToken} onDone={handleSignupDone} goRegister={() => setAuthView("register")} />
          : authView === "accept-invite" && inviteToken
          ? <AcceptInvitePage token={inviteToken} onLogin={handleLogin} enabled={billingPublicOn} />
          : authView === "reset" && resetToken
          ? <ResetPasswordPage token={resetToken} onDone={handleResetDone} goForgot={goForgot} />
          : authView === "forgot"
          ? <ForgotPasswordPage goLogin={() => setAuthView("login")} initialEmail={forgotEmail} />
          : authView === "register"
          ? <RegisterPage goLogin={() => setAuthView("login")} enabled={billingPublicOn} />
          : <LoginPage onLogin={handleLogin} goRegister={() => setAuthView("register")} goForgot={goForgot} />
        }
      </div>
    );
  }

  // A gate replaces the app
  if (gate) {
    return (
      <div style={{ fontFamily: "'Sora', 'Segoe UI', sans-serif", background: C.bg, minHeight: "100vh", color: C.text }}>
        <style>{globalStyles}</style>
        <BillingGate screen={gate} onSignOut={handleLogout} onRecheck={recheckAfterTerms} feedbackOn={feedbackOn} />
      </div>
    );
  }

  const bannerKind = billingState?.billing?.banner;
  const bannerLine = user?.role === "broker" && !bannerShut ? bannerText(bannerKind, billingState?.billing?.testerUntil) : null;
  // Under the tester-month banner, the charge "Add card" starts (I4)
  const bannerSub = bannerKind === "tester_ending" ? testerPriceLine(billingState?.billing, Date.now()) : null;
  const billingBanner = bannerLine ? { text: bannerLine, sub: bannerSub, bad: bannerKind === "past_due", action: { label: bannerKind === "past_due" ? "Update card" : "Add card", onClick: () => openStripe("/api/billing/card").catch((e) => window.alert(e.message)) } } : null;
  // "you'll stop paying for them" only where the brokerage pays: billing on and not exempt (I2)
  const teamBillingOn = billingOn && !billingState?.billing?.exempt;
  // Home on a wide or laptop screen: the Overview with Charlie's column docked on the right
  const homeDocked = view === "home" && homeLayout !== "stacked";

  // Authenticated app
  return (
    <div style={{ fontFamily: "'Sora', 'Segoe UI', sans-serif", background: C.bg, minHeight: "100vh", color: C.text }}>
      <style>{globalStyles}</style>
      <NoticeBanner notice={emailNotice} onClose={() => setEmailNotice(null)} />
      <NoticeBanner notice={billingBanner} onClose={() => setBannerShut(true)} />
      <div style={{ display: "flex", minHeight: "100vh" }}>
        {isPhone && navOpen && <div data-testid="nav-backdrop" onClick={() => setNavOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 190 }} />}
        <Sidebar isPhone={isPhone} drawerOpen={navOpen} view={view} setView={isPhone ? (v) => { setView(v); setNavOpen(false); } : setView} refiCount={refiReady.length} user={user} onLogout={handleLogout} billingOn={user?.role === "broker" && billingOn} feedbackOn={feedbackOn} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          {/* Header bar */}
          {/* On Home with Charlie docked the bar stays put, so her column (sticky right under it) always fits the screen */}
          <header style={{ height: TOP_BAR, background: C.surface, borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "flex-end", padding: "0 2rem", flexShrink: 0, ...(homeDocked ? { position: "sticky", top: 0, zIndex: 30 } : null), ...ph(isPhone, { justifyContent: "space-between", padding: "0 12px 0 4px", gap: 8 }) }}>
            {isPhone && (
              <div style={{ display: "flex", alignItems: "center", gap: 4, minWidth: 0 }}>
                <button onClick={() => setNavOpen(true)} aria-label="Open menu" aria-expanded={navOpen} data-testid="nav-menu" style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "none", color: C.text, fontSize: 24, lineHeight: 1, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>☰</button>
                <RefiRadarLogo compact />
              </div>
            )}
            <NotificationBell />
          </header>
          {/* Home with Charlie docked lays out its own padding (her column sits flush right, under the bar); "clip", not "hidden",
              so <main> is not a scroll box and her column can stick */}
          <main style={{ flex: 1, padding: "2rem 2.5rem", overflowX: "hidden", ...(homeDocked ? { padding: 0, overflowX: "clip" } : null), ...ph(isPhone, { padding: "1.25rem 16px 5.5rem", minWidth: 0 }) }}>
            {view === "home"          && (
              <HomeView
                layout={homeLayout}
                charlie={<CharliView key={today} mode="dock" stacked={homeLayout === "stacked"} rates={charlieRates} user={user} ui={{ C, card, mono, Icon, $c }} onStale={renderAgain} onClientsChanged={reloadClients} onShowScreen={prepareScreen} screenNow={screenNow} />}
                scored={scored} refiReady={refiReady} rates={rates} ratesLoading={ratesLoading} totalSavings={totalSavings} fetchRates={fetchRates} setView={setView} setSelected={setSelected} treasury={treasury} clientsLoading={clientsLoading} user={user} billingOn={billingOn}
                onClientUpdated={applyClient}
              />
            )}
            {view === "sweeps"        && <SweepsView rates={rates} clients={clients} setSelected={setSelected} setView={setView} onClientUpdated={applyClient} />}
            {view === "profile"       && profileAsk && <ProfilePrompt missing={profileAsk} onSkip={skipProfile} />}
            {view === "profile"       && <ProfileView user={user} ui={{ C, card, mono, Icon, $c }} onUserChanged={handleUserChanged} notice={googleNotice} onNoticeShown={() => setGoogleNotice(null)} onProfile={handleProfileTaken} />}
            {view === "clients"       && <Clients scored={scored} setSelected={setSelected} setView={setView} />}
            {view === "rates"         && <RateWatch rates={rates} ratesLoading={ratesLoading} fetchRates={fetchRates} lastFetched={lastFetched} ratesError={ratesError} treasury={treasury} clients={clients} />}
            {view === "calculators"   && <CalculatorsView key={calcPrefill ? calcPrefill.stamp : "blank"} rates={rates} prefill={calcPrefill} onClearPrefill={() => setCalcPrefill(null)} ui={{ C, card, mono, Icon, inputStyle, btnPrimary, btnGhost, ph }} />}
            {view === "add"           && <AddClient setClients={setClients} setView={setView} />}
            {view === "client-detail" && selected && <ClientDetail key={selected.id} client={selected} rates={rates} setView={setView} onDelete={handleDeleteClient} onUpdated={handleClientUpdated} onOpenCalculator={openCalculator} />}
            {view === "edit"          && selected && <EditClient client={selected} setClients={setClients} setSelected={setSelected} setView={setView} />}
            {view === "team"          && user?.role === "broker" && <MyTeam setView={setView} setSelectedLO={setSelectedLO} billingOn={teamBillingOn} />}
            {view === "lo-portal"     && selectedLO && user?.role === "broker" && <LOPortal lo={selectedLO} rates={rates} setView={setView} />}
            {view === "billing"       && user?.role === "broker" && billingOn && <BillingView billing={billingState.billing} onRefresh={refreshBilling} />}
            {view === "import"        && <ImportView ui={{ C, card, mono, Icon, $c }} onImported={() => fetch("/api/clients").then(r => r.json()).then(d => { if (d.success) setClients(d.clients); }).catch(() => {})} onDone={() => setView("clients")} onFileState={onImportFileState} />}
          </main>
        </div>
      </div>
      {/* On every page but Home, a corner button opens the same Charlie conversation in a panel (Home has her docked). */}
      {view !== "home" && !panelOpen && (
        <button
          ref={cornerRef}
          data-testid="charli-corner"
          onClick={() => setPanelOpen(true)}
          aria-label="Open Charlie"
          title="Open Charlie"
          style={{ position: "fixed", right: 20, bottom: 20, zIndex: 50, display: "flex", alignItems: "center", gap: 8, background: C.amber, color: "#0f2040", border: "none", borderRadius: 999, padding: "12px 18px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", boxShadow: "0 6px 20px rgba(0,0,0,0.4)" }}
        >
          <img src={FACE.thumb} alt="" width={26} height={26} style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "cover", boxShadow: "0 0 0 2px #0f2040", display: "block" }} />Charlie
        </button>
      )}
      {view !== "home" && panelOpen && <CharliView key={today} mode="panel" rates={charlieRates} user={user} ui={{ C, card, mono, Icon, $c }} onClose={closePanel} onStale={renderAgain} onClientsChanged={reloadClients} onShowScreen={prepareScreen} screenNow={screenNow} />}
    </div>
  );
}
