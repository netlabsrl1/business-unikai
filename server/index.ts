import cors from "cors";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config";
import { router } from "./routes";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../dist");
const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(router);
app.use(express.static(publicDir));

app.get("/health", (_request, response) => {
  response.json({ ok: true, service: "business.unikai.it", module: "smsotp-gateway" });
});

app.get("*", (request, response, next) => {
  if (request.path.startsWith("/api/")) {
    next();
    return;
  }
  response.sendFile(path.join(publicDir, "index.html"));
});

app.listen(config.port, () => {
  console.info(`business.unikai.it API in ascolto su http://localhost:${config.port}`);
});
