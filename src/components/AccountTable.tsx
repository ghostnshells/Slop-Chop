import { useMemo, useState } from "react";
import { formatCount } from "../lib/format";
import type { AccountRow } from "../lib/lists";

type SortKey = "ai_flags" | "spam_flags" | "sampled" | "handle";
type FlagFilter = "all" | "ai" | "spam-only";

export function AccountTable({ accounts }: { accounts: AccountRow[] }) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("ai_flags");
  const [flagFilter, setFlagFilter] = useState<FlagFilter>("all");
  const [visible, setVisible] = useState(40);
  const needle = query.trim().toLowerCase().replace(/^@/, "");
  const rows = useMemo(() => {
    const filtered = accounts.filter((account) => {
      if (flagFilter === "ai" && !(account.aiFlags != null && account.aiFlags > 0)) return false;
      if (flagFilter === "spam-only" && account.aiFlags !== 0) return false;
      return !needle || account.handle.toLowerCase().includes(needle);
    });
    return filtered.slice().sort((a, b) => compare(a, b, sortKey));
  }, [accounts, needle, sortKey, flagFilter]);
  const shown = rows.slice(0, visible);
  const hasFollowers = accounts.some((account) => account.followers != null);
  const hasPosts = accounts.some((account) => account.lifetimePosts != null);

  return (
    <div className="explorer">
      <form className="filters" role="search" aria-label="Filter accounts" onSubmit={(event) => event.preventDefault()}>
        <div className="segmented" role="group" aria-label="Flag filter">
          <button
            type="button"
            aria-pressed={flagFilter === "all"}
            onClick={() => {
              setFlagFilter("all");
              setVisible(40);
            }}
          >
            All
          </button>
          <button
            type="button"
            aria-pressed={flagFilter === "ai"}
            onClick={() => {
              setFlagFilter("ai");
              setVisible(40);
            }}
          >
            AI-flagged
          </button>
          <button
            type="button"
            aria-pressed={flagFilter === "spam-only"}
            onClick={() => {
              setFlagFilter("spam-only");
              setVisible(40);
            }}
          >
            Spam-only
          </button>
        </div>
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
            <option value="spam_flags">Spam flags</option>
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
                <th scope="col">Feed id</th>
                <th scope="col">AI flags</th>
                <th scope="col">Spam flags</th>
                <th scope="col">Sampled</th>
                <th scope="col">AI peak</th>
                <th scope="col">Spam peak</th>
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
                  <td className="mono">{account.sourceId ?? "—"}</td>
                  <td className="num">{account.aiFlags == null ? "—" : formatCount(account.aiFlags)}</td>
                  <td className="num">{account.spamFlags == null ? "—" : formatCount(account.spamFlags)}</td>
                  <td className="num">{account.sampled == null ? "—" : formatCount(account.sampled)}</td>
                  <td className="num">{account.aiPeak == null ? "—" : account.aiPeak.toFixed(2)}</td>
                  <td className="num">{account.spamPeak == null ? "—" : account.spamPeak.toFixed(2)}</td>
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
  const value = (account: AccountRow) =>
    key === "ai_flags" ? account.aiFlags ?? -1 : key === "spam_flags" ? account.spamFlags ?? -1 : account.sampled ?? -1;
  const left = value(a);
  const right = value(b);
  return right - left || a.handle.localeCompare(b.handle);
}
