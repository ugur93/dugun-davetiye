// Davetiyedeki tüm yazılar burada. Metinleri buradan değiştirebilirsiniz.

export const WEDDING = {
  bride: "Fatma",
  groom: "Uğur",
  dateText: "4 Temmuz 2027 Pazar",
  timeText: "Saat: 20.00",
  venue: "Seyirtepe · Saklıvadi Bahçe",
  city: "İzmir",
  address: "Postacılar Mah. 7368/5 Sk. No: 15/D, Bayraklı / İzmir",
  venueUrl: "https://seyirtepedugun.com/saklivadi-bahce/",
  mapsUrl: "https://maps.app.goo.gl/PtJ54kaioFWqGFReA",
  // public/ klasöründeki ilk bulunan dosya çalar: kendi şarkınızı muzik.mp3 olarak koyun
  music: ["muzik.mp3"],
  // Ses efektleri (public/ içinde). Dosya yoksa sayfalar sessizce çevrilir.
  sfx: { flip: "resimler/sayfa-cevirme.m4a", cover: "resimler/kapak-acilma.m4a", bells: "ses/canlar.m4a", lantern: "ses/fener.m4a" },
  // Masalın sesleri, müziğin altında hafifçe (tools/sounds.py üretir). [dosya, ses seviyesi 0–1]
  ambience: {
    start: ["ses/deniz.m4a", 0.35], lake: ["ses/gol.m4a", 0.3], garden: ["ses/bahce.m4a", 0.3], meadow: ["ses/bahce.m4a", 0.2],
    sea: ["ses/deniz.m4a", 0.4], royal: ["ses/bahce.m4a", 0.12], night: ["ses/gece.m4a", 0.16],
  },
  musicStart: 0, // şarkı en baştan çalar (ör. 8.5 yazarsanız 8,5. saniyeden başlar)
  cover: "resimler/kapak.jpg", // kapağın ortasındaki resim
  coverBanner: { ratio: 4 / 3, y: 0.147, width: 0.17 }, // resmin (en/boy 4:3) üstünde boş bir kurdele var: "Bir varmış, bir yokmuş…" oraya yazılır (y: kurdelenin ortası, width: yazının en fazla genişliği; resmin oranı olarak)
  // Boyanmış süs şeritleri (yoksa kodla çizilenler kullanılır)
  ornaments: { top: "resimler/serit-ust.png", bottom: "resimler/serit-alt.png" },
  card: "resimler/kart.webp", // zambağın altındaki yuvarlak davetiye kartının kâğıdı (yoksa kodla çizilen lila daire)
  // kitabın kâğıdı (tools/paper.py üretir): sol ve sağ sayfalar, ikişer çeşit, sırayla kullanılır; doku: mürekkebin üstünde kâğıt lifleri
  paper: { left: ["resimler/kagit-sol-1.webp", "resimler/kagit-sol-2.webp"], right: ["resimler/kagit-sag-1.webp", "resimler/kagit-sag-2.webp"], grain: "resimler/kagit-doku.webp" },
  // Arka plan: null = kodla çizilmiş mum ışıklı masa. Hareketli video için:
  // backgroundVideo: { wide: "resimler/arka-plan.mp4", tall: "resimler/arka-plan-dikey.mp4" },
  backgroundVideo: null,
  // Açılış: kart karanlıkta, sonra kamera deniz kenarındaki masaya yaklaşır. Resimler
  // public/resimler/ içine konunca kullanılır; yoksa masa fotoğrafı.
  // focus: kitabın ortası (resimde %), zoom: ne kadar yaklaşılacağı, book: masada duran
  // kapalı kitap (tools/book_on_table.py çizer; kapak değişirse yeniden çalıştırın),
  // plate: kapaktaki resmin köşeleri (kitap resminde %), kamera yaklaşırken resim canlanır,
  // view: resmin üst kısmında kımıldayanlar (deniz, çiçekler, mumlar; components/LivingView.jsx)
  room: {
    wide: {
      src: "resimler/deniz.jpg", ar: 16 / 9, zoom: 2.1, focus: [49.9, 64.8],
      book: { src: "resimler/kitap-masada.webp", box: [36.0, 50.76, 25.4, 39.11], plate: [[37, 21.4], [75.3, 23.7], [74.6, 46.2], [32.2, 42.9]], corners: [[43.7, 50.78], [58.54, 52.29], [58.96, 79.55], [38.48, 76.65]] },
      view: {height: 0.48, glint: 0.5, alive: [[0.45, 0.611, 0.28, 0.176, 0.0016, 0.006, 1.15, 0, 9], [0.825, 0.574, 0.21, 0.13, 0.0016, 0.005, 1.2, 1, 9], [0.54, 0.796, 0.12, 0.115, 0.002, 0.008, 1, 0.5, 5], [0.165, 0.111, 0.13, 0.204, 0.0025, 0.006, 0.8, 0, 0.6], [0.28, 0.185, 0.045, 0.13, 0.003, 0.01, 1.05, 1, 0.5], [0.17, 0.407, 0.04, 0.111, 0.003, 0.01, 1, 2, 0.5], [0.75, 0.13, 0.28, 0.167, 0.004, 0.002, 0.22, 0]], glitter: [0.592, 0.45, 0.02, 0.06, 0.89], candles: [[0.211, 0.715, 0.022], [0.2425, 0.689, 0.022], [0.205, 0.863, 0.022], [0.233, 0.878, 0.022], [0.702, 0.737, 0.022], [0.733, 0.733, 0.022], [0.936, 0.744, 0.022], [0.8805, 0.948, 0.022]]},
    },
    tall: {
      src: "resimler/deniz-dikey.jpg", ar: 9 / 16, zoom: 2.35, focus: [48.2, 66.6],
      book: { src: "resimler/kitap-masada-dikey.webp", box: [18.84, 57.95, 53.78, 24.85], plate: [[38.9, 19.2], [73.9, 21.6], [73.4, 43.1], [33.4, 40.3]], corners: [[36.24, 57.98], [65.06, 58.84], [67.36, 75.71], [24.33, 73.78]] },
      view: {height: 0.6, alive: [[0.338, 0.708, 0.569, 0.258, 0.003, 0.0042, 1.15, 0, 11], [0.676, 0.608, 0.373, 0.179, 0.003, 0.0034, 1.25, 1.3, 15], [0.373, 0.858, 0.356, 0.079, 0.006, 0.005, 0.9, 0.6, 3], [0.222, 0.117, 0.293, 0.158, 0.0035, 0.0035, 0.8, 0, 0.6], [0.436, 0.158, 0.124, 0.108, 0.006, 0.007, 1.05, 1, 0.5], [0.249, 0.283, 0.124, 0.083, 0.005, 0.006, 1.0, 2, 0.5], [0.107, 0.492, 0.116, 0.092, 0.006, 0.007, 1.1, 0.7, 0.5], [0.756, 0.142, 0.338, 0.142, 0.007, 0.001, 0.22, 0], [0.889, 0.933, 0.02, 0.025, 0.0022, 0.004, 8, 0]], glitter: [0.655, 0.445, 0.05, 0.09, 0.87], candles: [[0.889, 0.918, 0.11]]},
    },
  },
  event: "Düğün gecemizde", // davetiye sayfasındaki süslü başlık
  siteUrl: "https://ugur93.github.io/dugun-davetiye/",
  // Ailelerin isimleri davetiye sayfasında çiftin isimlerinin üstünde çıkar (önce kızın ailesi)
  // zambak kartındaki yazılar (basılı davetiyedeki gibi)
  cardNames: "Fatma & Uğur Alpay",
  groomFull: "Uğur Alpay", // davetiye sayfasının sonunda: Fatma ✦ Uğur Alpay
  cardDate: "04 Temmuz 2027 | Pazar 20:00",
  cardVenue: ["Seyirtepe Saklı Vadi Bahçe", "Bayraklı / İZMİR"],
  families: [{ parents: "Ebru & Özkan", surname: "ÇETİNKAYA" }, { parents: "Havva & Muhsin", surname: "CENAR" }],
  // Harita sayfası: public/resimler/harita.jpg (yoksa kodla çizilmiş harita görünür)
  map: "resimler/harita.jpg",
  // TODO: yol tarifini mekândan teyit edin (bir rehber sitesinden alındı)
  directions: "Örnekköy Tenis Kortları'nın karşısındaki ışıklardan ilk sağa dönüp yaklaşık 500 metre ilerleyin; Seyirtepe sağ tarafta, körfeze bakan tepede.",
  // Geri sayım ve "Takvime ekle" için (saat değişirse burayı da güncelleyin)
  dateISO: "2027-07-04T20:00:00+03:00",
  durationHours: 6,
  // Google Sheets API adresi (apps-script/KURULUM.md). Doluysa katılım ve
  // Dilek Defteri buradan çalışır; kişiye özel linkler: …/dugun-davetiye/?d=KOD
  api: "https://script.google.com/macros/s/AKfycbyoG3ThMqAFObmc-z6zxEqtJCcLW8-Juugx_K_6NAutilrj_mf4Glkn7OKDlZyD9CIE/exec",
  // Katılım bildirimi bu WhatsApp numarasına gelir, ör. "905551112233" (boşsa buton gizlenir)
  whatsapp: "",
  // Kişiye özel link (isteğe bağlı, sadece linkte durur, telefona kaydedilmez):
  // …/dugun-davetiye/?misafir=Ayşe%20Teyze → kartta "Sevgili Ayşe Teyze,"
  // &sen → "sen" diye hitap, &aile → Norveççe "dere". Linki …/?link sayfasında oluşturun.
  guest: new URLSearchParams(window.location.search).get("misafir")?.replace(/\s+/g, " ").trim().slice(0, 40) || "",
  // Norsk (bokmål): linkin sonuna ?lang=no eklenirse ya da telefon Norveççe ise bu metinler çıkar
  no: {
    dateText: "Søndag 4. juli 2027",
    timeText: "Kl. 20.00",
    cardDate: "Søndag 4. juli 2027 | kl. 20.00",
    event: "Vårt kjæreste ønske", // + "er å ha deg hos oss" + "på bryllupskvelden vår."
    directions: "Ta første til høyre i lyskrysset rett overfor Örnekköy tennisbaner og kjør ca. 500 meter. Seyirtepe ligger på høyre side, på åsen med utsikt over bukten.",
  },
};

// Masalın sayfaları. Her sayfada bir resim (public/resimler/…) ya da
// resim yoksa kodla çizilmiş bir sahne (scene) ve metin var.
export const STORY = [
  {
    scene: "swamp",
    image: "resimler/1-bataklik.jpg", // yoksa kodla çizilen sahne görünür
    title: "Bir varmış, bir yokmuş…",
    text:
      "Uzak, çok uzak diyarlarda, dağınık saçlı, kocaman gülüşlü bir delikanlı yaşarmış: Uğur. Şapkasını ters takar, kulübesinin önündeki gölün sessizliğini dinlermiş. Ama kalbinin en gizli köşesi, henüz adını bile bilmediği birini beklermiş.",
    no: {
      title: "Det var en gang …",
      text: "Langt, langt borte bodde en ung mann med bustete hår og et stort smil: Uğur. Han bar luen bak frem og lyttet til stillheten ved vannet utenfor hytta si. Men innerst inne ventet hjertet hans på en han ennå ikke visste navnet på.",
    },
  },
  {
    scene: "garden",
    image: "resimler/2-bahce.jpg", // yoksa kodla çizilen sahne görünür
    title: "Çiçekli bahçenin prensesi",
    text:
      "Aynı diyarın bir başka köşesinde, kıvırcık saçlarıyla rüzgârı dans ettiren, gülüşüyle güneşi kıskandıran bir prenses varmış: Fatma. Begonvillerin arasında dolaşır, her gece yıldızlara fısıldadığı aşk dileğinin bir gün gerçek olacağına inanırmış.",
    no: {
      title: "Prinsessen i blomsterhagen",
      text: "I et annet hjørne av det samme riket bodde en prinsesse med krøller som fikk vinden til å danse, og et smil som gjorde selv solen misunnelig: Fatma. Hun vandret blant bougainvilleaene og trodde at kjærlighetsønsket hun hvisket til stjernene hver kveld, en dag skulle gå i oppfyllelse.",
    },
  },
  {
    scene: "meet",
    image: "resimler/3-tanisma.jpg", // yoksa kodla çizilen sahne görünür
    title: "Kaderin ördüğü patika",
    text:
      "Derken bir gün kader, iki yolu aynı patikada usulca birleştirmiş. Delikanlı prensesi görünce bütün yolları unutmuş; prenses ise o kocaman gülüşün ardında, gülüşünden de büyük bir kalp olduğunu sezmiş. İki kalp aynı ritimde atmaya başlamış; iki ayrı masal o gün tek bir kitapta buluşmuş.",
    no: {
      title: "Stien skjebnen flettet",
      text: "Så en dag lot skjebnen de to veiene møtes, stille, på den samme stien. Da den unge mannen så prinsessen, glemte han alle andre veier, og prinsessen ante at bak det store smilet fantes et hjerte som var enda større. To hjerter begynte å slå i takt, og den dagen ble to eventyr til én bok.",
    },
  },
  {
    scene: "sea",
    image: "resimler/4-deniz.jpg", // yoksa kodla çizilen sahne görünür
    title: "Rüzgâr, deniz ve bir soru",
    text:
      "Birlikte denizler aşmışlar, rüzgârlı kıyılarda saçlarını rüzgâra emanet etmişler, gün batımlarını tek tek biriktirmişler. Her macera masallarına yeni bir sayfa eklemiş. Ve bir akşam, güneş denize gömülürken delikanlı diz çökmüş, kalbinde taşıdığı soruyu sormuş; prensesin gözleri yıldız gibi parlamış: “Evet!”",
    no: {
      title: "Vind, hav og et spørsmål",
      text: "Sammen seilte de over hav, lot håret flagre i vinden på forblåste strender og samlet solnedganger, én etter én. Hvert eventyr la en ny side til historien deres. Og en kveld, mens solen sank i havet, falt den unge mannen på kne og stilte spørsmålet han lenge hadde båret i hjertet. Prinsessens øyne lyste som stjerner: «Ja!»",
    },
  },
  {
    scene: "royal",
    image: "resimler/5-kral-kralice.jpg", // yoksa kodla çizilen sahne görünür
    // Hareketli versiyon: resimler/5-kral-kralice.mp4 (ya da .webm / .gif) koyarsanız resmin yerine o oynar
    video: "resimler/5-kral-kralice.mp4",
    finale: true, // "Ve Sonsuza Kadar Mutlu Yaşadılar." başlığı
  },
];
