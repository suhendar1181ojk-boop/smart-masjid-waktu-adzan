import type { DoaZikirGroup, DoaZikirItem } from './types';

export const DOA_ZIKIR_COLLECTION: DoaZikirItem[] = [
  // === DOA HARIAN ===
  {
    id: 'DOA-001',
    group: 'doa',
    title: 'Doa Masuk Masjid',
    arabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
    latin: 'Allahummaftah lii abwaaba rahmatik.',
    translation: 'Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.',
    source: 'HR. Muslim',
    repeatCount: 1,
    note: 'Dibaca sambil melangkahkan kaki kanan saat memasuki masjid.',
  },
  {
    id: 'DOA-002',
    group: 'doa',
    title: 'Doa Keluar Masjid',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
    latin: 'Allahumma innii as-aluka min fadhlika.',
    translation: 'Ya Allah, sesungguhnya aku memohon kepada-Mu sebagian dari karunia-Mu.',
    source: 'HR. Muslim',
    repeatCount: 1,
    note: 'Dibaca sambil melangkahkan kaki kiri saat keluar dari masjid.',
  },
  {
    id: 'DOA-003',
    group: 'doa',
    title: 'Doa Setelah Mendengar Azan',
    arabic:
      'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
    latin:
      "Allahumma rabba haadzihid-da'watit-taammah wash-shalaatil-qaa-imah, aati Muhammadanil-wasiilata wal-fadhiilah, wab'atshu maqaaman mahmuudanilladzii wa'adtah.",
    translation:
      'Ya Allah, Tuhan pemilik panggilan yang sempurna ini dan salat yang akan didirikan. Berikanlah kepada Muhammad al-wasilah dan keutamaan, serta bangkitkanlah ia pada kedudukan terpuji yang telah Engkau janjikan.',
    source: 'HR. Bukhari',
    repeatCount: 1,
  },
  {
    id: 'DOA-004',
    group: 'doa',
    title: 'Doa Kebaikan Dunia & Akhirat',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    latin: "Rabbanaa aatinaa fid-dunyaa hasanatan wa fil-aakhirati hasanatan wa qinaa 'adzaaban-naar.",
    translation:
      'Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan lindungilah kami dari azab neraka.',
    source: 'QS. Al-Baqarah: 201',
    repeatCount: 1,
  },
  {
    id: 'DOA-005',
    group: 'doa',
    title: 'Doa Memohon Ilmu, Rezeki & Amal',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا',
    latin: "Allahumma innii as-aluka 'ilman naafi'an wa rizqan thayyiban wa 'amalan mutaqabbalan.",
    translation:
      'Ya Allah, sungguh aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang halal lagi baik, dan amal yang diterima.',
    source: 'HR. Ibnu Majah',
    repeatCount: 1,
    note: 'Sunnah dibaca setiap selesai salat Subuh.',
  },
  {
    id: 'DOA-006',
    group: 'doa',
    title: 'Doa Untuk Kedua Orang Tua',
    arabic: 'رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    latin: 'Rabbighfir lii wa liwaalidayya warhamhumaa kamaa rabbayaanii shaghiiraa.',
    translation:
      'Ya Tuhanku, ampunilah aku dan kedua orang tuaku, serta sayangilah keduanya sebagaimana mereka menyayangiku di waktu kecil.',
    source: 'QS. Al-Isra: 24 & Nuh: 28',
    repeatCount: 1,
  },
  {
    id: 'DOA-007',
    group: 'doa',
    title: 'Doa Keteguhan Hati',
    arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    latin: 'Yaa muqallibal-quluubi tsabbit qalbii ‘alaa diinik.',
    translation: 'Wahai Zat Yang Membolak-balikkan hati, teguhkanlah hatiku di atas agama-Mu.',
    source: 'HR. Tirmidzi',
    repeatCount: 3,
  },
  {
    id: 'DOA-008',
    group: 'doa',
    title: 'Doa Penutup Majelis (Kaffaratul Majelis)',
    arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ',
    latin: 'Subhaanakallahumma wa bihamdika asyhadu allaa ilaaha illaa anta astaghfiruka wa atuubu ilaik.',
    translation:
      'Mahasuci Engkau ya Allah dan segala puji bagi-Mu. Aku bersaksi tiada Tuhan selain Engkau, aku memohon ampun dan bertobat kepada-Mu.',
    source: 'HR. Abu Dawud & Tirmidzi',
    repeatCount: 1,
  },

  // === ZIKIR PAGI ===
  {
    id: 'ZPG-001',
    group: 'pagi',
    title: 'Ayat Kursi',
    arabic:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    latin:
      "Allahu laa ilaaha illaa huwal-hayyul-qayyuum, laa ta'khudzuhu sinatuw-wa laa nauum, lahu maa fis-samaawaati wa maa fil-ardh, man dzalladzii yasyfa'u 'indahuu illaa bi-idznih, ya'lamu maa baina aydiihim wa maa khalfahum, wa laa yuhiithuuna bisyai-in min 'ilmihii illaa bimaa syaa', wasi'a kursiyyuhus-samaawaati wal-ardh, wa laa ya-uuduhuu hifzhuhumaa, wa huwal-'aliyyul-'azhiim.",
    translation:
      'Allah, tidak ada Tuhan selain Dia, Yang Mahahidup lagi terus menerus mengurus makhluk-Nya. Tidak mengantuk dan tidak tidur. Milik-Nya apa yang di langit dan di bumi. Tidak ada yang dapat memberi syafaat di sisi-Nya tanpa izin-Nya. Dia mengetahui apa yang di hadapan mereka dan apa yang di belakang mereka, dan mereka tidak mengetahui sesuatu pun tentang ilmu-Nya melainkan apa yang Dia kehendaki. Kursi-Nya meliputi langit dan bumi, dan Dia tidak merasa berat memelihara keduanya. Dan Dia Mahatinggi lagi Mahabesar.',
    source: 'QS. Al-Baqarah: 255 · HR. An-Nasa\'i',
    repeatCount: 1,
    note: 'Dibaca 1x pada pagi hari untuk penjagaan hingga petang.',
  },
  {
    id: 'ZPG-002',
    group: 'pagi',
    title: 'Sayyidul Istighfar',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    latin:
      "Allahumma anta rabbii laa ilaaha illaa anta khalaqtanii wa anaa 'abduka wa anaa 'alaa 'ahdika wa wa'dika mastatha'tu, a'uudzu bika min syarri maa shana'tu, abuu-u laka bini'matika 'alayya wa abuu-u bidzanbii faghfir lii fa-innahu laa yaghfirudz-dzunuuba illaa anta.",
    translation:
      'Ya Allah, Engkau adalah Rabbku, tiada sesembahan yang berhak disembah selain Engkau. Engkau menciptakanku dan aku adalah hamba-Mu. Aku berlindung kepada-Mu dari keburukan perbuatanku, aku mengakui nikmat-Mu dan dosaku, maka ampunilah aku.',
    source: 'HR. Bukhari',
    repeatCount: 1,
  },
  {
    id: 'ZPG-003',
    group: 'pagi',
    title: 'Zikir Memasuki Waktu Pagi',
    arabic:
      'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    latin:
      "Ashbahnaa wa ashbahal-mulku lillaahi walhamdulillaahi laa ilaaha illallaahu wahdahu laa syariika lah, lahul-mulku wa lahul-hamdu wa huwa 'alaa kulli syai-in qadiir.",
    translation:
      'Kami telah memasuki waktu pagi dan kerajaan hanya milik Allah, segala puji bagi Allah. Tidak ada Tuhan selain Allah semata, tiada sekutu bagi-Nya. Bagi-Nya kerajaan dan segala puji, dan Dia Mahakuasa atas segala sesuatu.',
    source: 'HR. Muslim',
    repeatCount: 1,
  },
  {
    id: 'ZPG-004',
    group: 'pagi',
    title: 'Doa Berserah di Pagi Hari',
    arabic: 'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ',
    latin: 'Allahumma bika ashbahnaa wa bika amsaynaa wa bika nahyaa wa bika namuutu wa ilaikan-nusyuur.',
    translation:
      'Ya Allah, dengan rahmat dan pertolongan-Mu kami memasuki waktu pagi, dengan-Mu kami memasuki sore, dengan-Mu kami hidup, dengan-Mu kami mati, dan kepada-Mu kami dibangkitkan.',
    source: 'HR. Tirmidzi',
    repeatCount: 1,
  },
  {
    id: 'ZPG-005',
    group: 'pagi',
    title: 'Perlindungan Dari Segala Bahaya',
    arabic:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    latin:
      "Bismillaahilladzii laa yadhurru ma'asmihi syai-un fil-ardhi wa laa fis-samaa-i wa huwas-samii'ul-'aliim.",
    translation:
      'Dengan menyebut nama Allah yang bersama nama-Nya tidak ada sesuatu pun di bumi maupun di langit yang dapat membahayakan, dan Dialah Yang Maha Mendengar lagi Maha Mengetahui.',
    source: 'HR. Abu Dawud & Tirmidzi',
    repeatCount: 3,
  },
  {
    id: 'ZPG-006',
    group: 'pagi',
    title: 'Ikrar Rida Bertuhan Allah',
    arabic: 'رَضِيتُ بِاللَّهِ رَبًّا وَبِالْإِسْلَامِ دِينًا وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    latin: "Radhiitu billaahi rabban wa bil-islaami diinan wa bi Muhammadin shallallaahu 'alaihi wa sallama nabiyyaa.",
    translation:
      'Aku rida Allah sebagai Tuhanku, Islam sebagai agamaku, dan Nabi Muhammad SAW sebagai nabiku.',
    source: 'HR. Abu Dawud & Tirmidzi',
    repeatCount: 3,
  },
  {
    id: 'ZPG-007',
    group: 'pagi',
    title: 'Tasbih & Tahmid Pagi',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    latin: 'Subhaanallaahi wa bihamdih.',
    translation: 'Mahasuci Allah dan segala puji hanya bagi-Nya.',
    source: 'HR. Muslim',
    repeatCount: 33,
    note: 'Dianjurkan hingga 100x di pagi dan petang.',
  },
  {
    id: 'ZPG-008',
    group: 'pagi',
    title: 'Doa Kecukupan (Hasbiyallah)',
    arabic: 'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    latin: "Hasbiyallaahu laa ilaaha illaa huwa 'alaihi tawakkaltu wa huwa rabbul-'arsyil-'azhiim.",
    translation:
      'Cukuplah Allah bagiku, tidak ada Tuhan selain Dia. Hanya kepada-Nya aku bertawakal, dan Dialah Rabb pemilik Arsy yang agung.',
    source: 'QS. At-Taubah: 129 · HR. Abu Dawud',
    repeatCount: 7,
  },

  // === ZIKIR PETANG ===
  {
    id: 'ZPT-001',
    group: 'petang',
    title: 'Zikir Memasuki Waktu Petang',
    arabic:
      'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    latin:
      "Amsaynaa wa amsal-mulku lillaahi walhamdulillaahi laa ilaaha illallaahu wahdahu laa syariika lah, lahul-mulku wa lahul-hamdu wa huwa 'alaa kulli syai-in qadiir.",
    translation:
      'Kami telah memasuki waktu petang dan kerajaan hanya milik Allah, segala puji bagi Allah. Tidak ada Tuhan selain Allah semata, tiada sekutu bagi-Nya. Bagi-Nya kerajaan dan segala puji, dan Dia Mahakuasa atas segala sesuatu.',
    source: 'HR. Muslim',
    repeatCount: 1,
  },
  {
    id: 'ZPT-002',
    group: 'petang',
    title: 'Doa Berserah di Petang Hari',
    arabic: 'اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ',
    latin: 'Allahumma bika amsaynaa wa bika ashbahnaa wa bika nahyaa wa bika namuutu wa ilaikal-mashiir.',
    translation:
      'Ya Allah, dengan rahmat dan pertolongan-Mu kami memasuki waktu petang, dengan-Mu kami memasuki pagi, dengan-Mu kami hidup, dengan-Mu kami mati, dan hanya kepada-Mu tempat kembali.',
    source: 'HR. Tirmidzi',
    repeatCount: 1,
  },
  {
    id: 'ZPT-003',
    group: 'petang',
    title: 'Perlindungan Malam Hari',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    latin: "A'uudzu bikalimaatillaahit-taammaati min syarri maa khalaq.",
    translation: 'Aku berlindung dengan kalimat-kalimat Allah yang sempurna dari keburukan apa yang Dia ciptakan.',
    source: 'HR. Muslim',
    repeatCount: 3,
  },
  {
    id: 'ZPT-004',
    group: 'petang',
    title: 'Sayyidul Istighfar (Petang)',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    latin:
      "Allahumma anta rabbii laa ilaaha illaa anta khalaqtanii wa anaa 'abduka wa anaa 'alaa 'ahdika wa wa'dika mastatha'tu, a'uudzu bika min syarri maa shana'tu, abuu-u laka bini'matika 'alayya wa abuu-u bidzanbii faghfir lii fa-innahu laa yaghfirudz-dzunuuba illaa anta.",
    translation:
      'Ya Allah, Engkau adalah Rabbku, tiada Tuhan selain Engkau. Aku mengakui nikmat-Mu atasku dan mengakui dosaku, maka ampunilah aku karena tidak ada yang mengampuni dosa selain Engkau.',
    source: 'HR. Bukhari',
    repeatCount: 1,
  },
  {
    id: 'ZPT-005',
    group: 'petang',
    title: 'Doa Kesehatan Jasmani & Indra',
    arabic: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي اللَّهُمَّ عَافِنِي فِي سَمْعِي اللَّهُمَّ عَافِنِي فِي بَصَرِي لَا إِلَٰهَ إِلَّا أَنْتَ',
    latin: "Allahumma 'aafinii fii badanii, allahumma 'aafinii fii sam'ii, allahumma 'aafinii fii basharii, laa ilaaha illaa anta.",
    translation:
      'Ya Allah, sehatkanlah badanku. Ya Allah, sehatkanlah pendengaranku. Ya Allah, sehatkanlah penglihatanku. Tiada Tuhan yang berhak disembah selain Engkau.',
    source: 'HR. Abu Dawud',
    repeatCount: 3,
  },
  {
    id: 'ZPT-006',
    group: 'petang',
    title: 'Tahlil & Pujian Petang',
    arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    latin: "Laa ilaaha illallaahu wahdahu laa syariika lah, lahul-mulku wa lahul-hamdu wa huwa 'alaa kulli syai-in qadiir.",
    translation:
      'Tidak ada Tuhan selain Allah semata, tiada sekutu bagi-Nya. Milik-Nya segala kerajaan dan segala pujian, dan Dia Mahakuasa atas segala sesuatu.',
    source: 'HR. Bukhari & Muslim',
    repeatCount: 10,
  },
  {
    id: 'ZPT-007',
    group: 'petang',
    title: 'Tasbih & Tahmid Petang',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    latin: 'Subhaanallaahi wa bihamdih.',
    translation: 'Mahasuci Allah dan segala puji hanya bagi-Nya.',
    source: 'HR. Muslim',
    repeatCount: 33,
  },
];

export const DOA_ITEMS = DOA_ZIKIR_COLLECTION.filter((i) => i.group === 'doa');
export const ZIKIR_PAGI_ITEMS = DOA_ZIKIR_COLLECTION.filter((i) => i.group === 'pagi');
export const ZIKIR_PETANG_ITEMS = DOA_ZIKIR_COLLECTION.filter((i) => i.group === 'petang');

export function resolveRecommendedDoaZikirGroup(hoursWib: number): DoaZikirGroup {
  if (hoursWib >= 4 && hoursWib < 12) return 'pagi';
  if (hoursWib >= 15 && hoursWib < 20) return 'petang';
  return 'doa';
}

export function getDoaZikirByGroup(group: DoaZikirGroup): DoaZikirItem[] {
  return DOA_ZIKIR_COLLECTION.filter((item) => item.group === group);
}

export function getGroupLabel(group: DoaZikirGroup): string {
  if (group === 'pagi') return 'Zikir Pagi';
  if (group === 'petang') return 'Zikir Petang';
  return 'Doa Harian';
}

export interface TtsVoiceOption {
  id: 'Charon' | 'Kore' | 'Zephyr' | 'Puck';
  label: string;
  description: string;
}

export const TTS_VOICE_OPTIONS: TtsVoiceOption[] = [
  { id: 'Charon', label: 'Charon (Qari Tenang)', description: 'Suara pria dalam, berwibawa & tartil' },
  { id: 'Zephyr', label: 'Zephyr (Lembut Syahdu)', description: 'Suara teduh, mengalun lembut & khusyuk' },
  { id: 'Kore', label: 'Kore (Jernih Khusyuk)', description: 'Suara jernih, pelan & mudah diikuti' },
  { id: 'Puck', label: 'Puck (Hangat Bersahaja)', description: 'Intonasi hangat untuk bacaan harian' },
];
