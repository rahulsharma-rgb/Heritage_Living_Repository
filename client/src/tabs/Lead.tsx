import React, { useState, useEffect, useCallback } from "react";
import "./Lead.css";

// ── Monday.com Column ID Map ──────────────────────────────────────────────────
// Name            → item name (handled separately via updateItemName)
// Lead Status     → color_mm2r939r   (status/color)
// Company         → text_mm2rcp6w    (text)
// Source          → status           (status)
// Date            → date4            (date)
// Phone           → phone_mm2rzs3t   (phone)
// Email           → email_mm2rdgc2   (email)
// Region          → color_mm2rhfmj   (status/color)
// Fabric Type     → color_mm2rx2d2   (status/color)
// Color Preference→ color_mm2re7dz   (status/color)
// Fabric GSM      → numeric_mm2rg0yv (numbers)
// Message         → long_text_mm2rndfw (long_text)
// Priority Level  → color_mm2r458d   (status/color)
// Quantity        → numeric_mm2r7830  (numbers)
// Follow Up Date  → date_mm2rxk2d    (date)
// Remarks         → long_text_mm2rjxzz (long_text)
// ─────────────────────────────────────────────────────────────────────────────

const COL = {
  LEAD_STATUS:      "color_mm2r939r",
  COMPANY:          "text_mm2rcp6w",
  SOURCE:           "status",
  DATE:             "date4",
  PHONE:            "phone_mm2rzs3t",
  EMAIL:            "email_mm2rdgc2",
  REGION:           "color_mm2rhfmj",
  FABRIC_TYPE:      "color_mm2rx2d2",
  COLOR_PREFERENCE: "color_mm2re7dz",
  FABRIC_GSM:       "numeric_mm2rg0yv",
  MESSAGE:          "long_text_mm2rndfw",
  PRIORITY_LEVEL:   "color_mm2r458d",
  QUANTITY:         "numeric_mm2r7830",
  FOLLOW_UP_DATE:   "date_mm2rxk2d",
  REMARKS:          "long_text_mm2rjxzz",
} as const;

// Static option lists — exact labels from Monday.com board (per screenshots)
const LEAD_STATUS_OPTIONS = ["In Conversation", "Qualified", "Junk", "New Lead", "Closed Won", "Closed Lost"];   // img1: orange/green/blue/grey
const SOURCE_OPTIONS      = ["Call", "Email", "Whatsapp"];                           // img2: orange/red/green
const REGION_OPTIONS      = ["India-North", "India-South", "India-East", "India-West"]; // img3: red/orange/green/blue
const FABRIC_TYPE_OPTIONS = ["Wool", "Linen", "Silk", "Cotton", "Polyester", "Nylon"]; // img4: red/orange/green/blue/purple/dark-green
const COLOR_PREF_OPTIONS  = ["Bold & Vibrant", "Nuturals", "Custom/Pantone", "Monochrome", "Earthy Tones", "Pastels"]; // img5
const PRIORITY_OPTIONS    = ["Low", "Medium", "High-Urgent"];                        // img6: grey/orange/red

interface LeadProps {
  itemId?: number;
  token?: string;
  onSaved?: (name?: string) => void;
}



function buildPayload(type: string, value: string): any {
  if (!value && value !== "0") return "";
  switch (type) {
    case "date":      return { date: value };
    case "phone":     return { phone: value, countryShortName: "IN" };
    case "email":     return { email: value, text: value };
    case "status":    return { label: value };
    case "color":     return { label: value };
    case "long_text": return { text: value };
    case "text":      return value;
    case "numbers":   return value;
    default:          return value;
  }
}

function parseValue(col: { id: string; value: string | null; text: string; type: string }): string {
  if (!col.value || col.value === "null") return "";
  try {
    const v = JSON.parse(col.value);
    if (col.type === "date")      return v.date  || "";
    if (col.type === "phone")     return v.phone || "";
    if (col.type === "email")     return v.email || "";
    if (col.type === "color" || col.type === "status") return v.label || col.text || "";
    if (col.type === "long_text") return v.text  || col.text || "";
  } catch {}
  return col.text || "";
}

// ── Icons ────────────────────────────────────────────────────────────────────
const IconUser = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);
const IconTag = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
    <line x1="7" y1="7" x2="7.01" y2="7"/>
  </svg>
);
const IconCalendar = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
    <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
  </svg>
);
const IconNote = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
  </svg>
);
const IconCheck = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const IconSave = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
    <polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
  </svg>
);
const IconPhone = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.41 2 2 0 0 1 3.6 1.21h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.82a16 16 0 0 0 6.29 6.29l.93-.93a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
  </svg>
);

// ── Stepper ───────────────────────────────────────────────────────────────────
const Stepper = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const num = parseFloat(value) || 0;
  return (
    <div className="lf-stepper">
      <button type="button" className="lf-stepper-btn" onClick={() => onChange(String(Math.max(0, num - 1)))}>−</button>
      <input
        className="lf-stepper-input"
        type="number"
        min="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button type="button" className="lf-stepper-btn" onClick={() => onChange(String(num + 1))}>+</button>
    </div>
  );
};

// ── Chip Group ────────────────────────────────────────────────────────────────
const ChipGroup = ({
  options,
  value,
  onChange,
  colorMap,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  colorMap?: Record<string, string>;
}) => (
  <div className="lf-chips">
    {options.map((opt) => {
      const active = value === opt;
      const hex = colorMap?.[opt];
      const activeStyle = active && hex
        ? { background: hex, borderColor: hex, color: "#fff", fontWeight: 600 }
        : {};
      const inactiveStyle = !active && hex
        ? { borderColor: hex + "55", color: hex }
        : {};
      return (
        <div
          key={opt}
          className={`lf-chip ${active ? "on" : ""}`}
          style={active ? activeStyle : inactiveStyle}
          onClick={() => onChange(active ? "" : opt)}
        >
          {opt}
        </div>
      );
    })}
  </div>
);

// ── Color Swatch ──────────────────────────────────────────────────────────────
const colorSwatches = [
  { label: "White",  bg: "#ffffff", border: "#d1d5db" },
  { label: "Cream",  bg: "#fef3c7", border: "#fde68a" },
  { label: "Grey",   bg: "#9ca3af", border: "#6b7280" },
  { label: "Light",  bg: "#e5e7eb", border: "#d1d5db" },
  { label: "Dark",   bg: "#374151", border: "#1f2937" },
  { label: "Multi",  bg: "linear-gradient(135deg,#ef4444,#3b82f6,#22c55e)", border: "transparent" },
];

const ColorSwatches = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <div className="lf-color-row">
    {colorSwatches.map((s) => (
      <div
        key={s.label}
        className={`lf-swatch ${value === s.label ? "sel" : ""}`}
        style={{ background: s.bg, borderColor: value === s.label ? "#111" : s.border }}
        title={s.label}
        onClick={() => onChange(value === s.label ? "" : s.label)}
      />
    ))}
    <div
      className={`lf-swatch lf-swatch-none ${value === "Custom" ? "sel" : ""}`}
      title="Custom"
      onClick={() => onChange(value === "Custom" ? "" : "Custom")}
    >
      <span style={{ fontSize: 10, color: "#9ca3af", fontWeight: 600 }}>+</span>
    </div>
  </div>
);

// ── Per-field color maps (matching exact Monday.com board colors) ─────────────
// Each map: label → hex background color
const STATUS_COLORS: Record<string, string> = {
  "In Conversation": "#f5a623",   // orange     (img1)
  "Qualified":       "#00b884",   // green      (img1)
  "Junk":            "#1f76c2",   // blue       (img1)
  "New Lead":        "#c4c4c4",   // grey       (img1)
  "Closed Won":      "#037f4c",   // dark green
  "Closed Lost":     "#e2445c",   // red
};

const SOURCE_COLORS: Record<string, string> = {
  "Call":     "#f5a623",   // orange  (img2)
  "Email":    "#e2445c",   // red     (img2)
  "Whatsapp": "#00b884",   // green   (img2)
};

const REGION_COLORS: Record<string, string> = {
  "India-North": "#e2445c",   // red     (img3)
  "India-South": "#f5a623",   // orange  (img3)
  "India-East":  "#00b884",   // green   (img3)
  "India-West":  "#1f76c2",   // blue    (img3)
};

const FABRIC_COLORS: Record<string, string> = {
  "Wool":      "#e2445c",   // red          (img4)
  "Linen":     "#f5a623",   // orange       (img4)
  "Silk":      "#00b884",   // green        (img4)
  "Cotton":    "#1f76c2",   // blue         (img4)
  "Polyester": "#9d50dd",   // purple       (img4)
  "Nylon":     "#037f4c",   // dark green   (img4)
};

const COLOR_PREF_COLORS: Record<string, string> = {
  "Bold & Vibrant":  "#e2445c",   // red          (img5)
  "Nuturals":        "#f5a623",   // orange       (img5)
  "Custom/Pantone":  "#8bc34a",   // lime green   (img5)
  "Monochrome":      "#676879",   // dark grey    (img5)
  "Earthy Tones":    "#7b4f35",   // brown        (img5)
  "Pastels":         "#68b5c5",   // teal-blue    (img5)
};

const PRIORITY_COLORS: Record<string, string> = {
  "Low":        "#c4c4c4",   // grey   (img6)
  "Medium":     "#f5a623",   // orange (img6)
  "High-Urgent":"#e2445c",   // red    (img6)
};

// ── Main Component ────────────────────────────────────────────────────────────
const Lead = ({ itemId, token, onSaved }: LeadProps) => {
  const [itemName, setItemName]   = useState("");
  const [values, setValues]       = useState<Record<string, string>>({});
  const [loading, setLoading]     = useState(false);
  const [saving, setSaving]       = useState(false);
  const [saved, setSaved]         = useState(false);
  const [error, setError]         = useState("");

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchItem = useCallback(async () => {
    if (!itemId || !token) return;
    setLoading(true); setError("");
    try {
      const res = await fetch(`/api/lead/item-full/${itemId}`, {
        headers: { authorization: token },
      });
      if (!res.ok) throw new Error("fetch failed");
      const item = await res.json();

      setItemName(item.name || "");
      const vals: Record<string, string> = { name: item.name || "" };
      (item.column_values || []).forEach((col: any) => {
        vals[col.id] = parseValue(col);
      });
      setValues(vals);
    } catch {
      setError("Could not load data from monday board.");
    } finally { setLoading(false); }
  }, [itemId, token]);

  useEffect(() => { fetchItem(); }, [fetchItem]);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const set = (colId: string, value: string) => {
    setSaved(false);
    setValues((prev) => ({ ...prev, [colId]: value }));
  };

  const updateColumn = async (columnId: string, type: string, value: string) => {
    if (!itemId || !token) return;
    const payload = buildPayload(type, value);
    const res = await fetch(`/api/lead/item/${itemId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", authorization: token },
      body: JSON.stringify({ columnId, value: payload }),
    });
    if (!res.ok) throw new Error(`Failed to save column ${columnId}`);
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setError("");
    try {
      const saves: Promise<any>[] = [];

      // Item name
      if (values["name"] && itemId && token) {
        saves.push(
          fetch(`/api/lead/item/${itemId}/name`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", authorization: token },
            body: JSON.stringify({ name: values["name"] }),
          })
        );
      }

      // All mapped columns
      const columnMap: Array<{ id: string; type: string }> = [
        { id: COL.LEAD_STATUS,      type: "color"     },
        { id: COL.COMPANY,          type: "text"      },
        { id: COL.SOURCE,           type: "status"    },
        { id: COL.DATE,             type: "date"      },
        { id: COL.PHONE,            type: "phone"     },
        { id: COL.EMAIL,            type: "email"     },
        { id: COL.REGION,           type: "color"     },
        { id: COL.FABRIC_TYPE,      type: "color"     },
        { id: COL.COLOR_PREFERENCE, type: "color"     },
        { id: COL.FABRIC_GSM,       type: "numbers"   },
        { id: COL.MESSAGE,          type: "long_text" },
        { id: COL.PRIORITY_LEVEL,   type: "color"     },
        { id: COL.QUANTITY,         type: "numbers"   },
        { id: COL.FOLLOW_UP_DATE,   type: "date"      },
        { id: COL.REMARKS,          type: "long_text" },
      ];

      saves.push(
        ...columnMap.map(({ id, type }) =>
          updateColumn(id, type, values[id] || "")
        )
      );

      await Promise.all(saves);
      setSaved(true);
      setTimeout(() => onSaved?.(values["name"] || itemName), 800);
    } catch {
      setError("Failed to save. Please try again.");
    } finally { setSaving(false); }
  };

  const handleReset = () => { fetchItem(); setSaved(false); setError(""); };

  // ── Completion ─────────────────────────────────────────────────────────────
  const allFields = [
    "name",
    COL.PHONE, COL.EMAIL, COL.COMPANY,
    COL.LEAD_STATUS, COL.SOURCE, COL.REGION,
    COL.FABRIC_TYPE, COL.COLOR_PREFERENCE,
    COL.FABRIC_GSM, COL.QUANTITY,
    COL.DATE, COL.FOLLOW_UP_DATE,
    COL.MESSAGE, COL.PRIORITY_LEVEL, COL.REMARKS,
  ];
  const filledCount = allFields.filter((k) => (values[k] || "").trim() !== "").length;
  const completion  = Math.round((filledCount / allFields.length) * 100);
  const leadBadge   = itemId ? `#TXL-${itemId}` : "#TXL-NEW";

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="lf-root">
      <div className="lf-loader"><div className="lf-spinner" /><p>Loading from monday board…</p></div>
    </div>
  );

  return (
    <div className="lf-root">
      <form onSubmit={handleSubmit}>

        <div className="lf-body">

            {/* Hero */}
            <div className="lf-hero">
              <div>
                <div className="lf-hero-name">{values["name"] || itemName || "New Lead"}</div>
                <div className="lf-hero-sub">Contact Information</div>
              </div>
              <div className="lf-hero-right">
                <div className="lf-id-badge">{leadBadge}</div>
                {values[COL.LEAD_STATUS] && (
                  <div className="lf-status-chip">{values[COL.LEAD_STATUS]}</div>
                )}
              </div>
            </div>

            {/* Completion */}
            <div className="lf-comp-row">
              <span className="lf-comp-lbl">Profile completion</span>
              <div className="lf-comp-bar-wrap">
                <div className="lf-comp-bar" style={{ width: `${completion}%` }} />
              </div>
              <span className="lf-comp-pct">{completion}%</span>
            </div>

            {/* ── Contact Info Card ── */}
            <div className="lf-card">
              <div className="lf-card-head">
                <div className="lf-card-icon ic-blue"><IconUser /></div>
                <div>
                  <div className="lf-card-ttl">Contact Information</div>
                  <div className="lf-card-sub">Buyer contact details</div>
                </div>
              </div>
              <div className="lf-grid lf-grid-3">
                {/* Name — full row */}
                <div className="lf-field lf-col-span-3">
                  <label className="lf-lbl">Name</label>
                  <input
                    className="lf-input"
                    placeholder="Full name"
                    value={values["name"] || ""}
                    onChange={(e) => set("name", e.target.value)}
                  />
                </div>

                {/* Phone — col id: phone_mm2rzs3t */}
                <div className="lf-field">
                  <label className="lf-lbl">Phone</label>
                  <div className="lf-phone-wrap">
                    <span className="lf-phone-icon"><IconPhone /></span>
                    <input
                      className="lf-phone-input"
                      type="tel"
                      placeholder="+91 98XXX XXXXX"
                      value={values[COL.PHONE] || ""}
                      onChange={(e) => set(COL.PHONE, e.target.value)}
                    />
                  </div>
                </div>

                {/* Email — col id: email_mm2rdgc2 */}
                <div className="lf-field">
                  <label className="lf-lbl">Email</label>
                  <input
                    className="lf-input"
                    type="email"
                    placeholder="email@example.com"
                    value={values[COL.EMAIL] || ""}
                    onChange={(e) => set(COL.EMAIL, e.target.value)}
                  />
                </div>

                {/* Company — col id: text_mm2rcp6w */}
                <div className="lf-field">
                  <label className="lf-lbl">Company</label>
                  <input
                    className="lf-input"
                    placeholder="Enter company"
                    value={values[COL.COMPANY] || ""}
                    onChange={(e) => set(COL.COMPANY, e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* ── Lead Details Card ── */}
            <div className="lf-card">
              <div className="lf-card-head">
                <div className="lf-card-icon ic-purple"><IconTag /></div>
                <div>
                  <div className="lf-card-ttl">Lead Details</div>
                  <div className="lf-card-sub">Status, source and classification</div>
                </div>
              </div>

              {/* Status — col id: color_mm2r939r */}
              <div className="lf-field lf-mb">
                <label className="lf-lbl">Status <span className="lf-col-id">color_mm2r939r</span></label>
                <ChipGroup
                  options={LEAD_STATUS_OPTIONS}
                  value={values[COL.LEAD_STATUS] || ""}
                  onChange={(v) => set(COL.LEAD_STATUS, v)}
                  colorMap={STATUS_COLORS}
                />
              </div>

              <div className="lf-grid lf-grid-2 lf-mb">
                {/* Source — col id: status */}
                <div className="lf-field">
                  <label className="lf-lbl">Source <span className="lf-col-id">status</span></label>
                  <ChipGroup
                    options={SOURCE_OPTIONS}
                    value={values[COL.SOURCE] || ""}
                    onChange={(v) => set(COL.SOURCE, v)}
                    colorMap={SOURCE_COLORS}
                  />
                </div>

                {/* Priority Level — col id: color_mm2r458d */}
                <div className="lf-field">
                  <label className="lf-lbl">Priority Level <span className="lf-col-id">color_mm2r458d</span></label>
                  <ChipGroup
                    options={PRIORITY_OPTIONS}
                    value={values[COL.PRIORITY_LEVEL] || ""}
                    onChange={(v) => set(COL.PRIORITY_LEVEL, v)}
                    colorMap={PRIORITY_COLORS}
                  />
                </div>
              </div>

              {/* Region — col id: color_mm2rhfmj */}
              <div className="lf-field lf-mb">
                <label className="lf-lbl">Region <span className="lf-col-id">color_mm2rhfmj</span></label>
                <ChipGroup
                  options={REGION_OPTIONS}
                  value={values[COL.REGION] || ""}
                  onChange={(v) => set(COL.REGION, v)}
                  colorMap={REGION_COLORS}
                />
              </div>

              <div className="lf-divider" />

              {/* Fabric Type — col id: color_mm2rx2d2 */}
              <div className="lf-field lf-mb">
                <label className="lf-lbl">Fabric Type <span className="lf-col-id">color_mm2rx2d2</span></label>
                <ChipGroup
                  options={FABRIC_TYPE_OPTIONS}
                  value={values[COL.FABRIC_TYPE] || ""}
                  onChange={(v) => set(COL.FABRIC_TYPE, v)}
                  colorMap={FABRIC_COLORS}
                />
              </div>

              <div className="lf-grid lf-grid-2">
                {/* Color Preference — col id: color_mm2re7dz */}
                <div className="lf-field">
                  <label className="lf-lbl">Color Preference <span className="lf-col-id">color_mm2re7dz</span></label>
                  <ColorSwatches
                    value={values[COL.COLOR_PREFERENCE] || ""}
                    onChange={(v) => set(COL.COLOR_PREFERENCE, v)}
                  />
                  <ChipGroup
                    options={COLOR_PREF_OPTIONS}
                    value={values[COL.COLOR_PREFERENCE] || ""}
                    onChange={(v) => set(COL.COLOR_PREFERENCE, v)}
                    colorMap={COLOR_PREF_COLORS}
                  />
                </div>

                <div className="lf-grid lf-grid-1" style={{ gap: "12px" }}>
                  {/* Fabric GSM — col id: numeric_mm2rg0yv */}
                  <div className="lf-field">
                    <label className="lf-lbl">Fabric GSM <span className="lf-col-id">numeric_mm2rg0yv</span></label>
                    <Stepper
                      value={values[COL.FABRIC_GSM] || "0"}
                      onChange={(v) => set(COL.FABRIC_GSM, v)}
                    />
                  </div>

                  {/* Quantity — col id: numeric_mm2r7830 */}
                  <div className="lf-field">
                    <label className="lf-lbl">Quantity <span className="lf-col-id">numeric_mm2r7830</span></label>
                    <Stepper
                      value={values[COL.QUANTITY] || "0"}
                      onChange={(v) => set(COL.QUANTITY, v)}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* ── Timeline Card ── */}
            <div className="lf-card">
              <div className="lf-card-head">
                <div className="lf-card-icon ic-amber"><IconCalendar /></div>
                <div>
                  <div className="lf-card-ttl">Timeline</div>
                  <div className="lf-card-sub">Lead date and follow-up schedule</div>
                </div>
              </div>
              <div className="lf-grid lf-grid-2">
                {/* Date — col id: date4 */}
                <div className="lf-field">
                  <label className="lf-lbl">Date <span className="lf-col-id">date4</span></label>
                  <input
                    className="lf-input"
                    type="date"
                    value={values[COL.DATE] || ""}
                    onChange={(e) => set(COL.DATE, e.target.value)}
                  />
                </div>

                {/* Follow Up Date — col id: date_mm2rxk2d */}
                <div className="lf-field">
                  <label className="lf-lbl">Follow Up Date <span className="lf-col-id">date_mm2rxk2d</span></label>
                  <input
                    className="lf-input"
                    type="date"
                    value={values[COL.FOLLOW_UP_DATE] || ""}
                    onChange={(e) => set(COL.FOLLOW_UP_DATE, e.target.value)}
                  />
                </div>
              </div>

              {/* Completion bar in timeline */}
              <div className="lf-timeline-prog">
                <span className="lf-comp-lbl">Lead completion</span>
                <div className="lf-comp-bar-wrap">
                  <div className="lf-comp-bar" style={{ width: `${completion}%` }} />
                </div>
                <span className="lf-comp-pct">{completion}%</span>
              </div>
            </div>

            {/* ── Notes Card ── */}
            <div className="lf-card">
              <div className="lf-card-head">
                <div className="lf-card-icon ic-green"><IconNote /></div>
                <div>
                  <div className="lf-card-ttl">Notes & Remarks</div>
                  <div className="lf-card-sub">Client message and internal notes</div>
                </div>
              </div>
              <div className="lf-grid lf-grid-1" style={{ gap: "14px" }}>
                {/* Message — col id: long_text_mm2rndfw */}
                <div className="lf-field">
                  <label className="lf-lbl">Message <span className="lf-col-id">long_text_mm2rndfw</span></label>
                  <textarea
                    className="lf-input lf-textarea"
                    rows={3}
                    placeholder="Enter client message…"
                    value={values[COL.MESSAGE] || ""}
                    onChange={(e) => set(COL.MESSAGE, e.target.value)}
                  />
                </div>

                {/* Remarks — col id: long_text_mm2rjxzz */}
                <div className="lf-field">
                  <label className="lf-lbl">
                    Remarks <span className="lf-col-id">long_text_mm2rjxzz</span>
                    <span className="lf-internal-note"> (internal)</span>
                  </label>
                  <textarea
                    className="lf-intnl"
                    rows={3}
                    placeholder="Enter internal remarks…"
                    value={values[COL.REMARKS] || ""}
                    onChange={(e) => set(COL.REMARKS, e.target.value)}
                  />
                </div>
              </div>
            </div>

          </div>{/* end lf-body */}

        <div className="lf-footer">
          <div className="lf-footer-left">
            {error  && <div className="lf-error-pill">⚠ {error}</div>}
            {saved  && <div className="lf-saved-pill"><IconCheck /> Board updated</div>}
            {!saved && !error && <span className="lf-footer-hint">{leadBadge} · {completion}% complete</span>}
          </div>
          <div className="lf-footer-right">
            <button type="button" className="lf-btn" onClick={handleReset}>Reset</button>
            <button type="submit" className="lf-btn lf-btn-primary" disabled={saving}>
              {saving ? <><span className="lf-btn-spinner" /> Saving…</> : <><IconSave /> Save Lead</>}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
};

export default Lead;