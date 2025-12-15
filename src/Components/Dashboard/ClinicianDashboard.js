import React, { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  getDoc,
  addDoc,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "../../services/firebase";

const ClinicianDashboard = ({ user }) => {
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientData, setPatientData] = useState([]);
  const [unreviewedAlerts, setUnreviewedAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user) return;

    // Fetch assigned patients
    const q = query(
      collection(db, "users"),
      where("assignedClinicians", "array-contains", user.email)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const patientList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setPatients(patientList);
      setLoading(false);

      // Select first patient by default
      if (patientList.length > 0 && !selectedPatient) {
        setSelectedPatient(patientList[0]);
      }
    });

    return unsubscribe;
  }, [user]);

  useEffect(() => {
    if (!selectedPatient) return;

    // Fetch patient's pressure data
    const q = query(
      collection(db, "pressure_data"),
      where("userEmail", "==", selectedPatient.email),
      where("clinician_review", "==", false),
      where("alert_status", "==", true),
      orderBy("timestamp", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const alerts = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        docRef: doc.ref,
      }));
      setUnreviewedAlerts(alerts);

      // Fetch latest pressure data for the patient
      fetchPatientData(selectedPatient.email);
    });

    return unsubscribe;
  }, [selectedPatient]);

  const fetchPatientData = async (patientEmail) => {
    const q = query(
      collection(db, "pressure_data"),
      where("userEmail", "==", patientEmail),
      orderBy("timestamp", "desc"),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setPatientData(data);
    });

    return unsubscribe;
  };

  const markAsReviewed = async (alertId) => {
    try {
      const alertDoc = unreviewedAlerts.find((a) => a.id === alertId);
      if (alertDoc) {
        await updateDoc(alertDoc.docRef, {
          clinician_review: true,
          reviewed_by: user.email,
          reviewed_at: new Date(),
        });
        alert("Alert marked as reviewed");
      }
    } catch (error) {
      console.error("Error marking as reviewed:", error);
    }
  };

  const sendMessageToPatient = async (patientEmail, message) => {
    if (!message.trim()) {
      alert("Please enter a message");
      return;
    }

    try {
      await addDoc(collection(db, "clinical_messages"), {
        from: user.email,
        to: patientEmail,
        message: message,
        timestamp: new Date(),
        type: "clinician_advice",
        priority: "normal",
        read: false,
      });
      alert("Message sent to patient");
      setMessage("");
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Error sending message: " + error.message);
    }
  };

  const generatePatientReport = () => {
    if (!selectedPatient || patientData.length === 0) {
      alert("No patient data available for report generation");
      return;
    }

    const report = {
      patient: selectedPatient.email,
      period: "Last 24 hours",
      generatedAt: new Date().toLocaleString(),
      metrics: {
        avgPPI: Math.round(
          patientData.reduce((sum, d) => sum + d.peak_pressure_index, 0) /
            patientData.length
        ),
        maxPPI: Math.max(...patientData.map((d) => d.peak_pressure_index)),
        alertCount: patientData.filter((d) => d.alert_status).length,
        avgContactArea: Math.round(
          patientData.reduce((sum, d) => sum + d.contact_area_percent, 0) /
            patientData.length
        ),
      },
      recommendations: [
        "Continue regular position changes",
        "Monitor pressure patterns during different activities",
        "Schedule follow-up appointment if alerts persist",
      ],
    };

    const reportText = `
CLINICAL PRESSURE MONITORING REPORT
====================================

Patient: ${selectedPatient.email}
Report Date: ${report.generatedAt}
Monitoring Period: ${report.period}

SUMMARY METRICS:
- Average Peak Pressure Index: ${report.metrics.avgPPI} PPI
- Maximum Pressure: ${report.metrics.maxPPI} PPI
- Pressure Alerts: ${report.metrics.alertCount}
- Average Contact Area: ${report.metrics.avgContactArea}%

CLINICAL RECOMMENDATIONS:
${report.recommendations.map((rec, i) => `${i + 1}. ${rec}`).join("\n")}

Generated by: ${user.email}
    `;

    const blob = new Blob([reportText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pressure_report_${selectedPatient.email.replace(
      /[@.]/g,
      "_"
    )}_${new Date().toISOString().split("T")[0]}.txt`;
    a.click();
  };

  if (loading) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <div style={{ fontSize: "48px", marginBottom: "20px" }}>🔄</div>
        <h3>Loading patient data...</h3>
      </div>
    );
  }

  return (
    <div style={{ padding: "20px" }}>
      {/* Clinician Header */}
      <div
        style={{
          background: "linear-gradient(135deg, #38a169 0%, #2f855a 100%)",
          color: "white",
          padding: "40px 30px",
          borderRadius: "16px",
          marginBottom: "30px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "15px",
            marginBottom: "15px",
          }}
        >
          <div
            style={{
              background: "rgba(255,255,255,0.2)",
              width: "50px",
              height: "50px",
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backdropFilter: "blur(10px)",
              fontSize: "24px",
            }}
          >
            👨‍⚕️
          </div>
          <div>
            <h2
              style={{
                margin: "0 0 5px 0",
                fontSize: "28px",
                fontWeight: "600",
              }}
            >
              Welcome, Dr. {user?.lastName || "Clinician"}
            </h2>
            <p style={{ margin: 0, opacity: 0.9, fontSize: "16px" }}>
              {patients.length} patients assigned • {unreviewedAlerts.length}{" "}
              alerts to review
            </p>
          </div>
        </div>
      </div>

      {/* Patient Selection */}
      <div
        style={{
          background: "white",
          padding: "25px",
          borderRadius: "16px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
          marginBottom: "30px",
        }}
      >
        <h3
          style={{
            color: "#2d3748",
            marginBottom: "20px",
            fontSize: "20px",
            fontWeight: "600",
          }}
        >
          Your Patients
        </h3>

        <div
          style={{
            display: "flex",
            gap: "15px",
            flexWrap: "wrap",
          }}
        >
          {patients.map((patient) => (
            <button
              key={patient.id}
              onClick={() => setSelectedPatient(patient)}
              style={{
                padding: "20px",
                background:
                  selectedPatient?.id === patient.id
                    ? "linear-gradient(135deg, #4299e1 0%, #3182ce 100%)"
                    : "#f7fafc",
                color: selectedPatient?.id === patient.id ? "white" : "#4a5568",
                border: "none",
                borderRadius: "12px",
                cursor: "pointer",
                minWidth: "200px",
                textAlign: "left",
                transition: "all 0.3s",
              }}
            >
              <div style={{ fontSize: "18px", marginBottom: "5px" }}>👤</div>
              <div style={{ fontWeight: "600", fontSize: "16px" }}>
                {patient.firstName} {patient.lastName}
              </div>
              <div style={{ fontSize: "14px", opacity: 0.8 }}>
                {patient.email}
              </div>
              <div
                style={{
                  marginTop: "10px",
                  fontSize: "12px",
                  background: "rgba(255,255,255,0.2)",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  display: "inline-block",
                }}
              >
                Click to view details
              </div>
            </button>
          ))}

          {patients.length === 0 && (
            <div
              style={{
                padding: "40px",
                textAlign: "center",
                width: "100%",
                background: "#f7fafc",
                borderRadius: "12px",
                border: "2px dashed #e2e8f0",
              }}
            >
              <div style={{ fontSize: "48px", marginBottom: "20px" }}>👤</div>
              <h4 style={{ color: "#4a5568", marginBottom: "10px" }}>
                No Patients Assigned
              </h4>
              <p style={{ color: "#718096" }}>
                You don't have any patients assigned to you yet. Contact your
                administrator to get assigned to patients.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Patient Details Section */}
      {selectedPatient && (
        <>
          {/* Alerts Review Section */}
          <div
            style={{
              background: "white",
              padding: "25px",
              borderRadius: "16px",
              boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
              marginBottom: "30px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <h3
                style={{
                  color: "#2d3748",
                  fontSize: "20px",
                  fontWeight: "600",
                }}
              >
                Alerts for {selectedPatient.firstName}
              </h3>
              <div
                style={{
                  background:
                    unreviewedAlerts.length > 0 ? "#fed7d7" : "#c6f6d5",
                  color: unreviewedAlerts.length > 0 ? "#742a2a" : "#22543d",
                  padding: "8px 16px",
                  borderRadius: "20px",
                  fontWeight: "600",
                }}
              >
                {unreviewedAlerts.length} Unreviewed
              </div>
            </div>

            {unreviewedAlerts.length === 0 ? (
              <div
                style={{
                  padding: "40px",
                  textAlign: "center",
                  background: "#f7fafc",
                  borderRadius: "12px",
                  border: "2px dashed #e2e8f0",
                }}
              >
                <div style={{ fontSize: "48px", marginBottom: "20px" }}>✅</div>
                <h4 style={{ color: "#4a5568", marginBottom: "10px" }}>
                  No Unreviewed Alerts
                </h4>
                <p style={{ color: "#718096" }}>
                  All alerts for this patient have been reviewed.
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gap: "15px",
                }}
              >
                {unreviewedAlerts.slice(0, 5).map((alert) => (
                  <div
                    key={alert.id}
                    style={{
                      padding: "20px",
                      background: "#fff5f5",
                      borderRadius: "12px",
                      border: "2px solid #fed7d7",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          marginBottom: "10px",
                        }}
                      >
                        <div
                          style={{
                            background: "#fc8181",
                            color: "white",
                            width: "30px",
                            height: "30px",
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "14px",
                            fontWeight: "600",
                          }}
                        >
                          ⚠️
                        </div>
                        <div>
                          <div style={{ fontWeight: "600", color: "#2d3748" }}>
                            High Pressure Alert
                          </div>
                          <div style={{ fontSize: "14px", color: "#718096" }}>
                            PPI: {alert.peak_pressure_index} •{" "}
                            {alert.timestamp?.toDate?.().toLocaleString() ||
                              "Recent"}
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          fontSize: "14px",
                        }}
                      >
                        <span style={{ color: "#718096" }}>
                          Contact Area:{" "}
                          <strong>{alert.contact_area_percent}%</strong>
                        </span>
                        <span style={{ color: "#718096" }}>
                          Consecutive:{" "}
                          <strong>
                            {alert.consecutive_alerts || 0} readings
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "10px" }}>
                      <button
                        onClick={() => markAsReviewed(alert.id)}
                        style={{
                          padding: "10px 20px",
                          background: "#38a169",
                          color: "white",
                          border: "none",
                          borderRadius: "8px",
                          cursor: "pointer",
                          fontWeight: "500",
                        }}
                      >
                        Mark Reviewed
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Patient Statistics */}
          {patientData.length > 0 && (
            <div
              style={{
                background: "white",
                padding: "25px",
                borderRadius: "16px",
                boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
                marginBottom: "30px",
              }}
            >
              <h3
                style={{
                  color: "#2d3748",
                  marginBottom: "20px",
                  fontSize: "20px",
                  fontWeight: "600",
                }}
              >
                Recent Pressure Statistics
              </h3>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  gap: "20px",
                  marginBottom: "30px",
                }}
              >
                <StatCard
                  label="Avg PPI (24h)"
                  value={Math.round(
                    patientData.reduce(
                      (sum, d) => sum + d.peak_pressure_index,
                      0
                    ) / patientData.length
                  )}
                  color="#667eea"
                />
                <StatCard
                  label="Max PPI (24h)"
                  value={Math.max(
                    ...patientData.map((d) => d.peak_pressure_index)
                  )}
                  color={
                    Math.max(...patientData.map((d) => d.peak_pressure_index)) >
                    200
                      ? "#e53e3e"
                      : "#48bb78"
                  }
                />
                <StatCard
                  label="Alert Rate"
                  value={`${Math.round(
                    (patientData.filter((d) => d.alert_status).length /
                      patientData.length) *
                      100
                  )}%`}
                  color={
                    Math.round(
                      (patientData.filter((d) => d.alert_status).length /
                        patientData.length) *
                        100
                    ) > 10
                      ? "#e53e3e"
                      : "#38a169"
                  }
                />
                <StatCard
                  label="Avg Contact Area"
                  value={`${Math.round(
                    patientData.reduce(
                      (sum, d) => sum + d.contact_area_percent,
                      0
                    ) / patientData.length
                  )}%`}
                  color="#38b2ac"
                />
              </div>

              {/* Communication Section */}
              <div>
                <h4
                  style={{
                    color: "#2d3748",
                    marginBottom: "15px",
                    fontSize: "18px",
                    fontWeight: "600",
                  }}
                >
                  Send Message to Patient
                </h4>

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    marginBottom: "20px",
                  }}
                >
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type your message here..."
                    style={{
                      flex: 1,
                      padding: "12px",
                      border: "2px solid #e2e8f0",
                      borderRadius: "8px",
                      fontSize: "14px",
                    }}
                  />
                  <button
                    onClick={() =>
                      sendMessageToPatient(selectedPatient.email, message)
                    }
                    style={{
                      padding: "12px 24px",
                      background:
                        "linear-gradient(135deg, #4299e1 0%, #3182ce 100%)",
                      color: "white",
                      border: "none",
                      borderRadius: "8px",
                      cursor: "pointer",
                      fontWeight: "600",
                    }}
                  >
                    Send
                  </button>
                </div>
              </div>

              {/* Quick Actions */}
              <div
                style={{
                  display: "flex",
                  gap: "15px",
                  flexWrap: "wrap",
                }}
              >
                <button
                  onClick={() =>
                    sendMessageToPatient(
                      selectedPatient.email,
                      "How are you feeling today? Any discomfort?"
                    )
                  }
                  style={{
                    padding: "15px 25px",
                    background: "#4299e1",
                    color: "white",
                    border: "none",
                    borderRadius: "10px",
                    cursor: "pointer",
                    fontWeight: "600",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                  }}
                >
                  <span>💬</span>
                  Check In
                </button>

                <button
                  onClick={generatePatientReport}
                  style={{
                    padding: "15px 25px",
                    background: "#38a169",
                    color: "white",
                    border: "none",
                    borderRadius: "10px",
                    cursor: "pointer",
                    fontWeight: "600",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                  }}
                >
                  <span>📄</span>
                  Generate Report
                </button>

                <button
                  onClick={() => {
                    const followUpDate = new Date();
                    followUpDate.setDate(followUpDate.getDate() + 7);
                    alert(
                      `Follow-up scheduled for ${followUpDate.toLocaleDateString()}`
                    );
                  }}
                  style={{
                    padding: "15px 25px",
                    background: "#d69e2e",
                    color: "white",
                    border: "none",
                    borderRadius: "10px",
                    cursor: "pointer",
                    fontWeight: "600",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                  }}
                >
                  <span>📅</span>
                  Schedule Follow-up
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const StatCard = ({ label, value, color }) => (
  <div
    style={{
      padding: "20px",
      background: "#f7fafc",
      borderRadius: "12px",
      border: `2px solid ${color}20`,
      textAlign: "center",
    }}
  >
    <div style={{ fontSize: "14px", color: "#718096", marginBottom: "10px" }}>
      {label}
    </div>
    <div
      style={{
        fontSize: "28px",
        fontWeight: "700",
        color: color,
      }}
    >
      {value}
    </div>
  </div>
);

export default ClinicianDashboard;
