/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Waitbook",
  /** Short, lower case. Used for cookies and file names. */
  slug: "waitbook",
  port: 5220,
  trialDays: 30,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 5, storageMb: 50, cases: 500 } } as Plan,
  plans: [
    { id: "desk", name: "Desk", monthly: 39, currency: "USD", stripePriceEnv: "STRIPE_PRICE_DESK", limits: { members: 2, storageMb: 100, cases: 100 } },
    { id: "firm", name: "Firm", monthly: 89, currency: "USD", stripePriceEnv: "STRIPE_PRICE_FIRM", limits: { members: 10, storageMb: 500, cases: 500 } },
    { id: "large", name: "Large", monthly: 149, currency: "USD", stripePriceEnv: "STRIPE_PRICE_LARGE", limits: { members: 40, storageMb: 1000, cases: 2000 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["text/csv", "text/plain", "application/pdf"],
  },
};
