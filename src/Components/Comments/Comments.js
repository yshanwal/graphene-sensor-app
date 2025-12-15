import React, { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  orderBy,
  doc,
  updateDoc,
  deleteDoc,
  Timestamp,
} from "firebase/firestore";
import { db } from "../../services/firebase";

const Comments = ({ user }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [filter, setFilter] = useState("all"); // all, unread, flagged

  useEffect(() => {
    if (!user) return;

    let q;
    if (user.role === "clinician") {
      // Clinicians see comments from their assigned patients
      q = query(
        collection(db, "clinical_messages"),
        where("to", "==", user.email),
        orderBy("timestamp", "desc")
      );
    } else {
      // Patients see their own comments and clinician replies
      q = query(
        collection(db, "clinical_messages"),
        where("to", "==", user.email),
        orderBy("timestamp", "desc")
      );
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const commentsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        docRef: doc.ref,
      }));
      setComments(commentsData);
    });

    return unsubscribe;
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;

    setLoading(true);
    try {
      await addDoc(collection(db, "clinical_messages"), {
        text: newComment,
        from: user.email,
        to: user.role === "patient" ? "clinician@test.com" : user.email, // In production, get assigned clinician
        timestamp: Timestamp.now(),
        type: user.role === "patient" ? "patient_question" : "clinician_advice",
        read: false,
        priority: "normal",
        attachments: [],
      });
      setNewComment("");
      alert("Message sent successfully!");
    } catch (error) {
      console.error("Error adding comment:", error);
      alert("Error sending message: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async (parentComment) => {
    if (!replyText.trim()) return;

    try {
      await addDoc(collection(db, "clinical_messages"), {
        text: replyText,
        from: user.email,
        to:
          parentComment.from === user.email
            ? parentComment.to
            : parentComment.from,
        timestamp: Timestamp.now(),
        type: "reply",
        parentId: parentComment.id,
        read: false,
        priority: "normal",
        inReplyTo: parentComment.text.substring(0, 50) + "...",
      });

      // Mark parent as read
      await updateDoc(parentComment.docRef, {
        read: true,
      });

      setReplyText("");
      setReplyingTo(null);
      alert("Reply sent successfully!");
    } catch (error) {
      console.error("Error sending reply:", error);
      alert("Error sending reply: " + error.message);
    }
  };

  const markAsRead = async (comment) => {
    try {
      await updateDoc(comment.docRef, {
        read: true,
      });
    } catch (error) {
      console.error("Error marking as read:", error);
    }
  };

  const deleteComment = async (commentId) => {
    if (!window.confirm("Are you sure you want to delete this message?")) {
      return;
    }

    try {
      await deleteDoc(doc(db, "clinical_messages", commentId));
      alert("Message deleted successfully");
    } catch (error) {
      console.error("Error deleting comment:", error);
      alert("Error deleting message: " + error.message);
    }
  };

  const flagComment = async (comment) => {
    try {
      await updateDoc(comment.docRef, {
        flagged: !comment.flagged,
        flaggedAt: comment.flagged ? null : Timestamp.now(),
        flaggedBy: comment.flagged ? null : user.email,
      });
      alert(
        comment.flagged ? "Message unflagged" : "Message flagged for review"
      );
    } catch (error) {
      console.error("Error flagging comment:", error);
      alert("Error flagging message: " + error.message);
    }
  };

  const filteredComments = comments.filter((comment) => {
    if (filter === "unread") return !comment.read;
    if (filter === "flagged") return comment.flagged;
    return true;
  });

  const unreadCount = comments.filter((c) => !c.read).length;

  return (
    <div
      style={{
        background: "white",
        padding: "30px",
        borderRadius: "16px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
      }}
    >
      <h3>Clinical Communication</h3>
      <p style={{ color: "#718096", fontSize: "14px", marginBottom: "25px" }}>
        Communicate with your{" "}
        {user?.role === "patient" ? "clinician" : "patients"} about pressure
        monitoring and concerns
      </p>

      {/* Stats and Filters */}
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
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <div
            style={{
              background: unreadCount > 0 ? "#fed7d7" : "#c6f6d5",
              color: unreadCount > 0 ? "#742a2a" : "#22543d",
              padding: "6px 12px",
              borderRadius: "20px",
              fontSize: "14px",
              fontWeight: "600",
            }}
          >
            {unreadCount} Unread Message{unreadCount !== 1 ? "s" : ""}
          </div>

          <div
            style={{
              background: "#f7fafc",
              padding: "6px",
              borderRadius: "10px",
              display: "flex",
              gap: "5px",
            }}
          >
            <button
              onClick={() => setFilter("all")}
              style={{
                padding: "6px 12px",
                background: filter === "all" ? "#4299e1" : "transparent",
                color: filter === "all" ? "white" : "#4a5568",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: "500",
              }}
            >
              All
            </button>
            <button
              onClick={() => setFilter("unread")}
              style={{
                padding: "6px 12px",
                background: filter === "unread" ? "#4299e1" : "transparent",
                color: filter === "unread" ? "white" : "#4a5568",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: "500",
              }}
            >
              Unread
            </button>
            <button
              onClick={() => setFilter("flagged")}
              style={{
                padding: "6px 12px",
                background: filter === "flagged" ? "#4299e1" : "transparent",
                color: filter === "flagged" ? "white" : "#4a5568",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: "500",
              }}
            >
              Flagged
            </button>
          </div>
        </div>

        <div style={{ fontSize: "14px", color: "#718096" }}>
          {filteredComments.length} of {comments.length} messages
        </div>
      </div>

      {/* New Message Form */}
      <form onSubmit={handleSubmit} style={{ marginBottom: "30px" }}>
        <div
          style={{
            background: "#f7fafc",
            padding: "25px",
            borderRadius: "12px",
            border: "2px solid #e2e8f0",
          }}
        >
          <h4
            style={{
              margin: "0 0 15px 0",
              color: "#2d3748",
              fontSize: "16px",
              fontWeight: "600",
            }}
          >
            New Message
          </h4>

          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder={
              user?.role === "patient"
                ? "Describe your pressure concern or ask a question..."
                : "Provide clinical advice or ask for more information..."
            }
            style={{
              width: "100%",
              padding: "15px",
              border: "2px solid #e2e8f0",
              borderRadius: "8px",
              fontSize: "14px",
              minHeight: "100px",
              resize: "vertical",
              marginBottom: "15px",
              fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
            }}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div style={{ fontSize: "12px", color: "#a0aec0" }}>
              Message will be sent to your{" "}
              {user?.role === "patient" ? "assigned clinician" : "patient"}
            </div>

            <button
              type="submit"
              disabled={loading || !newComment.trim()}
              style={{
                padding: "12px 24px",
                background: loading
                  ? "#a0aec0"
                  : "linear-gradient(135deg, #4299e1 0%, #3182ce 100%)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: loading ? "not-allowed" : "pointer",
                fontWeight: "600",
                fontSize: "14px",
              }}
            >
              {loading ? "Sending..." : "Send Message"}
            </button>
          </div>
        </div>
      </form>

      {/* Messages List */}
      <div>
        <h4
          style={{
            margin: "0 0 20px 0",
            color: "#2d3748",
            fontSize: "18px",
            fontWeight: "600",
          }}
        >
          Message History
        </h4>

        {filteredComments.length === 0 ? (
          <div
            style={{
              padding: "50px 20px",
              textAlign: "center",
              background: "#f7fafc",
              borderRadius: "12px",
              border: "2px dashed #e2e8f0",
            }}
          >
            <div
              style={{ fontSize: "48px", marginBottom: "20px", opacity: 0.5 }}
            >
              💬
            </div>
            <h5 style={{ color: "#4a5568", marginBottom: "10px" }}>
              No messages found
            </h5>
            <p style={{ color: "#718096", fontSize: "14px" }}>
              {filter !== "all"
                ? `No ${filter} messages. Try changing the filter.`
                : "Start a conversation by sending your first message."}
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "15px" }}>
            {filteredComments.map((comment) => (
              <div
                key={comment.id}
                style={{
                  padding: "20px",
                  background: comment.read ? "#f7fafc" : "#edf2f7",
                  borderRadius: "12px",
                  border: `2px solid ${comment.read ? "#e2e8f0" : "#c3dafe"}`,
                  position: "relative",
                  transition: "all 0.3s",
                }}
                onMouseEnter={() => {
                  if (!comment.read) {
                    markAsRead(comment);
                  }
                }}
              >
                {/* Message Header */}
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
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        marginBottom: "8px",
                      }}
                    >
                      <div
                        style={{
                          width: "32px",
                          height: "32px",
                          borderRadius: "50%",
                          background:
                            comment.from === user.email ? "#4299e1" : "#38a169",
                          color: "white",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: "600",
                          fontSize: "14px",
                        }}
                      >
                        {comment.from === user.email
                          ? "You"
                          : comment.from.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: "600", color: "#2d3748" }}>
                          {comment.from === user.email ? "You" : comment.from}
                        </div>
                        <div style={{ fontSize: "12px", color: "#718096" }}>
                          {comment.timestamp?.toDate?.().toLocaleString() ||
                            "Recent"}
                          {comment.type === "reply" && (
                            <span
                              style={{
                                marginLeft: "10px",
                                color: "#d69e2e",
                                fontWeight: "500",
                              }}
                            >
                              ↪️ Reply
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Message Priority */}
                    {comment.priority === "high" && (
                      <div
                        style={{
                          display: "inline-block",
                          background: "#fed7d7",
                          color: "#742a2a",
                          padding: "4px 8px",
                          borderRadius: "4px",
                          fontSize: "11px",
                          fontWeight: "600",
                          marginLeft: "42px",
                        }}
                      >
                        ⚠️ HIGH PRIORITY
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: "8px" }}>
                    {!comment.read && (
                      <span
                        style={{
                          background: "#4299e1",
                          color: "white",
                          padding: "4px 8px",
                          borderRadius: "12px",
                          fontSize: "11px",
                          fontWeight: "600",
                        }}
                      >
                        NEW
                      </span>
                    )}

                    {comment.flagged && (
                      <span
                        style={{
                          background: "#e53e3e",
                          color: "white",
                          padding: "4px 8px",
                          borderRadius: "12px",
                          fontSize: "11px",
                          fontWeight: "600",
                        }}
                      >
                        🚩 FLAGGED
                      </span>
                    )}
                  </div>
                </div>

                {/* Message Body */}
                <div
                  style={{
                    padding: "15px",
                    background: "white",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    marginBottom: "15px",
                  }}
                >
                  {comment.inReplyTo && (
                    <div
                      style={{
                        padding: "10px",
                        background: "#f7fafc",
                        borderLeft: "3px solid #d69e2e",
                        marginBottom: "15px",
                        fontSize: "13px",
                        color: "#718096",
                        fontStyle: "italic",
                      }}
                    >
                      <div
                        style={{
                          fontWeight: "500",
                          color: "#4a5568",
                          marginBottom: "4px",
                        }}
                      >
                        In reply to:
                      </div>
                      "{comment.inReplyTo}"
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: "14px",
                      color: "#2d3748",
                      lineHeight: 1.6,
                    }}
                  >
                    {comment.text}
                  </div>
                </div>

                {/* Message Actions */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: "15px",
                  }}
                >
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button
                      onClick={() =>
                        setReplyingTo(
                          replyingTo === comment.id ? null : comment.id
                        )
                      }
                      style={{
                        padding: "8px 16px",
                        background: "#e2e8f0",
                        color: "#4a5568",
                        border: "none",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: "500",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <span>↪️</span>
                      Reply
                    </button>

                    <button
                      onClick={() => flagComment(comment)}
                      style={{
                        padding: "8px 16px",
                        background: comment.flagged ? "#fed7d7" : "#feebc8",
                        color: comment.flagged ? "#742a2a" : "#744210",
                        border: "none",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: "500",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <span>{comment.flagged ? "✅" : "🚩"}</span>
                      {comment.flagged ? "Unflag" : "Flag"}
                    </button>
                  </div>

                  {comment.from === user.email && (
                    <button
                      onClick={() => deleteComment(comment.id)}
                      style={{
                        padding: "8px 16px",
                        background: "#fed7d7",
                        color: "#c53030",
                        border: "none",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: "500",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <span>🗑️</span>
                      Delete
                    </button>
                  )}
                </div>

                {/* Reply Form */}
                {replyingTo === comment.id && (
                  <div
                    style={{
                      marginTop: "15px",
                      padding: "15px",
                      background: "#e6fffa",
                      borderRadius: "8px",
                      border: "2px solid #81e6d9",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: "600",
                        color: "#234e52",
                        marginBottom: "10px",
                        fontSize: "14px",
                      }}
                    >
                      Reply to{" "}
                      {comment.from === user.email ? "yourself" : comment.from}:
                    </div>

                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type your reply here..."
                      style={{
                        width: "100%",
                        padding: "12px",
                        border: "2px solid #81e6d9",
                        borderRadius: "6px",
                        fontSize: "13px",
                        minHeight: "80px",
                        resize: "vertical",
                        marginBottom: "10px",
                        fontFamily:
                          "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
                      }}
                    />

                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        justifyContent: "flex-end",
                      }}
                    >
                      <button
                        onClick={() => {
                          setReplyingTo(null);
                          setReplyText("");
                        }}
                        style={{
                          padding: "8px 16px",
                          background: "#e2e8f0",
                          color: "#4a5568",
                          border: "none",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "13px",
                          fontWeight: "500",
                        }}
                      >
                        Cancel
                      </button>

                      <button
                        onClick={() => handleReply(comment)}
                        disabled={!replyText.trim()}
                        style={{
                          padding: "8px 16px",
                          background: !replyText.trim() ? "#a0aec0" : "#38a169",
                          color: "white",
                          border: "none",
                          borderRadius: "6px",
                          cursor: !replyText.trim() ? "not-allowed" : "pointer",
                          fontSize: "13px",
                          fontWeight: "500",
                        }}
                      >
                        Send Reply
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Message Templates for Clinicians */}
      {user?.role === "clinician" && (
        <div
          style={{
            marginTop: "30px",
            background: "#feebc8",
            padding: "20px",
            borderRadius: "12px",
            border: "2px solid #fbd38d",
          }}
        >
          <h4
            style={{
              color: "#744210",
              marginBottom: "15px",
              fontSize: "16px",
              fontWeight: "600",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <span>💡</span>
            Quick Message Templates
          </h4>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "15px",
            }}
          >
            <TemplateCard
              text="Please adjust your sitting position to reduce pressure."
              onClick={() =>
                setNewComment(
                  "Please adjust your sitting position to reduce pressure."
                )
              }
            />
            <TemplateCard
              text="Your pressure patterns look good today. Keep up the good work!"
              onClick={() =>
                setNewComment(
                  "Your pressure patterns look good today. Keep up the good work!"
                )
              }
            />
            <TemplateCard
              text="I've reviewed your pressure alerts. Let's discuss in our next appointment."
              onClick={() =>
                setNewComment(
                  "I've reviewed your pressure alerts. Let's discuss in our next appointment."
                )
              }
            />
            <TemplateCard
              text="Consider using additional cushioning for extended sitting periods."
              onClick={() =>
                setNewComment(
                  "Consider using additional cushioning for extended sitting periods."
                )
              }
            />
          </div>
        </div>
      )}
    </div>
  );
};

const TemplateCard = ({ text, onClick }) => (
  <button
    onClick={onClick}
    style={{
      padding: "15px",
      background: "white",
      border: "1px solid #fbd38d",
      borderRadius: "8px",
      cursor: "pointer",
      textAlign: "left",
      transition: "all 0.3s",
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.background = "#fefcbf";
      e.currentTarget.style.transform = "translateY(-2px)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.background = "white";
      e.currentTarget.style.transform = "translateY(0)";
    }}
  >
    <div style={{ fontSize: "13px", color: "#744210", lineHeight: 1.5 }}>
      "{text}"
    </div>
    <div
      style={{
        fontSize: "11px",
        color: "#d69e2e",
        marginTop: "8px",
        fontWeight: "500",
      }}
    >
      Click to use
    </div>
  </button>
);

export default Comments;
