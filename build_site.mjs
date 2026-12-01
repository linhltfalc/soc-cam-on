// Ma hoa video cam on. Video khoa bang 1 khoa ngau nhien; khoa nay duoc "boc" bang 2 chia:
//   - ma_truy_cap.txt : ma ngan de go tay (du phong)
//   - ma_qr.txt       : chuoi ngau nhien dai, nam trong QR sau dau # (quet la vao xem luon)
// Doi ma: sua/xoa file ma roi chay lai:  node build_site.mjs   (xoa ma_qr.txt -> tao chuoi moi, phai lam lai QR)
// Tuy chon: node build_site.mjs "<duong dan video>"
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes, randomInt, pbkdf2Sync, createCipheriv } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
// mac dinh: doan 'con cam on cut' cat lai tu video goc o kho doc 720x1280 (giay 9.967 -> 14.033)
const SRC = process.argv[2] || join(HERE, 'con_cam_on_doc.mp4');
const OUT = join(HERE, 'docs');
const ITER = 600000;
const norm = s => s.trim().normalize('NFC').toLowerCase();   // cung cach chuan hoa voi trang web

const code = norm(readFileSync(join(HERE, 'ma_truy_cap.txt'), 'utf8'));
if (code.length < 4) throw new Error('Ma truy cap qua ngan');
const qrFile = join(HERE, 'ma_qr.txt');
if (!existsSync(qrFile)) {
  const A = 'abcdefghjkmnpqrstuvwxyz23456789';
  writeFileSync(qrFile, Array.from({ length: 16 }, () => A[randomInt(A.length)]).join(''));
}
const qr = norm(readFileSync(qrFile, 'utf8'));

const gcm = (key, iv, data) => {
  const c = createCipheriv('aes-256-gcm', key, iv);
  return Buffer.concat([c.update(data), c.final(), c.getAuthTag()]);   // Web Crypto can tag noi o cuoi
};
const dek = randomBytes(32), iv = randomBytes(12);
const data = readFileSync(SRC);
writeFileSync(join(OUT, 'video.enc'), gcm(dek, iv, data));

// chuoi QR dai, ngau nhien (~79 bit) -> khong can lam cham, mo tuc thi; ma go tay ngan -> lam cham manh
const slot = (kind, secret, iter) => {
  const salt = randomBytes(16), wiv = randomBytes(12);
  const kek = pbkdf2Sync(Buffer.from(secret, 'utf8'), salt, iter, 32, 'sha256');
  return { kind, iter, salt: salt.toString('base64'), iv: wiv.toString('base64'), key: gcm(kek, wiv, dek).toString('base64') };
};
writeFileSync(join(OUT, 'video.json'), JSON.stringify({
  v: 2, iter: ITER, iv: iv.toString('base64'), type: 'video/mp4', slots: [slot('qr', qr, 2000), slot('ma', code, ITER)],
}));
console.log(`OK: ${data.length} byte -> docs/video.enc`);
console.log(`Duoi link cho QR: ?k=${qr}`);
