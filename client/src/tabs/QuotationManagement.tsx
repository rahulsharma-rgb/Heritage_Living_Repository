import React, { useState, useEffect, useCallback } from "react";
import mondaySdk from "monday-sdk-js";
import "./QuotationManagement.css";

const monday = mondaySdk();

const BOARD_ID    = 5028067215;
const WO_BOARD_ID = 5028053101;

const COLUMN_IDS = {
  leadRelation:     "board_relation_mm2sqp1e",
  status:           "status",
  quotationDate:    "date4",
  quotationAmount:  "numeric_mm2s509",
  customerResponse: "color_mm2s71gg",
  remarks:          "long_text_mm2sd8de",
};

const WO_COLUMN_IDS = {
  status:      "color_mm2r2f0g",
  estHours:    "numeric_mm2r1sdp",
  priority:    "color_mm2s44n9",
  woDate:      "date_mm2rg69t",
  dueDate:     "date_mm2rssmp",
  quotation:   "board_relation_mm2s3e55",
  unitPrice:   "numeric_mm2skqbw",
  quantity:    "numeric_mm2snzq0",
};

interface QMProps { leadItemId?: number; leadName?: string; }

interface QMForm {
  status: string; quotationDate: string;
  quotationAmount: string; customerResponse: string; remarks: string;
}

const initialForm: QMForm = {
  status: "", quotationDate: "", quotationAmount: "", customerResponse: "", remarks: "",
};

function calcCompletion(f: QMForm): number {
  return Math.round(([f.status, f.quotationDate, f.quotationAmount, f.customerResponse].filter(Boolean).length / 4) * 100);
}

function getNamePatterns(leadName?: string, leadItemId?: number): string[] {
  const p: string[] = [];
  if (leadName) { p.push(`Quotation – ${leadName}`); p.push(`Quotation - ${leadName}`); }
  if (leadItemId) p.push(String(leadItemId));
  return p;
}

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
const TagIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>
  </svg>
);
const CalendarIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
  </svg>
);
const FileIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
  </svg>
);

const QuotationManagement = ({ leadItemId, leadName }: QMProps) => {
  const [form, setForm]                     = useState<QMForm>(initialForm);
  const [saved, setSaved]                   = useState(false);
  const [isSubmitting, setIsSubmitting]     = useState(false);
  const [loading, setLoading]               = useState(false);
  const [existingItemId, setExistingItemId] = useState<string | null>(null);
  const [statusLabels, setStatusLabels]     = useState<string[]>([]);
  const [responseLabels, setResponseLabels] = useState<string[]>([]);
  const [woCreated, setWoCreated]           = useState(false);

  useEffect(() => {
    const fetchColumns = async () => {
      try {
        const res = await monday.api(`query { boards(ids: ${BOARD_ID}) { columns { id type settings_str } } }`) as any;
        (res?.data?.boards?.[0]?.columns || []).forEach((col: any) => {
          if (!col.settings_str) return;
          try {
            const s = JSON.parse(col.settings_str);
            const labels = (Object.values(s.labels || {}) as string[]).filter(l => l && l.trim());
            if (col.id === COLUMN_IDS.status)           setStatusLabels(labels);
            if (col.id === COLUMN_IDS.customerResponse) setResponseLabels(labels);
          } catch {}
        });
      } catch {}
    };
    fetchColumns();
  }, []);

  const fetchExisting = useCallback(async () => {
    if (!leadItemId && !leadName) return;
    setLoading(true);
    try {
      const res = await monday.api(`
        query {
          boards(ids: ${BOARD_ID}) {
            items_page(limit: 500) {
              items { id name column_values { id value text type } }
            }
          }
        }
      `) as any;
      const allItems = res?.data?.boards?.[0]?.items_page?.items || [];
      const patterns = getNamePatterns(leadName, leadItemId);
      const linked   = allItems.find((item: any) => patterns.some(p => item.name?.includes(p)));

      if (linked) {
        setExistingItemId(linked.id);
        const u: any = { ...initialForm };
        linked.column_values?.forEach((col: any) => {
          const { id, text, value } = col;
          if (id === COLUMN_IDS.status)           u.status           = text || "";
          if (id === COLUMN_IDS.customerResponse) u.customerResponse = text || "";
          if (id === COLUMN_IDS.quotationAmount)  u.quotationAmount  = text || "";
          if (id === COLUMN_IDS.remarks)            u.remarks          = text || "";
          if (id === COLUMN_IDS.quotationDate) {
            try { u.quotationDate = value ? JSON.parse(value)?.date || "" : ""; } catch {}
          }
        });
        setForm(u);
      }
    } catch (e) {
      console.error("[QM] fetchExisting error:", e);
    } finally {
      setLoading(false);
    }
  }, [leadItemId, leadName]);

  useEffect(() => { fetchExisting(); }, [fetchExisting]);

  const set = (field: keyof QMForm, value: string) => {
    setSaved(false);
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const createWorkOrder = async (quotationItemId: string) => {
    const woColVals: Record<string, any> = {
      [WO_COLUMN_IDS.status]:    { label: "Not Started" },
      [WO_COLUMN_IDS.quotation]: { item_ids: [String(quotationItemId)] },
    };
    if (form.quotationDate)   woColVals[WO_COLUMN_IDS.woDate]    = { date: form.quotationDate };
    if (form.quotationAmount) woColVals[WO_COLUMN_IDS.unitPrice]  = form.quotationAmount;

    const res = await monday.api(`
      mutation ($boardId: ID!, $itemName: String!, $columnValues: JSON!) {
        create_item(board_id: $boardId, item_name: $itemName, column_values: $columnValues) { id }
      }
    `, {
      variables: {
        boardId:      WO_BOARD_ID,
        itemName:     leadName ? `Work Order – ${leadName}` : "New Work Order",
        columnValues: JSON.stringify(woColVals),
      }
    }) as any;

    return res?.data?.create_item?.id;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const colVals: Record<string, any> = {};
    if (form.status)           colVals[COLUMN_IDS.status]           = { label: form.status };
    if (form.quotationDate)    colVals[COLUMN_IDS.quotationDate]    = { date: form.quotationDate };
    if (form.quotationAmount)  colVals[COLUMN_IDS.quotationAmount]  = form.quotationAmount;
    if (form.customerResponse) colVals[COLUMN_IDS.customerResponse] = { label: form.customerResponse };
    if (form.remarks)          colVals[COLUMN_IDS.remarks]          = { text: form.remarks };
    if (leadItemId)            colVals[COLUMN_IDS.leadRelation]     = { item_ids: [String(leadItemId)] };

    try {
      let savedItemId = existingItemId;

      if (existingItemId) {
        // Update existing quotation
        await Promise.all(
          Object.entries(colVals).map(([colId, val]) =>
            monday.api(`
              mutation {
                change_column_value(
                  board_id: ${BOARD_ID}, item_id: ${existingItemId},
                  column_id: "${colId}", value: ${JSON.stringify(JSON.stringify(val))}
                ) { id }
              }
            `)
          )
        );
      } else {
        // Create new quotation
        const res = await monday.api(`
          mutation ($boardId: ID!, $itemName: String!, $columnValues: JSON!) {
            create_item(board_id: $boardId, item_name: $itemName, column_values: $columnValues) { id }
          }
        `, {
          variables: {
            boardId:      BOARD_ID,
            itemName:     leadName ? `Quotation – ${leadName}` : "New Quotation",
            columnValues: JSON.stringify(colVals),
          }
        }) as any;
        if (res?.data?.create_item?.id) {
          savedItemId = res.data.create_item.id;
          setExistingItemId(savedItemId);
        }
      }

      // ── Create Work Order when Customer Response is Approved or Accepted ──
      const isApproved = ["approved", "accepted"].includes(form.customerResponse.toLowerCase());
      if (isApproved && savedItemId && !woCreated) {
        try {
          const woId = await createWorkOrder(savedItemId);
          if (woId) {
            setWoCreated(true);
            monday.execute("notice", { message: "✅ Work Order created!", type: "success" });
          }
        } catch (woErr) {
          console.error("[QM] Work Order creation failed:", woErr);
          monday.execute("notice", { message: "Quotation saved but Work Order creation failed.", type: "error" });
        }
      }

      setSaved(true);
      if (!isApproved) {
        monday.execute("notice", { message: existingItemId ? "Quotation updated!" : "Quotation created!", type: "success" });
      }
    } catch (e) {
      console.error(e);
      monday.execute("notice", { message: "Failed to save quotation.", type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const completion = calcCompletion(form);

  if (loading) return (
    <div className="qm-root">
      <div className="qm-loader"><div className="qm-spinner"/><p>Loading quotation record…</p></div>
    </div>
  );

  return (
    <div className="qm-root">

      <div className="qm-header">
        <div className="qm-header-top">
          <div>
            <h1 className="qm-title">Quotation Management</h1>
            {leadName
              ? <p className="qm-sub">Quotation for <strong>{leadName}</strong></p>
              : <p className="qm-sub">Create and manage quotations for leads</p>
            }
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {existingItemId && <span className="qm-existing-badge">✏ Editing existing record</span>}
            {woCreated      && <span className="qm-wo-badge">✅ Work Order created</span>}
          </div>
        </div>
      </div>

      <div className="qm-completion">
        <span className="qm-comp-lbl">Form completion</span>
        <div className="qm-comp-bar-wrap"><div className="qm-comp-bar" style={{ width: `${completion}%` }}/></div>
        <span className="qm-comp-pct">{completion}%</span>
      </div>

      <form onSubmit={handleSubmit}>

        <div className="qm-card">
          <div className="qm-card-head">
            <div className="qm-card-icon ic-blue"><TagIcon/></div>
            <div><div className="qm-card-ttl">Quotation Status</div><div className="qm-card-sub">Current stage and customer response</div></div>
          </div>
          <div className="qm-field" style={{ marginBottom: 20 }}>
            <div className="qm-lbl">Status</div>
            <div className="qm-chips">
              {(statusLabels.length ? statusLabels : ["Draft", "Sent", "Approved", "Rejected"]).map(s => (
                <div key={s} className={`qm-chip ${form.status === s ? "on" : ""}`} onClick={() => set("status", s)}>{s}</div>
              ))}
            </div>
          </div>
          <div className="qm-field">
            <div className="qm-lbl">Customer Response</div>
            <div className="qm-chips">
              {(responseLabels.length ? responseLabels : ["Pending", "Accepted", "Negotiating", "Declined", "Approved"]).map(r => (
                <div key={r} className={`qm-chip ${form.customerResponse === r ? "on" : ""} ${["Approved","Accepted"].includes(r) ? "qm-chip-approved" : ""}`} onClick={() => set("customerResponse", r)}>{r}</div>
              ))}
            </div>
            {["approved","accepted"].includes(form.customerResponse.toLowerCase()) && !woCreated && (
              <p className="qm-wo-hint">💡 A Work Order will be created automatically when you save.</p>
            )}
          </div>
        </div>

        <div className="qm-card">
          <div className="qm-card-head">
            <div className="qm-card-icon ic-amber"><CalendarIcon/></div>
            <div><div className="qm-card-ttl">Quotation Details</div><div className="qm-card-sub">Amount and date</div></div>
          </div>
          <div className="qm-grid qm-grid-2">
            <div className="qm-field">
              <div className="qm-lbl">Quotation Amount (₹)</div>
              <div className="qm-amount-wrap">
                <span className="qm-currency">₹</span>
                <input className="qm-input qm-amount-input" type="number" placeholder="0.00" value={form.quotationAmount} onChange={e => set("quotationAmount", e.target.value)}/>
              </div>
            </div>
            <div className="qm-field">
              <div className="qm-lbl">Quotation Date</div>
              <input className="qm-input" type="date" value={form.quotationDate} onChange={e => set("quotationDate", e.target.value)}/>
            </div>
          </div>
        </div>

        <div className="qm-footer">
          <div className="qm-footer-left">
            {saved
              ? <div className="qm-saved-pill"><CheckIcon/> {existingItemId ? "Quotation updated" : "Quotation created"}</div>
              : <span className="qm-footer-hint">{leadName ? `For: ${leadName}` : "Syncs with Monday.com"}</span>
            }
          </div>
          <div className="qm-footer-right">
            <button type="button" className="qm-btn" onClick={() => { setForm(initialForm); setSaved(false); }}>Reset</button>
            <button type="submit" className="qm-btn qm-btn-primary" disabled={isSubmitting}>
              <SaveIcon/> {isSubmitting ? "Saving..." : existingItemId ? "Update Quotation" : "Save Quotation"}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
};

export default QuotationManagement;
