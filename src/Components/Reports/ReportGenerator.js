import React, { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  getDocs,
  Timestamp,
} from "firebase/firestore";
import { db } from "../../services/firebase";

const ReportGenerator = ({ user }) => {
  const [reportType, setReportType] = useState("daily_comparison");
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setHours(0, 0, 0, 0)),
    end: new Date(),
  });
  const [comparisonRange, setComparisonRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 1)),
    end: new Date(new Date().setDate(new Date().getDate() - 1)),
  });
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    setLoading(true);
    try {
      const report = {
        type: reportType,
        generatedAt: new Date(),
        patientEmail: user.email,
        patientName: user.firstName + " " + user.lastName,
      };

      // Fetch data for primary period
      const primaryData = await fetchPressureData(
        dateRange.start,
        dateRange.end
      );

      // Fetch data for comparison period
      const comparisonData = await fetchPressureData(
        comparisonRange.start,
        comparisonRange.end
      );

      // Generate comparison metrics
      const primaryMetrics = calculateMetrics(primaryData);
      const comparisonMetrics = calculateMetrics(comparisonData);

      report.primaryPeriod = {
        range: { start: dateRange.start, end: dateRange.end },
        metrics: primaryMetrics,
        dataPoints: primaryData.length,
      };

      report.comparisonPeriod = {
        range: { start: comparisonRange.start, end: comparisonRange.end },
        metrics: comparisonMetrics,
        dataPoints: comparisonData.length,
      };

      // Calculate changes
      report.comparison = {
        ppiChange: calculatePercentageChange(
          primaryMetrics.avgPPI,
          comparisonMetrics.avgPPI
        ),
        areaChange: calculatePercentageChange(
          primaryMetrics.avgContactArea,
          comparisonMetrics.avgContactArea
        ),
        alertChange: calculatePercentageChange(
          primaryMetrics.alertCount,
          comparisonMetrics.alertCount
        ),
        highPressureTimeChange: calculatePercentageChange(
          primaryMetrics.highPressureTime,
          comparisonMetrics.highPressureTime
        ),
      };

      // Generate insights
      report.insights = generateInsights(report.comparison, primaryMetrics);

      setReportData(report);
    } catch (error) {
      console.error("Error generating report:", error);
      alert("Error generating report: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPressureData = async (startDate, endDate) => {
    const q = query(
      collection(db, "pressure_data"),
      where("userEmail", "==", user.email),
      where("timestamp", ">=", Timestamp.fromDate(startDate)),
      where("timestamp", "<=", Timestamp.fromDate(endDate))
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => doc.data());
  };

  const calculateMetrics = (data) => {
    if (data.length === 0) {
      return {
        avgPPI: 0,
        maxPPI: 0,
        avgContactArea: 0,
        alertCount: 0,
        highPressureTime: 0,
        peakPressureEvents: 0,
      };
    }

    const avgPPI =
      data.reduce((sum, d) => sum + d.peak_pressure_index, 0) / data.length;
    const maxPPI = Math.max(...data.map((d) => d.peak_pressure_index));
    const avgContactArea =
      data.reduce((sum, d) => sum + d.contact_area_percent, 0) / data.length;
    const alertCount = data.filter((d) => d.alert_status).length;
    const highPressureTime =
      data.filter((d) => d.peak_pressure_index > 150).length * 2; // 2 seconds per reading
    const peakPressureEvents = data.filter(
      (d) => d.peak_pressure_index > 200
    ).length;

    return {
      avgPPI: Math.round(avgPPI),
      maxPPI,
      avgContactArea: Math.round(avgContactArea),
      alertCount,
      highPressureTime, // in seconds
      peakPressureEvents,
    };
  };

  const calculatePercentageChange = (current, previous) => {
    if (previous === 0) return 100;
    return Math.round(((current - previous) / previous) * 100);
  };

  const generateInsights = (comparison, metrics) => {
    const insights = [];

    if (comparison.ppiChange < -10) {
      insights.push({
        type: "positive",
        text: `Excellent! Your average pressure decreased by ${Math.abs(
          comparison.ppiChange
        )}% compared to the previous period.`,
      });
    } else if (comparison.ppiChange > 10) {
      insights.push({
        type: "warning",
        text: `Your average pressure increased by ${comparison.ppiChange}%. Consider more frequent position changes.`,
      });
    }

    if (comparison.areaChange > 5) {
      insights.push({
        type: "positive",
        text: `Great improvement! Your contact area increased by ${comparison.areaChange}%, indicating better pressure distribution.`,
      });
    }

    if (metrics.alertCount > 10) {
      insights.push({
        type: "critical",
        text: `High alert frequency (${metrics.alertCount} alerts). Please discuss this with your clinician.`,
      });
    }

    if (insights.length === 0) {
      insights.push({
        type: "info",
        text: "Your pressure patterns are stable. Continue with your current pressure management routine.",
      });
    }

    return insights;
  };

  const exportReport = (format) => {
    if (!reportData) return;

    let content = "";

    if (format === "text") {
      content = generateTextReport(reportData);
      const blob = new Blob([content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pressure_report_${
        new Date().toISOString().split("T")[0]
      }.txt`;
      a.click();
    } else if (format === "json") {
      content = JSON.stringify(reportData, null, 2);
      const blob = new Blob([content], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pressure_report_${
        new Date().toISOString().split("T")[0]
      }.json`;
      a.click();
    }
  };

  const generateTextReport = (data) => {
    return `
Pressure Monitoring Report
===========================

Patient: ${data.patientName}
Email: ${data.patientEmail}
Report Generated: ${data.generatedAt.toLocaleString()}
Report Type: ${data.type.replace("_", " ").toUpperCase()}

PRIMARY PERIOD (${data.primaryPeriod.range.start.toLocaleDateString()} to ${data.primaryPeriod.range.end.toLocaleDateString()})
------------------------------------------------------------------------
Average Peak Pressure Index: ${data.primaryPeriod.metrics.avgPPI} PPI
Maximum Pressure: ${data.primaryPeriod.metrics.maxPPI} PPI
Average Contact Area: ${data.primaryPeriod.metrics.avgContactArea}%
Pressure Alerts: ${data.primaryPeriod.metrics.alertCount}
Time Above 150 PPI: ${Math.round(
      data.primaryPeriod.metrics.highPressureTime / 60
    )} minutes
Data Points Analyzed: ${data.primaryPeriod.dataPoints}

COMPARISON PERIOD (${data.comparisonPeriod.range.start.toLocaleDateString()} to ${data.comparisonPeriod.range.end.toLocaleDateString()})
----------------------------------------------------------------------------
Average Peak Pressure Index: ${data.comparisonPeriod.metrics.avgPPI} PPI
Maximum Pressure: ${data.comparisonPeriod.metrics.maxPPI} PPI
Average Contact Area: ${data.comparisonPeriod.metrics.avgContactArea}%
Pressure Alerts: ${data.comparisonPeriod.metrics.alertCount}

CHANGE ANALYSIS
---------------
Average PPI Change: ${data.comparison.ppiChange > 0 ? "+" : ""}${
      data.comparison.ppiChange
    }%
Contact Area Change: ${data.comparison.areaChange > 0 ? "+" : ""}${
      data.comparison.areaChange
    }%
Alert Frequency Change: ${data.comparison.alertChange > 0 ? "+" : ""}${
      data.comparison.alertChange
    }%

CLINICAL INSIGHTS
-----------------
${data.insights.map((insight) => `• ${insight.text}`).join("\n")}

RECOMMENDATIONS
---------------
1. Continue regular position changes every 15-30 minutes
2. Monitor pressure patterns during different activities
3. Discuss any concerning trends with your clinician
4. Ensure proper cushioning and support
    `;
  };

  return (
    <div
      style={{
        background: "white",
        padding: "30px",
        borderRadius: "16px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
        height: "100%",
      }}
    >
      <h3
        style={{
          margin: "0 0 30px 0",
          fontSize: "24px",
          color: "#2d3748",
          fontWeight: "600",
        }}
      >
        Pressure Analysis Reports
      </h3>

      {/* Report Configuration */}
      <div
        style={{
          background: "#f7fafc",
          padding: "25px",
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          marginBottom: "30px",
        }}
      >
        <h4
          style={{
            margin: "0 0 20px 0",
            color: "#2d3748",
            fontSize: "18px",
            fontWeight: "600",
          }}
        >
          Report Configuration
        </h4>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: "20px",
            marginBottom: "25px",
          }}
        >
          <div>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                color: "#4a5568",
                fontWeight: "500",
              }}
            >
              Report Type
            </label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              style={{
                width: "100%",
                padding: "12px",
                border: "2px solid #e2e8f0",
                borderRadius: "8px",
                fontSize: "14px",
                background: "white",
              }}
            >
              <option value="daily_comparison">Daily Comparison</option>
              <option value="weekly_trend">Weekly Trend Analysis</option>
              <option value="activity_analysis">Activity-Based Analysis</option>
              <option value="comprehensive">Comprehensive Report</option>
            </select>
          </div>

          <div>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                color: "#4a5568",
                fontWeight: "500",
              }}
            >
              Primary Period Start
            </label>
            <input
              type="datetime-local"
              value={dateRange.start.toISOString().slice(0, 16)}
              onChange={(e) =>
                setDateRange({
                  ...dateRange,
                  start: new Date(e.target.value),
                })
              }
              style={{
                width: "100%",
                padding: "12px",
                border: "2px solid #e2e8f0",
                borderRadius: "8px",
                fontSize: "14px",
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                color: "#4a5568",
                fontWeight: "500",
              }}
            >
              Comparison Period Start
            </label>
            <input
              type="datetime-local"
              value={comparisonRange.start.toISOString().slice(0, 16)}
              onChange={(e) =>
                setComparisonRange({
                  ...comparisonRange,
                  start: new Date(e.target.value),
                })
              }
              style={{
                width: "100%",
                padding: "12px",
                border: "2px solid #e2e8f0",
                borderRadius: "8px",
                fontSize: "14px",
              }}
            />
          </div>
        </div>

        <button
          onClick={generateReport}
          disabled={loading}
          style={{
            padding: "15px 30px",
            background: loading
              ? "#a0aec0"
              : "linear-gradient(135deg, #4299e1 0%, #3182ce 100%)",
            color: "white",
            border: "none",
            borderRadius: "10px",
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: "600",
            fontSize: "16px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            margin: "0 auto",
          }}
        >
          <span>{loading ? "🔄" : "📊"}</span>
          {loading ? "Generating Report..." : "Generate Report"}
        </button>
      </div>

      {/* Generated Report */}
      {reportData && (
        <div
          style={{
            background: "white",
            padding: "25px",
            borderRadius: "12px",
            border: "2px solid #e2e8f0",
            marginBottom: "30px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "25px",
            }}
          >
            <h4
              style={{
                margin: 0,
                color: "#2d3748",
                fontSize: "20px",
                fontWeight: "600",
              }}
            >
              Generated Report
            </h4>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => exportReport("text")}
                style={{
                  padding: "10px 20px",
                  background: "#38a169",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: "500",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span>📄</span>
                Export as Text
              </button>

              <button
                onClick={() => exportReport("json")}
                style={{
                  padding: "10px 20px",
                  background: "#d69e2e",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: "500",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span>💾</span>
                Export as JSON
              </button>
            </div>
          </div>

          {/* Report Summary */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "20px",
              marginBottom: "30px",
              padding: "20px",
              background: "#f7fafc",
              borderRadius: "10px",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontSize: "12px",
                  color: "#718096",
                  marginBottom: "5px",
                }}
              >
                Avg PPI Change
              </div>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: "700",
                  color:
                    reportData.comparison.ppiChange < 0
                      ? "#38a169"
                      : reportData.comparison.ppiChange > 10
                      ? "#e53e3e"
                      : "#d69e2e",
                }}
              >
                {reportData.comparison.ppiChange > 0 ? "+" : ""}
                {reportData.comparison.ppiChange}%
              </div>
            </div>

            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontSize: "12px",
                  color: "#718096",
                  marginBottom: "5px",
                }}
              >
                Contact Area Change
              </div>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: "700",
                  color:
                    reportData.comparison.areaChange > 0
                      ? "#38a169"
                      : reportData.comparison.areaChange < -5
                      ? "#e53e3e"
                      : "#d69e2e",
                }}
              >
                {reportData.comparison.areaChange > 0 ? "+" : ""}
                {reportData.comparison.areaChange}%
              </div>
            </div>

            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontSize: "12px",
                  color: "#718096",
                  marginBottom: "5px",
                }}
              >
                Alert Frequency
              </div>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: "700",
                  color:
                    reportData.primaryPeriod.metrics.alertCount > 10
                      ? "#e53e3e"
                      : reportData.primaryPeriod.metrics.alertCount > 5
                      ? "#d69e2e"
                      : "#38a169",
                }}
              >
                {reportData.primaryPeriod.metrics.alertCount}
              </div>
            </div>

            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontSize: "12px",
                  color: "#718096",
                  marginBottom: "5px",
                }}
              >
                Data Points
              </div>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: "700",
                  color: "#4299e1",
                }}
              >
                {reportData.primaryPeriod.dataPoints}
              </div>
            </div>
          </div>

          {/* Insights */}
          <div style={{ marginBottom: "25px" }}>
            <h5
              style={{
                margin: "0 0 15px 0",
                color: "#2d3748",
                fontSize: "16px",
                fontWeight: "600",
              }}
            >
              Clinical Insights
            </h5>

            <div style={{ display: "grid", gap: "15px" }}>
              {reportData.insights.map((insight, index) => (
                <div
                  key={index}
                  style={{
                    padding: "15px",
                    background:
                      insight.type === "positive"
                        ? "#c6f6d5"
                        : insight.type === "warning"
                        ? "#feebc8"
                        : insight.type === "critical"
                        ? "#fed7d7"
                        : "#e2e8f0",
                    borderRadius: "8px",
                    border:
                      insight.type === "positive"
                        ? "1px solid #9ae6b4"
                        : insight.type === "warning"
                        ? "1px solid #fbd38d"
                        : insight.type === "critical"
                        ? "1px solid #fc8181"
                        : "1px solid #cbd5e0",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "12px",
                  }}
                >
                  <span style={{ fontSize: "20px" }}>
                    {insight.type === "positive"
                      ? "✅"
                      : insight.type === "warning"
                      ? "⚠️"
                      : insight.type === "critical"
                      ? "❌"
                      : "ℹ️"}
                  </span>
                  <div style={{ fontSize: "14px", color: "#2d3748" }}>
                    {insight.text}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Metrics */}
          <div>
            <h5
              style={{
                margin: "0 0 15px 0",
                color: "#2d3748",
                fontSize: "16px",
                fontWeight: "600",
              }}
            >
              Detailed Metrics
            </h5>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                gap: "20px",
              }}
            >
              {/* Primary Period */}
              <div
                style={{
                  padding: "20px",
                  background: "#f7fafc",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div
                  style={{
                    fontWeight: "600",
                    color: "#2d3748",
                    marginBottom: "15px",
                    fontSize: "16px",
                  }}
                >
                  Primary Period
                </div>
                <div style={{ display: "grid", gap: "10px", fontSize: "14px" }}>
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span style={{ color: "#718096" }}>Avg PPI:</span>
                    <span style={{ fontWeight: "500", color: "#2d3748" }}>
                      {reportData.primaryPeriod.metrics.avgPPI}
                    </span>
                  </div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span style={{ color: "#718096" }}>Max PPI:</span>
                    <span style={{ fontWeight: "500", color: "#2d3748" }}>
                      {reportData.primaryPeriod.metrics.maxPPI}
                    </span>
                  </div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span style={{ color: "#718096" }}>Avg Contact Area:</span>
                    <span style={{ fontWeight: "500", color: "#2d3748" }}>
                      {reportData.primaryPeriod.metrics.avgContactArea}%
                    </span>
                  </div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span style={{ color: "#718096" }}>Alerts:</span>
                    <span style={{ fontWeight: "500", color: "#2d3748" }}>
                      {reportData.primaryPeriod.metrics.alertCount}
                    </span>
                  </div>
                </div>
              </div>

              {/* Comparison Period */}
              <div
                style={{
                  padding: "20px",
                  background: "#f7fafc",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div
                  style={{
                    fontWeight: "600",
                    color: "#2d3748",
                    marginBottom: "15px",
                    fontSize: "16px",
                  }}
                >
                  Comparison Period
                </div>
                <div style={{ display: "grid", gap: "10px", fontSize: "14px" }}>
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span style={{ color: "#718096" }}>Avg PPI:</span>
                    <span style={{ fontWeight: "500", color: "#2d3748" }}>
                      {reportData.comparisonPeriod.metrics.avgPPI}
                    </span>
                  </div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span style={{ color: "#718096" }}>Max PPI:</span>
                    <span style={{ fontWeight: "500", color: "#2d3748" }}>
                      {reportData.comparisonPeriod.metrics.maxPPI}
                    </span>
                  </div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span style={{ color: "#718096" }}>Avg Contact Area:</span>
                    <span style={{ fontWeight: "500", color: "#2d3748" }}>
                      {reportData.comparisonPeriod.metrics.avgContactArea}%
                    </span>
                  </div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span style={{ color: "#718096" }}>Alerts:</span>
                    <span style={{ fontWeight: "500", color: "#2d3748" }}>
                      {reportData.comparisonPeriod.metrics.alertCount}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report Templates */}
      <div>
        <h4
          style={{
            margin: "0 0 20px 0",
            color: "#2d3748",
            fontSize: "18px",
            fontWeight: "600",
          }}
        >
          Quick Report Templates
        </h4>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: "20px",
          }}
        >
          <ReportTemplate
            title="Today vs Yesterday"
            description="Compare today's data with yesterday"
            icon="📅"
            onClick={() => {
              const today = new Date();
              const yesterday = new Date(today);
              yesterday.setDate(yesterday.getDate() - 1);

              setDateRange({
                start: new Date(today.setHours(0, 0, 0, 0)),
                end: new Date(),
              });
              setComparisonRange({
                start: new Date(yesterday.setHours(0, 0, 0, 0)),
                end: new Date(yesterday.setHours(23, 59, 59, 999)),
              });
              setReportType("daily_comparison");
            }}
          />

          <ReportTemplate
            title="This Week vs Last Week"
            description="Weekly trend analysis"
            icon="📈"
            onClick={() => {
              const today = new Date();
              const startOfThisWeek = new Date(today);
              startOfThisWeek.setDate(today.getDate() - today.getDay());
              startOfThisWeek.setHours(0, 0, 0, 0);

              const startOfLastWeek = new Date(startOfThisWeek);
              startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
              const endOfLastWeek = new Date(startOfLastWeek);
              endOfLastWeek.setDate(endOfLastWeek.getDate() + 6);
              endOfLastWeek.setHours(23, 59, 59, 999);

              setDateRange({
                start: startOfThisWeek,
                end: new Date(),
              });
              setComparisonRange({
                start: startOfLastWeek,
                end: endOfLastWeek,
              });
              setReportType("weekly_trend");
            }}
          />

          <ReportTemplate
            title="Morning vs Evening"
            description="Compare different times of day"
            icon="🌓"
            onClick={() => {
              const today = new Date();
              const morningStart = new Date(today);
              morningStart.setHours(6, 0, 0, 0);
              const morningEnd = new Date(today);
              morningEnd.setHours(12, 0, 0, 0);

              const eveningStart = new Date(today);
              eveningStart.setHours(18, 0, 0, 0);
              const eveningEnd = new Date(today);
              eveningEnd.setHours(22, 0, 0, 0);

              setDateRange({
                start: morningStart,
                end: morningEnd,
              });
              setComparisonRange({
                start: eveningStart,
                end: eveningEnd,
              });
              setReportType("activity_analysis");
            }}
          />
        </div>
      </div>
    </div>
  );
};

const ReportTemplate = ({ title, description, icon, onClick }) => (
  <button
    onClick={onClick}
    style={{
      padding: "25px",
      background: "#f7fafc",
      border: "2px solid #e2e8f0",
      borderRadius: "12px",
      cursor: "pointer",
      textAlign: "left",
      transition: "all 0.3s",
      width: "100%",
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.background = "#edf2f7";
      e.currentTarget.style.transform = "translateY(-2px)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.background = "#f7fafc";
      e.currentTarget.style.transform = "translateY(0)";
    }}
  >
    <div style={{ fontSize: "32px", marginBottom: "15px", color: "#4299e1" }}>
      {icon}
    </div>
    <div
      style={{
        fontWeight: "600",
        color: "#2d3748",
        marginBottom: "8px",
        fontSize: "18px",
      }}
    >
      {title}
    </div>
    <div style={{ fontSize: "14px", color: "#718096", lineHeight: 1.5 }}>
      {description}
    </div>
  </button>
);

export default ReportGenerator;
