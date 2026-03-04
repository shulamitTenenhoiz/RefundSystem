import { useMemo, useState } from "react";
import { api } from "../api";

function pillTone(status) {
    const s = String(status ?? "").toLowerCase();
    if (s === "approved") return "good";
    if (s === "rejected") return "bad";
    return "neutral";
}

function StatusPill({ status }) {
    const tone = pillTone(status);
    return <span className={`pill ${tone}`}>{status}</span>;
}

function formatDate(value) {
    if (!value) return "-";

    const d = new Date(value);

    if (Number.isNaN(d.getTime())) return "-";
    if (d.getFullYear() <= 1901) return "-";

    return d.toLocaleString("he-IL");
}

export default function CitizenPage() {
    const [nationalId, setNationalId] = useState("123456789");
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);

    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const [showCreateForm, setShowCreateForm] = useState(false);
    const [fullName, setFullName] = useState("");
    const [taxYear, setTaxYear] = useState(new Date().getFullYear() - 1);
    const [createMsg, setCreateMsg] = useState("");
    const [showExistingIncomeForm, setShowExistingIncomeForm] = useState(false);
    const [monthlyIncomes, setMonthlyIncomes] = useState([
        { taxMonth: 1, amount: "" },
        { taxMonth: 2, amount: "" },
        { taxMonth: 3, amount: "" },
        { taxMonth: 4, amount: "" },
        { taxMonth: 5, amount: "" },
        { taxMonth: 6, amount: "" },
    ]);

    const [requestTaxYear, setRequestTaxYear] = useState(new Date().getFullYear() - 1);
    const [existingSubmitTaxYear, setExistingSubmitTaxYear] = useState(new Date().getFullYear() - 1);
    const [existingSubmitMsg, setExistingSubmitMsg] = useState("");
    const [existingMonthlyIncomes, setExistingMonthlyIncomes] = useState([
        { taxMonth: 1, amount: "" },
        { taxMonth: 2, amount: "" },
        { taxMonth: 3, amount: "" },
        { taxMonth: 4, amount: "" },
        { taxMonth: 5, amount: "" },
        { taxMonth: 6, amount: "" },
    ]);
    async function fetchCitizen() {
        const id = nationalId.trim();

        setError("");
        setNotice("");
        setCreateMsg("");
        setData(null);
        setExistingSubmitMsg("");
        setExistingSubmitTaxYear(new Date().getFullYear() - 1);
        setExistingMonthlyIncomes([
            { taxMonth: 1, amount: "" },
            { taxMonth: 2, amount: "" },
            { taxMonth: 3, amount: "" },
            { taxMonth: 4, amount: "" },
            { taxMonth: 5, amount: "" },
            { taxMonth: 6, amount: "" },
        ]);
        if (!id) {
            setError("Please enter National ID.");
            return;
        }

        if (!/^\d{9}$/.test(id)) {
            setError("National ID must be exactly 9 digits.");
            return;
        }

        setLoading(true);
        try {
            const res = await api.get(`/api/citizen/${encodeURIComponent(id)}`);
            setData(res.data);
            setNotice("Citizen loaded successfully.");
        } catch (err) {
            const status = err?.response?.status;

            if (status === 404) {
                setError("Citizen was not found. Please check the National ID and try again.");
                return;
            }

            const serverMsg = err?.response?.data;
            setError(typeof serverMsg === "string" ? serverMsg : "Request failed. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    function updateIncome(index, field, value) {
        setMonthlyIncomes((prev) =>
            prev.map((item, i) =>
                i === index ? { ...item, [field]: value } : item
            )
        );
    }

    function addIncomeRow() {
        setMonthlyIncomes((prev) => [
            ...prev,
            { taxMonth: "", amount: "" }
        ]);
    }
    function updateExistingIncome(index, field, value) {
        setExistingMonthlyIncomes((prev) =>
            prev.map((item, i) =>
                i === index ? { ...item, [field]: value } : item
            )
        );
    }

    function addExistingIncomeRow() {
        setExistingMonthlyIncomes((prev) => [
            ...prev,
            { taxMonth: "", amount: "" }
        ]);
    }
    async function createCitizenAndSubmit() {
        setError("");
        setNotice("");
        setCreateMsg("");
        setData(null);

        const id = nationalId.trim();

        if (!/^\d{9}$/.test(id)) {
            setError("National ID must be exactly 9 digits.");
            return;
        }

        if (!fullName.trim()) {
            setError("Full name is required.");
            return;
        }

        const y = Number(taxYear);
        if (!Number.isInteger(y) || y < 1900 || y > 2100) {
            setError("Invalid tax year.");
            return;
        }

        const validRows = monthlyIncomes.filter(
            (x) => String(x.taxMonth).trim() !== "" && String(x.amount).trim() !== ""
        );

        if (validRows.length < 6) {
            setError("Please enter at least 6 income rows.");
            return;
        }

        setLoading(true);
        try {
            await api.post("/api/citizen/register-and-submit", {
                nationalId: id,
                fullName: fullName.trim(),
                taxYear: y,
                monthlyIncomes: validRows.map((x) => ({
                    taxMonth: Number(x.taxMonth),
                    amount: Number(x.amount),
                })),
            });

            setCreateMsg("Citizen created and request submitted successfully ✅");

            const res = await api.get(`/api/citizen/${encodeURIComponent(id)}`);
            setData(res.data);
            setShowCreateForm(false);
        } catch (err) {
            setError(err?.response?.data ?? "Create citizen and submit request failed.");
        } finally {
            setLoading(false);
        }
    }

    async function createRequest() {
        const id = nationalId.trim();

        setError("");
        setNotice("");
        setCreateMsg("");

        if (!id) {
            setError("Please enter National ID.");
            return;
        }

        if (!/^\d{9}$/.test(id)) {
            setError("National ID must be exactly 9 digits.");
            return;
        }

        const y = Number(requestTaxYear);
        if (!Number.isInteger(y) || y < 1900 || y > 2100) {
            setError("Please enter a valid tax year.");
            return;
        }

        setLoading(true);
        try {
            await api.post("/api/citizen/requests", {
                nationalId: id,
                taxYear: y,
            });

            setNotice("New refund request was created successfully.");
            const res = await api.get(`/api/citizen/${encodeURIComponent(id)}`);
            setData(res.data);
        } catch (err) {
            const serverMsg = err?.response?.data;
            setError(typeof serverMsg === "string" ? serverMsg : "Create request failed.");
        } finally {
            setLoading(false);
        }
    }

    async function submitExistingCitizenRequestWithIncomes() {
        setError("");
        setNotice("");
        setCreateMsg("");
        setExistingSubmitMsg("");

        if (!data?.nationalId || !data?.fullName) {
            setError("Citizen data is missing. Please search for the citizen again.");
            return;
        }

        const y = Number(existingSubmitTaxYear);
        if (!Number.isInteger(y) || y < 1900 || y > 2100) {
            setError("Invalid tax year.");
            return;
        }

        const validRows = existingMonthlyIncomes.filter(
            (x) => String(x.taxMonth).trim() !== "" && String(x.amount).trim() !== ""
        );

        if (validRows.length < 6) {
            setError("Please enter at least 6 income rows.");
            return;
        }

        const duplicateMonths = validRows
            .map((x) => Number(x.taxMonth))
            .filter((m, _, arr) => arr.indexOf(m) !== arr.lastIndexOf(m));

        if (duplicateMonths.length > 0) {
            setError(`Duplicate months are not allowed: ${[...new Set(duplicateMonths)].join(", ")}`);
            return;
        }

        if (validRows.some((x) => Number(x.taxMonth) < 1 || Number(x.taxMonth) > 12)) {
            setError("TaxMonth must be between 1 and 12.");
            return;
        }

        if (validRows.some((x) => Number(x.amount) < 0)) {
            setError("Income amount cannot be negative.");
            return;
        }

        setLoading(true);
        try {
            await api.post("/api/citizen/register-and-submit", {
                nationalId: data.nationalId,
                fullName: data.fullName,
                taxYear: y,
                monthlyIncomes: validRows.map((x) => ({
                    taxMonth: Number(x.taxMonth),
                    amount: Number(x.amount),
                })),
            });

            setExistingSubmitMsg("New request with incomes was submitted successfully ✅");
            setShowExistingIncomeForm(false);
            const res = await api.get(`/api/citizen/${encodeURIComponent(data.nationalId)}`);
            setData(res.data);

            setExistingMonthlyIncomes([
                { taxMonth: 1, amount: "" },
                { taxMonth: 2, amount: "" },
                { taxMonth: 3, amount: "" },
                { taxMonth: 4, amount: "" },
                { taxMonth: 5, amount: "" },
                { taxMonth: 6, amount: "" },
            ]);
        } catch (err) {
            const serverMsg = err?.response?.data;
            setError(typeof serverMsg === "string" ? serverMsg : "Submit request with incomes failed.");
        } finally {
            setLoading(false);
        }
    }

    const latest = data?.latestRequest ?? null;

    const eligibility = useMemo(() => {
        if (!latest) {
            return {
                label: "No requests",
                text: "No requests submitted yet.",
                refund: null,
            };
        }

        const s = String(latest.status ?? "").toLowerCase();

        if (s === "approved") {
            const amount = Number(latest.approvedAmount ?? latest.calculatedAmount ?? 0);
            return {
                label: "Approved",
                text: "Eligible ✅ — Approved by clerk.",
                refund: amount,
            };
        }

        if (s === "rejected") {
            return {
                label: "Rejected",
                text: "Not eligible ❌ — Request was rejected.",
                refund: null,
            };
        }

        return {
            label: "Pending",
            text: "Pending ⏳ — Waiting for clerk decision.",
            refund: null,
        };
    }, [latest]);

    return (
        <div>
            <div className="h1">Citizen</div>

            <section className="card">
                <div className="card-title">Lookup</div>

                <div className="row row-align-end">
                    <div className="field">
                        <div className="label">National ID</div>
                        <input
                            className="input"
                            value={nationalId}
                            onChange={(e) => setNationalId(e.target.value.replace(/\s+/g, ""))}
                            placeholder="Enter 9-digit National ID (e.g. 123456789)"
                            inputMode="numeric"
                            onKeyDown={(e) => {
                                if (e.key === "Enter") fetchCitizen();
                            }}
                        />
                    </div>

                    <button className="btn btn-primary" onClick={fetchCitizen} disabled={loading}>
                        {loading ? "Loading..." : "Search"}
                    </button>

                    <button
                        className="btn"
                        onClick={() => {
                            setShowCreateForm((prev) => !prev);
                            setError("");
                            setNotice("");
                            setCreateMsg("");
                        }}
                        disabled={loading}
                    >
                        {showCreateForm ? "Close Create Form" : "Create New Citizen"}
                    </button>
                </div>

                {notice && <div className="msg good">{notice}</div>}
                {error && <div className="msg bad">{String(error)}</div>}

                {!data && !loading && !error && (
                    <div className="muted" style={{ marginTop: 10 }}>
                        Enter National ID and click Search.
                    </div>
                )}
            </section>

            {showCreateForm && (
                <section className="card" style={{ marginTop: 14 }}>
                    <div className="card-title">Create Citizen & Submit Request</div>

                    <div className="row">
                        <div className="field">
                            <div className="label">Full Name</div>
                            <input
                                className="input"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="Enter full name"
                            />
                        </div>

                        <div className="field">
                            <div className="label">Tax Year</div>
                            <input
                                className="input"
                                value={taxYear}
                                onChange={(e) => setTaxYear(e.target.value)}
                                placeholder="e.g. 2025"
                                inputMode="numeric"
                            />
                        </div>
                    </div>

                    <div style={{ marginTop: 14 }}>
                        <div className="label" style={{ marginBottom: 10 }}>Monthly Incomes</div>

                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Month</th>
                                    <th>Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {monthlyIncomes.map((row, index) => (
                                    <tr key={index}>
                                        <td>
                                            <input
                                                className="input"
                                                value={row.taxMonth}
                                                onChange={(e) => updateIncome(index, "taxMonth", e.target.value)}
                                                placeholder="1-12"
                                                inputMode="numeric"
                                            />
                                        </td>
                                        <td>
                                            <input
                                                className="input"
                                                value={row.amount}
                                                onChange={(e) => updateIncome(index, "amount", e.target.value)}
                                                placeholder="e.g. 6500"
                                                inputMode="decimal"
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className="row" style={{ marginTop: 12 }}>
                            <button className="btn" onClick={addIncomeRow} disabled={loading}>
                                Add Income Row
                            </button>

                            <button className="btn btn-primary" onClick={createCitizenAndSubmit} disabled={loading}>
                                {loading ? "Working..." : "Create Citizen & Submit Request"}
                            </button>
                        </div>

                        {createMsg && <div className="msg good">{createMsg}</div>}

                        <div className="muted" style={{ marginTop: 10 }}>
                            Enter at least 6 months of income for the selected tax year.
                        </div>
                    </div>
                </section>
            )}

            {data && (
                <>
                    <section className="card">
                        <div className="card-title">Citizen Details</div>

                        <div className="kv">
                            <div className="k">Name</div>
                            <div className="v">{data.fullName}</div>

                            <div className="k">National ID</div>
                            <div className="v">{data.nationalId}</div>
                        </div>
                    </section>

                    <section className="card">
                        <div className="card-title">Submit New Request</div>

                        <div className="row">
                            <div className="field">
                                <div className="label">Tax Year</div>
                                <input
                                    className="input"
                                    value={requestTaxYear}
                                    onChange={(e) => setRequestTaxYear(e.target.value)}
                                    placeholder="e.g. 2025"
                                    inputMode="numeric"
                                />
                            </div>

                            <button className="btn btn-primary" onClick={createRequest} disabled={loading}>
                                {loading ? "Working..." : "Submit Request"}
                            </button>
                        </div>

                        <div className="muted" style={{ marginTop: 10 }}>
                            A citizen can submit only one request per tax year.
                        </div>
                    </section>

                    <section className="card">
                        <div className="card-title">Submit New Request With Incomes</div>

                        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                            <div className="muted">
                                Add a request for a new tax year for the existing citizen.
                            </div>

                            <button
                                className="btn"
                                onClick={() => setShowExistingIncomeForm((prev) => !prev)}
                                disabled={loading}
                            >
                                {showExistingIncomeForm ? "Hide New Tax Year Form ▲" : "Add New Tax Year Request ▼"}
                            </button>
                        </div>

                        {showExistingIncomeForm && (
                            <div style={{ marginTop: 16 }}>
                                <div className="kv" style={{ marginBottom: 14 }}>
                                    <div className="k">Full Name</div>
                                    <div className="v">{data.fullName}</div>

                                    <div className="k">National ID</div>
                                    <div className="v">{data.nationalId}</div>
                                </div>

                                <div className="row">
                                    <div className="field">
                                        <div className="label">Tax Year</div>
                                        <input
                                            className="input"
                                            value={existingSubmitTaxYear}
                                            onChange={(e) => setExistingSubmitTaxYear(e.target.value)}
                                            placeholder="e.g. 2025"
                                            inputMode="numeric"
                                        />
                                    </div>
                                </div>

                                <div style={{ marginTop: 14 }}>
                                    <div className="label" style={{ marginBottom: 10 }}>Monthly Incomes</div>

                                    <table className="table">
                                        <thead>
                                            <tr>
                                                <th>Month</th>
                                                <th>Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {existingMonthlyIncomes.map((row, index) => (
                                                <tr key={index}>
                                                    <td>
                                                        <input
                                                            className="input"
                                                            value={row.taxMonth}
                                                            onChange={(e) => updateExistingIncome(index, "taxMonth", e.target.value)}
                                                            placeholder="1-12"
                                                            inputMode="numeric"
                                                        />
                                                    </td>
                                                    <td>
                                                        <input
                                                            className="input"
                                                            value={row.amount}
                                                            onChange={(e) => updateExistingIncome(index, "amount", e.target.value)}
                                                            placeholder="e.g. 6500"
                                                            inputMode="decimal"
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>

                                    <div className="row" style={{ marginTop: 12 }}>
                                        <button className="btn" onClick={addExistingIncomeRow} disabled={loading}>
                                            Add Income Row
                                        </button>

                                        <button
                                            className="btn btn-primary"
                                            onClick={submitExistingCitizenRequestWithIncomes}
                                            disabled={loading}
                                        >
                                            {loading ? "Working..." : "Submit Request With Incomes"}
                                        </button>
                                    </div>

                                    {existingSubmitMsg && <div className="msg good">{existingSubmitMsg}</div>}

                                    <div className="muted" style={{ marginTop: 10 }}>
                                        Submit a new request for a different tax year, together with at least 6 monthly incomes.
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>

                    <section className="card">
                        <div className="card-title">Eligibility</div>

                        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                            <StatusPill status={eligibility.label} />
                            <span className="muted">{eligibility.text}</span>
                        </div>

                        {eligibility.refund != null && (
                            <div style={{ marginTop: 14 }}>
                                <div className="badge" style={{ display: "inline-block" }}>Refund Amount</div>
                                <div style={{ marginTop: 8, fontSize: 28, fontWeight: 900, letterSpacing: -0.3 }}>
                                    ₪{eligibility.refund.toFixed(2)}
                                </div>
                                <div className="muted" style={{ marginTop: 4 }}>
                                    ApprovedAmount shown if exists, otherwise CalculatedAmount
                                </div>
                            </div>
                        )}
                    </section>

                    <section className="card">
                        <div className="card-title">Latest Request</div>

                        {!latest ? (
                            <div className="muted">No requests yet.</div>
                        ) : (
                            <div className="kv">
                                <div className="k">Request ID</div>
                                <div className="v">{latest.requestId}</div>

                                <div className="k">Tax Year</div>
                                <div className="v">{latest.taxYear}</div>

                                <div className="k">Status</div>
                                <div className="v"><StatusPill status={latest.status} /></div>

                                <div className="k">Calculated</div>
                                <div className="v">{latest.calculatedAmount ?? "-"}</div>

                                <div className="k">Approved</div>
                                <div className="v">{latest.approvedAmount ?? "-"}</div>

                                <div className="k">Created At</div>
                                <div className="v">{formatDate(latest.createdAt)}</div>

                                <div className="k">Decided At</div>
                                <div className="v">{formatDate(latest.decidedAt)}</div>
                            </div>
                        )}
                    </section>

                    <section className="card">
                        <div className="card-title">Requests History</div>

                        {(!data.history || data.history.length === 0) ? (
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
                                    {data.history.map((r) => {
                                        const st = String(r.status ?? "").toLowerCase();
                                        const strong = st === "approved";
                                        return (
                                            <tr key={r.requestId}>
                                                <td>{r.requestId}</td>
                                                <td>{r.taxYear}</td>
                                                <td><StatusPill status={r.status} /></td>
                                                <td>{r.calculatedAmount ?? "-"}</td>
                                                <td style={{ fontWeight: strong ? 900 : 600 }}>
                                                    {r.approvedAmount ?? "-"}
                                                </td>
                                                <td>{formatDate(r.createdAt)}</td>
                                                <td>{formatDate(r.decidedAt)}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}