import React, { useState, useEffect } from "react";
import mondayService from "./mondayService";
import "./AppointmentScheduler.css";

// ─── Constants ────────────────────────────────────────────────────────────────

const TIME_WINDOWS = [
  { id: "slot_1", display: "10am – 12pm", startHour: 10, endHour: 12 },
  { id: "slot_2", display: "1pm – 3pm",   startHour: 13, endHour: 15 },
  { id: "slot_3", display: "4pm – 6pm",   startHour: 16, endHour: 18 },
];

const DURATIONS = [
  { value: 30,  label: "30 min" },
  { value: 60,  label: "60 min" },
  { value: 90,  label: "90 min" },
  { value: 120, label: "120 min" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(mins: number): string {
  const h    = Math.floor(mins / 60);
  const m    = mins % 60;
  const ampm = h >= 12 ? "PM" : "AM";
  const h12  = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}

function generateSubSlots(startHour: number, endHour: number, durationMins: number) {
  const slots: { label: string; startMins: number; endMins: number }[] = [];
  let cur = startHour * 60;
  const end = endHour * 60;
  while (cur + durationMins <= end) {
    slots.push({ label: `${fmt(cur)} – ${fmt(cur + durationMins)}`, startMins: cur, endMins: cur + durationMins });
    cur += durationMins;
  }
  return slots;
}

function parseRange(label: string) {
  try {
    const [startStr, endStr] = label.split("–").map((s) => s.trim());
    const toMins = (str: string) => {
      const [time, ampm] = str.trim().split(" ");
      let [h, m] = time.split(":").map(Number);
      if (ampm === "PM" && h !== 12) h += 12;
      if (ampm === "AM" && h === 12) h = 0;
      return h * 60 + m;
    };
    return { startMins: toMins(startStr), endMins: toMins(endStr) };
  } catch { return null; }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StepBadge({ number, active, done }: { number: number; active: boolean; done: boolean }) {
  return (
    <div className={`step-badge ${active ? "active" : ""} ${done ? "done" : ""}`}>
      {done ? "✓" : number}
    </div>
  );
}

function WindowCard({ win, selected, onClick }: { win: typeof TIME_WINDOWS[0]; selected: boolean; onClick: (w: typeof TIME_WINDOWS[0]) => void; key?: React.Key }) {
  return (
    <button className={`window-card ${selected ? "selected" : ""}`} onClick={() => onClick(win)}>
      <span className="wc-range">{win.display}</span>
      <span className="wc-sub">2-hour window</span>
    </button>
  );
}

function SubSlotCard({ subSlot, bookedByCount, totalUsers, selected, onClick }: any) {
  const allBooked = totalUsers > 0 && bookedByCount >= totalUsers;
  return (
    <button
      className={`sub-slot-card ${selected ? "selected" : ""} ${allBooked ? "fully-booked" : ""}`}
      onClick={() => !allBooked && onClick(subSlot)}
      disabled={allBooked}
    >
      <span className="ss-label">{subSlot.label}</span>
      {bookedByCount > 0 && !allBooked && <span className="ss-partial">{bookedByCount} busy</span>}
      {allBooked && <span className="ss-full">Full</span>}
    </button>
  );
}

function UserCard({ user, selected, onClick }: any) {
  const initials = user.name.split(" ").map((w: string) => w[0]).join("").substring(0, 2).toUpperCase();
  return (
    <button
      className={`user-card ${selected ? "selected" : ""} ${!user.available ? "unavailable" : ""}`}
      onClick={() => user.available && onClick(user)}
      disabled={!user.available}
    >
      <div className="user-avatar">{initials}</div>
      <div className="user-info">
        <span className="user-name">{user.name}</span>
        <span className="user-status-text">{user.available ? "Free at this time" : "Already booked at this time"}</span>
      </div>
      <span className={`avail-badge ${user.available ? "avail" : "busy"}`}>
        {user.available ? "Available" : "Busy"}
      </span>
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface AppointmentProps {
  leadItemId?: number;
  leadName?: string;
  token?: string;
  onBooked?: () => void;
}

const AppointmentSchedule = ({ leadItemId, leadName, token, onBooked }: AppointmentProps) => {
  const today = new Date().toISOString().split("T")[0];

  const [date,            setDate]           = useState(today);
  const [duration,        setDuration]       = useState(30);
  const [selectedWindow,  setSelectedWindow] = useState<typeof TIME_WINDOWS[0] | null>(null);
  const [subSlots,        setSubSlots]       = useState<{ label: string; startMins: number; endMins: number }[]>([]);
  const [selectedSub,     setSelectedSub]    = useState<any>(null);
  const [users,           setUsers]          = useState<any[]>([]);
  const [allUsersCount,   setAllUsersCount]  = useState(0);
  const [selectedUser,    setSelectedUser]   = useState<any>(null);
  const [bookedRanges,    setBookedRanges]   = useState<any[]>([]);
  const [bookingState,    setBookingState]   = useState<"idle"|"loading"|"success"|"error">("idle");
  const [errorMsg,        setErrorMsg]       = useState("");
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [loadingUsers,    setLoadingUsers]   = useState(false);

  useEffect(() => {
    if (!date) return;
    setLoadingBookings(true);
    mondayService.getBookedSubSlots(date)
      .then(setBookedRanges)
      .catch(() => setBookedRanges([]))
      .finally(() => setLoadingBookings(false));
  }, [date]);

  useEffect(() => {
    if (!selectedWindow) return;
    setSubSlots(generateSubSlots(selectedWindow.startHour, selectedWindow.endHour, duration));
    setSelectedSub(null); setUsers([]); setSelectedUser(null);
  }, [selectedWindow, duration]);

  useEffect(() => {
    if (!selectedSub || !date) return;
    setLoadingUsers(true); setUsers([]); setSelectedUser(null);
    mondayService.getUsersWithAvailability(date, selectedSub.label)
      .then((result) => { setAllUsersCount(result.length); setUsers(result); })
      .catch(() => setUsers([]))
      .finally(() => setLoadingUsers(false));
  }, [selectedSub, date]);

  const handleWindowClick = (win: typeof TIME_WINDOWS[0]) => {
    setSelectedWindow(win); setSelectedSub(null); setSelectedUser(null);
    setBookingState("idle"); setErrorMsg("");
  };

  const handleSubSlotClick = (sub: any) => {
    setSelectedSub(sub); setSelectedUser(null);
    setBookingState("idle"); setErrorMsg("");
  };

  const handleBook = async () => {
    if (!date || !selectedWindow || !selectedSub || !selectedUser) return;
    setBookingState("loading"); setErrorMsg("");
    try {
      await mondayService.bookAppointment({
        userId: selectedUser.id, userName: selectedUser.name,
        slotWindowId: selectedWindow.id, subSlotLabel: selectedSub.label,
        allSubSlots: subSlots.map((s) => s.label), date, duration,
        leadItemId,
      });
      const parsed = parseRange(selectedSub.label);
      if (parsed) setBookedRanges((prev) => [...prev, { userId: selectedUser.id, label: selectedSub.label, ...parsed }]);
      setBookingState("success");
    } catch (e: any) {
      setErrorMsg(e.message || "Something went wrong. Please try again.");
      setBookingState("error");
    }
  };

  const handleReset = () => {
    setSelectedWindow(null); setSelectedSub(null); setSelectedUser(null);
    setDuration(30); setBookingState("idle"); setErrorMsg(""); setUsers([]);
  };

  const step2Active = !!selectedWindow;
  const step3Active = step2Active && !!selectedSub;
  const step4Active = step3Active && !!selectedUser;
  const canBook = step4Active && bookingState === "idle";
  const isSuccess = bookingState === "success";

  return (
    <div className="scheduler-wrapper">
      <div className="scheduler-header">
        <h1 className="scheduler-title">Book a Consultation</h1>
        {leadName
          ? <p className="scheduler-sub">Scheduling appointment for <strong>{leadName}</strong></p>
          : <p className="scheduler-sub">Each slot is booked per consultant — multiple users can share the same time window</p>
        }
      </div>

      {/* ── STEP 1 ── */}
      <section className="sched-section">
        <div className="section-head">
          <StepBadge number={1} active done={step2Active} />
          <div>
            <h2 className="section-title">Select date, duration & time window</h2>
            <p className="section-desc">Choose your appointment date and 2-hour availability window</p>
          </div>
        </div>

        <div className="top-controls">
          <div className="field-group">
            <label className="field-label" htmlFor="appt-date">Appointment date</label>
            <input id="appt-date" type="date" className="date-input" value={date} min={today}
              onChange={(e) => { setDate(e.target.value); setSelectedWindow(null); setSelectedSub(null); setSelectedUser(null); setBookingState("idle"); }} />
          </div>
          <div className="field-group">
            <label className="field-label">Call duration</label>
            <div className="dur-group">
              {DURATIONS.map((d) => (
                <button key={d.value} className={`dur-btn ${duration === d.value ? "selected" : ""}`} onClick={() => { setDuration(d.value); setSelectedSub(null); setSelectedUser(null); }}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="windows-row">
          {TIME_WINDOWS.map((win) => (
            <WindowCard key={win.id} win={win} selected={selectedWindow?.id === win.id} onClick={handleWindowClick} />
          ))}
        </div>
      </section>

      {/* ── STEP 2 ── */}
      <section className={`sched-section ${!step2Active ? "locked" : ""}`}>
        <div className="section-head">
          <StepBadge number={2} active={step2Active} done={step3Active} />
          <div>
            <h2 className="section-title">Select exact time slot</h2>
            <p className="section-desc">{selectedWindow ? `${duration}-min slots within ${selectedWindow.display} on ${date}` : "Select a window above first"}</p>
          </div>
        </div>
        {step2Active && (
          loadingBookings
            ? <div className="loading-row"><span className="spinner" /> Checking availability…</div>
            : <div className="sub-slots-grid">
                {subSlots.map((sub) => (
                  <SubSlotCard key={sub.label} subSlot={sub}
                    bookedByCount={mondayService.getOverlapCountForSubSlot(bookedRanges, sub.label)}
                    totalUsers={allUsersCount}
                    selected={selectedSub?.label === sub.label}
                    onClick={handleSubSlotClick} />
                ))}
              </div>
        )}
      </section>

      {/* ── STEP 3 ── */}
      <section className={`sched-section ${!step3Active ? "locked" : ""}`}>
        <div className="section-head">
          <StepBadge number={3} active={step3Active} done={step4Active} />
          <div>
            <h2 className="section-title">Select consultant</h2>
            <p className="section-desc">{selectedSub ? `Showing availability for ${selectedSub.label} on ${date}` : "Select an exact time slot first"}</p>
          </div>
        </div>
        {step3Active && (
          <div className="users-list">
            {loadingUsers && <div className="loading-row"><span className="spinner" /> Loading consultants…</div>}
            {!loadingUsers && users.length === 0 && <div className="empty-state">No consultants found.</div>}
            {!loadingUsers && users.map((user) => (
              <UserCard key={user.id} user={user} selected={selectedUser?.id === user.id} onClick={setSelectedUser} />
            ))}
          </div>
        )}
      </section>

      {/* ── STEP 4 ── */}
      {step4Active && !isSuccess && (
        <section className="sched-section">
          <div className="section-head">
            <StepBadge number={4} active={step4Active} done={isSuccess} />
            <div>
              <h2 className="section-title">Confirm & book</h2>
              <p className="section-desc">Review details before confirming</p>
            </div>
          </div>
          <div className="summary-card">
            {[
              ["Lead",             leadName || "—"],
              ["Date",             date],
              ["Time window",      selectedWindow?.display],
              ["Appointment slot", selectedSub?.label],
              ["Duration",         `${duration} minutes`],
              ["Consultant",       selectedUser?.name],
              ["Status",           "Scheduled"],
            ].map(([label, value]) => (
              <div key={label} className="summary-row">
                <span className="summary-label">{label}</span>
                <span className={`summary-value ${label === "Status" ? "highlight" : ""}`}>{value}</span>
              </div>
            ))}
          </div>
          {errorMsg && <div className="error-banner">{errorMsg}</div>}
          <button className={`book-btn ${bookingState === "loading" ? "loading" : ""}`} onClick={handleBook} disabled={!canBook || bookingState === "loading"}>
            {bookingState === "loading" ? "Booking…" : "Confirm Appointment"}
          </button>
        </section>
      )}

      {/* ── Success ── */}
      {isSuccess && (
        <div className="success-card">
          <div className="success-icon">✓</div>
          <h3 className="success-title">Appointment Booked!</h3>
          <p className="success-desc"><strong>{selectedUser?.name}</strong> scheduled for <strong>{selectedSub?.label}</strong> on <strong>{date}</strong>.</p>
          <p className="success-desc">Record created in your Appointment Scheduler board.</p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: "1.25rem" }}>
            <button className="reset-btn" onClick={handleReset}>Book another</button>
            {onBooked && (
              <button
                onClick={onBooked}
                style={{ marginTop: 0, padding: "10px 24px", borderRadius: 8, border: "none", background: "#111", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
              >
                Next: Design Development →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentSchedule;
