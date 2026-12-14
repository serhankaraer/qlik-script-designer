#!/usr/bin/env node
/**
 * Şifreli bundle'ı (qlik-script-designer.bundle.enc) çözüp orijinal dosya/klasör yapısına açar.
 * Bağımlılık gerektirmez (Node.js 16+, yalnızca yerleşik crypto/zlib).
 *
 * Şifreleme: AES-256-GCM (256 bit anahtar, 96 bit rastgele IV, 128 bit doğrulama etiketi), içerik önce gzip'lenir.
 * Başlık satırları da doğrulamaya dahildir (AAD); dosyanın tek baytı değişirse çözme reddedilir.
 *
 * Anahtar (32 bayt; base64 ya da 64 karakter hex) şu sırayla aranır:
 *   1) --anahtar-dosyasi <dosya>
 *   2) QSD_BUNDLE_KEY ortam değişkeni
 *   3) bundle'ın yanındaki ya da bulunduğunuz klasördeki qsd-bundle.key
 * Anahtar repoya konmaz (.gitignore'da).
 *
 * Kullanım:
 *   node unbundle.js [bundle] [hedef-klasör] [--force] [--anahtar-dosyasi <dosya>]
 *   node unbundle.js                                  # qlik-script-designer.bundle.enc -> ./qlik-script-designer
 *   node unbundle.js qlik-script-designer.bundle.enc . --force
 *   node unbundle.js --coz <bundle.enc> <bundle.txt>   # yalnızca çöz, düz bundle metnini yaz
 *   node unbundle.js --sifrele <bundle.txt> <bundle.enc>   # düz bundle'ı şifrele
 *   node unbundle.js --anahtar-uret [dosya]           # yeni rastgele anahtar (varsayılan qsd-bundle.key)
 *
 * Şifresiz eski .txt bundle'lar da açılır.
 * Açtıktan sonra: cd <hedef> && npm install && npm test
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const START = '<<<<<<<<<< BUNDLE FILE: ';
const END = '<<<<<<<<<< BUNDLE END: ';
const TAIL = ' >>>>>>>>>>';
const MAGIC = 'QSD-BUNDLE-ENC v1';
const KEY_FILE = 'qsd-bundle.key';

const args = process.argv.slice(2);
const opt = (f) => {
  const i = args.indexOf(f);
  return i >= 0 ? args[i + 1] : undefined;
};
const VALUE_FLAGS = ['--anahtar-dosyasi'];
const pos = args.filter((a, i) => !a.startsWith('--') && !VALUE_FLAGS.includes(args[i - 1]));

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

function parseKey(text, from) {
  const t = String(text).trim();
  let k;
  if (/^[0-9a-f]{64}$/i.test(t)) k = Buffer.from(t, 'hex');
  else if (/^[A-Za-z0-9+/=_-]+$/.test(t)) k = Buffer.from(t.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  if (!k || k.length !== 32) fail(`Anahtar geçersiz (${from}): 32 baytlık base64 ya da 64 karakter hex olmalı.`);
  return k;
}

function loadKey(bundlePath) {
  const f = opt('--anahtar-dosyasi');
  if (f) {
    if (!fs.existsSync(f)) fail(`Anahtar dosyası yok: ${f}`);
    return parseKey(fs.readFileSync(f, 'utf8'), f);
  }
  if (process.env.QSD_BUNDLE_KEY) return parseKey(process.env.QSD_BUNDLE_KEY, 'QSD_BUNDLE_KEY');
  const adaylar = [bundlePath ? path.join(path.dirname(path.resolve(bundlePath)), KEY_FILE) : null, path.resolve(KEY_FILE)].filter(Boolean);
  for (const a of adaylar) if (fs.existsSync(a)) return parseKey(fs.readFileSync(a, 'utf8'), a);
  fail(`Anahtar bulunamadı. --anahtar-dosyasi <dosya>, QSD_BUNDLE_KEY ya da ${KEY_FILE} dosyası verin.`);
}

function encrypt(plain, key) {
  const iv = crypto.randomBytes(12);
  const head = [MAGIC, 'alg: aes-256-gcm', 'icerik: gzip', `iv: ${iv.toString('base64')}`];
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  c.setAAD(Buffer.from(head.join('\n'), 'utf8'));
  const data = Buffer.concat([c.update(zlib.gzipSync(Buffer.from(plain, 'utf8'), { level: 9 })), c.final()]);
  const tag = c.getAuthTag();
  const b64 = data.toString('base64').replace(/(.{76})/g, '$1\n');
  return `${head.join('\n')}\ntag: ${tag.toString('base64')}\n\n${b64}\n`;
}

function decrypt(text, key) {
  const t = text.replace(/\r\n/g, '\n');
  const sep = t.indexOf('\n\n');
  if (sep < 0) fail('Şifreli bundle biçimi bozuk.');
  const headLines = t.slice(0, sep).split('\n');
  if (headLines[0] !== MAGIC) fail('Şifreli bundle değil.');
  const h = Object.fromEntries(headLines.slice(1).map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
  if (h.alg !== 'aes-256-gcm') fail(`Desteklenmeyen algoritma: ${h.alg}`);
  const aad = headLines.filter((l) => !l.startsWith('tag:')).join('\n');
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(h.iv, 'base64'));
  d.setAAD(Buffer.from(aad, 'utf8'));
  d.setAuthTag(Buffer.from(h.tag, 'base64'));
  let out;
  try {
    out = Buffer.concat([d.update(Buffer.from(t.slice(sep + 2).replace(/\s+/g, ''), 'base64')), d.final()]);
  } catch {
    fail('Çözülemedi: anahtar yanlış ya da dosya değiştirilmiş.');
  }
  return (h.icerik === 'gzip' ? zlib.gunzipSync(out) : out).toString('utf8');
}

function readBundleText(file) {
  if (!fs.existsSync(file)) fail(`Bundle bulunamadı: ${file}`);
  const raw = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
  return raw.startsWith(MAGIC) ? decrypt(raw, loadKey(file)) : raw;
}

// ------------------------------------------------------------------ yardımcı komutlar
if (args.includes('--anahtar-uret')) {
  const out = pos[0] || KEY_FILE;
  if (fs.existsSync(out) && !args.includes('--force')) fail(`${out} zaten var (üzerine yazmak için --force).`);
  fs.writeFileSync(out, crypto.randomBytes(32).toString('base64') + '\n', { mode: 0o600 });
  console.log(`Yeni anahtar yazıldı: ${out}  (repoya koymayın, güvenli yoldan paylaşın)`);
  process.exit(0);
}
if (args.includes('--sifrele')) {
  const [inp, out] = pos;
  if (!inp || !out) fail('Kullanım: node unbundle.js --sifrele <bundle.txt> <bundle.enc> [--anahtar-dosyasi <dosya>]');
  fs.writeFileSync(out, encrypt(fs.readFileSync(inp, 'utf8'), loadKey(inp)));
  console.log(`Şifrelendi: ${out}`);
  process.exit(0);
}
if (args.includes('--coz')) {
  const [inp, out] = pos;
  if (!inp || !out) fail('Kullanım: node unbundle.js --coz <bundle.enc> <bundle.txt> [--anahtar-dosyasi <dosya>]');
  fs.writeFileSync(out, readBundleText(inp));
  console.log(`Çözüldü: ${out}`);
  process.exit(0);
}

// ------------------------------------------------------------------ aç
const force = args.includes('--force');
const bundleFile = pos[0] || (fs.existsSync('qlik-script-designer.bundle.enc') ? 'qlik-script-designer.bundle.enc' : 'qlik-script-designer.bundle.txt');
const target = path.resolve(pos[1] || 'qlik-script-designer');

const lines = readBundleText(bundleFile).replace(/\r\n/g, '\n').split('\n');

let written = 0;
let skipped = 0;
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (!line.startsWith(START) || !line.endsWith(TAIL)) continue;
  const rel = line.slice(START.length, line.length - TAIL.length);
  const endMarker = `${END}${rel}${TAIL}`;
  const endIdx = lines.indexOf(endMarker, i + 1);
  if (endIdx < 0) fail(`Bitiş işareti yok: ${rel}`);

  // Güvenlik: hedef klasörün dışına yazmayı engelle
  const dest = path.resolve(target, rel);
  if (path.isAbsolute(rel) || !dest.startsWith(target + path.sep)) {
    console.error(`Geçersiz yol atlandı: ${rel}`);
    i = endIdx;
    continue;
  }

  const content = lines.slice(i + 1, endIdx).join('\n');
  if (fs.existsSync(dest) && !force) {
    console.warn(`Zaten var, atlandı (üzerine yazmak için --force): ${rel}`);
    skipped++;
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content, 'utf8');
    written++;
  }
  i = endIdx;
}

console.log(`${written} dosya yazıldı${skipped ? `, ${skipped} atlandı` : ''} -> ${target}`);
if (written + skipped === 0) fail('Bundle içinde dosya bulunamadı.');
