import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";

function StatusPill({ status }) {
  const s = String(status ?? "").toLowerCase();
  const cls =
    s === "approved" ? "pill good" :
      s === "rejected" ? "pill bad" :
        "pill neutral";
  return <span className={cls}>{status}</span>;
}

function formatDate(value) {
  if (!value) return "-";

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return "-";
  if (d.getFullYear() <= 1901) return "-";

  return d.toLocaleString("he-IL");
}

export default function RequestDetailsPage() {
  const { requestId } = useParams();
  const navigate = useNavigate();
  const rid = Number(requestId);

  const [details, setDetails] = useState(null);
  const [preview, setPreview] = useState(null);
  const [approveAmount, setApproveAmount] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setError("");
    setPreview(null);

    api.get(`/api/clerk/requests/${rid}`)
      .then(res => setDetails(res.data))
      .catch(err => setError(err?.response?.data ?? "Failed to load details"));
  }, [rid]);

  const incomesGrouped = useMemo(() => {
    if (!details?.incomes) return {};
    return details.incomes.reduce((acc, i) => {
      acc[i.taxYear] ??= [];
      acc[i.taxYear].push(i);
      return acc;
    }, {});
  }, [details]);

  async function calcPreview() {
    setError("");
    setPreview(null);
    setBusy(true);
    try {
      const res = await api.post(`/api/clerk/requests/${rid}/calc-preview`);
      setPreview(res.data);
      if (res.data?.calculatedAmount != null) {
        setApproveAmount(String(res.data.calculatedAmount));
      }
    } catch (err) {
      setError(err?.response?.data ?? "Calc preview failed");
    } finally {
      setBusy(false);
    }
  }

  async function decide(decision) {
    setError("");
    setBusy(true);
    try {
      const body =
        decision === "Approve"
          ? { decision: "Approve", approveAmount: approveAmount === "" ? null : Number(approveAmount) }
          : { decision: "Reject" };

      await api.post(`/api/clerk/requests/${rid}/decide`, body);

      navigate("/clerk");

    } catch (err) {
      setError(err?.response?.data ?? "Decide failed");
    } finally {
      setBusy(false);
    }
  }
  if (!details) {
    return (
      <div className="card">
        <div className="card-title">Loading</div>
        {error ? (
          <div className="msg bad">{String(error)}</div>
        ) : (
          <div className="muted">Loading...</div>
        )}
      </div>
    );
  }
  const cr = details?.currentRequest ?? null;
  return (
    <div>
      <div className="h1">Request #{cr?.requestId}</div>

      {error && <div className="msg bad">{String(error)}</div>}

      <div className="split">
        <section className="card">
          <div className="card-title">Citizen</div>
          <div className="kv">
            <div className="k">Name</div><div className="v">{details.citizen?.fullName}</div>
            <div className="k">National ID</div><div className="v">{details.citizen?.nationalId}</div>
          </div>
        </section>

        <section className="card">
          <div className="card-title">Current Request</div>
          <div className="kv">
            <div className="k">Tax Year</div><div className="v">{cr?.taxYear}</div>
            <div className="k">Status</div><div className="v"><StatusPill status={cr?.status} /></div>
            <div className="k">Calculated</div><div className="v">{cr?.calculatedAmount ?? "-"}</div>
            <div className="k">Approved</div><div className="v">{cr?.approvedAmount ?? "-"}</div>
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-title">Income by Year</div>

        {Object.keys(incomesGrouped).length === 0 && <div className="muted">No income</div>}

        {Object.entries(incomesGrouped).map(([year, rows]) => (
          <div key={year} style={{ marginBottom: 12 }}>
            <div className="badge" style={{ display: "inline-block" }}>{year}</div>
            <div style={{ marginTop: 8 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => (
                    <tr key={idx}>
                      <td>{r.taxMonth}</td>
                      <td>{r.amount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <div className="card-title">Requests History</div>
        {(!details.requestsHistory || details.requestsHistory.length === 0) ? (
          <div className="muted">No history.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Tax Year</th>
                <th>Status</th>
                <th>Calculated</th>
                <th>Approved</th>
                <th>Created</th>
                <th>Decided</th>
              </tr>
            </thead>
            <tbody>
              {details.requestsHistory.map((r) => (
                <tr key={r.requestId}>
                  <td>{r.requestId}</td>
                  <td>{r.taxYear}</td>
                  <td><StatusPill status={r.status} /></td>
                  <td>{r.calculatedAmount ?? "-"}</td>
                  <td style={{ fontWeight: String(r.status).toLowerCase() === "approved" ? 900 : 600 }}>
                    {r.approvedAmount ?? "-"}
                  </td>
                  <td>{formatDate(r.createdAt)}</td>
                  <td>{formatDate(r.decidedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="card">
        <div className="card-title">Actions</div>

        <div className="row">
          <button className="btn btn-primary" onClick={calcPreview} disabled={busy}>
            {busy ? "Working..." : "Calculate Eligibility (Preview)"}
          </button>

          <button className="btn btn-danger" onClick={() => decide("Reject")} disabled={busy}>
            Reject
          </button>
        </div>

        {preview && (
          <div style={{ marginTop: 14 }}>
            <div className="split">
              <div>
                <div className="badge" style={{ display: "inline-block" }}>Preview</div>

                <div className="kv" style={{ marginTop: 12 }}>
                  <div className="k">Income Months Count</div>
                  <div className="v">{preview.incomeMonthsCount}</div>

                  <div className="k">Average Income</div>
                  <div className="v">{preview.avgIncome}</div>

                  <div className="k">Calculated Amount</div>
                  <div className="v">{preview.calculatedAmount}</div>

                  <div className="k">Budget Month</div>
                  <div className="v">{formatDate(preview.budgetMonth)}</div>

                  <div className="k">Budget Total</div>
                  <div className="v">{preview.budgetTotal}</div>

                  <div className="k">Budget Used</div>
                  <div className="v">{preview.budgetUsed}</div>

                  <div className="k">Budget Available</div>
                  <div className="v">{preview.budgetAvailable}</div>
                </div>
              </div>

              <div>
                <div className="badge" style={{ display: "inline-block" }}>Decision</div>

                <div style={{ marginTop: 10 }} className="field">
                  <div className="label">Approve amount</div>
                  <input
                    className="input"
                    value={approveAmount}
                    onChange={(e) => setApproveAmount(e.target.value)}
                    placeholder="e.g. 861.67"
                  />
                </div>

                <div className="row" style={{ marginTop: 12 }}>
                  <button className="btn btn-primary" onClick={() => decide("Approve")} disabled={busy}>
                    Approve
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}