import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { fileToDataUrl } from "./imageUtils";

const MAX_FIRESTORE_FILE_BYTES = 600 * 1024; // 600 KB binary cap

export function generatePassportId() {
  const bytes = new Uint8Array(16); // 128-bit random QR token
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function normalizeKeyPart(val) {
  return String(val || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function buildSerialKey(brand, serial) {
  const normSerial = normalizeKeyPart(serial);
  if (!normSerial) return null;
  const normBrand = normalizeKeyPart(brand) || "UNKNOWN";
  return `${normBrand}_${normSerial}`;
}

function requireDb() {
  if (!db) {
    throw new Error("Firestore is not configured. Check your VITE_FIREBASE_* settings.");
  }
  return db;
}

/**
 * Save passport document FIRST (inside a transaction with serial duplicate check),
 * then upload compressed files under 600 KB into passports/{passportId}/files.
 */
export async function savePassportWithFiles({ ownerUid, passportData, files }) {
  const firestore = requireDb();
  const passportId = generatePassportId();
  const passportRef = doc(firestore, "passports", passportId);

  const serialToCheck =
    (passportData.serialNumber || "").trim() ||
    (passportData.serialFromPhoto || "").trim() ||
    "";
  const serialKey = serialToCheck
    ? buildSerialKey(passportData.brand, serialToCheck)
    : null;
  const serialRef = serialKey ? doc(firestore, "serials", serialKey) : null;

  const { duplicateSerial } = await runTransaction(firestore, async (tx) => {
    let isDuplicate = false;
    if (serialRef) {
      const existingSerial = await tx.get(serialRef);
      isDuplicate = existingSerial.exists();
    }

    tx.set(passportRef, {
      ...passportData,
      ownerUid,
      duplicateSerial: isDuplicate,
      claimStatus: "none",
      createdAt: serverTimestamp(),
    });

    if (serialRef && !isDuplicate) {
      tx.set(serialRef, { ownerUid });
    }

    return { duplicateSerial: isDuplicate };
  });

  // Save compressed files AFTER passport document exists
  const skippedFiles = [];
  const filesCol = collection(firestore, "passports", passportId, "files");

  for (const entry of files || []) {
    if (!entry || !entry.file) continue;
    if (entry.file.size > MAX_FIRESTORE_FILE_BYTES) {
      skippedFiles.push(`${entry.label} (${entry.file.name} exceeds 600 KB)`);
      continue;
    }
    const dataUrl = await fileToDataUrl(entry.file);
    await addDoc(filesCol, {
      role: entry.role,
      label: entry.label,
      name: entry.file.name,
      mimeType: entry.file.type || "application/octet-stream",
      size: entry.file.size,
      dataUrl,
      createdAt: serverTimestamp(),
    });
  }

  return { passportId, duplicateSerial, skippedFiles };
}

function sortByCreatedAtDesc(items) {
  return [...items].sort((a, b) => {
    const tA = a.createdAt && typeof a.createdAt.toMillis === "function" ? a.createdAt.toMillis() : 0;
    const tB = b.createdAt && typeof b.createdAt.toMillis === "function" ? b.createdAt.toMillis() : 0;
    return tB - tA;
  });
}

export async function listMyPassports(ownerUid) {
  const firestore = requireDb();
  const q = query(
    collection(firestore, "passports"),
    where("ownerUid", "==", ownerUid)
  );
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return sortByCreatedAtDesc(rows);
}

export async function getPassportById(passportId, currentUid) {
  const firestore = requireDb();
  try {
    const snap = await getDoc(doc(firestore, "passports", passportId));
    if (!snap.exists()) {
      return { status: "not_found", passport: null };
    }
    const data = { id: snap.id, ...snap.data() };
    if (data.ownerUid !== currentUid) {
      return { status: "forbidden", passport: null };
    }
    return { status: "ok", passport: data };
  } catch (err) {
    if (err && (err.code === "permission-denied" || /permission/i.test(err.message || ""))) {
      return { status: "forbidden", passport: null };
    }
    throw new Error("Could not load this passport right now. Please try again.");
  }
}

export async function listPassportFiles(passportId) {
  const firestore = requireDb();
  const snap = await getDocs(collection(firestore, "passports", passportId, "files"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listPassportClaims(passportId) {
  const firestore = requireDb();
  const snap = await getDocs(collection(firestore, "passports", passportId, "claims"));
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return sortByCreatedAtDesc(rows);
}

export async function saveClaimDraft(passportId, { verdict, reason, quotes, subject, body }) {
  const firestore = requireDb();
  const claimRef = await addDoc(
    collection(firestore, "passports", passportId, "claims"),
    {
      verdict,
      reason,
      quotes,
      subject,
      body,
      createdAt: serverTimestamp(),
    }
  );
  await updateDoc(doc(firestore, "passports", passportId), {
    claimStatus: "drafted",
  });
  return claimRef.id;
}

export async function markPassportClaimSent(passportId) {
  const firestore = requireDb();
  await updateDoc(doc(firestore, "passports", passportId), {
    claimStatus: "sent",
  });
}
