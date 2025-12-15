import React, { useState, useEffect } from "react";

const Charts = ({ realTimeData, livePressureData, advancedMetrics }) => {
  const [displayData, setDisplayData] = useState([]);
  const [timeRange, setTimeRange] = useState("1h");
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [viewMode, setViewMode] = useState("both"); // "ppi", "area", "both"

  useEffect(() => {
    const combinedData = getCombinedData(realTimeData, livePressureData);
    setDisplayData(combinedData);
    setLastUpdate(new Date());
  }, [realTimeData, livePressureData]);

  function getCombinedData(historicalData, liveData) {
    if (liveData) {
      const liveDataPoint = {
        id: `live-${Date.now()}`,
        peak_pressure_index: liveData.ppi,
        contact_area_percent: liveData.contactArea,
        alert_status: liveData.alertStatus,
        timestamp: { toDate: () => new Date() },
        isLive: true,
      };

      if (historicalData.length > 0) {
        return [liveDataPoint, ...historicalData.slice(0, 29)];
      } else {
        return [liveDataPoint];
      }
    }

    return historicalData.length > 0 ? historicalData : generateDemoData();
  }

  function generateDemoData() {
    const demoData = [];
    const baseTime = Date.now();

    for (let i = 0; i < 30; i++) {
      const timeOffset = i * 120000; // 2 minutes per data point
      const ppi = 80 + Math.floor(Math.random() * 100);
      const contactArea = 40 + Math.floor(Math.random() * 40);

      demoData.push({
        id: `demo-${i}`,
        peak_pressure_index: ppi,
        contact_area_percent: contactArea,
        alert_status: ppi > 200,
        timestamp: { toDate: () => new Date(baseTime - timeOffset) },
        isLive: false,
      });
    }
    return demoData;
  }

  // Calculate statistics
  const stats = {
    avgPPI:
      displayData.length > 0
        ? Math.round(
            displayData.reduce((sum, d) => sum + d.peak_pressure_index, 0) /
              displayData.length
          )
        : 0,
    maxPPI:
      displayData.length > 0
        ? Math.max(...displayData.map((d) => d.peak_pressure_index))
        : 0,
    avgContactArea:
      displayData.length > 0
        ? Math.round(
            displayData.reduce((sum, d) => sum + d.contact_area_percent, 0) /
              displayData.length
          )
        : 0,
    alerts: displayData.filter((d) => d.alert_status).length,
    minPPI:
      displayData.length > 0
        ? Math.min(...displayData.map((d) => d.peak_pressure_index))
        : 0,
    minContactArea:
      displayData.length > 0
        ? Math.min(...displayData.map((d) => d.contact_area_percent))
        : 0,
  };

  // Calculate trends
  const calculateTrend = (data, key) => {
    if (data.length < 2) return 0;
    const firstHalf = data.slice(0, Math.floor(data.length / 2));
    const secondHalf = data.slice(Math.floor(data.length / 2));

    const avgFirst =
      firstHalf.reduce((sum, d) => sum + d[key], 0) / firstHalf.length;
    const avgSecond =
      secondHalf.reduce((sum, d) => sum + d[key], 0) / secondHalf.length;

    return ((avgSecond - avgFirst) / avgFirst) * 100;
  };

  const ppiTrend = calculateTrend(displayData, "peak_pressure_index");
  const areaTrend = calculateTrend(displayData, "contact_area_percent");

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
      {/* Header with Controls */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "30px",
          flexWrap: "wrap",
          gap: "15px",
        }}
      >
        <div>
          <h3
            style={{
              margin: "0 0 8px 0",
              fontSize: "24px",
              color: "#2d3748",
              fontWeight: "600",
            }}
          >
            Pressure Analytics
          </h3>
          <p
            style={{
              margin: 0,
              color: "#718096",
              fontSize: "14px",
            }}
          >
            Real-time monitoring and analysis
          </p>
        </div>

        {/* Controls */}
        <div
          style={{
            display: "flex",
            gap: "15px",
            alignItems: "center",
          }}
        >
          {/* View Mode Selector */}
          <div
            style={{
              display: "flex",
              gap: "5px",
              background: "#f7fafc",
              padding: "6px",
              borderRadius: "10px",
            }}
          >
            <button
              onClick={() => setViewMode("ppi")}
              style={{
                padding: "8px 16px",
                background:
                  viewMode === "ppi"
                    ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                    : "transparent",
                color: viewMode === "ppi" ? "white" : "#4a5568",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500",
                transition: "all 0.3s",
              }}
            >
              PPI Only
            </button>
            <button
              onClick={() => setViewMode("area")}
              style={{
                padding: "8px 16px",
                background:
                  viewMode === "area"
                    ? "linear-gradient(135deg, #38b2ac 0%, #319795 100%)"
                    : "transparent",
                color: viewMode === "area" ? "white" : "#4a5568",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500",
                transition: "all 0.3s",
              }}
            >
              Area Only
            </button>
            <button
              onClick={() => setViewMode("both")}
              style={{
                padding: "8px 16px",
                background:
                  viewMode === "both"
                    ? "linear-gradient(135deg, #d69e2e 0%, #b7791f 100%)"
                    : "transparent",
                color: viewMode === "both" ? "white" : "#4a5568",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500",
                transition: "all 0.3s",
              }}
            >
              Both
            </button>
          </div>

          {/* Time Range Selector */}
          <div
            style={{
              display: "flex",
              gap: "5px",
              background: "#f7fafc",
              padding: "6px",
              borderRadius: "10px",
            }}
          >
            {["1h", "6h", "24h", "7d"].map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                style={{
                  padding: "8px 12px",
                  background:
                    timeRange === range
                      ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                      : "transparent",
                  color: timeRange === range ? "white" : "#4a5568",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "14px",
                  fontWeight: "500",
                  transition: "all 0.3s",
                }}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Status Card */}
      {livePressureData && (
        <div
          style={{
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            color: "white",
            padding: "20px",
            borderRadius: "12px",
            marginBottom: "30px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            animation: "pulse 2s infinite",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
            <div
              style={{
                background: "rgba(255,255,255,0.2)",
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
              }}
            >
              ⚡
            </div>
            <div>
              <div style={{ fontWeight: "600", fontSize: "16px" }}>
                Live Data Streaming
              </div>
              <div style={{ fontSize: "12px", opacity: 0.9 }}>
                Last update:{" "}
                {lastUpdate.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          </div>
          <div
            style={{
              background: "rgba(255,255,255,0.2)",
              padding: "6px 12px",
              borderRadius: "20px",
              fontSize: "12px",
              fontWeight: "600",
              backdropFilter: "blur(10px)",
            }}
          >
            LIVE
          </div>
        </div>
      )}

      {/* Statistics Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "20px",
          marginBottom: "30px",
        }}
      >
        <StatCard
          title="Avg. Peak Pressure"
          value={stats.avgPPI}
          unit="PPI"
          trend={ppiTrend}
          icon="📈"
          color="#667eea"
          subtitle={
            ppiTrend > 0
              ? `↑ ${ppiTrend.toFixed(1)}%`
              : `↓ ${Math.abs(ppiTrend).toFixed(1)}%`
          }
        />
        <StatCard
          title="Max Pressure"
          value={stats.maxPPI}
          unit="PPI"
          trend="high"
          icon="⚠️"
          color={stats.maxPPI > 200 ? "#ff6b6b" : "#48bb78"}
          subtitle={stats.maxPPI > 200 ? "Critical level" : "Within range"}
        />
        <StatCard
          title="Contact Area"
          value={stats.avgContactArea}
          unit="%"
          trend={areaTrend}
          icon="📊"
          color="#38b2ac"
          subtitle={
            areaTrend > 0
              ? `↑ ${areaTrend.toFixed(1)}%`
              : `↓ ${Math.abs(areaTrend).toFixed(1)}%`
          }
        />
        <StatCard
          title="Alerts"
          value={stats.alerts}
          unit=""
          trend={stats.alerts > 0 ? "high" : "low"}
          icon="🔔"
          color={stats.alerts > 0 ? "#ed8936" : "#a0aec0"}
          subtitle={stats.alerts > 0 ? "Requires attention" : "No alerts"}
        />
      </div>

      {/* Charts Section */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            viewMode === "both"
              ? "repeat(auto-fit, minmax(300px, 1fr))"
              : "1fr",
          gap: "30px",
          marginTop: "30px",
        }}
      >
        {/* Peak Pressure Index Chart */}
        {(viewMode === "ppi" || viewMode === "both") && (
          <div
            style={{
              background: "#f8fafc",
              padding: "20px",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
            }}
          >
            <h4
              style={{
                margin: "0 0 20px 0",
                color: "#2d3748",
                fontSize: "16px",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <span>📈</span>
              Peak Pressure Index (PPI)
              <span
                style={{
                  fontSize: "12px",
                  background: ppiTrend > 0 ? "#fed7d7" : "#c6f6d5",
                  color: ppiTrend > 0 ? "#742a2a" : "#22543d",
                  padding: "4px 8px",
                  borderRadius: "12px",
                  fontWeight: "500",
                }}
              >
                {ppiTrend > 0
                  ? `↑ ${ppiTrend.toFixed(1)}%`
                  : `↓ ${Math.abs(ppiTrend).toFixed(1)}%`}
              </span>
            </h4>
            <div
              style={{
                display: "flex",
                alignItems: "end",
                height: "200px",
                gap: "4px",
                padding: "10px 0",
              }}
            >
              {displayData.map((data, index) => (
                <div
                  key={data.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      height: `${(data.peak_pressure_index / 255) * 180}px`,
                      background: data.alert_status
                        ? "linear-gradient(to bottom, #ff6b6b, #ff5252)"
                        : data.isLive
                        ? "linear-gradient(to bottom, #667eea, #764ba2)"
                        : "linear-gradient(to bottom, #a0aec0, #718096)",
                      width: data.isLive ? "12px" : "8px",
                      borderRadius: "6px 6px 0 0",
                      transition: "all 0.3s",
                      position: "relative",
                    }}
                    title={`PPI: ${data.peak_pressure_index}${
                      data.isLive ? " (LIVE)" : ""
                    }`}
                  >
                    {data.isLive && (
                      <div
                        style={{
                          position: "absolute",
                          top: "-25px",
                          background: "#667eea",
                          color: "white",
                          padding: "4px 8px",
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontWeight: "600",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {data.peak_pressure_index} PPI
                      </div>
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: "10px",
                      marginTop: "8px",
                      color: data.isLive ? "#667eea" : "#a0aec0",
                      fontWeight: data.isLive ? "600" : "normal",
                    }}
                  >
                    {data.isLive ? "Now" : index % 5 === 0 ? index : ""}
                  </span>
                </div>
              ))}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: "15px",
                fontSize: "12px",
                color: "#718096",
                padding: "0 10px",
              }}
            >
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: "10px", color: "#a0aec0" }}>Min</div>
                <div style={{ fontWeight: "600", color: "#4299e1" }}>
                  {stats.minPPI}
                </div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: "10px", color: "#a0aec0" }}>Avg</div>
                <div style={{ fontWeight: "600", color: "#d69e2e" }}>
                  {stats.avgPPI}
                </div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: "10px", color: "#a0aec0" }}>Max</div>
                <div
                  style={{
                    fontWeight: "600",
                    color: stats.maxPPI > 200 ? "#e53e3e" : "#38a169",
                  }}
                >
                  {stats.maxPPI}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Contact Area Chart */}
        {(viewMode === "area" || viewMode === "both") && (
          <div
            style={{
              background: "#f8fafc",
              padding: "20px",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
            }}
          >
            <h4
              style={{
                margin: "0 0 20px 0",
                color: "#2d3748",
                fontSize: "16px",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <span>📊</span>
              Contact Area Percentage
              <span
                style={{
                  fontSize: "12px",
                  background: areaTrend > 0 ? "#c6f6d5" : "#fed7d7",
                  color: areaTrend > 0 ? "#22543d" : "#742a2a",
                  padding: "4px 8px",
                  borderRadius: "12px",
                  fontWeight: "500",
                }}
              >
                {areaTrend > 0
                  ? `↑ ${areaTrend.toFixed(1)}%`
                  : `↓ ${Math.abs(areaTrend).toFixed(1)}%`}
              </span>
            </h4>
            <div
              style={{
                display: "flex",
                alignItems: "end",
                height: "200px",
                gap: "4px",
                padding: "10px 0",
              }}
            >
              {displayData.map((data, index) => (
                <div
                  key={data.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      height: `${data.contact_area_percent * 1.8}px`,
                      background:
                        "linear-gradient(to bottom, #38b2ac, #319795)",
                      width: data.isLive ? "12px" : "8px",
                      borderRadius: "6px 6px 0 0",
                      transition: "all 0.3s",
                      position: "relative",
                    }}
                    title={`Area: ${data.contact_area_percent}%${
                      data.isLive ? " (LIVE)" : ""
                    }`}
                  >
                    {data.isLive && (
                      <div
                        style={{
                          position: "absolute",
                          top: "-25px",
                          background: "#38b2ac",
                          color: "white",
                          padding: "4px 8px",
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontWeight: "600",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {data.contact_area_percent}%
                      </div>
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: "10px",
                      marginTop: "8px",
                      color: data.isLive ? "#38b2ac" : "#a0aec0",
                      fontWeight: data.isLive ? "600" : "normal",
                    }}
                  >
                    {data.isLive ? "Now" : index % 5 === 0 ? index : ""}
                  </span>
                </div>
              ))}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: "15px",
                fontSize: "12px",
                color: "#718096",
                padding: "0 10px",
              }}
            >
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: "10px", color: "#a0aec0" }}>Min</div>
                <div style={{ fontWeight: "600", color: "#4299e1" }}>
                  {stats.minContactArea}%
                </div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: "10px", color: "#a0aec0" }}>Avg</div>
                <div style={{ fontWeight: "600", color: "#d69e2e" }}>
                  {stats.avgContactArea}%
                </div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: "10px", color: "#a0aec0" }}>Max</div>
                <div style={{ fontWeight: "600", color: "#38a169" }}>100%</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Alert Timeline */}
      <div
        style={{
          marginTop: "30px",
          background: "#fff5f5",
          padding: "20px",
          borderRadius: "12px",
          border: "1px solid #fed7d7",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            marginBottom: "15px",
          }}
        >
          <span style={{ fontSize: "20px", color: "#e53e3e" }}>🔔</span>
          <h4
            style={{
              margin: 0,
              color: "#2d3748",
              fontSize: "16px",
              fontWeight: "600",
            }}
          >
            Pressure Alert Timeline
          </h4>
          <span
            style={{
              background: "#e53e3e",
              color: "white",
              padding: "2px 8px",
              borderRadius: "12px",
              fontSize: "12px",
              fontWeight: "600",
            }}
          >
            {stats.alerts} Alert{stats.alerts !== 1 ? "s" : ""}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            gap: "4px",
            alignItems: "center",
            height: "40px",
            padding: "0 10px",
          }}
        >
          {displayData.map((data, index) => (
            <div
              key={data.id}
              style={{
                flex: 1,
                height: "20px",
                background: data.alert_status
                  ? "linear-gradient(90deg, #fed7d7, #fc8181)"
                  : data.isLive
                  ? "linear-gradient(90deg, #c3dafe, #4299e1)"
                  : "#e2e8f0",
                borderRadius: "4px",
                position: "relative",
                transition: "all 0.3s",
                border: data.isLive ? "2px solid #4299e1" : "none",
              }}
              title={
                data.alert_status
                  ? `High pressure alert - ${data.peak_pressure_index} PPI`
                  : `Normal pressure - ${data.peak_pressure_index} PPI`
              }
            >
              {data.isLive && (
                <div
                  style={{
                    position: "absolute",
                    top: "-25px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: "#4299e1",
                    color: "white",
                    padding: "4px 8px",
                    borderRadius: "4px",
                    fontSize: "10px",
                    fontWeight: "600",
                    whiteSpace: "nowrap",
                  }}
                >
                  Live
                </div>
              )}
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "15px",
            fontSize: "12px",
            color: "#718096",
            padding: "0 5px",
          }}
        >
          <span>Older</span>
          <span style={{ color: "#4299e1", fontWeight: "600" }}>Current</span>
          <span>Newer</span>
        </div>
      </div>

      {/* Advanced Metrics Summary */}
      {advancedMetrics && (
        <div
          style={{
            marginTop: "30px",
            background: "#e6fffa",
            padding: "20px",
            borderRadius: "12px",
            border: "2px solid #81e6d9",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              marginBottom: "15px",
            }}
          >
            <span style={{ fontSize: "20px", color: "#234e52" }}>⚡</span>
            <h4
              style={{
                margin: 0,
                color: "#234e52",
                fontSize: "16px",
                fontWeight: "600",
              }}
            >
              Advanced Analytics Summary
            </h4>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "15px",
            }}
          >
            <div
              style={{
                padding: "15px",
                background: "white",
                borderRadius: "8px",
                border: "1px solid #b2f5ea",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  color: "#718096",
                  marginBottom: "5px",
                }}
              >
                Pressure Gradient
              </div>
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: "600",
                  color: "#667eea",
                }}
              >
                {advancedMetrics.pgi}
              </div>
              <div
                style={{ fontSize: "11px", color: "#a0aec0", marginTop: "5px" }}
              >
                Rate of pressure change
              </div>
            </div>

            <div
              style={{
                padding: "15px",
                background: "white",
                borderRadius: "8px",
                border: "1px solid #b2f5ea",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  color: "#718096",
                  marginBottom: "5px",
                }}
              >
                Symmetry Index
              </div>
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: "600",
                  color: "#38b2ac",
                }}
              >
                {advancedMetrics.symmetry.value}
              </div>
              <div
                style={{ fontSize: "11px", color: "#a0aec0", marginTop: "5px" }}
              >
                {advancedMetrics.symmetry.asymmetry === "balanced"
                  ? "Balanced"
                  : advancedMetrics.symmetry.asymmetry === "left"
                  ? "Left bias"
                  : "Right bias"}
              </div>
            </div>

            <div
              style={{
                padding: "15px",
                background: "white",
                borderRadius: "8px",
                border: "1px solid #b2f5ea",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  color: "#718096",
                  marginBottom: "5px",
                }}
              >
                Pressure Trend
              </div>
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: "600",
                  color:
                    advancedMetrics.trend.trend === "increasing"
                      ? "#e53e3e"
                      : advancedMetrics.trend.trend === "decreasing"
                      ? "#38a169"
                      : "#d69e2e",
                }}
              >
                {advancedMetrics.trend.trend.charAt(0).toUpperCase() +
                  advancedMetrics.trend.trend.slice(1)}
              </div>
              <div
                style={{ fontSize: "11px", color: "#a0aec0", marginTop: "5px" }}
              >
                Slope: {advancedMetrics.trend.slope?.toFixed(2) || "0.00"}
              </div>
            </div>
          </div>
        </div>
      )}

      <style>
        {`
          @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.9; }
            100% { opacity: 1; }
          }
          
          @keyframes slideIn {
            from {
              opacity: 0;
              transform: translateY(10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}
      </style>
    </div>
  );
};

const StatCard = ({ title, value, unit, trend, icon, color, subtitle }) => {
  return (
    <div
      style={{
        background: "white",
        padding: "20px",
        borderRadius: "12px",
        border: "1px solid #e2e8f0",
        transition: "all 0.3s",
        animation: "slideIn 0.5s ease-out",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "14px",
              color: "#718096",
              marginBottom: "8px",
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "8px",
            }}
          >
            <div
              style={{
                fontSize: "28px",
                fontWeight: "700",
                color: color,
              }}
            >
              {value}
            </div>
            <div
              style={{
                fontSize: "14px",
                color: "#a0aec0",
                fontWeight: "500",
              }}
            >
              {unit}
            </div>
          </div>
          {subtitle && (
            <div
              style={{
                fontSize: "12px",
                color:
                  typeof trend === "number" && trend > 0
                    ? "#e53e3e"
                    : typeof trend === "number" && trend < 0
                    ? "#38a169"
                    : "#718096",
                marginTop: "5px",
                fontWeight: "500",
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
        <div
          style={{
            color: color,
            fontSize: "24px",
          }}
        >
          {icon}
        </div>
      </div>

      <div
        style={{
          marginTop: "15px",
          height: "4px",
          background: "#e2e8f0",
          borderRadius: "2px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${Math.min(
              (value / (unit === "%" ? 100 : 255)) * 100,
              100
            )}%`,
            background: `linear-gradient(90deg, ${color}, ${color}dd)`,
            borderRadius: "2px",
          }}
        />
      </div>
    </div>
  );
};

export default Charts;
