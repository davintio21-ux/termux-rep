#!/usr/bin/env node
// lapor.js — dapin report Termux (banner Kaneki)
// Fix: Api.account.ReportPeer (report akun/peer) + contacts.ResolveUsername (accessHash valid)
require("dotenv").config();
const fs = require("fs");
const { TelegramClient, Api } = require("telegram");
const { StringSession } = require("telegram/sessions");
const { render } = require("./banner.js");

const API_ID = Number(process.env.API_ID);
const API_HASH = process.env.API_HASH;
const DELAY_MS = Number(process.env.DELAY_MS || 2000);
const MAX_CAP = Number(process.env.MAX_CAP || 500);

const REASONS = {
  spam: () => new Api.InputReportReasonSpam(),
  fake: () => new Api.InputReportReasonFake(),
};

function loadSessions() {
  if (!fs.existsSync("users.json")) return [];
  try {
    const a = JSON.parse(fs.readFileSync("users.json", "utf8"));
    return Array.isArray(a) ? a.filter((x) => typeof x === "string" && x.length > 50) : [];
  } catch (_) { return []; }
}

function bar(done, total) {
  const f = total > 0 ? Math.min(20, Math.round((done / total) * 20)) : 0;
  return "▰".repeat(f) + "▱".repeat(20 - f);
}

async function resolvePeer(client, target) {
  const clean = String(target).replace(/^@/, "").trim();

  try {
    const r = await client.invoke(new Api.contacts.ResolveUsername({ username: clean }));
    if (r.users && r.users.length > 0) {
      const u = r.users[0];
      return new Api.InputPeerUser({ userId: u.id, accessHash: u.accessHash });
    }
    if (r.chats && r.chats.length > 0) {
      const c = r.chats[0];
      if (c.accessHash !== undefined) {
        return new Api.InputPeerChannel({ channelId: c.id, accessHash: c.accessHash });
      }
    }
  } catch (_) {}

  try {
    const ent = await client.getEntity(clean);
    if (ent && ent.id && ent.accessHash !== undefined) return ent;
  } catch (_) {}

  return null;
}

async function processOne(session, idx, target, perSession, overallCap, stats, reasonObj) {
  if (stats.ok >= overallCap) return;

  const client = new TelegramClient(new StringSession(session), API_ID, API_HASH, {
    connectionRetries: 5,
    timeout: 30,
    useIPV6: false,
    autoReconnect: true,
  });

  try {
    await client.connect();
    if (!(await client.isUserAuthorized())) {
      stats.dead++;
      console.log(`[sesi ${idx + 1}] unauthorized -> DEAD`);
      return;
    }

    const peer = await resolvePeer(client, target);
    if (!peer) {
      stats.fail++;
      console.log(`[sesi ${idx + 1}] resolve gagal (username tidak ditemukan / bot / channel privat)`);
      return;
    }

    for (let n = 0; n < perSession; n++) {
      if (stats.ok >= overallCap) break;
      try {
        const res = await client.invoke(
          new Api.account.ReportPeer({
            peer,
            reason: reasonObj,
            message: "report",
          })
        );
        if (res) {
          stats.ok++;
          console.log(`[sesi ${idx + 1}] ${n + 1}/${perSession} -> OK (${stats.ok}/${overallCap})`);
        } else {
          stats.fail++;
          console.log(`[sesi ${idx + 1}] ${n + 1}/${perSession} -> FALSE`);
        }
        const done = stats.ok + stats.fail + stats.dead;
        console.log(`    ${bar(done, overallCap)} ${done}/${overallCap} | OK ${stats.ok} FAIL ${stats.fail} DEAD ${stats.dead}`);
        await new Promise((r) => setTimeout(r, DELAY_MS));
      } catch (e) {
        const em = e.errorMessage || e.message || "";
        const m = em.match(/FLOOD_WAIT_(\d+)/);
        if (m) {
          const wait = parseInt(m[1], 10) + 1;
          stats.fail++;
          console.log(`[sesi ${idx + 1}] floodwait ${wait}s`);
          await new Promise((r) => setTimeout(r, wait * 1000));
          break;
        }
        if (em.includes("PEER_FLOOD")) {
          stats.fail++;
          console.log(`[sesi ${idx + 1}] peerflood -> stop sesi`);
          break;
        }
        if (/SESSION_REVOKED|AUTH_KEY_UNREGISTERED/.test(em)) {
          stats.dead++;
          console.log(`[sesi ${idx + 1}] sesi mati`);
          break;
        }
        stats.fail++;
        console.log(`[sesi ${idx + 1}] error: ${em}`);
        break;
      }
    }
  } catch (e) {
    stats.fail++;
    console.log(`[sesi ${idx + 1}] error umum: ${e.message}`);
  } finally {
    try { await client.disconnect(); } catch (_) {}
  }
}

async function reportTarget(target, count, reasonKey) {
  if (!REASONS[reasonKey]) {
    console.error(`❌ Reason tidak valid: ${reasonKey}. Pakai spam atau fake.`);
    return;
  }
  const sessions = loadSessions();
  if (!sessions.length) {
    console.error("❌ users.json kosong. Jalankan dulu: node gen_session.js");
    return;
  }
  const perSession = Math.max(1, Math.ceil(count / sessions.length));
  const overallCap = Math.min(count, MAX_CAP);
  const stats = { ok: 0, fail: 0, dead: 0 };
  const reasonObj = REASONS[reasonKey]();

  console.log(`\n=== REPORT ${target} | count=${count} | reason=${reasonKey} | sessions=${sessions.length} | perSession=${perSession} | delay=${DELAY_MS}ms ===`);

  for (let i = 0; i < sessions.length; i++) {
    if (stats.ok >= overallCap) break;
    await processOne(sessions[i], i, target, perSession, overallCap, stats, reasonObj);
  }

  console.log(`\n=== SELESAI ===`);
  console.log(`Target : ${target}`);
  console.log(`OK     : ${stats.ok}`);
  console.log(`FAIL   : ${stats.fail}`);
  console.log(`DEAD   : ${stats.dead}`);
}

(async () => {
  const banner = await render(78, 30).catch(() => null);
  if (banner) console.log(banner);

  if (!API_ID || !API_HASH) {
    console.error("Isi API_ID dan API_HASH di .env dulu");
    process.exit(1);
  }
  const args = process.argv.slice(2);
  if (!args.length) {
    console.log("Usage:");
    console.log("  node lapor.js @username 500 spam");
    console.log("  node lapor.js @username 10 fake");
    console.log("  node lapor.js --all");
    process.exit(0);
  }

  if (args[0] === "--all") {
    if (!fs.existsSync("targets.txt")) {
      console.error("targets.txt tidak ada. Format: @username jumlah reason");
      process.exit(1);
    }
    const lines = fs.readFileSync("targets.txt", "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    for (const line of lines) {
      const [t, c, r] = line.split(/\s+/);
      if (!t) continue;
      await reportTarget(t, parseInt(c, 10) || 1, (r || "spam").toLowerCase());
      await new Promise((res) => setTimeout(res, 5000));
    }
    process.exit(0);
  }

  const target = args[0];
  const count = Math.min(parseInt(args[1], 10) || 1, MAX_CAP);
  const reason = (args[2] || "spam").toLowerCase();
  await reportTarget(target, count, reason);
})();
