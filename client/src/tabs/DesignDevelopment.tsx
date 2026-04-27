import React, { useState, useEffect } from "react";
import mondaySdk from "monday-sdk-js";
import "./DesignDevelopment.css";

const monday = mondaySdk();

// Icons
const SaveIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M19 21H5a2 2 0 0 0-2-2v-4h14v4a2 2 0 0 0 2 2z" /><path d="M17 21V13H7v8" /><path d="M7 3H5a2 2 0 0 0-2 2v4h18V5a2 2 0 0 0-2-2h-2" /></svg>;
const RulerIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21.3 15.3l-3.6-3.6a2 2 0 0 0-2.82 0l-9.2 9.2a2 2 0 0 0 0 2.82l3.6 3.6a2 2 0 0 0 2.82 0l9.2-9.2a2 2 0 0 0 0-2.82zM6.5 18.5l1-1M9 16l1-1M11.5 13.5l1-1M14 11l1-1M16.5 8.5l1-1"/></svg>;
const PaletteIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>;
const LayoutIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>;
const UploadIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;

interface DesignProps { itemId?: number; leadItemId?: number; leadName?: string; }

const DesignDevelopment: React.FC<DesignProps> = ({ itemId }) => {
  console.log("DesignDevelopment component mounted with itemId:", itemId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [itemName, setItemName] = useState("Loading...");

  // Text/Dropdown State
  const [brief, setBrief] = useState("");
  const [priority, setPriority] = useState("");
  const [designStatus, setDesignStatus] = useState("");
  const [roomType, setRoomType] = useState("");
  const [length, setLength] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [quantity, setQuantity] = useState("");
  const [fabricType, setFabricType] = useState("");
  const [finishType, setFinishType] = useState("");
  const [printType, setPrintType] = useState("");
  const [style, setStyle] = useState("");

  // NEW: File Upload State
  const [referenceImage, setReferenceImage] = useState<File | null>(null);

  useEffect(() => {
    if (!itemId) return;
    const fetchDetails = async () => {
      try {
        const query = `query ($itemId: [ID!]) { items (ids: $itemId) { name column_values { display_value text column { title id } } } }`;
        const res = await monday.api(query, { variables: { itemId: [String(itemId)] } }) as any;
        
        if (res?.data?.items?.[0]) {
          const item = res.data.items[0];
          setItemName(item.name);
          
          item.column_values.forEach((cv: any) => {
            const title = cv.column?.title?.toLowerCase().trim();
            let val = cv.display_value || cv.text || "";
            if (typeof val === 'string') val = val.replace(/^"|"$/g, '');

            if (title === "design brief") setBrief(val);
            if (title === "priority") setPriority(val);
            if (title === "design status") setDesignStatus(val);
            if (title === "roomtype" || title === "room type") setRoomType(val);
            if (title === "fabric length") setLength(val);
            if (title === "fabric width") setWidth(val);
            if (title === "fabric height") setHeight(val);
            if (title === "quantity") setQuantity(val);
            if (title === "fabric type" && !cv.column.id.includes("mirror")) setFabricType(val);
            if (title === "finish type") setFinishType(val);
            if (title === "print type") setPrintType(val);
            if (title === "style") setStyle(val);
          });
        }
      } catch (e) { console.error("Design Fetch Error", e); }
    };
    fetchDetails();
  }, [itemId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    // Colleague will insert text update and file upload mutations here
    monday.execute("notice", { message: "Design specifications saved!", type: "success" });
    setIsSubmitting(false);
  };

  return (
    <div className="lf-root">
      <div className="lf-hero">
        <div className="lf-hero-accent" style={{ background: '#a25ddc' }}/>
        <div className="lf-hero-title">Design Development</div>
        <div className="lf-hero-sub">Update specifications, measurements, and materials for: <strong>{itemName}</strong></div>
      </div>

      <form onSubmit={handleSave}>
        
        {/* Section 1: Project Overview */}
        <div className="lf-card">
          <div className="lf-card-head">
            <div className="lf-card-icon" style={{ background: '#f4eafa', color: '#a25ddc' }}><LayoutIcon /></div>
            <div><div className="lf-card-ttl">Project Overview</div></div>
          </div>
          
          <div className="lf-grid lf-grid-2" style={{ marginBottom: 16 }}>
            <div className="lf-field">
              <div className="lf-lbl">Priority</div>
              <div className="lf-chips">
                {["Low", "Medium", "High", "Critical"].map(p => (
                  <div key={p} className={`lf-chip ${priority === p ? "on" : ""}`} onClick={() => setPriority(p)}>{p}</div>
                ))}
              </div>
            </div>
            <div className="lf-field">
              <div className="lf-lbl">Design Status</div>
              <div className="lf-chips">
                {["Not Started", "Working on it", "Done"].map(s => (
                  <div key={s} className={`lf-chip ${designStatus === s ? "on" : ""}`} onClick={() => setDesignStatus(s)}>{s}</div>
                ))}
              </div>
            </div>
          </div>

          <div className="lf-field">
            <div className="lf-lbl">Design Brief / Comments</div>
            <textarea className="lf-input" style={{ minHeight: '80px' }} placeholder="Enter detailed design requirements..." value={brief} onChange={(e) => setBrief(e.target.value)} />
          </div>
        </div>

        {/* Section 2: Space & Measurements */}
        <div className="lf-card">
          <div className="lf-card-head">
            <div className="lf-card-icon" style={{ background: '#e1f4fc', color: '#00a3f9' }}><RulerIcon /></div>
            <div><div className="lf-card-ttl">Space & Measurements</div></div>
          </div>

          <div className="lf-field" style={{ marginBottom: 20 }}>
            <div className="lf-lbl">Room Type</div>
            <div className="lf-chips">
              {["Living", "Bedroom", "Dining", "Office"].map(r => (
                <div key={r} className={`lf-chip ${roomType === r ? "on" : ""}`} onClick={() => setRoomType(r)}>{r}</div>
              ))}
            </div>
          </div>

          <div className="lf-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            <div className="lf-field"><div className="lf-lbl">Length</div><input type="number" className="lf-input" value={length} onChange={(e) => setLength(e.target.value)} /></div>
            <div className="lf-field"><div className="lf-lbl">Width</div><input type="number" className="lf-input" value={width} onChange={(e) => setWidth(e.target.value)} /></div>
            <div className="lf-field"><div className="lf-lbl">Height</div><input type="number" className="lf-input" value={height} onChange={(e) => setHeight(e.target.value)} /></div>
            <div className="lf-field"><div className="lf-lbl">Quantity</div><input type="number" className="lf-input" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></div>
          </div>
        </div>

        {/* Section 3: Material & Styling */}
        <div className="lf-card">
          <div className="lf-card-head">
            <div className="lf-card-icon" style={{ background: '#ffeacc', color: '#ff9900' }}><PaletteIcon /></div>
            <div><div className="lf-card-ttl">Material & Styling</div></div>
          </div>

          <div className="lf-grid lf-grid-2" style={{ marginBottom: 20 }}>
            <div className="lf-field">
              <div className="lf-lbl">Fabric Type</div>
              <select className="lf-select" value={fabricType} onChange={(e) => setFabricType(e.target.value)}><option value="">Select...</option><option value="Cotton">Cotton</option><option value="Linen">Linen</option><option value="Velvet">Velvet</option><option value="Knit">Knit</option></select>
            </div>
            <div className="lf-field">
              <div className="lf-lbl">Finish Type</div>
              <select className="lf-select" value={finishType} onChange={(e) => setFinishType(e.target.value)}><option value="">Select...</option><option value="Matte">Matte</option><option value="Glossy">Glossy</option><option value="Textured">Textured</option></select>
            </div>
          </div>
          <div className="lf-grid lf-grid-2">
            <div className="lf-field">
              <div className="lf-lbl">Print Type</div>
              <select className="lf-select" value={printType} onChange={(e) => setPrintType(e.target.value)}><option value="">Select...</option><option value="Solid">Solid</option><option value="Digital Print">Digital Print</option><option value="Embroidered">Embroidered</option></select>
            </div>
            <div className="lf-field">
              <div className="lf-lbl">Style</div>
              <select className="lf-select" value={style} onChange={(e) => setStyle(e.target.value)}><option value="">Select...</option><option value="Modern">Modern</option><option value="Classic">Classic</option><option value="Minimal">Minimal</option><option value="Luxury">Luxury</option></select>
            </div>
          </div>
        </div>

        {/* NEW Section 4: Attachments */}
        <div className="lf-card lf-card-last">
          <div className="lf-card-head">
            <div className="lf-card-icon" style={{ background: '#e6e9ef', color: '#323338' }}><UploadIcon /></div>
            <div><div className="lf-card-ttl">Attachments</div><div className="lf-card-sub">Upload reference images or site photos</div></div>
          </div>
          
          <div className="lf-field">
            <label className="lf-upload-box">
              <input type="file" accept="image/*" onChange={(e) => setReferenceImage(e.target.files?.[0] || null)} hidden />
              <div className="lf-upload-content">
                <UploadIcon />
                <span>{referenceImage ? referenceImage.name : "Click to select a reference image"}</span>
              </div>
            </label>
          </div>
        </div>

        <div className="lf-footer">
          <button type="submit" className="lf-btn lf-btn-primary" disabled={isSubmitting} style={{ background: '#a25ddc', borderColor: '#a25ddc', color: 'white', marginLeft: 'auto' }}>
            {isSubmitting ? "Saving..." : <><SaveIcon /> Save Design Details</>}
          </button>
        </div>
      </form>
    </div>
  );
};

export default DesignDevelopment;