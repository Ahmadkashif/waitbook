import { product } from "@config";
import { api, download } from "@/server/api";
import { exportWorkspace } from "@/server/export";

export const GET = api(({ ws }) => {
  ws.record("workspace.exported");
  return download(exportWorkspace(ws.id), `${product.slug}-export-${new Date().toISOString().slice(0, 10)}.zip`, "application/zip");
}, { owner: true, always: true });
