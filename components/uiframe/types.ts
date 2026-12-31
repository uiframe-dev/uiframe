/* UIFrame. MIT licence. */
import type { ReactNode } from "react";

export type SortOrder = { key: string; direction: "asc" | "desc" };

/** Everything the server needs to answer a list request. The host app owns this state. */
export type RecordQuery = {
  search: string;
  /** Filter id to chosen value, e.g. { status: "Active" }. */
  filters: Record<string, string>;
  sort?: SortOrder;
  /** 1-based. */
  page: number;
  pageSize: number;
};

export type RecordPage<T> = { rows: T[]; total: number };

export type FaultKind = "network" | "forbidden" | "not-found" | "conflict" | "validation";

/** Throw (or reject with) this from loadRecords, loadRecord or saveRecord to pick the state the UI shows.
 *  Any other error is treated as "network". */
export class RecordFault<T = unknown> extends Error {
  kind: FaultKind;
  /** conflict: the record as the server has it now, including its new revision. */
  latest?: T;
  /** validation: messages keyed by field. */
  fieldErrors?: Record<string, string>;
  constructor(kind: FaultKind, options: { message?: string; latest?: T; fieldErrors?: Record<string, string> } = {}) {
    super(options.message ?? kind);
    this.name = "RecordFault";
    this.kind = kind;
    this.latest = options.latest;
    this.fieldErrors = options.fieldErrors;
  }
}

export type Option = string | { value: string; label: string };

export type FormField<T> = {
  key: keyof T & string;
  label: string;
  type: "text" | "email" | "number" | "select" | "segmented" | "textarea";
  options?: readonly Option[];
  required?: boolean;
  hint?: string;
  placeholder?: string;
  /** Return a message to block saving, or undefined when the value is fine. */
  validate?: (value: unknown, draft: T) => string | undefined;
  /** Half fields sit two to a row on wide panels. Default "full". */
  span?: "full" | "half";
};

export type DetailField<T> = {
  key: string;
  label: string;
  render?: (value: unknown, record: T) => ReactNode;
};
