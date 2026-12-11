// Davetiyedeki tüm yazılar burada. Metinleri buradan değiştirebilirsiniz.

export const WEDDING = {
  bride: "Fatma",
  groom: "Uğur",
  dateText: "4 Temmuz 2027 Pazar",
  timeText: "Saat: 19.00", // TODO: saati netleştirin
  venue: "Seyirtepe · Saklıvadi Bahçe",
  city: "İzmir",
  address: "Postacılar Mah. 7368/5 Sk. No: 15/D, Bayraklı / İzmir",
  venueUrl: "https://seyirtepedugun.com/saklivadi-bahce/",
  mapsUrl: "https://maps.app.goo.gl/PtJ54kaioFWqGFReA",
  // public/ klasöründeki ilk bulunan dosya çalar: kendi şarkınızı muzik.mp3 olarak koyun
  music: ["muzik.mp3"],
  // Ses efektleri (public/ içinde). Dosya yoksa sayfalar sessizce çevrilir.
  sfx: { flip: "resimler/sayfa-cevirme.m4a", cover: "resimler/kapak-acilma.m4a" },
  musicStart: 0, // şarkı en baştan çalar (ör. 8.5 yazarsanız 8,5. saniyeden başlar)
  cover: "resimler/kapak.jpg", // kapağın ortasındaki resim
  coverBanner: { ratio: 4 / 3, y: 0.147, width: 0.17 }, // resmin (en/boy 4:3) üstünde boş bir kurdele var: "Bir varmış, bir yokmuş…" oraya yazılır (y: kurdelenin ortası, width: yazının en fazla genişliği; resmin oranı olarak)
  // Boyanmış süs şeritleri (yoksa kodla çizilenler kullanılır)
  ornaments: { top: "resimler/serit-ust.png", bottom: "resimler/serit-alt.png" },
  card: "resimler/kart.webp", // zambağın altındaki yuvarlak davetiye kartının kâğıdı (yoksa kodla çizilen lila daire)
  paper: "resimler/sayfa.jpg", // yatay parşömen: sol yarısı sol sayfaya, sağ yarısı sağ sayfaya (yoksa kodla çizilen kâğıt)
  // Arka plan: null = kodla çizilmiş mum ışıklı masa. Hareketli video için:
  // backgroundVideo: { wide: "resimler/arka-plan.mp4", tall: "resimler/arka-plan-dikey.mp4" },
  backgroundVideo: null,
  event: "Düğün gecemizde", // davetiye sayfasındaki süslü başlık
  siteUrl: "https://ugur93.github.io/dugun-davetiye/",
  // Aile isimlerini yazarsanız davetiyede çiftin isimleri yerine bunlar çıkar, ör.
  // families: [{ parents: "Ayşe & Ali", surname: "YILMAZ" }, { parents: "Zehra & Mehmet", surname: "DEMİR" }],
  families: null,
  // Harita sayfası: public/resimler/harita.jpg (yoksa kodla çizilmiş harita görünür)
  map: "resimler/harita.jpg",
  // TODO: yol tarifini mekândan teyit edin (bir rehber sitesinden alındı)
  directions: "Örnekköy Tenis Kortları'nın karşısındaki ışıklardan ilk sağa dönüp yaklaşık 500 metre ilerleyin; Seyirtepe sağ tarafta, körfeze bakan tepede.",
  // Geri sayım ve "Takvime ekle" için (saat değişirse burayı da güncelleyin)
  dateISO: "2027-07-04T19:00:00+03:00",
  durationHours: 6,
  // Google Sheets API adresi (apps-script/KURULUM.md). Doluysa katılım ve
  // Dilek Defteri buradan çalışır; kişiye özel linkler: …/dugun-davetiye/?d=KOD
  api: "https://script.google.com/macros/s/AKfycbyoG3ThMqAFObmc-z6zxEqtJCcLW8-Juugx_K_6NAutilrj_mf4Glkn7OKDlZyD9CIE/exec",
  // Katılım bildirimi bu WhatsApp numarasına gelir, ör. "905551112233" (boşsa buton gizlenir)
  whatsapp: "",
  // Kişiye özel link: …/dugun-davetiye/?misafir=Ayşe%20Teyze → "Sevgili Ayşe Teyze"
  guest: new URLSearchParams(window.location.search).get("misafir")?.trim().slice(0, 40) || "",
  // Norsk (bokmål): linkin sonuna ?lang=no eklenirse ya da telefon Norveççe ise bu metinler çıkar
  no: {
    dateText: "Søndag 4. juli 2027",
    timeText: "Kl. 19.00",
    event: "På bryllupskvelden vår",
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
      "Uzak, çok uzak diyarlarda, dağınık saçlı, kocaman gülüşlü bir delikanlı yaşarmış: Uğur. Şapkasını ters takar, kulübesinin önündeki gölün sessizliğini dinlermiş. Ama kalbinin en gizli köşesinde, henüz adını bilmediği bir masal beklermiş.",
    no: {
      title: "Det var en gang …",
      text: "Langt, langt borte bodde en ung mann med bustete hår og et stort smil: Uğur. Han bar luen bak frem og lyttet til stillheten ved vannet utenfor hytta si. Men innerst i hjertet ventet et eventyr han ennå ikke visste navnet på.",
    },
  },
  {
    scene: "garden",
    image: "resimler/2-bahce.jpg", // yoksa kodla çizilen sahne görünür
    title: "Çiçekli bahçenin prensesi",
    text:
      "Aynı diyarın bir başka köşesinde, kıvırcık saçlarıyla rüzgârı dans ettiren, gülüşüyle güneşi kıskandıran bir prenses varmış: Fatma. Begonvillerin arasında dolaşır, yıldızlara fısıldadığı dileklerin bir gün gerçek olacağına inanırmış.",
    no: {
      title: "Prinsessen i blomsterhagen",
      text: "I et annet hjørne av det samme riket bodde en prinsesse med krøller som fikk vinden til å danse, og et smil som gjorde selv solen misunnelig: Fatma. Hun vandret blant bougainvilleaene og trodde at ønskene hun hvisket til stjernene, en dag skulle gå i oppfyllelse.",
    },
  },
  {
    scene: "meet",
    image: "resimler/3-tanisma.jpg", // yoksa kodla çizilen sahne görünür
    title: "Kaderin ördüğü patika",
    text:
      "Derken bir gün kader, iki yolu aynı patikada usulca birleştirmiş. Delikanlı prensesi görünce bütün yolları unutmuş; prenses ise o kocaman gülüşün ardında, gülüşünden de büyük bir kalp olduğunu sezmiş. İki ayrı masal, o gün tek bir kitapta buluşmuş.",
    no: {
      title: "Stien skjebnen flettet",
      text: "Så en dag lot skjebnen de to veiene møtes, stille, på den samme stien. Da den unge mannen så prinsessen, glemte han alle andre veier, og prinsessen ante at bak det store smilet fantes et hjerte som var enda større. Den dagen ble to eventyr til én bok.",
    },
  },
  {
    scene: "sea",
    image: "resimler/4-deniz.jpg", // yoksa kodla çizilen sahne görünür
    title: "Rüzgâr, deniz ve bir soru",
    text:
      "Birlikte denizler aşmışlar, rüzgârlı kıyılarda saçlarını dalgalara emanet etmişler, gün batımlarını tek tek biriktirmişler. Her macera masallarına yeni bir sayfa eklemiş. Ve bir akşam delikanlı dizinin üstüne çökmüş, o soruyu sormuş; prensesin gözleri parlamış: “Evet!”",
    no: {
      title: "Vind, hav og et spørsmål",
      text: "Sammen seilte de over hav, lot håret flagre i vinden på forblåste strender og samlet solnedganger, én etter én. Hvert eventyr la en ny side til historien deres. Og en kveld gikk den unge mannen ned på kne og stilte spørsmålet. Prinsessens øyne lyste: «Ja!»",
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
