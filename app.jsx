import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  CalendarDays,
  Users,
  Plus,
  X,
  CheckCheck,
  Clock,
  CalendarCheck,
  UserRoundPlus,
  ChevronRight,
} from "lucide-react";
import "./style.css";
const today = () => new Date().toISOString().slice(0, 10);
const labels = ["Booked", "Waiting", "Completed", "Cancelled"];
const key = (id) => "MD-" + String(id).padStart(4, "0");
function App() {
  const [data, set] = state(null),
    [day, D] = state(today()),
    [registry, R] = state(false),
    [query, Q] = state(""),
    [modal, M] = state(""),
    [patient, P] = state(0),
    [error, E] = state(""),
    [busy, B] = state(false),
    [doctor, C] = state(""),
    [filter, F] = state("");
  const [bookingDay, setDay] = state(today()),
    [clinician, setClinician] = state(0),
    [time, setTime] = state("");
  async function refresh() {
    const r = await fetch("/desk");
    set(await r.json());
  }
  useEffect(() => {
    refresh().catch(() => E("Unable to load. Please reload."));
  }, []);
  if (!data) return <p>{error || "Loading Medora…"}</p>;
  const { patients, visits, doctors, slots } = data;
  const list = visits.filter((v) => v.day === day);
  const taken = (slot) =>
    visits.some(
      (v) =>
        v.status !== 3 &&
        v.day === bookingDay &&
        v.time === slot &&
        (v.doctor === clinician || v.patient === patient),
    );
  const name = (id) => patients.find((p) => p.id === id).name;
  const match = (id) =>
    (name(id) + " " + key(id))
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  const rows = registry
    ? patients.filter((p) => match(p.id))
    : list.filter(
        (v) =>
          match(v.patient) &&
          (!doctor || +doctor === v.doctor) &&
          (!filter || +filter === v.status),
      );
  function page(value) {
    R(value);
    Q("");
    C("");
    F("");
    E("");
  }
  function open(type, id = 0) {
    E("");
    P(id);
    setDay(day < today() ? today() : day);
    setClinician(Number(doctor));
    setTime("");
    M(type);
  }
  async function save(url, body) {
    B(true);
    E("");
    try {
      const r = await fetch(url, {
        method: body.status ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        await refresh();
        return E(
          r.status === 409
            ? "Schedule conflict. Check the appointment or select another slot."
            : "Check your entries and date.",
        );
      }
      if (url === "patients") {
        const p = await r.json();
        await refresh();
        page(true);
        Q(key(p.id));
      } else {
        await refresh();
        if (body.day) {
          page(false);
          D(body.day);
        }
      }
      M("");
    } catch {
      E("Unable to verify changes. Reload to check the schedule.");
    } finally {
      B(false);
    }
  }
  return (
    <>
      <header>
        <strong>
          <i>
            <Activity />
          </i>
          Medora
        </strong>
        <nav>
          <button className={!registry ? "on" : ""} onClick={() => page(false)}>
            <CalendarDays />
            Schedule
          </button>
          <button className={registry ? "on" : ""} onClick={() => page(true)}>
            <Users />
            Patients
          </button>
        </nav>
        <small>Accra • Demo clinic</small>
      </header>
      <main>
        <div className="heading">
          <div>
            <small>OUTPATIENTS　 /　 RECEPTION</small>
            <h1>{registry ? "Patient directory" : "Daily schedule"}</h1>
          </div>
          <button
            className="primary"
            onClick={() =>
              open(registry ? "Register patient" : "Book appointment")
            }
          >
            {registry ? <UserRoundPlus /> : <Plus />}
            {registry ? "Register patient" : "Book appointment"}
          </button>
        </div>
        {!registry && (
          <section>
            {[CalendarDays, CalendarCheck, Clock, CheckCheck].map((Icon, i) => (
              <button
                className={"metric m" + i}
                key={i}
                onClick={() => {
                  page(false);
                  F(i ? String(i - 1) : "");
                }}
              >
                <i>
                  <Icon />
                </i>
                <div>
                  {["Appointments", ...labels][i]}
                  <b>
                    {
                      list.filter((v) =>
                        i ? v.status === i - 1 : v.status !== 3,
                      ).length
                    }
                  </b>
                </div>
              </button>
            ))}
          </section>
        )}
        {!registry && (
          <div className="roster">
            <div className="rosterHead">
              <b>Clinician schedules</b>
              <small>
                {new Date(day).toLocaleDateString("en-GB", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  timeZone: "UTC",
                })}{" "}
                · GMT
              </small>
            </div>
            <div className="cards">
              {doctors.map((doc, i) => {
                const own = list.filter(
                  (v) => v.doctor === i && v.status !== 3,
                );
                const selected = doctor === String(i);
                return (
                  <button
                    key={doc}
                    aria-pressed={selected}
                    onClick={() => {
                      page(false);
                      C(selected ? "" : String(i));
                    }}
                  >
                    <div>
                      <b>{doc}</b>
                      <small>
                        {own.filter((v) => v.status === 1).length} waiting
                      </small>
                    </div>
                    <div className="bar" aria-hidden="true">
                      {slots.map((slot) => {
                        const visit = own.find((v) => v.time === slot);
                        return (
                          <span
                            key={slot}
                            title={
                              slot +
                              " · " +
                              (visit ? labels[visit.status] : "Open")
                            }
                            className={visit ? "block" + visit.status : ""}
                          />
                        );
                      })}
                    </div>
                    <small>
                      {slots.length - own.length} of {slots.length} slots open
                    </small>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <article>
          <div className="tools">
            {!registry && (
              <>
                <input
                  type="date"
                  aria-label="Schedule date"
                  value={day}
                  onChange={(e) => D(e.target.value || today())}
                />
                <button onClick={() => D(today())}>Today</button>
              </>
            )}
            <input
              type="search"
              placeholder="Patient name or ID"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
            {!registry && (
              <>
                <select
                  aria-label="Clinician"
                  value={doctor}
                  onChange={(e) => C(e.target.value)}
                >
                  <option value="">All clinicians</option>
                  {doctors.map((n, i) => (
                    <option key={n} value={i}>
                      {n}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Visit status"
                  value={filter}
                  onChange={(e) => F(e.target.value)}
                >
                  <option value="">All statuses</option>
                  {labels.map((n, i) => (
                    <option key={n} value={i}>
                      {n}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
          {!modal && error && <p role="alert">{error}</p>}
          {!rows.length && (
            <p>No matching {registry ? "patients" : "visits"}.</p>
          )}
          {rows.map((v) => {
            const id = registry ? v.id : v.patient;
            return (
              <div key={v.id} className="row">
                {!registry && <b>{v.time}</b>}
                <div className="person">
                  <i>
                    {name(id)
                      .split(" ")
                      .slice(0, 2)
                      .map((n) => n[0])
                      .join("")}
                  </i>
                  <div>
                    <b>{name(id)}</b>
                    <small>{key(id)}</small>
                  </div>
                </div>
                {registry ? (
                  <button onClick={() => open("Book appointment", id)}>
                    Book visit <ChevronRight />
                  </button>
                ) : (
                  <>
                    <span>{doctors[v.doctor]}</span>
                    <em className={"s" + v.status}>{labels[v.status]}</em>
                    <div className="actions">
                      {v.status < 2 && day <= today() && (
                        <button
                          disabled={busy}
                          onClick={() =>
                            save("/visits/" + v.id, { status: v.status + 1 })
                          }
                        >
                          {v.status ? "Complete" : "Check in"}
                        </button>
                      )}
                      {v.status === 0 && (
                        <button onClick={() => open("Cancel visit", v.id)}>
                          Cancel
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </article>
        <p>Ghana time (GMT) · Portfolio demo · Use fictional data only.</p>
      </main>
      {modal && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => open("")}
        >
          <div className="heading">
            <h2>{modal}</h2>
            <button aria-label="Close" onClick={() => open("")}>
              <X />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.target));
              if (modal === "Cancel visit")
                return save("/visits/" + patient, { status: 3 });
              if (f.name) return save("/patients", f);
              save("/visits", { ...f, patient: +f.patient, doctor: +f.doctor });
            }}
          >
            {modal === "Register patient" ? (
              <label>
                Fictional patient name
                <input required name="name" maxLength="60" />
              </label>
            ) : modal === "Cancel visit" ? (
              <p>
                Cancel the {list.find((v) => v.id === patient)?.time}{" "}
                appointment on {day}?
              </p>
            ) : (
              <>
                <label>
                  Patient
                  <select
                    required
                    name="patient"
                    value={patient || ""}
                    onChange={(e) => {
                      P(+e.target.value);
                      setTime("");
                    }}
                  >
                    <option value="">Choose patient</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {key(p.id)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Clinician
                  <select
                    name="doctor"
                    value={clinician}
                    onChange={(e) => {
                      setClinician(+e.target.value);
                      setTime("");
                    }}
                  >
                    {doctors.map((n, i) => (
                      <option key={n} value={i}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Date
                  <input
                    required
                    name="day"
                    type="date"
                    min={today()}
                    value={bookingDay}
                    onChange={(e) => {
                      setDay(e.target.value);
                      setTime("");
                    }}
                  />
                </label>
                <fieldset>
                  <legend>Choose a time · GMT</legend>
                  <div className="times">
                    {slots.map((slot) => (
                      <button
                        type="button"
                        key={slot}
                        disabled={taken(slot)}
                        aria-pressed={time === slot}
                        onClick={() => setTime(slot)}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                  <input type="hidden" name="time" value={time} />
                </fieldset>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <button
              className="primary"
              disabled={
                busy || (modal === "Book appointment" && (!time || taken(time)))
              }
            >
              {modal}
            </button>
          </form>
        </dialog>
      )}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
