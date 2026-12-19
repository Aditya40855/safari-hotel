// Admin > Bills and Admin > Driver slips.
//
// Bills: what a guest pays for a safari or stay, numbered JU-2026-0001,
// JU-2026-0002, ... (the count starts again each calendar year). The admin
// downloads each one as a PDF and sends it to the guest.
//
// Driver slips: one safari pickup for a driver (who, how many, from which
// hotel, at what time), numbered DS-2026-0001, ... Sent to the driver as a
// small PDF.
//
// The PDFs are drawn in the browser (frontend/src/lib/billPdf.js); this file
// only stores the details. Admins only.
const express = require("express");

const SLOTS = ["morning", "evening", "full-day", "other"];
const PAY_MODES = ["", "cash", "upi", "bank", "card", "other"];

const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const ymd = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : null);
const int = (v, min, max) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
};
const money = (v) => int(v, 0, 100_000_000);
const todayIst = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

// Line items: [{ description, qty, rate }] -> clean copy, at most 30 rows.
function cleanItems(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((it) => ({
      description: clean(it?.description, 200),
      qty: int(it?.qty, 0, 1000),
      rate: money(it?.rate),
    }))
    .filter((it) => it.description && it.qty > 0)
    .slice(0, 30);
}
const subtotalOf = (items) => items.reduce((s, it) => s + it.qty * it.rate, 0);

function readBill(body) {
  const items = cleanItems(body.items);
  const subtotal = subtotalOf(items);
  const discount = Math.min(money(body.discount), subtotal);
  const total = subtotal - discount;
  return {
    bill_date: ymd(body.bill_date) || todayIst(),
    guest_name: clean(body.guest_name, 120),
    guest_phone: clean(body.guest_phone, 30),
    guest_email: clean(body.guest_email, 160),
    guests: int(body.guests, 1, 500),
    children: int(body.children, 0, 500),
    hotel: clean(body.hotel, 160),
    safari_date: ymd(body.safari_date),
    safari_slot: SLOTS.includes(body.safari_slot) ? body.safari_slot : "morning",
    pickup_time: clean(body.pickup_time, 20),
    items: JSON.stringify(items),
    discount,
    total,
    advance_paid: Math.min(money(body.advance_paid), total),
    payment_mode: PAY_MODES.includes(body.payment_mode) ? body.payment_mode : "",
    notes: clean(body.notes, 2000),
    booking_id: body.booking_id ? int(body.booking_id, 0, 2_000_000_000) || null : null,
  };
}

function readSlip(body) {
  // One name per line; blank lines dropped.
  const names = String(body.people_names || "")
    .split(/\r?\n/)
    .map((s) => s.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 60)
    .join("\n");
  return {
    trip_date: ymd(body.trip_date),
    customer_name: clean(body.customer_name, 120),
    customer_phone: clean(body.customer_phone, 30),
    people: int(body.people, 1, 500),
    people_names: names,
    hotel: clean(body.hotel, 160),
    pickup_time: clean(body.pickup_time, 20),
    safari_slot: SLOTS.includes(body.safari_slot) ? body.safari_slot : "morning",
    driver_name: clean(body.driver_name, 80),
    driver_phone: clean(body.driver_phone, 30),
    vehicle_no: clean(body.vehicle_no, 30),
    notes: clean(body.notes, 1000),
    bill_id: body.bill_id ? int(body.bill_id, 0, 2_000_000_000) || null : null,
  };
}

const BILL_COLUMNS = `id, bill_no, DATE_FORMAT(bill_date, '%Y-%m-%d') AS bill_date, guest_name, guest_phone,
  guest_email, guests, children, hotel, DATE_FORMAT(safari_date, '%Y-%m-%d') AS safari_date, safari_slot,
  pickup_time, items, discount, total, advance_paid, payment_mode, notes, booking_id,
  created_at, updated_at`;
const SLIP_COLUMNS = `id, slip_no, DATE_FORMAT(trip_date, '%Y-%m-%d') AS trip_date, customer_name,
  customer_phone, people, people_names, hotel, pickup_time, safari_slot, driver_name, driver_phone,
  vehicle_no, notes, bill_id, created_at, updated_at`;

function plainBill(r) {
  let items = r.items;
  if (typeof items === "string") {
    try { items = JSON.parse(items); } catch { items = []; }
  }
  return { ...r, items: Array.isArray(items) ? items : [] };
}

module.exports = function createBills({ db, requireAdmin }) {
  const router = express.Router();

  async function ensureSchema() {
    await db.query(`
      CREATE TABLE IF NOT EXISTS bills (
        id           INT AUTO_INCREMENT PRIMARY KEY,
        bill_year    SMALLINT NOT NULL,
        seq          INT NOT NULL,
        bill_no      VARCHAR(20) NOT NULL,
        bill_date    DATE NOT NULL,
        guest_name   VARCHAR(120) NOT NULL,
        guest_phone  VARCHAR(30) NULL,
        guest_email  VARCHAR(160) NULL,
        guests       INT NOT NULL DEFAULT 1,
        children     INT NOT NULL DEFAULT 0,
        hotel        VARCHAR(160) NULL,
        safari_date  DATE NULL,
        safari_slot  VARCHAR(12) NOT NULL DEFAULT 'morning',
        pickup_time  VARCHAR(20) NULL,
        items        TEXT NOT NULL,
        discount     INT NOT NULL DEFAULT 0,
        total        INT NOT NULL DEFAULT 0,
        advance_paid INT NOT NULL DEFAULT 0,
        payment_mode VARCHAR(10) NOT NULL DEFAULT '',
        notes        TEXT NULL,
        booking_id   INT NULL,
        created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_bill_seq (bill_year, seq),
        INDEX idx_bill_date (bill_date)
      ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await db.query(`
      CREATE TABLE IF NOT EXISTS driver_slips (
        id             INT AUTO_INCREMENT PRIMARY KEY,
        slip_year      SMALLINT NOT NULL,
        seq            INT NOT NULL,
        slip_no        VARCHAR(20) NOT NULL,
        trip_date      DATE NOT NULL,
        customer_name  VARCHAR(120) NOT NULL,
        customer_phone VARCHAR(30) NULL,
        people         INT NOT NULL DEFAULT 1,
        people_names   TEXT NULL,
        hotel          VARCHAR(160) NULL,
        pickup_time    VARCHAR(20) NULL,
        safari_slot    VARCHAR(12) NOT NULL DEFAULT 'morning',
        driver_name    VARCHAR(80) NULL,
        driver_phone   VARCHAR(30) NULL,
        vehicle_no     VARCHAR(30) NULL,
        notes          TEXT NULL,
        bill_id        INT NULL,
        created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_slip_seq (slip_year, seq),
        INDEX idx_trip_date (trip_date)
      ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  }
  ensureSchema().catch((e) => console.error("❌ Bills schema:", e.message));

  // Next number for the year: MAX + 1. If two saves race for the same number
  // the unique key refuses one of them, and it simply tries the next number.
  async function insertNumbered(table, yearCol, prefix, year, row) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const r = await db.query(`SELECT COALESCE(MAX(seq), 0) + 1 AS next FROM ${table} WHERE ${yearCol} = ?`, [year]);
      const seq = Number(r.rows[0].next);
      const number = `${prefix}-${year}-${String(seq).padStart(4, "0")}`;
      const numCol = table === "bills" ? "bill_no" : "slip_no";
      const data = { ...row, [yearCol]: year, seq, [numCol]: number };
      const cols = Object.keys(data);
      try {
        const ins = await db.query(
          `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
          cols.map((c) => data[c])
        );
        return ins.rows.insertId;
      } catch (e) {
        if (e.code !== "ER_DUP_ENTRY") throw e;
      }
    }
    throw new Error("Could not pick a number, please try again");
  }

  const updateRow = (table, id, row) => {
    const cols = Object.keys(row);
    return db.query(`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`, [...cols.map((c) => row[c]), id]);
  };

  // ---- Bills ----------------------------------------------------------------
  const getBill = async (id) => {
    const r = await db.query(`SELECT ${BILL_COLUMNS} FROM bills WHERE id = ?`, [id]);
    return r.rows[0] ? plainBill(r.rows[0]) : null;
  };

  function checkBill(b) {
    if (b.guest_name.length < 2) return "Please write the guest's name";
    if (JSON.parse(b.items).length === 0) return "Please add at least one item with a price";
    return "";
  }

  router.get("/admin/bills", requireAdmin, async (req, res) => {
    try {
      const r = await db.query(`SELECT ${BILL_COLUMNS} FROM bills ORDER BY bill_date DESC, id DESC LIMIT 3000`);
      res.json(r.rows.map(plainBill));
    } catch (err) {
      console.error("❌ List bills:", err.message);
      res.status(500).json({ error: "Could not load bills" });
    }
  });

  router.get("/admin/bills/:id", requireAdmin, async (req, res) => {
    try {
      const bill = await getBill(req.params.id);
      if (!bill) return res.status(404).json({ error: "Bill not found" });
      res.json(bill);
    } catch (err) {
      res.status(500).json({ error: "Could not load the bill" });
    }
  });

  router.post("/admin/bills", requireAdmin, async (req, res) => {
    const b = readBill(req.body || {});
    const problem = checkBill(b);
    if (problem) return res.status(400).json({ error: problem });
    try {
      const id = await insertNumbered("bills", "bill_year", "JU", Number(b.bill_date.slice(0, 4)), b);
      res.status(201).json(await getBill(id));
    } catch (err) {
      console.error("❌ Add bill:", err.message);
      res.status(500).json({ error: "Could not save the bill" });
    }
  });

  router.put("/admin/bills/:id", requireAdmin, async (req, res) => {
    const b = readBill(req.body || {});
    const problem = checkBill(b);
    if (problem) return res.status(400).json({ error: problem });
    try {
      const old = await getBill(req.params.id);
      if (!old) return res.status(404).json({ error: "Bill not found" });
      // The number stays as it is, even if the bill date moves to another year.
      await updateRow("bills", old.id, b);
      res.json(await getBill(old.id));
    } catch (err) {
      console.error("❌ Update bill:", err.message);
      res.status(500).json({ error: "Could not save the bill" });
    }
  });

  router.delete("/admin/bills/:id", requireAdmin, async (req, res) => {
    try {
      await db.query("DELETE FROM bills WHERE id = ?", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Could not delete the bill" });
    }
  });

  // ---- Driver slips ---------------------------------------------------------
  const getSlip = async (id) => {
    const r = await db.query(`SELECT ${SLIP_COLUMNS} FROM driver_slips WHERE id = ?`, [id]);
    return r.rows[0] || null;
  };

  function checkSlip(s) {
    if (s.customer_name.length < 2) return "Please write the customer's name";
    if (!s.trip_date) return "Please pick the date";
    return "";
  }

  router.get("/admin/driver-slips", requireAdmin, async (req, res) => {
    try {
      const r = await db.query(`SELECT ${SLIP_COLUMNS} FROM driver_slips ORDER BY trip_date DESC, pickup_time ASC, id DESC LIMIT 3000`);
      res.json(r.rows);
    } catch (err) {
      console.error("❌ List driver slips:", err.message);
      res.status(500).json({ error: "Could not load driver slips" });
    }
  });

  router.get("/admin/driver-slips/:id", requireAdmin, async (req, res) => {
    try {
      const slip = await getSlip(req.params.id);
      if (!slip) return res.status(404).json({ error: "Driver slip not found" });
      res.json(slip);
    } catch (err) {
      res.status(500).json({ error: "Could not load the driver slip" });
    }
  });

  router.post("/admin/driver-slips", requireAdmin, async (req, res) => {
    const s = readSlip(req.body || {});
    const problem = checkSlip(s);
    if (problem) return res.status(400).json({ error: problem });
    try {
      const id = await insertNumbered("driver_slips", "slip_year", "DS", Number(s.trip_date.slice(0, 4)), s);
      res.status(201).json(await getSlip(id));
    } catch (err) {
      console.error("❌ Add driver slip:", err.message);
      res.status(500).json({ error: "Could not save the driver slip" });
    }
  });

  router.put("/admin/driver-slips/:id", requireAdmin, async (req, res) => {
    const s = readSlip(req.body || {});
    const problem = checkSlip(s);
    if (problem) return res.status(400).json({ error: problem });
    try {
      const old = await getSlip(req.params.id);
      if (!old) return res.status(404).json({ error: "Driver slip not found" });
      await updateRow("driver_slips", old.id, s);
      res.json(await getSlip(old.id));
    } catch (err) {
      console.error("❌ Update driver slip:", err.message);
      res.status(500).json({ error: "Could not save the driver slip" });
    }
  });

  router.delete("/admin/driver-slips/:id", requireAdmin, async (req, res) => {
    try {
      await db.query("DELETE FROM driver_slips WHERE id = ?", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Could not delete the driver slip" });
    }
  });

  return router;
};
