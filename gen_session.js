#!/usr/bin/env node
require("dotenv").config();
const fs = require("fs");
const readline = require("readline");
const { TelegramClient } = require("telegram");
const { StringSession } = require("telegram/sessions");

const API_ID = Number(process.env.API_ID);
const API_HASH = process.env.API_HASH;
if (!API_ID || !API_HASH) {
  console.error("Isi API_ID dan API_HASH di .env dulu");
  process.exit(1);
}

(async () => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q) => new Promise((r) => rl.question(q, r));

  const client = new TelegramClient(new StringSession(""), API_ID, API_HASH, {
    connectionRetries: 5,
    useIPV6: false,
    autoReconnect: true,
  });

  console.log("⏳ connecting...");
  await client.connect();
  await client.start({
    phoneNumber: async () => await ask("Nomor (+628...): "),
    phoneCode: async () => await ask("Kode OTP (dari chat Telegram): "),
    password: async () => await ask("Password 2FA (Enter jika tidak ada): "),
    onError: (e) => console.log("err:", e.message),
  });

  const me = await client.getMe();
  const s = client.session.save();

  let arr = [];
  if (fs.existsSync("users.json")) {
    try { arr = JSON.parse(fs.readFileSync("users.json", "utf8")); } catch (_) {}
  }
  if (!arr.includes(s)) arr.push(s);
  fs.writeFileSync("users.json", JSON.stringify(arr, null, 2));

  console.log(`✅ Login sukses: ${me.firstName || ""} (${me.id})`);
  console.log(`✅ Session tersimpan di users.json. Total session: ${arr.length}`);
  await client.disconnect();
  rl.close();
})();
