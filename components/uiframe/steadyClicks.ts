/* UIFrame. MIT licence. */
// The second half of a double click belongs to the control that took the first, never to what appeared under the pointer since.
import { useEffect, type RefObject } from "react";

type Press = { control: Element | null; x: number; y: number; time: number; button: number; inside: boolean };
const roots = new Set<RefObject<HTMLElement | null>>();
const controls = "button, a[href], input, select, textarea, label, summary, [role], [tabindex], [contenteditable]";
/** Longest pause inside a double click, in ms, and the most a finger strays between its two halves, in px. */
const PAUSE = 450, STRAY = 24;
let last: Press | null = null, second = false, astray = false;

function controlOf(target: EventTarget | null): Element | null {
  const found = target instanceof Element ? target.closest(controls) : null;
  return found instanceof HTMLLabelElement ? found.control ?? found : found;
}
const guarded = (target: EventTarget | null) => target instanceof Node && [...roots].some(root => root.current?.contains(target));
/** As long as the first control still stands where it was pressed, a press beside it is meant. */
const replaced = (first: Press, control: Element | null) => control !== first.control && controlOf(document.elementFromPoint(first.x, first.y)) !== first.control;

// Steppers, sliders and held buttons act on pointerdown, the rest on click. A touch never counts its taps, so the pause is measured here.
function press(event: PointerEvent) {
  const control = controlOf(event.target), inside = guarded(event.target), { clientX: x, clientY: y, timeStamp: time, button } = event;
  // A right press opens a menu under the pointer, and a quick left one then picks from it.
  second = !!last && button === last.button && time - last.time < PAUSE && Math.hypot(x - last.x, y - last.y) <= STRAY;
  astray = second && (last!.inside || inside) && replaced(last!, control);
  // Open layers listen on the document too, and this press is not meant to close the one that the first half opened.
  if (astray) { last!.time = time; event.stopImmediatePropagation(); }
  else last = { control, x, y, time, button, inside };
}
function follow(event: MouseEvent) {
  const click = event.type === "click";
  // Clicks from the keyboard and from assistive tech count no presses.
  if (!event.detail) return;
  // The pause runs from the release. A press held longer than that (a long press that opens a menu) is no half of a double click.
  if (click && last && event.timeStamp - last.time < PAUSE) last.time = event.timeStamp;
  // A finger can press a menu that is leaving while its tap lands on what lies below: the tap looks for its target anew.
  if (second && !astray && last && (last.inside || guarded(event.target))) astray = replaced(last, controlOf(event.target));
  if (!astray) return;
  if (click) astray = second = false;
  event.preventDefault();
  event.stopPropagation();
}
// Listens from the start: the press that brings a flow on the page comes before the flow itself.
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", press, true);
  document.addEventListener("mousedown", follow, true);
  document.addEventListener("click", follow, true);
}

/** Guards everything inside `root`, for flows whose next step takes the place of the pressed button. It also holds when the whole
 *  flow is mounted anew by that press. Repeated presses on one control (a stepper) still count. */
export function useSteadyClicks(root: RefObject<HTMLElement | null>) {
  useEffect(() => { roots.add(root); return () => { roots.delete(root); }; }, [root]);
}
