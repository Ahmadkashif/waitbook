import { pdf, type Person, upload } from "./helpers";
import { newCase } from "./made-cases";
import { addBulletin, confirmBulletin } from "./made-bulletins";

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
let year = 2030;
const month = () => `${year++}-01`;
const aCase = async (p: Person, client = "SECRET-A") => (await p.ok("POST", "/api/cases", newCase(client))).case.id as string;
const aLetter = async (p: Person) => { const m = month(); await confirmBulletin(p, m); return (await p.ok("POST", "/api/letters", { matter: await aCase(p), month: m })).id as string; };
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/cases/[id]": { make: async (p) => `/api/cases/${await aCase(p)}`, change: { client: "stolen" } },
  "/api/bulletins/[id]": { make: async (p) => `/api/bulletins/${await addBulletin(p, month())}`, change: { cells: [{ table: "final", category: "F1", column: "MX", cell: "current" }] } },
  "/api/bulletins/[id]/confirm": { make: async (p) => `/api/bulletins/${await addBulletin(p, month())}/confirm` },
  "/api/bulletins/[id]/uscis": { make: async (p) => `/api/bulletins/${await addBulletin(p, month())}/uscis`, change: { uscis: "final", link: "https://www.uscis.gov/x" } },
  "/api/letters/[id]": { make: async (p) => `/api/letters/${await aLetter(p)}`, change: { subject: "stolen", body: "stolen" } },
  "/api/letters/[id]/docx": { make: async (p) => `/api/letters/${await aLetter(p)}/docx` },
  "/api/wording/[id]": { make: async (p) => `/api/wording/${(await p.ok("GET", "/api/wording")).wordings[0].id}`, change: { verdict: "good", checker: "stolen", speaks: true } },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/contact"];
