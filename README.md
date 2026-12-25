# termux-rep

Telegram report CLI berbasis GramJS, dijalankan di Termux. Banner Kaneki Ken.

## Fitur
- Login MTProto via OTP (StringSession disimpan di `users.json`)
- Report akun via `Api.messages.ReportRequest`
- Banner ASCII otomatis dari `kaneki.jpg`
- Counter OK/FAIL/DEAD, penanganan FLOOD_WAIT / PEER_FLOOD

## Instalasi
```bash
pkg update && pkg upgrade -y
pkg install nodejs -y
git clone https://github.com/davintio21-ux/termux-rep.git
cd termux-rep
npm install
cp .env.example .env
nano .env
