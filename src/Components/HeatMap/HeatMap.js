import React, { useState } from "react";

const HeatMap = ({ pressureMatrix, advancedMetrics }) => {
  const [hoveredCell, setHoveredCell] = useState(null);
  const [scale, setScale] = useState(1);
  const [viewMode, setViewMode] = useState("heatmap");

  const getColor = (pressure) => {
    if (pressure === 0) return "#ffffff";
    if (pressure < 30) return "#e8f5e8";
    if (pressure < 60) return "#c8e6c9";
    if (pressure < 100) return "#a5d6a7";
    if (pressure < 150) return "#fff9c4";
    if (pressure < 200) return "#ffcc80";
    return "#ff8a80";
  };

  const getPressureLevel = (pressure) => {
    if (pressure === 0) return "No Pressure";
    if (pressure < 30) return "Very Low";
    if (pressure < 60) return "Low";
    if (pressure < 100) return "Moderate";
    if (pressure < 150) return "High";
    if (pressure < 200) return "Very High";
    return "Critical";
  };

  const getPressureStats = () => {
    if (!pressureMatrix) return null;

    const values = pressureMatrix.flat();
    const activeValues = values.filter((v) => v > 1);

    return {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: Math.round(values.reduce((a, b) => a + b) / values.length),
      active: activeValues.length,
      percentage: Math.round((activeValues.length / 1024) * 100),
      highPressure: values.filter((v) => v > 150).length,
      criticalPressure: values.filter((v) => v > 200).length,
    };
  };

  const stats = getPressureStats();

  const renderHeatMap = () => (
    <div
      style={{
        position: "relative",
        marginBottom: "20px",
        background: "#f8fafc",
        padding: "20px",
        borderRadius: "12px",
        border: "1px solid #e2e8f0",
        overflow: "auto",
      }}
    >
      {/* Hover Info Panel */}
      {hoveredCell && (
        <div
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            background: "white",
            padding: "15px",
            borderRadius: "8px",
            boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
            zIndex: 100,
            minWidth: "200px",
            border: "1px solid #e2e8f0",
            animation: "slideIn 0.3s ease-out",
          }}
        >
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
                width: "20px",
                height: "20px",
                background: getColor(hoveredCell.pressure),
                border: "1px solid #ccc",
                borderRadius: "3px",
              }}
            />
            <div style={{ fontWeight: "600", color: "#2d3748" }}>
              Sensor Details
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gap: "8px",
              fontSize: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#718096" }}>Coordinates:</span>
              <span style={{ fontWeight: "500", color: "#2d3748" }}>
                X:{hoveredCell.x}, Y:{hoveredCell.y}
              </span>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#718096" }}>Pressure:</span>
              <span
                style={{
                  fontWeight: "600",
                  color:
                    getPressureLevel(hoveredCell.pressure) === "Critical"
                      ? "#e53e3e"
                      : getPressureLevel(hoveredCell.pressure) === "Very High"
                      ? "#ed8936"
                      : "#38a169",
                }}
              >
                {hoveredCell.pressure}
              </span>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#718096" }}>Level:</span>
              <span
                style={{
                  fontWeight: "500",
                  color:
                    getPressureLevel(hoveredCell.pressure) === "Critical"
                      ? "#e53e3e"
                      : getPressureLevel(hoveredCell.pressure) === "Very High"
                      ? "#ed8936"
                      : "#2d3748",
                }}
              >
                {getPressureLevel(hoveredCell.pressure)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Heat Map Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(32, ${12 * scale}px)`,
          gridTemplateRows: `repeat(32, ${12 * scale}px)`,
          gap: `${1 * scale}px`,
          margin: "0 auto",
          width: "fit-content",
          position: "relative",
        }}
      >
        {pressureMatrix?.map((row, i) =>
          row.map((pressure, j) => (
            <div
              key={`${i}-${j}`}
              style={{
                width: `${12 * scale}px`,
                height: `${12 * scale}px`,
                backgroundColor: getColor(pressure),
                border: `${0.5 * scale}px solid rgba(255,255,255,0.5)`,
                borderRadius: `${1 * scale}px`,
                cursor: "pointer",
                transition: "all 0.2s",
                position: "relative",
                boxShadow:
                  pressure > 150
                    ? `0 0 ${4 * scale}px rgba(255,140,128,0.5)`
                    : "none",
              }}
              onMouseEnter={() => setHoveredCell({ x: i, y: j, pressure })}
              onMouseLeave={() => setHoveredCell(null)}
              onMouseOver={(e) => {
                e.target.style.transform = `scale(${1.2 * scale})`;
                e.target.style.zIndex = "10";
                e.target.style.boxShadow = "0 0 10px rgba(0,0,0,0.2)";
              }}
              onMouseOut={(e) => {
                e.target.style.transform = "scale(1)";
                e.target.style.zIndex = "1";
                e.target.style.boxShadow =
                  pressure > 150
                    ? `0 0 ${4 * scale}px rgba(255,140,128,0.5)`
                    : "none";
              }}
            >
              {/* Pressure value indicator for high pressure cells */}
              {pressure > 150 && scale >= 1.5 && (
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    fontSize: `${8 * scale}px`,
                    fontWeight: "bold",
                    color: pressure > 200 ? "#fff" : "#333",
                    textShadow:
                      pressure > 200 ? "0 1px 2px rgba(0,0,0,0.3)" : "none",
                  }}
                >
                  {pressure}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Grid Labels */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "15px",
          fontSize: "11px",
          color: "#a0aec0",
          padding: "0 10px",
        }}
      >
        <span>X:0</span>
        <span>X:32</span>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          fontSize: "11px",
          color: "#a0aec0",
          position: "absolute",
          left: "10px",
          top: "50%",
          transform: "translateY(-50%)",
          gap: "140px",
        }}
      >
        <span>Y:0</span>
        <span>Y:32</span>
      </div>
    </div>
  );

  const render3DView = () => (
    <div
      style={{
        padding: "30px",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        borderRadius: "12px",
        color: "white",
        textAlign: "center",
        marginBottom: "20px",
      }}
    >
      <div style={{ fontSize: "48px", marginBottom: "20px" }}>🎮</div>
      <h4 style={{ margin: "0 0 10px 0", fontSize: "18px" }}>
        3D Visualization
      </h4>
      <p style={{ margin: 0, opacity: 0.9, fontSize: "14px" }}>
        Advanced 3D pressure mapping would be implemented here in a production
        environment
      </p>
      <div
        style={{
          marginTop: "20px",
          padding: "15px",
          background: "rgba(255,255,255,0.1)",
          borderRadius: "8px",
          fontSize: "13px",
        }}
      >
        <div>⚠️ 3D visualization requires WebGL and advanced rendering</div>
        <div>This feature would show pressure as elevation on a 3D mesh</div>
      </div>
    </div>
  );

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
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "25px",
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
            Pressure Distribution Map
          </h3>
          <p
            style={{
              margin: 0,
              color: "#718096",
              fontSize: "14px",
            }}
          >
            Real-time 32x32 sensor grid visualization
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              gap: "5px",
              background: "#f7fafc",
              padding: "5px",
              borderRadius: "8px",
            }}
          >
            <button
              onClick={() => setViewMode("heatmap")}
              style={{
                padding: "8px 16px",
                background: viewMode === "heatmap" ? "#4299e1" : "transparent",
                color: viewMode === "heatmap" ? "white" : "#4a5568",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500",
              }}
            >
              2D Heat Map
            </button>
            <button
              onClick={() => setViewMode("3d")}
              style={{
                padding: "8px 16px",
                background: viewMode === "3d" ? "#4299e1" : "transparent",
                color: viewMode === "3d" ? "white" : "#4a5568",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500",
              }}
            >
              3D View
            </button>
          </div>

          <div
            style={{
              display: "flex",
              gap: "5px",
              background: "#f7fafc",
              padding: "5px",
              borderRadius: "8px",
            }}
          >
            <button
              onClick={() => setScale(0.8)}
              style={{
                padding: "8px 12px",
                background: scale === 0.8 ? "#e2e8f0" : "transparent",
                color: "#4a5568",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Small
            </button>
            <button
              onClick={() => setScale(1)}
              style={{
                padding: "8px 12px",
                background: scale === 1 ? "#e2e8f0" : "transparent",
                color: "#4a5568",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Normal
            </button>
            <button
              onClick={() => setScale(1.5)}
              style={{
                padding: "8px 12px",
                background: scale === 1.5 ? "#e2e8f0" : "transparent",
                color: "#4a5568",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Large
            </button>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      {stats && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "15px",
            marginBottom: "25px",
            padding: "20px",
            background: "#f8fafc",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: "12px",
                color: "#718096",
                marginBottom: "4px",
              }}
            >
              Min Pressure
            </div>
            <div
              style={{ fontSize: "20px", fontWeight: "600", color: "#4299e1" }}
            >
              {stats.min}
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: "12px",
                color: "#718096",
                marginBottom: "4px",
              }}
            >
              Max Pressure
            </div>
            <div
              style={{
                fontSize: "20px",
                fontWeight: "600",
                color: stats.max > 200 ? "#e53e3e" : "#38a169",
              }}
            >
              {stats.max}
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: "12px",
                color: "#718096",
                marginBottom: "4px",
              }}
            >
              Average
            </div>
            <div
              style={{ fontSize: "20px", fontWeight: "600", color: "#d69e2e" }}
            >
              {stats.avg}
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: "12px",
                color: "#718096",
                marginBottom: "4px",
              }}
            >
              Active Sensors
            </div>
            <div
              style={{ fontSize: "20px", fontWeight: "600", color: "#667eea" }}
            >
              {stats.active} ({stats.percentage}%)
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: "12px",
                color: "#718096",
                marginBottom: "4px",
              }}
            >
              High Pressure
            </div>
            <div
              style={{ fontSize: "20px", fontWeight: "600", color: "#ed8936" }}
            >
              {stats.highPressure}
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: "12px",
                color: "#718096",
                marginBottom: "4px",
              }}
            >
              Critical
            </div>
            <div
              style={{ fontSize: "20px", fontWeight: "600", color: "#e53e3e" }}
            >
              {stats.criticalPressure}
            </div>
          </div>
        </div>
      )}

      {/* Visualization Area */}
      {viewMode === "heatmap" ? renderHeatMap() : render3DView()}

      {/* Advanced Metrics */}
      {advancedMetrics && (
        <div
          style={{
            background: "#f8fafc",
            padding: "20px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            marginBottom: "20px",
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
            <div style={{ fontSize: "20px" }}>📊</div>
            <div style={{ fontWeight: "600", color: "#2d3748" }}>
              Advanced Pressure Analysis
            </div>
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
                border: "1px solid #e2e8f0",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  color: "#718096",
                  marginBottom: "5px",
                }}
              >
                Pressure Gradient Index
              </div>
              <div
                style={{
                  fontSize: "18px",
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
                border: "1px solid #e2e8f0",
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
                  fontSize: "18px",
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
                border: "1px solid #e2e8f0",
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
                  fontSize: "18px",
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

      {/* Legend */}
      <div
        style={{
          background: "#f8fafc",
          padding: "20px",
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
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
          <div style={{ fontSize: "20px" }}>🎨</div>
          <div style={{ fontWeight: "600", color: "#2d3748" }}>
            Pressure Intensity Legend
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "15px",
          }}
        >
          {[
            { color: "#e8f5e8", range: "0-29", level: "Very Low" },
            { color: "#a5d6a7", range: "30-99", level: "Low-Moderate" },
            { color: "#fff9c4", range: "100-149", level: "High" },
            { color: "#ffcc80", range: "150-199", level: "Very High" },
            { color: "#ff8a80", range: "200+", level: "Critical" },
          ].map((item, index) => (
            <div
              key={index}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "10px",
                background: "white",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <div
                  style={{
                    width: "25px",
                    height: "25px",
                    backgroundColor: item.color,
                    border: "1px solid #ccc",
                    borderRadius: "4px",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                  }}
                />
                <div
                  style={{
                    fontSize: "11px",
                    color: "#718096",
                    fontWeight: "500",
                  }}
                >
                  {item.range}
                </div>
              </div>
              <div>
                <div
                  style={{
                    fontSize: "13px",
                    color: "#2d3748",
                    fontWeight: "600",
                    marginBottom: "2px",
                  }}
                >
                  {item.level}
                </div>
                <div
                  style={{
                    fontSize: "11px",
                    color: "#a0aec0",
                  }}
                >
                  Pressure level
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>
        {`
          @keyframes slideIn {
            from {
              opacity: 0;
              transform: translateX(20px);
            }
            to {
              opacity: 1;
              transform: translateX(0);
            }
          }
        `}
      </style>
    </div>
  );
};

export default HeatMap;
