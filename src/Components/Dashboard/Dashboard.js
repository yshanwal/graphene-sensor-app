import React from "react";
import {
  FiActivity,
  FiTrendingUp,
  FiTrendingDown,
  FiClock,
  FiAlertCircle,
  FiCheckCircle,
  FiBarChart2,
  FiThermometer,
} from "react-icons/fi";

const Dashboard = ({ user, pressureData, realTimeData }) => {
  const totalAlerts = realTimeData.filter((data) => data.alert_status).length;
  const sessionMinutes = Math.floor((realTimeData.length * 2) / 60);

  // Calculate additional metrics
  const avgPPI =
    realTimeData.length > 0
      ? Math.round(
          realTimeData.reduce((sum, d) => sum + d.peak_pressure_index, 0) /
            realTimeData.length
        )
      : 0;

  const maxPPI =
    realTimeData.length > 0
      ? Math.max(...realTimeData.map((d) => d.peak_pressure_index))
      : 0;

  const avgContactArea =
    realTimeData.length > 0
      ? Math.round(
          realTimeData.reduce((sum, d) => sum + d.contact_area_percent, 0) /
            realTimeData.length
        )
      : 0;

  return (
    <div style={{ padding: "20px" }}>
      {/* Welcome Header */}
      <div
        style={{
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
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
              }}
            >
              <FiActivity size={24} />
            </div>
            <div>
              <h2
                style={{
                  margin: "0 0 5px 0",
                  fontSize: "28px",
                  fontWeight: "600",
                }}
              >
                Welcome back, {user?.email?.split("@")[0]}!
              </h2>
              <p style={{ margin: 0, opacity: 0.9, fontSize: "16px" }}>
                Real-time pressure monitoring is active and collecting data
              </p>
            </div>
          </div>
        </div>

        {/* Background pattern */}
        <div
          style={{
            position: "absolute",
            top: "0",
            right: "0",
            bottom: "0",
            left: "0",
            background:
              "radial-gradient(circle at 30% 107%, rgba(255,255,255,0.1) 0%, transparent 50%)",
            zIndex: 1,
          }}
        />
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
          title="Current Peak Pressure"
          value={pressureData?.ppi || "N/A"}
          unit="PPI"
          icon={<FiThermometer />}
          color={pressureData?.alertStatus ? "#e53e3e" : "#38a169"}
          trend={pressureData?.alertStatus ? "danger" : "safe"}
          subtitle={
            pressureData?.alertStatus
              ? "High pressure detected"
              : "Within safe range"
          }
        />

        <MetricCard
          title="Contact Area"
          value={
            pressureData?.contactArea ? `${pressureData.contactArea}%` : "N/A"
          }
          unit="Coverage"
          icon={<FiBarChart2 />}
          color="#4299e1"
          trend={
            pressureData?.contactArea > 70
              ? "high"
              : pressureData?.contactArea > 40
              ? "medium"
              : "low"
          }
          subtitle={`${
            pressureData?.contactArea > 70
              ? "High"
              : pressureData?.contactArea > 40
              ? "Moderate"
              : "Low"
          } coverage`}
        />

        <MetricCard
          title="Session Duration"
          value={sessionMinutes > 0 ? `${sessionMinutes}m` : "Just started"}
          unit="Active"
          icon={<FiClock />}
          color="#d69e2e"
          trend="active"
          subtitle="Continuous monitoring"
        />

        <MetricCard
          title="Pressure Alerts"
          value={totalAlerts}
          unit="Events"
          icon={<FiAlertCircle />}
          color="#ed8936"
          trend={totalAlerts > 0 ? "warning" : "normal"}
          subtitle={totalAlerts > 0 ? "Requires attention" : "No alerts"}
        />
      </div>

      {/* Detailed Statistics */}
      <div
        style={{
          background: "white",
          padding: "30px",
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
          <FiTrendingUp />
          Session Statistics
        </h3>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "20px",
          }}
        >
          <StatItem
            label="Average PPI"
            value={avgPPI}
            max={255}
            color="#667eea"
            icon={<FiTrendingUp />}
          />

          <StatItem
            label="Maximum PPI"
            value={maxPPI}
            max={255}
            color={maxPPI > 200 ? "#e53e3e" : "#48bb78"}
            icon={<FiAlertCircle />}
          />

          <StatItem
            label="Avg. Contact Area"
            value={avgContactArea}
            max={100}
            unit="%"
            color="#38b2ac"
            icon={<FiBarChart2 />}
          />

          <StatItem
            label="Data Points"
            value={realTimeData.length}
            max={1000}
            color="#d69e2e"
            icon={<FiActivity />}
          />
        </div>
      </div>

      {/* System Status */}
      <div
        style={{
          background: "white",
          padding: "30px",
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
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "20px",
          }}
        >
          <StatusCard
            title="Pressure Sensors"
            status="active"
            description="32x32 graphene grid operational"
            icon={<FiActivity />}
            progress={100}
          />

          <StatusCard
            title="Data Streaming"
            status="active"
            description="Real-time updates enabled"
            icon={<FiTrendingUp />}
            progress={95}
          />

          <StatusCard
            title="Cloud Connection"
            status="active"
            description="Firebase sync active"
            icon={<FiCheckCircle />}
            progress={100}
          />

          <StatusCard
            title="Alert System"
            status={pressureData?.alertStatus ? "warning" : "active"}
            description={
              pressureData?.alertStatus
                ? "High pressure detected"
                : "All systems normal"
            }
            icon={<FiAlertCircle />}
            progress={pressureData?.alertStatus ? 85 : 100}
          />
        </div>
      </div>
    </div>
  );
};

const MetricCard = ({ title, value, unit, icon, color, trend, subtitle }) => {
  const trendIcons = {
    danger: <FiTrendingUp style={{ color: "#e53e3e" }} />,
    safe: <FiTrendingDown style={{ color: "#38a169" }} />,
    warning: <FiAlertCircle style={{ color: "#ed8936" }} />,
    normal: <FiCheckCircle style={{ color: "#48bb78" }} />,
    high: <FiTrendingUp style={{ color: "#4299e1" }} />,
    medium: <FiTrendingUp style={{ color: "#d69e2e" }} />,
    low: <FiTrendingDown style={{ color: "#a0aec0" }} />,
    active: <FiActivity style={{ color: "#d69e2e" }} />,
  };

  return (
    <div
      style={{
        background: "white",
        padding: "25px",
        borderRadius: "16px",
        boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
        borderLeft: `4px solid ${color}`,
        transition: "all 0.3s",
        position: "relative",
        overflow: "hidden",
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
        <div style={{ color: "#718096", fontSize: "14px", fontWeight: "500" }}>
          {title}
        </div>
        <div style={{ color: color, fontSize: "24px" }}>{icon}</div>
      </div>

      <div style={{ marginBottom: "10px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "8px",
            marginBottom: "5px",
          }}
        >
          <div
            style={{
              fontSize: "32px",
              fontWeight: "700",
              color: "#2d3748",
              lineHeight: 1,
            }}
          >
            {value}
          </div>
          <div
            style={{
              color: "#a0aec0",
              fontSize: "14px",
              fontWeight: "500",
            }}
          >
            {unit}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "13px",
            color: "#718096",
          }}
        >
          {trendIcons[trend]}
          <span>{subtitle}</span>
        </div>
      </div>

      {/* Background accent */}
      <div
        style={{
          position: "absolute",
          right: "-20px",
          bottom: "-20px",
          width: "80px",
          height: "80px",
          background: color,
          opacity: 0.1,
          borderRadius: "50%",
          zIndex: 0,
        }}
      />
    </div>
  );
};

const StatItem = ({ label, value, max, unit = "", color, icon }) => {
  const percentage = (value / max) * 100;

  return (
    <div
      style={{
        padding: "20px",
        background: "#f8fafc",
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
        {value}
        {unit}
      </div>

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
            background: `linear-gradient(90deg, ${color}, ${color}dd)`,
            borderRadius: "3px",
            transition: "width 0.5s ease",
          }}
        />
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "8px",
          fontSize: "12px",
          color: "#a0aec0",
        }}
      >
        <span>0</span>
        <span>
          Max: {max}
          {unit}
        </span>
      </div>
    </div>
  );
};

const StatusCard = ({ title, status, description, icon, progress }) => {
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
            {title}
          </div>
          <div
            style={{
              color: colors.text,
              opacity: 0.8,
              fontSize: "14px",
            }}
          >
            {description}
          </div>
        </div>
        <div
          style={{
            color: colors.text,
            fontSize: "24px",
          }}
        >
          {icon}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        <div
          style={{
            flex: 1,
            height: "6px",
            background: "rgba(255,255,255,0.5)",
            borderRadius: "3px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${progress}%`,
              background: colors.text,
              borderRadius: "3px",
              transition: "width 0.5s ease",
            }}
          />
        </div>

        <div
          style={{
            color: colors.text,
            fontWeight: "600",
            fontSize: "14px",
            minWidth: "40px",
          }}
        >
          {progress}%
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
