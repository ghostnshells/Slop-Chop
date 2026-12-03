import Ajv, { type ErrorObject } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import schema from "../../data/schema/v2.schema.json";
import type { Account, Dataset, InboxExport, ListChange, ListSnapshot } from "../lib/types";

export interface SchemaIssue {
  path: string;
  message: string;
}

export interface CheckResult<T> {
  ok: boolean;
  value?: T;
  errors: SchemaIssue[];
}

const ajv = new Ajv({ allErrors: true, strict: true, allowUnionTypes: true });
addFormats(ajv);
ajv.addSchema(schema);

const datasetValidator = ajv.compile({
  $ref: "https://slop-chop.local/schema/v2.json#/$defs/dataset",
});
const inboxValidator = ajv.compile({
  $ref: "https://slop-chop.local/schema/v2.json#/$defs/inboxExport",
});

function issuesFromAjv(errors: ErrorObject[] | null | undefined): SchemaIssue[] {
  return (errors ?? []).map((error) => ({
    path: error.instancePath || "/",
    message: error.message ?? "invalid",
  }));
}

function duplicateIds(ids: string[], label: string): SchemaIssue[] {
  const seen = new Set<string>();
  const issues: SchemaIssue[] = [];
  for (const id of ids) {
    if (seen.has(id)) issues.push({ path: label, message: `duplicate id ${id}` });
    seen.add(id);
  }
  return issues;
}

function snapshotIssues(snapshot: ListSnapshot, accounts: Map<string, Account> | null): SchemaIssue[] {
  const issues: SchemaIssue[] = [];
  const handles = snapshot.handles.map((handle) => handle.toLowerCase());
  if (new Set(handles).size !== handles.length) {
    issues.push({ path: `/snapshots/${snapshot.id}/handles`, message: "duplicate handle" });
  }
  if (snapshot.members_complete) {
    if (handles.length !== snapshot.member_count) {
      issues.push({
        path: `/snapshots/${snapshot.id}/handles`,
        message: `members_complete requires ${snapshot.member_count} handles, found ${handles.length}`,
      });
    }
    if (accounts) {
      for (const handle of handles) {
        if (!accounts.has(handle)) {
          issues.push({
            path: `/snapshots/${snapshot.id}/handles`,
            message: `missing account record for ${handle}`,
          });
          break;
        }
      }
    }
  } else if (handles.length > 0) {
    issues.push({
      path: `/snapshots/${snapshot.id}/handles`,
      message: "a count-only snapshot must leave handles empty",
    });
  }
  return issues;
}

function changeIssues(change: ListChange): SchemaIssue[] {
  const issues: SchemaIssue[] = [];
  const named = change.action === "added" || change.action === "removed" || change.action === "updated";
  if (named && !change.handle) {
    issues.push({ path: `/changes/${change.id}`, message: `${change.action} requires a handle` });
  }
  if (change.action === "count" && change.handle) {
    issues.push({ path: `/changes/${change.id}`, message: "a count change does not name one account" });
  }
  return issues;
}

function accountIssues(account: Account): SchemaIssue[] {
  if (account.id !== `account:${account.handle.toLowerCase()}`) {
    return [{ path: `/accounts/${account.id}`, message: "id must be account: plus the lowercase handle" }];
  }
  return [];
}

export function validateDataset(raw: unknown): CheckResult<Dataset> {
  if (!datasetValidator(raw)) {
    return { ok: false, errors: issuesFromAjv(datasetValidator.errors) };
  }
  const dataset = raw as Dataset;
  const errors = [
    ...duplicateIds(dataset.lists.map((list) => list.id), "/lists"),
    ...duplicateIds(dataset.snapshots.map((snapshot) => snapshot.id), "/snapshots"),
    ...duplicateIds(dataset.changes.map((change) => change.id), "/changes"),
    ...duplicateIds(dataset.accounts.map((account) => account.id), "/accounts"),
    ...duplicateIds(dataset.applied_exports.map((item) => item.export_id), "/applied_exports"),
  ];
  const listIds = new Set(dataset.lists.map((list) => list.id));
  const accounts = new Map(dataset.accounts.map((account) => [account.handle.toLowerCase(), account]));
  for (const snapshot of dataset.snapshots) {
    if (!listIds.has(snapshot.list_id)) {
      errors.push({ path: `/snapshots/${snapshot.id}`, message: "unknown list_id" });
    }
    errors.push(...snapshotIssues(snapshot, accounts));
  }
  for (const change of dataset.changes) {
    if (!listIds.has(change.list_id)) {
      errors.push({ path: `/changes/${change.id}`, message: "unknown list_id" });
    }
    errors.push(...changeIssues(change));
  }
  for (const account of dataset.accounts) errors.push(...accountIssues(account));
  return errors.length === 0 ? { ok: true, value: dataset, errors: [] } : { ok: false, errors };
}

export function validateInbox(raw: unknown): CheckResult<InboxExport> {
  if (!inboxValidator(raw)) {
    return { ok: false, errors: issuesFromAjv(inboxValidator.errors) };
  }
  const inbox = raw as InboxExport;
  const snapshots = inbox.snapshots ?? [];
  const changes = inbox.changes ?? [];
  const accounts = inbox.accounts ?? [];
  if (snapshots.length + changes.length + accounts.length === 0) {
    return { ok: false, errors: [{ path: "/", message: "export has no snapshots, changes, or accounts" }] };
  }
  const errors = [
    ...duplicateIds(snapshots.map((snapshot) => snapshot.id), "/snapshots"),
    ...duplicateIds(changes.map((change) => change.id), "/changes"),
    ...duplicateIds(accounts.map((account) => account.id), "/accounts"),
  ];
  const known = new Map(accounts.map((account) => [account.handle.toLowerCase(), account]));
  for (const snapshot of snapshots) {
    if (snapshot.list_id !== inbox.list.id) {
      errors.push({ path: `/snapshots/${snapshot.id}`, message: "list_id must match list.id" });
    }
    errors.push(...snapshotIssues(snapshot, snapshot.members_complete ? known : null));
  }
  for (const change of changes) {
    if (change.list_id !== inbox.list.id) {
      errors.push({ path: `/changes/${change.id}`, message: "list_id must match list.id" });
    }
    errors.push(...changeIssues(change));
  }
  for (const account of accounts) errors.push(...accountIssues(account));
  return errors.length === 0 ? { ok: true, value: inbox, errors: [] } : { ok: false, errors };
}

export function formatIssues(errors: SchemaIssue[]): string {
  return errors.map((error) => `${error.path}: ${error.message}`).join("\n");
}
