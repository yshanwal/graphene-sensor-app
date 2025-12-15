import React from "react";

const PatientDashboard = ({
  user,
  pressureData,
  realTimeData,
  advancedMetrics,
  prediction,
  riskAssessment,
  dataGenerationCount,
  isGeneratingData,
}) => {
  const totalAlerts = realTimeData.filter((data) => data.alert_status).length;
  const sessionMinutes = Math.floor((realTimeData.length * 2) / 60);

  return (
    <div style={{ padding: "20px" }}>
      {/* Welcome Header */}
      <div
        style={{
          background: "linear-gradient(135deg, #4299e1 0%, #3182ce 100%)",
          color: "white",
          padding: "40px 30px",
          borderRadius: "16px",
          marginBottom: "30px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "relative", zIndex: 2 }}>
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
              👤
            </div>
            <div>
              <h2
                style={{
                  margin: "0 0 5px 0",
                  fontSize: "28px",
                  fontWeight: "600",
                }}
              >
                Hello, {user?.firstName || user?.email?.split("@")[0]}!
              </h2>
              <p style={{ margin: 0, opacity: 0.9, fontSize: "16px" }}>
                Your pressure monitoring is active. Stay comfortable!
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "20px",
          marginBottom: "30px",
        }}
      >
        <MetricCard
          title="Current Pressure"
          value={pressureData?.ppi || "--"}
          unit="PPI"
          icon="🌡️"
          color={pressureData?.alertStatus ? "#e53e3e" : "#38a169"}
          subtitle={
            pressureData?.alertStatus ? "Adjust position" : "Good position"
          }
        />

        <MetricCard
          title="Contact Area"
          value={
            pressureData?.contactArea ? `${pressureData.contactArea}%` : "--"
          }
          unit="Coverage"
          icon="📊"
          color="#4299e1"
          subtitle="Sensors active"
        />

        <MetricCard
          title="Session Time"
          value={sessionMinutes > 0 ? `${sessionMinutes}m` : "Just started"}
          unit="Active"
          icon="⏱️"
          color="#d69e2e"
          subtitle="Monitoring duration"
        />

        <MetricCard
          title="Today's Alerts"
          value={totalAlerts}
          unit=""
          icon="🔔"
          color={totalAlerts > 0 ? "#ed8936" : "#a0aec0"}
          subtitle="Stay comfortable"
        />
      </div>

      {/* Predictive Analytics Section */}
      {prediction && (
        <div
          style={{
            background:
              prediction.riskLevel === "high"
                ? "#fff5f5"
                : prediction.riskLevel === "medium"
                ? "#feebc8"
                : "#e6fffa",
            padding: "25px",
            borderRadius: "16px",
            border: `2px solid ${
              prediction.riskLevel === "high"
                ? "#fed7d7"
                : prediction.riskLevel === "medium"
                ? "#fbd38d"
                : "#b2f5ea"
            }`,
            marginBottom: "30px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "20px",
            }}
          >
            <h3
              style={{
                color: "#2d3748",
                fontSize: "20px",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <span>🔮</span>
              Predictive Analytics
            </h3>
            <div
              style={{
                background:
                  prediction.riskLevel === "high"
                    ? "#e53e3e"
                    : prediction.riskLevel === "medium"
                    ? "#d69e2e"
                    : "#38a169",
                color: "white",
                padding: "6px 12px",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: "600",
              }}
            >
              {prediction.riskLevel.toUpperCase()} RISK
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "20px",
              marginBottom: "25px",
            }}
          >
            <PredictionCard
              title="Next 5 Readings"
              value={`${prediction.predictedPPI} PPI`}
              confidence={prediction.confidence}
              trend={prediction.trend}
            />

            <PredictionCard
              title="Risk Assessment"
              value={prediction.riskLevel}
              factors={prediction.riskFactors?.length || 0}
              color={
                prediction.riskLevel === "high"
                  ? "#e53e3e"
                  : prediction.riskLevel === "medium"
                  ? "#d69e2e"
                  : "#38a169"
              }
            />
          </div>

          {prediction.recommendation && (
            <div
              style={{
                padding: "20px",
                background: "white",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
              }}
            >
              <div
                style={{
                  fontWeight: "600",
                  color: "#2d3748",
                  marginBottom: "15px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <span>💡</span>
                Recommendations
              </div>
              <div style={{ display: "grid", gap: "10px" }}>
                {prediction.recommendation.map((rec, index) => (
                  <div
                    key={index}
                    style={{
                      padding: "12px",
                      background:
                        rec.priority === "critical"
                          ? "#fff5f5"
                          : rec.priority === "high"
                          ? "#feebc8"
                          : rec.priority === "medium"
                          ? "#e6fffa"
                          : "#f7fafc",
                      borderRadius: "8px",
                      borderLeft: `4px solid ${
                        rec.priority === "critical"
                          ? "#e53e3e"
                          : rec.priority === "high"
                          ? "#d69e2e"
                          : rec.priority === "medium"
                          ? "#4299e1"
                          : "#a0aec0"
                      }`,
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "12px",
                    }}
                  >
                    <span
                      style={{
                        color:
                          rec.priority === "critical"
                            ? "#e53e3e"
                            : rec.priority === "high"
                            ? "#d69e2e"
                            : rec.priority === "medium"
                            ? "#4299e1"
                            : "#a0aec0",
                      }}
                    >
                      {rec.priority === "critical"
                        ? "🚨"
                        : rec.priority === "high"
                        ? "⚠️"
                        : rec.priority === "medium"
                        ? "ℹ️"
                        : "💡"}
                    </span>
                    <div>
                      <div style={{ fontWeight: "500", color: "#2d3748" }}>
                        {rec.action}
                      </div>
                      <div
                        style={{
                          fontSize: "13px",
                          color: "#718096",
                          marginTop: "4px",
                        }}
                      >
                        {rec.detail}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Advanced Metrics */}
      {advancedMetrics && (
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
              marginBottom: "25px",
              fontSize: "20px",
              fontWeight: "600",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <span>📊</span>
            Advanced Metrics
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "20px",
            }}
          >
            <StatItem
              label="Pressure Gradient"
              value={advancedMetrics.pgi}
              max={100}
              color="#667eea"
              icon="📈"
            />

            <StatItem
              label="Symmetry Index"
              value={advancedMetrics.symmetry.value}
              max={50}
              unit=""
              color={
                advancedMetrics.symmetry.value > 10 ? "#ed8936" : "#38b2ac"
              }
              icon="⚖️"
            />

            <StatItem
              label="Trend"
              value={advancedMetrics.trend.trend}
              max={1}
              unit=""
              color={
                advancedMetrics.trend.trend === "increasing"
                  ? "#e53e3e"
                  : advancedMetrics.trend.trend === "decreasing"
                  ? "#38a169"
                  : "#d69e2e"
              }
              icon="📈"
            />

            <StatItem
              label="Data Points"
              value={dataGenerationCount}
              max={1000}
              color="#d69e2e"
              icon="🔢"
            />
          </div>
        </div>
      )}

      {/* Quick tips for patients */}
      <div
        style={{
          background: "linear-gradient(135deg, #e6fffa 0%, #b2f5ea 100%)",
          padding: "25px",
          borderRadius: "16px",
          border: "2px solid #81e6d9",
          marginBottom: "30px",
        }}
      >
        <h3
          style={{
            color: "#234e52",
            marginBottom: "15px",
            fontSize: "20px",
            fontWeight: "600",
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <span>💡</span>
          Comfort Tips
        </h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "15px",
          }}
        >
          <TipCard
            icon="🔄"
            title="Shift Position"
            description="Change your sitting position every 15-30 minutes"
          />
          <TipCard
            icon="🪑"
            title="Use Cushions"
            description="Consider pressure-relief cushions for extended sitting"
          />
          <TipCard
            icon="👕"
            title="Check Clothing"
            description="Ensure clothing isn't causing pressure points"
          />
          <TipCard
            icon="👨‍⚕️"
            title="Contact Clinician"
            description="Message your clinician if alerts persist"
          />
        </div>
      </div>

      {/* System Status */}
      <div
        style={{
          background: "white",
          padding: "25px",
          borderRadius: "16px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
        }}
      >
        <h3
          style={{
            color: "#2d3748",
            marginBottom: "25px",
            fontSize: "20px",
            fontWeight: "600",
          }}
        >
          System Status
        </h3>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: "15px",
          }}
        >
          <StatusItem
            label="Pressure Sensors"
            status="active"
            message="32x32 grid operational"
          />
          <StatusItem
            label="Data Streaming"
            status={isGeneratingData ? "active" : "warning"}
            message={
              isGeneratingData
                ? "Real-time updates enabled"
                : "Data generation paused"
            }
          />
          <StatusItem
            label="Cloud Connection"
            status="active"
            message="Firebase sync active"
          />
          <StatusItem
            label="Alert System"
            status={pressureData?.alertStatus ? "warning" : "active"}
            message={
              pressureData?.alertStatus
                ? "High pressure detected"
                : "All systems normal"
            }
          />
        </div>
      </div>
    </div>
  );
};

const MetricCard = ({ title, value, unit, icon, color, subtitle }) => (
  <div
    style={{
      background: "white",
      padding: "25px",
      borderRadius: "16px",
      boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
      borderLeft: `4px solid ${color}`,
      transition: "all 0.3s",
    }}
  >
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
      }}
    >
      <div style={{ color: "#718096", fontSize: "14px", fontWeight: "500" }}>
        {title}
      </div>
      <div style={{ color: color, fontSize: "24px" }}>{icon}</div>
    </div>

    <div style={{ marginTop: "15px" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
        <div style={{ fontSize: "32px", fontWeight: "700", color: "#2d3748" }}>
          {value}
        </div>
        <div style={{ fontSize: "14px", color: "#a0aec0", fontWeight: "500" }}>
          {unit}
        </div>
      </div>
      <div style={{ fontSize: "13px", color: "#718096", marginTop: "5px" }}>
        {subtitle}
      </div>
    </div>
  </div>
);

const PredictionCard = ({
  title,
  value,
  confidence,
  trend,
  factors,
  color,
}) => (
  <div
    style={{
      background: "white",
      padding: "20px",
      borderRadius: "12px",
      border: `2px solid ${color || "#e2e8f0"}`,
      textAlign: "center",
    }}
  >
    <div
      style={{
        fontSize: "14px",
        color: "#718096",
        marginBottom: "10px",
        fontWeight: "500",
      }}
    >
      {title}
    </div>
    <div
      style={{
        fontSize: "24px",
        fontWeight: "700",
        color: color || "#2d3748",
        marginBottom: "10px",
      }}
    >
      {value}
    </div>
    {confidence && (
      <div
        style={{
          height: "6px",
          background: "#e2e8f0",
          borderRadius: "3px",
          overflow: "hidden",
          marginBottom: "8px",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${Math.min(confidence, 100)}%`,
            background: color || "#4299e1",
            borderRadius: "3px",
          }}
        />
      </div>
    )}
    {trend && (
      <div style={{ fontSize: "12px", color: "#718096" }}>Trend: {trend}</div>
    )}
    {factors !== undefined && (
      <div style={{ fontSize: "12px", color: "#718096", marginTop: "5px" }}>
        {factors} risk factor{factors !== 1 ? "s" : ""}
      </div>
    )}
  </div>
);

const StatItem = ({ label, value, max, unit = "", color, icon }) => {
  const percentage = typeof value === "number" ? (value / max) * 100 : 0;

  return (
    <div
      style={{
        padding: "20px",
        background: "#f7fafc",
        borderRadius: "12px",
        border: "1px solid #e2e8f0",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "15px",
        }}
      >
        <div style={{ color: "#718096", fontSize: "14px" }}>{label}</div>
        <div style={{ color: color, fontSize: "20px" }}>{icon}</div>
      </div>

      <div
        style={{
          fontSize: "28px",
          fontWeight: "700",
          color: "#2d3748",
          marginBottom: "10px",
        }}
      >
        {typeof value === "number" ? value : value}{" "}
        {typeof value === "number" ? unit : ""}
      </div>

      {typeof value === "number" && (
        <div
          style={{
            height: "6px",
            background: "#e2e8f0",
            borderRadius: "3px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${Math.min(percentage, 100)}%`,
              background: color,
              borderRadius: "3px",
              transition: "width 0.5s ease",
            }}
          />
        </div>
      )}
    </div>
  );
};

const TipCard = ({ icon, title, description }) => (
  <div
    style={{
      padding: "20px",
      background: "white",
      borderRadius: "12px",
      border: "1px solid #e2e8f0",
      display: "flex",
      alignItems: "flex-start",
      gap: "15px",
    }}
  >
    <div style={{ fontSize: "24px" }}>{icon}</div>
    <div>
      <div style={{ fontWeight: "600", color: "#2d3748", marginBottom: "5px" }}>
        {title}
      </div>
      <div style={{ fontSize: "13px", color: "#718096" }}>{description}</div>
    </div>
  </div>
);

const StatusItem = ({ label, status, message }) => {
  const statusColors = {
    active: { bg: "#c6f6d5", text: "#22543d", border: "#9ae6b4" },
    warning: { bg: "#feebc8", text: "#744210", border: "#fbd38d" },
    error: { bg: "#fed7d7", text: "#742a2a", border: "#fc8181" },
  };

  const colors = statusColors[status] || statusColors.active;

  return (
    <div
      style={{
        padding: "20px",
        background: colors.bg,
        border: `2px solid ${colors.border}`,
        borderRadius: "12px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "15px",
        }}
      >
        <div>
          <div
            style={{
              color: colors.text,
              fontWeight: "600",
              fontSize: "16px",
              marginBottom: "5px",
            }}
          >
            {label}
          </div>
          <div
            style={{
              color: colors.text,
              opacity: 0.8,
              fontSize: "14px",
            }}
          >
            {message}
          </div>
        </div>
        <div
          style={{
            color: colors.text,
            fontSize: "24px",
          }}
        >
          {status === "active" ? "✅" : status === "warning" ? "⚠️" : "❌"}
        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;
