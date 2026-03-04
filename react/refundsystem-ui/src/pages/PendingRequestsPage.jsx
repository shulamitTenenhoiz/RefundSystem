import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

export default function PendingRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    api.get("/api/clerk/requests/pending")
      .then(res => setRequests(res.data))
      .catch(err => setError(err?.response?.data ?? "Failed to load pending requests"));
  }, []);

  return (
    <div>
      <div className="h1">Pending Requests</div>

      {error && <div className="msg bad">{String(error)}</div>}

      {requests.length === 0 && !error && (
        <div className="card">
          <div className="card-title">Status</div>
          <div className="muted">No pending requests.</div>
        </div>
      )}

      {requests.map(r => (
        <div key={r.requestId} className="card">
          <div className="card-title">Request #{r.requestId}</div>

          <div className="kv">
            <div className="k">Name</div><div className="v">{r.fullName}</div>
            <div className="k">National ID</div><div className="v">{r.nationalId}</div>
            <div className="k">Tax Year</div><div className="v">{r.taxYear}</div>
          </div>

          <div style={{ marginTop: 12 }}>
            <Link className="btn btn-primary" to={`/requests/${r.requestId}`}>
              Open details
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}