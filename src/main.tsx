import React from "react";
import ReactDOM from "react-dom/client";
import { Activity, CreditCard, KeyRound, LayoutDashboard, Plus, RefreshCw, Send, ShieldCheck } from "lucide-react";
import "./styles.css";

interface Overview {
  tenants: Array<{ id: string; name: string; status: string; createdAt: string }>;
  wallets: Array<{ tenantId: string; balanceEur: number; currency: string }>;
  apiKeys: Array<{ id: string; tenantId: string; name: string; keyPrefix: string; environment: string; status: string; createdAt: string; lastUsedAt?: string }>;
  otpRequests: Array<{
    id: string;
    tenantId: string;
    environment: string;
    recipient: string;
    state: string;
    purpose?: string;
    attemptCount: number;
    priceCharged: number;
    verifiedAt?: string;
    createdAt: string;
  }>;
  stats: {
    totalTenants: number;
    activeTenants: number;
    suspendedTenants: number;
    assignedCredit: number;
    consumedCredit: number;
    sentToday: number;
  };
}

const api = async <T,>(path: string, init?: RequestInit, adminToken?: string): Promise<T> => {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(adminToken ? { "X-Admin-Token": adminToken } : {}),
      ...(init?.headers ?? {})
    }
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json() as Promise<T>;
};

function StatCard({ label, value, icon: Icon }: { label: string; value: string | number; icon: typeof Activity }) {
  return (
    <section className="stat-card">
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <Icon size={22} />
    </section>
  );
}

function App() {
  const [overview, setOverview] = React.useState<Overview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [tenantName, setTenantName] = React.useState("");
  const [credit, setCredit] = React.useState(10);
  const [generatedKey, setGeneratedKey] = React.useState("");
  const [adminToken, setAdminToken] = React.useState(() => localStorage.getItem("business_admin_token") ?? "");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setOverview(await api<Overview>("/api/admin/overview", undefined, adminToken));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore caricamento");
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const createTenant = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!tenantName.trim()) return;
    await api("/api/admin/tenants", {
      method: "POST",
      body: JSON.stringify({ name: tenantName, credit })
    }, adminToken);
    setTenantName("");
    setCredit(10);
    await load();
  };

  const createKey = async (tenantId: string) => {
    const result = await api<{ api_key: string }>(`/api/admin/tenants/${tenantId}/api-keys`, {
      method: "POST",
      body: JSON.stringify({ name: "Sandbox cliente", environment: "sandbox" })
    }, adminToken);
    setGeneratedKey(result.api_key);
    await load();
  };

  const walletFor = (tenantId: string) => overview?.wallets.find((wallet) => wallet.tenantId === tenantId);
  const keysFor = (tenantId: string) => overview?.apiKeys.filter((key) => key.tenantId === tenantId) ?? [];

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">business.unikai.it</p>
          <h1>Console API Openapi</h1>
        </div>
        <button className="icon-button" onClick={() => void load()} title="Aggiorna">
          <RefreshCw size={18} />
        </button>
      </header>

      <section className="admin-token-bar">
        <input
          type="password"
          value={adminToken}
          onChange={(event) => setAdminToken(event.target.value)}
          placeholder="Admin token"
        />
        <button
          type="button"
          onClick={() => {
            localStorage.setItem("business_admin_token", adminToken);
            void load();
          }}
        >
          Salva token
        </button>
      </section>

      {error ? <div className="alert">{error}</div> : null}
      {loading || !overview ? (
        <div className="loading">Caricamento dashboard...</div>
      ) : (
        <>
          <section className="stats-grid">
            <StatCard label="Tenant totali" value={overview.stats.totalTenants} icon={LayoutDashboard} />
            <StatCard label="Tenant attivi" value={overview.stats.activeTenants} icon={ShieldCheck} />
            <StatCard label="Credito assegnato" value={`EUR ${overview.stats.assignedCredit.toFixed(2)}`} icon={CreditCard} />
            <StatCard label="Invii oggi" value={overview.stats.sentToday} icon={Send} />
          </section>

          <section className="work-grid">
            <div className="panel">
              <div className="panel-heading">
                <h2>Tenant</h2>
                <span>{overview.tenants.length}</span>
              </div>
              <form className="inline-form" onSubmit={(event) => void createTenant(event)}>
                <input value={tenantName} onChange={(event) => setTenantName(event.target.value)} placeholder="Nome cliente" />
                <input type="number" min="0" step="0.01" value={credit} onChange={(event) => setCredit(Number(event.target.value))} />
                <button type="submit">
                  <Plus size={16} />
                  Crea
                </button>
              </form>
              <div className="tenant-list">
                {overview.tenants.map((tenant) => (
                  <article className="tenant-card" key={tenant.id}>
                    <div>
                      <h3>{tenant.name}</h3>
                      <p>{tenant.status} · credito EUR {(walletFor(tenant.id)?.balanceEur ?? 0).toFixed(2)}</p>
                    </div>
                    <button className="secondary-button" onClick={() => void createKey(tenant.id)}>
                      <KeyRound size={15} />
                      Nuova key
                    </button>
                    <div className="key-list">
                      {keysFor(tenant.id).map((key) => (
                        <span key={key.id}>
                          {key.name}: {key.keyPrefix} · {key.environment} · {key.status}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="panel-heading">
                <h2>API cliente</h2>
                <span>SMS OTP</span>
              </div>
              {generatedKey ? (
                <div className="secret-once">
                  <strong>API key generata</strong>
                  <code>{generatedKey}</code>
                </div>
              ) : (
                <p className="muted">Le API key vengono mostrate una sola volta quando le generi.</p>
              )}
              <div className="docs-list">
                <code>POST /api/v1/otp/send</code>
                <code>POST /api/v1/otp/verify</code>
                <code>GET /api/v1/otp/:request_id</code>
                <code>GET /api/v1/account/balance</code>
                <code>MCP Openapi: https://mcp.openapi.com/</code>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>Log OTP</h2>
              <span>{overview.otpRequests.length}</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Numero</th>
                    <th>Stato</th>
                    <th>Verificato</th>
                    <th>Purpose</th>
                    <th>Tentativi</th>
                    <th>Costo</th>
                    <th>Ambiente</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.otpRequests.map((otp) => (
                    <tr key={otp.id}>
                      <td>{new Date(otp.createdAt).toLocaleString("it-IT")}</td>
                      <td>{otp.recipient}</td>
                      <td><span className={`state ${otp.state}`}>{otp.state}</span></td>
                      <td>{otp.verifiedAt ? "Si" : "No"}</td>
                      <td>{otp.purpose ?? "-"}</td>
                      <td>{otp.attemptCount}</td>
                      <td>EUR {otp.priceCharged.toFixed(4)}</td>
                      <td>{otp.environment}</td>
                    </tr>
                  ))}
                  {overview.otpRequests.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="empty">Nessun OTP inviato.</td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
