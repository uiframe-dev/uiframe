/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon } from "@hugeicons/core-free-icons";
import { ActionSwapFace, ActionSwapTick } from "./ActionSwapFace";
import { Button } from "./Button";
import { VisuallyHidden, cx, glyph, useControllable, useReducedMotion } from "./core";
import css from "./HoldToConfirm.module.css";

export type HoldToConfirmProps = {
  /** Say what holding does, such as "Hold to delete project". */
  label: string;
  onConfirm: () => void;
  confirmedLabel?: string;
  /** Milliseconds to hold. */
  duration?: number;
  /** Leading icon. Pass null for none. */
  icon?: ReactNode;
  tone?: "danger" | "neutral";
  /** Set it back to false to use the button again, after an undo or a failed request. */
  confirmed?: boolean;
  onConfirmedChange?: (confirmed: boolean) => void;
  onHoldChange?: (holding: boolean) => void;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

const reach = 24;

/** Commits only after the press is held. Letting go early rewinds it. */
export function HoldToConfirm({
  label, onConfirm, confirmedLabel = "Done", duration = 1200, icon = <HugeiconsIcon icon={Delete02Icon} {...glyph} />,
  tone = "danger", confirmed, onConfirmedChange, onHoldChange, size = "md", disabled, className, ref
}: HoldToConfirmProps) {
  const hint = useId();
  const calm = useReducedMotion();
  const progress = useMotionValue(0);
  const clip = useTransform(progress, now => `inset(0 ${(1 - now) * 100}% 0 0)`);
  const run = useRef<{ stop: () => void } | null>(null);
  const holding = useRef(false);
  const [done, setDone] = useControllable(confirmed, false, onConfirmedChange);
  const [note, setNote] = useState("");
  const [completions, setCompletions] = useState(0);
  const armed = useRef(0);

  useEffect(() => () => run.current?.stop(), []);
  // Undoing the confirmation from outside empties the fill, and so does a host that declines it.
  useEffect(() => {
    if (done) { progress.set(1); return; }
    if (progress.get() === 1) run.current = animate(progress, 0, { duration: calm ? 0 : .3, ease: [.22, 1, .36, 1] });
  }, [done, completions, calm, progress]);

  function finish() {
    holding.current = false;
    onHoldChange?.(false);
    navigator.vibrate?.(12);
    setNote(confirmedLabel);
    setDone(true);
    setCompletions(count => count + 1);
    onConfirm();
  }
  function begin() {
    if (holding.current || done || disabled) return;
    holding.current = true;
    onHoldChange?.(true);
    setNote("");
    run.current?.stop();
    // A quick second press carries on from where the fill still is.
    run.current = animate(progress, 1, { duration: duration / 1000 * (1 - progress.get()), ease: "linear", onComplete: finish });
  }
  function release() {
    if (!holding.current) return;
    holding.current = false;
    onHoldChange?.(false);
    run.current?.stop();
    if (progress.get() < .5) setNote("Keep holding to confirm");
    run.current = animate(progress, 0, calm ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 34 });
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    begin();
  }
  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (!holding.current) return;
    const box = event.currentTarget.getBoundingClientRect(), { clientX: x, clientY: y } = event;
    if (x < box.left - reach || x > box.right + reach || y < box.top - reach || y > box.bottom + reach) release();
  }
  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) begin();
  }
  function onKeyUp(event: KeyboardEvent) {
    if (event.key !== " " && event.key !== "Enter") return;
    // Some browsers click on the release of Space, which would count as a press without a hold.
    event.preventDefault();
    release();
  }
  // Screen readers and voice control press without holding. They confirm with a second press instead.
  function onClick(event: React.MouseEvent) {
    if (event.detail !== 0 || done) return;
    if (Date.now() - armed.current < 5000) { armed.current = 0; finish(); return; }
    armed.current = Date.now();
    setNote("Press again to confirm");
  }

  const seconds = +(duration / 1000).toFixed(1);
  const face = (
    <ActionSwapFace label={done ? confirmedLabel : label} icon={done ? <ActionSwapTick /> : icon ?? undefined} />
  );
  return (
    <>
      <Button
        ref={ref} variant="secondary" size={size} disabled={disabled} data-tone={tone} className={cx(css.button, className)}
        aria-disabled={done || undefined} aria-describedby={done ? undefined : hint}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={release} onPointerCancel={release}
        onKeyDown={onKeyDown} onKeyUp={onKeyUp} onBlur={release}
        onClick={onClick} onContextMenu={event => event.preventDefault()}
      >
        {face}
        {/* A second, solid copy of the button. Its clip edge is the progress, so the text turns exactly there. */}
        <motion.span className={css.fill} style={{ clipPath: clip }} aria-hidden="true">{face}</motion.span>
      </Button>
      <VisuallyHidden id={hint}>{`Press and hold for ${seconds} ${seconds === 1 ? "second" : "seconds"} to confirm. With a keyboard, hold Space or Enter.`}</VisuallyHidden>
      <VisuallyHidden role="status">{note}</VisuallyHidden>
    </>
  );
}

export default HoldToConfirm;
