"use client";

import { useEffect, useState } from "react";
import { Button } from "../Button";
import { Progress } from "../Progress";
import css from "./Progress.module.css";

const size = 412;

export default function ProgressDemo() {
  const [rows, setRows] = useState(148);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setRows(now => Math.min(size, now + 37)), 420);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => { if (rows === size) setRunning(false); }, [rows]);
  return (
    <div className={css.demo}>
      <Progress label="Importing customers.csv" value={rows} max={size} showValue hint={`${rows} of ${size} rows`} />
      <Progress label="Checking for duplicates" value={null} hint="This can take a minute" />
      <Progress label="Uploading catalogue.pdf" value={62} showValue failed hint="The connection was lost. Your file is still here." />
      <Button variant="secondary" size="sm" className={css.button} onClick={() => {
        if (rows === size) setRows(0);
        setRunning(!running);
      }}>{running ? "Pause import" : rows === size ? "Import again" : "Continue import"}</Button>
    </div>
  );
}
