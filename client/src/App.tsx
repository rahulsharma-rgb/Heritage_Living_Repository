import React, { useEffect, useState } from "react";
import "./App.css";
import mondaySdk from "monday-sdk-js";

import Lead from "./tabs/Lead";
import AppointmentSchedule from "./tabs/AppointmentSchedule";
import DesignDevelopment from "./tabs/DesignDevelopment";
import ProcurementRequest from "./tabs/ProcurementRequest";
import Task from "./tabs/Task";
import QuotationManagement from "./tabs/QuotationManagement";
import WorkOrder from "./tabs/WorkOrder";

const monday = mondaySdk();

const TABS = [
  { id: "lead",        label: "Lead" },
  { id: "appointment", label: "Appointment Schedule" },
  { id: "design",      label: "Design Development" },
  { id: "procurement", label: "Procurement Request" },
  { id: "task",        label: "Task" },
  { id: "quotation",   label: "Quotation Management" },
  { id: "workorder",   label: "Work Order" },
];

const App = () => {
  console.log("Component is working");
  const [activeTab, setActiveTab] = useState("lead");
  const [context,   setContext]   = useState<any>(null);
  const [token,     setToken]     = useState<string>("");
  const [leadName,  setLeadName]  = useState<string>("");

  useEffect(() => {
    monday.execute("valueCreatedForUser");

    monday.listen("context", (res: any) => {
      setContext(res.data);
      // item name comes directly from monday context
      if (res.data?.itemName) {
        setLeadName(res.data.itemName);
      } else if (res.data?.itemId) {
        // fallback: fetch item name from backend
        fetch(`/api/lead/item/${res.data.itemId}`)
          .then(r => r.json())
          .then(item => { if (item?.name) setLeadName(item.name); })
          .catch(() => {});
      }
    });

    monday.get("sessionToken").then((res: any) => {
      setToken(res.data);
    });

    // also fetch item name via monday.get in case context doesn't have it
    monday.get("context").then((res: any) => {
      if (res.data?.itemName) setLeadName(res.data.itemName);
    });
  }, []);

  const renderTab = () => {
    switch (activeTab) {
      case "lead":
        return (
          <Lead
            itemId={context?.itemId}
            token={token}
            onSaved={(name?: string) => {
              if (name) setLeadName(name);
              setActiveTab("appointment");
            }}
          />
        );
      case "appointment":
        return (
          <AppointmentSchedule
            leadItemId={context?.itemId}
            leadName={leadName}
            token={token}
            onBooked={() => setActiveTab("design")}
          />
        );
      case "design":      return <DesignDevelopment leadItemId={context?.itemId} leadName={leadName} />;
      case "procurement": return <ProcurementRequest itemId={context?.itemId} />;
      case "task":        return <Task itemId={context?.itemId} />;
      case "quotation":   return <QuotationManagement leadItemId={context?.itemId} leadName={leadName} />;
      case "workorder":   return <WorkOrder leadItemId={context?.itemId} leadName={leadName} />;
      default:            return null;
    }
  };

  return (
    <div className="app-container">
      <div className="tab-content">{renderTab()}</div>

      <nav className="footer-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
};

export default App;
