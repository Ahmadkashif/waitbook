import type { Metadata } from "next";
import { product } from "@config";
import { Do, InviteForm, RenameForm } from "@/client/account-forms";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { pageWorkspace } from "@/server/page";
import { standing, usage } from "@/server/plans";
import { workspacesOf } from "@/server/workspace";
import { dayOf } from "@/server/zone";
import { Zone } from "./zone";

export const metadata: Metadata = { title: "Office" };

type Person = { id: string; userId: string; name: string; email: string; role: string };
type Invitation = { id: string; email: string; role: string };

const used: Record<string, string> = { members: "People", cases: "Cases" };
export default async function Page() {
  const ws = await pageWorkspace();
  const owner = ws.role === "owner";
  const people = db().prepare("select m.id, m.userId, u.name, u.email, m.role from member m join user u on u.id = m.userId where m.organizationId = ? order by m.createdAt").all(ws.id) as Person[];
  const waiting = db().prepare("select id, email, role from invitation where organizationId = ? and status = 'pending' and expiresAt > ? order by createdAt").all(ws.id, new Date().toISOString()) as Invitation[];
  const s = standing(ws.id);
  const others = workspacesOf(ws.userId).filter((w) => w.id !== ws.id);
  const sums = usage(ws.id).filter((u) => used[u.name]);
  if (ws.sample) return <><h1>Office</h1><section aria-labelledby="pe"><h2 id="pe">People</h2><ul className="plainlist"><li><span><b>Dana Whitfield (sample)</b>, owner</span></li></ul><p>In your own office you invite people, choose a plan and download everything here. <a href="/sign-up">Create an account</a></p></section><Zone ws={ws} />
    <section aria-labelledby="us"><h2 id="us">In use</h2><ul>{sums.map((u) => <li key={u.name}>{used[u.name]}: {Math.ceil(u.used)} of {u.max.toLocaleString("en-US")}</li>)}</ul></section></>;
  return (
    <>
      <h1>Office</h1>
      {owner && <RenameForm id={ws.id} name={ws.name} />}
      {others.length > 0 && <section aria-labelledby="sw"><h2 id="sw">Your other offices</h2><ul>{others.map((w) => <li key={w.id}>{w.name} <Do path="/api/auth/organization/set-active" body={{ organizationId: w.id }} then="/app">Open</Do></li>)}</ul></section>}

      <section aria-labelledby="people">
        <h2 id="people">People</h2>
        <ul className="plainlist">{people.map((p) => (
          <li key={p.id}>
            <span><b>{p.name}</b>, {p.email}, {p.role}</span>
            {owner && p.userId !== ws.userId && <>
              <Do path="/api/auth/organization/update-member-role" body={{ memberId: p.id, role: p.role === "owner" ? "member" : "owner", organizationId: ws.id }}>{p.role === "owner" ? "Make member" : "Make owner"}</Do>
              <Do path="/api/auth/organization/remove-member" body={{ memberIdOrEmail: p.id, organizationId: ws.id }} confirm={`Remove ${p.name}?`}>Remove</Do>
            </>}
          </li>
        ))}</ul>
        {owner && waiting.length > 0 && <><h3>Invited</h3><ul className="plainlist">{waiting.map((i) => (
          <li key={i.id}><span><b>{i.email}</b>, {i.role}. Link to send them: <code>{env.appUrl}/invite/{i.id}</code></span><Do path="/api/auth/organization/cancel-invitation" body={{ invitationId: i.id }}>Cancel</Do></li>
        ))}</ul></>}
        {owner && <InviteForm />}
      </section>

      <Zone ws={ws} />

      <section aria-labelledby="plan">
        <h2 id="plan">Plan</h2>
        <p>{s.plan.name}{s.state === "trial" && s.billing && ` until ${dayOf(ws, s.trialEndsAt)}`}{s.state === "ended" && ", ended"}</p>
        <ul>{sums.map((u) => <li key={u.name}>{used[u.name]}: {Math.ceil(u.used)} of {u.max.toLocaleString("en-US")}</li>)}</ul>
        {!s.billing && <p>The free trial has no end date for now.</p>}
        {owner && s.billing && (s.state === "paid"
          ? <Do path="/api/billing/portal" then="url">Change plan or card</Do>
          : <ul className="plainlist">{product.plans.map((p) => <li key={p.id}><span><b>{p.name}</b>, ${p.monthly} a month, up to {p.limits.cases.toLocaleString("en-US")} cases and {p.limits.members} people</span><Do path="/api/billing/checkout" body={{ plan: p.id }} then="url">{`Choose ${p.name}`}</Do></li>)}</ul>)}
      </section>

      {owner && <section aria-labelledby="data">
        <h2 id="data">Data</h2>
        <p><a href="/api/workspace/export" download>Download everything in this office</a></p>
        <div className="danger"><Do path="/api/auth/organization/delete" body={{ organizationId: ws.id }} confirm={`Delete ${ws.name} and all its data for everyone? This can't be undone.`} then="/app">Delete office</Do></div>
      </section>}
      {!owner && <Do path="/api/auth/organization/leave" body={{ organizationId: ws.id }} confirm={`Leave ${ws.name}?`} then="/app">Leave office</Do>}
    </>
  );
}
