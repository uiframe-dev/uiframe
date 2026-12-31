# File dropzone

Collects files by drop, paste or picker, checks type and size, and explains each one it turns down.

- Name: `file-dropzone`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add file-dropzone
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/file-dropzone.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { FileDropzone } from "@/components/uiframe/FileDropzone";
```

## Props

```ts
type FileDropzoneProps = {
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

type FileDropzoneUpload =
  | { state: "uploading"; progress?: number }
  | { state: "done" }
  | { state: "failed"; reason: string };
```

## Example

Runs as it is after `add file-dropzone --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useState } from "react";
import { FileDropzone, type FileDropzoneUpload } from "@/components/uiframe/FileDropzone";
import css from "./FileDropzone.module.css";

export default function FileDropzoneDemo() {
  const [files, setFiles] = useState<File[]>([]);
  const [uploads, setUploads] = useState<ReadonlyMap<File, FileDropzoneUpload>>(new Map());
  const [contract, setContract] = useState<File[]>([]);

  // Sample files are made in the browser so the list has something real to show.
  useEffect(() => {
    const train = new File([new Uint8Array(248_000)], "train-berlin-hamburg.pdf", { type: "application/pdf" });
    const taxi = new File([new Uint8Array(96_000)], "taxi-to-the-fair.pdf", { type: "application/pdf" });
    const hotel = new File([new Uint8Array(1_420_000)], "hotel-receipt-2-nights-with-breakfast-and-city-tax.pdf", { type: "application/pdf" });
    setFiles([train, taxi, hotel]);
    setUploads(new Map<File, FileDropzoneUpload>([
      [train, { state: "done" }],
      [taxi, { state: "failed", reason: "The connection dropped." }],
      [hotel, { state: "uploading", progress: 24 }]
    ]));
  }, []);

  // Stands in for your upload request: it moves every running file on until it is complete.
  const running = [...uploads.values()].some(upload => upload.state === "uploading");
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setUploads(now => new Map([...now].map(([file, upload]): [File, FileDropzoneUpload] => {
      if (upload.state !== "uploading") return [file, upload];
      const progress = (upload.progress ?? 0) + 4;
      return [file, progress >= 100 ? { state: "done" } : { state: "uploading", progress }];
    }))), 400);
    return () => clearInterval(timer);
  }, [running]);

  const start = (file: File) => setUploads(now => new Map(now).set(file, { state: "uploading", progress: 0 }));
  function change(next: File[]) {
    setFiles(next);
    // A new file starts uploading; a removed one is dropped, which is where you would abort its request.
    setUploads(now => new Map(next.map(file => [file, now.get(file) ?? { state: "uploading", progress: 0 }])));
  }

  return (
    <div className={css.stack}>
      <FileDropzone label="Add receipts" accept=".pdf,image/*" maxSize={5_000_000} maxFiles={6} value={files} onChange={change}
        uploadOf={file => uploads.get(file)} onRetry={start} />
      <div className={css.pair}>
        <FileDropzone label="Signed contract" description="Drop the file here or choose it" accept=".pdf" multiple={false}
          value={contract} onChange={setContract} error={contract.length ? undefined : "Attach the signed contract to continue."} />
        <FileDropzone label="Archive" description="Uploads are closed for this report" note="" disabled />
      </div>
    </div>
  );
}
```
