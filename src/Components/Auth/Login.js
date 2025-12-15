import React, { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../services/firebase";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      console.error("Login error:", error);
      setError("Invalid email or password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          background: "rgba(255, 255, 255, 0.95)",
          backdropFilter: "blur(10px)",
          borderRadius: "20px",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.15)",
          overflow: "hidden",
        }}
      >
        {/* Header Section */}
        <div
          style={{
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            padding: "40px 30px",
            textAlign: "center",
            color: "white",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "15px",
              marginBottom: "20px",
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
                fontSize: "28px",
              }}
            >
              ⚡
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: "28px", fontWeight: "600" }}>
                Graphene Sensor
              </h1>
              <p
                style={{ margin: "5px 0 0 0", opacity: 0.9, fontSize: "14px" }}
              >
                Advanced Pressure Monitoring Platform
              </p>
            </div>
          </div>
        </div>

        {/* Login Form */}
        <div style={{ padding: "40px 30px" }}>
          <h2
            style={{
              margin: "0 0 30px 0",
              color: "#333",
              fontSize: "24px",
              fontWeight: "600",
              textAlign: "center",
            }}
          >
            Welcome Back
          </h2>

          <form onSubmit={handleLogin}>
            {/* Email Input */}
            <div style={{ marginBottom: "25px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  marginBottom: "8px",
                  color: "#555",
                }}
              >
                <span style={{ fontSize: "18px", marginRight: "8px" }}>📧</span>
                <span style={{ fontSize: "14px" }}>Email Address</span>
              </div>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: "100%",
                  padding: "16px",
                  border: "2px solid #e1e8ed",
                  borderRadius: "10px",
                  fontSize: "16px",
                  transition: "all 0.3s",
                  background: "#f8fafc",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e1e8ed")}
                required
              />
            </div>

            {/* Password Input */}
            <div style={{ marginBottom: "30px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  marginBottom: "8px",
                  color: "#555",
                }}
              >
                <span style={{ fontSize: "18px", marginRight: "8px" }}>🔒</span>
                <span style={{ fontSize: "14px" }}>Password</span>
              </div>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: "100%",
                  padding: "16px",
                  border: "2px solid #e1e8ed",
                  borderRadius: "10px",
                  fontSize: "16px",
                  transition: "all 0.3s",
                  background: "#f8fafc",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e1e8ed")}
                required
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "16px",
                background: loading
                  ? "#8e9ed6"
                  : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                border: "none",
                borderRadius: "10px",
                fontSize: "16px",
                fontWeight: "600",
                cursor: loading ? "not-allowed" : "pointer",
                transition: "all 0.3s",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                boxShadow: "0 4px 15px rgba(102, 126, 234, 0.3)",
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.target.style.transform = "translateY(-2px)";
                  e.target.style.boxShadow =
                    "0 6px 20px rgba(102, 126, 234, 0.4)";
                }
              }}
              onMouseLeave={(e) => {
                if (!loading) {
                  e.target.style.transform = "translateY(0)";
                  e.target.style.boxShadow =
                    "0 4px 15px rgba(102, 126, 234, 0.3)";
                }
              }}
            >
              <span style={{ fontSize: "18px" }}>🚪</span>
              {loading ? "Authenticating..." : "Sign In"}
            </button>

            {/* Error Message */}
            {error && (
              <div
                style={{
                  marginTop: "20px",
                  padding: "15px",
                  background:
                    "linear-gradient(135deg, #ff6b6b 0%, #ff5252 100%)",
                  color: "white",
                  borderRadius: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  animation: "slideIn 0.3s ease-out",
                }}
              >
                <span style={{ fontSize: "20px" }}>⚠️</span>
                <span>{error}</span>
              </div>
            )}
          </form>

          {/* Test Account Info */}
          <div
            style={{
              marginTop: "40px",
              padding: "25px",
              background: "linear-gradient(135deg, #f8fafc 0%, #e9ecef 100%)",
              borderRadius: "12px",
              border: "1px solid #e1e8ed",
            }}
          >
            <h4
              style={{
                margin: "0 0 15px 0",
                color: "#495057",
                fontSize: "16px",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <span>ℹ️</span>
              Demo Accounts
            </h4>

            <div
              style={{
                display: "grid",
                gap: "10px",
              }}
            >
              <div
                style={{
                  padding: "12px",
                  background: "#e9ecef",
                  borderRadius: "8px",
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: "#6c757d", fontSize: "14px" }}>
                    Patient:
                  </span>
                  <span
                    style={{
                      color: "#495057",
                      fontWeight: "500",
                      fontSize: "14px",
                    }}
                  >
                    test@test.com / test123
                  </span>
                </div>
              </div>

              <div
                style={{
                  padding: "12px",
                  background: "#e9ecef",
                  borderRadius: "8px",
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: "#6c757d", fontSize: "14px" }}>
                    Clinician:
                  </span>
                  <span
                    style={{
                      color: "#495057",
                      fontWeight: "500",
                      fontSize: "14px",
                    }}
                  >
                    clinician@test.com / clinician123
                  </span>
                </div>
              </div>

              <div
                style={{
                  padding: "12px",
                  background: "#e9ecef",
                  borderRadius: "8px",
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: "#6c757d", fontSize: "14px" }}>
                    Admin:
                  </span>
                  <span
                    style={{
                      color: "#495057",
                      fontWeight: "500",
                      fontSize: "14px",
                    }}
                  >
                    admin@test.com / admin123
                  </span>
                </div>
              </div>
            </div>

            <p
              style={{
                margin: "15px 0 0 0",
                fontSize: "12px",
                color: "#adb5bd",
                fontStyle: "italic",
              }}
            >
              * Click "Setup Demo Users" button in admin dashboard first
            </p>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "20px",
            background: "#f8f9fa",
            textAlign: "center",
            borderTop: "1px solid #e9ecef",
          }}
        >
          <p style={{ margin: 0, color: "#6c757d", fontSize: "12px" }}>
            © 2024 Graphene Sensor Platform • v2.0.0
          </p>
        </div>
      </div>

      {/* Animation CSS */}
      <style>
        {`
          @keyframes slideIn {
            from {
              opacity: 0;
              transform: translateY(-10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          
          input:focus {
            outline: none;
          }
        `}
      </style>
    </div>
  );
};

export default Login;
