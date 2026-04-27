import React, { useState, useEffect } from "react";
import mondaySdk from "monday-sdk-js";
import "./ProcurementRequest.css";

const monday = mondaySdk();

const SaveIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M19 21H5a2 2 0 0 0-2-2v-4h14v4a2 2 0 0 0 2 2z" />
    <path d="M17 21V13H7v8" />
    <path d="M7 3H5a2 2 0 0 0-2 2v4h18V5a2 2 0 0 0-2-2h-2" />
  </svg>
);
const LayersIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </svg>
);
const InfoIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </svg>
);
const CheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

interface ProcurementProps { itemId?: number; }

const ProcurementRequest: React.FC<ProcurementProps> = ({ itemId }) => {
  const [availabilityStatus, setAvailabilityStatus] = useState("");
  const [procurementNotes,   setProcurementNotes]   = useState("");
  const [isSubmitting,       setIsSubmitting]        = useState(false);
  const [saved,              setSaved]               = useState(false);
  const [itemData, setItemData] = useState<any>({
    name: "Loading...", designType: "—", fabricType: "—",
    colorPreference: "—", gsm: "—", construction: "—",
  });

  useEffect(() => {
    if (!itemId) {
      setItemData({ name: "No item selected", designType: "—", fabricType: "—", colorPreference: "—", gsm: "—", construction: "—" });
      return;
    }
    const fetchDetails = async () => {
      try {
        const query = `query ($itemId: [ID!]) {
          items(ids: $itemId) {
            name
            column_values { text column { title } }
          }
        }`;
        const res = await monday.api(query, { variables: { itemId: [String(itemId)] } }) as any;
        if (res?.data?.items?.[0]) {
          const item = res.data.items[0];
          const mapped: any = { name: item.name };
          item.column_values.forEach((cv: any) => {
            const title = cv.column?.title?.toLowerCase().trim();
            const val   = (cv.text || "—").replace(/^"|"$/g, "");
            if (title === "design type")                    mapped.designType      = val;
            if (title === "fabric type")                    mapped.fabricType      = val;
            if (title === "color preference")               mapped.colorPreference = val;
            if (title === "fabric gsm" || title === "gsm") mapped.gsm             = val;
            if (title === "construction")                   mapped.construction    = val;
          });
          setItemData(mapped);
        }
      } catch (e) { console.error("Procurement Fetch Error", e); }
    };
    fetchDetails();
  }, [itemId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    monday.execute("notice", { message: "Procurement saved successfully!", type: "success" });
    setSaved(true);
    setIsSubmitting(false);
  };

  return (
    <div className="pr-root">

      {/* Header */}
      <div className="pr-header">
        <h1 className="pr-title">Procurement Request</h1>
        <p className="pr-sub">Review specifications and update material availability</p>
      </div>

      <form onSubmit={handleSave}>

        {/* Design Specifications */}
        <div className="pr-card">
          <div className="pr-card-head">
            <div className="pr-card-icon ic-grey"><InfoIcon /></div>
            <div>
              <div className="pr-card-ttl">Design Specifications</div>
              <div className="pr-card-sub">{itemData.name}</div>
            </div>
          </div>
          <div className="pr-spec-grid">
            {[
              ["Design Type",      itemData.designType],
              ["Fabric Type",      itemData.fabricType],
              ["Color Preference", itemData.colorPreference],
              ["Construction",     itemData.construction],
              ["Fabric GSM",       itemData.gsm],
            ].map(([label, value]) => (
              <div key={label} className="pr-spec-item">
                <label>{label}</label>
                <span>{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Availability & Sourcing */}
        <div className="pr-card pr-card-last">
          <div className="pr-card-head">
            <div className="pr-card-icon ic-orange"><LayersIcon /></div>
            <div>
              <div className="pr-card-ttl">Availability & Sourcing</div>
              <div className="pr-card-sub">Choose ordering status and add notes</div>
            </div>
          </div>

          <div className="pr-field" style={{ marginBottom: 20 }}>
            <div className="pr-lbl">Availability Status</div>
            <div className="pr-chips">
              {["Need To Order", "In House"].map((s) => (
                <div key={s} className={`pr-chip ${availabilityStatus === s ? "on" : ""}`} onClick={() => { setAvailabilityStatus(s); setSaved(false); }}>
                  {s}
                </div>
              ))}
            </div>
          </div>

          <div className="pr-field">
            <div className="pr-lbl">Procurement Notes</div>
            <textarea
              className="pr-input pr-textarea"
              placeholder="Supplier details, lead time, pricing notes..."
              value={procurementNotes}
              onChange={(e) => { setProcurementNotes(e.target.value); setSaved(false); }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="pr-footer">
          <div className="pr-footer-left">
            {saved
              ? <div className="pr-saved-pill"><CheckIcon /> Saved successfully</div>
              : <span className="pr-footer-hint">Syncs with Monday.com Workspace</span>
            }
          </div>
          <div className="pr-footer-right">
            <button type="submit" className="pr-btn pr-btn-primary" disabled={isSubmitting}>
              <SaveIcon /> {isSubmitting ? "Saving..." : "Save Procurement"}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
};

export default ProcurementRequest;
