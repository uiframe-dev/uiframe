"use client";

import { useEffect, useState } from "react";
import { FileDropzone, type FileDropzoneUpload } from "../FileDropzone";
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
