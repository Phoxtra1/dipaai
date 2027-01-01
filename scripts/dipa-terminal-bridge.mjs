#!/usr/bin/env node
/**
 * Dipa Local Terminal Bridge
 *
 * Bridges Dipa's right-side vertical Terminal panel to a real local shell
 * (PowerShell on Windows, $SHELL/bash on macOS & Linux) over a localhost-only
 * WebSocket so you can run git, gh, code, npm, and node from Dipa.
 *
 * Security:
 * - Binds strictly to 127.0.0.1 (never exposed to your network)
 * - Requires a random one-time session token printed on startup
 *
 * Usage:
 *   node scripts/dipa-terminal-bridge.mjs
 *   PORT=7681 node scripts/dipa-terminal-bridge.mjs
 */

import http from "node:http";
import crypto from "node:crypto";
import { spawn } from "node:child_process";

const PORT = Number(process.env.PORT || 7681);
const HOST = "127.0.0.1";
const TOKEN = process.env.DIPA_TERMINAL_TOKEN || crypto.randomBytes(16).toString("hex");
const SHELL =
  process.platform === "win32"
    ? process.env.ComSpec || "powershell.exe"
    : process.env.SHELL || "/bin/bash";
const SHELL_ARGS =
  process.platform === "win32" && SHELL.toLowerCase().includes("powershell")
    ? ["-NoLogo", "-NoProfile"]
    : [];

const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

function encodeTextFrame(text) {
  const payload = Buffer.from(text, "utf8");
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function encodePongFrame(payload = Buffer.alloc(0)) {
  return Buffer.concat([Buffer.from([0x8a, payload.length]), payload]);
}

function decodeFrames(buffer) {
  const messages = [];
  let offset = 0;
  while (offset + 2 <= buffer.length) {
    const first = buffer[offset];
    const second = buffer[offset + 1];
    const opcode = first & 0x0f;
    const masked = (second & 0x80) !== 0;
    let len = second & 0x7f;
    let headerLen = 2;

    if (len === 126) {
      if (offset + 4 > buffer.length) break;
      len = buffer.readUInt16BE(offset + 2);
      headerLen = 4;
    } else if (len === 127) {
      if (offset + 10 > buffer.length) break;
      len = Number(buffer.readBigUInt64BE(offset + 2));
      headerLen = 10;
    }

    const maskLen = masked ? 4 : 0;
    if (offset + headerLen + maskLen + len > buffer.length) break;

    const mask = masked
      ? buffer.subarray(offset + headerLen, offset + headerLen + 4)
      : null;
    const raw = buffer.subarray(
      offset + headerLen + maskLen,
      offset + headerLen + maskLen + len
    );
    const data = Buffer.from(raw);
    if (mask) {
      for (let i = 0; i < data.length; i++) data[i] ^= mask[i % 4];
    }

    messages.push({ opcode, data });
    offset += headerLen + maskLen + len;
  }
  return { messages, remaining: buffer.subarray(offset) };
}

const server = http.createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Dipa Local Terminal Bridge is running. Connect via WebSocket with your token.\n");
});

server.on("upgrade", (req, socket) => {
  const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);
  const suppliedToken = url.searchParams.get("token");
  if (!suppliedToken || suppliedToken !== TOKEN) {
    socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
    socket.destroy();
    return;
  }

  const key = req.headers["sec-websocket-key"];
  if (!key) {
    socket.destroy();
    return;
  }

  const accept = crypto
    .createHash("sha1")
    .update(`${key}${WS_GUID}`)
    .digest("base64");

  socket.write(
    [
      "HTTP/1.1 101 Switching Protocols",
      "Upgrade: websocket",
      "Connection: Upgrade",
      `Sec-WebSocket-Accept: ${accept}`,
      "\r\n",
    ].join("\r\n")
  );

  const shell = spawn(SHELL, SHELL_ARGS, {
    cwd: process.cwd(),
    env: process.env,
    stdio: ["pipe", "pipe", "pipe"],
  });

  const safeSend = (chunk) => {
    if (!socket.destroyed && chunk.length > 0) {
      socket.write(encodeTextFrame(chunk.toString("utf8")));
    }
  };

  safeSend(`Connected to ${SHELL} in ${process.cwd()}\n`);
  shell.stdout.on("data", safeSend);
  shell.stderr.on("data", safeSend);
  shell.on("exit", (code) => {
    safeSend(`\n[shell exited with code ${code ?? 0}]\n`);
    socket.end();
  });

  let leftover = Buffer.alloc(0);
  socket.on("data", (chunk) => {
    leftover = Buffer.concat([leftover, chunk]);
    const { messages, remaining } = decodeFrames(leftover);
    leftover = remaining;
    for (const { opcode, data } of messages) {
      if (opcode === 0x8) {
        socket.end();
        break;
      } else if (opcode === 0x9) {
        socket.write(encodePongFrame(data));
      } else if (opcode === 0x1) {
        const text = data.toString("utf8");
        if (text === "\x03") {
          try {
            shell.kill("SIGINT");
          } catch {
            // ignore
          }
        } else {
          shell.stdin.write(text);
        }
      }
    }
  });

  const cleanup = () => {
    try {
      shell.kill();
    } catch {
      // ignore
    }
  };
  socket.on("close", cleanup);
  socket.on("error", cleanup);
});

server.listen(PORT, HOST, () => {
  console.log("────────────────────────────────────────────────────────");
  console.log("  Dipa Local Terminal Bridge ready");
  console.log(`  Shell : ${SHELL}`);
  console.log(`  CWD   : ${process.cwd()}`);
  console.log(`  URL   : ws://${HOST}:${PORT}?token=${TOKEN}`);
  console.log("────────────────────────────────────────────────────────");
});
