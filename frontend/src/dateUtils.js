/**
 * Pure-JS date calculations in India time (Asia/Kolkata),
 * handling month ends accurately (31 Jan + 1 month = 28 or 29 Feb).
 */

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function getTodayIst() {
  // en-CA formats reliably as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function parseIsoParts(iso) {
  if (!iso || typeof iso !== "string" || !ISO_DATE_RE.test(iso.trim())) {
    return null;
  }
  const [y, m, d] = iso.trim().split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return { y, m, d };
}

function toIsoDate(y, m, d) {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(
    d
  ).padStart(2, "0")}`;
}

function daysInMonth(year, month1To12) {
  return new Date(Date.UTC(year, month1To12, 0)).getUTCDate();
}

export function addMonthsIso(iso, months) {
  const p = parseIsoParts(iso);
  if (!p || typeof months !== "number" || !Number.isFinite(months) || months < 0) {
    return null;
  }
  const wholeMonths = Math.floor(months);
  const totalMonths = p.y * 12 + (p.m - 1) + wholeMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  const targetDay = Math.min(p.d, daysInMonth(targetYear, targetMonth));
  return toIsoDate(targetYear, targetMonth, targetDay);
}

export function addDaysIso(iso, days) {
  const p = parseIsoParts(iso);
  if (!p || typeof days !== "number" || !Number.isFinite(days) || days < 0) {
    return null;
  }
  const ms = Date.UTC(p.y, p.m - 1, p.d) + Math.floor(days) * 86400000;
  const dt = new Date(ms);
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function diffDaysIso(targetIso, fromIso) {
  const a = parseIsoParts(targetIso);
  const b = parseIsoParts(fromIso);
  if (!a || !b) return null;
  const msA = Date.UTC(a.y, a.m - 1, a.d);
  const msB = Date.UTC(b.y, b.m - 1, b.d);
  return Math.round((msA - msB) / 86400000);
}

export function computeWarrantyFacts(record) {
  const todayIst = getTodayIst();
  const purchaseDate = record.purchaseDate || null;
  const warrantyMonths =
    record.warrantyMonths !== null && record.warrantyMonths !== undefined && record.warrantyMonths !== ""
      ? Number(record.warrantyMonths)
      : null;
  const returnDays =
    record.returnDays !== null && record.returnDays !== undefined && record.returnDays !== ""
      ? Number(record.returnDays)
      : null;

  let warrantyExpiry = null;
  if (purchaseDate && warrantyMonths !== null && Number.isFinite(warrantyMonths) && warrantyMonths >= 0) {
    warrantyExpiry = addMonthsIso(purchaseDate, warrantyMonths);
  } else if (record.warrantyExpiry && parseIsoParts(record.warrantyExpiry)) {
    warrantyExpiry = record.warrantyExpiry;
  }

  let returnBy = null;
  if (purchaseDate && returnDays !== null && Number.isFinite(returnDays) && returnDays >= 0) {
    returnBy = addDaysIso(purchaseDate, returnDays);
  } else if (record.returnBy && parseIsoParts(record.returnBy)) {
    returnBy = record.returnBy;
  }

  const warrantyDaysLeft = warrantyExpiry ? diffDaysIso(warrantyExpiry, todayIst) : null;
  const returnDaysLeft = returnBy ? diffDaysIso(returnBy, todayIst) : null;

  let warrantyStatus = "unknown";
  if (warrantyDaysLeft !== null) {
    warrantyStatus = warrantyDaysLeft >= 0 ? "active" : "expired";
  }

  let returnStatus = "unknown";
  if (returnDaysLeft !== null) {
    returnStatus = returnDaysLeft >= 0 ? "eligible" : "expired";
  }

  return {
    todayIst,
    warrantyExpiry,
    returnBy,
    warrantyDaysLeft,
    returnDaysLeft,
    warrantyStatus,
    returnStatus,
  };
}
