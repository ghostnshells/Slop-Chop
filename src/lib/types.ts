export const SCHEMA_VERSION = "2.1.0" as const;
export const DATASET_ID = "slop-chop.public-lists" as const;
export const LIST_TIMEZONE = "America/New_York" as const;

export type SnapshotStatus = "complete" | "partial";
export type ChangeAction = "added" | "removed" | "count" | "updated";
export type ListSeries = "all" | "ai";
export type CollectionName = "lists" | "snapshots" | "changes" | "accounts";

export interface ListDefinition {
  id: string;
  name: string;
  url: string;
  description: string;
  flag_rule?: string | null;
  wider_flagged_total?: number | null;
  wider_spam_only?: number | null;
  wider_as_of?: string | null;
}

export interface ListSnapshot {
  id: string;
  list_id: string;
  series: ListSeries;
  as_of: string;
  status: SnapshotStatus;
  member_count: number;
  members_complete: boolean;
  handles: string[];
  source_snapshot?: string | null;
  provenance: string;
  notes: string;
}

export interface ListChange {
  id: string;
  list_id: string;
  series: ListSeries;
  as_of: string;
  action: ChangeAction;
  handle?: string | null;
  source_id?: string | null;
  member_count_after?: number | null;
  provenance: string;
  notes: string;
}

export interface Account {
  id: string;
  handle: string;
  source_id?: string | null;
  display_name?: string | null;
  followers?: number | null;
  following?: number | null;
  lifetime_posts?: number | null;
  ai_flags?: number | null;
  spam_flags?: number | null;
  sampled?: number | null;
  ai_peak?: number | null;
  spam_peak?: number | null;
}

export interface Revision {
  id: string;
  at: string;
  export_id: string;
  collection: CollectionName;
  record_id: string;
  op: "insert" | "replace";
  previous_hash: string | null;
  next_hash: string;
}

export interface AppliedExport {
  export_id: string;
  content_hash: string;
  applied_at: string;
}

export interface Dataset {
  schema_version: typeof SCHEMA_VERSION;
  dataset_id: typeof DATASET_ID;
  updated_at: string;
  compiler: { name: string; version: string };
  provenance: { summary: string; sources: string[] };
  timezone: typeof LIST_TIMEZONE;
  lists: ListDefinition[];
  snapshots: ListSnapshot[];
  changes: ListChange[];
  accounts: Account[];
  revisions: Revision[];
  applied_exports: AppliedExport[];
}

export interface InboxExport {
  schema_version: typeof SCHEMA_VERSION;
  export_id: string;
  exported_at: string;
  exported_by: string;
  source: string;
  provenance: string;
  list: ListDefinition;
  snapshots?: ListSnapshot[];
  changes?: ListChange[];
  accounts?: Account[];
}
