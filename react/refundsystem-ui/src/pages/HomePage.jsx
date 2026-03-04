import { Link } from "react-router-dom";

export default function HomePage() {
  return (
    <div className="home-page">
      <div className="home-hero">
        <h1 className="home-title">Welcome</h1>
      </div>

      <div className="home-grid">
        <section className="card home-card">
          <div className="card-title">Citizen Portal</div>
          <div className="home-text">
            Lookup by National ID, view latest request, submit a new request, and see history.
          </div>

          <div style={{ marginTop: 18 }}>
            <Link className="btn btn-primary" to="/citizen">
              Enter Citizen
            </Link>
          </div>
        </section>

        <section className="card home-card">
          <div className="card-title">Clerk Portal</div>
          <div className="home-text">
            View pending requests, calculate eligibility, approve/reject and manage monthly budget.
          </div>

          <div style={{ marginTop: 18 }}>
            <Link className="btn btn-primary" to="/clerk">
              Enter Clerk
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}