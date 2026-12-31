export const newCase = (client: string, extra: Record<string, unknown> = {}) => ({ client, category: "F4", column_code: "IN", priority: "2009-01-01", ...extra });
