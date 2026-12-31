import Link from "next/link";
import type { ReactNode } from "react";
import { Menu } from "@/client/menu";
import { Logo } from "./logo";

export const pages = [["/how-it-works", "How it works"], ["/method", "How we tested it"], ["/pricing", "Pricing"], ["/help", "Help"]] as const;
export function Site({ children, narrow, text, wide, quiet }: { children: ReactNode; narrow?: boolean; text?: boolean; wide?: boolean; quiet?: boolean }) {
  return (
    <><a className="skip" href="#main">Skip to content</a>
      <header className="site-head"><div className="wrap"><Link className="mark" href="/"><Logo /></Link>{!narrow && !quiet && <Menu>{pages.map(([to, name]) => <Link key={to} href={to}>{name}</Link>)}<Link href="/sign-in">Sign in</Link></Menu>}</div></header>
      <main id="main" tabIndex={-1}>{wide ? children : <div className="wrap"><div className={`page${narrow ? " narrow" : ""}${text ? " text" : ""}`}>{children}</div></div>}</main>
      <footer className="site-foot"><div className="wrap">
        <p>Waitbook compares dates and drafts letters. It is not a law firm, it gives no legal advice, and it is not part of the State Department or USCIS. A lawyer decides what each client does.</p>
        <nav aria-label="Footer"><ul>{[...pages, ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([to, name]) => <li key={to}><Link href={to} prefetch={false}>{name}</Link></li>)}</ul></nav>
      </div></footer></>
  );
}
