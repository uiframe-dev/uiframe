/* UIFrame. MIT licence. */
"use client";

import { useId, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cx, useControllable, VisuallyHidden, useReducedMotion } from "./core";
import { PasswordField, type PasswordFieldProps } from "./PasswordField";
import css from "./PasswordStrength.module.css";

export type PasswordStrengthLevel = 0 | 1 | 2 | 3 | 4;
export type PasswordStrengthRule = { id: string; label: string; test: (password: string) => boolean };
export type PasswordStrengthResult = {
  level: PasswordStrengthLevel;
  /** "Weak", "Fair", "Good" or "Strong"; "Too short" under the minimum length, empty without a password. */
  label: string;
  /** Ids of the rules that pass. */
  met: string[];
  /** Why the level is held down, in words that can be shown as they are. */
  warning?: string;
  /** Why the level is higher than the checklist alone would give. */
  note?: string;
};
export type PasswordStrengthProps = Omit<PasswordFieldProps, "onChange"> & {
  onChange?: (password: string, strength: PasswordStrengthResult) => void;
  /** Shortest password your server accepts. */
  minLength?: number;
  rules?: readonly PasswordStrengthRule[];
};

const count = (text: string) => Array.from(text).length;
const names = ["", "Weak", "Fair", "Good", "Strong"] as const;
const common = ["password", "passwort", "passw0rd", "letmein", "welcome", "admin", "iloveyou", "monkey", "dragon", "football", "sunshine", "princess"];
const rows = ["abcdefghijklmnopqrstuvwxyz", "0123456789", "qwertyuiop", "asdfghjkl", "zxcvbnm"];

/** The default checklist for a given minimum length. */
export function passwordStrengthRules(minLength = 8): PasswordStrengthRule[] {
  return [
    { id: "length", label: `At least ${minLength} characters`, test: text => count(text) >= minLength },
    { id: "case", label: "Upper and lower case letters", test: text => /\p{Lu}/u.test(text) && /\p{Ll}/u.test(text) },
    { id: "number", label: "A number", test: text => /\p{Nd}/u.test(text) },
    { id: "symbol", label: "A symbol, such as ! or ?", test: text => /[^\p{L}\p{N}\s]/u.test(text) }
  ];
}

function weakness(password: string): string | undefined {
  const text = password.toLowerCase();
  if (common.some(word => text.includes(word))) return "Contains a very common password";
  if (/(.)\1{3,}/u.test(text) || (text.length >= 6 && new Set(text).size <= 3)) return "Repeats the same few characters";
  for (let at = 0; at + 4 <= text.length; at++) {
    const run = text.slice(at, at + 4), back = Array.from(run).reverse().join("");
    if (rows.some(row => row.includes(run) || row.includes(back))) return "Contains an easy sequence, such as 1234 or qwer";
  }
  return undefined;
}

/** Scores a password on the device. The level is the share of rules met; long, varied passphrases count as good without
 *  symbols, and predictable patterns never score above weak. It is guidance, not a check against leaked passwords. */
export function passwordStrengthScore(
  password: string, { minLength = 8, rules = passwordStrengthRules(minLength) }: { minLength?: number; rules?: readonly PasswordStrengthRule[] } = {}
): PasswordStrengthResult {
  const met = rules.filter(rule => rule.test(password)).map(rule => rule.id);
  if (!password) return { level: 0, label: "", met };
  if (count(password) < minLength) return { level: 1, label: "Too short", met };
  let level = Math.max(1, Math.round(met.length / Math.max(rules.length, 1) * 4));
  let note: string | undefined;
  const byLength = count(password) >= 16 && new Set(password).size >= 8 ? (count(password) >= 24 ? 4 : 3) : 0;
  if (byLength > level) { level = byLength; note = "Its length makes up for the unmet rules"; }
  const warning = weakness(password);
  if (warning) level = 1;
  return { level: level as PasswordStrengthLevel, label: names[level], met, warning, note: warning ? undefined : note };
}

export function PasswordStrength({
  value, defaultValue = "", onChange, minLength = 8, rules, className, autoComplete = "new-password",
  "aria-describedby": describedBy, ...rest
}: PasswordStrengthProps) {
  const rulesId = useId();
  const reduced = useReducedMotion();
  const [text, setText] = useControllable(value, defaultValue);
  const list = rules ?? passwordStrengthRules(minLength);
  const result = passwordStrengthScore(text, { minLength, rules: list });
  const remark = result.warning ?? result.note;
  const left = minLength - count(text);
  const ease = reduced ? { duration: 0 } : { duration: .18, ease: [.22, 1, .36, 1] as const };
  const swap = (key: string, node: ReactNode, style: string) => (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span key={key} className={style} transition={ease}
        initial={{ opacity: 0, y: reduced ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -6 }}>{node}</motion.span>
    </AnimatePresence>
  );

  return (
    <div className={cx(css.root, className)} data-level={result.level}>
      <PasswordField {...rest} value={text} autoComplete={autoComplete} aria-describedby={cx(describedBy, rulesId)}
        onChange={next => { setText(next); onChange?.(next, passwordStrengthScore(next, { minLength, rules: list })); }} />
      <div className={css.row}>
        <div className={css.meter} role="meter" aria-label="Password strength" aria-valuemin={0} aria-valuemax={4}
          aria-valuenow={result.level} aria-valuetext={result.label || "No password yet"}>
          {[1, 2, 3, 4].map(step => (
            <span key={step} className={css.track}>
              <span className={css.fill} data-on={step <= result.level || undefined} style={{ transitionDelay: reduced ? undefined : `${(step - 1) * 30}ms` }} />
            </span>
          ))}
        </div>
        <span className={css.word} aria-hidden="true">{swap(result.label, result.label, css.swap)}</span>
      </div>
      <AnimatePresence initial={false}>
        {remark && (
          <motion.div className={css.warning} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={ease}>
            <p>{remark}</p>
          </motion.div>
        )}
      </AnimatePresence>
      <ul id={rulesId} className={css.rules} aria-label="Password requirements">
        {list.map(rule => {
          const met = result.met.includes(rule.id);
          return (
            <li key={rule.id} className={css.rule} data-met={met || undefined}>
              <svg className={css.mark} viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="7.35" />
                <motion.path d="m5 8.3 2.1 2.1L11.2 6" initial={false}
                  animate={{ pathLength: met ? 1 : 0, opacity: met ? 1 : 0 }} transition={ease} />
              </svg>
              <span>{rule.label}<VisuallyHidden>{met ? ", met" : ", not met"}</VisuallyHidden></span>
              {rule.id === "length" && !rules && text && left > 0 && <span className={css.left} aria-hidden="true">{left} to go</span>}
            </li>
          );
        })}
      </ul>
      <VisuallyHidden role="status">
        {text && `Strength: ${result.label}. ${result.met.length} of ${list.length} requirements met.${remark ? ` ${remark}.` : ""}`}
      </VisuallyHidden>
    </div>
  );
}

export default PasswordStrength;
