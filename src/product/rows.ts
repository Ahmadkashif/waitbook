import type { Place } from "../engine/check.ts";
import type { Language } from "../engine/cases.ts";
import type { Kind } from "../engine/letters.ts";
import type { Category, Column, Grid, Table } from "../engine/types.ts";

export type Matter = { id: string; client: string; ref: string; category: Category; column_code: Column; priority: string; place: Place; language: Language; child: number; note: string; closed: number; created_at: string; updated_at: string };
export type BulletinRow = { id: string; month: string; grid: string; link: string; sample: number; confirmed_at: string | null; confirmed_by: string | null; uscis: Table | null; uscis_link: string; uscis_by: string | null; created_at: string; updated_at: string };
export type Bulletin = Omit<BulletinRow, "grid"> & { grid: Grid };
export type LetterRow = { id: string; matter_id: string; month: string; kind: Kind; language: Language; version: number; subject: string; body: string; written_by: string; sent_at: string | null; sent_on: string | null; sent_by: string | null; created_at: string; updated_at: string };
export type Handled = { id: string; matter_id: string; month: string; what: string; by_name: string; created_at: string };
export type Wording = { id: string; language: Language; version: number; verdict: "good" | "change" | null; checker: string | null; remark: string; checked_at: string | null };
