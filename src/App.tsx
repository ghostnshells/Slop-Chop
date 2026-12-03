import { useMemo } from "react";
import rawDefault from "../data/dataset.json";
import { formatAsOf, formatCount, formatDay } from "./lib/format";
import { etDate, listModel } from "./lib/lists";
import type { Dataset } from "./lib/types";
import { validateDataset } from "./schema/validate";
import { AccountTable } from "./components/AccountTable";
import { ListSizeChart } from "./components/ListSizeChart";

export function App({ raw = rawDefault }: { raw?: unknown }) {
  const parsed = useMemo(() => validateDataset(raw), [raw]);
  if (!parsed.ok || !parsed.value) {
    return (
      <main className="shell" id="content">
        <h1>Dataset failed validation</h1>
        <ul>
          {parsed.errors.map((error) => (
            <li key={`${error.path}:${error.message}`}>
              <code>{error.path}</code> {error.message}
            </li>
          ))}
        </ul>
      </main>
    );
  }
  return <Gallery dataset={parsed.value} raw={raw} />;
}

function Gallery({ dataset, raw }: { dataset: Dataset; raw: unknown }) {
  const model = useMemo(() => listModel(dataset), [dataset]);
  const namedCount = model.named?.member_count ?? 0;
  const latestCount = model.latest?.member_count ?? namedCount;
  const removals = model.changes.filter((change) => change.action === "removed");
  const top = model.accounts.filter((account) => account.removedAt == null).slice(0, 8);

  function download() {
    const blob = new Blob([JSON.stringify(raw, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dataset.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="header">
        <div className="shell header-inner">
          <a className="brand" href="#list">
            <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
              <rect x="4" y="16" width="6" height="12" fill="currentColor" />
              <rect x="13" y="8" width="6" height="20" fill="#8fd9cf" />
              <path d="M3 6 L29 18" stroke="#f3ecdf" strokeWidth="2" />
            </svg>
            <span className="brand-name">Slop-Chop</span>
          </a>
          <nav aria-label="Sections">
            <a href="#list">List</a>
            <a href="#size">Size</a>
            <a href="#changes">Changes</a>
            <a href="#accounts">Accounts</a>
            <a href="#method">Method</a>
          </nav>
        </div>
      </header>

      <main id="content" className="shell">
        <section className="hero" id="list" aria-labelledby="page-title">
          <div className="hero-head">
            <p className="kicker">Public AI-flagged list</p>
            <h1 id="page-title">
              <span className="hero-value">{formatCount(latestCount)}</span>
              <span className="hero-label">AI slop posters on the list</span>
            </h1>
            <p className="hero-sub">
              {model.latest
                ? `Latest reported size ${formatAsOf(model.latest.as_of)}`
                : "No list size yet"}
              {model.named ? (
                <>
                  {" · "}
                  <span className="tag tag-teal">
                    Named file {formatDay(etDate(model.named.as_of))} · {formatCount(namedCount)}
                  </span>
                </>
              ) : null}
            </p>
          </div>
          <div className="stats" aria-label="List counts" role="group">
            <article className="stat" aria-label="Accounts in the named file">
              <p className="stat-label">Named file</p>
              <p className="stat-value">{formatCount(namedCount)}</p>
              <p className="stat-detail">
                {model.named ? formatAsOf(model.named.as_of) : "—"}
              </p>
            </article>
            <article className="stat" aria-label="Latest reported list size">
              <p className="stat-label">Latest size</p>
              <p className="stat-value">{formatCount(latestCount)}</p>
              <p className="stat-detail">
                {model.latest ? formatAsOf(model.latest.as_of) : "—"}
              </p>
            </article>
            <article className="stat" aria-label="Named accounts who left the list">
              <p className="stat-label">Left the list</p>
              <p className="stat-value">{formatCount(removals.length)}</p>
              <p className="stat-detail">Named list changes only</p>
            </article>
            <article className="stat" aria-label="Spam-only accounts in the wider public file">
              <p className="stat-label">Spam-only</p>
              <p className="stat-value">
                {model.widerSpamOnly == null ? "—" : formatCount(model.widerSpamOnly)}
              </p>
              <p className="stat-detail">Not on this AI-flagged list</p>
            </article>
          </div>
        </section>

        <div className="split" id="size">
          <section className="panel" aria-labelledby="size-heading">
            <div className="panel-head">
              <h2 id="size-heading">Reported list size</h2>
              <p className="panel-note">Count only, except the named file</p>
            </div>
            <ListSizeChart days={model.days} />
          </section>
          <section className="panel" aria-labelledby="top-heading">
            <div className="panel-head">
              <h2 id="top-heading">Highest AI flags</h2>
            </div>
            <ol className="rank-chart">
              {top.map((account, index) => (
                <li key={account.handle} className="rank-row">
                  <span className="rank-n">{index + 1}</span>
                  <span className="rank-meta">
                    <span className="rank-name">@{account.handle}</span>
                    <span className="rank-track" aria-hidden="true">
                      <span
                        style={{
                          width: `${Math.max(4, ((account.aiFlags ?? 0) / (top[0]?.aiFlags || 1)) * 100)}%`,
                        }}
                      />
                    </span>
                  </span>
                  <span className="rank-value">{formatCount(account.aiFlags ?? 0)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <section className="panel" id="changes" aria-labelledby="changes-heading">
          <div className="panel-head">
            <h2 id="changes-heading">List changes</h2>
            <p className="panel-note">Named only when the file names them</p>
          </div>
          {model.changes.length === 0 ? (
            <p className="empty">No list changes are recorded.</p>
          ) : (
            <ul className="method">
              {model.changes.map((change) => (
                <li key={change.id}>
                  <time dateTime={change.as_of}>{formatAsOf(change.as_of)}</time>
                  {". "}
                  {change.notes}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" id="accounts" aria-labelledby="accounts-heading">
          <div className="panel-head">
            <h2 id="accounts-heading">Accounts in the named file</h2>
            <p className="panel-note">
              <a href={model.url}>Clankwall AI-flagged feed</a>
            </p>
          </div>
          <AccountTable accounts={model.accounts} />
        </section>

        <section id="method" aria-labelledby="method-heading">
          <details className="fold">
            <summary>
              <h2 id="method-heading">Methodology</h2>
            </summary>
            <ul className="method">
              <li>{model.description}</li>
              <li>
                The named file is the only snapshot that lists accounts. Later rows report a size
                without naming who changed, except the list changes above.
              </li>
              <li>
                First file means the earliest snapshot here that includes the handle. It is not the
                day the account was created.
              </li>
              <li>
                A removal is a list change. Spam-only accounts in the wider public file are not on
                this list.
              </li>
              <li>
                AI flags count sampled replies scoring above 0.60 that also have an AI-style note.
                They are signals, not proof.
              </li>
              <li>
                Follower and lifetime post counts are shown only when a public profile counter is
                stored. This named file does not include them. They are not measured AI slop volume.
              </li>
            </ul>
            <p className="dim">
              Dataset updated <time dateTime={dataset.updated_at}>{formatAsOf(dataset.updated_at)}</time>
              . {dataset.provenance.summary}
            </p>
          </details>
        </section>
      </main>

      <footer className="footer">
        <div className="shell footer-inner">
          <p>
            {formatCount(namedCount)} named · {formatCount(latestCount)} latest reported size · schema{" "}
            {dataset.schema_version}
          </p>
          <button type="button" className="btn" onClick={download}>
            Download dataset.json
          </button>
        </div>
      </footer>
    </>
  );
}
