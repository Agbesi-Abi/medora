import express from "express";
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(process.env.DB_FILE || "medora.sqlite");
db.exec(`CREATE TABLE IF NOT EXISTS patients(id INTEGER PRIMARY KEY,name TEXT);
CREATE TABLE IF NOT EXISTS visits(id INTEGER PRIMARY KEY,patient INTEGER REFERENCES patients(id),doctor INTEGER,day TEXT,time TEXT,status INTEGER DEFAULT 0);
CREATE UNIQUE INDEX IF NOT EXISTS slot ON visits(doctor,day,time) WHERE status<>3;
CREATE UNIQUE INDEX IF NOT EXISTS overlap ON visits(patient,day,time) WHERE status<>3;`);
const doctors = ["Dr Ama Owusu", "Dr Kojo Mensah", "Dr Elorm Tetteh"];
const slots = Array.from(
  { length: 18 },
  (_, i) =>
    String(8 + Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00"),
);
const today = () => new Date().toISOString().slice(0, 10);
const register = db.prepare("INSERT INTO patients(name) VALUES(?)");
const book = db.prepare(
  "INSERT INTO visits(patient,doctor,day,time,status) VALUES(?,?,?,?,?)",
);
if (!db.prepare("select id from patients limit 1").get()) {
  [
    "Abena Osei",
    "Kwesi Baah",
    "Mabel Quaye",
    "Kofi Addo",
    "Afia Badu",
    "Kweku Dapaah",
    "Nana Adjei",
    "Esi Arthur",
    "Yaw Boateng",
    "Akua Amponsah",
  ].forEach((n, i) => {
    const p = register.run(n).lastInsertRowid;
    book.run(p, i % 3, today(), slots[i + 1], i < 3 ? 2 : i < 5 ? 1 : 0);
  });
}
const app = express();
app.use(express.static("public"), express.json({ limit: "2kb" }));
app.get("/desk", (req, res) =>
  res.json({
    doctors,
    slots,
    patients: db.prepare("SELECT * FROM patients ORDER BY name").all(),
    visits: db.prepare("SELECT * FROM visits ORDER BY day,time").all(),
  }),
);
app.post("/patients", (req, res) => {
  const n = req.body?.name;
  if (typeof n !== "string" || !n.trim() || n.length > 60)
    return res.sendStatus(400);
  res.json({ id: register.run(n.trim()).lastInsertRowid });
});
app.post("/visits", (req, res) => {
  const { patient, doctor, day, time } = req.body || {};
  if (
    !Number.isInteger(patient) ||
    !db.prepare("SELECT id FROM patients WHERE id=?").get(patient) ||
    !Number.isInteger(doctor) ||
    !doctors[doctor] ||
    !slots.includes(time) ||
    typeof day !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(day) ||
    day < today() ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    return res.sendStatus(400);
  try {
    res.json({ id: book.run(patient, doctor, day, time, 0).lastInsertRowid });
  } catch (e) {
    if (e.errcode === 2067) return res.sendStatus(409);
    throw e;
  }
});
app.patch("/visits/:id", (req, res) => {
  const { status } = req.body || {};
  if (![1, 2, 3].includes(status)) return res.sendStatus(400);
  const changed = db
    .prepare(
      "UPDATE visits SET status=? WHERE id=? AND status=? AND (day<=? OR ?=3)",
    )
    .run(status, req.params.id, status === 3 ? 0 : status - 1, today(), status);
  res.sendStatus(changed.changes ? 200 : 409);
});
export const server = app.listen(process.env.PORT || 3400, "127.0.0.1");
