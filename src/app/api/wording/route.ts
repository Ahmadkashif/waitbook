import { wordings } from "@/product/wording";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ wordings: wordings(ws.data) }));
