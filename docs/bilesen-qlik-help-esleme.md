# Bileşenler ve Qlik Sense yardım dokümanı

Dec 14, 2026 · @Serhan

Qlik Script Tasarımcısı'ndaki 77 bileşenin her biri, Qlik Sense script'inde bir ya da birkaç ifadeye karşılık gelir. Bu doküman her bileşeni Qlik'in Türkçe resmi yardım sayfasına bağlar; akış kurmadan önce kullanacağınız bileşenlerin sayfasına bakın.

## Nasıl okunur

- **Bileşen**: sol menüdeki ad. Tuvale bırakılınca script'e bir `CALL ...` satırı ya da Qlik ifadesi yazılır; lineage bu çağrıların içinde otomatik tutulur.
- **Seviye**: Temel, Normal ya da İleri. Rolünüzün seviyesine kadar olan bileşenleri görürsünüz.
- **Qlik help**: bileşenin arkasındaki Qlik ifadesinin Türkçe yardım sayfası (Qlik Sense on Windows, her zaman son sürüm). Bazı sayfalar yalnızca İngilizce olabilir.
- Kalıplar grubundaki bileşenler birkaç Qlik ifadesini birleştirir; bağlantı kalıbın dayandığı ana ifadeyi gösterir.

## Başlamadan önce okunacak 8 sayfa

1. [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm): her yüklemenin temeli.
2. [Önceden yüklenmiş tablodan veri yükleme](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/load-data-from-previously-loaded-table.htm): Transform, Aggregate, Sort.
3. [Join](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Join.htm) ve [Keep](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Keep.htm): JoinTo, KeepTo.
4. [Concatenate](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/concatenate.htm): ConcatTo, LinkTable, CrossSourceUnion.
5. [Mapping](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Mapping.htm) ve [ApplyMap](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/MappingFunctions/ApplyMap.htm): LoadMap, Transform.
6. [Store](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Store.htm): StoreQvd.
7. [Artımlı yükleme](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/LoadData/use-QVD-files-incremental-load.htm): IncrementalLoad.
8. [Peek, Previous ve Exists](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/use-inter-record-functions.htm): FilterExists, RowWindow.

Tüm ifadelerin dizini: [Komut dosyası ifadeleri ve anahtar sözcükleri](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/script-statements-keywords.htm).

## Kaynaklar

| Bileşen | Seviye | Ne yapar | Qlik help |
| --- | --- | --- | --- |
| **LoadQvd** | Temel | QVD dosyasından tablo yükler | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm) |
| **LoadFile** | Temel | CSV/TXT, Excel ya da QVD dosyasından tablo yükler | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm) |
| **LoadInline** | Temel | Script içine yazılan küçük sabit tablo (INLINE) | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm) |
| **LoadMap** | Temel | ApplyMap için mapping tablosu yükler (anahtar, değer) | [Mapping](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Mapping.htm), [ApplyMap](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/MappingFunctions/ApplyMap.htm) |
| **LoadSQL** | Normal | Veritabanından SQL ile tablo yükler (LIB CONNECT TO) | [Select](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Select.htm), [Connect](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/CONNECT.htm), [Buffer](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Buffer.htm) |
| **LoadFolder** | Normal | Klasördeki tüm dosyaları (FileList döngüsü) tek tabloya yükler | [For each](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptControlStatements/For%20Each.htm), [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm) |
| **LoadParquet** | Normal | Parquet dosyasından tablo yükler | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm) |
| **LoadXmlJsonHtml** | Normal | XML, JSON ya da HTML tablosundan yükler | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm) |
| **AutoGenerate** | Normal | Kaynaksız satır üretir (takvim, sayı listesi, test verisi) | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm) |
| **LoadRest** | İleri | REST connector ile API'den yükler (Jira, TFS vb.) | [Connect](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/CONNECT.htm), [Select](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Select.htm) |
| **LoadFromField** | İleri | Bir alandaki XML/JSON/CSV metnini tablo olarak açar (FROM\_FIELD) | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm) |
| **Binary** | İleri | Başka bir uygulamanın tüm veri modelini alır (script'in ilk satırı) | [Binary](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Binary.htm) |
| **SqlMetadata** | İleri | Veritabanı şemasını tablo olarak alır | [SQLTables](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/SQLTables.htm), [SQLColumns](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/SQLColumns.htm), [SQLTypes](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/SQLTypes.htm) |
| **Extension (SSE)** | İleri | Server-side extension (Python/R) ile tablo hesaplar | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm) |

## Dönüştürme

| Bileşen | Seviye | Ne yapar | Qlik help |
| --- | --- | --- | --- |
| **Transform** | Temel | RESIDENT ile yeni tablo: alan seçme, ifade, ApplyMap, filtre | [Önceki tablodan yükleme](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/load-data-from-previously-loaded-table.htm), [ApplyMap](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/MappingFunctions/ApplyMap.htm) |
| **RenameField** | Temel | Alan adlarını değiştirir (Eski => Yeni) | [Rename](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Rename.htm) |
| **DropFields** | Temel | Tablodan alan siler | [Drop](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Drop.htm) |
| **Aggregate** | Temel | GROUP BY ile özet tablo üretir | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm) |
| **FilterExists** | Temel | Referans tablodaki değerlere göre satır süzer (WHERE \[Not\] Exists) | [Peek, Previous, Exists](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/use-inter-record-functions.htm) |
| **AutoNumberKey** | Temel | Alanlardan bileşik anahtar üretir (ör. Kaynak/ID), istenirse AutoNumber | [AutoNumber](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Autonumber.htm), [autonumber()](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/CounterFunctions/autonumber.htm) |
| **Distinct** | Temel | Tekrarlayan satırları atar (LOAD DISTINCT) | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm) |
| **Sort** | Temel | Tabloyu sıralar (ORDER BY); Previous/Peek öncesi gerekli | [Önceki tablodan yükleme](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/load-data-from-previously-loaded-table.htm) |
| **Limit** | Temel | İlk N satır ya da rastgele örneklem (FIRST / SAMPLE) | [First](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/First.htm), [Sample](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Sample.htm) |
| **RenameTable** | Temel | Tablonun adını değiştirir | [Rename](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Rename.htm) |
| **DropTable** | Temel | Tabloyu açıkça düşürür (ara tablolar zaten otomatik düşer) | [Drop](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Drop.htm) |
| **Crosstable** | Normal | Pivot (yan yana kolonlar) tabloyu satırlara çevirir | [Crosstable](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/crosstable.htm) |
| **RowWindow** | Normal | Önceki satıra bakan hesaplar (Previous, Peek, kümülatif) | [Peek, Previous, Exists](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/use-inter-record-functions.htm) |
| **WhileLoop** | Normal | Her satırı WHILE koşulu boyunca çoğaltır (aralıkları günlere açma) | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm), [IterNo](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/CounterFunctions/IterNo.htm) |
| **Hierarchy** | Normal | Üst-alt (parent-child) tabloyu seviyelere ve yola açar | [Hierarchy](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Hierarchy.htm) |
| **HierarchyBelongsTo** | Normal | Her düğümü tüm üstleriyle eşleyen tablo | [HierarchyBelongsTo](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/HierarchyBelongsTo.htm) |
| **MapUsing** | Normal | Sonraki LOAD'larda alanlara mapping uygular (MAP … USING / UNMAP) | [Map](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Map.htm), [Unmap](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Unmap.htm) |
| **RenameFieldsByMap** | Normal | Sözlük mapping'iyle alanları toplu yeniden adlandırır | [Rename](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Rename.htm) |
| **Generic** | İleri | Anahtar-özellik-değer tablosunu özellik başına tablolara açar | [Generic](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Generic.htm) |

## Birleştirme

| Bileşen | Seviye | Ne yapar | Qlik help |
| --- | --- | --- | --- |
| **JoinTo** | Temel | Kaynak tabloyu hedef tabloya join eder (ortak alanlar anahtar olur) | [Join](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Join.htm), [Left](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Left.htm), [Inner](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Inner.htm), [Outer](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Outer.htm) |
| **ConcatTo** | Temel | Kaynak tablonun satırlarını hedef tabloya ekler | [Concatenate](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/concatenate.htm), [NoConcatenate](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/NoConcatenate.htm) |
| **IntervalMatch** | Normal | Tarihleri aralıklara (başlangıç-bitiş) eşleyen köprü tablo üretir | [IntervalMatch](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/IntervalMatch.htm) |
| **KeepTo** | Normal | Tabloları birleştirmeden ortak anahtara göre karşılıklı süzer (KEEP) | [Keep](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Keep.htm) |

## Model ve metadata

| Bileşen | Seviye | Ne yapar | Qlik help |
| --- | --- | --- | --- |
| **CommentField** | Temel | Alanlara COMMENT yazar (label, syn, role, agg, desc) | [Comment field](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/comment.htm) |
| **CommentTable** | Temel | Tabloya açıklama yazar (COMMENT TABLE) | [Comment table](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/comment-table.htm) |
| **TagField** | Temel | Alanlara etiket ekler ($dimension, $measure, $key, $hidden…) | [Tag](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Tag.htm) |
| **ApplyDictionary** | Normal | Merkezi sözlük QVD'sinden COMMENT ve TAG uygular; script sonunda çalışır | [Comment field](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/comment.htm), [Tag](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Tag.htm) |
| **UntagField** | Normal | Alanlardan etiket kaldırır | [Untag](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Untag.htm) |
| **LoosenTable** | Normal | Döngüsel ilişkide tabloyu gevşek bağlı yapar | [Loosen Table](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/loosen-table.htm) |
| **NullHandling** | Normal | NULL değerlerin nasıl saklanacağını belirler | [NullAsValue](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/NullAsValue.htm), [NullAsNull](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/NullAsNull.htm) |
| **Derive** | Normal | Tarih alanlarından türetilmiş alanlar tanımlar (DECLARE + DERIVE) | [Declare](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Declare.htm), [Derive](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Derive.htm) |
| **Qualify** | İleri | Sonraki LOAD'larda alan adlarına tablo adı ön eki ekler / kaldırır | [Qualify](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Qualify.htm), [Unqualify](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Unqualify.htm) |
| **Alias** | İleri | Sonraki LOAD'larda alan adlarını otomatik değiştirir | [Alias](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Alias.htm) |
| **Semantic** | İleri | İlişki (semantik) tablosu yükler: nesne, ilişki, nesne | [Semantic](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Semantic.htm) |
| **Star** | İleri | Section access'te "tüm değerler" sembolünü tanımlar (STAR IS) | [Star](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Star.htm) |
| **SectionAccess** | İleri (yalnız yönetici) | Satır düzeyi yetki tablosu (SECTION ACCESS) | [Section](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Section.htm) |

## Çıktı

| Bileşen | Seviye | Ne yapar | Qlik help |
| --- | --- | --- | --- |
| **StoreQvd** | Temel | Tabloyu QVD olarak yazar | [Store](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Store.htm) |
| **StoreFile** | Normal | Tabloyu CSV/TXT ya da Parquet olarak yazar | [Store](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Store.htm) |

## Akış kontrolü

| Bileşen | Seviye | Ne yapar | Qlik help |
| --- | --- | --- | --- |
| **SetVariable** | Temel | Değişken tanımlar (SET/LET); script başında çalışır, $(ad) ile kullanılır | [Set](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Set.htm), [Let](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Let.htm) |
| **Trace / Sleep** | Temel | Log'a mesaj yazar ya da bekler | [Trace](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Trace.htm), [Sleep](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Sleep.htm) |
| **ForEach** | Normal | Kapsayıcı döngü: içindeki adımları listedeki her değer için çalıştırır | [For each..next](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptControlStatements/For%20Each.htm) |
| **ForNext** | Normal | Kapsayıcı: sayaçlı döngü (FOR i = a TO b) | [For..next](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptControlStatements/For.htm) |
| **IfElse** | Normal | Kapsayıcı: koşula bağlı çalışır; ELSEIF/ELSE devamı olabilir | [If..then..else](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptControlStatements/If.htm) |
| **SwitchCase** | Normal | Kapsayıcı: SWITCH/CASE dalı | [Switch..case](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptControlStatements/Switch.htm) |
| **ErrorMode** | Normal | Kapsayıcı: içindeki hatalar reload'u durdurmaz; hata olursa tanımlı adım çalışır | [ErrorMode](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ErrorVariables/ErrorMode.htm) |
| **VariablesFromTable** | Normal | Ayar tablosundaki her satırı değişkene çevirir | [Let](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Let.htm), [Peek](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/use-inter-record-functions.htm) |
| **DoLoop** | İleri | Kapsayıcı döngü: koşul sağlandıkça tekrarlar (DO WHILE / UNTIL) | [Do..loop](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptControlStatements/do.htm) |
| **CallSub** | İleri | Kendi SUB'ınızı tanımlar ve çağırır | [Sub..end sub](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptControlStatements/Sub.htm), [Call](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptControlStatements/Call.htm) |
| **Include** | İleri | Dış script dosyasını ekler ($(Must\_Include=…)) | [Değişkenlerle çalışma](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/work-with-variables-in-data-load-editor.htm) |
| **Exit** | İleri | Script'ten, döngüden ya da SUB'dan çıkar (EXIT … WHEN) | [Exit](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptControlStatements/Exit.htm), [Exit script](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptControlStatements/exit%20script.htm) |
| **Özel script** | İleri | Elle yazılan script bloğu; çıkış tablosu ve alanları beyan edilir | [Komut ifadeleri dizini](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/script-statements-keywords.htm) |
| **Execute** | İleri (yalnız yönetici) | İşletim sistemi komutu çalıştırır (legacy mode gerekir) | [Execute](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Execute.htm) |

## Oturum ve ayarlar

| Bileşen | Seviye | Ne yapar | Qlik help |
| --- | --- | --- | --- |
| **Settings** | Normal | Sayı/tarih biçimleri ve diğer SET ayarları (Main sekmesi) | [Set](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Set.htm) |
| **Connect** | Normal | Veri bağlantısını açar ya da kapatır (LIB CONNECT TO / DISCONNECT) | [Connect](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/CONNECT.htm), [Disconnect](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Disconnect.htm) |
| **Directory** | İleri | Göreli dosya yolları için varsayılan klasör | [Directory](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Directory.htm) |
| **PartialReload** | İleri | Kısmi reload'da tabloya ekler / değiştirir / birleştirir (ADD / REPLACE / MERGE) | [Add](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Add.htm), [Merge](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/Merge.htm), [Kısmi reload](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/PartialReload.htm) |

## Kalıplar

Kalıplar birkaç Qlik ifadesini birleştirir; bağlantı dayandığı ana ifadeyi gösterir.

| Bileşen | Seviye | Ne yapar | Qlik help |
| --- | --- | --- | --- |
| **MasterCalendar** | Temel | Tarih alanının min-max aralığından takvim tablosu üretir | [Load](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Load.htm), [IterNo](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/CounterFunctions/IterNo.htm) |
| **IncrementalLoad** | Normal | Veritabanından yalnız yeni/değişen kayıtları alır, QVD ile birleştirip geri yazar | [Artımlı yükleme](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/LoadData/use-QVD-files-incremental-load.htm) |
| **ConformedDimension** | Normal | Farklı kaynaklardaki aynı kavramı (ör. Takım) Kaynak/ID anahtarlı tek boyutta toplar | [Concatenate](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/concatenate.htm), [AutoNumber](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Autonumber.htm) |
| **SCD2** | Normal | Olay tablosuna, olay tarihinde geçerli tarihçe kaydının özelliklerini ekler | [IntervalMatch](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/IntervalMatch.htm) |
| **LinkTable** | Normal | Birden çok fact'in ortak anahtarlarını bağlantı tablosunda toplar | [Concatenate](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/concatenate.htm), [Önceki tablodan yükleme](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/load-data-from-previously-loaded-table.htm) |
| **CrossSourceUnion** | Normal | Farklı kaynaklardaki benzer tabloları ortak alan adlarına hizalayıp alt alta ekler | [Concatenate](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptPrefixes/concatenate.htm) |
| **DataQualityCheck** | Normal | Satır sayısı, boş oranı, tekillik kontrolleri; başarısızsa uyarır ya da durdurur | [Peek, Previous, Exists](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/use-inter-record-functions.htm), [Trace](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/ScriptRegularStatements/Trace.htm) |

Kaynak: [Qlik Sense on Windows Yardımı](https://help.qlik.com/tr-TR/sense/Subsystems/Hub/Content/Sense_Hub/Scripting/script-statements-keywords.htm) (November 2026 sürümüyle kontrol edildi).
