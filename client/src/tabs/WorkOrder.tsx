import React, { useState, useEffect, useCallback } from "react";
import mondaySdk from "monday-sdk-js";
import "./WorkOrder.css";

const monday = mondaySdk();

const WO_BOARD_ID = 5028053101;

const WO_COLUMNS = {
  status:    "color_mm2r2f0g",
  estHours:  "numeric_mm2r1sdp",
  priority:  "color_mm2s44n9",
  woDate:    "date_mm2rg69t",
  dueDate:   "date_mm2rssmp",
  quotation: "board_relation_mm2s3e55",
  unitPrice: "numeric_mm2skqbw",
  quantity:  "numeric_mm2snzq0",
};

interface WOProps { leadItemId?: number; leadName?: string; }

interface WOForm {
  status: string; priority: string;
  estHours: string; woDate: string; dueDate: string;
  unitPrice: string; quantity: string; notes: string;
}

const initialForm: WOForm = {
  status: "", priority: "", estHours: "", woDate: "",
  dueDate: "", unitPrice: "", quantity: "", notes: "",
};

const SaveIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M19 21H5a2 2 0 0 0-2-2v-4h14v4a2 2 0 0 0 2 2z"/><path d="M17 21V13H7v8"/><path d="M7 3H5a2 2 0 0 0-2 2v4h18V5a2 2 0 0 0-2-2h-2"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const ClipboardIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
  </svg>
);
const CalendarIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
  </svg>
);
const TagIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>
  </svg>
);

const WorkOrder = ({ leadItemId, leadName }: WOProps) => {
  const [form, setForm]                     = useState<WOForm>(initialForm);
  const [loading, setLoading]               = useState(false);
  const [saving, setSaving]                 = useState(false);
  const [saved, setSaved]                   = useState(false);
  const [existingItemId, setExistingItemId] = useState<string | null>(null);
  const [statusLabels, setStatusLabels]     = useState<string[]>([]);
  const [priorityLabels, setPriorityLabels] = useState<string[]>([]);
  const [totalAmount, setTotalAmount]       = useState<string>("");

  // ── Fetch status/priority labels ──
  useEffect(() => {
    const fetchCols = async () => {
      try {
        const res = await monday.api(`query { boards(ids: ${WO_BOARD_ID}) { columns { id type settings_str } } }`) as any;
        (res?.data?.boards?.[0]?.columns || []).forEach((col: any) => {
          if (!col.settings_str) return;
          try {
            const s = JSON.parse(col.settings_str);
            const labels = (Object.values(s.labels || {}) as string[]).filter(l => l && l.trim());
            if (col.id === WO_COLUMNS.status)   setStatusLabels(labels);
            if (col.id === WO_COLUMNS.priority) setPriorityLabels(labels);
          } catch {}
        });
      } catch {}
    };
    fetchCols();
  }, []);

  // ── Fetch existing Work Order by lead name ──
  const fetchExisting = useCallback(async () => {
    if (!leadName && !leadItemId) return;
    setLoading(true);
    try {
      const res = await monday.api(`
        query {
          boards(ids: ${WO_BOARD_ID}) {
            items_page(limit: 500) {
              items { id name column_values { id value text type } }
            }
          }
        }
      `) as any;

      const allItems = res?.data?.boards?.[0]?.items_page?.items || [];

      // Match by name containing lead name or leadItemId
      const patterns = [
        leadName ? `Work Order – ${leadName}` : "",
        leadName ? `Work Order - ${leadName}` : "",
        leadItemId ? String(leadItemId) : "",
      ].filter(Boolean);

      const linked = allItems.find((item: any) =>
        patterns.some(p => item.name?.includes(p))
      );

      if (linked) {
        setExistingItemId(linked.id);
        const u: any = { ...initialForm };
        linked.column_values?.forEach((col: any) => {
          const { id, text, value } = col;
          if (id === WO_COLUMNS.status)   u.status   = text || "";
          if (id === WO_COLUMNS.priority) u.priority = text || "";
          if (id === WO_COLUMNS.estHours) u.estHours = text || "";
          if (id === WO_COLUMNS.unitPrice) u.unitPrice = text || "";
          if (id === WO_COLUMNS.quantity)  u.quantity  = text || "";
          if (id === WO_COLUMNS.woDate) {
            try { u.woDate = value ? JSON.parse(value)?.date || "" : ""; } catch {}
          }
          if (id === WO_COLUMNS.dueDate) {
            try { u.dueDate = value ? JSON.parse(value)?.date || "" : ""; } catch {}
          }
        });
        setForm(u);
        // Calculate total
        const qty   = parseFloat(u.quantity  || "0");
        const price = parseFloat(u.unitPrice || "0");
        if (qty && price) setTotalAmount((qty * price).toFixed(2));
      }
    } catch (e) {
      console.error("[WO] fetchExisting error:", e);
    } finally {
      setLoading(false);
    }
  }, [leadItemId, leadName]);

  useEffect(() => { fetchExisting(); }, [fetchExisting]);

  // Recalculate total when qty or price changes
  useEffect(() => {
    const qty   = parseFloat(form.quantity  || "0");
    const price = parseFloat(form.unitPrice || "0");
    setTotalAmount(qty && price ? (qty * price).toFixed(2) : "");
  }, [form.quantity, form.unitPrice]);

  const set = (field: keyof WOForm, value: string) => {
    setSaved(false);
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingItemId) return;
    setSaving(true);

    const updates: Record<string, any> = {};
    if (form.status)    updates[WO_COLUMNS.status]    = { label: form.status };
    if (form.priority)  updates[WO_COLUMNS.priority]  = { label: form.priority };
    if (form.estHours)  updates[WO_COLUMNS.estHours]  = form.estHours;
    if (form.woDate)    updates[WO_COLUMNS.woDate]    = { date: form.woDate };
    if (form.dueDate)   updates[WO_COLUMNS.dueDate]   = { date: form.dueDate };
    if (form.unitPrice) updates[WO_COLUMNS.unitPrice] = form.unitPrice;
    if (form.quantity)  updates[WO_COLUMNS.quantity]  = form.quantity;

    try {
      await Promise.all(
        Object.entries(updates).map(([colId, val]) =>
          monday.api(`
            mutation {
              change_column_value(
                board_id: ${WO_BOARD_ID}, item_id: ${existingItemId},
                column_id: "${colId}", value: ${JSON.stringify(JSON.stringify(val))}
              ) { id }
            }
          `)
        )
      );
      setSaved(true);
      monday.execute("notice", { message: "Work Order updated!", type: "success" });
    } catch (e) {
      console.error(e);
      monday.execute("notice", { message: "Failed to update Work Order.", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="wo-root">
      <div className="wo-loader"><div className="wo-spinner"/><p>Loading Work Order…</p></div>
    </div>
  );

  if (!existingItemId && !loading) return (
    <div className="wo-root">
      <div className="wo-header">
        <h1 className="wo-title">Work Order</h1>
        <p className="wo-sub">{leadName ? `For: ${leadName}` : "Work order management"}</p>
      </div>
      <div className="wo-empty">
        <div className="wo-empty-icon">📋</div>
        <h3>No Work Order yet</h3>
        <p>A Work Order is created automatically when a Quotation is <strong>Approved</strong> in the Quotation Management tab.</p>
      </div>
    </div>
  );

  return (
    <div className="wo-root">

      {/* Header */}
      <div className="wo-header">
        <div className="wo-header-top">
          <div>
            <h1 className="wo-title">Work Order</h1>
            {leadName
              ? <p className="wo-sub">Work order for <strong>{leadName}</strong></p>
              : <p className="wo-sub">Manage work order details</p>
            }
          </div>
          <span className="wo-id-badge">#{existingItemId}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit}>

        {/* Status & Priority */}
        <div className="wo-card">
          <div className="wo-card-head">
            <div className="wo-card-icon ic-blue"><TagIcon/></div>
            <div><div className="wo-card-ttl">Status & Priority</div><div className="wo-card-sub">Current stage and urgency</div></div>
          </div>
          <div className="wo-field" style={{ marginBottom: 20 }}>
            <div className="wo-lbl">Status</div>
            <div className="wo-chips">
              {(statusLabels.length ? statusLabels : ["New", "In Progress", "On Hold", "Completed"]).map(s => (
                <div key={s} className={`wo-chip ${form.status === s ? "on" : ""}`} onClick={() => set("status", s)}>{s}</div>
              ))}
            </div>
          </div>
          <div className="wo-field">
            <div className="wo-lbl">Priority</div>
            <div className="wo-chips">
              {(priorityLabels.length ? priorityLabels : ["Low", "Medium", "High", "Critical"]).map(p => (
                <div key={p} className={`wo-chip wo-chip-priority ${form.priority === p ? `on-${p.toLowerCase()}` : ""}`} onClick={() => set("priority", p)}>{p}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Dates & Hours */}
        <div className="wo-card">
          <div className="wo-card-head">
            <div className="wo-card-icon ic-amber"><CalendarIcon/></div>
            <div><div className="wo-card-ttl">Schedule</div><div className="wo-card-sub">Dates and estimated effort</div></div>
          </div>
          <div className="wo-grid wo-grid-3">
            <div className="wo-field">
              <div className="wo-lbl">Work Order Date</div>
              <input className="wo-input" type="date" value={form.woDate} onChange={e => set("woDate", e.target.value)}/>
            </div>
            <div className="wo-field">
              <div className="wo-lbl">Due Date</div>
              <input className="wo-input" type="date" value={form.dueDate} onChange={e => set("dueDate", e.target.value)}/>
            </div>
            <div className="wo-field">
              <div className="wo-lbl">Estimated Hours</div>
              <input className="wo-input" type="number" placeholder="0" value={form.estHours} onChange={e => set("estHours", e.target.value)}/>
            </div>
          </div>
        </div>

        {/* Pricing */}
        <div className="wo-card">
          <div className="wo-card-head">
            <div className="wo-card-icon ic-green"><ClipboardIcon/></div>
            <div><div className="wo-card-ttl">Pricing</div><div className="wo-card-sub">Quantity, unit price and total</div></div>
          </div>
          <div className="wo-grid wo-grid-3">
            <div className="wo-field">
              <div className="wo-lbl">Quantity</div>
              <input className="wo-input" type="number" placeholder="0" value={form.quantity} onChange={e => set("quantity", e.target.value)}/>
            </div>
            <div className="wo-field">
              <div className="wo-lbl">Unit Price (₹)</div>
              <div className="wo-amount-wrap">
                <span className="wo-currency">₹</span>
                <input className="wo-input wo-amount-input" type="number" placeholder="0.00" value={form.unitPrice} onChange={e => set("unitPrice", e.target.value)}/>
              </div>
            </div>
            <div className="wo-field">
              <div className="wo-lbl">Total Amount</div>
              <div className="wo-total-box">
                {totalAmount ? `₹ ${totalAmount}` : "—"}
                <span className="wo-formula-hint">= Qty × Unit Price</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="wo-footer">
          <div className="wo-footer-left">
            {saved
              ? <div className="wo-saved-pill"><CheckIcon/> Work Order updated</div>
              : <span className="wo-footer-hint">{leadName ? `For: ${leadName}` : "Syncs with Monday.com"}</span>
            }
          </div>
          <div className="wo-footer-right">
            <button type="button" className="wo-btn" onClick={() => { fetchExisting(); setSaved(false); }}>Refresh</button>
            <button type="submit" className="wo-btn wo-btn-primary" disabled={saving || !existingItemId}>
              <SaveIcon/> {saving ? "Saving..." : "Update Work Order"}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
};

export default WorkOrder;
