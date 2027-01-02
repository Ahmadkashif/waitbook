import { expect, type Page, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import { sampleGrid } from "../../src/product/seed";
import { bulletinText } from "../unit/made";
import { checkPage as check, lastMail, linkIn, newEmail, openMenu, password, signIn, signUp } from "./helpers";

/** Next.js swaps the title element while a page refreshes, so wait for the title to be back. */
const checkPage = async (page: Page) => { await expect(page).toHaveTitle(/Waitbook/); await check(page); };
const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name });
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
const sample = async (page: Page) => { await page.goto("/"); await button(page, "Try a sample office").first().click(); await page.waitForURL("**/app"); };
const openCase = async (page: Page, name: string) => { await page.goto("/app/cases"); await page.getByRole("link", { name, exact: true }).click(); await expect(heading(page, name)).toBeVisible(); };
const event = (page: Page, name: string) => page.locator("section.event", { has: page.getByRole("heading", { level: 2, name: new RegExp(`^${name}`) }) });
const bulletin = "https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin.html";
async function paste(page: Page, text: string) { await page.goto("/app/bulletins/new"); await page.getByLabel("The whole bulletin").fill(text); await button(page, "Read the tables").click(); await page.waitForURL(/\/app\/bulletins\/(?!new)/); }
async function confirm(page: Page) { const all = page.locator(".confirm input[type=checkbox]"); for (let i = 0; i < await all.count(); i++) await all.nth(i).check(); await button(page, "Confirm and check every case").click(); await page.waitForURL(/\/app\?month=/); }
async function word(page: Page) { const got = page.waitForEvent("download"); await page.getByRole("link", { name: "Download for Word" }).click(); const chunks: Buffer[] = []; for await (const c of await (await got).createReadStream()) chunks.push(c as Buffer); return strFromU8(unzipSync(new Uint8Array(Buffer.concat(chunks)))["word/document.xml"]); }

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

test("from sign-up to letters sent after two bulletins, then invite, reset, export and delete", async ({ page, browser }) => {
  test.setTimeout(240_000);
  const errors: string[] = [], outside: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("Failed to load resource")) errors.push(m.text()); });
  page.on("request", (r) => { if (!/^(http:\/\/127\.0\.0\.1:|blob:http:\/\/127\.0\.0\.1:|data:)/.test(r.url())) outside.push(r.url()); });
  const email = await signUp(page, "Owner", "Elm Street Immigration");
  await expect(heading(page, "Two things to put in")).toBeVisible(); await checkPage(page);

  // A list with three things nobody should guess: the order of the dates, a category and a country.
  await page.getByRole("link", { name: "Add a list" }).click();
  await page.getByLabel("Or paste the rows").fill("Name,File,Preference,Country of birth,Priority date,Location,Language\nS. Rao,25-002,F4,India,01/08/2007,Abroad,English\nT. Wong,25-003,F4,Hong Kong,03/04/2012,Abroad,Chinese\nL. Reyes,25-001,F2,Philippines,05/06/2006,Abroad,Tagalog\nNo date,25-009,F1,Mexico,,Abroad,Spanish\n");
  await expect(page.getByText("What comes first?")).toBeVisible(); await expect(page.getByText("3. Look them over")).toHaveCount(0);
  await page.getByLabel("The month").check();
  await expect(page.getByText("3 of 4 rows need an answer.")).toBeVisible(); await checkPage(page);
  await page.locator(".rows li", { hasText: "T. Wong" }).getByLabel("Column").selectOption("All other countries");
  await page.locator(".rows li", { hasText: "L. Reyes" }).getByLabel("Category").selectOption("F3");
  await button(page, "Leave out No date").click();
  await button(page, "Add 3 cases").click();
  await expect(page.getByText("3 added.")).toBeVisible();

  // December, with one letter smudged in the copy.
  const december = bulletinText("2026-12", sampleGrid(1)), smudged = december.replace(/(\nF1\t)(\S+)/, "$1O1JA?20");
  await paste(page, smudged);
  await expect(heading(page, "December 2026 bulletin")).toBeVisible(); await expect(page.getByText("1 cell is still empty.")).toBeVisible();
  await expect(button(page, "Confirm and check every case")).toBeDisabled(); await checkPage(page);
  const cell = page.getByLabel("Final action dates, F1, All other countries");
  await cell.fill("soon"); await cell.blur(); await expect(page.getByText("Write it like 15JAN07, or C, or U.")).toBeVisible();
  await cell.fill("01DEC20"); await cell.blur(); await expect(page.getByText("1 cell is still empty.")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "the bulletin's own page" })).toHaveAttribute("href", /^https:\/\/travel\.state\.gov\//);
  await confirm(page);
  await checkPage(page);

  // January: Rao's date is reached and Reyes's line has stopped.
  await paste(page, bulletinText("2027-01", sampleGrid(2)));
  await expect(page.getByText(/Unusual changes are measured against December 2026/)).toBeVisible();
  await page.getByLabel("Its address on state.gov").fill("https://example.com/bulletin"); await button(page, "Save month and address").click(); await expect(page.getByRole("alert").filter({ hasText: /state\.gov/ })).toBeVisible();
  await page.getByLabel("Its address on state.gov").fill(bulletin); await button(page, "Save month and address").click(); await expect(page.getByText("Saved.")).toBeVisible();
  await confirm(page);
  await expect(event(page, "Date reached")).toContainText("S. Rao"); await expect(event(page, "Date reached")).toContainText("Final action dates: Jan 15, 2007");
  await expect(event(page, "No visas this month")).toContainText("L. Reyes");
  // Wong's date was reached in December, and nobody has written down a decision.
  await expect(event(page, "Date reached")).toContainText("T. Wong"); await expect(event(page, "Date reached")).toContainText("Here since the December 2026 bulletin.");
  await checkPage(page);

  // Draft Rao's letter, change it, and take it as a Word file without pressing Save first.
  await page.locator(".caseline", { hasText: "S. Rao" }).getByRole("button", { name: "Draft letter" }).click(); await page.waitForURL(/\/app\/letters\/.+/);
  const letter = page.getByLabel("Letter", { exact: true }); await expect(letter).toHaveValue(/January 15, 2007/); await checkPage(page);
  await letter.fill(`${await letter.inputValue()}\nCall Kim on Tuesday.`);
  const doc = await word(page); expect(doc).toContain("Call Kim on Tuesday."); expect(doc).toContain("January 15, 2007");
  await button(page, "Mark as sent").click(); await expect(page.getByText("Marked as sent.")).toBeVisible();
  await expect(letter).toHaveAttribute("readonly", "");
  await button(page, "Take the sent mark off").click(); await expect(button(page, "Mark as sent")).toBeVisible(); await button(page, "Mark as sent").click(); await expect(button(page, "Take the sent mark off")).toBeVisible();

  // Reyes reads Tagalog, and nobody has checked our Tagalog.
  await page.goto("/app"); await event(page, "No visas this month").getByRole("button", { name: "Draft letter" }).click(); await page.waitForURL(/\/app\/letters\/.+/);
  const reyes = page.url(); expect(await word(page)).toContain("Nobody who speaks Tagalog has checked");
  await button(page, "Mark as sent").click(); await expect(page.getByRole("alert").filter({ hasText: "Tick the box" })).toBeVisible();
  await page.goto("/app/languages"); await checkPage(page);
  const tagalog = page.locator("li,section,article", { has: page.getByRole("link", { name: "Tagalog", exact: true }) }).last(); await tagalog.getByRole("button", { name: "Make a link" }).click();
  const link = await page.locator("[data-part=share] code").first().innerText();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } }), speaker = await ctx.newPage(); await speaker.goto(link);
  await expect(heading(speaker, "Would a client understand this Tagalog?")).toBeVisible(); await expect(speaker.getByText("L. Reyes")).toHaveCount(0); await checkPage(speaker);
  await speaker.getByLabel(/Yes, a client would understand it/).check(); await speaker.getByLabel(/^Your name/).fill("Jun Santos"); await speaker.getByLabel("I speak Tagalog").check(); await button(speaker, "Save what I found").click();
  await expect(speaker.getByText("Thank you, Jun Santos.")).toBeVisible(); await checkPage(speaker); await ctx.close();
  await page.goto("/app/languages"); await expect(page.getByText(/Checked by Jun Santos/)).toBeVisible();
  await page.goto(reyes); expect(await word(page)).not.toContain("Nobody who speaks Tagalog"); await button(page, "Mark as sent").click(); await expect(button(page, "Take the sent mark off")).toBeVisible();

  // Write the decision down, and the case leaves the list.
  await page.goto("/app"); await event(page, "No visas this month").getByText("Write down the decision").click(); await page.getByLabel("What did you decide?").first().fill("Told the family to wait."); await button(page, "Save decision").first().click();
  await expect(event(page, "Decided")).toContainText("Told the family to wait."); await checkPage(page);
  const csv = page.waitForEvent("download"); await page.getByRole("link", { name: "Download list" }).click(); expect((await csv).suggestedFilename()).toMatch(/\.csv$/);

  // A wrong cell found later: the correction moves the case at once.
  await page.getByRole("link", { name: "See both tables" }).click(); await button(page, "Correct a cell").click();
  const india = page.getByLabel("Final action dates, F4, India"); await india.fill("08JAN07"); await india.blur(); await expect(page.getByText("Final action dates, F4 India: Jan 8, 2007 saved.")).toBeAttached();
  await page.goto("/app"); await expect(page.locator(".caseline", { hasText: "T. Wong" })).toBeVisible(); await expect(page.locator(".caseline", { hasText: "S. Rao" })).toHaveCount(0); // The same day is not earlier.

  // Invite a colleague, who joins from the link in the message.
  const guest = newEmail("guest");
  await openMenu(page); await page.locator("header").getByRole("link", { name: "Office", exact: true }).click(); await checkPage(page);
  // The zone came from the browser when the workspace was made.
  const zone = page.getByRole("combobox", { name: "Time zone" }); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
  await zone.selectOption("America/Los_Angeles"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible();
  await page.reload(); await expect(zone).toHaveValue("America/Los_Angeles");
  await page.getByLabel("Email of the person to invite").fill(guest); await button(page, "Invite").click(); await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage(); await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Elm Street Immigration" })).toBeVisible(); await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest"); await theirs.getByLabel("Password").fill(password); await button(theirs, "Create account and join").click();
  await expect(event(theirs, "Decided")).toContainText("L. Reyes");
  await theirs.goto("/app/settings");
  await expect(theirs.getByText("Pacific. An owner can change it.")).toBeVisible(); await expect(theirs.getByRole("combobox", { name: "Time zone" })).toHaveCount(0);
  await expect(button(theirs, "Delete office")).toHaveCount(0); await expect(button(theirs, "Leave office")).toBeVisible(); await other.close();

  // Forget the password, reset it from the message, and find the work still there.
  await openMenu(page); await button(page, "Sign out").click(); await page.waitForURL("**/");
  await page.goto("/forgot"); await page.getByLabel("Email").fill(email); await button(page, "Send me a link").click(); await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email))); await page.getByLabel("New password").fill("a brand new password"); await button(page, "Save new password").click(); await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password"); await expect(event(page, "Decided")).toContainText("L. Reyes");
  await page.goto("/app/settings"); const zip = page.waitForEvent("download"); await page.getByRole("link", { name: "Download everything" }).click(); expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await button(page, "Delete office").click(); await button(page, "Yes, delete office").click(); await page.waitForURL("**/welcome");
  expect(errors).toEqual([]); expect(outside).toEqual([]);
});

test("the sample fills every screen, for every case", async ({ page }) => {
  test.setTimeout(180_000);
  await sample(page); await expect(page.getByText("This is a sample office.")).toBeVisible();
  for (const name of ["The line went back", "No visas this month", "Date reached", "Filing date reached", "Something to look up first", "Decided"]) await expect(event(page, name)).toBeVisible();
  const links = async (path: string, start: string) => { await page.goto(path); return page.locator(`main a[href^='${start}']`).evaluateAll((l) => [...new Set(l.map((a) => a.getAttribute("href")!))].filter((h) => !/\/(new|import)$/.test(h))); };
  const cases = await links("/app/cases", "/app/cases/"), others = [...await links("/app/bulletins", "/app/bulletins/"), ...await links("/app/letters", "/app/letters/"), ...await links("/app/languages", "/app/languages/")];
  expect(cases.length).toBe(26); expect(others.length).toBeGreaterThan(9);
  for (const path of ["/app", "/app/cases", "/app/cases/new", `${cases[0]}/edit`, "/app/import", "/app/bulletins", "/app/bulletins/new", "/app/letters", "/app/languages", "/app/history", "/app/settings", ...others]) { await page.goto(path); await checkPage(page); }
  const said = new Set<string>();
  for (const path of cases) { await page.goto(path); await checkPage(page); said.add(await page.locator(".nowbox h2").innerText()); }
  expect(said.size).toBeGreaterThan(4);
});

test("checking the sample's new bulletin changes the month", async ({ page }) => {
  await sample(page); await page.getByRole("link", { name: "Check February 2027" }).click();
  const cell = page.getByLabel("Final action dates, F3, Mexico"); await expect(cell).toHaveValue(""); await cell.fill("01jul02"); await cell.blur();
  await expect(page.getByText("still empty")).toHaveCount(0); await confirm(page);
  await expect(page.getByLabel("Bulletin", { exact: true })).toHaveValue("2027-02");
  await expect(page.getByText(/Nobody has recorded which table USCIS named for February 2027/)).toBeVisible();
  await page.getByRole("link", { name: "Record it" }).click(); await page.getByRole("radio", { name: "Dates for filing" }).check();
  const where = page.getByLabel(/^The page where you read it/); await where.fill("https://example.com/"); await button(page, "Save").click(); await expect(page.getByRole("alert").filter({ hasText: /uscis\.gov/ })).toBeVisible();
  await where.fill("https://www.uscis.gov/visabulletininfo"); await button(page, "Save").click(); await expect(page.getByText(/recorded: dates for filing/)).toBeVisible();
  await page.goto("/app"); await expect(page.getByText(/Nobody has recorded/)).toHaveCount(0);
  await page.getByLabel("Bulletin", { exact: true }).selectOption("December 2026"); await page.waitForURL(/month=2026-12/); await expect(page.getByText(/made-up December 2026 bulletin/)).toBeVisible();
  await page.goto("/app/bulletins"); await page.getByRole("link", { name: "February 2027" }).click(); await button(page, "Remove").click(); await button(page, /^Yes, remove/i).click(); await page.waitForURL("**/app/bulletins"); await expect(page.getByRole("link", { name: "February 2027" })).toHaveCount(0);
});

test("a bulletin can be typed, and a page without tables says so", async ({ page }) => {
  await signUp(page); await page.goto("/app/bulletins/new");
  await page.getByLabel("The whole bulletin").fill("Dear reader, the weather is nice."); await button(page, "Read the tables").click(); await expect(page.locator("[data-part=error]").filter({ hasText: /\w/ })).toBeVisible();
  await page.getByLabel("Type the tables").check(); await page.getByLabel("Month of the bulletin").fill("2027-01"); await button(page, "Start typing").click(); await page.waitForURL(/\/app\/bulletins\/(?!new)/);
  await expect(page.getByText("50 cells are still empty.")).toBeVisible(); await checkPage(page);
  const c = page.getByLabel("Dates for filing, F2A, India"); await c.fill("C"); await c.blur(); await expect(page.getByText("49 cells are still empty.")).toBeVisible();
  const u = page.getByLabel("Final action dates, F3, Philippines"); await u.fill("U"); await u.blur(); await expect(page.getByText("48 cells are still empty.")).toBeVisible();
});

test("a case: every category, column, place and language, then change, close, open and delete", async ({ page }) => {
  test.setTimeout(150_000);
  await sample(page); await page.goto("/app/cases/new");
  const options = async (label: string | RegExp) => (await page.getByLabel(label).locator("option:not([disabled])").allInnerTexts());
  const cats = await options("Category"), cols = await options(/^Column in the bulletin/), places = await options("Where will they apply?"), langs = await options("Language for letters");
  expect([cats.length, cols.length, places.length, langs.length]).toEqual([5, 5, 3, 5]);
  for (let i = 0; i < 5; i++) {
    await page.goto("/app/cases/new"); await page.getByLabel("Client").fill(`Case ${i}`); await page.getByLabel("Category").selectOption(cats[i]); await page.getByLabel(/^Column in the bulletin/).selectOption(cols[i]); await page.getByLabel(/^Priority date/).fill("2012-03-0" + (i + 1)); await page.getByLabel("Where will they apply?").selectOption(places[i % 3]); await page.getByLabel("Language for letters").selectOption(langs[i]);
    await button(page, "Add case").click(); await page.waitForURL(/\/app\/cases\/(?!new)/); await expect(heading(page, `Case ${i}`)).toBeVisible(); await expect(page.locator(".facts")).toContainText(langs[i]); await expect(page.locator(".nowbox h2")).toContainText("January 2027");
  }
  await page.getByRole("link", { name: "Change case" }).click(); await page.getByLabel(/A child on this case is near 21/).check(); await page.getByLabel("Note (optional)").fill("Ask about the aunt."); await button(page, "Save changes").click();
  await expect(page.getByText("Ask about the aunt.")).toBeVisible(); await expect(page.getByText(/child .*near 21/i).first()).toBeVisible();
  await page.getByRole("link", { name: "Change case" }).click(); await button(page, "Close case").click(); await page.waitForURL(/cases\/[^/]+$/);
  await page.goto("/app/cases"); await expect(page.getByRole("link", { name: "Case 4" })).toHaveCount(0);
  await page.getByLabel("Show", { exact: true }).selectOption({ index: 1 }); await button(page, "Show").click(); await page.getByRole("link", { name: "Case 4" }).click();
  await page.getByRole("link", { name: "Change case" }).click(); await button(page, "Open again").click(); await page.waitForURL(/cases\/[^/]+$/);
  await page.getByRole("link", { name: "Change case" }).click(); await button(page, "Delete case").click(); await button(page, /^Yes, delete/).click(); await page.waitForURL("**/app/cases"); await expect(page.getByRole("link", { name: "Case 4" })).toHaveCount(0);
  await page.getByLabel("Find").fill("Case 2"); await button(page, "Show").click(); await expect(page.getByText("1 case shown.")).toBeVisible();
  await page.goto("/app/cases"); await page.getByLabel("Category").selectOption("F3"); await page.getByLabel("Column").selectOption("Philippines"); await button(page, "Show").click(); await expect(page.locator("tbody tr").first()).toContainText("F3 Philippines");
});

test("a letter in each language, and one thrown away", async ({ page }) => {
  await sample(page);
  for (const [name, words] of [["English", "priority date"], ["Spanish", "fecha de prioridad"], ["Tagalog", "priority date"], ["Chinese (simplified)", "优先日期"], ["Hindi", "प्राथमिकता तिथि"]]) {
    await openCase(page, "Lin Yating"); await page.getByLabel("Letter in").selectOption(name); await button(page, "Draft letter").click(); await page.waitForURL(/\/app\/letters\/.+/);
    await expect(page.getByLabel("Letter", { exact: true })).toHaveValue(new RegExp(words, "i")); await checkPage(page);
  }
  const url = page.url(); await button(page, "Delete draft").click(); await button(page, /^Yes, delete/).click(); await page.waitForURL("**/app/letters"); expect((await page.goto(url))!.status()).toBe(404);
});

test("somebody in the office checks a language, and takes the check back", async ({ page }) => {
  await sample(page); await page.goto("/app/languages"); await page.getByRole("link", { name: "Hindi", exact: true }).click();
  await page.getByLabel("Something should change").check(); await page.getByLabel(/^What should change/).fill("Use a simpler word."); await page.getByLabel(/^Your name/).fill("Asha"); await page.getByLabel("I speak Hindi").check(); await button(page, "Save what I found").click();
  await page.waitForURL("**/app/languages"); await expect(page.getByText("Use a simpler word.")).toBeVisible();
  await page.getByRole("link", { name: "Hindi", exact: true }).click(); await button(page, "Clear check").click(); await button(page, /^Yes/).click(); await page.waitForURL("**/app/languages"); await expect(page.getByText("Use a simpler word.")).toHaveCount(0);
});

test("the waiting room answers for each category, column and date", async ({ page }) => {
  await page.goto("/"); const ticket = page.locator(".ticket"), slider = ticket.getByRole("slider"), groups = ticket.locator("fieldset"), said = new Set<string>();
  expect(await groups.count()).toBe(2);
  for (let c = 0; c < 5; c++) for (let k = 0; k < 5; k++) { await groups.nth(0).locator("label").nth(c).click(); await groups.nth(1).locator("label").nth(k).click(); for (const v of [await slider.getAttribute("min"), await slider.getAttribute("max")]) { await slider.fill(v!); const t = await ticket.innerText(); expect(t).not.toMatch(/NaN|undefined|null/); said.add(t); } }
  expect(said.size).toBeGreaterThan(20); await checkPage(page);
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/");
  const menu = button(page, "Menu"), link = page.locator("header").getByRole("link", { name: "Pricing" });
  if (info.project.name !== "phone") { await expect(menu).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden(); expect((await page.locator("header").boundingBox())!.height).toBeLessThan(80);
  await menu.click(); await checkPage(page);
  await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(menu).toBeFocused();
  await menu.click(); await link.click(); await page.waitForURL("**/pricing");
  await page.goto("/contact"); await page.getByLabel("Your name").fill("Sam"); await page.getByLabel("Email").fill("sam@example.com"); await page.getByLabel("Message").fill("Hello there"); await button(page, "Send message").click();
  await expect(page.getByText("Your message is saved")).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in"); await page.getByLabel("Email").fill("nobody@example.com"); await page.getByLabel("Password").fill("not the password"); await button(page, "Sign in").click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of ["/", "/how-it-works", "/method", "/pricing", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) { await page.goto(path); await checkPage(page); }
  await page.goto("/pricing"); const n = page.getByLabel(/Family cases waiting/), on = page.locator(".price-plans .on"); for (const [v, name] of [["100", "Desk"], ["120", "Firm"], ["500", "Firm"], ["2000", "Large"]]) { await n.fill(v); await expect(on).toContainText(name); }
  await signUp(page);
  for (const path of ["/app", "/app/cases", "/app/cases/new", "/app/import", "/app/bulletins", "/app/bulletins/new", "/app/letters", "/app/languages", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});

test("a turn that was missed is still on the list next month, until somebody decides", async ({ page }) => {
  await signUp(page, "Owner", "Elm Street Immigration");
  await page.goto("/app/import"); await page.getByLabel("Or paste the rows").fill("Name,File,Preference,Country of birth,Priority date,Location,Language\nAna Vale,1,F4,India,2007-01-08,Abroad,English\nSimon Hart,2,F1,Philippines,2013-08-30,Abroad,English\n");
  await button(page, "Add 2 cases").click(); await expect(page.getByText("2 added.")).toBeVisible();
  const stay = sampleGrid(2);
  for (const [month, grid] of [["2027-04", sampleGrid(1)], ["2027-05", stay], ["2027-06", stay]] as const) { await paste(page, bulletinText(month, grid)); await confirm(page); }
  await expect(heading(page, "2 cases need someone")).toBeVisible();
  await expect(event(page, "Date reached")).toContainText("Ana Vale"); await expect(event(page, "The line went back")).toContainText("Simon Hart");
  await expect(page.getByText("Here since the May 2027 bulletin. Nobody has written down a decision.")).toHaveCount(2); await checkPage(page);
  await page.getByRole("link", { name: "Simon Hart" }).click(); await expect(page.locator(".nowbox")).toContainText("Since the May 2027 bulletin."); await checkPage(page);
  await page.locator(".nowbox").getByRole("button", { name: "Draft letter" }).click(); await page.waitForURL(/\/app\/letters\/.+/); await expect(page.getByLabel("Letter", { exact: true })).toHaveValue(/moved the date back/);
  await page.goto("/app"); await event(page, "Date reached").getByText("Write down the decision").click(); await event(page, "Date reached").getByLabel("What did you decide?").fill("Papers sent."); await event(page, "Date reached").getByRole("button", { name: "Save decision" }).click();
  await expect(heading(page, "1 case needs someone")).toBeVisible(); await expect(event(page, "Decided")).toContainText("Papers sent.");
  await page.goto("/app?month=2027-05"); await expect(event(page, "Decided")).toContainText("in June 2027"); await expect(heading(page, "1 case needs someone")).toBeVisible();
});
