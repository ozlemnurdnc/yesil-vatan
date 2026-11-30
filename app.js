// Yeşil Vatan - topluluk ağaçlandırma uygulaması
// Harita, fidan dikme ve sulama, etkinlikler, ağaç koruma, puanlar ve rozetler.
// Veriler Firebase Firestore'da ortak ve gerçek zamanlı tutulur.

// Kısayol: $("#id") ile bir elemanı seç
const $ = (s) => document.querySelector(s);


// FIREBASE BAĞLANTISI
const firebaseConfig = {
  apiKey: "AIzaSyACi-qwU70Pi-O2_M3wpv39LkbW3Yv0fq0",
  authDomain: "yesil-vatan-d5a82.firebaseapp.com",
  projectId: "yesil-vatan-d5a82",
  storageBucket: "yesil-vatan-d5a82.firebasestorage.app",
  messagingSenderId: "126882864615",
  appId: "1:126882864615:web:a78c0a836aed565fba7142",
};
firebase.initializeApp(firebaseConfig);   // Firebase'i başlat
const db = firebase.firestore();          // veritabanına bağlan
const auth = firebase.auth();             // giriş sistemine bağlan

// Giriş yapan kişinin benzersiz kimliği (UID). Aynı adlı iki kişiyi bile birbirinden ayırır.
function benimUid() {
  return auth.currentUser ? auth.currentUser.uid : null;
}
db.enablePersistence().catch(function () { });   // internetsiz çalışma (not: yeni Firebase sürümünde "FirestoreSettings.cache" ile değiştirilecek)

// SEKMELER
function openTab(isim) {
  // 1) Bütün ekranları gizle, sadece seçileni göster
  document.querySelectorAll(".tab").forEach(function (ekran) {
    ekran.classList.toggle("active", ekran.id === "tab-" + isim);
  });

  // 2) Alttaki menüde seçili butonu yeşil yap
  document.querySelectorAll(".tabbar button").forEach(function (buton) {
    buton.classList.toggle("active", buton.dataset.tab === isim);
  });
  // Harita sekmesi açılınca haritayı hazırla
  if (isim === "map") haritayiHazirla();

  // 3) Sayfanın en üstüne kaydır
  window.scrollTo(0, 0);
}

// Alttaki menüdeki her butona tıklanınca openTab çalışsın
document.querySelectorAll(".tabbar button").forEach(function (buton) {
  buton.addEventListener("click", function () {
    openTab(buton.dataset.tab);
  });
});



// AÇILIŞ EKRANI
$("#splashGo").addEventListener("click", function () {
  if (!auth.currentUser) girisAc("giris");   // giriş yapılmamışsa giriş ekranını arkada hazırla
  if (!localStorage.getItem("tanitimGoruldu")) tanitimAc();
  $("#splash").classList.add("fade");

  setTimeout(function () {
    $("#splash").remove();
  }, 500);
});


// HARİTA
let harita = null;                                  // harita bir kere oluşturulacak
const BASLANGIC = { lat: 40.1426, lon: 29.9793 };   // Bilecik
let fidanKatmani = null;
let acikEtkinlikId = null;   // şu an detayı açık olan etkinlik
function haritayiHazirla() {
  // Harita daha önce oluşturulmadıysa oluştur
  if (harita === null) {
    harita = L.map("map").setView([BASLANGIC.lat, BASLANGIC.lon], 13);

    // Harita görüntülerini OpenStreetMap'ten al
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap",
    }).addTo(harita);

    // Fidan işaretleri için ayrı bir katman
    fidanKatmani = L.layerGroup().addTo(harita);
  }

  fidanlariCiz();

  // Sekme yeni açıldığı için haritaya boyutunu yeniden hesaplat
  setTimeout(function () { harita.invalidateSize(); }, 100);
}


// "Konumum" butonu: haritayı kullanıcının bulunduğu yere götür
$("#btnMe").addEventListener("click", function () {
  if (harita === null) haritayiHazirla();   // harita yoksa önce oluştur
  navigator.geolocation.getCurrentPosition(
    function (konum) {
      const lat = konum.coords.latitude;
      const lon = konum.coords.longitude;
      harita.setView([lat, lon], 16);
      L.circleMarker([lat, lon], { radius: 8, color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 })
        .addTo(harita).bindPopup("Buradasın").openPopup();
    },
    function () {
      bildir("📍 Konum alınamadı. Tarayıcıya konum izni verdiğinden emin ol.");
    }
  );
});
// GÜVENLİK: Firebase'den gelen yazıları temizle
// Biri fidan adına HTML kodu yazarsa, kod olarak çalışmasın; düz yazı olarak görünsün.
function temizle(deger) {
  if (typeof deger === "string") {
    return deger.replace(/[&<>"']/g, function (k) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[k];
    });
  }
  if (Array.isArray(deger)) return deger.map(temizle);   // listelerin içindekileri de temizle
  return deger;                                          // sayılar olduğu gibi kalsın
}

// Firebase belgesini okuyup içindeki bütün yazıları temizler
function belgeyiOku(belge) {
  const sonuc = { id: belge.id };
  const ham = belge.data();
  Object.keys(ham).forEach(function (alan) { sonuc[alan] = temizle(ham[alan]); });
  return sonuc;
}
function kayitHatasi() {
  bildir("⚠️ Kaydedilemedi, tekrar dene");
}
// VERİLER
const veri = {
  fidanlar: [],       // Firebase'den gelen fidanlar burada tutulur
  etkinlikler: [],    // Firebase'den gelen etkinlikler burada tutulur
  raporlar: [],       // Firebase'den gelen ağaç koruma bildirimleri
  // Yeni fidanı Firebase'e ekle
  fidanEkle: function (fidan) {
    db.collection("fidanlar").add(fidan).catch(kayitHatasi);
  },

  // Fidanın son sulama zamanını Firebase'de güncelle
  fidanSula: function (sira) {
    const id = this.fidanlar[sira].id;
    db.collection("fidanlar").doc(id).update({ sonSulama: Date.now() }).catch(kayitHatasi);
  },

  // Yeni etkinliği Firebase'e ekle
  etkinlikEkle: function (etkinlik) {
    db.collection("etkinlikler").add(etkinlik).catch(kayitHatasi);
  },

  // Kişiyi etkinliğin katılımcılarına ekle (zaten varsa tekrar eklemez)
  etkinligeKatil: function (sira, kisi) {
    const id = this.etkinlikler[sira].id;
    db.collection("etkinlikler").doc(id).update({
      katilanlar: firebase.firestore.FieldValue.arrayUnion(kisi),
    }).catch(kayitHatasi);
  },

  // Yeni ağaç koruma bildirimi ekle
  raporEkle: function (rapor) {
    db.collection("raporlar").add(rapor).catch(kayitHatasi);
  },

  // Bildirime destek ver (aynı kişi iki kez sayılmaz)
  raporaDestekVer: function (sira, kisi) {
    const id = this.raporlar[sira].id;
    db.collection("raporlar").doc(id).update({
      destekler: firebase.firestore.FieldValue.arrayUnion(kisi),
    }).catch(kayitHatasi);
  },

  // Ağaç kurtarıldı olarak işaretle
  korunduYap: function (sira) {
    const id = this.raporlar[sira].id;
    db.collection("raporlar").doc(id).update({ durum: "korundu" }).catch(kayitHatasi);
  },

  // Silme: sadece oluşturan kişi silebilir (bunu Firebase kuralları da kontrol edecek)
  fidanSil: function (sira) {
    db.collection("fidanlar").doc(this.fidanlar[sira].id).delete().catch(kayitHatasi);
  },
  etkinlikSil: function (sira) {
    db.collection("etkinlikler").doc(this.etkinlikler[sira].id).delete().catch(kayitHatasi);
  },
  raporSil: function (sira) {
    db.collection("raporlar").doc(this.raporlar[sira].id).delete().catch(kayitHatasi);
  },
};

// Firebase'de fidanlar değişince (biri fidan dikince ya da sulayınca) otomatik güncelle
db.collection("fidanlar").onSnapshot(function (sonuc) {
  veri.fidanlar = sonuc.docs.map(function (belge) {
    return belgeyiOku(belge);
  });
  fidanlariCiz();
});

// Firebase'de etkinlikler değişince otomatik güncelle
db.collection("etkinlikler").onSnapshot(function (sonuc) {
  veri.etkinlikler = sonuc.docs.map(function (belge) {
    return belgeyiOku(belge);
  });
  etkinlikleriGoster();
});

// Firebase'de bildirimler değişince otomatik güncelle
db.collection("raporlar").onSnapshot(function (sonuc) {
  veri.raporlar = sonuc.docs.map(function (belge) {
    return belgeyiOku(belge);
  });
  raporlariGoster();
  fidanlariCiz();
});
// FİDANLAR
const GUN = 24 * 60 * 60 * 1000;   // bir günün milisaniye karşılığı
const SUSUZ_GUN = 7;               // 7 gün sulanmazsa "su bekliyor" sayılır

// PUANLAR VE SEVİYELER ("Ben" sekmesi)
const SEVIYELER = [
  { min: 0, ad: "Fidan", simge: "🌱", aciklama: "Yolculuk başlıyor" },
  { min: 40, ad: "Fidanlık", simge: "🌿", aciklama: "Fidanların kök salıyor" },
  { min: 120, ad: "Orman Çiftliği", simge: "🌳", aciklama: "Çorak toprağı yeşerten" },
  { min: 300, ad: "Ulu Çınar", simge: "🏛️", aciklama: "Yürüyen Köşk'ün çınarı gibi kalıcı" },
];
const ROZETLER = [
  { simge: "🌱", ad: "İlk Fidan", aciklama: "İlk fidanını dik", kazandi: function (s) { return s.dikim >= 1; } },
  { simge: "🌿", ad: "İğde", aciklama: "5 fidan dik", kazandi: function (s) { return s.dikim >= 5; } },
  { simge: "💧", ad: "Can Suyu", aciklama: "10 kez fidan sula", kazandi: function (s) { return s.sulama >= 10; } },
  { simge: "🤝", ad: "İmececi", aciklama: "3 etkinliğe katıl", kazandi: function (s) { return s.etkinlik >= 3; } },
  { simge: "🏠", ad: "Yürüyen Köşk", aciklama: "Bir ağacı korumak için bildir", kazandi: function (s) { return s.koruma >= 1; } },
  { simge: "✊", ad: "Ortak Ses", aciklama: "5 bildirime destek ver", kazandi: function (s) { return s.destek >= 5; } },
  { simge: "🌾", ad: "Orman Çiftliği", aciklama: "Orman Çiftliği seviyesine ulaş", kazandi: function (s) { return s.puan >= 120; } },
  { simge: "🏛️", ad: "Ulu Çınar", aciklama: "En yüksek seviyeye ulaş", kazandi: function (s) { return s.puan >= 300; } },
  { simge: "🚂", ad: "Bilecik Görüşmesi", aciklama: "Bir etkinlik aç", kazandi: function (s) { return s.acilan >= 1; } },
];
const TANITIM = [
  { ikon: "🌱", baslik: "Fidan dik", yazi: "Haritada yerini seç, fidanını ekle ve suladıkça büyüt." },
  { ikon: "🤝", baslik: "Topluluğu topla", yazi: "Dikim etkinliği aç, arkadaşlarını çağır, birlikte dikin." },
  { ikon: "🛡️", baslik: "Ağacı koru", yazi: "Tehlikedeki ağacı bildir, destek topla ve kurtar." }
];
let tanitimSira = 0;

// Fidan kaç gündür sulanmadı?
function kacGunOldu(zaman) {
  return Math.floor((Date.now() - zaman) / GUN);
}

// Bütün fidanları haritaya çiz
function fidanlariCiz() {
  anaSayfayiGuncelle();
  profiliGoster();
  if (harita === null) return;      // harita henüz yoksa çizme
  fidanKatmani.clearLayers();       // eski işaretleri temizle

  veri.fidanlar.forEach(function (fidan, sira) {
    const susuz = kacGunOldu(fidan.sonSulama) >= SUSUZ_GUN;
    if (filtre === "susuz" && !susuz) return;

    if (filtre === "saglikli" && susuz) return;

    if (filtre === "etkinlik" || filtre === "tehlike") return;

    const simge = susuz ? "🥀" : "🌳";
    L.marker([fidan.lat, fidan.lon], {
      icon: L.divIcon({ className: "", html: '<div class="emoji-marker">' + simge + "</div>", iconSize: [28, 28] }),
    })
      .addTo(fidanKatmani)
      .bindPopup("<b>" + (fidan.isim || fidan.tur) + "</b><br>" +
        fidan.tur + " · " + fidan.kim + " dikti<br>" +
        "Son sulama: " + kacGunOldu(fidan.sonSulama) + " gün önce<br>" +
        '<button class="btn small" onclick="sula(' + sira + ')">💧 Suladım</button>' +
        (fidan.uid === benimUid() ? ' <button class="btn small red" onclick="fidaniSil(' + sira + ')">🗑️ Sil</button>' : ''));
  });
  if (filtre === "hepsi" || filtre === "etkinlik") etkinlikleriCiz();
  if (filtre === "hepsi" || filtre === "tehlike") raporlariCiz();
  susuzListesiniGoster();
}



// KÜÇÜK BİLDİRİM
function bildir(mesaj) {
  $("#toast").textContent = mesaj;
  $("#toast").classList.remove("hidden");
  setTimeout(function () { $("#toast").classList.add("hidden"); }, 2500);
}

// HARİTADAN YER SEÇME
let secimTuru = null;   // ne için yer seçiliyor: "tree", "event" ya da "report"

// "Fidan dik", "Etkinlik aç", "Ağacı koru" butonlarının hepsi buraya gelir
document.querySelectorAll("[data-add]").forEach(function (buton) {
  buton.addEventListener("click", function () {
    yerSecmeyiBaslat(buton.dataset.add);
  });
});

// Yer seçmeyi başlat: haritayı aç, hedef halkasını ve "Burayı seç" çubuğunu göster
function yerSecmeyiBaslat(tur) {
  secimTuru = tur;
  openTab("map");
  $("#pickBar").classList.remove("hidden");
  $("#crosshair").classList.remove("hidden");
  $("#mapTools").classList.add("hidden");
}

// Yer seçmeyi bitir: her şeyi eski hâline getir
function yerSecmeyiBitir() {
  secimTuru = null;
  $("#pickBar").classList.add("hidden");
  $("#crosshair").classList.add("hidden");
  $("#mapTools").classList.remove("hidden");
}

// "İptal" butonu
$("#pickCancel").addEventListener("click", yerSecmeyiBitir);


// FİDAN DİKME FORMU
const TURLER = ["Çınar", "Meşe", "Ihlamur", "Kızılçam", "Sedir", "Akasya", "İğde", "Zeytin", "Erik", "Dut", "Diğer"];

// Formu aç (lat, lon: fidanın dikileceği yer)
function fidanFormunuAc(lat, lon) {
  const form = $("#sheetForm");

  // Türler listesinden açılır menü seçenekleri oluştur
  let secenekler = "";
  TURLER.forEach(function (t) {
    secenekler += "<option>" + t + "</option>";
  });

  // Formun içeriğini yaz
  form.innerHTML =
    '<h3>🌱 Fidan dik</h3>' +
    '<label class="field">Ağaç türü <select id="fTur">' + secenekler + '</select></label>' +
    '<label class="field">Fidanına bir isim ver (isteğe bağlı) <input id="fIsim" maxlength="40" placeholder="ör. Cumhuriyet Çınarı"></label>' +
    '<button class="btn full" type="submit">Diktim! 🌱</button>' +
    '<button class="btn ghost full" type="button" id="fVazgec">Vazgeç</button>';


  // Seçilen yeri forma not et (kaydederken lazım olacak)
  form.dataset.tur = "tree";
  form.dataset.lat = lat;
  form.dataset.lon = lon;

  // Vazgeç butonu formu kapatsın
  $("#fVazgec").addEventListener("click", formuKapat);


  // Formu göster
  $("#sheet").classList.remove("hidden");
}

// Formu kapat
function formuKapat() {
  $("#sheet").classList.add("hidden");
  $("#sheet").classList.remove("tam-sayfa");   // giriş ekranı tam sayfa olmasın
  $("#sheet").classList.remove("orta");        // onay penceresi ortada olmasın
}

// BUTONLARI BAĞLA
// "Burayı seç": haritanın tam ortasındaki noktayı al ve formu aç
$("#pickOk").addEventListener("click", function () {
  const merkez = harita.getCenter();
  const tur = secimTuru;
  yerSecmeyiBitir();

  if (tur === "tree") {
    fidanFormunuAc(merkez.lat, merkez.lng);
  } else if (tur === "event") {
    etkinlikFormunuAc(merkez.lat, merkez.lng);
  } else if (tur === "report") {
    raporFormunuAc(merkez.lat, merkez.lng);
  }
});

// "Konumum" (yer seçerken): haritayı bulunduğun yere götür
$("#pickMe").addEventListener("click", function () {
  navigator.geolocation.getCurrentPosition(
    function (konum) {
      harita.setView([konum.coords.latitude, konum.coords.longitude], 18);
    },
    function () {
      bildir("Konum alınamadı");
    }
  );
});

// "Diktim!": formdaki bilgilerle yeni fidanı kaydet
$("#sheetForm").addEventListener("submit", function (olay) {
  olay.preventDefault();          // sayfanın yenilenmesini engelle
  const form = $("#sheetForm");

  if (form.dataset.tur === "tree") {
    const kim = localStorage.getItem("ad");

    veri.fidanEkle({
      lat: Number(form.dataset.lat),
      lon: Number(form.dataset.lon),
      tur: $("#fTur").value,
      isim: $("#fIsim").value.trim(),
      kim: kim,
      uid: benimUid(),
      dikildi: Date.now(),
      sonSulama: Date.now(),
    });

    formuKapat();
    fidanlariCiz();
    bildir("🌱 Fidanın ormana eklendi!");
  } else if (form.dataset.tur === "event") {
    const zaman = new Date($("#eTarih").value + "T" + $("#eSaat").value).getTime();
    if (zaman < Date.now()) {
      bildir("⏰ Geçmiş bir saat seçtin, ileri bir saat seç.");
      return;
    }
    const kim = localStorage.getItem("ad");

    veri.etkinlikEkle({
      baslik: $("#eBaslik").value.trim(),
      tarih: zaman,
      yer: $("#eYer").value.trim(),
      lat: Number(form.dataset.lat),
      lon: Number(form.dataset.lon),
      kim: kim,
      uid: benimUid(),
      katilanlar: [benimUid()],
    });

    formuKapat();
    etkinlikleriGoster();
    bildir("📅 Etkinlik yayında!");
  } else if (form.dataset.tur === "report") {
    const kim = localStorage.getItem("ad");

    veri.raporEkle({
      baslik: $("#rBaslik").value.trim(),
      aciklama: $("#rAciklama").value.trim(),
      kim: kim,
      uid: benimUid(),
      lat: Number(form.dataset.lat),
      lon: Number(form.dataset.lon),
      tarih: Date.now(),
      destekler: [benimUid()],
      durum: "acik",
    });

    formuKapat();
    bildir("🪓 Bildirimin yayında. Topluluktan destek toplanıyor!");
  } else if (form.dataset.tur === "giris-giris") {
    // E-posta ve şifreyle giriş
    auth.signInWithEmailAndPassword($("#gEposta").value.trim(), $("#gSifre").value)
      .then(function (sonuc) { girisTamam(sonuc.user.displayName || "Gönüllü"); })
      .catch(function (hata) { $("#gHata").textContent = hataMesaji(hata); });

  } else if (form.dataset.tur === "giris-kayit") {
    // Yeni hesap oluştur, sonra adını hesaba kaydet
    const ad = $("#gAd").value.trim();
    auth.createUserWithEmailAndPassword($("#gEposta").value.trim(), $("#gSifre").value)
      .then(function (sonuc) { return sonuc.user.updateProfile({ displayName: ad }); })
      .then(function () { girisTamam(ad); })
      .catch(function (hata) { $("#gHata").textContent = hataMesaji(hata); });

  } else if (form.dataset.tur === "giris-misafir") {
    const ad = $("#gAd").value.trim();
    auth.signInAnonymously()
      .then(function (sonuc) { return sonuc.user.updateProfile({ displayName: ad }); })
      .then(function () { girisTamam(ad); })
      .catch(function (hata) { $("#gHata").textContent = hataMesaji(hata); });

  } else if (form.dataset.tur === "giris-sifre") {
    // Şifre sıfırlama e-postası gönder (Türkçe)
    auth.languageCode = "tr";
    auth.sendPasswordResetEmail($("#gEposta").value.trim())
      .then(function () {
        bildir("📧 Şifre yenileme bağlantısı gönderildi, e-postanı kontrol et.");
        girisAc("giris");
      })
      .catch(function (hata) { $("#gHata").textContent = hataMesaji(hata); });
  }
});
// Haritadaki "Suladım" butonu
function sula(sira) {
  veri.fidanSula(sira);
  const etiket = "sulamaSayisi_" + benimUid();   // her kişinin sayısı ayrı
  localStorage.setItem(etiket, Number(localStorage.getItem(etiket) || 0) + 1);
  fidanlariCiz();
  bildir("💧 Teşekkürler, fidan sulandı!");
}

// SU BEKLEYEN FİDANLAR LİSTESİ
function susuzListesiniGoster() {
  const kutu = $("#thirstyList");
  kutu.innerHTML = "";          // önce listeyi temizle
  let bulundu = false;

  veri.fidanlar.forEach(function (fidan, sira) {
    const gun = kacGunOldu(fidan.sonSulama);
    if (gun < SUSUZ_GUN) return;   // susuz değilse bu fidanı atla
    bulundu = true;

    kutu.innerHTML +=
      '<div class="item">' +
      '<div class="thumb">🥀</div>' +
      '<div class="body">' +
      '<div class="title">' + (fidan.isim || fidan.tur) + '</div>' +
      '<div class="sub">' + fidan.tur + ' · ' + fidan.kim + ' dikti · ' + gun + ' gündür susuz</div>' +
      '</div>' +
      '<div class="acts">' +
      '<button class="btn small" onclick="sula(' + sira + ')">💧 Suladım</button>' +
      '<button class="btn small ghost" onclick="fidanaGit(' + sira + ')">Haritada</button>' +
      '</div>' +
      '</div>';
  });

  // Hiç susuz fidan yoksa güzel bir mesaj göster
  if (!bulundu) {
    kutu.innerHTML = '<div class="empty">🎉 Bütün fidanlar sulanmış!</div>';
  }
}

// "Haritada" butonu: haritayı o fidana götür ve sayfanın en üstüne çık
function fidanaGit(sira) {
  const fidan = veri.fidanlar[sira];
  harita.setView([fidan.lat, fidan.lon], 18);
  window.scrollTo(0, 0);
}

// ANA SAYFA SAYILARI
function anaSayfayiGuncelle() {
  // 1) Toplam fidan sayısı
  $("#statTrees").textContent = veri.fidanlar.length;

  // 2) Gönüllü sayısı: fidan diken, etkinliğe katılan ya da destek veren farklı kişiler
  const kisiler = new Set();
  veri.fidanlar.forEach(function (f) { kisiler.add(f.uid); });
  veri.etkinlikler.forEach(function (e) { e.katilanlar.forEach(function (u) { kisiler.add(u); }); });
  veri.raporlar.forEach(function (r) { r.destekler.forEach(function (u) { kisiler.add(u); }); });
  $("#statPeople").textContent = kisiler.size;

  // 3) Su bekleyen fidan sayısı
  let susuzSayisi = 0;
  veri.fidanlar.forEach(function (fidan) {
    if (kacGunOldu(fidan.sonSulama) >= SUSUZ_GUN) susuzSayisi++;
  });
  $("#statThirsty").textContent = susuzSayisi;
  // 4) Korunan ağaç sayısı
  let korunanSayisi = 0;
  veri.raporlar.forEach(function (rapor) {
    if (rapor.durum === "korundu") korunanSayisi++;
  });
  $("#statSaved").textContent = korunanSayisi;

}

// Ana sayfadaki "💧 Fidan sula" butonu: su bekleyenler listesine götür
$("[data-go]").addEventListener("click", function () {
  openTab("map");
  setTimeout(function () {
    $("#thirstyList").scrollIntoView({ behavior: "smooth" });
  }, 200);
});

// Ana sayfadaki "Tüm hikâyeler →" butonu: Ben sekmesindeki hikâyelere götür
$("[data-tab-link]").addEventListener("click", function () {
  openTab("profile");
  setTimeout(function () {
    $("#stories").scrollIntoView({ behavior: "smooth" });
  }, 200);
});

// Sayfa açılınca sayıları bir kere hesapla
anaSayfayiGuncelle();

// HARİTA FİLTRESİ 
let filtre = "hepsi";   // "hepsi", "saglikli", "susuz", "etkinlik" ya da "tehlike"

document.querySelectorAll("[data-filtre]").forEach(function (yazi) {
  yazi.addEventListener("click", function () {
    // Seçili olana tekrar tıklandıysa filtreyi kaldır, değilse onu seç
    if (filtre === yazi.dataset.filtre) {
      filtre = "hepsi";
    } else {
      filtre = yazi.dataset.filtre;
    }

    // Seçili yazıyı yeşil yap, diğerlerini normal
    document.querySelectorAll("[data-filtre]").forEach(function (y) {
      y.classList.toggle("secili", y.dataset.filtre === filtre);
    });

    fidanlariCiz();
  });
});

// ETKİNLİK AÇMA FORMU
function etkinlikFormunuAc(lat, lon) {
  const form = $("#sheetForm");

  // Varsayılan tarih: yarın (YYYY-AA-GG biçiminde)
  const bugun = new Date().toLocaleDateString("sv-SE");   // bugünün tarihi (YYYY-AA-GG)
  form.innerHTML =
    '<h3>📅 Dikim etkinliği aç</h3>' +
    '<label class="field">Başlık <input id="eBaslik" required maxlength="60" placeholder="ör. Okul bahçesine 20 fidan"></label>' +
    '<label class="field">Tarih <input id="eTarih" type="date" required min="' + bugun + '" value="' + bugun + '"></label>' +
    '<label class="field">Saat <input id="eSaat" type="time" required value="10:00"></label>' +
    '<label class="field">Buluşma yeri <input id="eYer" required maxlength="60" placeholder="ör. Park girişi"></label>' +
    '<button class="btn full" type="submit">Etkinliği yayınla 📅</button>' +
    '<button class="btn ghost full" type="button" id="eVazgec">Vazgeç</button>';


  form.dataset.tur = "event";
  form.dataset.lat = lat;
  form.dataset.lon = lon;

  $("#eVazgec").addEventListener("click", formuKapat);
  $("#sheet").classList.remove("hidden");
}

// ETKİNLİK LİSTESİ
// Tarihi "28 Kasım Cumartesi" gibi yazar
function tarihYaz(zaman) {
  return new Date(zaman).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long", hour: "2-digit", minute: "2-digit" });
}

// Bir etkinlik için liste satırı oluşturur
function etkinlikSatiri(etkinlik, sira) {
  const katiliyor = etkinlik.katilanlar.includes(benimUid());

  return '<div class="item">' +
    '<div class="thumb">📅</div>' +
    '<div class="body" onclick="etkinlikDetay(' + sira + ')">' +
    '<div class="title">' + etkinlik.baslik + '</div>' +
    '<div class="sub">' + tarihYaz(etkinlik.tarih) + '<br>' +
    etkinlik.yer + ' · ' + etkinlik.katilanlar.length + ' kişi katılıyor</div>' +
    '</div>' +
    '<div class="acts">' +
    (katiliyor
      ? '<button class="btn small done">Katılıyorsun ✓</button>'
      : '<button class="btn small" onclick="katil(' + sira + ')">Katıl</button>') +
    '</div>' +
    '</div>';
}

// Etkinlik sekmesini ve ana sayfadaki listeyi doldurur
function etkinlikleriGoster() {
  // Her etkinliğin listedeki sırasını da yanında tut (Katıl butonu için lazım)
  let yaklasanlar = [];
  let gecmisler = [];
  veri.etkinlikler.forEach(function (etkinlik, sira) {
    if (etkinlik.tarih > Date.now() - GUN) {          // yaklaşan mı, geçmiş mi?
      yaklasanlar.push({ etkinlik: etkinlik, sira: sira });
    } else {
      gecmisler.push({ etkinlik: etkinlik, sira: sira });
    }
  });

  // Tarihe göre sırala: en yakın etkinlik en üstte
  yaklasanlar.sort(function (a, b) { return a.etkinlik.tarih - b.etkinlik.tarih; });

  // Etkinlik sekmesi: önce yaklaşanlar, sonra geçmişler
  let yaklasanHtml = "";
  yaklasanlar.forEach(function (x) { yaklasanHtml += etkinlikSatiri(x.etkinlik, x.sira); });

  gecmisler.sort(function (a, b) { return b.etkinlik.tarih - a.etkinlik.tarih; });   // en yenisi üstte
  let gecmisHtml = "";
  gecmisler.slice(0, 10).forEach(function (x) { gecmisHtml += gecmisSatiri(x.etkinlik); });   // en fazla 10 tane

  $("#eventList").innerHTML =
    '<h3 class="section-title">📅 Yaklaşan etkinlikler</h3>' +
    (yaklasanHtml || '<div class="empty">Yaklaşan etkinlik yok. İlkini sen aç!</div>') +
    (gecmisHtml ? '<h3 class="section-title">✅ Geçmiş etkinlikler</h3>' + gecmisHtml : '');

  // Ana sayfa: ilk 3 tanesi
  let ilkUc = "";
  yaklasanlar.slice(0, 3).forEach(function (x) { ilkUc += etkinlikSatiri(x.etkinlik, x.sira); });
  $("#homeEvents").innerHTML = ilkUc || '<div class="empty">Yaklaşan etkinlik yok. İlkini sen aç!</div>';
  fidanlariCiz();   // haritayı da güncelle

  // Detay penceresi açıksa onu da güncelle (örneğin "Katıl"a basınca "Katılıyorsun ✓" olsun)
  if (acikEtkinlikId !== null && !$("#sheet").classList.contains("hidden")) {
    const i = veri.etkinlikler.findIndex(function (e) { return e.id === acikEtkinlikId; });
    if (i >= 0) etkinlikDetay(i);
  }
}

// Sayfa açılınca etkinlikleri göster
etkinlikleriGoster();
function katil(sira) {
  veri.etkinligeKatil(sira, benimUid());
  etkinlikleriGoster();
  bildir("🤝 Etkinliğe katıldın!");
}

// ETKİNLİKLERİ HARİTAYA ÇİZ
function etkinlikleriCiz() {
  veri.etkinlikler.forEach(function (etkinlik, sira) {
    if (etkinlik.tarih < Date.now() - GUN) return;   // geçmiş etkinlikleri çizme

    L.marker([etkinlik.lat, etkinlik.lon], {
      icon: L.divIcon({ className: "", html: '<div class="emoji-marker">📅</div>', iconSize: [28, 28] }),
    })
      .addTo(fidanKatmani)
      .bindPopup("<b>📅 " + etkinlik.baslik + "</b><br>" +
        tarihYaz(etkinlik.tarih) + "<br>" +
        etkinlik.yer + " · " + etkinlik.katilanlar.length + " kişi katılıyor<br>" +
        '<button class="btn small" onclick="harita.closePopup(); etkinlikDetay(' + sira + ')">Detaylar</button>');
  });
}
// AĞAÇ KORUMA BİLDİRİM FORMU
function raporFormunuAc(lat, lon) {
  const form = $("#sheetForm");

  form.innerHTML =
    '<h3>🪓 Ağacı koru</h3>' +
    '<p class="muted">Kesilmek üzere, zarar görmüş ya da bakımsız bir ağaç mı var?</p>' +
    '<label class="field">Kısa başlık <input id="rBaslik" required maxlength="60" placeholder="ör. Yaşlı çınar kesilecek"></label>' +
    '<label class="field">Açıklama <textarea id="rAciklama" rows="3" maxlength="300" placeholder="Ne oluyor? Ne yapılabilir?"></textarea></label>' +
    '<button class="btn full red" type="submit">Bildir 🪓</button>' +
    '<button class="btn ghost full" type="button" id="rVazgec">Vazgeç</button>';


  form.dataset.tur = "report";
  form.dataset.lat = lat;
  form.dataset.lon = lon;

  $("#rVazgec").addEventListener("click", formuKapat);
  $("#sheet").classList.remove("hidden");
}
// AĞAÇ KORUMA LİSTESİ
function raporlariGoster() {
  let acikHtml = "";      // tehlikedeki ağaçlar
  let korunanHtml = "";   // korunan ağaçlar

  // Açık bildirimler önce, korunanlar sonra gelsin
  let liste = veri.raporlar.map(function (rapor, sira) { return { rapor: rapor, sira: sira }; });
  liste.sort(function (a, b) {
    if (a.rapor.durum !== b.rapor.durum) return a.rapor.durum === "acik" ? -1 : 1;
    return b.rapor.destekler.length - a.rapor.destekler.length;   // en çok destek alan üstte
  });

  liste.forEach(function (x) {
    const r = x.rapor;
    const korundu = r.durum === "korundu";
    const destekliyor = r.destekler.includes(benimUid());

    const benimki = r.uid === benimUid();   // bu bildirimi ben mi açtım?
    let butonlar = "";
    if (!korundu) {
      if (benimki) {
        // Bildiren kişi: "Korundu" olarak işaretleyebilir
        butonlar = '<button class="btn small" onclick="korunduIsaretle(' + x.sira + ')">🏠 Korundu</button>';
      } else {
        // Diğerleri: destek verebilir
        butonlar = destekliyor
          ? '<button class="btn small done">Destekliyorsun ✓</button>'
          : '<button class="btn small" onclick="destekle(' + x.sira + ')">✊ Destekle</button>';
      }
    }
    // Bildiren kişi her zaman silebilir
    if (benimki) butonlar += '<button class="btn small red" onclick="raporuSil(' + x.sira + ')">🗑️ Sil</button>';

    const satir =
      '<div class="item">' +
      '<div class="thumb">' + (korundu ? "🏠" : "🪓") + '</div>' +
      '<div class="body">' +
      '<div class="title">' + (korundu ? "✅ Korundu: " : "") + r.baslik + '</div>' +
      '<div class="sub">' + (r.aciklama || "") + '<br>' +
      r.kim + ' · ' + tarihYaz(r.tarih) + ' · <b>' + r.destekler.length + ' destek</b></div>' +
      '</div>' +
      '<div class="acts">' + butonlar + '</div>' +
      '</div>';
    if (korundu) korunanHtml += satir; else acikHtml += satir;   // doğru bölüme koy
  });

  $("#reportList").innerHTML =
    '<h3 class="section-title">🪓 Tehlikedeki ağaçlar</h3>' +
    (acikHtml || '<div class="empty">Şu an tehlikede bildirilen ağaç yok. 🎉</div>') +
    (korunanHtml ? '<h3 class="section-title">🏠 Korunan ağaçlar</h3>' + korunanHtml : '');
}

// "Korundu" butonu
function korunduIsaretle(sira) {
  veri.korunduYap(sira);
  bildir("🏠 Harika! Bu ağaç korundu.");
}
function destekle(sira) {
  veri.raporaDestekVer(sira, benimUid());
  bildir("✊ Desteğin eklendi!");
}
// BİLDİRİMLERİ HARİTAYA ÇİZ
function raporlariCiz() {
  veri.raporlar.forEach(function (rapor, sira) {
    if (rapor.durum === "korundu") return;   // korunan ağaçları çizme

    L.marker([rapor.lat, rapor.lon], {
      icon: L.divIcon({ className: "", html: '<div class="emoji-marker">🪓</div>', iconSize: [28, 28] }),
    })
      .addTo(fidanKatmani)
      .bindPopup("<b>🪓 " + rapor.baslik + "</b><br>" +
        (rapor.aciklama || "") + "<br>" +
        rapor.destekler.length + " destek<br>" +
        (rapor.destekler.includes(benimUid())
          ? '<b>Destekliyorsun ✓</b>'
          : '<button class="btn small" onclick="destekle(' + sira + ')">✊ Destekle</button>'));
  });
}



// Kullanıcının yaptıklarını gerçek verilerden say (adına göre değil, kimliğine göre)
function sayaclariHesapla() {
  const uid = benimUid();
  const s = { dikim: 0, sulama: 0, etkinlik: 0, koruma: 0, destek: 0, acilan: 0 };

  veri.fidanlar.forEach(function (f) { if (f.uid === uid) s.dikim++; });
  veri.etkinlikler.forEach(function (e) {
    if (e.katilanlar.includes(uid)) s.etkinlik++;   // katıldığı etkinlikler
    if (e.uid === uid) s.acilan++;                  // kendi açtığı etkinlikler
  });
  veri.raporlar.forEach(function (r) {
    if (r.uid === uid) s.koruma++;
    else if (r.destekler.includes(uid)) s.destek++;
  });
  s.sulama = Number(localStorage.getItem("sulamaSayisi_" + uid) || 0);   // bu kişinin bu telefondaki sulamaları

  s.puan = s.dikim * 10 + s.koruma * 8 + s.etkinlik * 5 + s.sulama * 2 + s.destek * 1;
  return s;
}

// Puana göre hangi seviyede olduğunu bul
function seviyeBul(puan) {
  let seviye = SEVIYELER[0];
  SEVIYELER.forEach(function (x) { if (puan >= x.min) seviye = x; });
  return seviye;
}

// "Ben" sekmesini ve üstteki seviye kutusunu doldur
function profiliGoster() {
  const s = sayaclariHesapla();
  const seviye = seviyeBul(s.puan);
  const sonraki = SEVIYELER[SEVIYELER.indexOf(seviye) + 1];

  // Üst çubuktaki küçük kutu
  $("#levelChip").textContent = seviye.simge + " " + seviye.ad + " · " + s.puan + " puan";

  // Büyük simge, seviye adı, ilerleme çubuğu
  $("#pLevelIcon").textContent = seviye.simge;
  $("#pLevelName").textContent = seviye.ad + " · " + s.puan + " puan";
  if (sonraki) {
    const yuzde = (s.puan - seviye.min) / (sonraki.min - seviye.min) * 100;
    $("#pBar").style.width = yuzde + "%";
    $("#pNext").textContent = sonraki.simge + " " + sonraki.ad + " seviyesine " + (sonraki.min - s.puan) + " puan kaldı";
  } else {
    $("#pBar").style.width = "100%";
    $("#pNext").textContent = "En yüksek seviyedesin. Ulu Çınar gibi köklüsün! 🏛️";
  }

  // Sayılar
  $("#pPlant").textContent = s.dikim;
  $("#pWater").textContent = s.sulama;
  $("#pJoin").textContent = s.etkinlik;
  $("#pProtect").textContent = s.koruma;

  // Seviyeler listesi (bulunduğun seviye kalın)
  let html = "";
  SEVIYELER.forEach(function (x) {
    html += '<div class="lv' + (x === seviye ? " cur" : "") + '">' +
      '<span class="ic">' + x.simge + '</span>' +
      '<span><b>' + x.ad + '</b> · ' + x.min + '+ puan<br><small class="muted">' + x.aciklama + '</small></span>' +
      '</div>';
  });
  $("#levels").innerHTML = html;

  // İsim kutusu (yazarken üzerine yazmasın diye kontrol ediyoruz)
  if (document.activeElement !== $("#pName")) $("#pName").value = localStorage.getItem("ad") || "";

  // Rozetler: kazanılanlar renkli, kazanılmayanlar soluk
  let rozetHtml = "";
  ROZETLER.forEach(function (r) {
    const kazandi = r.kazandi(s);
    rozetHtml += '<div class="badge' + (kazandi ? "" : " locked") + '">' +
      '<div class="ic">' + r.simge + '</div>' +
      '<div class="nm">' + r.ad + '</div>' +
      '<div class="ds">' + r.aciklama + '</div>' +
      '</div>';
  });
  $("#badges").innerHTML = rozetHtml;

  // Yeni seviyeye çıktıysa kutla (sadece daha yükseğe çıkınca)
  const seviyeSirasi = SEVIYELER.indexOf(seviye);
  const enYuksek = Number(localStorage.getItem("enYuksekSeviye") || 0);
  if (seviyeSirasi > enYuksek) {
    bildir("🎉 Yeni seviye: " + seviye.simge + " " + seviye.ad + "!");
    localStorage.setItem("enYuksekSeviye", seviyeSirasi);
  }

  // Yeni rozet kazandıysa kutla (daha önce kazandıklarını tekrar kutlama)
  const eskiRozetler = JSON.parse(localStorage.getItem("kazanilanRozetler") || "[]");
  ROZETLER.forEach(function (r) {
    if (r.kazandi(s) && !eskiRozetler.includes(r.ad)) {
      eskiRozetler.push(r.ad);
      bildir("🏅 Yeni rozet: " + r.simge + " " + r.ad + "!");
    }
  });
  localStorage.setItem("kazanilanRozetler", JSON.stringify(eskiRozetler));
}

// İsim kutusuna yeni bir ad yazılınca
$("#pName").addEventListener("change", function () {
  const yeniAd = $("#pName").value.trim();
  if (yeniAd === "") {
    bildir("Adın boş olamaz");
    $("#pName").value = localStorage.getItem("ad");
    return;   // fonksiyondan çık, aşağıdaki kayıt kodları çalışmasın
  }
  localStorage.setItem("ad", yeniAd);
  if (auth.currentUser) auth.currentUser.updateProfile({ displayName: yeniAd });
  bildir("Merhaba " + yeniAd + " 🌱");
  profiliGoster();
  etkinlikleriGoster();
  raporlariGoster();
});

// TELEFONA KURULABİLİR UYGULAMA (service worker)
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}

// GECE MODU
// Temayı uygula: gece true ise koyu, false ise açık
function temayiUygula(gece) {
  document.documentElement.classList.toggle("gece", gece);
  $("#temaBtn").textContent = gece ? "☀️" : "🌙";
}

// İlk açılış: daha önce seçim yaptıysa onu, yapmadıysa telefonun temasını kullan
const kayitliTema = localStorage.getItem("tema");
if (kayitliTema) {
  temayiUygula(kayitliTema === "gece");
} else {
  temayiUygula(window.matchMedia("(prefers-color-scheme: dark)").matches);
}
$("#temaBtn").addEventListener("click", function () {
  const gece = !document.documentElement.classList.contains("gece");   // şu anki temanın tersi
  temayiUygula(gece);
  localStorage.setItem("tema", gece ? "gece" : "gunduz");
});

// ETKİNLİK DETAYI


function etkinlikDetay(sira) {
  const e = veri.etkinlikler[sira];
  const katiliyor = e.katilanlar.includes(benimUid());
  acikEtkinlikId = e.id;

  // WhatsApp'ta gönderilecek hazır mesaj
  const mesaj = "*" + duzYazi(e.baslik) + "*\nTarih: " + tarihYaz(e.tarih) + "\nYer: " + duzYazi(e.yer) +
    "\n\nSen de gel, birlikte fidan dikelim! Yeşil Vatan'da katıl:\nhttps://ozlemnurdnc.github.io/yesil-vatan/";

  const form = $("#sheetForm");
  form.innerHTML =
    '<h3>📅 ' + e.baslik + '</h3>' +
    '<div class="detay-satir">🗓️ ' + tarihYaz(e.tarih) + '</div>' +
    '<div class="detay-satir">📍 ' + e.yer + '</div>' +
    '<div class="detay-satir">👤 Düzenleyen: ' + e.kim + '</div>' +
    '<div class="detay-satir">🤝 ' + e.katilanlar.length + ' kişi katılıyor</div>' +
    (katiliyor
      ? '<button type="button" class="btn full done">Katılıyorsun ✓</button>'
      : '<button type="button" class="btn full" onclick="katil(' + sira + ')">Katıl</button>') +
    '<div class="ikili">' +
    '<button type="button" class="btn ghost full" onclick="etkinligeGit(' + sira + ')">📍 Haritada göster</button>' +
    '<a class="btn ghost full" target="_blank" href="' + takvimLinki(e) + '">📅 Takvimime ekle</a>' +
    '</div>' +
    '<a class="btn full wa" target="_blank" href="https://wa.me/?text=' + encodeURIComponent(mesaj) + '">💬 Arkadaşlarını çağır</a>' +

    (e.uid === benimUid() ? '<button type="button" class="btn red full" onclick="etkinligiSil(' + sira + ')">🗑️ Etkinliği iptal et</button>' : '') +
    '<button type="button" class="btn ghost full" onclick="formuKapat()">Kapat</button>';

  form.dataset.tur = "detay";
  $("#sheet").classList.remove("hidden");
}
// "Haritada göster" butonu: haritayı etkinliğin yerine götür
function etkinligeGit(sira) {
  const etkinlik = veri.etkinlikler[sira];
  formuKapat();
  openTab("map");
  harita.setView([etkinlik.lat, etkinlik.lon], 17);
}

// GİRİŞ EKRANI
// mod: "giris", "kayit", "misafir" ya da "sifre"
function girisAc(mod) {
  const form = $("#sheetForm");
  let alanlar = "";
  let buton = "";

  if (mod === "giris") {
    alanlar = '<label class="field">E-posta <input id="gEposta" type="email" required autocomplete="email"></label>' +
      '<label class="field">Şifre <input id="gSifre" type="password" required autocomplete="current-password"></label>';
    buton = "Giriş yap";
  } else if (mod === "kayit") {
    alanlar = '<label class="field">Adın <input id="gAd" required maxlength="30" placeholder="ör. Özlem"></label>' +
      '<label class="field">E-posta <input id="gEposta" type="email" required autocomplete="email"></label>' +
      '<label class="field">Şifre (en az 6 karakter) <input id="gSifre" type="password" required minlength="6" autocomplete="new-password"></label>';
    buton = "Kayıt ol";
  } else if (mod === "misafir") {
    alanlar = '<p class="muted">Üye olmadan deneyebilirsin; sadece adını yazman yeterli.</p>' +
      '<label class="field">Adın <input id="gAd" required maxlength="30" placeholder="ör. Özlem"></label>';
    buton = "Devam et";
  } else if (mod === "sifre") {
    alanlar = '<p class="muted">E-posta adresini yaz, şifreni yenilemen için bir bağlantı gönderelim.</p>' +
      '<label class="field">E-posta <input id="gEposta" type="email" required autocomplete="email"></label>';
    buton = "Bağlantı gönder";
  }

  form.innerHTML =
    '<div class="giris-baslik">' +
    '<div class="giris-agac">🌳</div>' +
    '<h3>Yeşil Vatan</h3>' +
    '<p class="muted">Birlikte fidan dik, büyüt, koru.</p>' +
    '</div>' +
    '<div class="giris-sekmeler">' +
    '<button type="button" class="' + (mod === "giris" ? "secili" : "") + '" onclick="girisAc(\'giris\')">Giriş yap</button>' +
    '<button type="button" class="' + (mod === "kayit" ? "secili" : "") + '" onclick="girisAc(\'kayit\')">Kayıt ol</button>' +
    '</div>' +
    alanlar +
    '<div class="hata" id="gHata"></div>' +
    '<button class="btn full" type="submit">' + buton + '</button>' +
    (mod === "giris" ? '<button type="button" class="link-btn" onclick="girisAc(\'sifre\')">Şifremi unuttum</button>' : '') +
    (mod === "giris" || mod === "kayit"
      ? '<div class="ayrac">ya da</div>' +
      '<button type="button" class="btn google-btn full" onclick="googleIleGiris()">' +
      '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>' +
      ' Google ile devam et</button>' +
      '<button type="button" class="btn ghost full" onclick="girisAc(\'misafir\')">👤 Üye olmadan devam et</button>'
      : '<button type="button" class="link-btn" onclick="girisAc(\'giris\')">← Girişe dön</button>');

  form.dataset.tur = "giris-" + mod;
  $("#sheet").classList.add("tam-sayfa");   // giriş ekranı bütün sayfayı kaplasın
  $("#sheet").classList.remove("hidden");
}
// "Google ile devam et": Google hesabıyla giriş penceresini aç
function googleIleGiris() {
  const saglayici = new firebase.auth.GoogleAuthProvider();
  auth.signInWithPopup(saglayici)
    .then(function (sonuc) { girisTamam(sonuc.user.displayName || "Gönüllü"); })
    .catch(function (hata) {
      if (hata.code === "auth/popup-closed-by-user") return;   // pencereyi kendisi kapattıysa hata gösterme
      $("#gHata").textContent = hataMesaji(hata);
    });
}
// Firebase'in İngilizce hata kodlarını Türkçe mesajlara çevir
function hataMesaji(hata) {
  const mesajlar = {
    "auth/invalid-email": "E-posta adresi geçersiz.",
    "auth/missing-password": "Şifreni yazmayı unuttun.",
    "auth/weak-password": "Şifre en az 6 karakter olmalı.",
    "auth/email-already-in-use": "Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.",
    "auth/invalid-credential": "E-posta ya da şifre yanlış.",
    "auth/wrong-password": "E-posta ya da şifre yanlış.",
    "auth/user-not-found": "Bu e-postayla kayıtlı bir hesap yok.",
    "auth/too-many-requests": "Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.",
    "auth/network-request-failed": "İnternet bağlantısı yok gibi görünüyor.",
    "auth/popup-blocked": "Tarayıcı giriş penceresini engelledi. Açılır pencerelere izin verip tekrar dene.",
  };
  return mesajlar[hata.code] || "Bir sorun oldu: " + hata.message;
}

// Giriş başarılı olunca: adı kaydet, pencereyi kapat, ekranları güncelle
function girisTamam(ad) {
  localStorage.setItem("ad", ad);
  formuKapat();
  bildir("Merhaba " + ad + "! 🌱");
  profiliGoster();
  etkinlikleriGoster();
  raporlariGoster();
}
// Giriş durumu değişince (giriş yapınca, çıkış yapınca, uygulama açılınca)
auth.onAuthStateChanged(function (kullanici) {
  if (kullanici && kullanici.displayName) {
    localStorage.setItem("ad", kullanici.displayName);   // adı hesaptan al
    if ($("#sheet").classList.contains("tam-sayfa")) formuKapat();   // giriş ekranı açıksa kapat
  }
  profiliGoster();
  hesapKartiniGoster();
});
// HESAP KARTI ("Ben" sekmesinin en altı)
function hesapKartiniGoster() {
  const kullanici = auth.currentUser;
  if (!kullanici) {                          // giriş yapılmamışsa kartı gizle
    $("#hesapKarti").classList.add("hidden");
    return;
  }
  $("#hesapKarti").classList.remove("hidden");

  if (kullanici.isAnonymous) {
    // Misafirin e-postası ve şifresi yok: sadece çıkış yapabilir
    $("#hesapBilgi").textContent = "Misafir olarak giriş yaptın.";
    $("#sifreBtn").classList.add("hidden");
    $("#silBtn").classList.add("hidden");
  } else {
    $("#hesapBilgi").textContent = "📧 " + kullanici.email;
    // Şifresi olan hesaplarda "Şifremi değiştir" görünsün (sadece Google ile girenlerde gizli)
    const sifresiVar = kullanici.providerData.some(function (p) { return p.providerId === "password"; });
    $("#sifreBtn").classList.toggle("hidden", !sifresiVar);
    $("#silBtn").classList.remove("hidden");
  }
}
// "Çıkış yap" butonu
$("#cikisBtn").addEventListener("click", function () {
  auth.signOut().then(function () {
    localStorage.removeItem("ad");
    location.reload();
  });
});
// "Şifremi değiştir": e-postaya şifre yenileme bağlantısı gönder
$("#sifreBtn").addEventListener("click", function () {
  auth.languageCode = "tr";
  auth.sendPasswordResetEmail(auth.currentUser.email)
    .then(function () { bildir("📧 Şifre değiştirme bağlantısı e-postana gönderildi."); })
    .catch(function (hata) { bildir(hataMesaji(hata)); });
});

// "Hesabımı sil": önce uygulama içinde sor
$("#silBtn").addEventListener("click", function () {
  onayIste(
    "🗑️ Hesabını sil",
    "Hesabın kalıcı olarak silinecek ve bu işlem geri alınamaz. Diktiğin fidanlar ve açtığın etkinlikler topluluğun bir parçası olduğu için haritada kalacak.",
    "Evet, hesabımı sil",
    hesabiSil
  );
});

// Hesabı gerçekten silen fonksiyon (onaylanınca çalışır)
function hesabiSil() {
  auth.currentUser.delete()
    .then(function () {
      localStorage.removeItem("ad");
      bildir("Hesabın silindi. Katkıların için teşekkürler! 🌱");
      setTimeout(function () { location.reload(); }, 1500);   // mesaj okunsun diye biraz bekle
    })
    .catch(function (hata) {
      if (hata.code === "auth/requires-recent-login") {
        bildir("Güvenlik için önce çıkış yapıp tekrar giriş yapmalısın.");
      } else {
        bildir(hataMesaji(hata));
      }
    });
}
// UYGULAMA İÇİ ONAY PENCERESİ ("Emin misin?")
// baslik ve mesaj: pencerede yazacaklar
// butonYazisi: kırmızı butonun yazısı
// evetse: kullanıcı onaylarsa çalışacak fonksiyon
function onayIste(baslik, mesaj, butonYazisi, evetse) {
  const form = $("#sheetForm");
  form.innerHTML =
    '<h3>' + baslik + '</h3>' +
    '<p class="muted">' + mesaj + '</p>' +
    '<button type="button" class="btn red full" id="onayEvet">' + butonYazisi + '</button>' +
    '<button type="button" class="btn ghost full" onclick="formuKapat()">Vazgeç</button>';
  form.dataset.tur = "onay";
  $("#onayEvet").addEventListener("click", function () {
    formuKapat();
    evetse();   // onaylandı: istenen işi yap
  });
  $("#sheet").classList.add("orta");   // onay penceresi ortada açılsın
  $("#sheet").classList.remove("hidden");
}
// Fidanı sil: önce uygulama içinde "Emin misin?" diye sor
function fidaniSil(sira) {
  harita.closePopup();   // haritadaki küçük pencereyi kapat
  onayIste(
    "🗑️ Fidanı sil",
    "Bu fidan haritadan kalıcı olarak silinecek.",
    "Evet, sil",
    function () {
      veri.fidanSil(sira);
      bildir("Fidan silindi.");
    }
  );
}
function etkinligiSil(sira) {
  onayIste(
    "🗑️ Etkinliği iptal et",
    "Bu etkinlik iptal edilecek ve listeden kaldırılacak.",
    "Evet, iptal et",
    function () {
      veri.etkinlikSil(sira);
      bildir("Etkinlik iptal edildi.");
    }
  );
}
function raporuSil(sira) {
  onayIste(
    "🗑️ Bildirimi sil",
    "Bu ağaç koruma bildirimi ve aldığı destekler kalıcı olarak silinecek.",
    "Evet, sil",
    function () {
      veri.raporSil(sira);
      bildir("Bildirim silindi.");
    }
  );
}
// Geçmiş bir etkinlik için sade satır (Katıl butonu yok)
function gecmisSatiri(e) {
  return '<div class="item">' +
    '<div class="thumb">✅</div>' +
    '<div class="body">' +
    '<div class="title">' + e.baslik + '</div>' +
    '<div class="sub">' + tarihYaz(e.tarih) + '<br>' +
    e.yer + ' · ' + e.katilanlar.length + ' kişi katıldı</div>' +
    '</div>' +
    '</div>';
}// Temizlenmiş yazıyı (örneğin "Atatürk&#39;ün") tekrar düz yazıya çevirir.
// Sadece WhatsApp ve takvim linklerinin içine yazı koyarken kullanılır.
function duzYazi(metin) {
  const kutu = document.createElement("textarea");
  kutu.innerHTML = metin;
  return kutu.value;
}

// Tarihi Google Takvim'in istediği biçime çevirir: 20261210T100000
function takvimTarihi(zaman) {
  const d = new Date(zaman);
  const iki = function (n) { return String(n).padStart(2, "0"); };   // 5 → "05"
  return d.getFullYear() + iki(d.getMonth() + 1) + iki(d.getDate()) +
    "T" + iki(d.getHours()) + iki(d.getMinutes()) + "00";
}

// Etkinliği Google Takvim'e ekleyen link
function takvimLinki(e) {
  const bitis = e.tarih + 2 * 60 * 60 * 1000;   // etkinlik 2 saat sürsün
  return "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent("🌱 " + duzYazi(e.baslik)) +
    "&dates=" + takvimTarihi(e.tarih) + "/" + takvimTarihi(bitis) +
    "&location=" + encodeURIComponent(duzYazi(e.yer)) +
    "&details=" + encodeURIComponent("Yeşil Vatan dikim etkinliği. Düzenleyen: " + duzYazi(e.kim) +
      "\nhttps://ozlemnurdnc.github.io/yesil-vatan/");
}
function tanitimGoster() {
  const sayfa = TANITIM[tanitimSira];
  $("#tIkon").textContent = sayfa.ikon;
  $("#tBaslik").textContent = sayfa.baslik;
  $("#tYazi").textContent = sayfa.yazi;
  document.querySelectorAll(".tanitim-noktalar span").forEach(function (nokta, i) {
    nokta.classList.toggle("aktif", i === tanitimSira);
  });
  $("#tIleri").textContent = tanitimSira === TANITIM.length - 1 ? "Başlayalım →" : "İleri →";
  $("#tGeri").style.visibility = tanitimSira === 0 ? "hidden" : "visible";
}

function tanitimAc() {
  tanitimSira = 0;
  tanitimGoster();
  $("#tanitim").hidden = false;
}

function tanitimKapat() {
  if ($("#tGosterme").checked) localStorage.setItem("tanitimGoruldu", "evet");
  $("#tanitim").hidden = true;
}
$("#tIleri").addEventListener("click", function () {
  if (tanitimSira === TANITIM.length - 1) {
    tanitimKapat();
  } else {
    tanitimSira++;
    tanitimGoster();
  }
});

$("#tGec").addEventListener("click", tanitimKapat);
$("#tGeri").addEventListener("click", function () {
  tanitimSira--;
  tanitimGoster();
});