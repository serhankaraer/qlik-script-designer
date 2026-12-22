/*
 * QVD silme testi (qlik-script-designer). Silme zincirinin her adımını sırayla dener, nerede takıldığını yazar.
 * Verdiğiniz QVD SİLİNMEZ, içeriği değişmez. Ajan anahtarı ekrana yazılmaz. Ek paket gerekmez (Node 12.16+).
 *
 * 1) Tasarımcı sunucusunda ("server" klasöründe, "npm run build" sonrası):
 *      node qvd-sil-test.js "lib://QVD/Klasor/Dosya.qvd" "SIRKET\kullanici" [--gruplar "GRUP1;GRUP2"]
 *    Ayarları, yetkiyi, ajana erişimi ve ajanın yolu çözüp çözmediğini dener. Silme isteği yalnızca
 *    var olmayan, rastgele adlı bir dosya için gönderilir.
 *
 * 2) Qlik sunucusunda (ajan.js'in yanına kopyalayıp, ajanı çalıştıran hesapla):
 *      node qvd-sil-test.js "lib://QVD/Klasor/Dosya.qvd" [ajan.config.json yolu]
 *    Klasör izinlerini ve dosya kilidini dener. Bunun için QVD'nin klasöründe küçük bir deneme dosyası oluşturur,
 *    çöp klasörüne taşır ve kaldırır.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');
const http = require('http');
const https = require('https');
const crypto = require('crypto');

let ilkHata = null;
const baslik = (m) => console.log('\n' + m);
const tamam = (m) => console.log('  [TAMAM] ' + m);
const bilgi = (m) => console.log('          ' + m);
const uyari = (m) => console.log('  [UYARI] ' + m);
function hata(m, cozum) {
  console.log('  [HATA ] ' + m);
  if (cozum) console.log('          Çözüm: ' + cozum);
  if (!ilkHata) ilkHata = { m, cozum };
}
const anahtarIzi = (k) => (k ? `${k.length} karakter, izi ${crypto.createHash('sha256').update(k).digest('hex').slice(0, 8)}` : '(boş)');
const denemeAdi = () => `__qsd-silme-testi-${crypto.randomBytes(8).toString('hex')}.qvd`;

const args = process.argv.slice(2);
let gruplar = [];
const gi = args.indexOf('--gruplar');
if (gi >= 0) {
  gruplar = String(args[gi + 1] || '').split(';').map((x) => x.trim()).filter(Boolean);
  args.splice(gi, 2);
}
const yol = String(args[0] || '').trim();

function istek(taban, secenek, method, yolu, anahtar, govde) {
  const u = new URL(taban.replace(/\/$/, '') + yolu);
  const body = govde ? JSON.stringify(govde) : undefined;
  return new Promise((resolve, reject) => {
    const headers = { 'x-qsd-anahtar': anahtar, 'Content-Type': 'application/json', 'x-qsd-kullanici': 'qvd-sil-test' };
    if (body) headers['Content-Length'] = Buffer.byteLength(body);
    const r = (u.protocol === 'https:' ? https : http).request(u, Object.assign({ method, headers, timeout: 15000 }, secenek), (res) => {
      const p = [];
      res.on('data', (d) => p.push(d));
      res.on('end', () => {
        const metin = Buffer.concat(p).toString('utf8');
        let veri = null;
        try {
          veri = JSON.parse(metin);
        } catch (e) {
          /* JSON değil */
        }
        resolve({ kod: res.statusCode, veri, metin });
      });
    });
    r.on('timeout', () => r.destroy(new Error('15 saniyede yanıt gelmedi')));
    r.on('error', reject);
    r.end(body);
  });
}
const hataKodu = (y) => (y.veri && y.veri.hata && y.veri.hata.kod) || '';
const hataMetni = (y) => (y.veri && y.veri.hata && y.veri.hata.mesaj) || y.metin.slice(0, 200);

function son() {
  baslik('SONUÇ');
  if (ilkHata) {
    console.log('  Takıldığı ilk yer: ' + ilkHata.m);
    if (ilkHata.cozum) console.log('  Çözüm: ' + ilkHata.cozum);
    process.exitCode = 1;
  } else console.log('  Bu tarafta takılan bir adım bulunmadı.');
}

function yolKontrol() {
  if (!/^lib:\/\/[^/]+\/.+\.qvd$/i.test(yol)) {
    hata(`Yol geçersiz: ${yol}`, 'lib://Bağlantı/klasör/dosya.qvd biçiminde ve düz bölü (/) ile verin; yalnızca .qvd silinebilir.');
    return false;
  }
  return true;
}

// ================================================================== 1) tasarımcı sunucusu
async function tasarimci() {
  console.log('QVD silme testi: TASARIMCI SUNUCUSU TARAFI');
  const { loadConfig } = require(path.join(__dirname, 'dist', 'config'));
  const politika = require(path.join(__dirname, 'dist', '_core', 'policy'));
  const cfg = loadConfig(__dirname);
  const a = cfg.ajan || { mod: 'kapali' };

  baslik('1) Ajan ayarı (config/default.json + config/local.json + ortam değişkenleri)');
  bilgi(`node        = ${process.version}`);
  bilgi(`ajan.mod    = ${a.mod}${process.env.QSD_AJAN_MODE ? '   (QSD_AJAN_MODE ortam değişkeninden)' : ''}`);
  bilgi(`ajan.url    = ${a.url || '(boş)'}`);
  bilgi(`anahtar     = ${anahtarIzi(a.anahtar)}${process.env.QSD_AJAN_ANAHTAR ? '   (QSD_AJAN_ANAHTAR ortam değişkeninden)' : ''}`);
  const ajanVar = a.mod === 'http';
  if (ajanVar) tamam('ajan.mod = http');
  else if (a.mod === 'mock') hata('ajan.mod = mock: deneme modunda gerçek dosya silinmez.', 'Qlik sunucusuna ajanı kurup ajan.mod değerini "http" yapın.');
  else
    hata(
      `ajan.mod = ${a.mod}: bu modda QVD silme yok. Dosya sistemine yalnızca Qlik sunucusundaki ajan erişir.`,
      'agent klasörünü Qlik sunucusuna kurun (node ajan.js); config/local.json içinde ajan.mod = "http", ajan.url ve ajan.anahtar verip tasarımcıyı yeniden başlatın.',
    );
  if (ajanVar && (!a.url || !a.anahtar)) hata('ajan.url ya da ajan.anahtar boş.', 'İkisini de config/local.json içinde doldurun.');

  baslik('2) Yol ve kullanıcı yetkisi');
  bilgi(`yol         = ${yol}`);
  const yolTamam = yolKontrol();
  const kullanici = String(args[1] || cfg.auth.devUser || '').trim();
  const pf = cfg.auth.policyFile;
  bilgi(`yetki       = ${pf}`);
  if (!kullanici) uyari('Kullanıcı verilmedi, yetki denenmedi. İkinci parametre olarak tasarımcıda görünen kullanıcı adını verin.');
  else if (!fs.existsSync(pf)) hata('Yetki dosyası bulunamadı.', 'Tasarımcıyı bir kez başlatın ya da auth.policyFile ayarını düzeltin.');
  else {
    const dosya = JSON.parse(fs.readFileSync(pf, 'utf8'));
    const pol = politika.resolvePolicy(dosya, kullanici, gruplar);
    const satir = Object.keys(dosya.kullanicilar || {}).find((k) => k.toLowerCase() === kullanici.toLowerCase());
    bilgi(`kullanıcı   = ${kullanici}   (yetki.json'da kendi satırı ${satir ? 'var' : 'yok'})`);
    bilgi(`gruplar     = ${gruplar.join('; ') || '(verilmedi)'}`);
    bilgi(`roller      = ${pol.roles.join(', ') || '(yok)'}`);
    bilgi(`yazma yolları = ${pol.writePaths.join(', ') || '(yok)'}`);
    if (!satir && !gruplar.length && Object.keys(dosya.adGruplari || {}).length)
      uyari('Yetkiniz AD grubundan geliyorsa --gruplar "GRUP1;GRUP2" ile verin; yoksa aşağıdaki yetki sonucu yanıltıcı olabilir.');

    const baglanti = (/^lib:\/\/([^/]+)/i.exec(yol) || [])[1] || '';
    const kural = (pol.kurallar || []).filter((k) => k.eylemler.includes('delete') && k.kaynak.indexOf('Files_') === 0);
    for (const k of kural) bilgi(`kural       = ${k.etki} delete ${k.kaynak}`);
    if (pol.canDelete) tamam('Rolde silme: true var, dosya seçicide çöp kutusu simgesi görünür.');
    else if (kural.some((k) => k.etki === 'grant'))
      hata('Silme yetkisi yalnızca Files_ kuralından geliyor. Sunucu kabul eder ama ekranda silme simgesi çıkmaz.', 'Rolde "silme": true yapın (/admin > Roller).');
    else hata('Kullanıcının rollerinde silme yetkisi yok; silme simgesi görünmez.', 'Rolde "silme": true yapın (/admin > Roller).');
    if (yolTamam) {
      if (politika.pathAllowed(yol, pol, true)) tamam('Klasör, yazma yolları içinde.');
      else hata('Klasör, kullanıcının yazma yolları içinde değil.', 'Klasörü rolün yazmaYollari listesine ekleyin.');
      if (typeof politika.izin === 'function') {
        if (politika.izin(pol, 'delete', `Files_${baglanti}`, pol.canDelete)) tamam(`Files_${baglanti} için silme izni var.`);
        else if (pol.canDelete) hata(`Files_${baglanti} için silmeyi bir kural engelliyor.`, '/admin > Kurallar içinde bu kuralı düzeltin.');
      }
    }
  }

  if (!ajanVar || !a.url || !a.anahtar) return bilgi('\n          Ajan ayarı eksik olduğu için 3-5. adımlar denenmedi.');

  baslik('3) Ajana ağ erişimi');
  const u = new URL(a.url);
  const port = Number(u.port) || (u.protocol === 'https:' ? 443 : 80);
  const ag = await new Promise((resolve) => {
    const s = net.connect({ host: u.hostname, port });
    s.setTimeout(8000, () => (s.destroy(), resolve({ code: 'ZAMAN_ASIMI', message: '8 saniyede bağlanamadı' })));
    s.on('connect', () => (s.destroy(), resolve(null)));
    s.on('error', resolve);
  });
  if (ag) {
    const c = {
      ENOTFOUND: 'Sunucu adı çözülemiyor; ajan.url içindeki adı düzeltin.',
      ECONNREFUSED: 'Sunucuya ulaşıldı ama bu portu dinleyen yok; ajanın çalıştığını ve port ayarını kontrol edin.',
      ZAMAN_ASIMI: 'Qlik sunucusunun güvenlik duvarında bu portu açtırın.',
    };
    return hata(`${u.hostname}:${port} adresine bağlanılamadı: ${ag.code || ''} ${ag.message}`, c[ag.code] || 'Adresi, portu ve güvenlik duvarını kontrol edin.');
  }
  tamam(`${u.hostname}:${port} açık`);

  baslik('4) Ajan yanıtı ve anahtar');
  const sec = u.protocol === 'https:' ? { rejectUnauthorized: a.rejectUnauthorized !== false } : {};
  if (u.protocol === 'https:' && a.caFile) sec.ca = fs.readFileSync(a.caFile);
  let y;
  try {
    y = await istek(a.url, sec, 'GET', '/saglik', a.anahtar);
  } catch (e) {
    return hata(`Ajan yanıt vermedi: ${e.code || ''} ${e.message}`, 'http/https farkını (ajan.config.json > tls) ve ajan.caFile sertifikasını kontrol edin.');
  }
  if (y.kod === 401) return hata('Ajan anahtarı kabul etmedi (401).', 'local.json > ajan.anahtar ile ajan.config.json > anahtar aynı olmalı. Testi iki tarafta çalıştırıp anahtar izlerini karşılaştırın.');
  if (y.kod === 403) return hata(`Ajan bu sunucuyu reddetti (403): ${hataMetni(y)}`, 'Tasarımcı sunucusunun IP adresini ajan.config.json > izinliIstemciler listesine ekleyin.');
  if (!y.veri || !y.veri.ok) return hata(`Beklenmeyen yanıt (${y.kod}): ${hataMetni(y)}`, 'Bu adreste QSD ajanı yerine başka bir servis ya da proxy olabilir.');
  tamam(`Ajan çalışıyor, sürüm ${y.veri.surum}`);
  bilgi(`tanımlı bağlantılar = ${(y.veri.baglantilar || []).join(', ') || '(yok)'}   QRS = ${y.veri.qrs ? 'ayarlı' : 'ayarlı değil'}`);

  if (!yolTamam) return;
  baslik('5) Ajanın silme adresi (aynı klasörde, var olmayan rastgele adlı bir dosyayla)');
  const deneme = yol.slice(0, yol.lastIndexOf('/') + 1) + denemeAdi();
  bilgi(`istek       = ${deneme}`);
  for (const [ad, method, adres, govde] of [
    ['Dosya seçici (POST)', 'POST', '/dosya/sil', { yol: deneme, neden: 'qvd-sil-test' }],
    ['DeleteQvd bileşeni (GET)', 'GET', `/dosya/sil?yol=${encodeURIComponent(deneme)}`, undefined],
  ]) {
    try {
      y = await istek(a.url, sec, method, adres, a.anahtar, govde);
    } catch (e) {
      hata(`${ad}: ${e.message}`, 'Ajanın konsol çıktısına bakın.');
      continue;
    }
    const kod = hataKodu(y);
    if (kod === 'YOK' && /Dosya bulunamad/.test(hataMetni(y))) tamam(`${ad}: ajan yolu çözdü ve beklenen "dosya bulunamadı" yanıtını verdi.`);
    else {
      const c = {
        BAGLANTI_YOK: 'ajan.config.json > baglantilar içine bağlantı adını ve gerçek klasörünü ekleyin.',
        YASAK: 'ajan.config.json > silme.izinliBaglantilar listesine bağlantıyı ekleyin ya da listeyi boş bırakın.',
        QRS: 'ajan.config.json > qrs ayarını düzeltin ya da bağlantıyı baglantilar içine elle yazın.',
      };
      hata(`${ad}: ${y.kod} ${kod} ${hataMetni(y)}`, c[kod] || 'Ajanın konsol çıktısına bakın.');
    }
  }
  uyari('Bu yanıt, klasörün ya da dosyanın ajandan görülebildiğini kanıtlamaz: ajan klasörü göremediğinde de "bulunamadı" der.');
  bilgi('Klasör izni ve dosya kilidi için aynı betiği Qlik sunucusunda, ajan.js\'in yanında da çalıştırın.');
}

// ================================================================== 2) Qlik sunucusu
async function ajanTarafi() {
  console.log('QVD silme testi: QLIK SUNUCUSU (AJAN) TARAFI');
  const ajan = require(path.join(__dirname, 'ajan.js'));
  const cfgDosya = path.resolve(args[1] || path.join(__dirname, 'ajan.config.json'));

  baslik('1) Ajan ayarı');
  bilgi(`node        = ${process.version}`);
  bilgi(`hesap       = ${process.env.USERDOMAIN ? process.env.USERDOMAIN + '\\' : ''}${os.userInfo().username}   (ajanı çalıştıran hesapla aynı olmalı)`);
  bilgi(`config      = ${cfgDosya}`);
  if (!fs.existsSync(cfgDosya)) return hata('ajan.config.json yok.', 'ajan.config.ornek.json dosyasını ajan.config.json adıyla kopyalayıp düzenleyin.');
  let cfg;
  try {
    cfg = ajan.configYukle(cfgDosya);
  } catch (e) {
    return hata(`Config okunamadı: ${e.message}`, 'JSON içinde ters bölüleri çift yazın: "\\\\\\\\sunucu\\\\klasor".');
  }
  bilgi(`anahtar     = ${anahtarIzi(cfg.anahtar)}`);
  if (!cfg.anahtar || cfg.anahtar.indexOf('BURAYA') === 0) hata('Anahtar ayarlanmamış; ajan bu halde başlamaz.', 'Uzun, rastgele bir anahtar yazın ve aynısını tasarımcıya da verin.');
  else tamam('Config okundu');

  baslik('2) Ajan çalışıyor mu');
  const tls = !!(cfg.tls && cfg.tls.certFile);
  const yerel = !cfg.host || cfg.host === '0.0.0.0' || cfg.host === '::' ? '127.0.0.1' : cfg.host;
  try {
    // Yalnızca bu makinedeki ajana gidilir; sertifika adı 127.0.0.1 ile eşleşmeyeceği için denetlenmez.
    const y = await istek(`${tls ? 'https' : 'http'}://${yerel}:${cfg.port}`, tls ? { rejectUnauthorized: false } : {}, 'GET', '/saglik', cfg.anahtar);
    if (y.veri && y.veri.ok) tamam(`Ajan ${cfg.port} portunda çalışıyor, sürüm ${y.veri.surum}`);
    else if (y.kod === 401) hata('Çalışan ajan bu config\'teki anahtarı kabul etmiyor.', 'Config değiştikten sonra ajanı yeniden başlatın.');
    else if (y.kod === 403) uyari('Ajan çalışıyor; izinliIstemciler listesi bu makineyi içermediği için yanıt 403.');
    else hata(`Beklenmeyen yanıt: ${y.kod} ${hataMetni(y)}`, 'Bu portu başka bir program kullanıyor olabilir.');
  } catch (e) {
    hata(`Ajan ${cfg.port} portunda yanıt vermiyor: ${e.code || e.message}`, 'Ajanı başlatın: node ajan.js');
  }

  baslik('3) Yol ve gerçek klasör');
  bilgi(`yol         = ${yol}`);
  if (!yolKontrol()) return;
  let y;
  try {
    y = await ajan.uygulama(cfg).yollar.coz(yol);
  } catch (e) {
    return hata(`Yol çözülemedi: ${e.kod || ''} ${e.message}`, 'ajan.config.json > baglantilar içine bağlantı adını ve gerçek klasörünü ekleyin.');
  }
  bilgi(`gerçek yol  = ${y.tam}`);
  const s = cfg.silme;
  if (s.izinliBaglantilar.length && !s.izinliBaglantilar.some((b) => b.toLowerCase() === y.baglanti.toLowerCase()))
    hata(`"${y.baglanti}" silme.izinliBaglantilar listesinde yok (${s.izinliBaglantilar.join(', ')}).`, 'Bağlantıyı listeye ekleyin ya da listeyi boş bırakın.');
  else tamam('Bu bağlantıda silme açık');
  if (s.uzantilar.map((x) => x.toLowerCase()).indexOf('.qvd') < 0) hata('silme.uzantilar içinde .qvd yok.', 'Listeye ".qvd" ekleyin.');
  if (y.goreli.split('/')[0] === s.copKlasoru) hata('Dosya çöp klasöründe; ajan buradan silmez.', 'Çöp klasörü dışındaki bir dosyayı deneyin.');
  const klasor = path.dirname(y.tam);
  try {
    fs.readdirSync(klasor);
    tamam('Klasör okunuyor');
  } catch (e) {
    return hata(
      `Klasör okunamıyor: ${e.code} ${klasor}`,
      e.code === 'ENOENT'
        ? 'Klasör yolu yanlış ya da bu hesap göremiyor. Z: gibi ağ sürücüleri serviste görünmez, \\\\sunucu\\klasor biçimini kullanın.'
        : 'Ajanı çalıştıran hesaba bu klasörde Değiştir (Modify) izni verin.',
    );
  }

  baslik('4) Dosya');
  try {
    const st = fs.statSync(y.tam);
    if (!st.isFile()) hata('Bu yol bir dosya değil.');
    else {
      tamam(`Dosya bulundu, ${st.size} bayt, son değişiklik ${st.mtime.toISOString()}`);
      try {
        // r+ içeriği değiştirmez; yazma izni yoksa ya da dosya başka programda kilitliyse hata verir.
        fs.closeSync(fs.openSync(y.tam, 'r+'));
        tamam('Dosya yazma için açılabiliyor, kilitli görünmüyor');
      } catch (e) {
        hata(
          `Dosya yazma için açılamadı: ${e.code}`,
          e.code === 'EBUSY'
            ? 'Dosyayı başka bir program kullanıyor (çalışan reload, yedekleme, antivirüs). Reload bitince yeniden deneyin.'
            : 'Dosya salt okunur, kilitli ya da hesabın izni yok. Dosya özelliklerini ve Değiştir (Modify) iznini kontrol edin.',
        );
      }
    }
  } catch (e) {
    hata(`Dosya bulunamadı: ${e.code}`, 'Dosya adını kontrol edin; dosya daha önce silinmiş de olabilir.');
  }

  baslik('5) Çöpe taşıma denemesi (geçici deneme dosyasıyla)');
  const kaynak = path.join(klasor, denemeAdi());
  const copKok = path.join(y.kok, s.copKlasoru);
  const copAlt = path.join(copKok, 'qsd-silme-testi-' + crypto.randomBytes(4).toString('hex'));
  const hedef = path.join(copAlt, path.basename(kaynak));
  const copVardi = fs.existsSync(copKok);
  const izinCozum = 'Ajanı çalıştıran hesaba bağlantının kök klasöründe Değiştir (Modify) izni verin (alt klasörler dahil).';
  let adim = 'Deneme dosyası oluşturma';
  try {
    fs.writeFileSync(kaynak, 'qsd silme testi', { flag: 'wx' });
    tamam('Klasöre dosya yazılabiliyor');
    adim = `Çöp klasörü oluşturma (${copKok})`;
    fs.mkdirSync(copAlt, { recursive: true });
    tamam(`Çöp klasörü kullanılabiliyor: ${copKok}`);
    adim = 'Çöpe taşıma';
    fs.renameSync(kaynak, hedef);
    tamam('Deneme dosyası çöpe taşındı');
  } catch (e) {
    hata(
      `${adim} başarısız: ${e.code} ${e.message}`,
      e.code === 'EXDEV' ? 'QVD klasörü ile çöp klasörü farklı disk ya da paylaşımda; ajan bu durumda taşıyamaz, ajanda düzeltme gerekir.' : izinCozum,
    );
  }
  const temizle = (is, p) => {
    if (!fs.existsSync(p)) return;
    try {
      is(p);
    } catch (e) {
      uyari(`Geçici öğe kaldırılamadı, elle silin: ${p} (${e.code})`);
    }
  };
  temizle(fs.unlinkSync, kaynak);
  temizle(fs.unlinkSync, hedef);
  temizle(fs.rmdirSync, copAlt);
  if (!copVardi) temizle(fs.rmdirSync, copKok);

  baslik('6) Silme kaydı (audit)');
  try {
    fs.closeSync(fs.openSync(s.auditDosyasi, 'a'));
    tamam(`Yazılabiliyor: ${s.auditDosyasi}`);
  } catch (e) {
    hata(`Audit dosyasına yazılamıyor: ${e.code} ${s.auditDosyasi}`, 'Hesaba bu klasörde yazma izni verin. Bu durumda dosya çöpe taşınır ama ekranda hata görünür.');
  }
}

(async () => {
  const ajanda = fs.existsSync(path.join(__dirname, 'ajan.js'));
  const sunucuda = fs.existsSync(path.join(__dirname, 'dist', 'config.js'));
  if (!yol || (!ajanda && !sunucuda)) {
    console.log('Kullanım:');
    console.log('  Tasarımcı "server" klasöründe : node qvd-sil-test.js "lib://QVD/Klasor/Dosya.qvd" "SIRKET\\kullanici" [--gruplar "GRUP1;GRUP2"]');
    console.log('  Qlik sunucusunda, ajan.js yanında: node qvd-sil-test.js "lib://QVD/Klasor/Dosya.qvd" [ajan.config.json]');
    if (yol) console.log('\nBu klasörde ne dist/config.js ne de ajan.js var. Dosyayı doğru klasöre koyun; server klasöründe önce "npm run build" çalıştırın.');
    process.exitCode = 1;
    return;
  }
  try {
    await (ajanda ? ajanTarafi() : tasarimci());
  } catch (e) {
    hata(`Beklenmeyen hata: ${(e && e.stack) || e}`);
  }
  son();
})();
