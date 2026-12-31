"use client";

import { useEffect, useState } from "react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Skeleton } from "../Skeleton";
import css from "./Skeleton.module.css";

export default function SkeletonDemo() {
  const [round, setRound] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 2200);
    return () => clearTimeout(timer);
  }, [round]);

  return (
    <div className={css.demo}>
      <div className={css.pair}>
        <article className={css.card}>
          <Skeleton avatar lines={5} loading={!ready} label="Loading profile">
            <header>
              <span className={css.face} aria-hidden="true">RO</span>
              <div><b>Rana Okafor</b><small>Account owner</small></div>
              <Badge tone="green" dot>Active</Badge>
            </header>
            <p className={css.text}>Prefers a call before the monthly invoice goes out. The delivery address changed in February, so check it with each order.</p>
          </Skeleton>
        </article>
        <div className={css.card}>
          <Skeleton loading={!ready} label="Loading order" placeholder={
            <div className={css.bones}>
              <Skeleton width="34%" />
              <Skeleton width="52%" height={20} order={1} />
              <Skeleton width="68%" height={10} order={2} />
            </div>
          }>
            <div className={css.order}>
              <span>Order 2041</span>
              <b>18 boxes</b>
              <small>Leaves on Thursday</small>
            </div>
          </Skeleton>
        </div>
      </div>
      <Button variant="secondary" size="sm" disabled={!ready} onClick={() => { setReady(false); setRound(round + 1); }}>Load again</Button>
    </div>
  );
}
