import { useMemo, useState } from "react";
import { formatAsOf, formatCount } from "../lib/format";
import type { AccountRow } from "../lib/lists";

type SortKey = "ai_flags" | "sampled" | "handle";

export function AccountTable({ accounts }: { accounts: AccountRow[] }) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("ai_flags");
  const [visible, setVisible] = useState(40);
  const needle = query.trim().toLowerCase().replace(/^@/, "");
  const rows = useMemo(() => {
    const filtered = accounts.filter((account) => !needle || account.handle.toLowerCase().includes(needle));
    return filtered.slice().sort((a, b) => compare(a, b, sortKey));
  }, [accounts, needle, sortKey]);
  const shown = rows.slice(0, visible);
  const hasFollowers = accounts.some((account) => account.followers != null);
  const hasPosts = accounts.some((account) => account.lifetimePosts != null);

  return (
    <div className="explorer">
      <form className="filters" role="search" aria-label="Filter accounts" onSubmit={(event) => event.preventDefault()}>
        <label className="filter-search">
          <span className="filter-label">Username</span>
          <input
            type="search"
            value={query}
            placeholder="name without @"
            onChange={(event) => {
              setQuery(event.target.value);
              setVisible(40);
            }}
          />
        </label>
        <label>
          <span className="filter-label">Sort</span>
          <select
            value={sortKey}
            onChange={(event) => setSortKey(event.target.value as SortKey)}
          >
            <option value="ai_flags">AI flags</option>
            <option value="sampled">Sampled replies</option>
            <option value="handle">Username</option>
          </select>
        </label>
        <p className="filter-count">
          Showing {formatCount(shown.length)} of {formatCount(rows.length)}
        </p>
      </form>
      <p className="disclaimer">
        AI flags count sampled replies. They are signals, not proof. Follower and post counts appear
        only when a public profile counter is in the file.
      </p>
      {shown.length === 0 ? (
        <p className="empty">No accounts match this search.</p>
      ) : (
        <div className="table-window" tabIndex={0} aria-label="Account table, scrollable">
          <table className="poster-table">
            <caption className="sr-only">Accounts in the named list file</caption>
            <thead>
              <tr>
                <th scope="col">Username</th>
                <th scope="col">AI flags</th>
                <th scope="col">Sampled</th>
                <th scope="col">First file</th>
                <th scope="col">List</th>
                {hasPosts ? <th scope="col">Posts</th> : null}
                {hasFollowers ? <th scope="col">Followers</th> : null}
              </tr>
            </thead>
            <tbody>
              {shown.map((account) => (
                <tr key={account.handle}>
                  <th scope="row">
                    <a href={`https://x.com/${account.handle}`} rel="noreferrer">
                      @{account.handle}
                    </a>
                    {account.displayName ? <span className="poster-display">{account.displayName}</span> : null}
                  </th>
                  <td className="num">{account.aiFlags == null ? "—" : formatCount(account.aiFlags)}</td>
                  <td className="num">{account.sampled == null ? "—" : formatCount(account.sampled)}</td>
                  <td>{account.firstSeen ? formatAsOf(account.firstSeen) : "—"}</td>
                  <td>{account.removedAt ? `Left ${formatAsOf(account.removedAt)}` : "In the named file"}</td>
                  {hasPosts ? (
                    <td className="num">
                      {account.lifetimePosts == null ? "—" : formatCount(account.lifetimePosts)}
                    </td>
                  ) : null}
                  {hasFollowers ? (
                    <td className="num">{account.followers == null ? "—" : formatCount(account.followers)}</td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {shown.length < rows.length ? (
        <button type="button" className="btn" onClick={() => setVisible((count) => count + 40)}>
          Show more
        </button>
      ) : null}
    </div>
  );
}

function compare(a: AccountRow, b: AccountRow, key: SortKey): number {
  if (key === "handle") return a.handle.localeCompare(b.handle);
  const left = key === "ai_flags" ? a.aiFlags ?? -1 : a.sampled ?? -1;
  const right = key === "ai_flags" ? b.aiFlags ?? -1 : b.sampled ?? -1;
  return right - left || a.handle.localeCompare(b.handle);
}
