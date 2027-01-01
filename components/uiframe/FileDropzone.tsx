/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircleIcon, Cancel01Icon, CheckmarkCircle02Icon, Csv01Icon, File01Icon, File02Icon, FileMusicIcon, FileVideoIcon, FileZipIcon,
  Image01Icon, Pdf01Icon, Refresh01Icon, Upload04Icon, Xls01Icon
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { VisuallyHidden, cx, glyph, useControllable, useReducedMotion } from "./core";
import { Progress } from "./Progress";
import css from "./FileDropzone.module.css";

/** Where the host's upload of one file stands. `progress` is 0 to 100; leave it out while the amount is unknown. */
export type FileDropzoneUpload =
  | { state: "uploading"; progress?: number }
  | { state: "done" }
  | { state: "failed"; reason: string };

export type FileDropzoneProps = {
  /** The accepted files. The host sends them and reports back through `uploadOf`. A file that leaves this list
   *  was removed, so stop its upload. */
  value?: File[];
  defaultValue?: File[];
  onChange?: (files: File[]) => void;
  label?: string;
  /** Second line of the prompt. */
  description?: ReactNode;
  /** Replaces the generated line about types, size and count. */
  note?: ReactNode;
  /** Same syntax as the native attribute: ".pdf,image/*". */
  accept?: string;
  multiple?: boolean;
  maxFiles?: number;
  /** Largest file in bytes. */
  maxSize?: number;
  /** Problems found after selection, by file name, such as a rejection from your server. */
  fileErrors?: Record<string, string | undefined>;
  /** The upload state of a file. Without it, or when it returns nothing, the row is a plain selection. */
  uploadOf?: (file: File) => FileDropzoneUpload | undefined;
  /** Puts a retry button on rows whose upload failed. */
  onRetry?: (file: File) => void;
  /** Problem with the field as a whole, such as "Attach at least one receipt". */
  error?: string;
  disabled?: boolean;
  className?: string;
};

export type FileDropzoneRejection = { file: File; reason: string };

/** 1536000 becomes "1.5 MB". */
export function fileDropzoneSize(bytes: number): string {
  if (bytes < 1000) return `${bytes}\u00a0B`;
  const units = ["KB", "MB", "GB", "TB"];
  let size = bytes / 1000, unit = 0;
  while (size >= 999.5 && unit < units.length - 1) { size /= 1000; unit++; }
  return `${size.toLocaleString("en", { maximumFractionDigits: size < 10 ? 1 : 0 })}\u00a0${units[unit]}`;
}

const rules = (accept?: string) => (accept ?? "").split(",").map(rule => rule.trim().toLowerCase()).filter(Boolean);

function fits(file: File, accept?: string) {
  const list = rules(accept), name = file.name.toLowerCase(), type = file.type.toLowerCase();
  return !list.length || list.some(rule =>
    rule === "*" || rule === "*/*" || (rule.startsWith(".") ? name.endsWith(rule)
      : rule.endsWith("/*") ? type.startsWith(rule.slice(0, -1)) : type === rule));
}

function typeNames(accept?: string) {
  const names = rules(accept).map(rule =>
    rule === "image/*" ? "images" : rule === "video/*" ? "video" : rule === "audio/*" ? "audio"
      : (rule.split(/[./]/).pop() ?? rule).toUpperCase());
  const unique = [...new Set(names)];
  const text = unique.length > 1 ? unique.slice(0, -1).join(", ") + " or " + unique[unique.length - 1] : unique[0] ?? "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function iconFor(file: File) {
  const end = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (file.type.startsWith("image/")) return Image01Icon;
  if (file.type.startsWith("video/")) return FileVideoIcon;
  if (file.type.startsWith("audio/")) return FileMusicIcon;
  if (end === "pdf") return Pdf01Icon;
  if (end === "csv") return Csv01Icon;
  if (["xls", "xlsx", "numbers", "ods"].includes(end)) return Xls01Icon;
  if (["zip", "gz", "tar", "rar", "7z"].includes(end)) return FileZipIcon;
  if (["doc", "docx", "txt", "md", "rtf", "pages"].includes(end)) return File02Icon;
  return File01Icon;
}

const same = (a: File, b: File) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

// A File has no id of its own; this gives each one a stable key for as long as it exists. Counted per list, so the server and the browser agree.
function naming() {
  const ids = new WeakMap<File, string>();
  let next = 0;
  return (file: File) => {
    let id = ids.get(file);
    if (!id) ids.set(file, id = "file-" + next++);
    return id;
  };
}

function Thumb({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!/^image\/(png|jpe?g|gif|webp|avif|svg\+xml)$/.test(file.type)) return;
    const made = URL.createObjectURL(file);
    setUrl(made);
    return () => { setUrl(null); URL.revokeObjectURL(made); };
  }, [file]);
  return (
    <span className={css.thumb} aria-hidden="true">
      {url ? <img src={url} alt="" onError={() => setUrl(null)} />
        : <HugeiconsIcon icon={iconFor(file)} size={20} strokeWidth={1.6} aria-hidden />}
    </span>
  );
}

export function FileDropzone({
  value, defaultValue, onChange, label = "Add files", description = "Drop files here or choose from your device",
  note, accept, multiple = true, maxFiles = multiple ? 5 : 1, maxSize, fileErrors, uploadOf, onRetry, error, disabled = false, className
}: FileDropzoneProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const initial = useMemo(() => defaultValue ?? [], []);
  const [files, setFiles] = useControllable(value, initial, onChange);
  const [rejected, setRejected] = useState<FileDropzoneRejection[]>([]);
  const [over, setOver] = useState(false);
  const [news, setNews] = useState("");
  const depth = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const limit = multiple ? maxFiles : 1;
  const [idOf] = useState(naming);

  function add(incoming: File[]) {
    if (disabled || !incoming.length) return;
    // A single-file field swaps its file; a list grows.
    const kept = multiple ? [...files] : [];
    const refused: FileDropzoneRejection[] = [];
    for (const file of incoming) {
      const reason =
        !fits(file, accept) ? `This type isn't accepted. Use ${typeNames(accept)}.`
        : maxSize !== undefined && file.size > maxSize ? `Larger than ${fileDropzoneSize(maxSize)}.`
        : file.size === 0 ? "This file is empty."
        : kept.some(other => same(other, file)) ? "Already in the list."
        : kept.length >= limit ? `Only ${limit} ${limit === 1 ? "file" : "files"} can be added.` : null;
      if (reason) refused.push({ file, reason }); else kept.push(file);
    }
    const added = kept.length - (multiple ? files.length : 0);
    if (added > 0) setFiles(kept);
    // A new attempt replaces the previous refusals, so old problems do not pile up.
    setRejected(refused);
    setNews([
      added > 0 && `${added} ${added === 1 ? "file" : "files"} added.`,
      refused.length > 0 && refused.map(({ file, reason }) => `${file.name} not added. ${reason}`).join(" ")
    ].filter(Boolean).join(" "));
  }

  const rows = [
    ...files.map(file => {
      const upload = uploadOf?.(file);
      const failed = upload?.state === "failed";
      return { file, upload, reason: failed ? upload.reason : fileErrors?.[file.name], refused: false, retry: failed && !!onRetry };
    }),
    ...rejected.map(({ file, reason }) => ({ file, upload: undefined, reason: reason as string | undefined, refused: true, retry: false }))
  ];
  // A removed row stays on screen while it folds away, with the handlers of its last render. Everything below reads
  // the current rows from here, so such a row can neither take focus nor bring an old list back.
  const live = useRef({ rows, files, rejected });
  live.current = { rows, files, rejected };

  /** The button of a current row: the asked action, or remove when the row has no retry. */
  function button(row: { file: File } | undefined, action = "remove") {
    const item = row && Array.from(list.current?.children ?? []).find(node => (node as HTMLElement).dataset.file === idOf(row.file));
    return item?.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)
      ?? item?.querySelector<HTMLButtonElement>('[data-action="remove"]');
  }

  // Finished and failed uploads are said aloud once, when the state changes.
  const heard = useRef(new Map<File, string>());
  useEffect(() => {
    const now = new Map<File, string>(), said: string[] = [];
    for (const { file, upload } of rows) {
      if (!upload) continue;
      now.set(file, upload.state);
      const before = heard.current.get(file);
      if (!before || before === upload.state) continue;
      if (upload.state === "done") said.push(`${file.name} uploaded.`);
      if (upload.state === "failed") said.push(`${file.name} failed. ${upload.reason}`);
    }
    heard.current = now;
    if (said.length) setNews(said.join(" "));
  });

  // Paste also works while the pointer rests on the zone. Text fields and a focused dropzone keep their own paste.
  const latestAdd = useRef(add);
  latestAdd.current = add;
  useEffect(() => {
    if (disabled) return;
    function paste(event: ClipboardEvent) {
      const pasted = Array.from(event.clipboardData?.files ?? []);
      if (event.defaultPrevented || !pasted.length || !root.current?.matches(":hover")) return;
      if ((event.target as Element | null)?.closest?.("input, textarea, [contenteditable]:not([contenteditable='false'])")) return;
      event.preventDefault();
      latestAdd.current(pasted);
    }
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [disabled]);

  function remove(file: File) {
    const { rows, files, rejected } = live.current;
    const index = rows.findIndex(row => row.file === file);
    if (disabled || index < 0) return;
    // Focus moves to a neighbour first, so keyboard users keep their place.
    if (list.current?.contains(document.activeElement)) {
      (button(rows[index + 1]) ?? button(rows[index - 1]) ?? trigger.current)?.focus();
    }
    if (rows[index].refused) setRejected(rejected.filter(item => item.file !== file));
    else setFiles(files.filter(item => item !== file));
    setNews(`${file.name} removed.`);
  }

  function retry(file: File) {
    // The retry button leaves with the failure, so focus steps to its neighbour in the row.
    if ((document.activeElement as HTMLElement | null)?.dataset.action === "retry") button({ file })?.focus();
    setNews(`Trying ${file.name} again.`);
    onRetry?.(file);
  }

  function rowKeys(event: KeyboardEvent<HTMLButtonElement>, file: File) {
    const { rows } = live.current, index = rows.findIndex(row => row.file === file);
    if (index < 0) return;
    const action = event.currentTarget.dataset.action;
    if (event.key === "ArrowDown") button(rows[index + 1], action)?.focus();
    else if (event.key === "ArrowUp") (button(rows[index - 1], action) ?? trigger.current)?.focus();
    else if (event.key === "Delete" || event.key === "Backspace") remove(file);
    else return;
    event.preventDefault();
  }

  const carries = (event: DragEvent) => event.dataTransfer.types.includes("Files");
  const drag = {
    onDragEnter: (event: DragEvent) => {
      if (!carries(event)) return;
      event.preventDefault();
      depth.current++;
      if (!disabled) setOver(true);
    },
    onDragOver: (event: DragEvent) => {
      if (!carries(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = disabled ? "none" : "copy";
    },
    onDragLeave: (event: DragEvent) => {
      if (carries(event) && --depth.current <= 0) { depth.current = 0; setOver(false); }
    },
    onDrop: (event: DragEvent) => {
      if (!carries(event)) return;
      event.preventDefault();
      depth.current = 0;
      setOver(false);
      add(Array.from(event.dataTransfer.files));
    }
  };

  const line = note ?? [
    accept && typeNames(accept),
    maxSize !== undefined && `up to ${fileDropzoneSize(maxSize)}${limit > 1 ? " each" : ""}`,
    limit > 1 && `${limit} files at most`
  ].filter(Boolean).join(", ");
  const described = [description && id + "-description", line && id + "-note", error && id + "-error"].filter(Boolean).join(" ");

  return (
    <div ref={root} className={cx(css.root, className)} data-over={over || undefined} data-invalid={!!error || undefined}
      onPaste={event => {
        const pasted = Array.from(event.clipboardData.files);
        if (pasted.length) { event.preventDefault(); add(pasted); }
      }} {...drag}>
      <button ref={trigger} type="button" className={css.target} disabled={disabled} aria-labelledby={id + "-label"}
        aria-describedby={described || undefined} onClick={() => input.current?.click()}>
        {/* Drawn as a stroke so the dashes can close into one line while files are over the target. */}
        <svg className={css.edge} aria-hidden="true"><rect /></svg>
        <span className={css.sheets} aria-hidden="true">
          <span className={css.sheet} data-lean="left" />
          <span className={css.sheet} data-lean="right" />
          <span className={css.sheet}><HugeiconsIcon icon={Upload04Icon} {...glyph} /></span>
        </span>
        <span id={id + "-label"} className={css.label}>{over ? "Drop to add" : label}</span>
        {description && <span id={id + "-description"} className={css.description}>{description}</span>}
        {line && <span id={id + "-note"} className={css.note}>{line}</span>}
      </button>
      <input ref={input} type="file" hidden accept={accept} multiple={multiple} disabled={disabled} aria-label={label}
        onChange={event => {
          add(Array.from(event.target.files ?? []));
          // Cleared so choosing the same file again still counts as a change.
          event.target.value = "";
        }} />

      <AnimatePresence initial={false}>
        {error && (
          <motion.div key="error" className={css.fold} initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : .18, ease: [.22, 1, .36, 1] }}>
            <p id={id + "-error"} className={css.error}>
              <HugeiconsIcon icon={AlertCircleIcon} size={14} strokeWidth={1.6} aria-hidden /><span>{error}</span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <ul ref={list} className={css.list} aria-label="Selected files">
        <AnimatePresence initial={false}>
          {rows.map(({ file, upload, reason, refused, retry: again }) => (
            <motion.li key={idOf(file)} data-file={idOf(file)} className={css.fold} initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              transition={{ duration: reduced ? 0 : .24, ease: [.22, 1, .36, 1] }}>
              <div className={css.row} data-failed={!!reason || undefined}>
                <Thumb file={file} />
                <span className={css.copy}>
                  <span className={css.name} title={file.name}>{file.name}</span>
                  <span className={css.meta}>
                    <span>{fileDropzoneSize(file.size)}</span>
                    {upload?.state === "uploading" && (
                      <span>{upload.progress === undefined ? "Uploading" : `Uploading, ${Math.floor(upload.progress)}%`}</span>
                    )}
                    {upload?.state === "done" && !reason && (
                      <span className={css.done}>
                        <HugeiconsIcon icon={CheckmarkCircle02Icon} {...glyph} size={14} /><span>Uploaded</span>
                      </span>
                    )}
                    {reason && (
                      <span className={css.reason}>
                        <HugeiconsIcon icon={AlertCircleIcon} size={14} strokeWidth={1.6} aria-hidden />
                        <span>{refused ? "Not added. " : ""}{reason}</span>
                      </span>
                    )}
                  </span>
                  <AnimatePresence initial={false}>
                    {upload?.state === "uploading" && (
                      <motion.span key="bar" className={css.bar} initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: reduced ? 0 : .18, ease: [.22, 1, .36, 1] }}>
                        <Progress value={upload.progress ?? null} label={`Uploading ${file.name}`} hideLabel />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                {again && (
                  <button type="button" className={css.retry} data-action="retry" disabled={disabled} aria-label={`Retry ${file.name}`}
                    onKeyDown={event => rowKeys(event, file)} onClick={() => retry(file)}>
                    <HugeiconsIcon icon={Refresh01Icon} {...glyph} /><span>Retry</span>
                  </button>
                )}
                <button type="button" className={css.remove} data-action="remove" disabled={disabled}
                  aria-label={refused ? `Dismiss ${file.name}` : `Remove ${file.name}`}
                  onKeyDown={event => rowKeys(event, file)} onClick={() => remove(file)}>
                  <HugeiconsIcon icon={Cancel01Icon} {...glyph} />
                </button>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <VisuallyHidden role="status">{news}</VisuallyHidden>
    </div>
  );
}

export default FileDropzone;
