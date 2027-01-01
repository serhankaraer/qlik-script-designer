# Qlik Script Tasarımcısı (prototip)

Qlik Sense load script'ini **sürükle-bırak** ile tasarlayan web uygulaması. Soldaki paletten bileşenler
(LoadQvd, Transform, JoinTo …) tuvale bırakılır, düğümler oklarla bağlanır. Uygulama akıştan
**lineage alt rutinlerini kullanan** Qlik script'ini üretir, isterseniz doğrudan Qlik Sense uygulamasına
yazar ve reload eder.

Asıl çıktı script değil **akış (pipeline) JSON'udur**; script ondan üretilir. Bu sayede:

- Her düğümün çıkış alanları tasarım anında bilinir (şema yayılımı).
- Join anahtarı, kartezyen join, olmayan alan, bağlı olmayan mapping, sentetik anahtar gibi hatalar
  reload'dan **önce** yakalanır.
- Reload sırasında `Lineage_<app>.qvd` ve `Model_<app>.qvd` yazılır. Bu dosyalar tasarımın gerçekte
  nasıl çalıştığını kaydeder.

> Durum: prototip. Üretilen script'ler ve Lineage kütüphanesi henüz gerçek bir Qlik Sense ortamında
> denenmedi. İlk denemeyi test uygulamasında yapın.

---

## Repo düzeni

Repoda yalnızca şu dosyalar var:

| Dosya | Ne |
|---|---|
| `qlik-script-designer.bundle.enc` | Tüm kaynak kodu tek dosyada, AES-256-GCM ile şifreli (anahtar repoda yok) |
| `unbundle.js` | Bundle'ı anahtarla çözüp klasör yapısına açar; şifreleme ve anahtar üretme de yapar (bağımlılık yok) |
| `config-diff.js` | Yeni sürümün ayar dosyasını kendi ortamınızınkiyle karşılaştırır (bağımlılık yok) |
| `qvd-sil-test.js` | QVD silinemiyorsa nerede takıldığını bulur; verilen QVD'yi silmez. Tasarımcının `server` klasörüne ya da Qlik sunucusunda `ajan.js`'in yanına kopyalanıp çalıştırılır, kullanımı dosyanın başında (bağımlılık yok) |
| `qlik-yetki-test.js` | Kullanıcı kimliğiyle Qlik erişimini ortamınızda dener (v1.18) |
| `README.md` | Bu dosya |
| `docs/bilesen-qlik-help-esleme.md` | Bileşen ile Qlik Sense yardım sayfaları eşlemesi (kullanıcılar için başlangıç dokümanı) |
| `qlik/Lineage.qvs` | Lineage alt rutin kütüphanesi (Qlik'e kopyalanacak) |
| `qlik/ornek-talep-akisi.qvs` | Örnek akıştan üretilen script (`Must_Include` ile) |
| `qlik/ornek-talep-akisi-gomulu.qvs` | Aynı script, kütüphane içine gömülü |
| `qlik/ornek-talep-akisi.json` | Örnek akış (tasarımcıda "Akış yükle" ile açılır) |
| `qlik/ornek-olay-gelismis.qvs` / `.json` | Gelişmiş örnek: tüm P1 bileşenleri tek akışta (olay yönetimi) |
| `qlik/ornek-akis-kontrolu.qvs` / `.json` | Döngü/koşul örneği: Settings, IF/ELSE, FOR EACH, ErrorMode, DataQualityCheck, LinkTable |

## Kurulum

Diğer komutlar: `node unbundle.js --coz <bundle.enc> <bundle.txt>` (yalnız çöz), `node unbundle.js --sifrele <bundle.txt> <bundle.enc>`
(şifrele), `node unbundle.js --anahtar-uret [dosya]` (yeni anahtar). Yanlış anahtar ya da değiştirilmiş dosya
"Çözülemedi" hatası verir. Şifreleme: AES-256-GCM, 256 bit anahtar, her şifrelemede yeni rastgele 96 bit IV,
128 bit doğrulama etiketi; başlık satırları da doğrulamaya dahil, içerik önce gzip'lenir.

Bundle şifrelidir. Anahtar dosyasını (`qsd-bundle.key`, 32 bayt base64) size ayrı yoldan iletilir; repoya konmaz
(`.gitignore`). `unbundle.js` anahtarı şu sırayla arar: `--anahtar-dosyasi <dosya>`, `QSD_BUNDLE_KEY` ortam değişkeni,
bundle'ın yanındaki ya da bulunduğunuz klasördeki `qsd-bundle.key`.

```bash
node unbundle.js qlik-script-designer.bundle.enc qlik-script-designer --anahtar-dosyasi C:\anahtarlar\qsd-bundle.key
cd qlik-script-designer
npm install
npm run build        # web + server derlenir (web derlemesi server/public altına yazılır)
npm start            # http://localhost:3100
```

- Bundle içinde arayüzün **derlenmiş hali** (`server/public`) de var. Şirket ağında frontend
  paketleri (vite, react) kurulamıyorsa yalnızca server'ı derleyebilirsiniz:
  `npm install -w server && npm run build -w server && npm start`.
- Qlik olmadan denemek için: `npm run start:mock` (iki sahte uygulama, sahte reload log'u).
- Node.js 20.11+ gerekir (20.11.0 ile kurulum, derleme ve testler doğrulandı). Frontend araçları bu yüzden Vite 5 / Vitest 2 sürümünde tutuluyor; Vite 6+ Node 20.19 ister.

### Yeni sürümde ayarları korumak (config-diff.js)

Yeni bundle açıldığında `server/config/default.json` yeni sürümle gelir. Kendi değerlerinizi `server/config/local.json`
içinde tutarsanız ezilmez (servis `default.json`'ın üstüne `local.json`'ı yazar). Repo kökündeki `config-diff.js`
iki JSON'ı anahtar bazında karşılaştırır:

```bash
# yeni sürümde eklenen / kaldırılan / yapısı değişen anahtarlar
node config-diff.js yeni/server/config/default.json eski/server/config/default.json
# değeri farklı olanlar da
node config-diff.js yeni/server/config/default.json eski/server/config/default.json --degerler
# eski default.json'ı elle değiştirdiyseniz: yalnız farklı değerleri local.json'a çıkar (bir kez yapmanız yeter)
node config-diff.js yeni/server/config/default.json eski/server/config/default.json --local yeni/server/config/local.json
# yeni yapı + sizin değerleriniz tek dosyada
node config-diff.js yeni/server/config/default.json eski/server/config/default.json --birlestir birlesik.json
```

`--tum` açıklama anahtarlarını (`_aciklama` vb.) da karşılaştırır. Aynı araç ajan ayarları için de kullanılabilir:
`node config-diff.js yeni/agent/ajan.config.ornek.json <Qlik sunucusundaki>/ajan.config.json`. Yetki dosyası
(`server/data/yetki.json`) bundle'da yoktur, güncellemede ezilmez; yeni örnek alanlar için
`node config-diff.js yeni/server/config/yetki.ornek.json server/data/yetki.json` ile bakabilirsiniz.

### Qlik bağlantısı

`server/config/default.json` > `qlik` (resolver servisiyle aynı yapı). Değişiklikleri
`server/config/local.json` dosyasına yazmanız yeterli, o dosya varsayılanın üstüne yazılır.

```json
{
  "qlik": {
    "mode": "enigma",
    "engineUrl": "wss://qlik-server.sirket.local:4747/app/{appId}",
    "auth": { "type": "cert", "userDirectory": "INTERNAL", "userId": "sa_engine" }
  }
}
```

- Sertifikalar: `server/certs/` (root.pem, client.pem, client_key.pem).
- Ortam değişkenleri: `PORT`, `QLIK_MODE` (enigma|mock), `QLIK_ENGINE_URL`, `QLIK_AUTH_TYPE`.
- Uygulama listesi ve yeni uygulama için `{appId}` yerine `engineData` kullanılır.
- Buradaki `userId` servis kullanıcısıdır. Kullanıcının yaptığı işlemler Qlik'e giriş yapan kişinin kimliğiyle gider (v1.18, `qlik.kullaniciYetkisi`).

### Lineage kütüphanesini Qlik'e koymak

1. QMC'de `Meta` adlı bir **folder data connection** oluşturun (ör. `\\paylasim\qlik\Meta`).
2. `qlik/Lineage.qvs` dosyasını o klasöre kopyalayın.
3. Akış ayarlarında "Lineage kütüphanesi = Must_Include ile dosyadan", yol `lib://Meta/Lineage.qvs`.

Kütüphaneyi dosya olarak koyamıyorsanız ayarı **"Script'e gömülü"** yapın; tüm alt rutinler script'in
içine yazılır. Lineage/Model QVD'leri `vLinDir` klasörüne (varsayılan `lib://Meta`) yazılır.

---

## Kullanım

Ekran üç bölümden oluşur. Solda **palet**, ortada **tuval** (altında üretilen script ve kontroller),
sağda **özellik paneli** bulunur.

1. Paletteki bir bileşeni tuvale sürükleyin (ya da tıklayın).
2. Düğümün sağındaki noktadan bir sonraki düğümün solundaki noktaya ok çekin.
   - **JoinTo / ConcatTo** iki girişlidir: `hedef` (sonuç bu tabloda kalır) ve `kaynak` (eklenir, sonra düşer).
   - **Transform** üstte ayrıca `mapping` girişi taşır. LoadMap düğümlerini buraya bağlayın (turuncu kesikli ok).
3. Düğümü seçip sağ panelden alanları girin. Her satıra bir alan yazılır: `KaynakKolon as YeniAd`
   ya da `ifade as Ad`. Panelde **giriş alanları** çip olarak görünür. Bir çipe tıklayınca alan listeye eklenir.
4. Modelde kalacak tabloların son düğümünde **"Modelde kalsın"** kutusunu işaretleyin.
   İşaretlenmemiş ara tablolar son kullanıldıkları adımdan sonra **otomatik düşürülür** (DropTable düğümü yoktur).
5. Alttaki **Üretilen script** sekmesinde seçili düğümün satırları vurgulanır. Bir satıra tıklayınca
   o satırı üreten düğüm seçilir. **Kontroller** sekmesi tüm hata ve uyarıları gösterir.
6. **Qlik'e gönder**: uygulamayı seçin (ya da yeni oluşturun) ve yazma biçimini belirleyin:
   - *İlk sekmeyi koru*: Mevcut script'in ilk sekmesi (Main: `SET DateFormat` vb.) kalır, geri kalanı tasarımcı script'iyle değişir.
   - *Tamamını değiştir*.
   - Eski script her seferinde `server/data/backups/` altına yedeklenir.
   - "Reload et" işaretliyse reload log'u canlı toplanıp gösterilir. `##LIN` satırları renklidir.
   - Akışta hata varsa gönderme kapalıdır.

**Palet** katalogdaki 8 grupta durur (Kaynaklar, Dönüştürme, Birleştirme, Model ve metadata, Çıktı,
Akış kontrolü, Oturum ve ayarlar, Kalıplar); yönetici farklı gruplamalar tanımlayıp kullanıcılara atayabilir
(bkz. Yönetim ekranı, Bileşen grupları). Gruplar başlığa tıklayınca açılır/kapanır; üstteki arama kutusu
ad ve açıklamada arar.

**Kapsayıcılar** (ForEach, ForNext, DoLoop, IfElse, SwitchCase, ErrorMode) tuvalde kesikli kenarlı kutudur.
Adımları kutunun içine sürükleyince o adımlar döngüde / koşulda / hata yakalamada çalışır; dışarı sürükleyince
çıkar. Kutu köşesinden büyütülür. ELSEIF/ELSE için ikinci bir IfElse kutusu koyup "Önceki bloğun devamı"
alanında ilk kutuyu seçin (koşul boşsa ELSE olur). SwitchCase aynı şekilde CASE/DEFAULT zinciri kurar.
Döngü dışında üretilip döngü içinde kullanılan ara tablolar döngü kapandıktan sonra düşürülür.

Üst çubuktaki **Örnek akış** (Jira+TFS talepleri) ve **Gelişmiş örnek** (incremental load, conformed takım
boyutu, IntervalMatch ile SLA, takvim, özet, crosstable bütçe, yorumlar, sözlük) ve **Döngü/koşul örneği**
hazır akışları yükler.

Akış tarayıcıda otomatik kaydedilir. **Akışı indir (JSON)** ve **Akış yükle** ile dosya olarak taşınır.

### Düğüm tipleri

| Düğüm | Üretilen çağrı | Not |
|---|---|---|
| LoadQvd | `CALL LoadQvd('Tablo', 'lib://…/x.qvd')` | `vF` alanlar, `vW` koşul |
| LoadFile | `CALL LoadFile('Tablo', 'lib://…/x.csv')` | CSV/TXT, Excel, QVD; biçim `vFmt` |
| LoadSQL | `LIB CONNECT TO` + `CALL LoadSQL(...)` | SQL `vSQL`, alanlar preceding load |
| LoadMap | `CALL LoadMap('Map', ...)` | Tam iki alan (anahtar, değer) |
| Transform | `CALL Transform('Yeni', 'Giris')` | RESIDENT ile yeni tablo; `*` giriş alanlarının hepsi |
| JoinTo | `CALL JoinTo('Hedef', 'Kaynak', 'Left', 'Anahtar')` | Gerçek anahtar = ortak alanlar |
| ConcatTo | `CALL ConcatTo('Hedef', 'Kaynak')` | |
| RenameField | `CALL RenameField('Tablo', 'Eski', 'Yeni')` | Tablo gerekmez, tüm tablolarda geçerlidir; var olan bir ada çevirmek hatadır |
| DropFields | `CALL DropFields('Tablo')` | |
| StoreQvd | `CALL StoreQvd('Tablo', 'lib://…/x.qvd')` | App'ler arası lineage zincirinin halkası |
| Özel script | `_Basla` … script … `_Bitir` | Çıkış tablosu ve alanları beyan edilir |
| LoadFolder | `CALL LoadFolder('Tablo', 'lib://…/Klasor', '*.qvd')` | `FOR EACH … FileList()`; her dosya ayrı lineage adımı, opsiyonel `FileBaseName()` alanı |
| Aggregate | `CALL Aggregate('Ozet', 'Giris')` | `vG` GROUP BY alanları; boşsa tüm tablo tek satır |
| Crosstable | `CALL Crosstable('Uzun', 'Genis', 'Ozellik', 'Deger', n)` | Kolonlar boşsa niteleyici dışındaki tüm alanlar çevrilir |
| FilterExists | `CALL FilterExists('Yeni', 'Giris', 'Ref', 'Alan', 'RefAlan', 'Not'/'')` | Referans değerler geçici `_qsd_exists_key` alanına alınır (kaynağın kendi değerleri karışmaz) |
| AutoNumberKey | `CALL TransformAs('AutoNumberKey', …)` | `Kaynak & '\|' & ID` ya da `AutoNumber(...)` |
| IntervalMatch | `CALL IntervalMatch('Kopru', 'Araliklar')` | `vIM` tarih (+anahtar), `vF` başlangıç/bitiş; köprü genelde JoinTo ile aralık tablosuna katılır |
| CommentField | `COMMENT FIELD … WITH '…'` | `Alan => label=..; syn=..; role=..; agg=..; desc=..` |
| ApplyDictionary | `CALL ApplyDictionary('lib://Meta/Sozluk.qvd', map, tagMap)` | `COMMENT FIELDS USING` (+ `TAG FIELDS USING`); **her zaman script sonunda** |
| SetVariable | `LET`/`SET` | **Her zaman script başında**; diğer düğümlerde `$(ad)` |
| MasterCalendar | `CALL MasterCalendar('Takvim', 'Giris', 'Tarih')` | Min–max arası günler; Yil, Ceyrek, Ay, YilAy, Hafta, Gun, HaftaGunu, IsGunuMu (önek ile) |
| IncrementalLoad | `IncrementalSonTarih` + `IncrementalLoad(...)` | insert / upsert / upsertDelete; SQL'de `$(vLinSonTarihMetin)`; sonuç QVD'ye geri yazılır |
| ConformedDimension | `CALL ConformedAdd('Boyut', 'KaynakTablo')` (kaynak başına) | `Tablo \| Etiket \| IdAlani \| AdAlani` satırları; mapping bağlıysa ortak kod `ApplyMap` ile |

### Katalogdaki diğer bileşenler (v0.3)

| Grup | Bileşenler | Lineage kütüphanesindeki karşılığı |
|---|---|---|
| Kaynaklar | LoadParquet, LoadXmlJsonHtml, LoadRest, LoadInline, AutoGenerate, LoadFromField, Binary, SqlMetadata, Extension (SSE) | `LoadFile` (biçim `vFmt`), `LoadSQLAs`, `AutoGen`, `LoadFromField`; Inline/Binary/SqlMetadata/SSE doğrudan ifade + `_Basla/_Bitir` |
| Dönüştürme | Distinct, Sort, RowWindow, Limit, WhileLoop, Generic, Hierarchy, HierarchyBelongsTo, MapUsing, RenameFieldsByMap, RenameTable, DropTable | `ResidentLoad` (`vPre`, `vMod`, `vWhile`, `vOrder`), `Generic`, `Hierarchy`, `HierarchyBelongsTo`, `RenameTable`, `DropTable` |
| Birleştirme | KeepTo | `KeepTo` (Left/Right/Inner; ortak anahtarla `Inner Join … LOAD DISTINCT` benzetimi, tablolar ayrı kalır) |
| Model ve metadata | CommentTable, TagField, UntagField, Qualify, LoosenTable, Star, Alias, Semantic, NullHandling, SectionAccess, Derive | doğrudan ifadeler; Semantic `ResidentLoad` |
| Çıktı | StoreFile (CSV/Parquet); StoreQvd'ye "sadece bu alanlar" | `StoreAs` (`vFmt`, `vSF`) |
| Akış kontrolü | ForEach, ForNext, DoLoop, IfElse, SwitchCase, ErrorMode (kapsayıcı), VariablesFromTable, CallSub, Include, Exit, Trace/Sleep, Execute | `VariablesFromTable`; diğerleri doğrudan ifade |
| Oturum ve ayarlar | Settings, Connect, Directory, PartialReload; LoadSQL'e BUFFER seçeneği | `LoadSQLAs(…, 'Buffer')` |
| Kalıplar | SCD2, LinkTable, CrossSourceUnion, DataQualityCheck | `SCD2`, `LinkAdd`, `UnionAdd`, `DQ` |

Notlar:
- **Binary** script'in ilk ifadesi olarak yazılır. "İlk sekmeyi koru" ile gönderirken sunucu BINARY satırını
  korunan sekmenin en başına taşır. Bir akışta tek Binary olabilir.
- **SectionAccess** hatalı olursa uygulamaya kimse giremez. Reload hesabını ADMIN olarak ekleyin, önce kopyada deneyin.
- **DataQualityCheck** kontrolleri: `satir >= 1000`, `null Alan <= 0.05`, `tekil Alan`. "Durdur" seçilirse
  reload bilerek hata verir, önceki veri korunur.
- **LinkTable** fact tablolarına bağlantı anahtarını ekler ve ortak anahtar alanlarını fact'lerden siler.
- **Qualify / Alias / MapUsing / RenameFieldsByMap** sonraki tüm yüklemeleri etkiler; şema yayılımı bunları tam izlemez (uyarı verilir).
- **Generic** veriye göre değişen sayıda tablo üretir; çıkışı başka düğüme bağlanamaz.

### Yetki, kimlik ve imza (v0.4)

- **Kullanıcı**: v0.5'te SSO + AD form girişi geldi, aşağıya bakın.
- **Yetki dosyası**: `server/data/yetki.json` (ilk açılışta `config/yetki.ornek.json`'dan kopyalanır, değişince sunucuyu
  yeniden başlatmaya gerek yok). Roller: `gruplar` (sabit bileşen kategorileri; paletteki gruplamadan bağımsız), `bloklar`, `haric`, `yollar` (izinli `lib://` önekleri),
  `baglantilar`, `gonder`, `reload`. `kullanicilar` kullanıcıyı rollere bağlar, `"*"` varsayılan roldür.
  Depo bir arayüzün arkasında (`PolicyStore`); SQLite'a geçişte yalnızca bu sınıf değişir.
- **Palet** yalnızca izinli bileşenleri gösterir. Yetkisiz bileşen, bağlantı ya da klasör içeren akış (ör. içe aktarılmış JSON)
  Kontroller'de hata verir ve **sunucu da reddeder**.
- **Attach file / yol kuralı** herkese uygulanır: dosya yolları `lib://` ile başlamalı, `lib://AttachedFiles` ve göreli/mutlak
  yollar yasak. Metin içindeki `lib://` başvuruları ve `LIB CONNECT TO` da denetlenir. `$(değişken)` ile verilen yollar
  çalışma anında denetlenemediği için bilgi notu çıkar.
- **Bağlantılar** Qlik'ten gelir (`GET /api/qlik/connections`) ve yetkiye göre süzülür; düğümlerde açılır liste olarak seçilir.
  İzinli klasörler yol alanlarında öneri olarak çıkar.
- **Qlik'e gönder**: tarayıcı script göndermez, **akış JSON'unu** gönderir. Sunucu script'i kullanıcının yetkileriyle kendisi
  üretir (`server/src/_core` = `web/src/core` kopyası, build sırasında `tools/sync-core.js` ile), Qlik'e giriş yapan
  kullanıcının kimliğiyle (v1.18) yazar ve tasarımcı bölümüne imza koyar (`// qsd-imza: <sha256> | kullanıcı | zaman | akış`). Qlik'te bu bölüm elle
  değiştirilirse sonraki gönderim reddedilir; "Yine de yaz" ile (force) üzerine yazılır, eski script her durumda yedeklenir.
  `GET /api/qlik/apps/:id/check` imza durumunu verir.
- **SQL etiketi**: LoadSQL ve IncrementalLoad SQL'inin başına `/* qsd app=.., akis=.., adim=.., kullanici=.. */` eklenir
  (DB tarafında izleme için).
- **Lineage süreleri**: `_lin_Basla`, `_lin_Bitis`, `_lin_SureSn` (saniye), `_lin_Akis`, `_lin_Kullanici` alanları eklendi.
- **Veri modeli** sekmesi: reload'dan önce akıştan çıkarılan model; ilişki alanları, sentetik anahtar, döngüsel ilişki ve
  bağlantısız tablolar gösterilir.

### Giriş: SSO, yoksa form + Active Directory (v0.5)

Arada IIS ya da reverse proxy yoktur; kimliği Node backend'i kendisi doğrular.

1. **SSO (Windows oturumu)**: arayüz açılınca `GET /api/sso` çağrılır. Backend `401 WWW-Authenticate: Negotiate` döner,
   tarayıcı Windows oturumunun Kerberos (olmazsa NTLM) token'ıyla tekrar gelir, backend token'ı Windows SSPI ile doğrular
   (`node-expose-sspi`, `auth.sso.mode = "sspi"`, yalnızca Windows Server). Kullanıcı `SIRKET\ad` ve AD grupları alınır,
   imzalı oturum çerezi verilir.
2. **Form**: SSO başarısızsa (tarayıcı token göndermedi, sunucu Windows değil, vb.) giriş ekranı açılır. Kullanıcı
   `SIRKET\ad`, `ad@sirket.local` ya da yalnızca `ad` yazabilir. Backend `ad@upnSuffix` ile AD'ye **LDAP bind** yapar
   (`auth.ldap`, LDAPS önerilir, kendi CA'nız için `caFile`). `baseDN` doluysa `memberOf` grupları okunur.
   Boş şifre her zaman reddedilir, 5 hatalı denemede 5 dakika kilit. Ekranda "Windows oturumumla gir" düğmesi de var.
3. **Geliştirme kullanıcısı**: `auth.allowDevUser=true` ise `auth.devUser` (varsayılan kapalı).

Oturum çerezi HMAC imzalı ve HttpOnly'dir (`auth.session`, varsayılan 10 saat; anahtar `data/oturum.anahtar`'a üretilir).
Şifre saklanmaz. "çıkış" sonrası SSO otomatik denenmez (aynı sekmede form açılır).

**SSO için ortam gereksinimleri (Windows Server)**
- Sunucu alan (domain) üyesi olmalı; Node bir alan servis hesabıyla (ya da LocalSystem/makine hesabıyla) çalışmalı.
- Kerberos için SPN: `setspn -S HTTP/qsd.sirket.local SIRKET\servis_hesabi` (kullanıcıların açtığı adres için; makine
  hesabıyla çalışıyorsa SPN zaten vardır). SPN yoksa NTLM'e düşer, o da çalışır.
- Tarayıcı: site "Yerel intranet" bölgesinde olmalı (GPO). Chrome/Edge için `AuthServerAllowlist = *.sirket.local`.
- `node-expose-sspi` isteğe bağlı bağımlılıktır; Windows'ta `npm install` ile kendiliğinden kurulur, Linux'ta atlanır.
- Gruplar çoksa `auth.sso.groupFilterRegex` ile süzün (ör. `QS_`).

`auth.ldap.mode` varsayılanı `mock`tur: AD yerine `mockUsers` (ör. `SIRKET\serhan` / `deneme`) kullanılır. Üretimde
`config/local.json` içinde `"ldap": {"mode": "ldap", "url": "ldaps://...", "domain": "SIRKET", "upnSuffix": "sirket.local",
"baseDN": "DC=sirket,DC=local"}` ve HTTPS'te `"session": {"secure": true}` verin. Önünde kimlik doğrulayan bir proxy
olursa `auth.userHeader` + `trustedProxies` ile başlıktan da okunabilir (varsayılan kapalı).
Uç noktalar: `GET /api/sso`, `GET /api/auth/info`, `POST /api/login {username, password}`, `POST /api/logout`,
`GET /api/me` (`source`: sso|form|dev).

### Bileşen yardımı (v0.6)

Sağ üstteki **"? Yardım"** düğmesi yardım modunu açar (tercih tarayıcıda hatırlanır). Açıkken paletteki ve tuvaldeki her
bileşenin köşesinde "?" görünür; tıklanınca ayrıntılı açıklama, ne zaman kullanılacağı, düz Qlik karşılığı örnek, dikkat
notu ve Qlik Sense yardım sayfalarına (tr-TR) bağlantılar açılır. Kapalıyken ikonlar görünmez, yanlışlıkla tıklanmaz.
İçerik: `web/src/core/help.ts` ve `web/src/core/help-links.ts`.

Tuvaldeki bir kutunun "?" ikonu o kutuya özeldir (v0.6.1): kutunun kendi ayarlarıyla ne yaptığını düz Türkçe anlatır
(girdi/çıktı tabloları, filtre, eşleşme alanı, sonuç alanları, düşen ara tablolar, uyarılar), aynı işin **ham Qlik
script'ini** (lineage çağrıları açılmış, kayıt satırları atılmış; `web/src/core/raw.ts`) ve tasarımcının ürettiği satırları
gösterir. Ham script yalnızca okumak içindir; Qlik'e her zaman tasarımcının ürettiği satırlar gönderilir. Döngüde
ilk turdaki dal (NoConcatenate) gösterilir.

### Roller ve bileşen seviyeleri (v0.5)

Her bileşenin bir seviyesi vardır. Rol, `seviye` ile o seviyeye kadar olan bileşenleri görür
(temel ⊂ normal ⊂ ileri). Seviyeler `yetki.json` içindeki `"seviyeler": {"loadSql": "ileri"}` ile değiştirilebilir.

| Seviye | Bileşenler |
|---|---|
| **Temel** | LoadQvd, LoadFile, LoadInline, LoadMap, Transform, JoinTo, ConcatTo, RenameField, DropFields, Aggregate, FilterExists, AutoNumberKey, Distinct, Sort, Limit, RenameTable, DropTable, CommentField, CommentTable, TagField, MasterCalendar, SetVariable, StoreQvd, Trace / Sleep |
| **Normal** | LoadSQL, LoadFolder, LoadParquet, LoadXmlJsonHtml, AutoGenerate, Crosstable, IntervalMatch, RowWindow, WhileLoop, Hierarchy, HierarchyBelongsTo, MapUsing, RenameFieldsByMap, KeepTo, ApplyDictionary, UntagField, LoosenTable, NullHandling, Derive, StoreFile, ForEach, ForNext, IfElse, SwitchCase, ErrorMode, VariablesFromTable, Settings, Connect, IncrementalLoad, ConformedDimension, SCD2, LinkTable, CrossSourceUnion, DataQualityCheck |
| **İleri** | Özel script, LoadRest, LoadFromField, Binary, SqlMetadata, Extension (SSE), Generic, Qualify, Star, Alias, Semantic, SectionAccess, DoLoop, CallSub, Include, Exit, Execute, Directory, PartialReload |

Örnek roller (`config/yetki.ornek.json`):

| Rol | Ne yapar | Okuma | Yazma | Bağlantı |
|---|---|---|---|---|
| yonetici | Her şey (Execute, Section Access dahil) | tümü | tümü | tümü |
| gelistirici-temel | QVD/dosyadan model, ortak QVD katmanına yazar; SQL ve döngü yok | QVD, Dosyalar, Meta, Cikti | aynı | yok |
| gelistirici-normal | + SQL ile kaynaktan çekme, artımlı yükleme, döngü/koşul, kalıplar | aynı | aynı | DWH, REST_Jira |
| gelistirici-ileri | + Özel script, REST, Binary, Include, Qualify vb. (Execute/Section Access hariç) | aynı | aynı | + ORACLE_ERP |
| analist-temel | Onaylı QVD'lerden kendi modelini kurar | QVD, Meta, Analist | yalnız `lib://Analist/` | yok |
| analist-normal | + Crosstable, IntervalMatch, döngü/koşul, sözlük, kalıplar | + Dosyalar | yalnız Analist | yok |
| analist-ileri | + Generic, Qualify, Alias, Semantic gibi modelleme; SQL/REST/serbest script yok | aynı | yalnız Analist | yok |

**Geliştirici ile analistin farkı** seviyede değil, veri sınırındadır: geliştirici kaynak sistemlere (SQL, REST) bağlanır ve
herkesin kullandığı ortak QVD katmanını üretir; analist kaynağa hiç bağlanmaz, yalnızca onaylı QVD'leri okur ve yalnızca
kendi alanına (`lib://Analist/`) yazar. Seviye ise aynı rol içinde ne kadar karmaşık/riskli bileşen kullanılabildiğini belirler.
Okuma ve yazma yolları ayrıdır (`yollar`, `yazmaYollari`). İkisi de kendi uygulamasını reload edebilir.

Kullanıcı → rol: `kullanicilar` (kullanıcı satırı) ve/veya `adGruplari` (AD grubu → roller, ör. `QS_Gelistirici_Normal`).
İkisi birleşir; hiçbiri yoksa `"*"` satırı uygulanır.

### Kolon lineage, dosya seçici ve QVD alanları (v0.7)

**Kolon lineage.** Alttaki "Kolon lineage" sekmesi, reload sonunda modelde kalan her tablo ve STORE edilen
her QVD/dosya için kolon kolon kaynağı gösterir: kaynak dosya/bağlantı (SQL'de `FROM` tablosu), kaynak kolon
ve yol boyunca uygulanan dönüşümler (`[adım] ifade as Ad`, ApplyMap'in mapping kaynağı, Concat/Join birleşimi,
Rename, Crosstable, takvim, AutoNumber, LinkTable anahtarı). Satıra tıklamak ilgili adımı seçer.
Analiz statiktir (akış JSON'undan çıkar, Qlik'i çalıştırmaz); `*`, değişkenli yollar (`$(vDosya)`) ve Custom
blokların içi tam izlenemez.

Aynı bilgi script'e de yazılır: `CALL LineageKapat;` sonrasında `_KolonLineage` tablosu üretilir ve
`$(vLinDir)/KolonLineage_$(vLinApp).qvd` olarak saklanıp düşürülür (kolonlar `_kl_App, _kl_Akis, _kl_HedefTur,
_kl_Hedef, _kl_Tablo, _kl_Kolon, _kl_KaynakTur, _kl_Kaynak, _kl_KaynakKolon, _kl_KaynakAdim, _kl_Donusum,
_kl_HedefDugum, _kl_KaynakDugum, _kl_DonusumDugum, _kl_AkisSurum, _kl_KaynakSql, _kl_Zaman`).

**SQL kaynakları (v1.4).** LoadSQL ve IncrementalLoad'da Alanlar listesi zorunludur; `*` ve değişkenle
yazılmış alan adı (`A as [$(vAd)]`) hata verir. İfadede değişken serbesttir (`If(A > $(vEsik), ...) as Durum`).
SQL ayrıştırılmaz: `_kl_Kaynak` = bağlantı / kaynak etiketi, `_kl_KaynakKolon` = Alanlar'daki kolon,
`_kl_KaynakSql` = SQL'in tam metni (her bileşen için script'e bir kez yazılır, `_kl_KaynakDugum` ile eşlenir).
Veritabanı tablosu düzeyinde etki analizi şimdilik SQL metninde arama ile yapılır.
Zorunludur, kullanıcı kapatamaz; `kolonLineage` ayarı v1.3'te tamamen kaldırıldı (eski akışlarda varsa yüklenirken atılır). Yalnızca önizlemede ve ham .qvs indirmede yazılmaz. EDC ya da katalog bu QVD'yi okuyabilir.

**Dosya seçici.** Yol alanlarının yanındaki 📁 düğmesi, kullanıcının yetkisi dahilindeki klasör ağacını açar
(`GET /api/files?path=lib://QVD/`). Kök, Qlik'teki klasör bağlantılarıdır; yetki dosyasındaki `yollar`a göre
süzülür (izin `lib://QVD/Satis/` ise `QVD` görünür ama içinde yalnızca `Satis` listelenir). STORE/IncrementalLoad
yollarında yazma yetkisi (`yazmaYollari`) olan klasörler görünür ve dosya adı girilir. Liste varsayılan olarak
Qlik Engine'den gelir (`GetFolderItemsForConnection`, giriş yapan kullanıcının kimliğiyle).

**QVD alanları.** LoadQvd'de "Alanları QVD'den oku" düğmesi QVD'nin XML başlığındaki alan listesini getirir
(`GET /api/qvd/fields?path=…`). Alan kutusu boşsa hepsi yazılır, doluysa yalnızca eksikler eklenir. Seçiciden
QVD seçildiğinde alan kutusu boşsa kendiliğinden okunur. Engine'de önce `GetFileTableFields` denenir, olmazsa
oturum uygulamasında başlık `XmlSimple` ile okunur. Daha hızlı yol: `config/local.json` içinde
`"files": {"klasorler": {"QVD": "\\\\fs01\\qlik\\QVD"}}` verilirse o bağlantı sunucunun dosya sisteminden
okunur (yalnızca başlık okunur; satır sayısı, etiketler ve alan yorumları da gelir; servis hesabına okuma izni gerekir).

**Tuval.** Tuvalde tarayıcının sağ tık menüsü kapalıdır.

**İki çeşit .qvs (v0.7.2; v1.8.3'ten beri tek seçimle).** "Üretilen script" sekmesindeki açılır kutu hem görünümü hem "Kopyala" ve ".qvs indir"i belirler:
- *Lineage üzerinden* (varsayılan): tasarımcı script'i, panelde görünen hal (lineage kütüphanesi çağrıları, kolon lineage).
- *Ham script* (`<ad>_ham.qvs`): tasarımcı hiç yokmuş gibi elle yazılmış düz Qlik script'i. CALL'lar kütüphane
  gövdeleriyle açılır; lineage, ModelSnapshot, KolonLineage, `vLin*` değişkenleri, Must_Include ve SQL etiket
  yorumları yoktur. LOAD'lar etiket / LOAD / alanlar alt alta / FROM-WHERE ayrı satırda yazılır.
  Ara tablolar `_tmp_` önekiyle kalır. Bu dosya imzasızdır; Qlik'e "gönder" ile değil, elle kullanım içindir.

**Paneller (v0.7.1).** Sol (Bileşenler), sağ (Özellikler / Akış ayarları) ve alt (script) panel aradaki
çizgiden sürüklenerek boyutlandırılır. Çizgiye çift tıklamak, köşedeki « » düğmesi ya da çok küçültmek paneli
daraltır: yanlarda başlığı yazan dar bir şerit, altta sekme çubuğu kalır; tıklayınca açılır. Ayarlar tarayıcıda
saklanır (`localStorage` anahtarı `qsd.yerlesim`).

### Gruplar, preceding load, join koruması, app bağlama (v0.8)

**Gruplar.** Tuvalde birden çok bileşen seçin (Ctrl+tık ya da sürükleyerek alan seçimi) ve üstte çıkan
"▣ Seçilen N bileşeni grupla" düğmesine basın. Grup yalnızca görünümdür: adı, rengi ve açıklaması vardır, script'i
değiştirmez, adım sırasına girmez. Döngü kutularından farklı olarak üstünde sekme biçiminde ad ve kapsadığı adım
aralığı yazar. Grubu silmek bileşenleri silmez, grubu kaldırır. Bileşenler grubun içine sürüklenip çıkarılabilir;
grup döngü kutusunun içinde, döngü kutusu da grubun içinde olabilir.

**PrecedingLoad.** Dönüştürme grubundadır. Bir kaynak (LoadQvd/LoadFile/LoadSQL/LoadFolder), Transform, Aggregate
ya da başka bir PrecedingLoad'un çıkışına bağlanır; onların LOAD'ının üstüne katman olarak yazılır
(`LOAD … ; LOAD … FROM …`). Alanlar, WHERE ve GROUP BY verilebilir. Üretilen script'te `LET vPL = …` ile
kütüphane SUB'ına aktarılır; ham script'te doğrudan katmanlı LOAD görünür. Bir Transform ya da Aggregate tek
kullanımlık bir tablodan RESIDENT ile okuyorsa Kontroller'de "Bu işlem preceding load ile yapılabilir" uyarısı
çıkar; özellik panelindeki "⤒ Preceding load'a çevir" düğmesi dönüşümü yapar.

**Join koruması.** JoinTo, join'den önce sonuç satır sayısını reload sırasında kesin hesaplar: ortak alanlar
bulunur, iki tarafta anahtar başına satır sayıları çıkarılıp çarpılır ve toplanır (Left/Inner/Right/Outer için
eşleşmeyen satırlar eklenir). Ayarlar özellik panelindedir:
- *Strateji*: satır sınırı (varsayılan 100 milyon), büyüme oranı (sonuç / hedef satır, varsayılan 2), ikisi.
- *En az eşleşme payı*: hedef satırların en az bu kadarı eşleşmeli (0 = kontrol yok).
- *Sınır aşılırsa*: reload'ı durdur (hata), join'i atla, yalnızca uyar, koruma kapalı.
- *Kasıtlı çapraz join*: ortak alan yoksa join normalde hata verir; bu kutu işaretliyse her satır her satırla
  eşleşir ve yalnızca satır sınırı uygulanır.
Sonuçlar script log'unda `##JOIN` satırlarıyla görünür.

**Qlik uygulamasına bağlama.** "Qlik'e gönder" penceresinde "Bu akışı bu uygulamaya bağla" işaretliyken
gönderilen uygulama akışa kaydedilir (akış JSON'unda `settings.qlikBag`). Sonra üst çubukta bağlı uygulama ve
durum görünür; uygulama yeniden seçilmez. Otomatik aktarım reload yapmadan yalnızca script'i yazar:
- *Değişiklik sayısı* (varsayılan 5): script bu kadar kez değişince.
- *Süre* (varsayılan 30 sn): gönderilmemiş ilk değişiklikten bu kadar sonra.
- *İkisi birden*: "en erken" hangisi önce dolarsa, "en geç" ikisi de dolunca.
Yalnızca script'i değiştiren düzenlemeler sayılır (bileşen taşımak sayılmaz). Akışta hata varken beklenir,
düzelince gönderilir. Qlik'te script elle değiştirildiyse aktarım durur; "Yine de yaz" ile üzerine yazılır.
"Şimdi gönder" beklemeden gönderir.

**Yönetici kuralları (v0.8.1).** Join koruması ve otomatik aktarım `server/data/yetki.json` içindeki
`ayarlar` bölümünden genel, rol, uygulama ve kullanıcı bazında belirlenir (örnek: `config/yetki.ornek.json`).
Katmanlar sırayla birbirini alan alan ezer: genel → roller → uygulamalar (Qlik app id) → kullanicilar.
Kullanıcının birden çok rolü varsa roller arasında en serbest değer geçerli olur.
- `join`: `maxSatir`, `maxBuyume`, `minOrtusme`, `eylem` (en az bu sertlikte: durdur > atla > uyar > kapali),
  `strateji`, `caprazIzin` (varsayılan **false**: kasıtlı çapraz join yalnızca izin verilene açılır),
  `kilitli` (true ise bileşendeki join ayarları hiç kullanılmaz). Kilitli değilse kullanıcı yalnızca
  sıkılaştırabilir; gevşek değerler sunucuda script üretilirken yönetici sınırına çekilir ve Kontroller'de not düşülür.
- `aktarim`: `otomatik`, `strateji`, `adet`, `sureSn`, `ikisiMod`, `kilitli` (true ise kullanıcı değiştiremez).
Bu kurallar ileride `/admin` ekranından düzenlenecek; dosya şimdiden o yapıdadır.

### Qlik ajanı, Çalıştır sekmesi, QVD silme, bellek tahmini (v0.9)

**Qlik ajanı (`agent/`).** Qlik Sense sunucusunda (reload'u yapan düğümde) çalışan, bağımlılığı olmayan küçük
Node servisi: `node agent/ajan.js` (Node 12.16 ve üstü; sunucudaki Node 12.16 ile test edildi, test: `node agent/test/ajan.test.js`). Ayar: `agent/ajan.config.ornek.json` → `ajan.config.json`.
Yalnızca `x-qsd-anahtar` başlığı doğru olan (ve `izinliIstemciler` doluysa o IP'lerden gelen) istekleri kabul eder.
- *QVD silme*: dosya silinmez, bağlantı kökündeki `.qsd-cop/<gün>/` klasörüne taşınır; her işlem
  `data/ajan-audit.jsonl`'e yazılır; `silme.copGun` (30) gün sonra kalıcı silinir; geri alınabilir.
  Yalnız `silme.uzantilar` (.qvd) ve `silme.izinliBaglantilar`. Bağlantının klasörü `baglantilar`'dan, yoksa QRS'ten okunur.
- *Reload izleme*: `izleme.logKlasorleri` içinde uygulamanın en yeni script log'unu `izleme.yoklamaMs` (10 sn)
  aralıkla, yalnızca yeni eklenen kısmı okuyarak izler. Reload bitince ya da `maxDakika` dolunca kapanır.
- *Reload görevi*: QRS ile uygulamanın reload görevini başlatır (yoksa `gorevYoksaOlustur`), durumunu okur,
  durdurur. Görev zaman aşımı yönetici kuralındaki `reload.maxDakika`'ya ayarlanır (`qrs.zamanAsiminiGuncelle`).
- *Akış deposu* (0.3.0): tasarımcı akışlarını `akis.klasor` içinde saklar; bkz. v1.10.
- Testler: `node --test agent/test/`.

Tasarımcı sunucusunda `ajan.mod: http`, `ajan.url`, `ajan.anahtar` (ya da `QSD_AJAN_ANAHTAR`). `ajan.mod: kapali` ise
reload Engine üzerinden (başlatan kullanıcının kimliğiyle) yapılır ve canlı izleme Engine log'undan gelir; QVD silme kapalıdır.

**Canlı izleme.** Script her bileşenin başına ve sonuna `TRACE ##QSD <id> BASLA/BITTI` yazar (Akış ayarları:
`izleme`, varsayılan açık; ham script'te yoktur). Alt paneldeki **Çalıştır** sekmesinde bağlı uygulama için
"Reload görevi (ajan)" ya da "Doğrudan Engine reload" seçilir. Çalışan bileşen tuvalde turuncu yanıp söner,
bitenler yeşil ve süresiyle, hatalı olan kırmızı görünür; adım listesi ve log (önemli satırlar / tüm satırlar)
yanda akar. Gönderilmemiş değişiklik varsa düğme "Gönder ve reload et" olur. Süreler log satırlarındaki
zamandan hesaplanır. Yetki: rolde `reload: true`. Süre sınırı: `ayarlar.*.reload.maxDakika` (varsayılan 60).

**QVD silme.** Dosya seçicide yazma yetkiniz olan klasörlerdeki .qvd'lerin yanında 🗑 çıkar (rolde `silme: true`).
Onaydan sonra dosya çöpe taşınır; "🗑 Çöp kutusu" ile kimin ne zaman sildiği görülür ve geri alınır.
Reload sırasında silmek için **QvdSil** bileşeni (Çıktı grubu): yöntem *ajan* (yöneticinin oluşturduğu REST
bağlantısı: URL = `http(s)://<ajan>:3200/dosya/sil`, başlık `x-qsd-anahtar`; script yalnızca `QUERY` parametreleri
ekler, anahtar script'te görünmez) ya da *EXECUTE* (`del`, OverrideScriptSecurity gerekir, geri alınamaz; gerçek
yol sunucudaki `files.klasorler` eşlemesinden).

**Bellek tahmini.** Her lineage adımında modelin o ana kadarki toplam bellek tahmini `_lin_BellekTahminMB`,
kalibre edilmiş hali `_lin_BellekMB` ve katsayı `_lin_BellekKatsayi` olarak yazılır (Akış ayarları: `bellek`).
Tahmin: veri tablosu = satır × alan başına ceil(log2(tekil+1)) bit; sembol tablosu = tekil × (3 örnek değerin
ortalama uzunluğu + 8, sayıysa +8). "_" ile başlayan tablolar sayılmaz. Qlik script'inde bellek ölçen fonksiyon
olmadığı için kesin değer değildir. Reload başarıyla bitince sunucu `qlik.metadataUrl`
(`/api/v1/apps/{appId}/data/metadata`, App Metadata Analyzer'ın kullandığı servis) ile gerçek model boyutunu
okur, katsayı = gerçek / son tahmin hesaplar (`data/bellek-katsayi.json`) ve sonraki gönderimden itibaren
script'e yazar. Büyük modellerde (1000+ alan) her adım birkaç yüz ms ekleyebilir; gerekirse kapatın.

**Önizleme ve profil (v0.9.1).** Çalıştır sekmesinde "Önizleme ve profil": tuvalde seçili bileşenler (Ctrl+tık ile
birden çok, grup ya da döngü kutusu seçilirse içindekiler) ya da tüm akış, onları besleyen yukarı akış bileşenleriyle
birlikte geçici bir oturum uygulamasında çalışır (bağlı uygulama varsa ondan türetilir, veri bağlantıları için).
Hiçbir şey kaydedilmez: StoreQvd/StoreFile/QvdSil/Execute/IncrementalLoad/ApplyDictionary atlanır, lineage QVD'leri
yazılmaz, ara tablolar düşürülmez (her adımın tablosu görülebilir). Limit kaynak başınadır (QVD, dosya, klasör, SQL:
`FIRST n`); bileşenin özelliklerinde "Önizleme limiti" ile ayrıca verilebilir. Sonuçta her tablo için örnek satırlar
(Veri) ve Qlik veri yöneticisi tarzı alan profili (Profil: tip, tekil, boş, min/max/ortalama, en sık 5 değer) görünür.
Yönetici sınırları: `ayarlar.*.reload.onizlemeMaxSatir` (100.000) ve `onizlemeMaxSn` (120).
Engine çağrıları (CreateSessionAppFromApp, GetTableData, Evaluate) gerçek Qlik'te denenmedi.

### Yapay zekâ için uygulama bilgileri (AiBilgileri, v1.1)

"Model ve metadata" grubundaki **AiBilgileri** bileşeni, uygulamanın yapay zekâ tanıtım bilgilerini script'in başına değişken olarak yazar. Resolver `get_metadata` bu değişkenleri okur; çoklu uygulama ajanı soruyu hangi uygulamanın cevaplayacağını bunlarla seçer. Bilgi uygulamanın içinde durduğu için QMC özelliği girmek gerekmez.

| Değişken | Form alanı | Değer |
|---|---|---|
| `vAI_Aktif` | Yapay zekâ bu uygulamayı kullansın | `Evet` / `Hayır` |
| `vAI_Konu` | Konu | Kısa konu adı |
| `vAI_Aciklama` | Açıklama | Uygulamanın cevapladığı sorular, dönem, kapsam (tek satıra çevrilir) |
| `vAI_AnaApp` | Ana uygulama | `Evet`, `Hayır` ya da ana kaynak olduğu ölçü/konu adları (virgülle) |
| `vAI_Sahip` | Sahip | Sorumlu kişi ya da ekip |

Değerler `LET vAI_Konu = 'Olay yönetimi';` biçiminde yazılır, yani değişkenin değeri tırnaksızdır; içteki tek tırnak iki kez yazılır. Akışta yalnızca bir tane olabilir, döngü ya da koşul içine konamaz.

### Yönetim ekranı: kurallar, roller, genel ayarlar, denetim (v1.0)

Adres: `http://<sunucu>:3100/admin` (üst çubukta **⚙ Yönetim**, yalnızca yönetim yetkisi olanlara görünür). Rolde `"yonetim": true` olan ya da `Admin` kaynağında `read` grant kuralı olan girer. `modify` olmayan salt okur.

Sekmeler:

- **Kurallar.** Qlik Sense güvenlik kurallarına benzer. Her kural: kaynak deseni (`*` joker), eylemler, etki (grant / deny), kime (kullanıcı, AD grubu, rol ya da herkes), etkin/pasif, açıklama.
- **Roller.** Rol formu: seviye, izinli bileşen kategorileri, ek/hariç bileşenler, okuma ve yazma klasörleri, bağlantılar, gönder / reload / silme / yönetim.
- **Bileşen grupları.** Paletteki başlıklar buradan yönetilir; birden çok gruplama tanımlanabilir.
  - Standart gruplama kodla gelir ve değiştirilemez; "Kopyala" ile düzenlenebilir bir kopyası çıkar. "+ Yeni gruplama" boş başlar.
  - Gruplar eklenir, silinir, adlandırılır, sıralanır. Bileşen gruplar arasında ve grup içinde sürüklenir; aynı bileşen birden çok grupta olabilir.
  - Atama: herkes, rol, AD grubu, kullanıcı. En belirli düzey geçerlidir (kullanıcı > AD grubu > rol > herkes). O düzeyde birden çok gruplama varsa kullanıcı paletin üstündeki listeden seçer, seçim tarayıcıda hatırlanır. Hiç ataması olmayan Standart'ı görür.
  - Hiçbir gruba konmayan bileşenler (yeni sürümle gelenler dahil) "Diğer" başlığında çıkar; istenirse gizlenir.
  - **Gruplama yetki değildir.** İzin vermez, kaldırmaz; kaynak adları (`Sources_LoadQvd`) da değişmez. Yasaklamak için Roller ya da Kurallar kullanılır.
  - `yetki.json` içinde `gruplamalar`: `[{ "id": "g1", "ad": "Sade", "gruplar": [{ "ad": "Oku", "bilesenler": ["loadQvd"] }], "digerGoster": false, "atama": { "roller": ["analist-temel"] } }]`.
- **Kullanıcılar ve AD grupları.** Kişi ya da grup başına rol işaretleme.
- **Genel ayarlar.** Reload en fazla süre (`maxDakika`), önizleme sınırları, join koruması, otomatik aktarım. Rol / uygulama / kullanıcı katmanları JSON olarak.
- **Etkin yetki (denetim).** "Bu kişi, grup ya da rol neler yapabilir" ve "bu kaynakta kim ne yapabilir" sorguları; her satırda sonucu belirleyen kural ya da rol yazılır. Kaydetmeden önce taslakla denenebilir.
- **Değişiklik geçmişi.** Kim, ne zaman, ne değiştirdi (`data/yetki-degisiklik.jsonl`); her kayıttan önceki hal `data/yetki-yedek/` altında durur ve taslağa geri yüklenebilir.
- **Ham JSON.** Tüm dosya.

Kaydederken dosya doğrulanır (tanımsız rol, boş eylem, tekrar eden id vb.). Kaydeden yönetici kendi yönetim yetkisini kaldıramaz.

Kaynak adları (İngilizce):

| Kaynak | Anlamı | Eylemler |
|---|---|---|
| `Sources_*`, `Transform_*`, `Combine_*`, `Model_*`, `Output_*`, `Flow_*`, `Session_*`, `Patterns_*` | Bileşen kategorisi (sabit) | read |
| `Sources_LoadQvd` | Bileşen (paletten kalkar / eklenir) | read |
| `Sources_LoadQvd_where` | Parametre: read deny = gizli, modify deny = kilitli | read, modify |
| `Connection_<ad>` | Veri bağlantısı | read |
| `App_<app id>` | Qlik uygulaması | publish, reload |
| `Files_<klasör bağlantısı>` | lib:// klasörü | read, modify, delete |
| `Preview` | Önizleme ve profil | execute |
| `Admin` | Yönetim ekranı | read, modify |

Karar sırası: önce daha belirli kaynak (joker dışı karakter sayısı), sonra daha belirli özne (kullanıcı > AD grubu > rol > herkes), ikisi de eşitse deny. Hiçbir kural uymazsa rol tanımı geçerlidir. Örnek: "herkes için `App_X` publish deny" + "yonetici rolü için `App_X` publish grant" → yalnızca yöneticiler gönderir.

Gizli ya da kilitli parametre formda görünmez ya da 🔒 ile kilitli görünür, yeni bileşen bu değerle eklenir. Değer kuralda `deger` ile verilmezse bileşenin varsayılanıdır. Sunucu, script üretirken farklı değeri hata sayar (gönderim reddedilir).

### Kontroller (reload'dan önce)

- Döngü, bağlı olmayan giriş, aynı girişe iki tablo
- Aynı tablo adını iki düğümün üretmesi (birleştirmek için ConcatTo)
- Girişte olmayan alan (Transform, DropFields, RenameField)
- `as` verilmemiş ifade, iki kez tanımlı alan, tırnak dışında `;`
- Join: ortak alan yok (kartezyen), beklenen anahtardan farklı ya da çok alanlı anahtar
- `ApplyMap('X')` kullanılıp X mapping'inin bağlı olmaması
- Concat'te farklı alan setleri (bilgi)
- Sonda iki tablo arasında birden çok ortak alan (sentetik anahtar)
- Hiç "modelde kalsın" tablo olmaması

### Lineage çıktısı

Her alt rutin işlemden önce ve sonra tablonun alanlarını ve satır sayısını okur, `_Lineage` tablosuna bir
satır yazar. Reload log'una da `##LIN <adım> BASLA/BITTI` işaretlerini bırakır. İfade metni QVD'ye
yazılmaz; `$()` değişkenleri açılmış haliyle reload log'unda iki işaret arasında durur.
`CALL LineageKapat` nihai modelin tablo/alan/kardinalite fotoğrafını alır ve iki QVD'yi yazar.

| QVD | Alanlar |
|---|---|
| `Lineage_<app>.qvd` | `_lin_App, _lin_Adim, _lin_Islem, _lin_Hedef, _lin_Kaynak, _lin_KaynakAlanlar, _lin_OnceAlanlar, _lin_SonraAlanlar, _lin_OnceSatir, _lin_SonraSatir, _lin_BeklenenAnahtar, _lin_Zaman, _lin_Basla, _lin_Bitis, _lin_SureSn, _lin_Akis, _lin_Kullanici, _lin_BellekTahminMB, _lin_BellekMB, _lin_BellekKatsayi, _lin_Dugum, _lin_KaynakSablon, _lin_Tur, _lin_AkisSurum` |
| `Model_<app>.qvd` | `_ms_Tablo, _ms_Alan, _ms_TabloSatir, _ms_Kardinalite, _ms_Zaman` |
| `KolonLineage_<app>.qvd` | bkz. "Kolon lineage" |
| `Lineage_<app>_YYYYMMDD_hhmmss.qvd`, `KolonLineage_<app>_YYYYMMDD_hhmmss.qvd` | Aynı içerikle tarihli geçmiş kopya (Akış ayarları: "Tarihli geçmiş kopya", varsayılan açık) |

**Normalizasyon alanları (v1.3).** Lineage'ı çalıştırmalar arasında karşılaştırmak için:

- `_lin_Dugum`: satırı yazan bileşenin akıştaki id'si. Adım numarası değişse de aynı kalır (kararlı anahtar).
- `_lin_KaynakSablon`: kaynak yolun açılmamış hali; `$(vDonem)` → `{vDonem}`. Yol yalnızca bir ForEach
  değişkeniyse döngünün FileList/DirList deseni yazılır (`lib://QVD/Aylik/Cagri_*.qvd`).
  `_lin_Kaynak` ise o turda gerçekten okunan dosyadır.
- `_lin_Tur`: döngü turu, iç içe döngülerde `dis#2/ic#5`, LoadFolder dosyaları için ayrıca `dosya#n`.
- `_lin_AkisSurum` / `_kl_AkisSurum`: akışın 8 haneli özeti (FNV-1a). Bileşen, veri, bağlantı ya da ayar
  değişince değişir; kutuları taşımak ve app bağı değiştirmek değiştirmez. Kasıtlı geliştirme ile
  gürültüyü ayırmak için kullanılır.
- Eski tarihli kopyaların silinmesi (saklama süresi) henüz yok; ajanın işi olarak planlandı.

---

### v1.5: kullanım bulguları (2026-12-19)

- **Adlar:** JoinTo → **Join**, ConcatTo → **Concat**, KeepTo → **Keep**, AutoGenerate → **LoadAutoGenerate**. Akış JSON'undaki
  tür adları (`join`, `concat`, `keepTo`, `autoGenerate`) ve kütüphane SUB adları değişmedi; eski akışlar olduğu gibi açılır.
- **LoadInline:** Alanlar (ifade yazılabilir, varsayılan `*`) ve Koşul kutusu var. LoadInline ve LoadAutoGenerate'in üstüne
  PrecedingLoad konabilir.
- **Alan biçimlendirici:** Alan listesi kutuları (Alanlar, GROUP BY, anahtar parçaları …) odaktan çıkınca biçimlenir: satır
  sonundaki virgüller atılır, aynı satıra virgülle yazılan alanlar ayrı satırlara bölünür (parantez/tırnak içindeki virgüller
  bölünmez). Kutunun altındaki "Biçimlendir" ile elle de çalışır.
- **Concat çoklu kaynak:** "kaynaklar" girişine istenen kadar tablo bağlanır; her biri sırayla hedefe eklenir ve düşer.
- **Mapping her yükleme bileşeninde:** LoadQvd, LoadFile, LoadSQL, LoadFolder, LoadInline, LoadAutoGenerate, Aggregate,
  LoadParquet, LoadXmlJsonHtml, LoadRest, LoadFromField, IncrementalLoad ve PartialReload'da "mapping" girişi var.
  `ApplyMap('X', …)` kullanılıp X bağlı değilse hata (bağlantı, mapping'in önce yüklenmesini garanti eder).
- **MasterCalendar:** aralık ya bağlı tablodaki tarih alanının min-max'ı ya da başlangıç/bitiş ifadesi
  (`MakeDate(2020,1,1)`, `Today()` …). Süzme koşulu takvim alanlarını kullanabilir (`IsGunuMu = 1`). Yeni SUB:
  `MasterCalendarAralik`.
- **SectionAccess karma kaynak:** yetki parçaları INLINE, QVD ve SQL karışık; alt alta eklenir (alanlar aynı ve büyük harf
  olmalı). QVD/SQL değerleri `Upper()` ile büyük harfe çevrilir. Eski tek kaynaklı akışlar okunur.
- **Elle drop denetimi:** "Modelde kalsın" işaretli tablo sonra DropTable bileşeniyle ya da Özel script'te `DROP TABLE` ile
  düşürülürse hata. İşaretsiz tablolar zaten son kullanıldıkları adımdan hemen sonra otomatik düşer (bellek en erken boşalır).
- **Tablo rolleri:** Veri modeli ekranında her tablo "Ölçü (fact)" ya da "Boyut" olarak işaretlenir; script sonunda
  `COMMENT TABLE [T] WITH 'role=measure|dimension'` yazılır (aynı tabloda CommentTable varsa açıklaması korunur).
- **Veri modeli ekranı:** tablolar sürüklenir (konumlar akışta `settings.modelKonum` olarak saklanır, akış sürümünü
  değiştirmez), görünüm Tüm kolonlar / Yalnız anahtarlar / Yalnız tablo adı, "Otomatik yerleşim" (en çok ilişkili tablo
  ortada). İlişki çizgileri anahtar kolon satırından çıkar ve tabloların üstünde çizilir; kolonlar tek hizada.
- **Kolon lineage ekranı:** hedefler solda liste (modeldeki tablolar, yazılan QVD'ler, diğer dosyalar).
- **Önizleme (Çalıştır):** satır limiti LoadInline, LoadAutoGenerate, LoadParquet, LoadXmlJsonHtml, LoadRest ve LoadFromField
  için de uygulanır; önizleme kütüphaneyi her zaman gömülü kullanır (sunucudaki eski Lineage.qvs limitsiz yüklemeye yol
  açmasın). Genel limitin altında kapsamdaki her kaynak listelenir ve tek tek limit verilir (tarayıcıda akış adına göre
  saklanır); bileşenlerdeki eski "Önizleme limiti" alanı kaldırıldı. Varsayılan sonuç, seçili bileşenler çalıştıktan
  sonraki modeldir (join/concat kaynakları ve DropTable ile düşenler görünmez); "Düşürülen ara tabloları da göster" ile eski
  davranış. Reload hatasında artık "HTTP 201" yerine hata satırları ve log görünür.
- **Kütüphane sürümü:** Lineage.qvs `vLinKutuphaneSurum = 15` tanımlar; Must_Include modunda sürüm farklıysa reload log'una
  uyarı yazılır. Sunucudaki `lib://Meta/Lineage.qvs` dosyasını bu sürümdeki `qlik/Lineage.qvs` ile güncelleyin.
- **Arayüz:** sağ tık menüsü her yerde kapalı; mini harita kapatılır/köşeden köşeye taşınır (tuvaldeki zoom düğmelerinin
  altında); sol panel, akış tuvali ve alt panel tam ekran açılır (⛶, Esc ile çıkış, diğer panellerin boyutu korunur).

### v1.6: Qlik script renklendirme ve sözdizimi denetimi (2026-12-19)

- **Serbest metin kutuları artık Qlik script editörü gibi.** Alanlar, ifadeler, WHERE, GROUP BY, özel script ve SQL kutuları CodeMirror 6 ile açılır:
  - **Renklendirme:** anahtar kelime, fonksiyon, metin, alan adı (`[..]`, `".."`), `$(değişken)`, sayı ve yorum.
  - **Otomatik tamamlama:** Qlik fonksiyonları (grubuyla), anahtar kelimeler ve bileşene gelen giriş alanları.
  - **Yazarken uyarı:** kapanmamış tırnak, yorum ya da köşeli parantez ile parantez dengesi hata olarak işaretlenir. Bilinmeyen fonksiyon uyarı, eskimiş fonksiyon bilgi olarak gösterilir.
  - SQL kutularında `--` yorumu tanınır ve veritabanı fonksiyonları için uyarı verilmez.
- **Sözlük Engine'den gelir.** Sunucu `GetBaseBNF('S')` ile fonksiyon ve anahtar kelime listesini çeker. `GetBaseBNFHash` değişmedikçe yeniden çekmez; listeyi `data/qlik-sozluk.json` dosyasında önbellekte tutar. Engine'e ulaşılamazsa gömülü liste kullanılır. Uç nokta: `GET /api/script/sozluk`.
- **Kesin denetim Engine ile yapılır.** Kontroller sekmesindeki "Qlik Engine ile sözdizimini denetle" düğmesi, script'i oturum uygulamasında `CheckScriptSyntax` ile denetler; hiçbir şey çalıştırılmaz. Hatalar `##QSD` işaretleri üzerinden bileşene eşlenir; tıklayınca bileşen seçilir. Uç nokta: `POST /api/script/denetle`.
- **Hatalı script Qlik'e gitmez.** "Qlik'e gönder", otomatik aktarım ve önizleme önce sözdizimini denetler. Hata varsa durur ve `SYNTAX` hatasıyla bileşen ile satırı gösterir. Engine denetimi çalışamazsa (bağlantı hatası) gönderim eskisi gibi devam eder.
- Üretilen script paneli de aynı renklendirmeyi kullanır.
- **Gerçek Qlik'te denenmedi:** Engine'in sekme ve satır numaralarının 0 tabanlı olduğu varsayıldı; ilk gerçek denemede doğrulanmalı.

### v1.7: Yükleme seçenekleri (madde 4 ve 20, 2026-12-19)

Serhan'ın kararı: WHERE/WHILE ve Distinct, Order By, Group By, RowWindow, Limit, FilterExists, AutoNumberKey ayrı bileşen değil, yükleme bileşenlerinin parametresidir. Böylece uyumsuz bileşenler bir arada kullanılamaz ve yetkiler parametre olarak yönetilir.

- **Seçenekler bölümü.** LoadQvd, LoadFile, LoadSQL, LoadFolder, LoadInline, LoadParquet, LoadAutoGenerate ve Transform'un özellik panelinde bulunur. Açılıp kapanan seçenekler:
  - **DISTINCT**
  - **Gruplama** (GROUP BY): toplama yardımcısıyla gelir (Sum/Count/Count DISTINCT/Avg/Min/Max).
  - **Sıralama / pencere** (ORDER BY ve Previous/Peek ifadeleri): hazır kalıplar var (önceki değer, öncekiyle fark, kümülatif toplam, grup içi sıra no). Kalıp gereken sıralamayı da önerir.
  - **Limit** (FIRST / SAMPLE)
  - **Exists süzgeci** ([Not] Exists): referans alan önceden yüklenen alanlardan seçilir.
  - **WHILE**
  - **Anahtar** (bileşik anahtar, istenirse AutoNumber)
- **Düğüm kartı** açık seçenekleri rozet olarak gösterir.
- **Qlik kuralları denetlenir:**
  - GROUP BY ile `*` kullanılamaz; grupta olmayan ve toplanmayan alan hata verir.
  - Sıralama olmadan pencere ifadesi uyarı verir.
  - WHERE ile WHILE birlikte uyarı verir.
  - Exists'in referans alanı önceden yüklenmiyorsa uyarı verir.
  - SAMPLE oranı ve FIRST sayısı doğrulanır.
  - QVD okumasının optimize olmaktan çıktığı durumlar bilgi olarak gösterilir.
- **ORDER BY yalnızca RESIDENT'ta geçerlidir.** Dosya, QVD, SQL ve INLINE yüklemelerinde sıralama tablo yüklendikten sonra ikinci bir sıralı geçişle yapılır (`RENAME → TransformAs('Sirala') → DROP`); pencere ifadeleri bu geçişte hesaplanır. Transform'da sıralama tek geçiştir; GROUP BY ile pencere birlikteyse iki geçiş yapılır.
- **Yetki:** Her seçenek bir parametredir (distinct, groupBy, orderBy, pencere, limitTur, limitDeger, existsRefAlan, existsAlan, existsNot, whileCond, anahtarAd, anahtarParcalar, anahtarAyrac, anahtarAutoNumber). Yönetici kuralıyla gizlenir (seçenek görünmez) ya da kilitlenir. Kural kaynağı: `Flow_<Bileşen>_<parametre>`.
- **Eski ayrı bileşenler** (Distinct, Sort, RowWindow, Limit, FilterExists, AutoNumberKey, Aggregate, WhileLoop) palette görünmez. Eski akışlarda çalışmaya devam ederler ve analizde nereye taşındıklarını söyleyen bilgi mesajı çıkar. Palette arandıklarında da yeni yerleri gösterilir.
- **Kütüphane sürümü 16:** yükleme SUB'larına `vOn` (DISTINCT), `vSon` (GROUP BY/ORDER BY) ve `vWhile` eklendi. Sunucudaki `Lineage.qvs` güncellenmelidir; eski sürüm include edilirse script uyarı yazar.
- **Kolon lineage** anahtar ve pencere alanlarının kaynağını da izler. Ham script dışa aktarımı seçenekleri düz Qlik söz dizimiyle yazar.

### v1.8: Bulgular (2026-12-19)

- Kullanımdan kalkan bileşenler (Aggregate, FilterExists, AutoNumberKey, Distinct, Sort, RowWindow, Limit, WhileLoop) tamamen kaldırıldı; bu işler yükleme bileşenlerinin "Seçenekler" bölümünde.
- Ad değişiklikleri: Transform → **Resident**, SetVariable → **Variable**, QvdSil → **DeleteQvd**. Yetki kaynak adları etiketten türer (eski adlı kurallar otomatik uyar, aşağıya bakın).
- Variable: bir bileşende birden çok LET/SET değişkeni; akışta hepsi liste olarak görünür.
- MasterCalendar "başlangıç–bitiş" modunda giriş yok, tarih alanı varsayılanı `Tarih` (önizleme artık çalışır).
- Önizleme/Çalıştır: yalnız akışın sonunda kalan tablolar gösterilir (ara tablolar düşer). Önizleme limiti her kaynaktan sonra `NoOfRows` ile ayrıca kesilir (FIRST uygulanmasa da).
- Veri modeli rolleri: Metrik, Boyut, Link (`COMMENT TABLE 'role=link'`).
- Serbest alanlar (WHERE, GROUP BY, ORDER BY, WHILE, koşullar, değerler) çok satırlı; Qlik ifadeleri odak kaybında ve ⇥ ile biçimlenir (core/bicimle.ts).
- Üretilen script: beyaz zemin, Qlik benzeri renkler, yalnız görünen satırları renklendiren CodeMirror görünümü (yazarken yavaşlama giderildi).
- Sağ ayar paneli tam ekran; alt panelin daralt düğmesi yan paneller gibi.
- Mapping: görünür bağlantı noktası yok; LoadMap çıkışından sürüklerken hedef bileşenin tamamı bırakma alanı olur. Bir bileşene birden çok mapping, bir mapping birden çok bileşene bağlanabilir; PrecedingLoad da mapping alabilir.
- Akış ayarlarında **Akış yönü**: Soldan sağa (varsayılan) / Yukarıdan aşağıya. Bağlantısız adımların numarası bu yöne göre verilir; ⊞ düğmesi akışı bu yöne göre otomatik yerleştirir (çalışma sırası korunur).
- Script paneli ertelenmiş (asenkron) güncellenir: yazılan karakter önce ekrana basılır, script üretimi ve panel boşta güncellenir (6x yavaşlatılmış işlemcide tuş gecikmesi 95 ms → 49 ms).
- Bileşen adları her dilde İngilizce: Özel script → **CustomScript**, Grup → **Group**, AiBilgileri → **AiInfo**. Yetki kaynakları: `Flow_Ozelscript_*` → `Flow_CustomScript_*`, `Flow_Grup_*` → `Flow_Group_*`, `Model_AiBilgileri_*` → `Model_AiInfo_*`; ayrıca `Transform_Transform_*` → `Transform_Resident_*`, `Flow_Setvariable_*` → `Flow_Variable_*`, `Output_QvdSil_*` → `Output_DeleteQvd_*`. Eski adlarla yazılmış kurallar otomatik olarak yeni adlara uyar (core/kurallar.ts kaynakGoc); yetki.json'u elle değiştirmek gerekmez.
- **Arayüz dili:** üst çubukta, giriş ve yönetim ekranında dil seçici (TR / EN, tarayıcıda saklanır, akış korunarak anında değişir). Kaynak dil Türkçe; metnin kendisi anahtardır. Dil dosyası `web/src/dil/en.json` ({"Türkçe metin": "çeviri"}). Yeni dil: `web/src/dil/<kod>.json` + `ui/dil.ts` DILLER listesine bir satır. Eksik çevirileri listelemek: `cd web && npx vite-node tools/dil-kontrol.ts`. Çevrilenler: tüm ekran metinleri, bileşen açıklama/form alanları, kontroller (hata/uyarı mesajları), yetki mesajları. Henüz Türkçe kalanlar: Yardım penceresindeki uzun açıklamalar, kolon lineage dönüşüm açıklamaları, sunucudan gelen hata metinleri; üretilen script'teki yorum ve TRACE satırları bilerek Türkçe.
- Lineage.qvs değişmedi (sürüm 16).

### v1.8.1: Düzeltmeler (2026-12-19)

- `%` (ve `$`, `#`, `@`) ile başlayan alan adları (`%LinkKey` gibi) artık tek ad sayılır: renklendirme ve **Biçimlendir** `%`'yi ayırıp `% LinkKey` yazmıyor. Ad kuralı core/fields.ts ile aynı: harf, `_ % # @ $` ile başlar; rakam ve `.` içerebilir.
- Qlik sözdizimi denetimi (Çalıştır, önizleme, gönderim):
  - Engine'in `qLineInTab` değeri 1 tabanlı; hata bir alt satırda (ör. `ELSE`) gösteriliyordu, düzeltildi.
  - Gömülü lineage kütüphanesindeki (`///$tab Lineage`) hatalar gösterilmez ve gönderimi durdurmaz: SUB gövdeleri çalışma anında dolan değişkenlerle çalışır (`LOAD $(vOn) $(vF) FROM [$(pDosya)]`), statik denetim bunları boş görüp yanlış hata verir.
  - `$(…)` içeren deyimdeki hata ⚠ uyarı olarak gösterilir, gönderimi/önizlemeyi durdurmaz (değişkenin değeri denetimde bilinmez).
- Variable bileşeninde değişken adı kutusu daralıyordu (LET/SET seçimi tüm genişliği alıyordu); düzeltildi.

### v1.8.2: Okunabilir script (2026-12-21)

- Qlik'e gönderilen script'in sonuna **"Ham script (okuma için)"** sekmesi eklenir: akışın elle yazılmış gibi ham Qlik karşılığı, tüm satırları `//` yorumu olduğundan çalışmaz. Tasarımcı sekmesiyle birlikte her gönderimde yenilenir (keepFirstTab modunda ilk sekmeden sonrası tasarımcınındır). Join koruması ve bellek ölçümü bu sekmede gösterilmez (".qvs indir" ham script'i korumaları içerir). Kapatmak için Akış ayarları > "Ham script'i ayrı sekmede (yorum olarak) yaz". Önizlemede yazılmaz.
- Ham script açıcısı: `A and B` / `A or B` koşulları bir taraf belliyse çözülür; açılmamış `$(…)` içeren koşullar artık yanlışlıkla çözülmez; içi boş kalan IF blokları atılır.
- **Ajansız reload görevi (`ajan.mod: "qrs"`).** Ajan kurulmadan QMC görevi: tasarımcı sunucusu QRS'e (`ajan.qrsUrl`, ör. `https://qlik-server:4242`) `qlik.auth` sertifikalarıyla (type `cert`) doğrudan gider; uygulamanın görevini bulur, yoksa `QSD reload <appId>` adıyla oluşturur (`ajan.gorevYoksaOlustur`), zaman aşımını `reload.maxDakika`'ya eşitler (`ajan.zamanAsiminiGuncelle`), başlatır, durumunu okur, durdurur. Canlı log yoktur: reload bitince script log QRS'ten indirilir ve adımlar o an işaretlenir (süreler log zamanlarından). QVD silme/çöp kutusu bu modda yoktur. Gerekli: tasarımcı sunucusundan Qlik merkezi düğümüne TCP 4242; QRS kullanıcısı `ajan.qrsKullanici`.
- `ajan.mod: kapali` iken Çalıştır yalnız doğrudan Engine reload yapar (görev açılmaz).
- **Preceding load düzeltmesi (gerçek Qlik'te görüldü):** Qlik, ifadenin ortasındaki `$(vPL)` açılımındaki `;` karakterlerini ayrı LOAD saymıyor; katmanlar sessizce yok sayılıyordu (tabloda yalnız alttaki LOAD'un alanları kalıyordu, sonraki adımda "field not found"). Artık preceding load'u olan adımda kütüphane rutini satır içine açılır ve katmanlar düz metin olarak yazılır (`// AutoGen (preceding load için satır içine açıldı)`). Preceding adımları kaynağının hemen arkasından numaralanır.

### v1.8.3: Script görünümü seçimi (2026-12-21)

- "Üretilen script" araç çubuğunda açılır kutu: **Lineage üzerinden** (varsayılan, Qlik'e gönderilen tasarımcı script'i) ya da **Ham script**. Görünüm, Kopyala ve ".qvs indir" bu tek seçime göre çalışır (ham seçiliyken dosya `<ad>_ham.qvs`). Seçim tarayıcıda hatırlanır. Eski ".qvs indir ▾" menüsü kaldırıldı. Ham görünümde satıra tıklayınca düğüm seçilmez.

### v1.9: Script sekmeleri ve INLINE satır sınırı (2026-12-21)

- **Sekmeler.** Qlik'e gönderilen script tek sekme yerine anlamlı sekmelere bölünür: `Tasarımcı` (ayarlar, kütüphane), gömülü modda `Lineage`, sonra adımlar, en sonda `Kapanış` (lineage kapanışı, tablo rolleri, kolon lineage). Adım sekmesinin adı: adım bir bileşen grubunun (Group) içindeyse grubun adı, değilse adımın beslediği ve modelde kalan ilk tablo (çıkış bağlantıları izlenir; ara tablolar ve mapping'ler hedef tabloya gider). Tablosu olmayan adım (Variable, ApplyDictionary…) bulunduğu sekmede kalır; baştakiler `Hazırlık` sekmesindedir. Sekmeler çalışma sırasını izler, sıra değişmez: akışta iki tablonun adımları iç içe çalışıyorsa sekme de iki kez açılır (`Olay`, `SLA`, `Olay (2)`). Bunu önlemek için tuvalde aynı tablonun adımlarını yan yana koyun ya da Group ile gruplayın.
- Sekme sınırı yalnızca en dış düzeydeki adımlar arasına konur; IF/döngü/hata modu bloğu ve tek bir adım (ör. uzun INLINE) bölünmez. Sekme yaklaşık `Sekme başına en fazla satır`ı (Akış ayarları, varsayılan 500) aşınca sonraki adım yeni sekmede (`Talep (2)`) başlar; tek başına sınırı aşan adım kendi sekmesine alınır. Kapatmak için Akış ayarları > "Script'i sekmelere böl". Önizlemede bölünmez.
- Ham script sekmesi de aynı bölünür (`Ham script (okuma için)` açıklama, ardından `Ham · Talep` gibi sekmeler; içleri yorum). Ham .qvs indirmesi de sekmelidir; boş kalan sekmeler yazılmaz.
- `keepFirstTab` gönderiminde mevcut uygulamanın ilk sekmesi korunur, sonraki tüm sekmeler tasarımcınındır (değişmedi).
- **INLINE satır sınırı.** LoadInline verisi en fazla 100 satır (başlık hariç); aşan akış hata verir ve Qlik'e gönderilmez. Yönetim > Genel ayarlar > "Bileşen sınırları"ndan değiştirilir; rol, **AD grubu** (yeni katman: `ayarlar.gruplar`, anahtar grup adı), uygulama ve kullanıcı katmanında `"bilesen": { "inlineMaxSatir": N }` ile farklı değer verilebilir. Birden çok rol/grupta en yüksek değer geçerlidir; kullanıcı katmanı en son uygulanır.

### v1.8.4: Biçimlendirici veri kutularına dokunmaz (2026-12-22)

- LoadInline verisi ile CommentTable, AiInfo ve Group açıklamaları kutudan çıkınca artık biçimlenmez ve denetlenmez (`core/editorMod.ts`). Önceden INLINE verisi bozuluyordu: `15.03.2018` -> `15.03 .2018`, `20GB` -> `20 GB`. Daha önce bozulmuş veri kendiliğinden düzelmez, kutuda elle düzeltilmelidir.

### v1.10: Akışlar Qlik sunucusunda (2026-12-22)

TFS entegrasyonuna kadar akışlar Qlik sunucusundaki ajan üzerinden saklanır. Tarayıcıdaki otomatik kayıt çalışma taslağı olarak durur; sunucuya yalnız **Kaydet** ile yazılır.

- **Ekran.** Üst çubukta **Akışlar** (listele, ara, aç, sil, silineni geri al, yeni akış olarak kaydet) ve **Kaydet** (Ctrl+S). Kaydedilmemiş değişiklik varken başka akış açılırsa onay istenir. Yeni akış olarak kaydedilen kopya Qlik uygulamasına bağlı olmaz; iki akış aynı uygulamaya yazmaz.
- **Birbirini ezme koruması.** Her kayıt sürüm numarasını artırır. Siz açtıktan sonra başkası kaydettiyse kayıt durur; sunucudakini açar ya da üzerine yazarsınız.
- **Yetki.** Kural yoksa akışı yalnız oluşturan ve yöneticiler görür, değiştirir, siler. Başkalarına `/admin` > Kurallar'dan `SavedFlow_<akış id>` (ya da `SavedFlow_*`) kaynağıyla `read`, `modify`, `delete` verilir. Id, Akışlar listesinde akış adının ipucunda görünür. Açılan akış gönderilirken kullanıcının bileşen, yol ve uygulama yetkileri yine denetlenir.
- **Ajan 0.3.0.** `ajan.config.json`: `akis.klasor` (varsayılan `./data/akislar`, config dosyasına göre), `akis.surumSayisi` (50), `akis.copGun` (30; 0 = hiç silinmez). Dosyalar: `<id>.akis.json`, eski sürümler `.surumler/<id>/<sürüm>.akis.json`, silinenler `.silinen/`. Her işlem `ajan-audit.jsonl`'e yazılır. Klasörü yedek planınıza ekleyin. Uçlar: `GET /akis`, `GET /akis/oku?id=`, `POST /akis/kaydet`, `POST /akis/sil`, `GET /akis/cop`, `POST /akis/geri-al`.
- **Gerekli ayar:** tasarımcı sunucusunda `ajan.mod: "http"`. `qrs` ve `kapali` modlarında Akışlar ve Kaydet kapalıdır, nedeni düğmenin ipucunda yazar; taslak ve JSON indirme çalışmayı sürdürür. `http` moduna geçince reload görevi de ajan üzerinden başlar.
- Tasarımcı API'si: `/api/akislar` (GET, POST), `/api/akislar/:id` (GET, PUT, DELETE), `/api/akislar/cop`, `/api/akislar/:id/geri-al`. Depo `server/src/akis/akis-deposu.ts` içindeki `AkisDeposu` arayüzünün arkasındadır; TFS aynı arayüzle eklenir.
- Eski sürümü ekrandan geri yükleme yoktur; dosya `.surumler` klasöründedir.
- Lineage.qvs değişmedi (sürüm 16).

### v1.11: Ok çizmeden tablo seçme (2026-12-22)

- **Ok isteğe bağlı.** Girişteki veriyi okumayan, yalnızca tablo adı isteyen ya da tüm modelde geçerli 15 bileşende ok çizmek gerekmez, tablo listeden seçilir:
  - Tablo gerekmez (isteğe bağlı seçim yalnızca sırayı belirler): RenameField, RenameFieldsByMap, CommentField, TagField, UntagField, Derive.
  - Bir tablo: RenameTable, CommentTable, StoreQvd, StoreFile, VariablesFromTable, DataQualityCheck.
  - Bir ya da birden çok tablo: DropFields (ya da "Tüm tablolardan sil"), DropTable, LoosenTable.
- **Çalışma sırası.** Seçim, tabloyu en son üreten ya da değiştiren adımdan bu bileşene kesik çizgi olarak görünür ve ok gibi sırayı belirler. Aynı tabloyu seçen adımlar kendi aralarında tuvaldeki yerine göre sıralanır. Tablonun ara bir hâli gerekiyorsa o adımdan ok çizin; çizilen ok seçimin yerini alır. Tablo da ok da yoksa (RenameField vb.) sırayı bileşenin tuvaldeki yeri belirler; alan o ana kadar yüklenmemişse hata verilir.
- Kesik çizgi akış JSON'una yazılmaz, seçimden hesaplanır (`core/tabloSecimi.ts`); veri: `tablolar` (satır satır), DropFields'ta `tumTablolar`. İkisi de yönetici kuralıyla kilitlenebilen parametrelerdir. Tablonun adı değişince seçim de değişir.
- "Modelde kalsın" ok çizilmemiş bileşende görünmez; tabloyu üreten bileşendeki ayar geçerlidir.
- **RenameField düzeltmeleri.** Alan başka tablolarda da varsa yeni ad orada da şemaya, veri modeline ve kolon lineage'a yansır. Modelde zaten olan bir ada çevirmek artık hatadır (Qlik iki alanı aynı ada getirmez).
- Bir tablo okla bağlı olmayan bir adımda değişirse (ör. RenameField), aynı tablodan daha önce çekilmiş oklar o adımdan sonra güncel alanları görür. Önizleme de bu adımları kapsama alır.
- Lineage.qvs değişmedi (sürüm 16). Gerçek Qlik'te denenmedi.

### v1.12: Tuvalde geri al / ileri al (2026-12-22)

- Tuvalin sol altındaki düğmelerde ↶ geri al, ↷ ileri al. Kısayollar: **Ctrl+Z** geri; **Ctrl+Y** ya da **Ctrl+Shift+Z** ileri (Mac'te Cmd).
- Kapsam: bileşen ekleme, silme, taşıma, boyutlandırma, bağlama, gruplama, otomatik yerleşim, bileşen parametreleri ve akış ayarları. "Yeni", örnek, dosya ya da sunucudan akış açma da geri alınır; önceki akış adı, Qlik bağı ve sunucu kaydıyla döner.
- Sürükleme tek adımdır; art arda yazılan metin 0,6 sn durunca tek adım olur. Son 100 adım tutulur, sayfa yenilenince silinir.
- İmleç bir metin kutusundayken Ctrl+Z o kutunun kendi geri almasıdır. Akış adı, Qlik uygulama bağı ve veri modeli ekranındaki konumlar geri alınmaz.
- Otomatik aktarım açıksa geri alınan hal de değişiklik sayılır ve Qlik'e yazılır.

### v1.13: Settings değişkenleri liste olarak, varsayılanlar katmanlı (2026-12-22)

- **Settings bileşeni** artık metin kutusu değil, Variable gibi satır satır değişken listesidir: ad, SET/LET, değer. Varsayılan değişken değiştirilebilir (`değişti`), bu akışta yazılmaz yapılabilir (✕), ↺ ile varsayılana döner; yeni değişken eklenebilir.
- **Varsayılanlar `/admin` > Genel ayarlar > "Settings bileşeni: varsayılan değişkenler"** tablosundan yönetilir. Önce katman seçilir: genel → rol ve AD grubu → uygulama → kullanıcı. Boş bırakılan özellik üst katmandan devralınır. Uygulama katmanı, akış o uygulamaya bağlıysa ya da gönderilirken geçerlidir.
- **Durum:** `serbest` (kullanıcı değiştirebilir), `kilitli` (akıştaki değer kullanılmaz; aynı ad Variable bileşeninde hata verir), `kapali` (varsayılan olarak yazılmaz). Kilit sunucuda uygulanır. CustomScript, Include ve VariablesFromTable içindeki SET'ler bu denetimin dışındadır; Settings bileşeni olmayan akışa değer yazılmaz.
- **Akışta yalnız fark saklanır** (`degiskenler`). Dokunulmamış değişken her gönderimde güncel varsayılanı alır; yönetici varsayılanı değiştirirse mevcut akışlara sonraki gönderimde yansır. Kullanıcı katmanı kullanılırsa aynı akış farklı kullanıcıda farklı değer üretebilir.
- Birden çok rol ya da grupta değer ilk tanımlayandan, durum en serbest olandan gelir.
- `yetki.json`: `ayarlar.<katman>.bilesen.settings`, ör. `{ "DateFormat": { "value": "'YYYY-MM-DD'", "durum": "kilitli" } }`.
- Eski akışlardaki ayar metni açılırken listeye çevrilir; metinde olmayan varsayılanlar "yazılmaz" sayılır, yani satırlar aynı kalır.
- Akışta birden çok Settings varsa uyarı verilir.
- Lineage.qvs değişmedi (sürüm 16).

### v1.14 - v1.17: Kavramlar, sürümler ve prod talebi (2026-12-22)

Modeldeki bir alan **kavram** olarak izlenir; formülü ya da satır kuralları değişince Tasarımcı bunu fark eder. Dev'de bu yalnız bir bildirimdir, hiçbir şeyi durdurmaz. Onay yalnız prod'a giderken, uygulamanın taşınacak sürümü için verilir. Alt paneldeki **Kavramlar** sekmesi; akış bir Qlik uygulamasına bağlı olmalıdır.

- **İz:** her model alanı için kaynaktan alana tek formül ve o alanı etkileyen satır kuralları hesaplanır; ara tablolar ve ara adlar yok sayılır. Formül **Kolon lineage** sekmesinde de görünür.
  - İzi değiştirmeyenler: ara adım ekleme/çıkarma, resident yerine preceding load, ara alan adları, dönüşümün üst QVD katmanına taşınması, fazladan STORE/LOAD, `A*B` yerine `B*A`, outer join.
  - İzi değiştirenler: formül, kaynak kolon, WHERE, DISTINCT, GROUP BY, limit, concat, inner join ve benzeri satır kuralları.
  - Left join izi değiştirmez; satır çoğaltıp çoğaltmadığı Tasarımcı'dan başlatılan reload'da ölçülür, çoğaltırsa kavram bozulur.
- **Durumlar:** `yeni` (onaylı sürümü yok), `onaylı` (onaylı bir sürümle aynı), `değişti`, `bozuldu` (alan modelden kalktı ya da join satır çoğalttı). Yalnız alan adı değiştiyse yeni ada bağlama önerilir. Değişiklik geri alınırsa durum kendiliğinden `onaylı`ya döner.
- **Prod talebi:** bir talep = bir uygulamanın bir akış sürümü. Kavramlar > **Prod talebi** ile açılır, dev'e son gönderilen sürüm sabitlenir; dev'deki sonraki işler talebe girmez.
  - Rapor, bu sürümü prod'da duran sürümlerle karşılaştırır: değişen kavramlar (nedenine göre gruplu, eski ve yeni formül), kavram olmayan değişen alanlar ve **bu sürüm yüzünden diğer uygulamalarda değişen kavramlar**. Mimarın onayı bunları da kapsar; diğer uygulama için ayrı talep gerekmez, onun kavramının geçmişine bu talep yazılır.
  - Bir uygulamanın prod'daki reload'u bozulacaksa talep onaya sunulamaz; sıradaki adım yazılır (önce diğerini taşı, ya da eski kolonu da yazarak taşı → diğerini yeni kolona geçir ve taşı → eski kolonu kaldır).
  - Testçiler her kavramı "test edildi" ya da "sorunlu" diye işaretler. İşaret formüle bağlıdır: formül değişirse düşer, değişmezse kalır. Sunmayı ve onayı engellemez, mimara gösterilir.
  - Mimar nedeniyle onaylar ya da geri çevirir. Onaylanınca değişen her kavramın yeni sürümü (v1, v2 …) açılır: formül, satır kuralları, kim, ne zaman, neden, hangi talep. Yalnız onaylanan sürüm taşınmalıdır.
  - Taşımadan sonra prod okununca: script'teki sürüm onaylananla aynıysa talep `taşındı` olur. Onaylı bir talepten gelmeyen sürüm prod'da görülürse **UAT · PROD** ekranında kırmızı uyarı çıkar. Tasarımcı taşımayı kendisi yapmaz ve Micro Focus'u durdurmaz.
  - Onaydan sonra prod başka bir taşımayla değişip sonucu etkilerse talep "yeniden bakılmalı" der. Onaylanmış ama taşınmamış diğer taleplerle birlikte oluşacak hâl de onay anında hesaplanır.
  - Eski sürüme dönmek için taşınmış talepte **Bu sürümü tuvale aç**, Qlik'e gönder, taşı. Sürüm daha önce onaylandığı için yeni onay gerekmez.
  - **Jira için kopyala** raporu ve bağlantıyı düz metin olarak verir. Bütün talepler `/talepler` sayfasındadır (üst çubukta **Prod talepleri**).
- **UAT'de düzeltme:** düzeltme dev'de yapılıp yeniden taşınır, sayısı sınırsızdır ve onay istemez. Dev'de yarım iş varsa talepteki **UAT sürümünü düzelt**, UAT'de duran sürümü tuvale açar; yarım iş tarayıcıda (kayıt bağıyla) saklanır ve **Yarım kalan işe dön** ile geri gelir. Yeni sürüm talebe alınınca eski onay düşer ve rapor yalnız son onaydan beri değişenleri gösterebilir. Düzeltme dev'deki asıl akışa girmediyse Kavramlar sekmesi hangi alanlarda eksik olduğunu yazar.
- **Yetkiler:** talebi, uygulamaya gönderme yetkisi olan açar ve sunar. Mimar `Concept_<uygulama kimliği>` kaynağında `publish`, testçi `read` kuralıyla belirlenir; kural yoksa ikisi de yöneticilerdir. `/admin` > Genel ayarlar'da onaylayan "mimar" (varsayılan) ya da "uygulama sahibi ve mimar" seçilir (`ayarlar.<katman>.kavram`: `surec`, `sahip`).
- **Açma/kapatma:** `/admin` > Genel ayarlar. "Kavram takibi ve prod talepleri" kutusunda genel anahtar, altındaki "nerede ve kimde açık" tablosunda istisnalar: rol, AD grubu, stream, uygulama, kullanıcı (`ayarlar.<katman>.kavram.acik`). Sıra: genel → rol ve AD grubu → stream → uygulama → kullanıcı; sonraki öncekini ezer. Varsayılan açık. Kapalı olan yerde sekme görünmez; kayıtlar silinmez, yeniden açılınca kaldığı yerden sürer.
- **Stream katmanı** tüm genel ayarlarda kullanılabilir (`ayarlar.streamler`, anahtar stream adı). Uygulama-stream eşlemesi Qlik'ten okunur ve bir dakika saklanır; yayınlanmamış uygulamanın stream'i yoktur.
- **Uygulamalar arası:** iz, QVD'yi yazan uygulamaların akışlarına kadar uzanır; üstteki uygulama gönderilince ona dayanan kavramlar yeniden değerlendirilir ve hangi kaynak kavramın değiştiği yazılır. Kaynağı yazan akış bilinmeden onaylanmış kavram, o akışın ilk talebi onaylanınca kendiliğinden zincire alınır. Zincir yalnız Tasarımcı'dan v1.14 ve sonrasında gönderilmiş akışları bilir.
- **Etkilenen uygulamalar:** akış tasarlanırken, gönderilmeden önce, onun QVD'lerini okuyan diğer uygulamalarda hangi kavramların değişeceği ve artık yazılmayan kolon yüzünden hangi reload'un hata vereceği gösterilir. Sekme başlığındaki ⚠ uygulama sayısıdır. Son gönderilen akışla karşılaştırılır; yalnız Tasarımcı'dan v1.14 ve sonrasında gönderilmiş uygulamalar bilinir.
- **Gönderim:** kavram durumu dev'e gönderimi ve reload'u hiçbir zaman durdurmaz. Durumu değişen kavramlar gönderimden sonra listelenir.
- **Ortamlar (UAT, PROD; v1.16):** `config/local.json` içindeki `ortamlar` listesine her kurulumun adı, `engineUrl` ve `auth` bilgisi yazılır (verilmeyen alanlar `qlik` ayarından gelir). Tasarımcı oradan yalnız uygulama listesini ve script'i okur; yazma, reload ya da taşıma yapmaz. Gerekli: sunucudan o Engine'lere erişim (4747) ve uygulamaları görebilen bir servis kullanıcısı.
  - Uygulamalar ada ya da stream'e göre değil, script'in imza satırına yazılan **dev uygulama kimliği** ve **akış sürümü** ile eşlenir. v1.16'dan önce gönderilmiş uygulamalarda kimlik yoktur; dev'den bir kez yeniden gönderilip taşınınca eşlenir.
  - Onaylı sürümler tek yerde, dev kaydındadır. Kavramlar sekmesindeki **UAT · PROD** ekranı, orada duran sürümlerin formülüne bakarak her ortamın durumunu hesaplar. Prod, `onay: true` yazılan ortamdır; yazılmadıysa listenin sonuncusudur. Hiç ortam tanımlı değilse talep, son onaylanan sürümlerle karşılaştırılır.
  - **Taşımadan önce bak:** talep açmadan, dev'e gönderilmiş son sürüm seçilen ortama taşınırsa ne değişeceğini gösterir.
  - Script elle değiştirildiyse, akışı kayıtlı değilse ya da dayandığı uygulama orada tanınmıyorsa durum `bilinmiyor` olur. Aynı uygulamanın birden çok kopyası varsa asıl olan `/admin` > **Ortamlar** sekmesinde seçilir.
  - Ortamlar ekran açıldığında 30 dakikadan eskiyse arka planda yeniden okunur; değişmeyen uygulamanın script'i yeniden açılmaz. Son okuma `data/ortamlar.json`, gönderilen her sürümün akışı `data/kavramlar/akislar/` altındadır.
- **Saklama:** sunucuda `data/kavramlar/<uygulama kimliği>.json` ve `data/talepler/T-<no>.json` (yedek klasörünün yanında). Bu klasörleri yedekleyin.
- **Sınırlar:** CustomScript ve CallSub'ın içi ayrıştırılmaz, metni değişirse değişti sayılır; izlenemeyen parçalar ekranda yazılır. QMC'den başlatılan reload'da join ölçülmez. Gerçek Qlik'te denenmedi.
- Lineage.qvs değişmedi (sürüm 16).

## Geliştirme

```bash
npm run dev:server   # NestJS, ts-node, :3100
npm run dev:web      # Vite, :5173 (/api -> :3100)
npm test             # web: vitest (üretici + kontroller), server: jest (API + script birleştirme)
npm run export-qvs   # qlik/ klasöründeki örnek script'leri yeniden üretir
```

```
web/src/core/        akış modeli, şema yayılımı + kontroller (analyze.ts), script üretici (generate.ts),
                     Lineage kütüphanesi (lineage-lib.ts — qlik/Lineage.qvs buradan üretilir)
web/src/ui/          React Flow düğümü, palet, özellik paneli, script paneli, gönderme penceresi
server/src/qlik/     enigma (gerçek) ve mock gateway, script birleştirme (ilk sekmeyi koru)
server/src/api/      /api/health, /api/qlik/apps, /api/qlik/apps/:id/script, /api/qlik/deploy
```

`web/src/core` saf TypeScript'tir, React'e bağımlı değildir. İleride AI'ın akış JSON'u üretmesi ve
sunucu tarafında doğrulama için aynen kullanılabilir.

### v1.18: Qlik işlemleri kullanıcının yetkisiyle (2026-12-22)

Kullanıcının yaptığı işlemler Qlik'e **giriş yapan kişinin** kimliğiyle gider, yani tasarımcı kurallarının yanında Qlik'in kendi güvenlik kuralları ve section access de geçerlidir. Yeni sertifika gerekmez: var olan sertifikayla `X-Qlik-User` başlığına kullanıcı yazılır.

| Kullanıcının kimliğiyle | Servis kullanıcısıyla (`qlik.auth`, `ajan.qrsKullanici`) |
|---|---|
| Uygulama listesi ve oluşturma | Yönetim ekranının uygulama/bağlantı listesi, stream eşlemesi |
| Script okuma, imza kontrolü, yazma | Script sözlüğü, sözdizimi denetimi, bellek ölçümü |
| Bağlantı listesi, klasör gezme, QVD alanları | UAT/PROD taraması |
| Önizleme | QMC görevini oluşturma, başlatma, durdurma, durum ve log okuma |
| Engine reload | Ajan: QVD silme, çöp, sunucudaki akışlar, canlı log |

- **QMC görevi:** başlatmadan önce kullanıcının uygulamadaki yetkisi Qlik'e sorulur; `update` ya da `reload` yoksa, ya da Qlik yetki bildirmezse görev başlamaz. Görevi yine `sa_scheduler` çalıştırır. Başkasının başlattığı görevi durdururken de aynı denetim yapılır.
- **Script yazma:** gönderimden önce kullanıcının uygulamada `update` yetkisi Qlik'e sorulur; yoksa ya da bildirilmezse yazılmaz.
- **Ayar** (`qlik.kullaniciYetkisi`): `acik` (varsayılan `true`; `false` eski davranış) ve `dizinler` (AD alan adı QMC'deki User Directory adından farklıysa, ör. `{"SIRKET": "SIRKET_AD"}`).
- Script'i görme yetkisi olmayana Qlik hata değil boş script döndürür. Tasarımcı bunu fark eder (`SCRIPT_GIZLI`) ve üzerine yazmaz.
- Bağlantı listesi, klasör gezme ve önizleme için kullanıcının Qlik'te uygulama oluşturma yetkisi olmalıdır (oturum uygulaması açılır).
- Kullanıcı Qlik kimliğine çevrilemezse işlem hata verir, servis kullanıcısına düşülmez.
- `files.klasorler` ile doğrudan okunan klasörlerde de kullanıcının bağlantıyı Qlik'te görebildiği denetlenir.
- Engine ile reload yapan herkesin `lib://Meta` bağlantısına yetkisi olmalıdır (lineage buraya yazılır).
- Sunucu istediği kullanıcının yerine geçebildiği için canlıda `auth.ldap.mode` "ldap" olmalı, `allowDevUser` kapalı kalmalı, HTTPS ve `auth.session.secure: true` kullanılmalıdır. Eksik olanlar açılışta uyarı olarak yazılır.
- **Önce deneyin:** repo kökündeki `qlik-yetki-test.js` dosyasını `server` klasörüne kopyalayıp `node qlik-yetki-test.js "SIRKET\kullanici" <appId>` çalıştırın.
- Lineage.qvs değişmedi.

## Bilinen sınırlar / sonraki adımlar

- Gerçek Qlik Sense'te denenmedi. Özellikle `SET vF = …` çok satırlı değişkenler, `vFmt` içindeki
  `';'` ayraç ve Lineage kütüphanesi ilk denemede doğrulanmalı.
- IncrementalLoad'daki `WHERE NOT Exists(anahtar)` tüm modele bakar; anahtar alanı daha önce başka tabloda
  yüklendiyse sonuç bozulur (düğümde bilgi notu gösterilir).
- Kaynak alanları QVD'lerde başlıktan okunabilir (v0.7); CSV/Excel ve DB şemasından okuma henüz yok.
- `GetFolderItemsForConnection` / `GetFileTableFields` gerçek Engine'de denenmedi.
- Ajan, QRS çağrıları, script log biçimi ve metadata servisi gerçek Qlik'te denenmedi.
- Join korumasının ve preceding load katmanlarının gerçek Qlik'te denenmesi gerekiyor.
- Akışların sunucu kaydı Qlik ajanının klasöründedir (v1.10); TFS entegrasyonu sonraki aşamada.
- Kullanıcı kimliğiyle Qlik erişimi (v1.18) sahte Engine ile sınandı, gerçek Qlik'te denenmedi; önce `qlik-yetki-test.js` ile deneyin.
- Kavramlar için reload'daki join ölçümü gerçek Qlik'te denenmedi (v1.14). Ortam okuma ve talep akışı yalnız deneme modunda denendi (v1.17). Taşıma aracı script'i değiştirirse imza bozulur ve sürüm tanınmaz.
- v0.3 bileşenlerinden gerçek Qlik'te doğrulanması gerekenler: BUFFER'ın preceding load ile yeri, `FROM_FIELD`
  söz dizimi, `LET $(_qsd_ad) = …` ile değişken oluşturma, DQ'daki bilerek hata, Hierarchy parametre sırası.
- Node tarafında Lineage QVD + reload log toplayıcısı (alan düzeyi graf) henüz yok.
