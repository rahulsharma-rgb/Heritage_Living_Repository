import React, { useState, useEffect } from "react";
import mondaySdk from "monday-sdk-js";
import "./Task.css";

const monday = mondaySdk();

const SaveIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M19 21H5a2 2 0 0 0-2-2v-4h14v4a2 2 0 0 0 2 2z" />
    <path d="M17 21V13H7v8" />
    <path d="M7 3H5a2 2 0 0 0-2 2v4h18V5a2 2 0 0 0-2-2h-2" />
  </svg>
);
const CheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const TaskIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </svg>
);
const BellIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const TASK_CATEGORIES = ["Material Ordering", "Design Sampling"];
const TASK_STATUSES   = ["Not Started", "Working on it", "Done"];

const Task = ({ itemId }: { itemId?: number }) => {
  const [taskCategory, setTaskCategory] = useState("");
  const [taskStatus,   setTaskStatus]   = useState("Not Started");
  const [adminUserId,  setAdminUserId]  = useState("");
  const [boardUsers,   setBoardUsers]   = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saved,        setSaved]        = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await monday.api(`query { boards(ids: 5028053045) { subscribers { id name } } }`) as any;
        if (res?.data?.boards?.[0]) setBoardUsers(res.data.boards[0].subscribers);
      } catch (e) { console.error("User Fetch Error", e); }
    };
    fetchUsers();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (taskStatus === "Done" && adminUserId && itemId) {
        const notify = `mutation { create_notification(user_id: ${adminUserId}, target_id: ${itemId}, text: "✅ Design Task is DONE.", target_type: Project) { id } }`;
        await monday.api(notify);
      }
      monday.execute("notice", { message: "Task updated!", type: "success" });
      setSaved(true);
    } catch (e) { console.error(e); }
    setIsSubmitting(false);
  };

  return (
    <div className="tk-root">

      {/* Header */}
      <div className="tk-header">
        <h1 className="tk-title">Task Execution</h1>
        <p className="tk-sub">Update progress and notify team on completion</p>
      </div>

      <form onSubmit={handleSave}>

        {/* Task Details */}
        <div className="tk-card">
          <div className="tk-card-head">
            <div className="tk-card-icon ic-teal"><TaskIcon /></div>
            <div>
              <div className="tk-card-ttl">Task Details</div>
              <div className="tk-card-sub">Select category and current status</div>
            </div>
          </div>

          <div className="tk-field" style={{ marginBottom: 20 }}>
            <div className="tk-lbl">Task Category</div>
            <div className="tk-chips">
              {TASK_CATEGORIES.map((c) => (
                <div key={c} className={`tk-chip ${taskCategory === c ? "on" : ""}`} onClick={() => { setTaskCategory(c); setSaved(false); }}>{c}</div>
              ))}
            </div>
          </div>

          <div className="tk-field">
            <div className="tk-lbl">Status</div>
            <div className="tk-chips">
              {TASK_STATUSES.map((s) => (
                <div key={s} className={`tk-chip tk-chip-status ${taskStatus === s ? `on-${s.toLowerCase().replace(/ /g, "-")}` : ""}`} onClick={() => { setTaskStatus(s); setSaved(false); }}>{s}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Notification */}
        <div className="tk-card tk-card-last">
          <div className="tk-card-head">
            <div className="tk-card-icon ic-green"><BellIcon /></div>
            <div>
              <div className="tk-card-ttl">Notify Admin on Completion</div>
              <div className="tk-card-sub">Send a notification when task is marked Done</div>
            </div>
          </div>

          <div className="tk-field">
            <div className="tk-lbl">Select Admin</div>
            <select
              className="tk-input"
              value={adminUserId}
              onChange={(e) => { setAdminUserId(e.target.value); setSaved(false); }}
              required={taskStatus === "Done"}
            >
              <option value="">Select admin...</option>
              {boardUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            {taskStatus === "Done" && (
              <p className="tk-hint">A notification will be sent to the selected admin when you save.</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="tk-footer">
          <div className="tk-footer-left">
            {saved
              ? <div className="tk-saved-pill"><CheckIcon /> Task updated</div>
              : <span className="tk-footer-hint">Syncs with Monday.com Workspace</span>
            }
          </div>
          <div className="tk-footer-right">
            <button type="submit" className="tk-btn tk-btn-primary" disabled={isSubmitting}>
              <SaveIcon /> {isSubmitting ? "Saving..." : "Save Task"}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
};

export default Task;
