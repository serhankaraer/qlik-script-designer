/*
 * Qlik kullanıcı yetkisi testi (qlik-script-designer). Giriş yapan kullanıcının kimliğiyle Qlik'e bağlanmanın
 * sizin ortamınızda çalışıp çalışmadığını dener. Tasarımcının "server" klasöründe, "npm run build" sonrası çalıştırın;
 * tasarımcının kendi ayarlarını ve sertifikalarını kullanır. Eski sürümde de çalışır.
 *
 *   node qlik-yetki-test.js "SIRKET\kullanici"                   liste, bağlantı ve QMC kaydı
 *   node qlik-yetki-test.js "SIRKET\kullanici" <appId>           + o uygulamanın script'i ve yetkileri
 *   node qlik-yetki-test.js "SIRKET\kullanici" <appId> --yaz     + script'in sonuna bir yorum satırı yazar, sonra eski haline döndürür
 *
 * --yaz verilmezse hiçbir şey değiştirilmez. --yaz yalnız deneme uygulamasında kullanılmalı: script önce bu klasöre
 * yedeklenir, kullanıcının kimliğiyle değiştirilir, servis kullanıcısıyla okunup gerçekten kaydedildiği doğrulanır, geri alınır. Script metni, uygulama adları ve sertifikalar ekrana yazılmaz.
 * Lisansı olmayan ya da QMC'de kaydı olmayan kullanıcıyı denemek için o kullanıcının adını verin.
 */
'use strict';
const path = require('path');
const fs = require('fs');
const https = require('https');
const crypto = require('crypto');
const WebSocket = require('ws');

const args = process.argv.slice(2);
const yaz = args.includes('--yaz');
const [kullanici, appId] = args.filter((a) => a !== '--yaz');
const m = /^([^\\]+)\\([^\\;=]+)$/.exec(String(kullanici || '').trim());
if (!m || (appId && !/^[\w-]+$/.test(appId)) || (yaz && !appId)) {
  console.log('Kullanım: node qlik-yetki-test.js "SIRKET\\kullanici" [appId] [--yaz]');
  process.exit(1);
}

const { loadConfig } = require(path.join(__dirname, 'dist', 'config'));
const cfg = loadConfig(__dirname);
const a = cfg.qlik.auth;
const SURE = Math.min(cfg.qlik.requestTimeoutMs || 60000, 30000);

const sorunlar = [];
const baslik = (s) => console.log('\n' + s);
const tamam = (s) => console.log('  [TAMAM] ' + s);
const bilgi = (s) => console.log('          ' + s);
const hata = (s, cozum) => {
  console.log('  [HATA ] ' + s);
  if (cozum) console.log('          Bakılacak yer: ' + cozum);
  sorunlar.push(s);
};

const tls = {};
if (a.type === 'cert')
  for (const [k, f] of [['ca', a.caFile], ['cert', a.certFile], ['key', a.keyFile]]) {
    const p = path.isAbsolute(f) ? f : path.join(a.certDir, f);
    if (!fs.existsSync(p)) {
      console.log(`Sertifika bulunamadı: ${p}`);
      process.exit(1);
    }
    tls[k] = fs.readFileSync(p);
  }

const esleme = Object.entries((cfg.qlik.kullaniciYetkisi || {}).dizinler || {}).find(([k]) => k.toLowerCase() === m[1].toLowerCase());
const kisi = { dizin: (esleme && esleme[1]) || m[1], ad: m[2] };
const servis = { dizin: a.userDirectory, ad: a.userId };
const yazili = (k) => `${k.dizin}\\${k.ad}`;

/** Engine oturumu: is(cagir) bitince kapanır. */
function engine(kim, app, is) {
  return new Promise((resolve, reject) => {
    const headers = Object.assign({}, a.extraHeaders, { [a.headerName]: `UserDirectory=${kim.dizin}; UserId=${kim.ad}` });
    const ws = new WebSocket(cfg.qlik.engineUrl.replace('{appId}', encodeURIComponent(app)), Object.assign({ headers, rejectUnauthorized: a.rejectUnauthorized, handshakeTimeout: SURE }, tls));
    const bekleyen = new Map();
    let n = 0;
    let bitti = false;
    let sonBildirim = '';
    const bitir = (f, v) => {
      if (bitti) return;
      bitti = true;
      clearTimeout(t);
      ws.terminate();
      f(v);
    };
    const t = setTimeout(() => bitir(reject, new Error(`${SURE / 1000} saniyede yanıt gelmedi${sonBildirim}`)), SURE);
    ws.on('error', (e) => bitir(reject, e));
    ws.on('close', (kod, neden) => bitir(reject, new Error(`Engine bağlantıyı kapattı (${kod}${neden && neden.length ? ` ${neden}` : ''})${sonBildirim}`)));
    ws.on('message', (d) => {
      const y = JSON.parse(String(d));
      if (y.id === undefined) {
        // Engine'in kendiliğinden bildirdiği durum (ör. OnAuthenticationInformation, OnLicenseAccessDenied)
        if (y.method && y.method !== 'OnConnected') sonBildirim = `, son bildirim: ${y.method}`;
        return;
      }
      const b = bekleyen.get(y.id);
      bekleyen.delete(y.id);
      if (!b) return;
      if (y.error) b[1](new Error(`${y.error.message}${y.error.parameter ? `: ${y.error.parameter}` : ''} (kod ${y.error.code})${sonBildirim}`));
      else b[0](y.result);
    });
    const cagir = (handle, method, params) =>
      new Promise((ok, no) => {
        bekleyen.set(++n, [ok, no]);
        ws.send(JSON.stringify({ jsonrpc: '2.0', id: n, handle, method, params: params || [] }));
      });
    ws.on('open', () => is(cagir).then((v) => bitir(resolve, v), (e) => bitir(reject, e)));
  });
}

function qrs(yol, kim) {
  const x = crypto.randomBytes(8).toString('hex');
  const u = new URL(cfg.ajan.qrsUrl.replace(/\/$/, '') + yol);
  u.searchParams.set('xrfkey', x);
  return new Promise((resolve, reject) => {
    const r = https.get(
      u,
      Object.assign({ headers: { 'X-Qlik-Xrfkey': x, 'X-Qlik-User': kim ? `UserDirectory=${kim.dizin}; UserId=${kim.ad}` : cfg.ajan.qrsKullanici || 'UserDirectory=INTERNAL; UserId=sa_repository' }, rejectUnauthorized: a.rejectUnauthorized, timeout: SURE }, tls),
      (res) => {
        const p = [];
        res.on('data', (d) => p.push(d));
        res.on('end', () => {
          const s = Buffer.concat(p).toString('utf8');
          if (res.statusCode !== 200) return reject(new Error(`QRS ${res.statusCode} ${s.slice(0, 200)}`));
          try {
            resolve(JSON.parse(s));
          } catch (e) {
            reject(new Error('QRS yanıtı JSON değil'));
          }
        });
      },
    );
    r.on('timeout', () => r.destroy(new Error(`${SURE / 1000} saniyede yanıt gelmedi`)));
    r.on('error', reject);
  });
}

const liste = (kim) => engine(kim, 'engineData', async (c) => (await c(-1, 'GetDocList')).qDocList || []);
const baglantilar = (kim) =>
  engine(kim, 'engineData', async (c) => {
    const s = await c(-1, 'CreateSessionApp');
    return ((await c(s.qReturn.qHandle, 'GetConnections')).qConnections || []).map((x) => x.qName);
  });

const qrsVar = a.type === 'cert' && !!cfg.ajan && !!cfg.ajan.qrsUrl && !/sirket\.local/.test(cfg.ajan.qrsUrl);

async function kayit() {
  baslik("1) QMC'deki kullanıcı kaydı");
  if (!qrsVar) return bilgi('ajan.qrsUrl ya da sertifika ayarlı değil, bu adım atlandı.');
  try {
    const l = await qrs(`/qrs/user/full?filter=${encodeURIComponent(`userId eq '${kisi.ad.replace(/'/g, "''")}'`)}`);
    const dizinler = l.map((u) => u.userDirectory);
    const es = l.find((u) => String(u.userDirectory).toLowerCase() === kisi.dizin.toLowerCase());
    if (es) {
      tamam(`Kayıt var: ${es.userDirectory}\\${es.userId}`);
      if (es.inactive || es.blacklisted || es.removedExternally) hata('Kayıt etkin değil (inactive, blacklisted ya da removedExternally).', 'QMC > Users');
    } else if (dizinler.length)
      hata(`"${kisi.dizin}" dizininde kayıt yok, ama aynı kullanıcı şu dizinlerde var: ${dizinler.join(', ')}`, `config/local.json: qlik.kullaniciYetkisi.dizinler = {"${m[1]}": "${dizinler[0]}"}`);
    else hata("Bu kullanıcının QMC'de kaydı yok.", "QMC > Users; kullanıcı Hub'a bir kez girince ya da dizin eşitlenince oluşur.");
  } catch (e) {
    hata(`QRS okunamadı: ${e.message}`, 'ajan.qrsUrl ve 4242 portu');
  }
}

async function dene(ad, f, cozum) {
  try {
    return await f();
  } catch (e) {
    hata(`${ad}: ${e.message}`, cozum);
    return undefined;
  }
}

(async () => {
  console.log('Qlik kullanıcı yetkisi testi');
  bilgi(`node      = ${process.version}`);
  bilgi(`engineUrl = ${cfg.qlik.engineUrl}   (auth.type = ${a.type})`);
  bilgi(`servis    = ${yazili(servis)}`);
  bilgi(`kullanıcı = ${yazili(kisi)}${esleme ? `   (${m[1]} eşlemesiyle)` : ''}`);
  if (cfg.qlik.mode !== 'enigma') return hata('qlik.mode "mock": gerçek Qlik yok.', 'config/local.json');
  if (a.type === 'none') return hata('qlik.auth.type "none": kimlik gönderilemez.', 'sertifika ayarı (cert)');

  await kayit();

  baslik('2) Uygulama listesi');
  const ls = await dene('Servis kullanıcısı', () => liste(servis), "engineUrl, 4747 portu, sertifikalar. Bu adım çalışmıyorsa sorun kullanıcıda değildir.");
  if (!ls) return;
  tamam(`Servis kullanıcısı ${ls.length} uygulama görüyor.`);
  const lk = await dene('Kullanıcı', () => liste(kisi), 'dizin adı (1. adım), kullanıcının lisansı');
  if (lk) {
    tamam(`Kullanıcı ${lk.length} uygulama görüyor.`);
    if (!lk.length) hata('Liste boş.', 'dizin adı yanlış olabilir ya da kullanıcının hiçbir stream yetkisi yok');
    else if (lk.length === ls.length) bilgi("Sayılar aynı. Kullanıcı yönetici değilse kimliğin Qlik'e ulaşmadığından şüphelenin.");
  }

  baslik('3) Veri bağlantıları (oturum uygulamasında)');
  const bs = await dene('Servis kullanıcısı', () => baglantilar(servis));
  const bk = await dene('Kullanıcı', () => baglantilar(kisi), 'kullanıcının uygulama oluşturma yetkisi (QMC > Security rules, CreateApp) ve lisansı');
  if (qrsVar) {
    const bq = await dene("QRS'ten kullanıcının bağlantıları", () => qrs('/qrs/dataconnection', kisi));
    if (Array.isArray(bq)) bilgi(`QRS'e göre kullanıcı: ${bq.length} bağlantı, "Meta" ${bq.some((x) => String(x.name).toLowerCase() === 'meta') ? 'var' : 'yok'}`);
  }
  if (bs) bilgi(`Servis kullanıcısı: ${bs.length} bağlantı`);
  if (bk) {
    tamam(`Kullanıcı: ${bk.length} bağlantı${bk.length ? ` (${bk.join(', ')})` : ''}`);
    if (!bk.some((x) => x.toLowerCase() === 'meta')) hata('Kullanıcı "Meta" bağlantısını görmüyor; lineage yazan script\'i Engine ile reload edemez.', 'QMC > Data connections kuralı');
  }

  baslik('4) Uygulama');
  if (!appId) bilgi('appId verilmedi, atlandı.');
  else {
    const oku = (kim) =>
      engine(kim, appId, async (c) => {
        const h = (await c(-1, 'OpenDoc', [appId, '', '', '', true])).qReturn.qHandle;
        const script = (await c(h, 'GetScript')).qScript || '';
        return { script, meta: ((await c(h, 'GetAppLayout')).qLayout || {}).qMeta || {} };
      });
    const yazYetki = (v) => (Array.isArray(v) ? v.join(', ') || '(boş liste)' : '(bildirilmedi)');
    const rs = await dene('Servis kullanıcısı uygulamayı açamadı', () => oku(servis));
    const r = await dene('Kullanıcı uygulamayı açamadı', () => oku(kisi), "kullanıcının uygulamadaki yetkisi, section access'te kullanıcı satırı");
    if (r) {
      tamam(`Uygulama açıldı. Script: servis ${rs ? rs.script.length : '?'} karakter, kullanıcı ${r.script.length} karakter.`);
      if (rs && rs.script && !r.script) hata("Qlik script'i bu kullanıcıya göstermiyor (boş döndürüyor).", "kullanıcı uygulamanın sahibi değilse beklenen durum; QMC'de App.Object kuralı gerekir");
      else if (rs && !rs.script) hata("Uygulamanın script'i servis kullanıcısına da boş görünüyor.", "script'i olan bir uygulama seçin");

      bilgi('Yetkiler nereden okunabiliyor (üç kaynak):');
      const kaynaklar = [['Engine GetAppLayout', r.meta.privileges]];
      const satir = (lk || []).find((d) => d.qDocId === appId);
      kaynaklar.push(['Engine GetDocList  ', satir && satir.qMeta && satir.qMeta.privileges]);
      if (qrsVar) {
        const q = await dene('QRS uygulama kaydı', () => qrs(`/qrs/app/${appId}?privileges=true`, kisi));
        kaynaklar.push(['QRS app            ', q && q.privileges]);
        if (q) bilgi(`Sahip: ${q.owner && String(q.owner.userId).toLowerCase() === kisi.ad.toLowerCase() ? 'bu kullanıcı' : 'başkası'}, yayınlanmış: ${q.published ? 'evet' : 'hayır'}`);
      }
      for (const [k, v] of kaynaklar) bilgi(`  ${k}: ${yazYetki(v)}`);
      bilgi(`  GetAppLayout qMeta alanları: ${Object.keys(r.meta).join(', ') || '(yok)'}`);
      bilgi(`  GetDocList qMeta alanları  : ${satir ? Object.keys(satir.qMeta || {}).join(', ') || '(yok)' : '(uygulama listede yok)'}`);
      if (!kaynaklar.some(([, v]) => Array.isArray(v))) hata('Hiçbir kaynak yetki bildirmedi.', 'bu çıktıyı proje sohbetinde paylaşın');
      if (!yaz) bilgi('Yazma denenmedi (--yaz ile denenir).');
      else if (!r.script) hata('Script boş göründüğü için yazma denenmedi.', 'script\'i olan bir deneme uygulaması seçin');
      else {
        const yedek = path.join(__dirname, `yetki-test-yedek-${appId}-${Date.now()}.qvs`);
        fs.writeFileSync(yedek, r.script, 'utf8');
        bilgi(`Yedek: ${yedek}`);
        const ek = `\n// qlik-yetki-test ${crypto.randomBytes(4).toString('hex')}`;
        const yazdir = (kim, beklenen, yeni) =>
          engine(kim, appId, async (c) => {
            const h = (await c(-1, 'OpenDoc', [appId, '', '', '', false])).qReturn.qHandle;
            if ((await c(h, 'GetScript')).qScript !== beklenen) throw new Error('script beklenen halde değil, dokunulmadı');
            await c(h, 'SetScript', [yeni]);
            await c(h, 'DoSave', ['']);
            return true;
          });
        await dene('Kullanıcı script\'i yazamadı', () => yazdir(kisi, r.script, r.script + ek), "Qlik yazmayı reddetti (kullanıcının Update yetkisi yoksa beklenen sonuç)");
        const son = await dene('Yazma sonrası okuma', () => oku(servis));
        if (son && son.script === r.script + ek) {
          const y = kaynaklar.map(([, v]) => v).find(Array.isArray);
          const upd = y && y.some((x) => String(x).toLowerCase() === 'update');
          tamam("Kullanıcının kimliğiyle yazılan değişiklik gerçekten kaydedildi.");
          bilgi(upd ? "Qlik'in bildirdiği yetkilerde Update var: yazmaya QMC kuralı izin veriyor." : 'DİKKAT: bildirilen yetkilerde Update yok ama Qlik yine de yazdı. Tasarımcı bu durumda kendisi engeller.');
          let geri = await dene('Eski haline döndürme (kullanıcı)', () => yazdir(kisi, r.script + ek, r.script));
          if (!geri) geri = await dene('Eski haline döndürme (servis)', () => yazdir(servis, r.script + ek, r.script));
          if (geri) tamam('Script eski haline döndürüldü.');
          else hata("Script eski haline döndürülemedi; sonunda bir yorum satırı kaldı.", `yedek dosyası: ${yedek}`);
        } else if (son) tamam("Qlik'teki script değişmedi.");
      }
    }
  }
})()
  .catch((e) => hata(`Beklenmeyen hata: ${e.message}`))
  .then(() => {
    baslik('SONUÇ');
    if (sorunlar.length) sorunlar.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));
    else console.log('  Takılan bir adım yok.');
    process.exitCode = sorunlar.length ? 1 : 0;
  });
