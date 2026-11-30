# 🌳 Yeşil Vatan

**Birlikte fidan dik, büyüt, koru.**

> *"Sen hayatında böyle bir ağaç yetiştirdin mi ki keseceksin?"*
> — Mustafa Kemal Atatürk

Yeşil Vatan; mahalledeki insanları **fidan dikmek, diktikleri fidanları yaşatmak ve tehlikedeki ağaçları korumak** için bir araya getiren, telefona kurulabilen bir topluluk uygulamasıdır.

İstiklal'26 — *Topluluk • Toplum • Toplanmak* teması için, **Ürün Geliştiren** kategorisinde hazırlandı.

🔗 **Canlı demo:** https://ozlemnurdnc.github.io/yesil-vatan/

📱 Uygulama telefon için tasarlandı; en iyi deneyim için telefondan açın ya da tarayıcıda telefon görünümünü kullanın.

🎬 **Tanıtım videosu:** [Google Drive'da izle](https://drive.google.com/file/d/1FlmM3ioGPsSubspws-roJNIoj4TSHAtX/view?usp=sharing)

---

## 📸 Ekran görüntüleri

| Açılış | Tanıtım | Giriş |
|:---:|:---:|:---:|
| <img src="screenshots/1-acilis.png" width="230" alt="Açılış"> | <img src="screenshots/2-tanitim.png" width="230" alt="Tanıtım"> | <img src="screenshots/3-giris.png" width="230" alt="Giriş"> |

| Ana sayfa | Harita | Etkinlikler |
|:---:|:---:|:---:|
| <img src="screenshots/4-ana.png" width="230" alt="Ana sayfa"> | <img src="screenshots/5-harita.png" width="230" alt="Harita"> | <img src="screenshots/6-etkinlik.png" width="230" alt="Etkinlikler"> |

| Ağaç koruma | Puan ve rozetler | Gece modu |
|:---:|:---:|:---:|
| <img src="screenshots/7-koru.png" width="230" alt="Koru"> | <img src="screenshots/8-ben.png" width="230" alt="Ben"> | <img src="screenshots/9-gece.png" width="230" alt="Gece"> |

---

## 🎯 Projenin amacı

Fidan dikmek kolaydır; zor olan, o fidanı **yaşatmak**tır. Kampanyalarda binlerce fidan dikiliyor ama sulanmadığı ve sahiplenilmediği için birçoğu ilk yılında kuruyor. Mahallede kesilmek üzere olan yaşlı bir ağacı fark eden kişi ise çoğu zaman tek başına ne yapacağını bilemiyor.

Yeşil Vatan bu iki soruna **toplulukla** çözüm arıyor:

- **Topluluk:** Herkesin diktiği fidan ortak bir haritada görünür. Bir fidan susuz kaldığında onu kim dikmiş olursa olsun mahalleden biri sulayabilir.
- **Toplum:** Tehlikedeki bir ağaç bildirildiğinde insanlar destek verir, bildirim güçlenir ve ilgili kuruma birlikte başvurulur.
- **Toplanmak:** Dikim etkinlikleri açılır, insanlar katılır, arkadaşlarını WhatsApp ile çağırır ve etkinliği takvimlerine ekler.

Uygulamanın ilham kaynağı, Atatürk'ün ağaç sevgisidir: Yalova'da bir çınarın dalı kesilmesin diye köşkün raylar üzerinde kaydırılması (**Yürüyen Köşk**), çorak arazide kurulan **Orman Çiftliği** ve iğde ağacı için söylenen o söz. Bu hikâyeler uygulamada seviye ve rozet adı olarak yaşıyor.

Uygulamanın geliştirildiği şehir **Bilecik** olduğu için harita Bilecik'te açılıyor. 5 Aralık 1920'de Bilecik İstasyon binasında yapılan **Bilecik Görüşmesi**, "bir araya gelmek" temasıyla birleşerek uygulamada bir rozete dönüştü: Bir dikim etkinliği açan herkes bu rozeti kazanıyor.

---

## ⚙️ Çalışma mantığı

### 1. Giriş
- Uygulama açılınca Atatürk'ün sözüyle bir açılış ekranı, ardından 3 sayfalık bir **tanıtım** gelir. Tanıtımda "Bir daha gösterme" seçeneği vardır.
- Kullanıcı **e-posta ve şifreyle kayıt olabilir**, **Google hesabıyla** tek tıkla girebilir ya da **üye olmadan, sadece adını yazarak** devam edebilir.
- Her kullanıcının benzersiz bir kimliği (UID) vardır. Böylece aynı adı kullanan iki kişi birbirine karışmaz.

### 2. 🌱 Fidan dik ve yaşat
- Kullanıcı haritayı kaydırıp hedef halkasını fidanın yerine getirir, türünü seçer ve isterse fidana bir ad verir (ör. *Cumhuriyet Çınarı*).
- Fidan **anında herkesin haritasında** görünür.
- Bir fidan **7 gün sulanmazsa** 🥀 *su bekliyor* durumuna geçer ve "Su bekleyen fidanlar" listesine düşer. Herhangi biri **Suladım** diyerek onu kurtarabilir.

### 3. 📅 Topluluğu topla
- Kullanıcı haritadan bir buluşma yeri seçip dikim etkinliği açar. Geçmiş bir tarih ya da saat seçilemez.
- Diğerleri **Katıl** der, **WhatsApp** ile arkadaşlarını çağırır ya da etkinliği **Google Takvim'e** ekler.
- Tarihi geçen etkinlikler otomatik olarak **Geçmiş etkinlikler** bölümüne taşınır.

### 4. 🪓 Ağacı koru
- Kesilmek üzere olan, zarar gören ya da bakımsız kalan bir ağaç haritada işaretlenerek bildirilir.
- Topluluk **Destekle** diyerek bildirime güç verir. Bildirimler destek sayısına göre sıralanır.
- Ağaç kurtarıldığında bildirimi açan kişi onu **Korundu** olarak işaretler ve ağaç **Korunan ağaçlar** bölümüne geçer.

### 5. 🏅 Puan, seviye ve rozetler
Her katkı puan kazandırır:

| İş | Puan |
|---|---|
| 🌱 Fidan dikmek | +10 |
| 🪓 Ağaç için bildirim açmak | +8 |
| 🤝 Etkinliğe katılmak | +5 |
| 💧 Fidan sulamak | +2 |
| ✊ Bildirime destek vermek | +1 |

Seviyeler: 🌱 **Fidan** (0) → 🌿 **Fidanlık** (40) → 🌳 **Orman Çiftliği** (120) → 🏛️ **Ulu Çınar** (300).

Ayrıca 9 rozet vardır: *İlk Fidan, İğde, Can Suyu, İmececi, Yürüyen Köşk, Ortak Ses, Orman Çiftliği, Ulu Çınar, Bilecik Görüşmesi.*

"Ben" sekmesinde bu rozetlerin arkasındaki tarihî hikâyeler kaynaklarıyla birlikte okunabilir.

### 6. Veri akışı
- Bütün fidanlar, etkinlikler ve bildirimler **Firebase Firestore**'da tutulur.
- Uygulama verileri **gerçek zamanlı** dinler (`onSnapshot`): Biri bir fidan diktiğinde, diğer kullanıcıların ekranında sayfa yenilemeden belirir.
- **İnternet yokken** de uygulama açılır. Daha önce yüklenen veriler görünür, yapılan değişiklikler internet gelince kendiliğinden gönderilir.

---

## 🛠️ Kullanılan teknolojiler

| Teknoloji | Ne için kullanıldı |
|---|---|
| **HTML, CSS, JavaScript** | Arayüz ve uygulama mantığı (hiçbir çatı/framework kullanılmadı) |
| **Firebase Firestore** | Ortak, gerçek zamanlı NoSQL veritabanı ve internetsiz çalışma |
| **Firebase Authentication** | E-posta/şifre ve Google ile giriş, üye olmadan (misafir) giriş, şifre sıfırlama |
| **Firestore Güvenlik Kuralları** | Verilerin sunucu tarafında doğrulanması (bkz. Güvenlik) |
| **Leaflet + OpenStreetMap** | Ücretsiz, açık kaynak harita |
| **PWA** (manifest + service worker) | Telefona uygulama gibi kurulma ve internetsiz açılma |
| **GitHub Pages** | Ücretsiz yayınlama |

### Proje yapısı
```
yesil-vatan/
├── index.html        # Sayfa iskeleti: açılış, tanıtım, 5 sekme
├── style.css         # Tasarım, gündüz ve gece modu
├── app.js            # Uygulama mantığı, Firebase bağlantısı
├── sw.js             # Service worker (internetsiz çalışma)
├── manifest.json     # Telefona kurulabilir uygulama bilgileri
├── firestore.rules   # Firebase güvenlik kuralları
├── icons/            # Uygulama simgeleri ve fidan deseni
└── screenshots/      # README'deki ekran görüntüleri
```

---

## 🔒 Güvenlik

- **Firestore güvenlik kuralları:** Sadece giriş yapmış kullanıcılar veri ekleyebilir. Herkes yalnızca **kendi** fidanını, etkinliğini ve bildirimini silebilir. Bir etkinliğe ya da bildirime yalnızca **kendini** ekleyebilirsin, başkası adına katılamaz ya da destek veremezsin. Bir ağacı sadece bildirimi açan kişi "Korundu" yapabilir. Kurallar alan adlarını, veri türlerini ve uzunlukları da kontrol eder.
- **XSS koruması:** Kullanıcıların yazdığı her şey (fidan adı, etkinlik başlığı vb.) ekrana basılmadan önce temizlenir, böylece biri HTML ya da JavaScript kodu yazarsa kod çalışmaz.
- Koddaki Firebase yapılandırması (`firebaseConfig`) gizli bir bilgi değildir. Firebase web uygulamalarında bu bilgiler herkese açıktır, güvenliği yukarıdaki kurallar sağlar.

---

## 🚀 Kurulum ve kullanım

### Uygulamayı kullanmak için
1. Telefondan ya da bilgisayardan **https://ozlemnurdnc.github.io/yesil-vatan/** adresini aç.
2. **Telefona kurmak için:**
   - Android (Chrome): ⋮ menü → **Ana ekrana ekle** / **Uygulamayı yükle**
   - iPhone (Safari): Paylaş → **Ana Ekrana Ekle**
3. **Birlikte yetiştirelim →** butonuna bas, tanıtımı izle.
4. Kayıt ol, **Google ile devam et** ya da **Üye olmadan devam et** ile sadece adını yazarak başla.
5. Ana sayfadan:
   - 🌱 **Fidan dik**: haritayı kaydır, yeri seç, türü ve adı yaz
   - 💧 **Fidan sula**: su bekleyen fidanlara git
   - 📅 **Etkinlik aç**: buluşma yerini seç, başlık, tarih ve saat yaz
   - 🪓 **Ağacı koru**: tehlikedeki ağacı bildir
6. **Ben** sekmesinden puanını, seviyeni ve rozetlerini takip et. Sağ üstteki 🌙 ile gece moduna geç.

### Kendi bilgisayarında çalıştırmak için
1. Depoyu klonla:
   ```bash
   git clone https://github.com/ozlemnurdnc/yesil-vatan.git
   ```
2. Klasörü **VS Code** ile aç.
3. **Live Server** eklentisini kur, `index.html` dosyasına sağ tıklayıp **Open with Live Server** seç.
   (Service worker'ın çalışması için dosyanın çift tıklanarak değil, bir sunucu üzerinden açılması gerekir.)

### Kendi Firebase projenle çalıştırmak istersen
1. [console.firebase.google.com](https://console.firebase.google.com) üzerinden ücretsiz (Spark) bir proje oluştur.
2. **Firestore Database** ve **Authentication** (E-posta/Şifre, Google ve Anonim) özelliklerini aç.
3. Google girişi için Authentication → Settings → **Authorized domains** kısmına sitenin adresini ekle.
4. `firestore.rules` dosyasının içeriğini Firestore → **Kurallar** sekmesine yapıştırıp yayınla.
5. Proje ayarlarından web uygulaması ekle ve `app.js` içindeki `firebaseConfig` bilgilerini kendi bilgilerinle değiştir.

---

## 🚧 Bilinen sınırlamalar ve gelecek planları

**Şu anki sınırlamalar**
- Sulama sayısı (puan için) kullanıcının **kendi cihazında** tutulur; başka bir cihazdan girildiğinde görünmez.
- Firestore'un internetsiz çalışma yöntemi (`enablePersistence`) Firebase'in yeni sürümlerinde yerini yeni bir ayara bırakacak; ileride güncellenmesi gerekecek.

**Gelecek planları**
- 🔔 Sulama zamanı gelen fidanlar ve yaklaşan etkinlikler için **bildirim** (sunucu gerektirdiği için ücretsiz planda yapılamadı)
- 📷 Fidanlara ve tehlikedeki ağaçlara **fotoğraf** ekleme
- 🏛️ Bildirimlerin **belediyeye ve Orman Genel Müdürlüğü'ne** doğrudan iletilmesi

---

## 🎨 Tasarım süreci

- Uygulama simgesi birkaç taslak arasından seçildi: Yeşil zemin üzerinde, içinde fidan olan beyaz bir konum işareti. Hem "ağaç" hem "harita" fikrini taşıyor.
- Renk paleti için 5 farklı alternatif denendi; sonunda temaya en uygun olduğu için **yeşil** kaldı.
- Açılış ve giriş ekranlarında soluk bir **fidan deseni** kullanıldı; tanıtım ekranında aynı desen beyaz zemin üzerinde yeşil olarak tekrar ediyor.
- Gece modu, telefonun temasına göre kendiliğinden açılır; istenirse elle değiştirilebilir.

---

## 📚 Tarihî kaynaklar

Uygulamadaki hikâyeler (Yürüyen Köşk, Orman Çiftliği, İğde ağacı, 3116 sayılı Orman Kanunu, Bilecik Görüşmesi) şu kaynaklardan derlendi:

Atatürk Ansiklopedisi; Yalova Yürüyen Köşk Müzesi; Atatürk Araştırma Merkezi dergileri; Falih Rıfkı Atay'ın anlatımları.

---

## 🤖 Yapay zekâ desteği

Bu projede, yarışma kurallarının izin verdiği şekilde yapay zekâ (Claude) desteği aldım. Fikir geliştirme ve arayüz tasarımında (HTML/CSS, simgeler) Claude'dan yardım aldım; JavaScript ve Firebase kısmını onun adım adım yönlendirmesiyle kendim uyguladım. Firebase kurulumu, testler ve tasarım kararları bana ait. Projenin gelişimi commit geçmişinde görülebilir.

---

## 👩‍💻 Geliştirici

**Özlem Nur Dinç** · 2. sınıf öğrencisi · Bilecik

GitHub: [@ozlemnurdnc](https://github.com/ozlemnurdnc)

🌱 *Bir fidan dikmek, bir geleceği birlikte büyütmektir.*
