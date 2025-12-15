import React, { useState, useEffect } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  orderBy,
  limit,
  doc,
  getDoc,
  setDoc,
  getDocs,
  Timestamp,
} from "firebase/firestore";
import { auth, db } from "./services/firebase";
import {
  generatePressureMatrix,
  calculatePPI,
  calculateContactArea,
  checkPressureAlert,
  calculatePressureGradient,
  calculateSymmetryIndex,
  predictPressureTrend,
} from "./Utils/pressureCalculations";
import {
  pressurePredictor,
  predictPressureUlcerRisk,
} from "./Utils/predictiveAnalytics";

import Login from "./Components/Auth/Login";
import PatientDashboard from "./Components/Dashboard/PatientDashboard";
import ClinicianDashboard from "./Components/Dashboard/ClinicianDashboard";
import AdminDashboard from "./Components/Dashboard/AdminDashboard";
import HeatMap from "./Components/HeatMap/HeatMap";
import Charts from "./Components/Charts/Charts";
import Comments from "./Components/Comments/Comments";
import ReportGenerator from "./Components/Reports/ReportGenerator";
import ConsentManager from "./Components/Compliance/ConsentManager";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [pressureData, setPressureData] = useState(null);
  const [realTimeData, setRealTimeData] = useState([]);
  const [consecutiveAlerts, setConsecutiveAlerts] = useState(0);
  const [dataGenerationCount, setDataGenerationCount] = useState(0);
  const [isGeneratingData, setIsGeneratingData] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [pressureHistory, setPressureHistory] = useState([]);
  const [advancedMetrics, setAdvancedMetrics] = useState({
    pgi: 0,
    symmetry: { value: 0, leftAvg: 0, rightAvg: 0, asymmetry: "balanced" },
    trend: { trend: "stable", prediction: "pressure_stable", slope: 0 },
  });
  const [prediction, setPrediction] = useState(null);
  const [riskAssessment, setRiskAssessment] = useState(null);

  // Setup initial users
  const setupInitialUsers = async () => {
    const users = [
      {
        email: "patient@test.com",
        password: "patient123",
        role: "patient",
        firstName: "John",
        lastName: "Patient",
        assignedClinicians: ["clinician@test.com"],
      },
      {
        email: "clinician@test.com",
        password: "clinician123",
        role: "clinician",
        firstName: "Dr. Sarah",
        lastName: "Clinician",
        assignedPatients: ["patient@test.com"],
      },
      {
        email: "admin@test.com",
        password: "admin123",
        role: "admin",
        firstName: "System",
        lastName: "Admin",
      },
    ];

    for (const userData of users) {
      try {
        // Create user document in Firestore
        const userRef = doc(db, "users", userData.email.replace(/[@.]/g, "_"));
        await setDoc(userRef, {
          email: userData.email,
          role: userData.role,
          firstName: userData.firstName,
          lastName: userData.lastName,
          createdAt: new Date(),
          ...(userData.role === "patient" && {
            assignedClinicians: userData.assignedClinicians,
          }),
          ...(userData.role === "clinician" && {
            assignedPatients: userData.assignedPatients,
          }),
          consents: {
            dataCollection: true,
            dataSharing: true,
            clinicianAccess: true,
            researchParticipation: false,
            emailNotifications: true,
          },
        });
        console.log(`✅ Created ${userData.role}: ${userData.email}`);
      } catch (error) {
        console.error(`❌ Error creating ${userData.email}:`, error.message);
      }
    }
  };

  // Generate demo data for initial display
  const generateDemoRealTimeData = () => {
    const demoData = [];
    const baseTime = Date.now();

    for (let i = 0; i < 8; i++) {
      const ppi = 80 + Math.floor(Math.random() * 100);
      const contactArea = 40 + Math.floor(Math.random() * 40);

      demoData.push({
        id: `demo-${i}`,
        peak_pressure_index: ppi,
        contact_area_percent: contactArea,
        alert_status: ppi > 200,
        timestamp: { toDate: () => new Date(baseTime - i * 120000) },
        userId: user?.uid,
        userEmail: user?.email,
      });
    }
    return demoData;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      if (currentUser) {
        // Fetch user role from Firestore
        try {
          const userDoc = await getDoc(
            doc(db, "users", currentUser.email.replace(/[@.]/g, "_"))
          );
          if (userDoc.exists()) {
            const userData = userDoc.data();
            setUserRole(userData.role);
            setUserProfile(userData);
          } else {
            // Create default patient user
            await setDoc(
              doc(db, "users", currentUser.email.replace(/[@.]/g, "_")),
              {
                email: currentUser.email,
                role: "patient",
                firstName: currentUser.email.split("@")[0],
                lastName: "",
                createdAt: new Date(),
                status: "active",
                consents: {
                  dataCollection: true,
                  dataSharing: true,
                  clinicianAccess: true,
                  researchParticipation: false,
                  emailNotifications: true,
                },
              }
            );
            setUserRole("patient");
          }
        } catch (error) {
          console.error("Error fetching user role:", error);
        }

        // Generate demo data
        const demoData = generateDemoRealTimeData();
        setRealTimeData(demoData);
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    let dataInterval;
    let unsubscribe;

    if (user && userRole === "patient") {
      // Start generating pressure data every 2 seconds
      setIsGeneratingData(true);
      dataInterval = setInterval(() => {
        generatePressureData();
      }, 2000);

      // Listen to real-time data
      const q = query(
        collection(db, "pressure_data"),
        where("userEmail", "==", user.email),
        orderBy("timestamp", "desc"),
        limit(10)
      );

      unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          if (snapshot.docs.length > 0) {
            const data = snapshot.docs.map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }));
            setRealTimeData(data);
          }
        },
        (error) => {
          console.error("Error listening to Firestore:", error);
        }
      );
    }

    return () => {
      if (dataInterval) clearInterval(dataInterval);
      if (unsubscribe) unsubscribe();
      setIsGeneratingData(false);
    };
  }, [user, userRole]);

  const generatePressureData = async () => {
    try {
      const matrix = generatePressureMatrix();
      const ppiResult = calculatePPI(matrix);
      const contactArea = calculateContactArea(matrix);
      const gradient = calculatePressureGradient(matrix);
      const symmetry = calculateSymmetryIndex(matrix);

      const alertResult = checkPressureAlert(
        ppiResult.value,
        consecutiveAlerts
      );

      // Update pressure history for trend analysis
      const newHistory = [...pressureHistory.slice(-49), ppiResult.value];
      setPressureHistory(newHistory);

      const trend = predictPressureTrend(newHistory);

      const newPressureData = {
        matrix,
        ppi: ppiResult.value,
        ppiDetails: ppiResult,
        contactArea,
        alertStatus: alertResult.alert,
        alertDetails: alertResult,
        timestamp: new Date(),
        generationCount: dataGenerationCount + 1,
      };

      const newAdvancedMetrics = {
        pgi: gradient,
        symmetry: symmetry,
        trend: trend,
      };

      setPressureData({ ...newPressureData });
      setAdvancedMetrics(newAdvancedMetrics);
      setDataGenerationCount((prev) => prev + 1);

      if (alertResult.alert) {
        setConsecutiveAlerts((prev) => prev + 1);
      } else {
        setConsecutiveAlerts(0);
      }

      // Update predictive analytics
      pressurePredictor.addDataPoint({
        peak_pressure_index: ppiResult.value,
        contact_area_percent: contactArea,
        timestamp: new Date(),
        alert_status: alertResult.alert,
        consecutive_alerts: consecutiveAlerts,
      });

      const newPrediction = pressurePredictor.predictNextPressure();
      setPrediction(newPrediction);

      const historyForRisk = realTimeData.map((d) => ({
        ppi: d.peak_pressure_index,
        alert: d.alert_status,
        timestamp: d.timestamp,
      }));

      const risk = predictPressureUlcerRisk(
        [
          ...historyForRisk,
          {
            ppi: ppiResult.value,
            alert: alertResult.alert,
            timestamp: new Date(),
          },
        ],
        userProfile
      );
      setRiskAssessment(risk);

      await savePressureData(newPressureData, newAdvancedMetrics);
    } catch (error) {
      console.error("Error generating pressure data:", error);
    }
  };

  const savePressureData = async (data, metrics) => {
    if (!user) return;

    try {
      const docRef = await addDoc(collection(db, "pressure_data"), {
        ...data,
        userId: user.uid,
        userEmail: user.email,
        timestamp: new Date(),
        frame_matrix_compressed: JSON.stringify(data.matrix),
        peak_pressure_index: data.ppi,
        contact_area_percent: data.contactArea,
        alert_status: data.alertStatus,
        clinician_review: false,
        consecutive_alerts: consecutiveAlerts,
        pressure_gradient_index: metrics.pgi,
        symmetry_index: metrics.symmetry.value,
        symmetry_details: metrics.symmetry,
        trend_prediction: metrics.trend,
        cluster_count: data.ppiDetails?.clusterCount || 0,
        qualifies_for_ppi: data.ppiDetails?.qualifiesForPPI || false,
      });

      console.log("✅ Data saved to Firestore, ID:", docRef.id);
    } catch (error) {
      console.error("❌ Error saving pressure data:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setUserRole(null);
      setUserProfile(null);
      setPressureData(null);
      setRealTimeData([]);
      setConsecutiveAlerts(0);
      setDataGenerationCount(0);
      setIsGeneratingData(false);
      setPressureHistory([]);
      setPrediction(null);
      setRiskAssessment(null);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const testFirebaseConnection = async () => {
    try {
      const testDoc = await addDoc(collection(db, "test_connection"), {
        test: true,
        timestamp: new Date(),
        message: "Firebase connection test",
        user: user?.email,
      });
      console.log("✅ Firebase test passed - Document ID:", testDoc.id);

      showNotification("Firebase connection successful!", "success");
    } catch (error) {
      console.error("❌ Firebase test failed:", error);
      showNotification("Firebase connection failed: " + error.message, "error");
    }
  };

  const showNotification = (message, type = "info") => {
    const notification = document.createElement("div");
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 16px 20px;
      background: ${
        type === "success"
          ? "#38a169"
          : type === "error"
          ? "#e53e3e"
          : "#4299e1"
      };
      color: white;
      border-radius: 8px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
      z-index: 10000;
      animation: slideIn 0.3s ease-out;
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 500;
    `;

    const icon = type === "success" ? "✅" : type === "error" ? "❌" : "ℹ️";
    notification.innerHTML = `
      <span style="font-size: 18px;">${icon}</span>
      <span>${message}</span>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = "slideOut 0.3s ease-out";
      setTimeout(() => {
        if (notification.parentNode) {
          document.body.removeChild(notification);
        }
      }, 300);
    }, 3000);
  };

  const forceDataRefresh = () => {
    console.log("🔄 Manually forcing data refresh...");
    showNotification("Generating new pressure data...", "info");
    generatePressureData();
  };

  const toggleDataGeneration = () => {
    if (isGeneratingData) {
      showNotification("Data generation paused", "info");
    } else {
      showNotification("Data generation resumed", "success");
    }
    setIsGeneratingData(!isGeneratingData);
  };

  // Navigation tabs based on user role
  const getNavigationTabs = () => {
    const baseTabs = [{ id: "dashboard", label: "Dashboard", icon: "📊" }];

    if (userRole === "patient") {
      return [
        ...baseTabs,
        { id: "heatmap", label: "Pressure Map", icon: "🔥" },
        { id: "analytics", label: "Analytics", icon: "📈" },
        { id: "reports", label: "Reports", icon: "📊" },
        { id: "compliance", label: "Privacy", icon: "🔒" },
        { id: "comments", label: "Clinical Notes", icon: "📝" },
      ];
    } else if (userRole === "clinician") {
      return [
        ...baseTabs,
        { id: "patients", label: "Patients", icon: "👥" },
        { id: "alerts", label: "Alerts", icon: "🔔" },
        { id: "reports", label: "Reports", icon: "📄" },
      ];
    } else if (userRole === "admin") {
      return [
        ...baseTabs,
        { id: "users", label: "User Management", icon: "👥" },
        { id: "system", label: "System Config", icon: "⚙️" },
        { id: "logs", label: "Logs", icon: "📋" },
      ];
    }

    return baseTabs;
  };

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          color: "white",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: "48px",
              marginBottom: "20px",
              animation: "pulse 2s infinite",
            }}
          >
            ⚡
          </div>
          <h2 style={{ margin: "0 0 10px 0", fontSize: "28px" }}>
            Loading Graphene Sensor
          </h2>
          <p style={{ opacity: 0.8, fontSize: "16px" }}>
            Initializing real-time monitoring system...
          </p>
        </div>
        <style>
          {`
            @keyframes pulse {
              0% { transform: scale(1); opacity: 1; }
              50% { transform: scale(1.1); opacity: 0.8; }
              100% { transform: scale(1); opacity: 1; }
            }
          `}
        </style>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const navigationTabs = getNavigationTabs();

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f8fafc",
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      }}
    >
      {/* Header */}
      <header
        style={{
          background: "white",
          padding: "20px",
          boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
            <div
              style={{
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                width: "45px",
                height: "45px",
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "white",
                fontSize: "22px",
                fontWeight: "bold",
                boxShadow: "0 4px 15px rgba(102, 126, 234, 0.3)",
              }}
            >
              ⚡
            </div>
            <div>
              <h1
                style={{
                  margin: 0,
                  color: "#2d3748",
                  fontSize: "24px",
                  fontWeight: "700",
                  letterSpacing: "-0.5px",
                }}
              >
                Graphene Pressure Sensor
              </h1>
              <p
                style={{
                  margin: "4px 0 0 0",
                  color: "#718096",
                  fontSize: "14px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    width: "8px",
                    height: "8px",
                    background: isGeneratingData ? "#38a169" : "#e53e3e",
                    borderRadius: "50%",
                    animation: isGeneratingData
                      ? "pulse 1.5s infinite"
                      : "none",
                  }}
                ></span>
                {userRole
                  ? `${
                      userRole.charAt(0).toUpperCase() + userRole.slice(1)
                    } Dashboard`
                  : "Loading..."}{" "}
                • {dataGenerationCount} data points
              </p>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "20px",
            }}
          >
            <div
              style={{
                background: "#f7fafc",
                padding: "10px 18px",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                fontSize: "14px",
                color: "#4a5568",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontWeight: "500",
              }}
            >
              <span style={{ fontSize: "18px" }}>👤</span>
              {userProfile?.firstName || user?.email?.split("@")[0]}
              {userRole && (
                <span
                  style={{
                    background:
                      userRole === "admin"
                        ? "#9f7aea"
                        : userRole === "clinician"
                        ? "#d69e2e"
                        : "#4299e1",
                    color: "white",
                    padding: "2px 8px",
                    borderRadius: "12px",
                    fontSize: "11px",
                    fontWeight: "600",
                    marginLeft: "8px",
                  }}
                >
                  {userRole.toUpperCase()}
                </span>
              )}
            </div>
            <button
              onClick={handleLogout}
              style={{
                padding: "12px 22px",
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                border: "none",
                borderRadius: "12px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                transition: "all 0.3s",
                boxShadow: "0 4px 15px rgba(102, 126, 234, 0.2)",
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = "translateY(-2px)";
                e.target.style.boxShadow =
                  "0 6px 20px rgba(102, 126, 234, 0.3)";
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = "translateY(0)";
                e.target.style.boxShadow =
                  "0 4px 15px rgba(102, 126, 234, 0.2)";
              }}
            >
              <span style={{ fontSize: "18px" }}>🚪</span>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav
        style={{
          background: "white",
          padding: "0 20px",
          borderBottom: "1px solid #e2e8f0",
          boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            display: "flex",
            gap: "2px",
          }}
        >
          {navigationTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: "20px 28px",
                background:
                  activeTab === tab.id
                    ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                    : "transparent",
                color: activeTab === tab.id ? "white" : "#4a5568",
                border: "none",
                cursor: "pointer",
                fontSize: "15px",
                fontWeight: "500",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                transition: "all 0.3s",
                position: "relative",
                overflow: "hidden",
              }}
              onMouseEnter={(e) => {
                if (activeTab !== tab.id) {
                  e.target.style.background = "#f7fafc";
                  e.target.style.color = "#667eea";
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== tab.id) {
                  e.target.style.background = "transparent";
                  e.target.style.color = "#4a5568";
                }
              }}
            >
              <span style={{ fontSize: "20px" }}>{tab.icon}</span>
              {tab.label}
              {activeTab === tab.id && (
                <>
                  <div
                    style={{
                      position: "absolute",
                      bottom: 0,
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "40px",
                      height: "3px",
                      background: "white",
                      borderRadius: "2px 2px 0 0",
                      boxShadow: "0 -2px 8px rgba(255,255,255,0.3)",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: "50%",
                      right: "20px",
                      transform: "translateY(-50%)",
                      width: "6px",
                      height: "6px",
                      background: "rgba(255,255,255,0.5)",
                      borderRadius: "50%",
                    }}
                  />
                </>
              )}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main
        style={{
          padding: "30px 20px",
          maxWidth: "1200px",
          margin: "0 auto",
          minHeight: "calc(100vh - 180px)",
        }}
      >
        {/* Dashboard Views */}
        {activeTab === "dashboard" && (
          <>
            {userRole === "patient" && (
              <PatientDashboard
                user={userProfile || user}
                pressureData={pressureData}
                realTimeData={realTimeData}
                advancedMetrics={advancedMetrics}
                prediction={prediction}
                riskAssessment={riskAssessment}
                dataGenerationCount={dataGenerationCount}
                isGeneratingData={isGeneratingData}
              />
            )}
            {userRole === "clinician" && (
              <ClinicianDashboard user={userProfile || user} />
            )}
            {userRole === "admin" && (
              <AdminDashboard user={userProfile || user} />
            )}
            {!userRole && (
              <div
                style={{
                  padding: "40px",
                  textAlign: "center",
                  background: "white",
                  borderRadius: "16px",
                  boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
                }}
              >
                <div style={{ fontSize: "48px", marginBottom: "20px" }}>👤</div>
                <h3 style={{ color: "#2d3748", marginBottom: "10px" }}>
                  Role Not Assigned
                </h3>
                <p style={{ color: "#718096" }}>
                  Please contact your administrator to assign your user role.
                </p>
                <button
                  onClick={setupInitialUsers}
                  style={{
                    marginTop: "20px",
                    padding: "12px 24px",
                    background:
                      "linear-gradient(135deg, #4299e1 0%, #3182ce 100%)",
                    color: "white",
                    border: "none",
                    borderRadius: "10px",
                    cursor: "pointer",
                    fontWeight: "600",
                  }}
                >
                  Setup Demo Users
                </button>
              </div>
            )}
          </>
        )}

        {/* Patient-specific tabs */}
        {activeTab === "heatmap" && pressureData && userRole === "patient" && (
          <div
            style={{
              background: "white",
              padding: "30px",
              borderRadius: "16px",
              boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
              border: "1px solid #e2e8f0",
              animation: "fadeIn 0.5s ease-out",
            }}
          >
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
                  Real-time Pressure Distribution
                </h3>
                <p
                  style={{
                    margin: 0,
                    color: "#718096",
                    fontSize: "14px",
                  }}
                >
                  Live 32x32 sensor grid visualization • Updated every 2 seconds
                </p>
              </div>

              {pressureData.alertStatus && (
                <div
                  style={{
                    padding: "12px 20px",
                    background:
                      "linear-gradient(135deg, #fed7d7 0%, #feb2b2 100%)",
                    color: "#742a2a",
                    borderRadius: "10px",
                    border: "2px solid #fc8181",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    fontWeight: "600",
                    animation: "pulse 1.5s infinite",
                  }}
                >
                  <span style={{ fontSize: "20px" }}>⚠️</span>
                  <div>
                    <div>High Pressure Alert!</div>
                    <div
                      style={{
                        fontSize: "12px",
                        opacity: 0.8,
                        marginTop: "2px",
                      }}
                    >
                      Current PPI: {pressureData.ppi} • Requires attention
                    </div>
                  </div>
                </div>
              )}
            </div>

            <HeatMap
              pressureMatrix={pressureData.matrix}
              advancedMetrics={advancedMetrics}
            />

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "25px",
                padding: "20px",
                background: "#f8fafc",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                fontSize: "14px",
                color: "#718096",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "10px" }}
              >
                <div
                  style={{
                    width: "12px",
                    height: "12px",
                    borderRadius: "50%",
                    background: isGeneratingData ? "#38a169" : "#e53e3e",
                    animation: isGeneratingData
                      ? "pulse 1.5s infinite"
                      : "none",
                  }}
                />
                <span>
                  {isGeneratingData
                    ? "Live data streaming active"
                    : "Data generation paused"}
                </span>
              </div>
              <div>
                Generation #{dataGenerationCount} • Last updated:{" "}
                {new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === "analytics" && userRole === "patient" && (
          <Charts
            realTimeData={realTimeData}
            livePressureData={pressureData}
            advancedMetrics={advancedMetrics}
          />
        )}

        {activeTab === "reports" && userRole === "patient" && (
          <ReportGenerator user={userProfile || user} />
        )}

        {activeTab === "compliance" && userRole === "patient" && (
          <ConsentManager user={user} />
        )}

        {activeTab === "comments" && <Comments user={user} />}

        {/* Clinician-specific tabs */}
        {activeTab === "patients" && userRole === "clinician" && (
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
                margin: "0 0 30px 0",
                fontSize: "24px",
                color: "#2d3748",
                fontWeight: "600",
              }}
            >
              Patient Management
            </h3>
            <p style={{ color: "#718096" }}>
              Patient management features are integrated into the Clinician
              Dashboard. Navigate back to Dashboard for patient management.
            </p>
          </div>
        )}

        {activeTab === "alerts" && userRole === "clinician" && (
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
                margin: "0 0 30px 0",
                fontSize: "24px",
                color: "#2d3748",
                fontWeight: "600",
              }}
            >
              Alert Management
            </h3>
            <p style={{ color: "#718096" }}>
              Alert management features are integrated into the Clinician
              Dashboard. Navigate back to Dashboard for alert review.
            </p>
          </div>
        )}

        {/* Admin-specific tabs */}
        {activeTab === "users" && userRole === "admin" && (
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
                margin: "0 0 30px 0",
                fontSize: "24px",
                color: "#2d3748",
                fontWeight: "600",
              }}
            >
              User Management
            </h3>
            <p style={{ color: "#718096" }}>
              User management features are integrated into the Admin Dashboard.
              Navigate back to Dashboard for user management.
            </p>
          </div>
        )}

        {activeTab === "system" && userRole === "admin" && (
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
                margin: "0 0 30px 0",
                fontSize: "24px",
                color: "#2d3748",
                fontWeight: "600",
              }}
            >
              System Configuration
            </h3>
            <p style={{ color: "#718096" }}>
              System configuration features are integrated into the Admin
              Dashboard. Navigate back to Dashboard for system configuration.
            </p>
          </div>
        )}
      </main>

      {/* Debug Controls */}
      <div
        style={{
          position: "fixed",
          bottom: "30px",
          right: "30px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          zIndex: 1000,
        }}
      >
        <div
          style={{
            background: "white",
            borderRadius: "12px",
            boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
            border: "1px solid #e2e8f0",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "12px 16px",
              background: "#f8fafc",
              borderBottom: "1px solid #e2e8f0",
              fontSize: "12px",
              fontWeight: "600",
              color: "#4a5568",
              textAlign: "center",
            }}
          >
            Developer Controls
          </div>

          <div
            style={{
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <button
              onClick={testFirebaseConnection}
              style={{
                padding: "12px 16px",
                background: "linear-gradient(135deg, #38a169 0%, #2f855a 100%)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: "500",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                transition: "all 0.3s",
                minWidth: "140px",
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = "translateY(-2px)";
                e.target.style.boxShadow = "0 4px 15px rgba(56, 161, 105, 0.3)";
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = "translateY(0)";
                e.target.style.boxShadow = "none";
              }}
            >
              <span style={{ fontSize: "16px" }}>🧪</span>
              Test Firebase
            </button>

            <button
              onClick={forceDataRefresh}
              style={{
                padding: "12px 16px",
                background: "linear-gradient(135deg, #ed8936 0%, #dd6b20 100%)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: "500",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                transition: "all 0.3s",
                minWidth: "140px",
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = "translateY(-2px)";
                e.target.style.boxShadow = "0 4px 15px rgba(237, 137, 54, 0.3)";
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = "translateY(0)";
                e.target.style.boxShadow = "none";
              }}
            >
              <span style={{ fontSize: "16px" }}>🔄</span>
              Force Refresh
            </button>

            <button
              onClick={toggleDataGeneration}
              style={{
                padding: "12px 16px",
                background: isGeneratingData
                  ? "linear-gradient(135deg, #e53e3e 0%, #c53030 100%)"
                  : "linear-gradient(135deg, #4299e1 0%, #3182ce 100%)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: "500",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                transition: "all 0.3s",
                minWidth: "140px",
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = "translateY(-2px)";
                e.target.style.boxShadow = isGeneratingData
                  ? "0 4px 15px rgba(229, 62, 62, 0.3)"
                  : "0 4px 15px rgba(66, 153, 225, 0.3)";
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = "translateY(0)";
                e.target.style.boxShadow = "none";
              }}
            >
              <span style={{ fontSize: "16px" }}>
                {isGeneratingData ? "⏸️" : "▶️"}
              </span>
              {isGeneratingData ? "Pause Data" : "Resume Data"}
            </button>

            <div
              style={{
                marginTop: "10px",
                padding: "10px",
                background: "#f7fafc",
                borderRadius: "8px",
                textAlign: "center",
                border: "1px solid #e2e8f0",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  color: "#a0aec0",
                  marginBottom: "4px",
                }}
              >
                Data Points
              </div>
              <div
                style={{
                  fontSize: "18px",
                  fontWeight: "700",
                  color: "#2d3748",
                  background: "white",
                  padding: "8px",
                  borderRadius: "6px",
                  border: "1px solid #e2e8f0",
                }}
              >
                {dataGenerationCount}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Notification Container */}
      <div id="notification-container"></div>

      {/* Global Styles */}
      <style>
        {`
          @keyframes fadeIn {
            from {
              opacity: 0;
              transform: translateY(10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          
          @keyframes slideIn {
            from {
              opacity: 0;
              transform: translateX(100px);
            }
            to {
              opacity: 1;
              transform: translateX(0);
            }
          }
          
          @keyframes slideOut {
            from {
              opacity: 1;
              transform: translateX(0);
            }
            to {
              opacity: 0;
              transform: translateX(100px);
            }
          }
          
          @keyframes pulse {
            0% {
              opacity: 1;
              transform: scale(1);
            }
            50% {
              opacity: 0.7;
              transform: scale(1.05);
            }
            100% {
              opacity: 1;
              transform: scale(1);
            }
          }
          
          * {
            box-sizing: border-box;
          }
          
          body {
            margin: 0;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          }
          
          button {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          }
          
          input, textarea {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          }
          
          ::-webkit-scrollbar {
            width: 8px;
            height: 8px;
          }
          
          ::-webkit-scrollbar-track {
            background: #f1f1f1;
            border-radius: 4px;
          }
          
          ::-webkit-scrollbar-thumb {
            background: #c1c1c1;
            border-radius: 4px;
          }
          
          ::-webkit-scrollbar-thumb:hover {
            background: #a8a8a8;
          }
        `}
      </style>
    </div>
  );
}

export default App;
