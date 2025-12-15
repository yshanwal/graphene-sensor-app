import React, { useState, useEffect } from "react";
import {
  collection,
  query,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  addDoc,
  getDocs,
} from "firebase/firestore";
import { db } from "../../services/firebase";

const AdminDashboard = ({ user }) => {
  const [users, setUsers] = useState([]);
  const [systemStats, setSystemStats] = useState(null);
  const [newUser, setNewUser] = useState({
    email: "",
    password: "",
    role: "patient",
    firstName: "",
    lastName: "",
    assignedClinician: "",
  });
  const [showUserForm, setShowUserForm] = useState(false);
  const [activeSection, setActiveSection] = useState("users");

  useEffect(() => {
    // Fetch all users
    const usersQuery = query(collection(db, "users"));
    const unsubscribe = onSnapshot(usersQuery, (snapshot) => {
      const userList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setUsers(userList);

      // Calculate system stats
      const stats = {
        totalUsers: userList.length,
        patients: userList.filter((u) => u.role === "patient").length,
        clinicians: userList.filter((u) => u.role === "clinician").length,
        admins: userList.filter((u) => u.role === "admin").length,
        activeToday: userList.filter((u) => u.status === "active").length,
      };
      setSystemStats(stats);
    });

    return unsubscribe;
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();

    try {
      const userId = newUser.email.replace(/[@.]/g, "_");
      await addDoc(collection(db, "users"), {
        email: newUser.email,
        role: newUser.role,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        createdAt: new Date(),
        status: "active",
        ...(newUser.role === "patient" &&
          newUser.assignedClinician && {
            assignedClinicians: [newUser.assignedClinician],
          }),
        consents: {
          dataCollection: true,
          dataSharing: true,
          clinicianAccess: true,
          researchParticipation: false,
          emailNotifications: true,
        },
      });

      alert("User created successfully!");
      setNewUser({
        email: "",
        password: "",
        role: "patient",
        firstName: "",
        lastName: "",
        assignedClinician: "",
      });
      setShowUserForm(false);
    } catch (error) {
      console.error("Error creating user:", error);
      alert("Error creating user: " + error.message);
    }
  };

  const updateUserRole = async (userId, newRole) => {
    try {
      const userDoc = doc(db, "users", userId);
      await updateDoc(userDoc, {
        role: newRole,
        updatedAt: new Date(),
      });
      alert("User role updated successfully");
    } catch (error) {
      console.error("Error updating user role:", error);
      alert("Error updating user role: " + error.message);
    }
  };

  const toggleUserStatus = async (userId, currentStatus) => {
    try {
      const userDoc = doc(db, "users", userId);
      const newStatus = currentStatus === "active" ? "inactive" : "active";
      await updateDoc(userDoc, {
        status: newStatus,
        updatedAt: new Date(),
      });
      alert(
        `User ${
          newStatus === "active" ? "activated" : "deactivated"
        } successfully`
      );
    } catch (error) {
      console.error("Error toggling user status:", error);
      alert("Error toggling user status: " + error.message);
    }
  };

  const deleteUser = async (userId, userEmail) => {
    if (
      !window.confirm(
        `Are you sure you want to delete user ${userEmail}? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await deleteDoc(doc(db, "users", userId));
      alert("User deleted successfully");
    } catch (error) {
      console.error("Error deleting user:", error);
      alert("Error deleting user: " + error.message);
    }
  };

  const exportSystemData = async () => {
    try {
      // Get all collections
      const [usersSnapshot, pressureSnapshot, commentsSnapshot] =
        await Promise.all([
          getDocs(collection(db, "users")),
          getDocs(collection(db, "pressure_data")),
          getDocs(collection(db, "comments")),
        ]);

      const exportData = {
        metadata: {
          exportedAt: new Date().toISOString(),
          exportedBy: user.email,
          totalUsers: usersSnapshot.size,
          totalPressureRecords: pressureSnapshot.size,
          totalComments: commentsSnapshot.size,
        },
        users: usersSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
        pressureData: pressureSnapshot.docs
          .slice(0, 100)
          .map((doc) => ({ id: doc.id, ...doc.data() })),
        comments: commentsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })),
      };

      const dataStr = JSON.stringify(exportData, null, 2);
      const dataUri =
        "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);
      const exportFileDefaultName = `system_export_${
        new Date().toISOString().split("T")[0]
      }.json`;

      const linkElement = document.createElement("a");
      linkElement.setAttribute("href", dataUri);
      linkElement.setAttribute("download", exportFileDefaultName);
      linkElement.click();
    } catch (error) {
      console.error("Error exporting system data:", error);
      alert("Error exporting system data: " + error.message);
    }
  };

  const clearTestData = async () => {
    if (
      !window.confirm(
        "Are you sure you want to clear all test data? This will delete all pressure data and comments."
      )
    ) {
      return;
    }

    const confirmation = prompt("Type 'CLEAR TEST DATA' to confirm:");
    if (confirmation !== "CLEAR TEST DATA") {
      alert("Operation cancelled");
      return;
    }

    try {
      // In a real system, you would implement batch deletion here
      alert(
        "Test data clearance would be implemented in production. This is a safety measure."
      );
    } catch (error) {
      console.error("Error clearing test data:", error);
      alert("Error clearing test data: " + error.message);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      {/* Admin Header */}
      <div
        style={{
          background: "linear-gradient(135deg, #9f7aea 0%, #805ad5 100%)",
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
            ⚙️
          </div>
          <div>
            <h2
              style={{
                margin: "0 0 5px 0",
                fontSize: "28px",
                fontWeight: "600",
              }}
            >
              System Administration
            </h2>
            <p style={{ margin: 0, opacity: 0.9, fontSize: "16px" }}>
              Manage users, monitor system health, configure settings
            </p>
          </div>
        </div>
      </div>

      {/* Admin Navigation */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          marginBottom: "30px",
          background: "white",
          padding: "10px",
          borderRadius: "12px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
        }}
      >
        <button
          onClick={() => setActiveSection("users")}
          style={{
            padding: "12px 24px",
            background:
              activeSection === "users"
                ? "linear-gradient(135deg, #4299e1 0%, #3182ce 100%)"
                : "#f7fafc",
            color: activeSection === "users" ? "white" : "#4a5568",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: "500",
            transition: "all 0.3s",
          }}
        >
          👥 User Management
        </button>
        <button
          onClick={() => setActiveSection("system")}
          style={{
            padding: "12px 24px",
            background:
              activeSection === "system"
                ? "linear-gradient(135deg, #38a169 0%, #2f855a 100%)"
                : "#f7fafc",
            color: activeSection === "system" ? "white" : "#4a5568",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: "500",
            transition: "all 0.3s",
          }}
        >
          ⚙️ System Configuration
        </button>
        <button
          onClick={() => setActiveSection("monitoring")}
          style={{
            padding: "12px 24px",
            background:
              activeSection === "monitoring"
                ? "linear-gradient(135deg, #d69e2e 0%, #b7791f 100%)"
                : "#f7fafc",
            color: activeSection === "monitoring" ? "white" : "#4a5568",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: "500",
            transition: "all 0.3s",
          }}
        >
          📊 System Monitoring
        </button>
      </div>

      {/* System Statistics */}
      {systemStats && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "20px",
            marginBottom: "30px",
          }}
        >
          <StatCard
            title="Total Users"
            value={systemStats.totalUsers}
            icon="👥"
            color="#4299e1"
          />
          <StatCard
            title="Patients"
            value={systemStats.patients}
            icon="👤"
            color="#38a169"
          />
          <StatCard
            title="Clinicians"
            value={systemStats.clinicians}
            icon="👨‍⚕️"
            color="#d69e2e"
          />
          <StatCard
            title="Admins"
            value={systemStats.admins}
            icon="⚙️"
            color="#9f7aea"
          />
          <StatCard
            title="Active Today"
            value={systemStats.activeToday}
            icon="✅"
            color="#48bb78"
          />
        </div>
      )}

      {/* User Management Section */}
      {activeSection === "users" && (
        <div
          style={{
            background: "white",
            padding: "30px",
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
              marginBottom: "25px",
            }}
          >
            <h3
              style={{
                color: "#2d3748",
                fontSize: "20px",
                fontWeight: "600",
              }}
            >
              User Management
            </h3>
            <button
              onClick={() => setShowUserForm(true)}
              style={{
                padding: "12px 24px",
                background: "linear-gradient(135deg, #4299e1 0%, #3182ce 100%)",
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
              <span>➕</span>
              Add New User
            </button>
          </div>

          {/* User Creation Form */}
          {showUserForm && (
            <div
              style={{
                background: "#f7fafc",
                padding: "25px",
                borderRadius: "12px",
                border: "2px solid #e2e8f0",
                marginBottom: "25px",
              }}
            >
              <h4
                style={{
                  color: "#2d3748",
                  marginBottom: "20px",
                  fontSize: "18px",
                  fontWeight: "600",
                }}
              >
                Create New User
              </h4>

              <form onSubmit={handleCreateUser}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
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
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={newUser.email}
                      onChange={(e) =>
                        setNewUser({ ...newUser, email: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "12px",
                        border: "2px solid #e2e8f0",
                        borderRadius: "8px",
                        fontSize: "14px",
                      }}
                      required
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
                      Role *
                    </label>
                    <select
                      value={newUser.role}
                      onChange={(e) =>
                        setNewUser({ ...newUser, role: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "12px",
                        border: "2px solid #e2e8f0",
                        borderRadius: "8px",
                        fontSize: "14px",
                        background: "white",
                      }}
                    >
                      <option value="patient">Patient</option>
                      <option value="clinician">Clinician</option>
                      <option value="admin">Administrator</option>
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
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={newUser.firstName}
                      onChange={(e) =>
                        setNewUser({ ...newUser, firstName: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "12px",
                        border: "2px solid #e2e8f0",
                        borderRadius: "8px",
                        fontSize: "14px",
                      }}
                      required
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
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={newUser.lastName}
                      onChange={(e) =>
                        setNewUser({ ...newUser, lastName: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "12px",
                        border: "2px solid #e2e8f0",
                        borderRadius: "8px",
                        fontSize: "14px",
                      }}
                      required
                    />
                  </div>

                  {newUser.role === "patient" && (
                    <div>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          color: "#4a5568",
                          fontWeight: "500",
                        }}
                      >
                        Assigned Clinician Email
                      </label>
                      <input
                        type="email"
                        value={newUser.assignedClinician}
                        onChange={(e) =>
                          setNewUser({
                            ...newUser,
                            assignedClinician: e.target.value,
                          })
                        }
                        style={{
                          width: "100%",
                          padding: "12px",
                          border: "2px solid #e2e8f0",
                          borderRadius: "8px",
                          fontSize: "14px",
                        }}
                        placeholder="clinician@example.com"
                      />
                    </div>
                  )}
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "15px",
                    justifyContent: "flex-end",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setShowUserForm(false)}
                    style={{
                      padding: "12px 24px",
                      background: "#e2e8f0",
                      color: "#4a5568",
                      border: "none",
                      borderRadius: "8px",
                      cursor: "pointer",
                      fontWeight: "500",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: "12px 24px",
                      background:
                        "linear-gradient(135deg, #38a169 0%, #2f855a 100%)",
                      color: "white",
                      border: "none",
                      borderRadius: "8px",
                      cursor: "pointer",
                      fontWeight: "600",
                    }}
                  >
                    Create User
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Users Table */}
          <div
            style={{
              overflowX: "auto",
              background: "#f7fafc",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#e2e8f0" }}>
                  <th
                    style={{
                      padding: "15px",
                      textAlign: "left",
                      color: "#4a5568",
                    }}
                  >
                    User
                  </th>
                  <th
                    style={{
                      padding: "15px",
                      textAlign: "left",
                      color: "#4a5568",
                    }}
                  >
                    Role
                  </th>
                  <th
                    style={{
                      padding: "15px",
                      textAlign: "left",
                      color: "#4a5568",
                    }}
                  >
                    Status
                  </th>
                  <th
                    style={{
                      padding: "15px",
                      textAlign: "left",
                      color: "#4a5568",
                    }}
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    style={{ borderBottom: "1px solid #e2e8f0" }}
                  >
                    <td style={{ padding: "15px" }}>
                      <div>
                        <div style={{ fontWeight: "600", color: "#2d3748" }}>
                          {user.firstName} {user.lastName}
                        </div>
                        <div style={{ fontSize: "14px", color: "#718096" }}>
                          {user.email}
                        </div>
                        <div
                          style={{
                            fontSize: "12px",
                            color: "#a0aec0",
                            marginTop: "4px",
                          }}
                        >
                          Created:{" "}
                          {user.createdAt?.toDate?.().toLocaleDateString() ||
                            "N/A"}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "15px" }}>
                      <select
                        value={user.role}
                        onChange={(e) =>
                          updateUserRole(user.id, e.target.value)
                        }
                        style={{
                          padding: "8px 12px",
                          border: "2px solid #e2e8f0",
                          borderRadius: "6px",
                          fontSize: "14px",
                          background: "white",
                          color:
                            user.role === "admin"
                              ? "#9f7aea"
                              : user.role === "clinician"
                              ? "#d69e2e"
                              : "#4299e1",
                          fontWeight: "500",
                          cursor: "pointer",
                        }}
                      >
                        <option value="patient">Patient</option>
                        <option value="clinician">Clinician</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td style={{ padding: "15px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <div
                          style={{
                            display: "inline-block",
                            padding: "6px 12px",
                            background:
                              user.status === "active" ? "#c6f6d5" : "#fed7d7",
                            color:
                              user.status === "active" ? "#22543d" : "#742a2a",
                            borderRadius: "20px",
                            fontSize: "12px",
                            fontWeight: "600",
                          }}
                        >
                          {user.status || "active"}
                        </div>
                        <button
                          onClick={() => toggleUserStatus(user.id, user.status)}
                          style={{
                            padding: "6px 12px",
                            background:
                              user.status === "active" ? "#fed7d7" : "#c6f6d5",
                            color:
                              user.status === "active" ? "#742a2a" : "#22543d",
                            border: "none",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "12px",
                            fontWeight: "500",
                          }}
                        >
                          {user.status === "active" ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: "15px" }}>
                      <div style={{ display: "flex", gap: "10px" }}>
                        <button
                          onClick={() => deleteUser(user.id, user.email)}
                          style={{
                            padding: "8px 16px",
                            background: "#fed7d7",
                            color: "#c53030",
                            border: "none",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "14px",
                            fontWeight: "500",
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* System Configuration Section */}
      {activeSection === "system" && (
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
            }}
          >
            System Configuration
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "25px",
            }}
          >
            <ConfigCard
              title="Alert Settings"
              description="Configure pressure thresholds and notification rules"
              icon="🔔"
              action={() => alert("Alert settings would open here")}
            />

            <ConfigCard
              title="Data Retention"
              description="Manage data storage policies and backup schedules"
              icon="💾"
              action={() => alert("Data retention settings would open here")}
            />

            <ConfigCard
              title="API Access"
              description="Manage third-party integrations and API keys"
              icon="🔑"
              action={() => alert("API management would open here")}
            />

            <ConfigCard
              title="System Logs"
              description="View system activity and error logs"
              icon="📋"
              action={() => alert("Log viewer would open here")}
            />
          </div>
        </div>
      )}

      {/* System Monitoring Section */}
      {activeSection === "monitoring" && (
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
            System Monitoring
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "25px",
              marginBottom: "30px",
            }}
          >
            <MonitoringCard
              title="Database Health"
              status="healthy"
              value="98%"
              icon="🗄️"
              description="Firestore performance and connectivity"
            />

            <MonitoringCard
              title="Server Uptime"
              status="excellent"
              value="99.9%"
              icon="🖥️"
              description="System availability over last 30 days"
            />

            <MonitoringCard
              title="Data Processing"
              status="optimal"
              value="< 100ms"
              icon="⚡"
              description="Average processing latency"
            />
          </div>

          {/* System Actions */}
          <div
            style={{
              background: "#f7fafc",
              padding: "25px",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
            }}
          >
            <h4
              style={{
                color: "#2d3748",
                marginBottom: "20px",
                fontSize: "18px",
                fontWeight: "600",
              }}
            >
              System Actions
            </h4>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                gap: "20px",
              }}
            >
              <ActionCard
                title="Export System Data"
                description="Download comprehensive system data backup"
                icon="📥"
                action={exportSystemData}
                actionText="Export Data"
                color="#4299e1"
              />

              <ActionCard
                title="Clear Test Data"
                description="Remove all test and demo data from system"
                icon="🧹"
                action={clearTestData}
                actionText="Clear Data"
                color="#e53e3e"
                warning={true}
              />

              <ActionCard
                title="Run Diagnostics"
                description="Perform system health check and diagnostics"
                icon="🔍"
                action={() => alert("Diagnostics would run here")}
                actionText="Run Diagnostics"
                color="#d69e2e"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, icon, color }) => (
  <div
    style={{
      background: "white",
      padding: "25px",
      borderRadius: "16px",
      boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
      borderTop: `4px solid ${color}`,
      textAlign: "center",
    }}
  >
    <div style={{ fontSize: "32px", marginBottom: "10px", color }}>{icon}</div>
    <div
      style={{
        fontSize: "36px",
        fontWeight: "700",
        color: "#2d3748",
        marginBottom: "5px",
      }}
    >
      {value}
    </div>
    <div style={{ fontSize: "14px", color: "#718096" }}>{title}</div>
  </div>
);

const ConfigCard = ({ title, description, icon, action }) => (
  <button
    onClick={action}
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
    <div style={{ fontSize: "32px", marginBottom: "15px", color: "#4a5568" }}>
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

const MonitoringCard = ({ title, status, value, icon, description }) => {
  const statusColors = {
    healthy: { bg: "#c6f6d5", text: "#22543d", icon: "✅" },
    excellent: { bg: "#c6f6d5", text: "#22543d", icon: "⭐" },
    optimal: { bg: "#c6f6d5", text: "#22543d", icon: "⚡" },
    warning: { bg: "#feebc8", text: "#744210", icon: "⚠️" },
    critical: { bg: "#fed7d7", text: "#742a2a", icon: "❌" },
  };

  const colors = statusColors[status] || statusColors.healthy;

  return (
    <div
      style={{
        padding: "25px",
        background: colors.bg,
        borderRadius: "12px",
        border: `2px solid ${colors.text}20`,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <div style={{ fontSize: "32px", color: colors.text }}>{icon}</div>
        <div
          style={{
            background: colors.text,
            color: "white",
            padding: "4px 12px",
            borderRadius: "20px",
            fontSize: "12px",
            fontWeight: "600",
          }}
        >
          {status.toUpperCase()}
        </div>
      </div>

      <div
        style={{
          fontSize: "28px",
          fontWeight: "700",
          color: colors.text,
          margin: "15px 0 10px 0",
        }}
      >
        {value}
      </div>

      <div
        style={{
          fontWeight: "600",
          color: colors.text,
          marginBottom: "8px",
          fontSize: "18px",
        }}
      >
        {title}
      </div>

      <div
        style={{
          fontSize: "14px",
          color: colors.text,
          opacity: 0.8,
          lineHeight: 1.5,
        }}
      >
        {description}
      </div>
    </div>
  );
};

const ActionCard = ({
  title,
  description,
  icon,
  action,
  actionText,
  color,
  warning,
}) => (
  <div
    style={{
      padding: "25px",
      background: warning ? "#fff5f5" : "white",
      borderRadius: "12px",
      border: `2px solid ${warning ? "#fed7d7" : "#e2e8f0"}`,
      textAlign: "center",
    }}
  >
    <div
      style={{
        fontSize: "32px",
        marginBottom: "15px",
        color: color,
      }}
    >
      {icon}
    </div>

    <div
      style={{
        fontWeight: "600",
        color: "#2d3748",
        marginBottom: "10px",
        fontSize: "18px",
      }}
    >
      {title}
    </div>

    <div
      style={{
        fontSize: "14px",
        color: "#718096",
        marginBottom: "20px",
        lineHeight: 1.5,
      }}
    >
      {description}
    </div>

    <button
      onClick={action}
      style={{
        padding: "12px 24px",
        background: color,
        color: "white",
        border: "none",
        borderRadius: "8px",
        cursor: "pointer",
        fontWeight: "600",
        fontSize: "14px",
        width: "100%",
      }}
    >
      {actionText}
    </button>
  </div>
);

export default AdminDashboard;
