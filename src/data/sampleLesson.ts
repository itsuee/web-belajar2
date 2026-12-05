import type { StudyPackage } from '../types/study';

export const SAMPLE_STUDY_PACKAGE: StudyPackage = {
  topic: 'Biologi Campbell Bab Sel: Struktur, Organel, & Komunikasi Sel',
  focus: 'Pemahaman mendalam lintas buku, jurnal, & majalah sains',
  title: 'Mengenal Sel dan Organelnya Secara Mendalam Tanpa Pusing',
  subjectContext:
    'Biologi Sel · Rujukan Buku Campbell, Jurnal Nature Reviews, & Majalah Scientific American',
  introWarm:
    'Santai aja, bayangkan sel itu bukan sekadar gambar rumit di buku teks, melainkan sebuah kota pintar yang sangat teratur. Di sini kita gabungkan penjelasan buku ajar kuliah, temuan jurnal riset terbaru, sampai ulasan majalah sains populer supaya gambarannya utuh dan gampang banget nempel di kepala.',
  overview: {
    bigPicture:
      'Bab ini memetakan bagaimana sel bekerja sebagai unit kehidupan terkecil yang terorganisir: mulai dari pemisahan ruang (prokariotik vs eukariotik), alur produksi & pengiriman protein, dinamika pembangkitan energi di mitokondria & kloroplas, hingga peran membran sebagai penjaga gerbang selektif dan penerima pesan kimia.',
    learningGoals: [
      'Membedakan struktur dasar sel prokariotik, eukariotik hewan, dan eukariotik tumbuhan tanpa sekadar menghafal tabel.',
      'Melacak alur sintesis sampai ekspor protein melewati nukleus, ribosom, RE Kasar, Badan Golgi, dan membran plasma.',
      'Memahami cara kerja membran mosaik fluida serta perbedaan transpor pasif (tanpa ATP) dan transpor aktif (butuh ATP).',
    ],
    prerequisiteHint:
      'Cukup ingat bahwa semua sel hidup selalu dibungkus membran, punya instruksi DNA, dan membutuhkan energi (ATP) untuk bertahan.',
  },
  studyNotes: [
    {
      id: 'note-1',
      label: 'Catatan Cepat Pembeda Sel',
      content:
        'Semua sel punya 4 modal wajib: membran plasma, sitosol, DNA, dan ribosom. Bedanya: prokariotik tidak punya membran inti (DNA di nukleoid), sedangkan eukariotik menyimpan DNA di dalam nukleus bermembran ganda.',
      highlight: 'Sel hewan punya sentriol & lisosom; sel tumbuhan punya dinding sel, kloroplas, dan vakuola sentral besar.',
    },
    {
      id: 'note-2',
      label: 'Jalur Ekspor Protein (Sistem Endomembran)',
      content:
        'Urutan wajib yang hampir selalu ditanyakan di ujian: DNA (Nukleus) disalin jadi mRNA → Ribosom di RE Kasar merakit protein → Vesikel transpor → Badan Golgi menyortir & memberi label gula → Vesikel sekresi → Eksositosis keluar sel.',
      highlight: 'RE Halus tidak punya ribosom: tugasnya membuat lipid dan menetralkan racun di sel hati.',
    },
    {
      id: 'note-3',
      label: 'Ringkasan Transpor Membran & Tekanan Turgor',
      content:
        'Difusi, osmosis, dan difusi terfasilitasi bergerak dari konsentrasi tinggi ke rendah TANPA ATP. Sebaliknya, pompa Na⁺/K⁺ melawan gradien dan WAJIB memakai ATP.',
      highlight: 'Dalam air murni (hipotonik), sel hewan pecah (lisis) sementara sel tumbuhan menggembung segar (turgid).',
    },
  ],
  mindmap: {
    centerLabel: 'Kehidupan di Dalam Sel',
    centerSummary:
      'Sel bekerja seperti kota pintar terpadu: memiliki pusat arsip genetik, jalur logistik protein, pembangkit energi dinamis, dan gerbang komunikasi selektif.',
    branches: [
      {
        id: 'branch-1',
        title: 'Arsitektur Dasar',
        relationLabel: 'dua tipe utama',
        summary:
          'Pembagian mendasar antara sel prokariotik tanpa sekat membran dan sel eukariotik dengan ruang organel terkompartementalisasi.',
        subNodes: [
          {
            id: 'sub-1-1',
            label: 'Sel Prokariotik',
            detail: 'Bakteri & arkea; DNA melingkar di nukleoid terbuka sehingga transkripsi-translasi berjalan serentak sangat cepat.',
          },
          {
            id: 'sub-1-2',
            label: 'Sel Eukariotik',
            detail: 'Memiliki nukleus bermembran ganda dan organel khusus agar reaksi metabolisme yang berbeda tidak saling bertabrakan.',
          },
          {
            id: 'sub-1-3',
            label: '4 Modal Bersama',
            detail: 'Membran plasma, sitosol, DNA, dan ribosom selalu ada pada setiap sel hidup.',
          },
        ],
      },
      {
        id: 'branch-2',
        title: 'Sistem Endomembran',
        relationLabel: 'pabrik & logistik',
        summary:
          'Jalur terkoordinasi dari penyalinan gen di nukleus hingga pengiriman protein matang keluar atau ke organel target.',
        subNodes: [
          {
            id: 'sub-2-1',
            label: 'Nukleus & Ribosom',
            detail: 'Nukleus menyalin instruksi mRNA; ribosom menerjemahkannya menjadi rantai asam amino.',
          },
          {
            id: 'sub-2-2',
            label: 'RE Kasar & Halus',
            detail: 'RE Kasar melipat protein ekspor; RE Halus membuat lipid serta mendetoksifikasi obat & racun.',
          },
          {
            id: 'sub-2-3',
            label: 'Badan Golgi & Vesikel',
            detail: 'Menempelkan label glikoprotein (kode pos) dan mengirim paket protein lewat eksositosis.',
          },
        ],
      },
      {
        id: 'branch-3',
        title: 'Energi & Endosimbiosis',
        relationLabel: 'pembangkit tenaga',
        summary:
          'Mitokondria dan kloroplas memasok energi kimia sel dengan riwayat evolusi dari bakteri purba.',
        subNodes: [
          {
            id: 'sub-3-1',
            label: 'Mitokondria Dinamis',
            detail: 'Berfusi & berfisi sesuai kebutuhan ATP; krista berlipat memperluas area pembentukan 30–32 ATP per glukosa.',
          },
          {
            id: 'sub-3-2',
            label: 'Kloroplas Tumbuhan',
            detail: 'Menangkap cahaya matahari untuk membentuk gula lewat fotosintesis.',
          },
          {
            id: 'sub-3-3',
            label: 'Bukti Endosimbiosis',
            detail: 'Punya membran ganda, DNA melingkar sendiri, dan ribosom 70S mirip bakteri.',
          },
        ],
      },
      {
        id: 'branch-4',
        title: 'Membran Mosaik Fluida',
        relationLabel: 'gerbang & antena',
        summary:
          'Lapisan ganda fosfolipid yang lentur berkat kolesterol, sekaligus mengatur lalu lintas molekul dan sinyal hormon.',
        subNodes: [
          {
            id: 'sub-4-1',
            label: 'Fluiditas & Kolesterol',
            detail: 'Kolesterol menjaga membran tetap lentur di suhu dingin sekaligus kokoh di suhu hangat.',
          },
          {
            id: 'sub-4-2',
            label: 'Transpor Pasif vs Aktif',
            detail: 'Difusi & osmosis menuruni gradien tanpa ATP; pompa Na⁺/K⁺ melawan gradien butuh ATP.',
          },
          {
            id: 'sub-4-3',
            label: 'Reseptor Sinyal',
            detail: 'Protein permukaan menangkap pesan hormon tanpa hormonnya perlu menerobos masuk sel.',
          },
        ],
      },
      {
        id: 'branch-5',
        title: 'Kebersihan & Rangka Sel',
        relationLabel: 'penjaga bentuk',
        summary:
          'Organel daur ulang, rangka mikrotubulus, serta struktur khas yang membedakan sel hewan dan tumbuhan.',
        subNodes: [
          {
            id: 'sub-5-1',
            label: 'Lisosom & Peroksisom',
            detail: 'Lisosom mendaur ulang organel rusak; peroksisom menetralkan H₂O₂ beracun menjadi air & oksigen.',
          },
          {
            id: 'sub-5-2',
            label: 'Sitoskeleton',
            detail: 'Mikrotubulus jadi rel transportasi vesikel; mikrofilamen & filamen intermediet menjaga bentuk.',
          },
          {
            id: 'sub-5-3',
            label: 'Tekanan Turgor',
            detail: 'Vakuola sentral & dinding sel tumbuhan mencegah lisis di larutan hipotonik dan menjaga tanaman tegak.',
          },
        ],
      },
    ],
  },
  references: [
    {
      id: 'ref-1',
      sourceType: 'Buku',
      title: 'Campbell Biology (Edisi ke-12), Bab 6 & 7: A Tour of the Cell',
      authorOrPublisher: 'Urry, Cain, Wasserman, Minorsky, & Orr · Pearson',
      insight:
        'Menjadi fondasi utama pembagian sel prokariotik vs eukariotik, jalur sistem endomembran, dan sifat selektif permeabel membran fosfolipid.',
    },
    {
      id: 'ref-2',
      sourceType: 'Jurnal',
      title: 'Mitochondrial Dynamics and Bioenergetics in Human Health',
      authorOrPublisher: 'Nature Reviews Molecular Cell Biology (2023)',
      insight:
        'Menunjukkan bahwa mitokondria bukan organel statis berbentuk kacang, melainkan jaringan dinamis yang terus menyatu (fusi) dan membelah (fisi) menyesuaikan kebutuhan energi sel.',
    },
    {
      id: 'ref-3',
      sourceType: 'Majalah',
      title: 'How Cells Talk: Inside the Tiny Messaging Network Keeping Us Alive',
      authorOrPublisher: 'Majalah Scientific American (Sains Populer)',
      insight:
        'Menggambarkan bagaimana protein reseptor di permukaan membran bekerja seperti antena penerima sinyal hormon dan pesan antarsel.',
    },
    {
      id: 'ref-4',
      sourceType: 'Buku',
      title: 'Molecular Biology of the Cell (Bab Membran & Transpor)',
      authorOrPublisher: 'Bruce Alberts dkk. · Garland Science',
      insight:
        'Menjelaskan model mosaik fluida secara rinci: kolesterol menjaga membran tetap lentur di suhu dingin sekaligus stabil di suhu hangat.',
    },
  ],
  concreteExamples: [
    {
      id: 'ex-1',
      title: 'Hormon Insulin Setelah Makan Manis',
      scenario:
        'Saat kamu minum es kopi gula aren, kadar gula darah naik. Sel beta pankreas langsung menyalin resep insulin di nukleus, merakitnya di RE Kasar, menempelkan label pengiriman di Badan Golgi, lalu melepaskannya ke pembuluh darah.',
      connection:
        'Ini contoh nyata jalur ekspor protein sistem endomembran yang berlangsung terus di tubuhmu setiap hari.',
    },
    {
      id: 'ex-2',
      title: 'Daun Bayam Segar Lagi Setelah Disiram',
      scenario:
        'Bayam yang sempat layu di kulkas kembali renyah setelah direndam air dingin. Air mengalir lewat osmosis mengisi vakuola sentral tiap sel dan menekan dinding sel dari dalam.',
      connection:
        'Tekanan turgor inilah yang menjaga daun tegak segar dan mencegah sel tumbuhan pecah meski kemasukan banyak air.',
    },
    {
      id: 'ex-3',
      title: 'Sel Otot Jantung Saat Lari Pagi',
      scenario:
        'Ketika kamu naik tangga atau berlari, mitokondria di sel otot menyatu (fusi) membentuk jaringan panjang agar bisa memompa lebih banyak ATP tanpa kehabisan napas seluler.',
      connection:
        'Membuktikan riset jurnal modern bahwa jumlah dan bentuk mitokondria selalu beradaptasi mengikuti kebutuhan energi jaringan.',
    },
  ],
  visualAnimation: {
    title: 'Alur Kota Pintar Sel: Dari Resep ke Energi & Ekspor',
    subtitle: 'Lihat bagaimana organel utama saling terhubung dari instruksi DNA sampai keluar membran.',
    sceneKind: 'cell_city',
    nodes: [
      { id: 'nukleus', label: 'Nukleus', role: 'Arsip resep DNA & mRNA' },
      { id: 're_golgi', label: 'RE Kasar & Golgi', role: 'Perakitan & label paket protein' },
      { id: 'mitokondria', label: 'Mitokondria', role: 'Pembangkit ATP dinamis' },
      { id: 'membran', label: 'Membran Plasma', role: 'Gerbang selektif & eksositosis' },
    ],
    steps: [
      {
        id: 'step-1',
        title: '1. Resep Disalin di Nukleus',
        caption: 'Nukleus menyalin instruksi gen menjadi mRNA lalu mengirimkannya keluar lewat pori inti.',
        activeNodeIds: ['nukleus'],
        flowLabel: 'mRNA dikirim ke RE Kasar',
      },
      {
        id: 'step-2',
        title: '2. Protein Dirakit & Dilabeli',
        caption: 'Ribosom di RE Kasar merakit rantai protein, lalu Badan Golgi menempelkan label alamat tujuan.',
        activeNodeIds: ['re_golgi'],
        flowLabel: 'Vesikel diangkut menuju membran',
      },
      {
        id: 'step-3',
        title: '3. Dipasok Energi oleh Mitokondria',
        caption: 'Mitokondria menyuplai ATP (30–32 ATP/glukosa) supaya vesikel & pompa membran terus bekerja.',
        activeNodeIds: ['mitokondria', 're_golgi'],
        flowLabel: 'Energi ATP menggerakkan transpor',
      },
      {
        id: 'step-4',
        title: '4. Dilepas Lewat Gerbang Membran',
        caption: 'Vesikel menyatu dengan membran mosaik fluida (eksositosis) dan menyaring molekul masuk-keluar.',
        activeNodeIds: ['membran'],
        flowLabel: 'Protein keluar · Sinyal diterima',
      },
    ],
    videoSearchQuery: 'animasi struktur organel sel dan fungsi biologi bahasa indonesia',
    videoTitleHint: 'Animasi 3D Struktur & Cara Kerja Organel Sel (Eukariotik vs Prokariotik)',
  },
  visualAnalogy: {
    title: 'Kota Pintar & Dapur Roti Sebagai Gambaran Sel',
    everydayScene: 'Membandingkan organel sel dengan kota kecil yang punya balai arsip, dapur roti, pembangkit listrik, dan pos keamanan.',
    caption: 'Kalau bingung menghafal nama latin organel, bayangkan saja fungsi masing-masing sudut di kota kecil ini.',
    callouts: [
      {
        id: 'cal-1',
        everydayPart: 'Ruang Arsip & Buku Resep',
        textbookConcept: 'Nukleus & DNA',
        meaning: 'Menyimpan cetak biru aturan kerja seluruh kota tanpa membiarkannya keluar sembarangan.',
      },
      {
        id: 'cal-2',
        everydayPart: 'Dapur Roti & Kantor Ekspedisi',
        textbookConcept: 'RE Kasar & Badan Golgi',
        meaning: 'Merakit produk protein sesuai resep lalu menempelkan label alamat sebelum dikirim kurir vesikel.',
      },
      {
        id: 'cal-3',
        everydayPart: 'Gardu Listrik Dinamis',
        textbookConcept: 'Mitokondria (ATP)',
        meaning: 'Mengubah bahan bakar gula jadi energi siap pakai (ATP) dengan menggabungkan generator saat beban tinggi.',
      },
      {
        id: 'cal-4',
        everydayPart: 'Gerbang Keamanan & Antena Kota',
        textbookConcept: 'Membran Mosaik Fluida',
        meaning: 'Menyeleksi siapa yang boleh lewat (transpor pasif/aktif) sekaligus menangkap pesan hormon dari luar.',
      },
    ],
  },
  sections: [
    {
      id: 'sec-1',
      heading: '1. Dua Arsitektur Dasar Kehidupan: Sel Prokariotik dan Eukariotik',
      paragraphs: [
        'Setiap makhluk hidup di Bumi—mulai dari bakteri mikroskopis di tanah sampai tubuh manusia yang terdiri dari triliunan sel—tersusun dari salah satu dari dua arsitektur sel: prokariotik atau eukariotik. Menurut buku teks Campbell Biology, pembeda paling mendasar terletak pada ada tidaknya sekat membran yang membungkus pusat informasi genetik (DNA) dan ruang kerja internalnya.',
        'Pada sel prokariotik (bakteri dan arkea), tidak ada membran inti sama sekali. DNA mereka berbentuk cincin melingkar yang berkumpul di area terbuka bernama nukleoid. Karena ruangannya tidak bersekat, proses membaca DNA (transkripsi) dan merakit protein (translasi) bisa berlangsung serentak di satu ruang sitoplasma—itulah rahasia kenapa bakteri bisa membelah diri sangat cepat dalam hitungan menit.',
        'Sebaliknya, sel eukariotik (hewan, tumbuhan, jamur, dan protista) menyimpan DNA linear di dalam nukleus yang berbungkus membran ganda berpori. Selain itu, sel eukariotik memiliki banyak organel bermembran sehingga reaksi kimia yang saling bertolak belakang—misalnya membakar lemak di peroksisom sambil membangun protein di ribosom—bisa berjalan bersamaan tanpa saling mengganggu.',
      ],
      analogy:
        'Ibaratnya seperti kamar kos studio dibanding rumah keluarga bersekat kamar. Sel prokariotik itu kamar studio: kasur, meja belajar, dan dapur menyatu tanpa tembok pemisah—serba cepat, tapi tidak cocok untuk operasi super kompleks. Sel eukariotik itu rumah modern dengan kamar khusus: ruang arsip rahasia (nukleus), dapur utama (mitokondria), dan gudang daur ulang (lisosom).',
      keyTakeaway:
        'Prokariotik tidak bermembran inti (DNA di nukleoid, khusus bakteri & arkea), sedangkan eukariotik punya nukleus bermembran dan organel terkompartementalisasi.',
    },
    {
      id: 'sec-2',
      heading: '2. Pabrik Protein & Jalur Ekspor: Nukleus, Ribosom, RE, dan Badan Golgi',
      paragraphs: [
        'Supaya tubuh kita bisa membuat enzim pencernaan, antibodi, atau hormon seperti insulin, sel mengandalkan sebuah "jalur perakitan" bernama sistem endomembran. Semuanya dimulai di dalam nukleus, tempat gen pada DNA disalin menjadi instruksi sementara berupa mRNA, lalu dikirim keluar lewat pori-pori inti.',
        'Begitu sampai di luar nukleus, instruksi mRNA ditangkap oleh ribosom. Ribosom yang menempel di Retikulum Endoplasma (RE) Kasar akan langsung merakit rantai asam amino menjadi protein dan memasukkannya ke dalam rongga RE untuk dilipat menjadi bentuk tiga dimensi yang pas. Sementara itu, RE Halus (tanpa ribosom) fokus memproduksi lemak (lipid), hormon steroid, serta menetralkan racun di sel hati.',
        'Setelah selesai dilipat di RE Kasar, protein dibungkus dalam gelembung kecil bernama vesikel transpor menuju Badan Golgi. Di Badan Golgi, protein disortir, ditempeli penanda kimiawi seperti glikoprotein, lalu dikirim ke tujuan akhirnya—baik ke organel lain maupun keluar sel lewat proses eksositosis.',
      ],
      analogy:
        'Bayangkan dapur toko roti online besar: Nukleus adalah brankas buku resep rahasia, Ribosom adalah koki pembuat adonan, RE Kasar adalah meja panggang dan pelipatan, RE Halus adalah bagian khusus pembuatan mentega & pembersih bahan, dan Badan Golgi adalah kantor ekspedisi yang menempelkan label alamat sebelum kurir vesikel mengantarnya ke pelanggan.',
      keyTakeaway:
        'Rute wajib ekspor protein di ujian: Nukleus (mRNA) → Ribosom di RE Kasar → Vesikel Transpor → Badan Golgi → Vesikel Sekresi → Membran Plasma (Eksositosis).',
    },
    {
      id: 'sec-3',
      heading: '3. Pembangkit Energi Dinamis: Mitokondria & Kloroplas dalam Riset Jurnal',
      paragraphs: [
        'Jika buku teks klasik sering menggambarkan mitokondria seperti kacang diam yang memproduksi ATP, riset yang dirangkum jurnal Nature Reviews Molecular Cell Biology menunjukkan fakta yang jauh lebih hidup: mitokondria terus bergerak menyatu (fusi) saat sel butuh pasokan energi besar dan membelah (fisi) untuk membuang bagian yang rusak.',
        'Di bagian lipatan dalam mitokondria (krista), gula dan oksigen dipecah lewat respirasi seluler menghasilkan sekitar 30–32 molekul ATP per molekul glukosa. Semakin aktif sebuah jaringan bekerja—seperti sel otot jantung atau sel otot kaki pelari—semakin padat pula jumlah mitokondria di dalamnya.',
        'Khusus pada sel tumbuhan dan alga, terdapat kloroplas yang menangkap energi cahaya matahari untuk mengubah air dan karbon dioksida menjadi glukosa lewat fotosintesis. Menariknya, menurut teori endosimbiosis, baik mitokondria maupun kloroplas sama-sama punya DNA melingkar dan ribosom sendiri yang mirip bakteri—bukti bahwa miliaran tahun lalu keduanya pernah menjadi bakteri bebas yang bersimbiosis di dalam sel purba.',
      ],
      analogy:
        'Mitokondria ibarat pembangkit listrik pintar yang bisa menggabungkan beberapa generator saat kota sedang ramai pemakaian listrik (olahraga berat), sementara kloroplas adalah panel surya di atap rumah tumbuhan yang mengubah sinar matahari gratis menjadi baterai cadangan gula.',
      keyTakeaway:
        'Mitokondria membuat ATP lewat respirasi seluler dan bersifat dinamis (fusi/fisi); keduanya bersama kloroplas punya DNA & ribosom sendiri (teori endosimbiosis).',
    },
    {
      id: 'sec-4',
      heading: '4. Penjaga Gerbang & Antena Komunikasi: Model Mosaik Fluida Membran',
      paragraphs: [
        'Membran plasma bukan tembok batu yang kaku, melainkan lapisan lentur dua lapis fosfolipid (fosfolipid bilayer) yang digambarkan buku Molecular Biology of the Cell sebagai "mosaik fluida". Kepala fosfolipid menyukai air (hidrofilik) sehingga menghadap ke cairan luar dan dalam sel, sedangkan ekor asam lemaknya takut air (hidrofobik) sehingga bersembunyi di tengah lapisan.',
        'Di sela-sela fosfolipid tersebut terselip molekul kolesterol—yang membantu menjaga kelenturan membran agar tidak membeku kaku saat suhu turun dan tidak terlalu encer saat suhu naik—serta berbagai protein transpor dan protein reseptor. Seperti diulas majalah Scientific American, protein reseptor ini berperan bagaikan antena ponsel yang menangkap sinyal hormon dari sel lain tanpa hormon tersebut harus ikut masuk ke dalam sel.',
        'Berkat struktur ini, membran bersifat selektif permeabel. Gas kecil nonpolar seperti $O_2$ dan $CO_2$ bisa menembus langsung lewat difusi sederhana, air lewat protein saluran khusus (akuaporin) pada proses osmosis, sedangkan ion bermuatan atau glukosa butuh protein pembawa atau pompa energi ATP (transpor aktif) jika harus melawan arah gradien konsentrasi.',
      ],
      analogy:
        'Ibaratnya seperti lautan lembut berisi ribuan pelampung (fosfolipid) yang di tengahnya mengapung perahu-perahu pintu gerbang (protein). Tamu berukuran mungil yang cocok bisa langsung lewat, tamu besar harus lewat pintu gerbang khusus, dan petugas penerima sinyal berdiri di dermaga sambil menerima pesan telepon dari luar kota.',
      keyTakeaway:
        'Membran mosaik fluida bersifat selektif permeabel: transpor pasif mengikuti gradien tanpa ATP, sedangkan transpor aktif melawan gradien dan butuh ATP.',
    },
    {
      id: 'sec-5',
      heading: '5. Daur Ulang, Rangka Sel, & Perbedaan Sel Hewan vs Tumbuhan',
      paragraphs: [
        'Agar sel tidak penuh sampah sisa metabolisme atau organel tua, sel hewan memakai lisosom—kantong berisi enzim hidrolitik asam yang menguraikan bakteri pengganggu maupun bagian sel rusak untuk didaur ulang (autofagi). Di sisi lain, peroksisom bertugas menetralkan senyawa beracun seperti hidrogen peroksida ($H_2O_2$) menjadi air dan oksigen yang aman.',
        'Bentuk sel juga tidak sekadar lembek seperti balon air karena ada sitoskeleton—jaringan rangka protein (mikrotubulus, mikrofilamen, dan filamen intermediet) yang berfungsi bagaikan rel kereta api internal tempat vesikel diangkut dari RE ke Golgi dan membran plasma.',
        'Saat ujian, kamu juga sering diminta membedakan sel tumbuhan dan sel hewan: sel tumbuhan memiliki dinding sel selulosa yang kokoh, kloroplas untuk fotosintesis, serta satu vakuola sentral raksasa yang menjaga tekanan turgor agar tanaman tetap tegak segar (tidak layu). Sebaliknya, sel hewan memiliki sentriol (bagian dari sentrosom) dan lisosom yang khas.',
      ],
      analogy:
        'Lisosom adalah truk daur ulang lingkungan, sitoskeleton adalah kerangka baja gedung sekaligus jalur rel logistik di dalam ruangan, dan vakuola sentral tumbuhan seperti tangki air penuh yang membuat batang tanaman berdiri tegak dan tidak lemas.',
      keyTakeaway:
        'Sel tumbuhan khas dengan dinding sel, kloroplas, & vakuola sentral besar; sel hewan khas dengan lisosom & sentriol.',
    },
  ],
  examKeyPoints: [
    'Pembeda mutlak prokariotik vs eukariotik ada pada membran inti (nukleus) dan organel bermembran; keduanya tetap punya DNA, ribosom, sitoplasma, dan membran plasma.',
    'Jalur sintesis hingga sekresi protein: Nukleus → Ribosom di RE Kasar → Vesikel → Badan Golgi → Membran Plasma (eksositosis).',
    'Riset jurnal menegaskan mitokondria melakukan fusi (penggabungan) dan fisi (pembelahan) sesuai kebutuhan ATP, serta memiliki DNA sirkuler sendiri (teori endosimbiosis).',
    'Kolesterol di membran sel hewan menjaga kestabilan fluiditas (mosaik fluida) pada perubahan suhu, bukan sekadar "lemak jahat".',
    'Transpor pasif (difusi, osmosis, difusi terfasilitasi) bergerak dari konsentrasi tinggi ke rendah TANPA ATP; pompa $Na^+/K^+$ adalah contoh transpor aktif yang BUTUH ATP.',
    'Pada larutan hipotonik, sel hewan bisa pecah (lisis), sedangkan sel tumbuhan hanya menggembung segar (turgid) karena tertahan dinding sel.',
  ],
  flashcards: [
    {
      id: 'fc-1',
      front: 'Apa perbedaan paling mendasar antara sel prokariotik dan sel eukariotik?',
      back: 'Sel prokariotik tidak punya membran inti (DNA di nukleoid) dan tidak punya organel bermembran, sedangkan sel eukariotik punya nukleus bermembran sejati beserta organel bermembran lengkap.',
      hint: 'Ingat analogi kamar kos studio vs rumah bersekat.',
    },
    {
      id: 'fc-2',
      front: 'Komponen apa saja yang tetap dimiliki bersama oleh sel prokariotik maupun sel eukariotik?',
      back: 'Keduanya sama-sama memiliki membran plasma, sitosol/sitoplasma, materi genetik (DNA), dan ribosom untuk membuat protein.',
      hint: 'Ada 4 komponen dasar semua sel.',
    },
    {
      id: 'fc-3',
      front: 'Mengapa Badan Golgi sering dijuluki "kantor ekspedisi" di dalam sel?',
      back: 'Karena Badan Golgi menerima protein & lipid dari RE, memodifikasi, menyortir, memberi penanda alamat, lalu membungkusnya ke dalam vesikel menuju targetnya.',
    },
    {
      id: 'fc-4',
      front: 'Apa perbedaan tugas RE Kasar dan RE Halus?',
      back: 'RE Kasar ditempeli ribosom untuk sintesis dan pelipatan protein (terutama protein ekspor/membran), sedangkan RE Halus tidak beribosom dan bertugas membuat lipid, metabolisme karbohidrat, serta detoksifikasi racun.',
    },
    {
      id: 'fc-5',
      front: 'Apa temuan penting jurnal biologi sel modern tentang sifat dinamis mitokondria?',
      back: 'Mitokondria tidak statis; mereka terus melakukan fusi (menyatu) dan fisi (membelah) agar produksi ATP tetap efisien dan bagian yang rusak bisa dibersihkan.',
    },
    {
      id: 'fc-6',
      front: 'Sebutkan dua bukti utama teori endosimbiosis untuk mitokondria dan kloroplas!',
      back: 'Keduanya memiliki membran ganda, DNA melingkar sendiri yang terpisah dari nukleus, serta ribosom tipe prokariotik (70S) dan mampu membelah mandiri.',
    },
    {
      id: 'fc-7',
      front: 'Mengapa struktur membran plasma disebut model "mosaik fluida"?',
      back: 'Karena tersusun dari lautan dua lapis fosfolipid yang cair dan selalu bergerak (fluida) dengan beragam protein serta kolesterol tersebar seperti pola mosaik di dalamnya.',
    },
    {
      id: 'fc-8',
      front: 'Apa peran kolesterol di dalam membran sel hewan?',
      back: 'Menjadi penyangga fluiditas membran—mencegah membran menjadi terlalu kaku saat suhu dingin dan mencegahnya terlalu cair saat suhu panas.',
    },
    {
      id: 'fc-9',
      front: 'Apa beda utama transpor pasif dan transpor aktif melintasi membran?',
      back: 'Transpor pasif mengikuti gradien konsentrasi (tinggi ke rendah) tanpa energi ATP, sedangkan transpor aktif melawan gradien konsentrasi (rendah ke tinggi) dan membutuhkan energi ATP.',
    },
    {
      id: 'fc-10',
      front: 'Mengapa sel tumbuhan tidak pecah saat direndam dalam air murni (larutan hipotonik)?',
      back: 'Karena dinding sel yang kaku menahan tekanan air yang masuk, sehingga sel hanya menjadi kencang segar (turgid) dan tidak mengalami lisis seperti sel hewan.',
    },
    {
      id: 'fc-11',
      front: 'Apa fungsi lisosom dan apa bedanya dengan peroksisom?',
      back: 'Lisosom mendaur ulang organel tua dan mencerna bakteri memakai enzim hidrolitik asam; peroksisom mengurai racun/asam lemak dan menetralkan hidrogen peroksida ($H_2O_2$) menjadi air.',
    },
    {
      id: 'fc-12',
      front: 'Sebutkan tiga komponen utama penyusun sitoskeleton beserta fungsi umumnya!',
      back: 'Mikrotubulus (jalur rel vesikel & pembelahan sel), mikrofilamen/aktin (pergerakan & kontraksi sel), serta filamen intermediet (pengokoh bentuk & penahan organel).',
    },
  ],
  quiz: [
    {
      id: 'q-1',
      type: 'mcq',
      question:
        'Sebuah sel diamati di bawah mikroskop elektron: memiliki ribosom dan DNA sirkular, tetapi tidak tampak membran inti maupun mitokondria. Sel tersebut paling tepat digolongkan sebagai...',
      options: [
        'Sel epitel pipi manusia',
        'Sel daun tanaman bayam',
        'Sel bakteri Escherichia coli',
        'Sel jamur ragi Saccharomyces',
      ],
      correctIndex: 2,
      explanation:
        'Bakteri E. coli adalah sel prokariotik sehingga tidak memiliki membran inti ataupun organel bermembran seperti mitokondria, tetapi tetap punya DNA sirkular dan ribosom.',
    },
    {
      id: 'q-2',
      type: 'mcq',
      question:
        'Komponen manakah yang SELALU ada baik pada sel bakteri (prokariotik) maupun sel tubuh manusia (eukariotik)?',
      options: [
        'Nukleus dan badan Golgi',
        'Membran plasma, DNA, dan ribosom',
        'Mitokondria dan retikulum endoplasma',
        'Lisosom dan kloroplas',
      ],
      correctIndex: 1,
      explanation:
        'Semua sel hidup—baik prokariotik maupun eukariotik—wajib memiliki pembatas luar (membran plasma), informasi genetik (DNA), sitosol, dan pembuat protein (ribosom).',
    },
    {
      id: 'q-3',
      type: 'mcq',
      question:
        'Mengapa sel prokariotik bisa merespons perubahan lingkungan dan menggandakan protein lebih cepat dibanding sel eukariotik?',
      options: [
        'Karena DNA tidak terpisah membran inti sehingga transkripsi dan translasi terjadi bersamaan',
        'Karena prokariotik punya ratusan mitokondria berukuran raksasa',
        'Karena prokariotik tidak memerlukan enzim sama sekali',
        'Karena ribosom hanya menempel di dinding sel luar',
      ],
      correctIndex: 0,
      explanation:
        'Tanpa sekat membran inti, ribosom bisa langsung menerjemahkan mRNA bahkan saat penyalinan DNA belum selesai.',
    },
    {
      id: 'q-4',
      type: 'mcq',
      question:
        'Jika sebuah sel pankreas memproduksi hormon insulin (protein) untuk disekresikan ke darah, urutan jalur organel yang tepat adalah...',
      options: [
        'Mitokondria → RE Halus → Lisosom → Membran Plasma',
        'Ribosom di RE Kasar → Vesikel → Badan Golgi → Vesikel → Membran Plasma',
        'Badan Golgi → Ribosom → RE Kasar → Vakuola',
        'Nukleus → Sentriol → Peroksisom → Dinding Sel',
      ],
      correctIndex: 1,
      explanation:
        'Protein ekspor dirakit di ribosom RE Kasar, diangkut vesikel menuju Badan Golgi untuk dimodifikasi dan diberi penanda, lalu dilepas ke luar sel lewat membran plasma.',
    },
    {
      id: 'q-5',
      type: 'mcq',
      question:
        'Seorang pasien mengonsumsi obat penenang jangka panjang. Pada sel hatinya, organel manakah yang paling banyak berkembang untuk membantu detoksifikasi obat tersebut?',
      options: [
        'Retikulum Endoplasma Halus',
        'Kloroplas',
        'Vakuola kontraktil',
        'Sentrosom',
      ],
      correctIndex: 0,
      explanation:
        'Sel hati kaya akan RE Halus karena memiliki enzim khusus yang mampu mengubah senyawa obat dan racun menjadi lebih larut air agar mudah dibuang tubuh.',
    },
    {
      id: 'q-6',
      type: 'mcq',
      question:
        'Mengapa Retikulum Endoplasma Kasar tampak berbintik-bintik di bawah mikroskop elektron?',
      options: [
        'Karena berisi kristal garam mineral',
        'Karena permukaannya ditempeli banyak ribosom',
        'Karena dipenuhi gelembung udara oksigen',
        'Karena tersusun dari dinding selulosa',
      ],
      correctIndex: 1,
      explanation:
        'Ribosom yang menempel di sisi luar membran RE memberi tampilan kasar/berbintik dan bertugas menyintesis protein yang masuk langsung ke lumen RE.',
    },
    {
      id: 'q-7',
      type: 'mcq',
      question:
        'Apa fungsi utama dari modifikasi kimiawi (seperti penambahan gugus gula) pada protein di dalam Badan Golgi?',
      options: [
        'Agar protein langsung hancur sebelum keluar sel',
        'Sebagai label alamat supaya vesikel tahu harus mengirim protein tersebut ke tujuan yang tepat',
        'Untuk mengubah protein menjadi DNA cadangan',
        'Untuk menghasilkan energi ATP pengganti mitokondria',
      ],
      correctIndex: 1,
      explanation:
        'Penanda gugus karbohidrat atau fosfat yang ditambahkan di Badan Golgi berfungsi seperti kode pos agar protein tidak salah kirim.',
    },
    {
      id: 'q-8',
      type: 'mcq',
      question:
        'Menurut riset jurnal biologi sel modern (Nature Reviews), mengapa mitokondria melakukan proses fusi (menyatu)?',
      options: [
        'Untuk saling berbagi komponen sehat dan mempertahankan produksi ATP tetap optimal saat beban sel tinggi',
        'Untuk menghentikan seluruh aktivitas respirasi seluler selamanya',
        'Agar sel berubah menjadi bakteri prokariotik',
        'Supaya sel tidak lagi memerlukan oksigen',
      ],
      correctIndex: 0,
      explanation:
        'Fusi memungkinkan mitokondria saling melengkapi protein dan DNA yang sehat, sedangkan fisi membantu memisahkan bagian rusak agar bisa didaur ulang.',
    },
    {
      id: 'q-9',
      type: 'mcq',
      question:
        'Mengapa membran dalam mitokondria (krista) berbentuk berlekuk-lekuk dan berlipat rapat?',
      options: [
        'Untuk memperluas area permukaan bagi rantai transpor elektron dan enzim pembuat ATP',
        'Untuk memperkecil volume oksigen yang masuk',
        'Agar protein dari nukleus tidak bisa lewat',
        'Sebagai tempat penyimpanan pati cadangan',
      ],
      correctIndex: 0,
      explanation:
        'Semakin luas lipatan krista, semakin banyak kompleks protein ATP sintase yang bisa dipasang sehingga produksi energi ATP jauh lebih tinggi.',
    },
    {
      id: 'q-10',
      type: 'mcq',
      question:
        'Manakah yang merupakan bukti kuat bahwa kloroplas dulunya berasal dari bakteri fotosintetik bebas (teori endosimbiosis)?',
      options: [
        'Kloroplas selalu terhubung langsung ke dinding sel luar',
        'Kloroplas memiliki membran ganda, DNA melingkar sendiri, dan ribosom mirip bakteri',
        'Kloroplas tidak pernah membelah di dalam sel tumbuhan',
        'Kloroplas hanya berisi enzim hidrolitik asam',
      ],
      correctIndex: 1,
      explanation:
        'Keberadaan DNA sirkular sendiri, ribosom 70S mirip prokariotik, serta membran ganda mendukung sejarah simbiosis bakteri fotosintetik purba.',
    },
    {
      id: 'q-11',
      type: 'mcq',
      question:
        'Sel otot jantung dan otot betis pelari maraton memiliki jumlah mitokondria sangat melimpah dibanding sel tulang rawan. Hal ini sesuai prinsip...',
      options: [
        'Struktur sel selalu beradaptasi mengikuti kebutuhan fungsi dan energinya',
        'Semua sel dewasa berhenti memproduksi ATP',
        'Sel otot tidak memiliki nukleus',
        'Mitokondria hanya bisa tumbuh di jaringan kulit',
      ],
      correctIndex: 0,
      explanation:
        'Sel yang bekerja terus-menerus membutuhkan pasokan ATP sangat tinggi, sehingga jumlah mitokondria di dalamnya otomatis jauh lebih banyak.',
    },
    {
      id: 'q-12',
      type: 'mcq',
      question:
        'Mengapa ekor asam lemak fosfolipid selalu menghadap ke bagian tengah membran plasma yang saling berhadapan?',
      options: [
        'Karena bersifat hidrofobik (menjauhi air) yang ada di luar dan dalam sel',
        'Karena bermuatan listrik positif super kuat',
        'Supaya sel bisa berfotosintesis lebih cepat',
        'Karena ekor tersebut mengandung cadangan glukosa',
      ],
      correctIndex: 0,
      explanation:
        'Lingkungan di luar maupun di dalam sel penuh dengan air. Ekor nonpolar yang takut air otomatis berlindung di tengah, sementara kepala yang suka air menghadap cairan.',
    },
    {
      id: 'q-13',
      type: 'mcq',
      question:
        'Dalam model mosaik fluida membran sel hewan, apa fungsi molekul kolesterol di antara ekor fosfolipid?',
      options: [
        'Menghentikan seluruh aliran oksigen masuk ke sel',
        'Menjaga kestabilan kelenturan membran agar tidak terlalu kaku saat dingin dan tidak terlalu cair saat panas',
        'Mengubah sel hewan menjadi mampu berfotosintesis',
        'Menguraikan sampah protein di dalam lisosom',
      ],
      correctIndex: 1,
      explanation:
        'Kolesterol bertindak sebagai penyangga suhu (fluidity buffer) di membran sel hewan supaya tetap elastis namun kuat.',
    },
    {
      id: 'q-14',
      type: 'mcq',
      question:
        'Seperti diulas majalah sains tentang komunikasi sel, bagaimana hormon peptida berukuran besar memberi instruksi ke dalam sel tanpa menembus membran fosfolipid?',
      options: [
        'Menghancurkan membran plasma terlebih dahulu',
        'Mengikat protein reseptor di permukaan membran yang lalu meneruskan sinyal ke dalam sel',
        'Mengubah dirinya menjadi gas oksigen',
        'Masuk lewat dinding sel selulosa',
      ],
      correctIndex: 1,
      explanation:
        'Protein reseptor di permukaan membran bertindak seperti antena: cukup menerima ikatan sinyal di luar untuk memicu reaksi berantai di dalam sel.',
    },
    {
      id: 'q-15',
      type: 'mcq',
      question:
        'Molekul manakah yang paling mudah menembus langsung lapisan ganda fosfolipid tanpa memerlukan protein saluran?',
      options: [
        'Ion natrium ($Na^+$)',
        'Molekul kecil nonpolar seperti oksigen ($O_2$)',
        'Molekul glukosa berukuran besar',
        'Protein antibodi raksasa',
      ],
      correctIndex: 1,
      explanation:
        'Bagian tengah membran bersifat nonpolar (hidrofobik), sehingga molekul kecil yang juga nonpolar seperti $O_2$ dan $CO_2$ bisa langsung melewatinya.',
    },
    {
      id: 'q-16',
      type: 'mcq',
      question:
        'Perbedaan utama antara difusi terfasilitasi dan transpor aktif adalah...',
      options: [
        'Difusi terfasilitasi tidak butuh energi ATP karena mengikuti gradien konsentrasi, sedangkan transpor aktif butuh ATP',
        'Difusi terfasilitasi tidak menggunakan protein membran sama sekali',
        'Transpor aktif selalu mengalir dari konsentrasi tinggi ke rendah',
        'Keduanya hanya terjadi pada sel mati',
      ],
      correctIndex: 0,
      explanation:
        'Meskipun sama-sama memakai protein membran, difusi terfasilitasi mengalir menuruni gradien secara pasif, sementara transpor aktif memompa zat melawan gradien memakai ATP.',
    },
    {
      id: 'q-17',
      type: 'mcq',
      question:
        'Apa yang terjadi jika sel darah merah manusia direndam ke dalam air suling murni (larutan hipotonik)?',
      options: [
        'Sel mengerut kering karena air keluar',
        'Air masuk deras secara osmosis hingga sel membengkak dan pecah (lisis)',
        'Sel membentuk dinding selulosa baru dalam sekejap',
        'Tidak ada perpindahan air sama sekali',
      ],
      correctIndex: 1,
      explanation:
        'Air bergerak dari konsentrasi air tinggi (luar) ke dalam sel yang lebih pekat. Karena sel hewan tidak punya dinding sel kaku, sel darah merah akan pecah.',
    },
    {
      id: 'q-18',
      type: 'mcq',
      question:
        'Mengapa tanaman layu kembali segar tegak setelah disiram air secukupnya?',
      options: [
        'Karena vakuola sentral terisi air dan mendorong membran menekan dinding sel (tekanan turgor)',
        'Karena ribosom langsung berubah menjadi tulang kayu',
        'Karena kloroplas memompa gas nitrogen keluar dari daun',
        'Karena nukleus mengembang mengisi seluruh sel',
      ],
      correctIndex: 0,
      explanation:
        'Pada kondisi hipotonik yang sehat, air mengisi vakuola sentral tumbuhan dan menciptakan tekanan turgor yang membuat jaringan daun & batang berdiri kokoh.',
    },
    {
      id: 'q-19',
      type: 'mcq',
      question:
        'Organel manakah yang bertugas menjadi pusat daur ulang dengan enzim asam untuk mengurai bakteri maupun bagian sel tua yang rusak?',
      options: ['Lisosom', 'Ribosom', 'Nukleolus', 'Sentriol'],
      correctIndex: 0,
      explanation:
        'Lisosom mengandung enzim hidrolitik asam yang aman tersimpan di dalam membrannya untuk menghancurkan organel rusak (autofagi) atau patogen.',
    },
    {
      id: 'q-20',
      type: 'mcq',
      question:
        'Mengapa enzim pencerna di dalam lisosom tidak ikut menghancurkan seluruh sitoplasma jika sedikit membran lisosom bocor?',
      options: [
        'Karena enzim lisosom aktif pada pH asam, sedangkan sitoplasma ber-pH netral sehingga aktivitas enzimnya melemah',
        'Karena sitoplasma membungkus seluruh enzim dengan plastik khusus',
        'Karena enzim lisosom hanya bekerja di luar tubuh',
        'Karena sitoplasma tidak mengandung protein apa pun',
      ],
      correctIndex: 0,
      explanation:
        'Perbedaan pH (lisosom ~pH 5 vs sitosol ~pH 7,2) menjadi sistem pengaman alami sel agar kebocoran kecil tidak langsung merusak seluruh sel.',
    },
    {
      id: 'q-21',
      type: 'mcq',
      question:
        'Senyawa hidrogen peroksida ($H_2O_2$) merupakan produk sampingan beracun dari metabolisme sel. Organel manakah yang langsung mengubahnya menjadi air dan oksigen aman?',
      options: ['Peroksisom', 'Badan Golgi', 'Nukleus', 'Vakuola sentral'],
      correctIndex: 0,
      explanation:
        'Peroksisom mengandung enzim katalase yang cepat mengurai $H_2O_2$ berbahaya menjadi $H_2O$ dan $O_2$.',
    },
    {
      id: 'q-22',
      type: 'mcq',
      question:
        'Bagian sitoskeleton manakah yang bertindak sebagai "rel kereta api" bagi protein motorik untuk mengangkut vesikel dari RE ke membran plasma?',
      options: [
        'Mikrotubulus',
        'Dinding sel sekunder',
        'Fosfolipid ekor',
        'Klorofil',
      ],
      correctIndex: 0,
      explanation:
        'Mikrotubulus membentuk lintasan panjang di sitoplasma yang ditapaki protein motorik (seperti kinesin dan dinein) saat membawa muatan vesikel.',
    },
    {
      id: 'q-23',
      type: 'mcq',
      question:
        'Kombinasi struktur manakah yang umumnya ditemukan di sel tumbuhan, tetapi TIDAK dimiliki oleh sel hewan?',
      options: [
        'Mitokondria, ribosom, dan nukleus',
        'Dinding sel selulosa, kloroplas, dan vakuola sentral besar',
        'Membran plasma, lisosom, dan sentriol',
        'RE Kasar, Badan Golgi, dan peroksisom',
      ],
      correctIndex: 1,
      explanation:
        'Dinding sel selulosa, kloroplas, dan vakuola sentral besar merupakan ciri khas sel tumbuhan (sementara sentriol & lisosom khas pada sel hewan).',
    },
    {
      id: 'q-24',
      type: 'mcq',
      question:
        'Ketika sebuah sel darah putih menelan bakteri utuh dengan cara membungkusnya memakai lipatan membran plasma, proses ini dinamakan...',
      options: ['Fagositosis (endositosis)', 'Eksositosis', 'Osmosis pasif', 'Plasmolisis'],
      correctIndex: 0,
      explanation:
        'Fagositosis ("makan sel") adalah bentuk endositosis di mana sel menjulurkan membran untuk menelan partikel besar atau bakteri ke dalam vakuola.',
    },
    {
      id: 'q-25',
      type: 'mcq',
      question:
        'Di bagian dalam nukleus terdapat titik gelap bernama nukleolus. Apa peran utama nukleolus?',
      options: [
        'Merakit subunit ribosom (rRNA dan protein ribosom)',
        'Memompa ion natrium keluar dari inti sel',
        'Melakukan fotosintesis cadangan saat malam hari',
        'Menghancurkan seluruh DNA setelah pembelahan sel',
      ],
      correctIndex: 0,
      explanation:
        'Nukleolus adalah "pabrik pembuat ribosom" di dalam inti sel sebelum subunit ribosom keluar ke sitoplasma untuk mulai merakit protein.',
    },
  ],
};
