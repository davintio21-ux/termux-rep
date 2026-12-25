# termux-rep

Telegram report CLI berbasis GramJS, dijalankan di Termux. Banner Kaneki Ken.

## Fitur

- Login MTProto via OTP (StringSession disimpan di `users.json`)
- Report akun via `Api.messages.Report`
- Banner ASCII otomatis dari `kaneki.jpg`
- Progress bar + counter `OK / FAIL / DEAD`
- Penanganan `FLOOD_WAIT`, `PEER_FLOOD`, `SESSION_REVOKED`
- Mode `--all` membaca daftar target dari `targets.txt`

## Instalasi

```bash
pkg update && pkg upgrade -y
pkg install nodejs git -y
git clone https://github.com/davintio21-ux/termux-rep.git
cd termux-rep
npm install
cp .env.example .env
nano .env
