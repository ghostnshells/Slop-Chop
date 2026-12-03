import { useMemo, useState } from "react";
import { formatCount } from "../lib/format";
import type { AccountRow } from "../lib/lists";
import { Avatar } from "./Avatar";

type FlagFilter = "all" | "ai" | "spam-only";
type FrameId = "latest" | "since-nov-20" | "span" | "before";

const FRAMES: Array<{ id: FrameId; label: string; start: string; end: string }> = [
  { id: "latest", label: "Latest file", start: "2026-12-03T00:00:00.000Z", end: "2026-12-04T00:00:00.000Z" },
  { id: "since-nov-20", label: "Since Nov 20", start: "2026-11-20T00:00:00.000Z", end: "2026-12-04T00:00:00.000Z" },
  { id: "span", label: "Nov 8–Dec 3", start: "2026-11-08T00:00:00.000Z", end: "2026-12-04T00:00:00.000Z" },
  { id: "before", label: "Before Dec 3", start: "2026-11-08T00:00:00.000Z", end: "2026-12-03T00:00:00.000Z" },
];

const AVATAR_CAP = 36;

function logT(value: number, max: number): number {
  return Math.log10(Math.max(0, value) + 1) / Math.log10(Math.max(1, max) + 1);
}

function plotPct(value: number, max: number): number {
  return 8 + logT(value, max) * 84;
}

function separate(points: Array<{ handle: string; left: number; bottom: number }>) {
  const placed: Array<{ left: number; bottom: number }> = [];
  const spots = new Map<string, { left: number; bottom: number }>();
  for (const point of points) {
    let left = point.left;
    let bottom = point.bottom;
    for (let guard = 0; guard < 16; guard += 1) {
      const crowded = placed.some((other) => Math.hypot(other.left - left, other.bottom - bottom) < 4.4);
      if (!crowded) break;
      const angle = guard * 2.4;
      const radius = 4.6 + guard * 0.35;
      left = Math.min(96, Math.max(6, point.left + Math.cos(angle) * radius));
      bottom = Math.min(94, Math.max(8, point.bottom + Math.sin(angle) * radius));
    }
    placed.push({ left, bottom });
    spots.set(point.handle, { left, bottom });
  }
  return spots;
}

function inFrame(account: AccountRow, frame: (typeof FRAMES)[number]): boolean {
  if (!account.firstSeen || !account.lastSeen) return false;
  return account.firstSeen <= frame.end && account.lastSeen >= frame.start;
}

function yValue(account: AccountRow, filter: FlagFilter): number {
  if (filter === "ai") return account.aiFlags ?? 0;
  return account.spamFlags ?? 0;
}

export function AvatarScatter({ accounts }: { accounts: AccountRow[] }) {
  const [frameId, setFrameId] = useState<FrameId>("latest");
  const [filter, setFilter] = useState<FlagFilter>("all");
  const [zoom, setZoom] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const frame = FRAMES.find((item) => item.id === frameId) ?? FRAMES[0];

  const filtered = useMemo(() => {
    return accounts.filter((account) => {
      if (!inFrame(account, frame)) return false;
      if (filter === "ai") return (account.aiFlags ?? 0) > 0;
      if (filter === "spam-only") return account.aiFlags === 0;
      return true;
    });
  }, [accounts, filter, frame]);

  const yName = filter === "ai" ? "AI flags" : "Spam flags";
  const maxXAll = Math.max(...filtered.map((account) => account.sampled ?? 0), 1);
  const maxYAll = Math.max(...filtered.map((account) => yValue(account, filter)), 1);
  const xMin = zoom === 0 ? 0 : maxXAll / 4 ** zoom;
  const yMin = zoom === 0 ? 0 : maxYAll / 4 ** zoom;
  const visible = filtered.filter(
    (account) => (account.sampled ?? 0) >= xMin && yValue(account, filter) >= yMin,
  );
  const maxX = Math.max(...visible.map((account) => account.sampled ?? 0), 1);
  const maxY = Math.max(...visible.map((account) => yValue(account, filter)), 1);
  const avatarAccounts = visible
    .slice()
    .sort((a, b) => yValue(b, filter) - yValue(a, filter) || a.handle.localeCompare(b.handle))
    .slice(0, AVATAR_CAP);
  const avatarHandles = new Set(avatarAccounts.map((account) => account.handle));
  const avatarSpots = separate(
    avatarAccounts.map((account) => ({
      handle: account.handle,
      left: plotPct(account.sampled ?? 0, maxX),
      bottom: plotPct(yValue(account, filter), maxY),
    })),
  );

  const clusters = new Map<string, { count: number; left: number; bottom: number }>();
  if (visible.length > 180) {
    for (const account of visible) {
      if (avatarHandles.has(account.handle)) continue;
      const left = plotPct(account.sampled ?? 0, maxX);
      const bottom = plotPct(yValue(account, filter), maxY);
      const key = `${Math.floor(left / 8)}:${Math.floor(bottom / 10)}`;
      const prior = clusters.get(key);
      if (!prior) clusters.set(key, { count: 1, left, bottom });
      else {
        prior.count += 1;
        prior.left = (prior.left * (prior.count - 1) + left) / prior.count;
        prior.bottom = (prior.bottom * (prior.count - 1) + bottom) / prior.count;
      }
    }
  }

  const selectedAccount = visible.find((account) => account.handle === selected) ?? null;

  return (
    <div className="scatter-layout">
      <div>
        <div className="segmented" role="group" aria-label="Time frame">
          {FRAMES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={frameId === item.id}
              onClick={() => {
                setFrameId(item.id);
                setZoom(0);
                setSelected(null);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label="Chart flag filter">
          <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
            Show all
          </button>
          <button type="button" aria-pressed={filter === "ai"} onClick={() => setFilter("ai")}>
            Show AI-flagged
          </button>
          <button type="button" aria-pressed={filter === "spam-only"} onClick={() => setFilter("spam-only")}>
            Show spam-only
          </button>
        </div>
        <div className="segmented" role="group" aria-label="Chart zoom">
          <button type="button" onClick={() => setZoom(0)} aria-pressed={zoom === 0}>
            Full range
          </button>
          <button type="button" onClick={() => setZoom((value) => Math.min(2, value + 1))} disabled={zoom >= 2}>
            Zoom in
          </button>
          <button type="button" onClick={() => setZoom((value) => Math.max(0, value - 1))} disabled={zoom === 0}>
            Zoom out
          </button>
        </div>
        {filtered.length === 0 ? (
          <p className="empty">
            No accounts in this file were first or last seen in this time frame. The only named
            membership file is the Dec 3 read.
          </p>
        ) : visible.length === 0 ? (
          <p className="empty">No accounts sit in this zoom range. Full range shows the whole file.</p>
        ) : (
          <div
            className="scatter-plot"
            role="img"
            aria-label={`Accounts placed by sampled replies and ${yName}. Pictures load for the highest ${yName.toLowerCase()} in view.`}
          >
            <span className="scatter-y" aria-hidden="true">
              {yName}
            </span>
            <div className="scatter-canvas">
              {visible.length > 180
                ? [...clusters.entries()].map(([key, cluster]) => (
                    <span
                      key={key}
                      className="scatter-cluster"
                      style={{ left: `${cluster.left}%`, bottom: `${cluster.bottom}%` }}
                      title={`${cluster.count} accounts`}
                    >
                      {cluster.count}
                    </span>
                  ))
                : visible
                    .filter((account) => !avatarHandles.has(account.handle))
                    .map((account) => (
                      <span
                        key={account.handle}
                        className="scatter-cluster"
                        style={{
                          left: `${plotPct(account.sampled ?? 0, maxX)}%`,
                          bottom: `${plotPct(yValue(account, filter), maxY)}%`,
                        }}
                      />
                    ))}
              {[...avatarHandles].map((handle) => {
                const account = visible.find((item) => item.handle === handle);
                const spot = avatarSpots.get(handle);
                if (!account || !spot) return null;
                const { left, bottom } = spot;
                return (
                  <button
                    key={handle}
                    type="button"
                    className="scatter-dot open"
                    style={{ left: `${left}%`, bottom: `${bottom}%`, width: 28, height: 28 }}
                    aria-pressed={selected === handle}
                    aria-label={`@${handle}, ${formatCount(account.sampled ?? 0)} sampled replies, ${formatCount(yValue(account, filter))} ${yName.toLowerCase()}`}
                    onClick={() => setSelected(handle)}
                  >
                    <Avatar handle={handle} displayName={account.displayName} size={28} decorative />
                  </button>
                );
              })}
            </div>
            <span className="scatter-x" aria-hidden="true">
              Sampled replies
            </span>
          </div>
        )}
        <p className="caption">
          Horizontal position is sampled replies. Vertical position is {yName.toLowerCase()}. These are
          counts from the public feed, not a lifetime post total. Accounts whose spam flags equal the
          sampled replies sit on the diagonal. Pictures that share a spot are shifted slightly so each
          can be selected. {visible.length > 180
            ? `Pictures are the ${AVATAR_CAP} highest in view. Other accounts are grouped.`
            : "Every account in view is plotted."}{" "}
          The time frame uses the first and last time each handle appears in a membership file.
        </p>
      </div>
      <article className="poster-card" aria-label="Selected account">
        {selectedAccount ? (
          <>
            <div className="poster-card-head">
              <Avatar handle={selectedAccount.handle} displayName={selectedAccount.displayName} size={64} />
              <div>
                <p className="poster-card-name">@{selectedAccount.handle}</p>
                <a href={`https://x.com/${selectedAccount.handle}`} rel="noreferrer">
                  @{selectedAccount.handle}
                </a>
              </div>
            </div>
            <dl className="card-facts">
              <div>
                <dt>Sampled</dt>
                <dd>{formatCount(selectedAccount.sampled ?? 0)}</dd>
              </div>
              <div>
                <dt>{yName}</dt>
                <dd>{formatCount(yValue(selectedAccount, filter))}</dd>
              </div>
              <div>
                <dt>AI flags</dt>
                <dd>{formatCount(selectedAccount.aiFlags ?? 0)}</dd>
              </div>
              <div>
                <dt>Spam flags</dt>
                <dd>{formatCount(selectedAccount.spamFlags ?? 0)}</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="dim">Select a picture to read its sampled-reply counts.</p>
        )}
      </article>
    </div>
  );
}
