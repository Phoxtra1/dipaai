#!/usr/bin/env node
/** Amineva: token-protected, localhost-only command shell. Never deploy publicly. */
import http from "node:http";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { WebSocketServer, WebSocket } from "ws";

const port = Number(process.env.PORT || 7681);
const host = "127.0.0.1";
const token = crypto.randomBytes(32).toString("hex");
const origins = new Set((process.env.AMINEVA_ALLOWED_ORIGINS || "http://localhost:8080,https://id-preview--ee1ce7db-6a16-4b80-98ea-3f7ed8f5401a.lovable.app,https://odeneho-ai-chat.lovable.app").split(",").map((value) => value.trim()));
const shells = {
  default: process.platform === "win32" ? ["powershell.exe", ["-NoLogo", "-NoProfile", "-Command", "-"]] : [process.env.SHELL || "/bin/bash", []],
  bash: ["bash", []],
  powershell: [process.platform === "win32" ? "powershell.exe" : "pwsh", ["-NoLogo", "-NoProfile", "-Command", "-"]],
  ubuntu: process.platform === "win32" ? ["wsl.exe", ["-d", "Ubuntu", "--", "bash"]] : ["/bin/bash", []],
};
const server = http.createServer((_req, res) => { res.writeHead(200, { "Content-Type": "text/plain" }); res.end("Amineva local command bridge. Authentication required.\n"); });
const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
server.on("upgrade", (request, socket, head) => {
  const url = new URL(request.url || "/", `http://${host}:${port}`);
  const supplied = Buffer.from(url.searchParams.get("token") || "");
  const expected = Buffer.from(token);
  if (!origins.has(request.headers.origin) || supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
    socket.end("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n"); return;
  }
  const choice = url.searchParams.get("shell") || "default";
  if (!Object.hasOwn(shells, choice)) { socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n"); return; }
  wss.handleUpgrade(request, socket, head, (ws) => {
    const [binary, args] = shells[choice];
    const shell = spawn(binary, args, { cwd: process.cwd(), env: process.env, detached: process.platform !== "win32", stdio: ["pipe", "pipe", "pipe"] });
    const send = (chunk) => { if (ws.readyState === WebSocket.OPEN) ws.send(String(chunk)); };
    send(`Amineva connected · ${binary} · ${process.cwd()}\nCommand shell (no interactive TTY). Git, Bash and installed tools run on this machine.\n`);
    shell.stdout.on("data", send);
    shell.stderr.on("data", send);
    shell.on("error", () => { send(`Shell ${binary} is not installed or could not start. Choose an installed shell.\n`); ws.close(); });
    shell.stdin.on("error", () => ws.close());
    shell.on("exit", (code) => { send(`\n[shell exited: ${code ?? 0}]\n`); ws.close(); });
    ws.on("message", (data, binaryMessage) => {
      if (binaryMessage) { ws.close(1003); return; }
      const command = data.toString();
      if (command === "\x03") {
        try { if (process.platform === "win32") shell.kill("SIGINT"); else process.kill(-shell.pid, "SIGINT"); } catch { /* Already exited. */ }
      } else if (shell.stdin.writable) shell.stdin.write(command);
    });
    const cleanup = () => { try { if (process.platform === "win32") shell.kill(); else process.kill(-shell.pid, "SIGTERM"); } catch { /* Already exited. */ } };
    ws.on("close", cleanup);
    ws.on("error", cleanup);
  });
});
server.listen(port, host, () => {
  console.log("Amineva local terminal ready. Keep the connection URL private.");
  console.log(`ws://${host}:${server.address().port}?token=${token}`);
  console.log("Run this bridge in the folder you want to work in. Shells must be installed locally.");
});
