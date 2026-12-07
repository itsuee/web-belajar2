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
  workedExamples: [
    {
      id: 'we-bio-1',
      tier: 'Level Dasar',
      title: 'Mengapa Sel Kecil Lebih Efisien? (Rasio Luas Permukaan vs Volume)',
      problem:
        'Bandingkan efisiensi pertukaran zat antara sel kubus kecil bersisi $s_1 = 2\\ \\mu\\text{m}$ dan sel kubus besar bersisi $s_2 = 6\\ \\mu\\text{m}$ melalui rasio luas permukaan terhadap volume ($\\text{LP}/V$)!',
      givenAndAsked: {
        given: [
          'Bentuk model sel: kubus',
          'Panjang sisi sel kecil: $s_1 = 2\\ \\mu\\text{m}$',
          'Panjang sisi sel besar: $s_2 = 6\\ \\mu\\text{m}$',
        ],
        asked:
          'Berapa nilai rasio luas permukaan per volume ($\\text{LP}/V$) masing-masing sel dan mana yang lebih cepat menukar nutrisi?',
      },
      formulaConcept: {
        formulaLatex:
          '$$\\text{LP} = 6s^2 \\qquad V = s^3 \\qquad \\frac{\\text{LP}}{V} = \\frac{6}{s}$$',
        symbolMeanings:
          '$s$ = panjang sisi sel, $\\text{LP}$ = luas seluruh membran luar tempat keluar-masuk zat, $V$ = volume sitoplasma yang harus diberi makan.',
      },
      steps: [
        {
          stepNumber: 1,
          expression: '$$\\frac{\\text{LP}_1}{V_1} = \\frac{6(2)^2}{2^3} = \\frac{24}{8} = 3\\ \\mu\\text{m}^{-1}$$',
          why: 'Kita hitung luas membran dibanding volume sel kecil. Setiap $1\\ \\mu\\text{m}^3$ isi sel kecil dilayani oleh $3\\ \\mu\\text{m}^2$ pintu membran.',
        },
        {
          stepNumber: 2,
          expression: '$$\\frac{\\text{LP}_2}{V_2} = \\frac{6(6)^2}{6^3} = \\frac{216}{216} = 1\\ \\mu\\text{m}^{-1}$$',
          why: 'Ketika sisi sel membesar 3 kali lipat, volume tumbuh jauh lebih cepat ($6^3 = 216$) daripada luas membrannya ($6 \\times 36 = 216$).',
        },
      ],
      finalAnswer:
        'Sel kecil memiliki rasio $\\frac{\\text{LP}}{V} = 3\\ \\mu\\text{m}^{-1}$ (3 kali lebih efisien menukar nutrisi & oksigen dibanding sel besar $1\\ \\mu\\text{m}^{-1}$).',
    },
  ],
  examPrediction: {
    kisiKisi: [
      {
        id: 'kisi-bio-1',
        subTopic: 'Alur Ekspor Protein Sistem Endomembran',
        priority: 'Wajib Keluar',
        reason:
          'Hampir selalu keluar dalam bentuk soal urutan organel dari penyalinan mRNA di nukleus hingga eksositosis lewat Badan Golgi.',
      },
      {
        id: 'kisi-bio-2',
        subTopic: 'Osmosis Sel Hewan vs Sel Tumbuhan (Lisis & Turgor)',
        priority: 'Sering Jadi Jebakan',
        reason:
          'Banyak siswa tertukar akibat larutan hipotonik dan hipertonik antara sel darah merah (tanpa dinding sel) dan sel tumbuhan.',
      },
      {
        id: 'kisi-bio-3',
        subTopic: 'Perbedaan Mutlak Prokariotik vs Eukariotik & Teori Endosimbiosis',
        priority: 'Konsep Kunci',
        reason:
          'Sering menguji jebakan bahwa bakteri tetap punya ribosom dan DNA meski tidak punya nukleus bermembran.',
      },
      {
        id: 'kisi-bio-4',
        subTopic: 'Transpor Pasif vs Pompa Aktif (ATP) & Peran Kolesterol Membran',
        priority: 'Wajib Keluar',
        reason:
          'Menguji kemampuan membedakan arah gradien konsentrasi dan alasan kenapa kolesterol menjaga fluiditas di suhu ekstrem.',
      },
    ],
    commonTraps: [
      {
        id: 'trap-bio-1',
        trapTitle: 'Mengira sel prokariotik tidak punya DNA atau ribosom',
        twistPattern:
          'Soal berbunyi "Prokariotik tidak punya inti sel, maka ia tidak memiliki materi genetik/ribosom".',
        howToAvoid:
          'Ingat 4 modal wajib semua sel: membran plasma, sitosol, DNA (di nukleoid), dan ribosom. Yang tidak ada hanya MEMBRAN intinya.',
      },
      {
        id: 'trap-bio-2',
        trapTitle: 'Tertukar arah air saat osmosis di larutan hipotonik vs hipertonik',
        twistPattern:
          'Soal menanyakan arah gerakan molekul ZAT TERLARUT atau AIR—keduanya berlawanan fokus.',
        howToAvoid:
          'Air selalu tertarik menuju bagian yang lebih PEKAT (lebih banyak garam/gula), ibarat air selalu mengejar sirup yang lebih kental.',
      },
      {
        id: 'trap-bio-3',
        trapTitle: 'Menukar fungsi RE Kasar dan RE Halus',
        twistPattern:
          'Soal menanyakan organel sel hati yang mendetoksifikasi obat, lalu memberi opsi RE Kasar sebagai pengecoh.',
        howToAvoid:
          'RE Kasar punya bintik ribosom untuk PROTEIN; RE Halus licin untuk LEMAK & DETOKS racun.',
      },
    ],
    predictedQuestions: [
      {
        id: 'pred-bio-1',
        kind: 'Konsep',
        difficulty: 'Level Ujian',
        question:
          'Jika sebuah sel diberi zat penghambat kerja Badan Golgi secara total, dampak apa yang pertama kali terjadi pada hormon protein yang baru dirakit di RE Kasar?',
        steps: [
          'Protein tetap bisa disintesis oleh ribosom dan dilipat di dalam RE Kasar karena proses hulu belum terhenti.',
          'Saat tiba di Badan Golgi, protein gagal disortir, tidak ditempeli penanda glikoprotein (kode pos), dan tidak dikemas menjadi vesikel sekresi.',
          'Akibatnya protein menumpuk di sekitar RE/Golgi dan gagal disekresikan keluar sel.',
        ],
        finalAnswer:
          'Protein tetap dibuat di RE Kasar, tetapi gagal dimodifikasi, disortir, dan dikirim keluar sel lewat vesikel sekresi.',
        coreTip: 'Ingat peran Badan Golgi sebagai kantor sortir & label alamat sebelum pengiriman.',
      },
      {
        id: 'pred-bio-2',
        kind: 'Konsep',
        difficulty: 'Level Dasar',
        question:
          'Mengapa sel akar tumbuhan tetap kokoh dan tidak pecah saat menyerap banyak air tanah yang encer (hipotonik)?',
        steps: [
          'Air masuk lewat osmosis menuju vakuola sentral yang lebih pekat.',
          'Vakuola membesar menekan membran plasma ke arah dinding sel selulosa yang kaku.',
          'Dinding sel memberi gaya lawan (tekanan dinding) sehingga tercapai kondisi turgid tanpa lisis.',
        ],
        finalAnswer: 'Dinding sel selulosa menahan pengembangan vakuola sehingga sel berada dalam kondisi turgid.',
        coreTip: 'Hewan = lisis (pecah), Tumbuhan = turgid (kencang segar).',
      },
      {
        id: 'pred-bio-3',
        kind: 'Hitungan',
        difficulty: 'Level Ujian',
        question:
          'Sebuah sel berbentuk kubus membelah dari sisi $s = 4\\ \\mu\\text{m}$ menjadi sel anak bersisi $s = 2\\ \\mu\\text{m}$. Berapa kali lipat kenaikan rasio $\\text{LP}/V$-nya?',
        steps: [
          'Untuk kubus, $\\frac{\\text{LP}}{V} = \\frac{6s^2}{s^3} = \\frac{6}{s}$.',
          'Saat $s = 4\\ \\mu\\text{m}$: rasio $= \\frac{6}{4} = 1,5\\ \\mu\\text{m}^{-1}$. Saat $s = 2\\ \\mu\\text{m}$: rasio $= \\frac{6}{2} = 3\\ \\mu\\text{m}^{-1}$.',
        ],
        finalAnswer: 'Rasio $\\text{LP}/V$ naik 2 kali lipat (dari $1,5\\ \\mu\\text{m}^{-1}$ menjadi $3\\ \\mu\\text{m}^{-1}$).',
        coreTip: 'Semakin kecil ukuran sel, semakin besar rasio permukaan terhadap volumenya.',
      },
      {
        id: 'pred-bio-4',
        kind: 'Konsep',
        difficulty: 'Level Ujian',
        question:
          'Sebutkan 3 bukti yang menjelaskan mengapa mitokondria dan kloroplas diyakini berasal dari bakteri purba!',
        steps: [
          'Keduanya memiliki membran ganda (lapis luar dari sel inang, lapis dalam dari membran bakteri purba).',
          'Keduanya menyimpan DNA melingkar sendiri dan ribosom tipe 70S mirip prokariotik.',
          'Keduanya mampu menggandakan diri secara mandiri di dalam sitoplasma.',
        ],
        finalAnswer: 'Membran ganda, DNA sirkular mandiri, serta ribosom 70S mirip bakteri.',
        coreTip: 'Kata kunci ujian: Teori Endosimbiosis (Lynn Margulis).',
      },
      {
        id: 'pred-bio-5',
        kind: 'Konsep',
        difficulty: 'Level Dasar',
        question:
          'Ion kalium ($K^+$) dipompa masuk ke dalam sel saraf meski kadar $K^+$ di dalam sel sudah jauh lebih tinggi. Jenis transpor apa ini dan apakah perlu ATP?',
        steps: [
          'Bergerak dari konsentrasi rendah ke konsentrasi tinggi artinya melawan gradien konsentrasi.',
          'Setiap perpindahan yang melawan gradien dikategorikan sebagai transpor aktif dan wajib menggunakan ATP.',
        ],
        finalAnswer: 'Transpor aktif melalui pompa ion $Na^+/K^+$ dan WAJIB memakai ATP.',
        coreTip: 'Melawan arus = kerja keras = butuh energi ATP.',
      },
    ],
  },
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

export const SAMPLE_STEM_PHYSICS_PACKAGE: StudyPackage = {
  topic: 'Fisika Dasar: Hukum Newton & Gaya Gesek',
  focus: 'Pemahaman intuitif, diagram gaya bebas, & langkah hitungan ujian',
  title: 'Hukum Newton & Gaya Gesek: Dari Logika Gerak ke Hitungan Tepat',
  subjectContext:
    'Fisika Mekanika · Rujukan Halliday-Resnick, Giancoli, & Jurnal Pendidikan Fisika',
  introWarm:
    'Kalau dengar Hukum Newton dan gaya gesek, nggak perlu langsung terbayang rumus yang menumpuk ya. Kuncinya cuma satu: membayangkan ke arah mana benda ingin bergerak dan siapa saja yang mendorong atau menahannya.',
  overview: {
    bigPicture:
      'Bab ini menjelaskan hubungan antara gaya yang bekerja pada sebuah benda dan perubahan geraknya: kapan benda tetap diam atau melaju konstan ($\\Sigma F = 0$), kapan benda mengalami percepatan ($\\Sigma F = m \\cdot a$), serta bagaimana gaya gesek statis dan kinetis bekerja menahan permukaan yang saling bersentuhan.',
    learningGoals: [
      'Menggambar diagram benda bebas (Free Body Diagram) untuk mengurai gaya berat, gaya normal, gaya tarik, dan gaya gesek.',
      'Membedakan batas gaya gesek statis maksimum ($f_{s,\\text{maks}} = \\mu_s N$) dengan gaya gesek kinetis ($f_k = \\mu_k N$).',
      'Menyelesaikan soal bidang datar maupun bidang miring tanpa salah memasukkan $\\sin\\theta$ dan $\\cos\\theta$.',
    ],
    prerequisiteHint:
      'Ingat bahwa gaya normal ($N$) selalu tegak lurus permukaan kontak, sedangkan gaya berat ($w = m g$) selalu mengarah tegak lurus ke pusat bumi.',
  },
  studyNotes: [
    {
      id: 'phys-note-1',
      label: 'Tiga Hukum Newton dalam Satu Napas',
      content:
        'Hukum I Newton ($\\Sigma F = 0$) berlaku saat benda diam atau bergerak lurus beraturan (GLB). Hukum II ($\\Sigma F = m a$) berlaku saat ada percepatan. Hukum III ($F_{\\text{aksi}} = -F_{\\text{reaksi}}$) selalu bekerja pada DUA benda berbeda.',
      highlight: 'Jika kecepatan konstan, berarti percepatan a = 0 dan total gaya ΣF pasti nol!',
    },
    {
      id: 'phys-note-2',
      label: 'Rahasia Gaya Gesek Statis vs Kinetis',
      content:
        'Selama benda masih DIAM, besar gaya gesek statis ($f_s$) sama persis dengan gaya dorongnya (maksimal sebesar $\\mu_s N$). Begitu benda mulai meluncur, pakailah gaya gesek kinetis ($f_k = \\mu_k N$) yang nilainya konstan.',
      highlight: 'Selalu cek dulu: apakah gaya dorong F sanggup mengalahkan f_s maks sebelum menghitung percepatan a!',
    },
    {
      id: 'phys-note-3',
      label: 'Aturan Emas Bidang Miring',
      content:
        'Pada bidang miring bersudut $\\theta$, uraikan gaya berat $w = mg$ menjadi dua komponen: $mg\\sin\\theta$ yang meluncurkan benda sejajar bidang miring, dan $mg\\cos\\theta$ yang menekan bidang sehingga dilawan oleh gaya normal $N$.',
      highlight: 'Cara cepat ingat: "SIn" = SImpan meluncur sejajar miring (w sin θ); "COs" = menekan ke permukaan bidang.',
    },
  ],
  mindmap: {
    centerLabel: 'Hukum Newton & Gesekan',
    centerSummary:
      'Semua gerak benda dijelaskan oleh resultan gaya yang bekerja, massa kelembaman benda, dan interaksi gesekan pada permukaan kontak.',
    branches: [
      {
        id: 'phys-b1',
        title: 'Hukum I (Inersia)',
        relationLabel: 'kelembaman',
        summary: 'Benda mempertahankan keadaan diam atau GLB selama resultan gaya $\\Sigma F = 0$.',
        subNodes: [
          {
            id: 'phys-s1-1',
            label: 'Diam & GLB',
            detail: 'Kecepatan konstan berarti $a = 0$ meskipun ada banyak gaya yang bekerja saling meniadakan.',
          },
          {
            id: 'phys-s1-2',
            label: 'Massa = Inersia',
            detail: 'Makin besar massa benda, makin sulit ia diubah keadaan geraknya.',
          },
        ],
      },
      {
        id: 'phys-b2',
        title: 'Hukum II (Percepatan)',
        relationLabel: 'dinamika gerak',
        summary: 'Resultan gaya tidak nol memicu percepatan sebanding gaya dan berbanding terbalik massa.',
        subNodes: [
          {
            id: 'phys-s2-1',
            label: 'Rumus ΣF = m·a',
            detail: 'Arah percepatan $a$ selalu searah dengan resultan gaya total $\\Sigma F$.',
          },
          {
            id: 'phys-s2-2',
            label: 'Urai Sumbu X & Y',
            detail: 'Pisahkan gaya yang sejajar arah gerak dari gaya yang tegak lurus lintasan.',
          },
        ],
      },
      {
        id: 'phys-b3',
        title: 'Hukum III (Aksi-Reaksi)',
        relationLabel: 'pasangan gaya',
        summary: 'Setiap gaya interaksi muncul berpasangan, sama besar, berlawanan arah, pada dua benda berbeda.',
        subNodes: [
          {
            id: 'phys-s3-1',
            label: 'Dua Benda Terpisah',
            detail: 'Aksi-reaksi tidak pernah saling meniadakan pada satu benda karena bekerja pada objek berbeda.',
          },
          {
            id: 'phys-s3-2',
            label: 'Contoh Dorong Dinding',
            detail: 'Tangan mendorong dinding ke kanan, dinding mendorong tangan ke kiri sama besar.',
          },
        ],
      },
      {
        id: 'phys-b4',
        title: 'Gaya Gesek Permukaan',
        relationLabel: 'hambatan kontak',
        summary: 'Muncul sejajar permukaan bidang berlawanan arah kecenderungan gerak relatif.',
        subNodes: [
          {
            id: 'phys-s4-1',
            label: 'Gesek Statis (f_s)',
            detail: 'Menahan benda tetap diam hingga batas maksimum $f_{s,\\text{maks}} = \\mu_s N$.',
          },
          {
            id: 'phys-s4-2',
            label: 'Gesek Kinetis (f_k)',
            detail: 'Bekerja konstan saat benda sudah meluncur dengan nilai $f_k = \\mu_k N < f_{s,\\text{maks}}$.',
          },
        ],
      },
    ],
  },
  references: [
    {
      id: 'phys-ref-1',
      sourceType: 'Buku',
      title: 'Fundamentals of Physics (Bab 5 & 6: Force and Motion)',
      authorOrPublisher: 'Halliday, Resnick, & Walker · Wiley',
      insight:
        'Menekankan pentingnya menggambar diagram benda bebas (Free Body Diagram) sebelum menulis persamaan $\\Sigma F = m a$ agar tanda gaya tidak tertukar.',
    },
    {
      id: 'phys-ref-2',
      sourceType: 'Jurnal',
      title: 'Overcoming Student Misconceptions in Static Friction and Normal Force',
      authorOrPublisher: 'American Journal of Physics / Jurnal Pendidikan Fisika',
      insight:
        'Menemukan bahwa kesalahan paling umum adalah langsung memasukkan nilai $f_{s,\\text{maks}} = \\mu_s N$ padahal benda masih diam dengan gaya dorong lebih kecil.',
    },
    {
      id: 'phys-ref-3',
      sourceType: 'Majalah',
      title: 'The Invisible Grip: How Friction Keeps Trains, Shoes, and Tires Moving',
      authorOrPublisher: 'Scientific American · Mekanika Sehari-hari',
      insight:
        'Menjelaskan mengapa gesekan statis justru membantu kita melangkah maju dan mengerem tanpa selip.',
    },
  ],
  concreteExamples: [
    {
      id: 'phys-ex-1',
      title: 'Mendorong Lemari Berat di Lantai Keramik',
      scenario:
        'Awalnya saat kamu mendorong pelan lemari kayu, lemari belum bergeser sama sekali karena gaya gesek statis mengimbangi doronganmu. Begitu doronganmu melewati batas gesek statis dan lemari mulai meluncur, rasanya tiba-tiba lebih ringan!',
      connection:
        'Itu bukti nyata $\\mu_k < \\mu_s$: gaya yang dibutuhkan untuk mempertahankan benda tetap meluncur lebih kecil daripada untuk memulai geraknya.',
    },
    {
      id: 'phys-ex-2',
      title: 'Kopi di Dashboard Mobil Saat Direm Mendadak',
      scenario:
        'Saat mobil melaju 60 km/jam lalu tiba-tiba direm, badan kita dan gelas di meja terdorong ke depan seakan ada yang mendorong.',
      connection:
        'Bukan ada gaya misterius ke depan—tubuh kita hanya mematuhi Hukum I Newton (inersia) yang ingin mempertahankan kecepatan awalnya.',
    },
  ],
  visualAnimation: {
    title: 'Simulasi Gaya Tarik vs Gaya Gesek pada Balok',
    subtitle: 'Lihat transisi dari kondisi diam (statis), tepat akan bergerak, hingga meluncur dengan percepatan.',
    sceneKind: 'balance_scale',
    nodes: [
      { id: 'berat', label: 'Gaya Berat (mg)', role: 'Menekan permukaan ke bawah' },
      { id: 'normal', label: 'Gaya Normal (N)', role: 'Menopang tegak lurus bidang' },
      { id: 'tarik', label: 'Gaya Tarik (F)', role: 'Menarik balok ke arah gerak' },
      { id: 'gesek', label: 'Gaya Gesek (f)', role: 'Menahan sejajar permukaan' },
    ],
    steps: [
      {
        id: 'pstep-1',
        title: '1. Keseimbangan Vertikal',
        caption: 'Pada bidang datar tanpa gaya miring, gaya normal N menyeimbangkan berat mg.',
        activeNodeIds: ['berat', 'normal'],
        flowLabel: 'N = m · g',
      },
      {
        id: 'pstep-2',
        title: '2. Fase Diam (Gesek Statis)',
        caption: 'Jika gaya tarik F masih lebih kecil dari f_s maks, balok diam dan f_s = F.',
        activeNodeIds: ['tarik', 'gesek'],
        flowLabel: 'F <= μ_s · N → a = 0',
      },
      {
        id: 'pstep-3',
        title: '3. Fase Meluncur (Hukum II)',
        caption: 'Saat F melampaui f_s maks, benda melaju memakai gesek kinetis f_k = μ_k · N.',
        activeNodeIds: ['tarik', 'gesek', 'normal'],
        flowLabel: 'a = (F - f_k) / m',
      },
    ],
    videoSearchQuery: 'animasi hukum newton dan gaya gesek fisika dasar bahasa indonesia',
    videoTitleHint: 'Visualisasi Diagram Gaya Bebas, Hukum Newton I-III, & Gaya Gesek',
  },
  visualAnalogy: {
    title: 'Analogi Tarik Tambang & Sepatu di Lantai Licin',
    everydayScene: 'Membandingkan gaya tarik dan gaya gesek seperti adu kuat dua tim di lantai yang tingkat kekasarannya bisa berubah.',
    caption: 'Bayangkan setiap komponen rumus punya tugas fisik yang jelas di lantai.',
    callouts: [
      {
        id: 'pcal-1',
        everydayPart: 'Tekanan Kaki ke Lantai',
        textbookConcept: 'Gaya Normal (N)',
        meaning: 'Makin berat tekanan ke lantai, makin kuat pula cengkeraman gesekan yang bisa muncul.',
      },
      {
        id: 'pcal-2',
        everydayPart: 'Lem Kering Awal Sebelum Geser',
        textbookConcept: 'Gesek Statis Maks (μ_s · N)',
        meaning: 'Batas minimal tenaga dorong yang harus ditembus supaya barang benar-benar mulai bergerak.',
      },
      {
        id: 'pcal-3',
        everydayPart: 'Selisih Kekuatan Dua Tim',
        textbookConcept: 'Resultan Gaya (ΣF = m · a)',
        meaning: 'Hanya sisa gaya setelah dikurangi hambatan geseklah yang benar-benar mempercepat benda.',
      },
    ],
  },
  sections: [
    {
      id: 'psec-1',
      heading: '1. Hukum I, II, dan III Newton sebagai Bahasa Gerak',
      paragraphs: [
        'Banyak orang mengira benda yang bergerak pasti selalu didorong gaya ke depan. Padahal menurut Hukum I Newton (inersia), benda yang bergerak lurus dengan kecepatan tetap justru memiliki resultan gaya total sama dengan nol ($\\Sigma F = 0$). Gaya hanya dibutuhkan untuk MENGUBAH gerak—entah mempercepat, memperlambat, atau membelokkan arahnya.',
        'Perubahan gerak itu diukur secara kuantitatif oleh Hukum II Newton: $\\Sigma F = m \\cdot a$. Artinya percepatan $a$ tumbuh makin besar jika resultan gaya diperbesar, namun tertahan jika massa kelembaman $m$ makin besar.',
        'Sementara itu, Hukum III Newton mengingatkan bahwa gaya selalu datang berpasangan antara DUA benda berbeda ($F_{\\text{aksi}} = -F_{\\text{reaksi}}$). Gaya berat $w$ dan gaya normal $N$ pada balok di meja BUKAN pasangan aksi-reaksi karena keduanya bekerja pada benda yang sama (balok)!',
      ],
      analogy:
        'Ibaratnya seperti naik motor di jalan tol rata dengan kecepatan tepat 60 km/jam konstan: tarikan mesin ke depan sama persis dengan hambatan angin dan gesekan ban ke belakang, sehingga total gayanya nol meski motornya sedang melaju.',
      keyTakeaway:
        'Kecepatan konstan berarti ΣF = 0 (a = 0); percepatan muncul hanya jika ada resultan gaya bersih tidak nol.',
    },
    {
      id: 'psec-2',
      heading: '2. Cara Menggambar Diagram Benda Bebas & Menghitung Gaya Gesek',
      paragraphs: [
        'Sebelum memasukkan angka ke rumus, gambarlah seluruh gaya yang bekerja pada satu benda saja: gaya berat $w = mg$ ke bawah, gaya normal $N$ tegak lurus bidang kontak, gaya dorong/tarik $F$, serta gaya gesek $f$ yang berlawanan arah gerak.',
        'Jebakan klasik saat ujian adalah membedakan gaya gesek statis dan kinetis. Pertama, selalu hitung batas statis maksimum $f_{s,\\text{maks}} = \\mu_s N$. Jika gaya tarik sejajar bidang masih di bawah $f_{s,\\text{maks}}$, benda TETAP DIAM dan gaya geseknya sama dengan gaya tariknya (bukan $f_{s,\\text{maks}}$!).',
        'Baru jika gaya tarik melebihi $f_{s,\\text{maks}}$, benda mulai bergerak dan kita langsung berpindah memakai gaya gesek kinetis $f_k = \\mu_k N$ untuk mencari percepatan $a = \\frac{F - f_k}{m}$.',
      ],
      analogy:
        'Gaya gesek statis itu seperti pintu yang dikunci selot penahan: kalau kamu ketuk pelan dengan tenaga 10 N, pintu membalas tahan tepat 10 N supaya tidak jebol. Baru setelah tenaga dorongmu melebihi kekuatan kunci maksimal, pintu terbuka dan terasa lebih ringan.',
      keyTakeaway:
        'Selalu cek $F$ terhadap $f_{s,\\text{maks}} = \\mu_s N$ dulu; gunakan $\\mu_k N$ hanya ketika benda sudah dipastikan bergerak.',
    },
    {
      id: 'psec-3',
      heading: '3. Menaklukkan Soal Bidang Miring Tanpa Salah Sinus-Cosinus',
      paragraphs: [
        'Pada bidang miring bersudut $\\theta$ terhadap horizontal, kita memutar sumbu koordinat sehingga sumbu-X sejajar permukaan miring dan sumbu-Y tegak lurus permukaan miring. Dengan begitu, gerak benda hanya terjadi di sumbu-X.',
        'Gaya berat $w = mg$ harus diurai menjadi $w_x = mg\\sin\\theta$ yang menarik benda meluncur turun sepanjang kemiringan, serta $w_y = mg\\cos\\theta$ yang menekan permukaan miring. Karena tidak ada gerak menembus bidang pada sumbu-Y, gaya normalnya adalah $N = mg\\cos\\theta$ (bukan $mg$!).',
        'Setelah $N$ ditemukan, gaya gesek tinggal mengikuti $f = \\mu N = \\mu mg\\cos\\theta$, lalu selisihkan komponen gaya di sepanjang lintasan miring untuk memperoleh percepatan.',
      ],
      analogy:
        'Bayangkan papan seluncur anak di taman: makin curam sudut $\\theta$ (makin besar $\\sin\\theta$), makin kuat tarikan ke bawah papan, tapi makin kecil tekanan badan ke papan ($\\cos\\theta$) sehingga gesekannya juga berkurang.',
      keyTakeaway:
        'Pada bidang miring bebas gaya luar vertikal: $w_x = mg\\sin\\theta$ dan $N = mg\\cos\\theta$.',
    },
  ],
  workedExamples: [
    {
      id: 'we-phys-1',
      tier: 'Level Dasar',
      title: 'Cek Gerak Balok di Lantai Datar Kasar (Statis vs Kinetis)',
      problem:
        'Sebuah kotak bermassa $m = 5\\ \\text{kg}$ diletakkan di atas lantai datar dengan koefisien gesek statis $\\mu_s = 0,4$ dan kinetis $\\mu_k = 0,25$ ($g = 10\\ \\text{m/s}^2$). Kotak ditarik horizontal dengan gaya $F = 25\\ \\text{N}$. Tentukan percepatan kotak!',
      givenAndAsked: {
        given: [
          'Massa balok: $m = 5\\ \\text{kg}$',
          'Percepatan gravitasi: $g = 10\\ \\text{m/s}^2$',
          'Koefisien gesek: $\\mu_s = 0,4$, $\\mu_k = 0,25$',
          'Gaya tarik horizontal: $F = 25\\ \\text{N}$',
        ],
        asked: 'Apakah balok bergerak, dan berapa percepatan $a$ balok tersebut?',
      },
      formulaConcept: {
        formulaLatex:
          '$$N = m g \\qquad f_{s,\\text{maks}} = \\mu_s N \\qquad a = \\frac{F - \\mu_k N}{m}$$',
        symbolMeanings:
          '$N$ = gaya normal (N), $f_{s,\\text{maks}}$ = batas maksimum gesek statis (N), $f_k$ = gesek kinetis (N), $a$ = percepatan ($\\text{m/s}^2$).',
      },
      steps: [
        {
          stepNumber: 1,
          expression: '$$N = m \\cdot g = 5 \\times 10 = 50\\ \\text{N}$$',
          why: 'Kita cari gaya normal dulu karena gaya tarik murni horizontal (tidak mengangkat balok ke atas), jadi lantai menopang penuh berat balok.',
        },
        {
          stepNumber: 2,
          expression: '$$f_{s,\\text{maks}} = \\mu_s N = 0,4 \\times 50 = 20\\ \\text{N}$$',
          why: 'Langkah wajib sebelum menghitung percepatan! Karena gaya tarik $F = 25\\ \\text{N} > 20\\ \\text{N}$, tarikan berhasil mengalahkan gesek statis sehingga balok PASTI bergerak.',
        },
        {
          stepNumber: 3,
          expression: '$$f_k = \\mu_k N = 0,25 \\times 50 = 12,5\\ \\text{N}$$',
          why: 'Begitu balok meluncur, gesekannya turun memakai koefisien gesek kinetis $\\mu_k = 0,25$.',
        },
        {
          stepNumber: 4,
          expression: '$$a = \\frac{F - f_k}{m} = \\frac{25 - 12,5}{5} = \\frac{12,5}{5} = 2,5\\ \\text{m/s}^2$$',
          why: 'Masukkan resultan gaya bersih $(F - f_k)$ ke Hukum II Newton $\\Sigma F = m a$ untuk mendapat percepatannya.',
        },
      ],
      finalAnswer: 'Balok bergerak dengan percepatan $a = 2,5\\ \\text{m/s}^2$ searah gaya tarik.',
    },
    {
      id: 'we-phys-2',
      tier: 'Level Ujian',
      title: 'Balok Meluncur Turun pada Bidang Miring Kasar',
      problem:
        'Sebuah balok bermassa $m = 4\\ \\text{kg}$ dilepas dari keadaan diam di puncak bidang miring kasar bersudut $\\theta = 37^\\circ$ ($\\sin 37^\\circ = 0,6$; $\\cos 37^\\circ = 0,8$; $g = 10\\ \\text{m/s}^2$). Jika koefisien gesek kinetis $\\mu_k = 0,25$, hitung percepatan balok saat meluncur turun!',
      givenAndAsked: {
        given: [
          'Massa balok $m = 4\\ \\text{kg}$, sudut $\\theta = 37^\\circ$',
          '$\\sin 37^\\circ = 0,6$, $\\cos 37^\\circ = 0,8$, $g = 10\\ \\text{m/s}^2$',
          'Koefisien gesek kinetis $\\mu_k = 0,25$',
        ],
        asked: 'Berapa percepatan $a$ balok menuruni bidang miring?',
      },
      formulaConcept: {
        formulaLatex:
          '$$N = mg\\cos\\theta \\qquad w_x = mg\\sin\\theta \\qquad a = \\frac{w_x - \\mu_k N}{m}$$',
        symbolMeanings:
          '$w_x$ = komponen berat yang menarik turun sejajar bidang, $N$ = gaya normal tegak lurus bidang miring.',
      },
      steps: [
        {
          stepNumber: 1,
          expression: '$$w_x = m g \\sin 37^\\circ = 4 \\times 10 \\times 0,6 = 24\\ \\text{N}$$',
          why: 'Komponen inilah yang menarik balok meluncur turun mengikuti kemiringan papan.',
        },
        {
          stepNumber: 2,
          expression: '$$N = m g \\cos 37^\\circ = 4 \\times 10 \\times 0,8 = 32\\ \\text{N}$$',
          why: 'Pada bidang miring, lantai hanya menahan komponen berat yang tegak lurus bidang ($mg\\cos\\theta$), bukan seluruh $mg = 40\\ \\text{N}$.',
        },
        {
          stepNumber: 3,
          expression: '$$f_k = \\mu_k N = 0,25 \\times 32 = 8\\ \\text{N}$$',
          why: 'Gaya gesek kinetis menahan arah ke atas bidang miring, berlawanan dengan arah luncur balok.',
        },
        {
          stepNumber: 4,
          expression: '$$a = \\frac{w_x - f_k}{m} = \\frac{24 - 8}{4} = \\frac{16}{4} = 4\\ \\text{m/s}^2$$',
          why: 'Resultan gaya sejajar bidang miring dibagi massa menghasilkan percepatan balok.',
        },
      ],
      finalAnswer: 'Percepatan balok menuruni bidang miring adalah $a = 4\\ \\text{m/s}^2$.',
    },
  ],
  examPrediction: {
    kisiKisi: [
      {
        id: 'pkisi-1',
        subTopic: 'Balok di Bidang Datar dengan Gaya Tarik Membentuk Sudut',
        priority: 'Wajib Keluar',
        reason: 'Dosen sering menguji apakah siswa ingat bahwa gaya tarik miring mengubah nilai gaya normal $N = mg - F\\sin\\alpha$.',
      },
      {
        id: 'pkisi-2',
        subTopic: 'Cek Status Diam vs Gerak Lewat Batas Gesek Statis Maksimum',
        priority: 'Sering Jadi Jebakan',
        reason: 'Jika $F < f_{s,\\text{maks}}$, percepatan pasti $0$ dan gaya gesek = $F$, bukan $\\mu_s N$.',
      },
      {
        id: 'pkisi-3',
        subTopic: 'Bidang Miring Kasar & Sistem Dua Balok Terhubung Katrol',
        priority: 'Konsep Kunci',
        reason: 'Menguji penguraian komponen $\\sin\\theta$ dan $\\cos\\theta$ serta konsistensi tanda percepatan sistem.',
      },
    ],
    commonTraps: [
      {
        id: 'ptrap-1',
        trapTitle: 'Menganggap gaya normal selalu sama dengan berat (N = mg)',
        twistPattern:
          'Soal memberi gaya tarik membentuk sudut ke atas atau meletakkan balok di bidang miring/lift bergerak.',
        howToAvoid:
          'Selalu tulis $\\Sigma F_y = 0$ (atau $m a_y$) dulu untuk menghitung $N$, jangan pernah otomatis menulis $N = mg$!',
      },
      {
        id: 'ptrap-2',
        trapTitle: 'Memakai koefisien kinetis padahal benda belum bergerak',
        twistPattern:
          'Soal menyebut $\\mu_s = 0,5$, $\\mu_k = 0,3$, dan gaya dorong kecil, lalu langsung ditanya besar gaya gesek.',
        howToAvoid:
          'Bandingkan $F$ dengan $f_{s,\\text{maks}} = \\mu_s N$ lebih dulu sebagai pemeriksaan pertama.',
      },
    ],
    predictedQuestions: [
      {
        id: 'ppred-1',
        kind: 'Hitungan',
        difficulty: 'Level Dasar',
        question:
          'Sebuah peti bermassa $10\\ \\text{kg}$ berada di lantai kasar ($\\mu_s = 0,5$; $\\mu_k = 0,3$; $g = 10\\ \\text{m/s}^2$) didorong gaya horizontal $35\\ \\text{N}$. Berapa besar gaya gesek yang bekerja pada peti?',
        steps: [
          'Hitung gaya normal: $N = mg = 10 \\times 10 = 100\\ \\text{N}$.',
          'Hitung batas gesek statis maksimum: $f_{s,\\text{maks}} = 0,5 \\times 100 = 50\\ \\text{N}$.',
          'Karena gaya dorong $35\\ \\text{N} < 50\\ \\text{N}$, peti MASIH DIAM! Maka gaya gesek statis cukup mengimbangi gaya dorongnya saja, yakni $35\\ \\text{N}$.',
        ],
        finalAnswer: '$f_s = 35\\ \\text{N}$ (peti tetap diam, percepatan $a = 0$).',
        coreTip: 'Jangan terjebak menjawab $50\\ \\text{N}$ atau $30\\ \\text{N}$—benda diam memakai $f_s = F_{\\text{dorong}}$.',
      },
      {
        id: 'ppred-2',
        kind: 'Hitungan',
        difficulty: 'Level Ujian',
        question:
          'Balok $2\\ \\text{kg}$ ditarik ke kanan dengan gaya $F = 20\\ \\text{N}$ membentuk sudut $37^\\circ$ di atas horizontal ($\\cos 37^\\circ = 0,8$, $\\sin 37^\\circ = 0,6$, $\\mu_k = 0,25$, $g = 10\\ \\text{m/s}^2$). Tentukan percepatannya!',
        steps: [
          'Urai gaya tarik: $F_x = 20 \\cos 37^\\circ = 16\\ \\text{N}$, $F_y = 20 \\sin 37^\\circ = 12\\ \\text{N}$ ke atas.',
          'Karena ditarik agak ke atas, lantai terbantu menopang: $N = mg - F_y = 20 - 12 = 8\\ \\text{N}$.',
          'Gaya gesek kinetis: $f_k = 0,25 \\times 8 = 2\\ \\text{N}$.',
          'Percepatan: $a = \\frac{F_x - f_k}{m} = \\frac{16 - 2}{2} = 7\\ \\text{m/s}^2$.',
        ],
        finalAnswer: '$a = 7\\ \\text{m/s}^2$ ke kanan.',
        coreTip: 'Gaya tarik miring ke atas mengurangi gaya normal $N$, otomatis memperkecil gesekan!',
      },
      {
        id: 'ppred-3',
        kind: 'Konsep',
        difficulty: 'Level Dasar',
        question:
          'Sebuah buku terdiam di atas meja. Mengapa gaya berat $w$ pada buku dan gaya normal $N$ dari meja BUKAN pasangan aksi-reaksi Hukum III Newton?',
        steps: [
          'Syarat pasangan aksi-reaksi adalah bekerja pada DUA benda berbeda.',
          'Gaya berat $w$ (tarikan bumi ke buku) dan gaya normal $N$ (dorongan meja ke buku) sama-sama bekerja pada satu objek yaitu buku.',
        ],
        finalAnswer: 'Karena $w$ dan $N$ sama-sama bekerja pada satu benda (buku), bukan saling bertukar pada dua benda berbeda.',
        coreTip: 'Pasangan aksi-reaksi sejati dari gaya normal meja→buku adalah tekanan buku→meja.',
      },
    ],
  },
  examKeyPoints: [
    'Kecepatan konstan (GLB) artinya percepatan a = 0 sehingga resultan gaya ΣF = 0.',
    'Pasangan Hukum III Newton selalu bekerja pada dua benda berbeda dan tidak saling meniadakan.',
    'Selalu hitung f_s maks = μ_s · N sebelum memutuskan apakah benda bergerak atau diam.',
    'Gaya normal N tidak selalu sama dengan mg: periksa gaya miring ke atas/bawah atau kemiringan bidang.',
    'Pada bidang miring: komponen penarik sejajar bidang adalah mg sin θ dan gaya normalnya adalah mg cos θ.',
  ],
  flashcards: [
    {
      id: 'pfc-1',
      front: 'Apa syarat utama berlakunya Hukum I Newton (ΣF = 0)?',
      back: 'Benda berada dalam keadaan diam ATAU bergerak lurus beraturan (kecepatan tetap, percepatan nol).',
      hint: 'Kecepatan konstan tetap termasuk ΣF = 0!',
    },
    {
      id: 'pfc-2',
      front: 'Mengapa gaya berat w dan gaya normal N pada buku di atas meja bukan pasangan aksi-reaksi?',
      back: 'Karena keduanya bekerja pada benda yang sama (buku). Syarat Hukum III Newton harus bekerja pada dua benda berbeda.',
    },
    {
      id: 'pfc-3',
      front: 'Kapan kita memakai μ_s dan kapan memakai μ_k?',
      back: 'μ_s dipakai mencari batas gesek statis maksimum saat benda masih diam atau tepat akan bergerak; μ_k dipakai ketika benda sudah meluncur.',
    },
    {
      id: 'pfc-4',
      front: 'Bagaimana rumus gaya normal pada bidang miring sudut θ tanpa gaya luar vertikal?',
      back: 'N = m · g · cos θ (karena gaya berat tegak lurus ke bawah diurai terhadap sumbu permukaan miring).',
    },
    {
      id: 'pfc-5',
      front: 'Apa yang terjadi pada gaya normal jika balok ditarik agak ke atas membentuk sudut α?',
      back: 'Gaya normal berkurang menjadi N = m·g - F·sin α karena komponen vertikal tarikan ikut meringankan beban lantai.',
    },
    {
      id: 'pfc-6',
      front: 'Jika f_s maks = 30 N dan kita mendorong hanya 18 N, berapa gaya gesek yang bekerja?',
      back: '18 N (sama dengan gaya dorongnya, selama dorongan belum melampaui batas maksimum 30 N).',
    },
    {
      id: 'pfc-7',
      front: 'Mengapa memulai mendorong lemari terasa lebih berat daripada menjaganya terus meluncur?',
      back: 'Karena koefisien gesek statis (μ_s) selalu lebih besar daripada koefisien gesek kinetis (μ_k).',
    },
    {
      id: 'pfc-8',
      front: 'Apa arah gaya gesek selalu berlawanan dengan arah gerak?',
      back: 'Gaya gesek selalu berlawanan dengan arah GERAK RELATIF atau kecenderungan selip antara dua permukaan yang bersentuhan.',
    },
    {
      id: 'pfc-9',
      front: 'Satuan SI dari gaya 1 Newton setara dengan apa?',
      back: '1 N = 1 kg · m/s² (gaya yang memberi percepatan 1 m/s² pada massa 1 kg).',
    },
    {
      id: 'pfc-10',
      front: 'Dalam soal lift yang dipercepat ke atas dengan percepatan a, bagaimana gaya normal lantainya?',
      back: 'N = m(g + a), terasa lebih berat daripada saat diam.',
    },
  ],
  quiz: [
    {
      id: 'pq-1',
      type: 'mcq',
      question:
        'Sebuah mobil melaju lurus di jalan tol dengan kecepatan konstan 72 km/jam. Resultan gaya total yang bekerja pada mobil tersebut adalah...',
      options: ['Lebih besar dari berat mobil', 'Nol', 'Sama dengan gaya dorong mesin saja', 'Bergantung pada warna aspal'],
      correctIndex: 1,
      explanation: 'Kecepatan konstan berarti percepatan a = 0. Sesuai Hukum I Newton, ΣF = m·a = 0.',
    },
    {
      id: 'pq-2',
      type: 'mcq',
      question:
        'Balok bermassa 4 kg berada di lantai datar kasar (μ_s = 0,5; μ_k = 0,25; g = 10 m/s²). Jika didorong mendatar 15 N, besar gaya gesek yang terjadi adalah...',
      options: ['20 N', '15 N', '10 N', '5 N'],
      correctIndex: 1,
      explanation: 'Batas f_s maks = 0,5 × 40 = 20 N. Karena dorongan 15 N < 20 N, balok diam dan f_s = 15 N.',
    },
    {
      id: 'pq-3',
      type: 'mcq',
      question:
        'Pada bidang miring licin bersudut 30° terhadap datar, balok 6 kg dilepaskan tanpa kecepatan awal (g = 10 m/s²). Percepatannya adalah...',
      options: ['5 m/s²', '8,6 m/s²', '10 m/s²', '3 m/s²'],
      correctIndex: 0,
      explanation: 'Pada bidang miring licin, a = g sin 30° = 10 × 0,5 = 5 m/s².',
    },
    {
      id: 'pq-4',
      type: 'mcq',
      question:
        'Mengapa saat mobil direm mendadak, penumpang terdorong ke depan?',
      options: [
        'Sifat kelembaman tubuh mempertahankan gerak lurus sebelumnya (Hukum I Newton)',
        'Gaya gravitasi tiba-tiba berbalik ke depan',
        'Udara di dalam kabin menyedot penumpang maju',
        'Gesekan kursi bertambah ke arah depan',
      ],
      correctIndex: 0,
      explanation: 'Inersia (Hukum I Newton) membuat tubuh tetap ingin mempertahankan kelajuan awalnya ketika mobil melambat.',
    },
    {
      id: 'pq-5',
      type: 'mcq',
      question:
        'Gaya normal N dan gaya berat w pada kotak diam di lantai bukan merupakan pasangan aksi-reaksi karena...',
      options: [
        'Keduanya bekerja pada benda yang sama',
        'Besar keduanya selalu berbeda jauh',
        'Keduanya selalu tegak lurus satu sama lain',
        'Gaya normal tidak pernah ada di Bumi',
      ],
      correctIndex: 0,
      explanation: 'Pasangan aksi-reaksi Hukum III Newton wajib bekerja pada dua benda berbeda.',
    },
    {
      id: 'pq-6',
      type: 'mcq',
      question:
        'Jika massa sebuah benda dijadikan dua kali lipat sedangkan resultan gaya totalnya dijaga tetap, percepatan benda menjadi...',
      options: ['Setengah kali semula', 'Dua kali semula', 'Empat kali semula', 'Tetap sama'],
      correctIndex: 0,
      explanation: 'Dari a = ΣF / m, percepatan berbanding terbalik dengan massa.',
    },
    {
      id: 'pq-7',
      type: 'mcq',
      question:
        'Balok 5 kg ditarik mendatar 30 N di lantai datar (μ_s = 0,4; μ_k = 0,2; g = 10 m/s²). Berapa percepatan balok?',
      options: ['4 m/s²', '2 m/s²', '6 m/s²', '0 m/s² (diam)'],
      correctIndex: 0,
      explanation: 'N = 50 N, f_s maks = 20 N (< 30 N, bergerak). Maka f_k = 0,2 × 50 = 10 N, dan a = (30 - 10)/5 = 4 m/s².',
    },
    {
      id: 'pq-8',
      type: 'mcq',
      question:
        'Komponen gaya berat yang menekan permukaan bidang miring sudut θ dan dilawan oleh gaya normal adalah...',
      options: ['mg cos θ', 'mg sin θ', 'mg tan θ', 'mg / cos θ'],
      correctIndex: 0,
      explanation: 'Proyeksi berat tegak lurus permukaan miring bernilai mg cos θ.',
    },
    {
      id: 'pq-9',
      type: 'mcq',
      question:
        'Ketika sebuah kotak ditarik dengan tali membentuk sudut 37° ke atas terhadap lantai datar, besar gaya normal lantai menjadi...',
      options: [
        'Lebih kecil dari berat kotak (mg)',
        'Lebih besar dari berat kotak (mg)',
        'Selalu tepat nol',
        'Sama dengan gaya gesek statis',
      ],
      correctIndex: 0,
      explanation: 'Komponen vertikal tarikan F sin 37° membantu mengangkat kotak sedikit, jadi beban tekan ke lantai berkurang.',
    },
    {
      id: 'pq-10',
      type: 'mcq',
      question:
        'Dalam sistem lift bermassa orang 60 kg yang bergerak dipercepat ke atas sebesar 2 m/s² (g = 10 m/s²), pembacaan timbangan di lantai lift adalah...',
      options: ['720 N', '600 N', '480 N', '120 N'],
      correctIndex: 0,
      explanation: 'N - mg = m·a → N = m(g + a) = 60(10 + 2) = 720 N.',
    },
  ],
};

