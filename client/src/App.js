import React, { useState, useEffect } from "react";
import loadWeb3 from "./web3";
import getContract from "./SupplyChain";

// Role constants matching your Solidity enum
const ROLE_LABELS = { 0: "None", 1: "Manufacturer", 2: "Distributor", 3: "Retailer" };

// Icon helper for history timeline
function getStepIcon(status) {
  if (status === "Created") return "🏭";
  if (status === "Transferred") return "🚚";
  return "📦";
}

function App() {
  const [name, setName] = useState("");
  const [productId, setProductId] = useState("");
  const [address, setAddress] = useState("");
  const [history, setHistory] = useState([]);
  const [userRole, setUserRole] = useState(0);         // 0=None,1=Manufacturer,2=Distributor,3=Retailer
  const [account, setAccount] = useState("");
  const [approvalCount, setApprovalCount] = useState(null);
  const [txStatus, setTxStatus] = useState(null);      // { type: "success"|"error", message }
  const [loading, setLoading] = useState(false);

  // ─── On mount: connect wallet + fetch role ────────────────────────────────
  useEffect(() => {
    connectWallet();
  }, []);

  const connectWallet = async () => {
  try {
    if (!window.ethereum) { alert("Install MetaMask"); return; }
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    setAccount(accounts[0]);
    try {
      const contract = await getContract();
      const role = await contract.methods.roles(accounts[0]).call();
      setUserRole(Number(role));
    } catch (contractErr) {
      console.warn("Contract not ready:", contractErr.message);
    }
  } catch (e) {
    console.error("Wallet connection failed:", e);
  }
};

  // ─── Helpers ──────────────────────────────────────────────────────────────
  const notify = (type, message) => setTxStatus({ type, message });
  const clearNotif = () => setTxStatus(null);

  // ─── Create Product (Manufacturer only) ───────────────────────────────────
  const createProduct = async () => {
    try {
      setLoading(true); clearNotif();
      const web3 = await loadWeb3();
      const accounts = await web3.eth.getAccounts();
      const contract = await getContract();
      const receipt = await contract.methods.createProduct(name).send({ from: accounts[0] });
      notify("success", `Product created! Tx: ${receipt.transactionHash}`);
      setName("");
    } catch (e) {
      notify("error", e.message);
    } finally { setLoading(false); }
  };

  // ─── Approve Transfer ─────────────────────────────────────────────────────
const approveTransfer = async () => {
  try {
    setLoading(true); clearNotif();
    const web3 = await loadWeb3();
    const accounts = await web3.eth.getAccounts();
    const contract = await getContract();
    const receipt = await contract.methods.approveTransfer(productId).send({ from: accounts[0] });
    notify("success", `Approved from ${accounts[0].slice(0,8)}... Tx: ${receipt.transactionHash}`);
    await checkApprovals();
  } catch (e) {
    notify("error", e.message);
  } finally { setLoading(false); }
};

  // ─── Check Approvals ──────────────────────────────────────────────────────
  const checkApprovals = async () => {
    try {
      const contract = await getContract();
      const count = await contract.methods.getApprovalCount(productId).call();
      setApprovalCount(Number(count));
    } catch (e) {
      notify("error", e.message);
    }
  };
// ─── Transfer Product ─────────────────────────────────────────────────────
const transferProduct = async () => {
  try {
    alert("transferProduct called"); // ← add this as very first line
    setLoading(true); clearNotif();
    const web3 = await loadWeb3();
    const accounts = await web3.eth.getAccounts();
    const contract = await getContract();

    // ── DEBUG: check both conditions before sending ──
    const product = await contract.methods.products(productId).call();
    const approvalCount = await contract.methods.getApprovalCount(productId).call();

    console.log("Current account:", accounts[0]);
    console.log("Product owner:", product.owner);
    console.log("Owner match:", product.owner.toLowerCase() === accounts[0].toLowerCase());
    console.log("Approval count:", approvalCount);

    const receipt = await contract.methods
      .transferProduct(productId, address)
      .send({ from: accounts[0] });

    notify("success", `Transferred! Tx: ${receipt.transactionHash}`);
    setApprovalCount(null);
    await getHistory();
  } catch (e) {
    notify("error", e.message);
  } finally { setLoading(false); }
};

  // ─── Get History ──────────────────────────────────────────────────────────
  const getHistory = async () => {
  try {
    clearNotif();
    const contract = await getContract();
    console.log("Calling getHistory with productId:", productId); // ADD THIS
    const result = await contract.methods.getHistory(productId).call();
    console.log("Result:", result); // ADD THIS
    setHistory(result);
  } catch (e) {
    console.error("Full error:", e); // ADD THIS
    notify("error", e.message);
  }
};

  // ─── Assign Role (demo convenience) ──────────────────────────────────────
  const assignRole = async (role) => {
    try {
      setLoading(true); clearNotif();
      const web3 = await loadWeb3();
      const accounts = await web3.eth.getAccounts();
      const contract = await getContract();
      await contract.methods.assignRole(accounts[0], role).send({ from: accounts[0] });
      setUserRole(role);
      notify("success", `Role set to ${ROLE_LABELS[role]}`);
    } catch (e) {
      notify("error", e.message);
    } finally { setLoading(false); }
  };

  // ─── Styles ───────────────────────────────────────────────────────────────
  const styles = {
    app: { fontFamily: "sans-serif", maxWidth: 640, margin: "0 auto", padding: "24px 20px" },
    card: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: "20px 24px", marginBottom: 20 },
    label: { fontSize: 13, color: "#6b7280", marginBottom: 4, display: "block" },
    input: { width: "100%", padding: "9px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, boxSizing: "border-box", marginBottom: 10 },
    btn: { padding: "9px 18px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 14, fontWeight: 500, marginRight: 8 },
    btnPrimary: { background: "#4f46e5", color: "#fff" },
    btnSecondary: { background: "#f3f4f6", color: "#374151" },
    btnDisabled: { background: "#e5e7eb", color: "#9ca3af", cursor: "not-allowed" },
    badge: (color) => ({ display: "inline-block", padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 500, background: color === "green" ? "#d1fae5" : color === "yellow" ? "#fef3c7" : "#e0e7ff", color: color === "green" ? "#065f46" : color === "yellow" ? "#92400e" : "#3730a3" }),
    notif: (type) => ({ padding: "12px 16px", borderRadius: 8, marginBottom: 16, fontSize: 13, background: type === "success" ? "#f0fdf4" : "#fef2f2", color: type === "success" ? "#166534" : "#991b1b", border: `1px solid ${type === "success" ? "#bbf7d0" : "#fecaca"}`, wordBreak: "break-all" }),
    progressBar: { height: 8, background: "#e5e7eb", borderRadius: 8, overflow: "hidden", marginTop: 8 },
    progressFill: (pct) => ({ height: "100%", width: `${pct}%`, background: pct >= 100 ? "#10b981" : "#f59e0b", transition: "width 0.4s ease" }),
    // Timeline
    timeline: { listStyle: "none", padding: 0, margin: 0 },
    timelineItem: { display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 16 },
    timelineDot: (isLast) => ({ width: 32, height: 32, borderRadius: "50%", background: isLast ? "#4f46e5" : "#e0e7ff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0, marginTop: 2 }),
    timelineLine: { width: 2, background: "#e5e7eb", margin: "0 auto", height: 20 },
  };

  const REQUIRED_APPROVALS = 2;
  const approvalPct = approvalCount !== null ? Math.min((approvalCount / REQUIRED_APPROVALS) * 100, 100) : 0;
  const canTransfer = approvalCount !== null && approvalCount >= REQUIRED_APPROVALS;

  return (
    <div style={styles.app}>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 600 }}>Supply Chain DApp</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "#6b7280" }}>
          <span>{account ? `${account.slice(0, 8)}...${account.slice(-6)}` : "Not connected"}</span>
          <span style={styles.badge(userRole === 1 ? "indigo" : userRole === 2 ? "green" : "yellow")}>
            {ROLE_LABELS[userRole]}
          </span>
          {!account && (
            <button style={{ ...styles.btn, ...styles.btnPrimary, padding: "5px 12px" }} onClick={connectWallet}>
              Connect Wallet
            </button>
          )}
        </div>
      </div>

      {/* ── Notification banner ─────────────────────────────────────────── */}
      {txStatus && <div style={styles.notif(txStatus.type)}>{txStatus.message}</div>}

      {/* ── Demo: Assign Role (for testing only) ───────────────────────── */}
      <div style={styles.card}>
        <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 600 }}>Set Your Role (Demo)</h2>
        <p style={{ fontSize: 13, color: "#6b7280", marginTop: 0 }}>In production, an admin would call this. For lab demo:</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[1, 2, 3].map((r) => (
            <button key={r} style={{ ...styles.btn, ...(userRole === r ? styles.btnPrimary : styles.btnSecondary) }} onClick={() => assignRole(r)}>
              {ROLE_LABELS[r]}
            </button>
          ))}
        </div>
      </div>

      {/* ── Create Product (Manufacturer only) ─────────────────────────── */}
      {userRole === 1 && (
        <div style={styles.card}>
          <h2 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Add Product</h2>
          <label style={styles.label}>Product Name</label>
          <input style={styles.input} placeholder="e.g. Widget A" value={name} onChange={(e) => setName(e.target.value)} />
          <button style={{ ...styles.btn, ...styles.btnPrimary }} onClick={createProduct} disabled={loading}>
            {loading ? "Creating..." : "Create Product"}
          </button>
        </div>
      )}

      {/* ── Transfer Section (Owner: Manufacturer or Distributor) ───────── */}
      {(userRole === 1 || userRole === 2) && (
        <div style={styles.card}>
          <h2 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Transfer Product</h2>

          <label style={styles.label}>Product ID</label>
          <input style={styles.input} placeholder="e.g. 1" value={productId} onChange={(e) => setProductId(e.target.value)} />

          {/* Approval tracker */}
          <div style={{ background: "#f9fafb", borderRadius: 8, padding: "12px 14px", marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
              <span style={{ color: "#374151", fontWeight: 500 }}>Approvals needed to transfer</span>
              <span style={{ color: approvalCount >= REQUIRED_APPROVALS ? "#065f46" : "#92400e", fontWeight: 600 }}>
                {approvalCount !== null ? `${approvalCount} / ${REQUIRED_APPROVALS}` : "—"}
              </span>
            </div>
            {approvalCount !== null && (
              <div style={styles.progressBar}>
                <div style={styles.progressFill(approvalPct)} />
              </div>
            )}
            {approvalCount !== null && !canTransfer && (
              <p style={{ margin: "8px 0 0", fontSize: 12, color: "#d97706" }}>
                Waiting for {REQUIRED_APPROVALS - approvalCount} more approval{REQUIRED_APPROVALS - approvalCount !== 1 ? "s" : ""}.
              </p>
            )}
            {canTransfer && (
              <p style={{ margin: "8px 0 0", fontSize: 12, color: "#065f46" }}>Enough approvals — transfer is unlocked.</p>
            )}
            <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
              <button style={{ ...styles.btn, ...styles.btnSecondary, fontSize: 13 }} onClick={checkApprovals} disabled={!productId}>
                Check Approvals
              </button>
              <button style={{ ...styles.btn, ...styles.btnSecondary, fontSize: 13 }} onClick={approveTransfer} disabled={loading || !productId}>
                Approve
              </button>
            </div>
          </div>

          <label style={styles.label}>Receiver Address</label>
          <input style={styles.input} placeholder="0x..." value={address} onChange={(e) => setAddress(e.target.value)} />

          <button
            style={{ ...styles.btn, ...(canTransfer ? styles.btnPrimary : styles.btnDisabled) }}
            onClick={transferProduct}
            disabled={!canTransfer || loading}
          >
            {loading ? "Transferring..." : canTransfer ? "Transfer Product" : "Transfer Locked"}
          </button>
        </div>
      )}

      {/* ── Product History (all roles) ─────────────────────────────────── */}
      <div style={styles.card}>
        <h2 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Product History</h2>
        <label style={styles.label}>Product ID</label>
        <div style={{ display: "flex", gap: 8 }}>
          <input style={{ ...styles.input, marginBottom: 0, flex: 1 }} placeholder="e.g. 1" value={productId} onChange={(e) => setProductId(e.target.value)} />
          <button style={{ ...styles.btn, ...styles.btnPrimary, whiteSpace: "nowrap" }} onClick={getHistory}>
            Get History
          </button>
        </div>

        {history.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <ul style={styles.timeline}>
              {history.map((item, index) => {
                const isLast = index === history.length - 1;
                return (
                  <li key={index}>
                    <div style={styles.timelineItem}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                        <div style={styles.timelineDot(isLast)}>{getStepIcon(item)}</div>
                        {!isLast && <div style={styles.timelineLine} />}
                      </div>
                      <div style={{ paddingTop: 4 }}>
                        <p style={{ margin: 0, fontWeight: 500, fontSize: 14 }}>{item}</p>
                        <p style={{ margin: "2px 0 0", fontSize: 12, color: "#9ca3af" }}>Step {index + 1}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {history.length === 0 && (
          <p style={{ color: "#9ca3af", fontSize: 13, marginTop: 16 }}>No history yet. Enter a product ID and click Get History.</p>
        )}
      </div>

    </div>
  );
}

export default App;