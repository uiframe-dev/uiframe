"use client";

import type { ReactNode } from "react";
import { LogoMarquee, type LogoMarqueeBrand } from "../LogoMarquee";
import css from "./LogoMarquee.module.css";

const draw = (children: ReactNode) => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{children}</svg>;

// Invented names with marks drawn here. None of these are real companies.
const marks = {
  otter: draw(<path d="M4 20 12 3l8 17-8-5z" />),
  turnip: draw(<><circle cx="8" cy="12" r="5" /><circle cx="16.5" cy="12" r="5" opacity=".45" /></>),
  moon: draw(<path d="M14 3a9 9 0 1 0 7 13A9 9 0 0 1 14 3Z" />),
  kettle: draw(<path d="M3 3h8v8H3zM13 13h8v8h-8zM13 3h8L13 11zM3 21v-8h8z" />),
  pickle: draw(<path fillRule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" />),
  wobble: draw(<path d="M3 5h18v4H3zM6 11h12v3H6zM9 16h6v3H9z" />)
};
const logo = (mark: ReactNode, name: string, style: string) => <span className={css.pair}>{mark}<span className={style}>{name}</span></span>;

const brands: LogoMarqueeBrand[] = [
  { name: "Paper Otter", mark: marks.otter },
  { name: "Cloud Turnip", logo: logo(marks.turnip, "cloud turnip", css.mono) },
  { name: "Moonpantry", mark: marks.moon },
  { name: "Kettle & Kite", logo: logo(marks.kettle, "KETTLE & KITE", css.caps) },
  { name: "Slow Pickle", logo: logo(marks.pickle, "Slow Pickle", css.light) },
  { name: "Wobbleworks", mark: marks.wobble }
];

export default function LogoMarqueeDemo() {
  return <LogoMarquee title="Works with your tools" description="Sample names. Swap in brands you have permission to show." label="Sample logos" brands={brands} />;
}
