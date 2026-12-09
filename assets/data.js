/* Sawab Daily — content data. English is the primary language.
   Urdu is a secondary option only. Arabic phrases stay in Arabic.
   Every verse and dua below is well-known and shown with its reference. */

const DHIKR_PRESETS = [
  { id: "subhanallah", ar: "سُبْحَانَ اللهِ", name: "SubhanAllah", nameUr: "سبحان اللہ",
    translit: "SubhanAllah",
    en: "Glory be to Allah.", ur: "اللہ پاک ہے۔" },
  { id: "alhamdulillah", ar: "الْحَمْدُ لِلَّهِ", name: "Alhamdulillah", nameUr: "الحمد للہ",
    translit: "Alhamdulillah",
    en: "All praise is for Allah.", ur: "تمام تعریفیں اللہ کے لیے ہیں۔" },
  { id: "allahuakbar", ar: "اللهُ أَكْبَرُ", name: "Allahu Akbar", nameUr: "اللہ اکبر",
    translit: "Allahu Akbar",
    en: "Allah is the Greatest.", ur: "اللہ سب سے بڑا ہے۔" },
  { id: "astaghfirullah", ar: "أَسْتَغْفِرُ اللهَ", name: "Astaghfirullah", nameUr: "استغفر اللہ",
    translit: "Astaghfirullah",
    en: "I seek Allah's forgiveness.", ur: "میں اللہ سے معافی مانگتا ہوں۔" },
  { id: "lailaha", ar: "لَا إِلَهَ إِلَّا اللهُ", name: "La ilaha illallah", nameUr: "لا الہ الا اللہ",
    translit: "La ilaha illallah",
    en: "There is no god but Allah.", ur: "اللہ کے سوا کوئی معبود نہیں۔",
    ref: "Jami' at-Tirmidhi 3383 (Hasan) — the best remembrance" },
  /* Salawat is ALWAYS the complete Durood-e-Ibrahimi, exactly as the
     Prophet ﷺ taught it — never the short first line on its own.
     Verified against Sahih al-Bukhari 3370 (sunnah.com). The full
     Arabic is shown wherever this dhikr is counted; the small preset
     and tap buttons use btnAr (a label, not the recitation). */
  { id: "salawat",
    ar: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ، وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ",
    btnAr: "درودِ ابراہیمی",
    name: "Salawat — Durood-e-Ibrahimi", nameUr: "درودِ ابراہیمی",
    translit: "Allahumma salli ‘ala Muhammadin wa ‘ala ali Muhammadin, kama sallayta ‘ala Ibrahima wa ‘ala ali Ibrahima, innaka Hamidun Majid. Allahumma barik ‘ala Muhammadin wa ‘ala ali Muhammadin, kama barakta ‘ala Ibrahima wa ‘ala ali Ibrahima, innaka Hamidun Majid.",
    en: "O Allah, send Your Mercy on Muhammad and on the family of Muhammad, as You sent Your Mercy on Abraham and on the family of Abraham, for You are the Most Praise-worthy, the Most Glorious. O Allah, send Your Blessings on Muhammad and on the family of Muhammad, as You sent Your Blessings on Abraham and on the family of Abraham, for You are the Most Praise-worthy, the Most Glorious.",
    ur: "اے اللہ! محمد ﷺ اور آلِ محمد پر رحمت بھیج جیسے تو نے ابراہیم علیہ السلام اور آلِ ابراہیم پر رحمت بھیجی، بے شک تو قابلِ تعریف اور بزرگی والا ہے۔ اے اللہ! محمد ﷺ اور آلِ محمد پر برکت نازل فرما جیسے تو نے ابراہیم علیہ السلام اور آلِ ابراہیم پر برکت نازل فرمائی، بے شک تو قابلِ تعریف اور بزرگی والا ہے۔",
    ref: "Sahih al-Bukhari 3370" }
];

const VERSES = [
  { ref: "Surah Ad-Duha 93:1–5",
    ar: "وَالضُّحَىٰ ﴿١﴾ وَاللَّيْلِ إِذَا سَجَىٰ ﴿٢﴾ مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ ﴿٣﴾ وَلَلْآخِرَةُ خَيْرٌ لَّكَ مِنَ الْأُولَىٰ ﴿٤﴾ وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ ﴿٥﴾",
    title: "Your Lord Has Not Left You",
    titleUr: "تمہارے رب نے تمہیں نہیں چھوڑا",
    en: "Your Lord has not forsaken you, nor has He detested you. And the next life is better for you than this one. And your Lord is going to give you, and you will be satisfied.",
    ur: "تمہارے رب نے تمہیں نہیں چھوڑا اور نہ وہ تم سے بیزار ہوا۔ اور آخرت تمہارے لیے دنیا سے بہتر ہے۔ اور تمہارا رب تمہیں عطا کرے گا اور تم خوش ہو جاؤ گے۔" },
  { ref: "Surah Az-Zumar 39:53",
    ar: "قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا ۚ إِنَّهُ هُوَ الْغَفُورُ الرَّحِيمُ",
    title: "Do Not Despair of Allah's Mercy",
    titleUr: "اللہ کی رحمت سے مایوس نہ ہو",
    en: "Do not despair of the mercy of Allah. Indeed, Allah forgives all sins. Indeed, it is He who is the Forgiving, the Most Merciful.",
    ur: "اللہ کی رحمت سے مایوس نہ ہو۔ بے شک اللہ تمام گناہ معاف کر دیتا ہے۔ بے شک وہی بخشنے والا، رحم کرنے والا ہے۔" },
  { ref: "Surah Al-Baqarah 2:255 — Ayat al-Kursi",
    ar: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    title: "Ayat al-Kursi — The Greatest Verse",
    titleUr: "آیت الکرسی — سب سے بڑی آیت",
    en: "Allah — there is no god but He, the Ever-Living, the Sustainer of all. Neither drowsiness nor sleep overtakes Him. Everything in the heavens and the earth belongs to Him. Who can intercede with Him except by His permission? He knows what is before them and what is behind them, and they grasp nothing of His knowledge except what He wills. His Throne covers the heavens and the earth, and guarding them does not tire Him. He is the Most High, the Greatest.",
    ur: "اللہ — اس کے سوا کوئی معبود نہیں، وہ زندہ ہے اور ہر چیز کو سنبھالنے والا ہے۔ اسے نہ اونگھ آتی ہے نہ نیند۔ جو کچھ آسمانوں میں اور زمین میں ہے، سب اسی کا ہے۔ اس کے پاس اس کی اجازت کے بغیر کون سفارش کر سکتا ہے؟ وہ جانتا ہے جو ان کے آگے ہے اور جو ان کے پیچھے ہے، اور وہ اس کے علم میں سے کچھ بھی نہیں گھیر سکتے سوائے اس کے جو وہ چاہے۔ اس کی کرسی آسمانوں اور زمین کو گھیرے ہوئے ہے، اور ان کی حفاظت اسے تھکاتی نہیں۔ وہی سب سے بلند اور سب سے عظیم ہے۔" },
  { ref: "Surah Al-Ikhlas 112:1–4",
    ar: "قُلْ هُوَ اللَّهُ أَحَدٌ ﴿١﴾ اللَّهُ الصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ ﴿٤﴾",
    title: "Say: He Is Allah, the One",
    titleUr: "کہو: وہ اللہ ایک ہے",
    en: "Say: He is Allah, the One. Allah, the Eternal Refuge. He neither begets nor is born. And there is none equal to Him.",
    ur: "کہو: وہ اللہ ایک ہے۔ اللہ بے نیاز ہے۔ نہ اس کی کوئی اولاد ہے اور نہ وہ کسی کی اولاد ہے۔ اور اس کے برابر کوئی نہیں۔" },
  { ref: "Surah Al-Fatiha 1:1–7",
    ar: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿١﴾ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ﴿٢﴾ الرَّحْمَٰنِ الرَّحِيمِ ﴿٣﴾ مَالِكِ يَوْمِ الدِّينِ ﴿٤﴾ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ﴿٥﴾ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ﴿٦﴾ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ ﴿٧﴾",
    title: "The Opening — The First Surah",
    titleUr: "سورۃ الفاتحہ — پہلی سورۃ",
    en: "In the name of Allah, the Most Compassionate, the Most Merciful. All praise is for Allah, Lord of all worlds. The Most Compassionate, the Most Merciful. Master of the Day of Judgment. You alone we worship, and You alone we ask for help. Guide us to the straight path — the path of those You have blessed, not the path of those who earned Your anger, nor of those who went astray.",
    ur: "اللہ کے نام سے جو بہت مہربان، نہایت رحم والا ہے۔ تمام تعریفیں اللہ کے لیے ہیں جو تمام جہانوں کا رب ہے۔ بہت مہربان، نہایت رحم والا۔ قیامت کے دن کا مالک۔ ہم صرف تیری عبادت کرتے ہیں اور صرف تجھی سے مدد مانگتے ہیں۔ ہمیں سیدھا راستہ دکھا — ان لوگوں کا راستہ جن پر تو نے انعام کیا، نہ ان کا راستہ جن پر تیرا غضب ہوا، اور نہ گمراہوں کا۔" },
  { ref: "Surah Ar-Ra'd 13:28",
    ar: "الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
    title: "Hearts Find Rest in the Remembrance of Allah",
    titleUr: "دلوں کو سکون اللہ کے ذکر سے ملتا ہے",
    en: "Those who believe and whose hearts find rest in the remembrance of Allah. Verily, in the remembrance of Allah do hearts find rest.",
    ur: "جو لوگ ایمان لائے اور جن کے دل اللہ کے ذکر سے سکون پاتے ہیں۔ سن لو! اللہ کے ذکر سے ہی دلوں کو سکون ملتا ہے۔" },
  { ref: "Surah Al-Baqarah 2:152",
    ar: "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ",
    title: "Remember Me, I Will Remember You",
    titleUr: "تم مجھے یاد کرو، میں تمہیں یاد کروں گا",
    en: "So remember Me, I will remember you. Be grateful to Me and never ungrateful.",
    ur: "پس تم مجھے یاد کرو، میں تمہیں یاد کروں گا۔ میرا شکر ادا کرو اور ناشکری نہ کرو۔" }
];

const DUAS = [
  { cat: "morning", catEn: "Morning", catUr: "صبح",
    title: "Morning Dua", titleUr: "صبح کی دعا",
    ar: "اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ",
    translit: "Allahumma bika asbahna wa bika amsayna, wa bika nahya wa bika namutu, wa ilaykan-nushur.",
    en: "O Allah, by You we enter the morning and by You we enter the evening. By You we live and by You we die, and to You is the return.",
    ur: "اے اللہ! تیری مدد سے ہم صبح کرتے ہیں اور تیری مدد سے شام کرتے ہیں۔ تیرے ہی سہارے ہم جیتے ہیں اور تیرے ہی سہارے مرتے ہیں، اور تیری ہی طرف لوٹنا ہے۔",
    when: "Every morning", whenUr: "ہر صبح",
    ref: "Sunan Abi Dawud 5068" },
  { cat: "evening", catEn: "Evening", catUr: "شام",
    title: "Evening Dua", titleUr: "شام کی دعا",
    ar: "اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ",
    translit: "Allahumma bika amsayna wa bika asbahna, wa bika nahya wa bika namutu, wa ilaykal-masir.",
    en: "O Allah, by You we enter the evening and by You we enter the morning. By You we live and by You we die, and to You is the return.",
    ur: "اے اللہ! تیری مدد سے ہم شام کرتے ہیں اور تیری مدد سے صبح کرتے ہیں۔ تیرے ہی سہارے ہم جیتے ہیں اور تیرے ہی سہارے مرتے ہیں، اور تیری ہی طرف لوٹنا ہے۔",
    when: "Every evening", whenUr: "ہر شام",
    ref: "Sunan Abi Dawud 5068" },
  { cat: "sleep", catEn: "Sleep", catUr: "نیند",
    title: "Before Sleeping", titleUr: "سونے سے پہلے",
    ar: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
    translit: "Bismika Allahumma amutu wa ahya.",
    en: "In Your name, O Allah, I die and I live.",
    ur: "تیرے نام سے اے اللہ! میں مرتا ہوں اور جیتا ہوں۔",
    when: "Before sleeping", whenUr: "سونے سے پہلے",
    ref: "Sahih al-Bukhari 6324" },
  { cat: "daily", catEn: "Daily Life", catUr: "روزمرہ",
    title: "When You Wake Up", titleUr: "جاگنے پر",
    ar: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
    translit: "Alhamdu lillahil-ladhi ahyana ba'da ma amatana wa ilayhin-nushur.",
    en: "All praise is for Allah who gave us life after He took it from us, and to Him is the resurrection.",
    ur: "تمام تعریفیں اللہ کے لیے ہیں جس نے ہمیں موت کے بعد زندگی دی، اور اسی کی طرف لوٹنا ہے۔",
    when: "When you wake up", whenUr: "جاگنے پر",
    ref: "Sahih al-Bukhari 6312" },
  { cat: "daily", catEn: "Daily Life", catUr: "روزمرہ",
    title: "Before Eating", titleUr: "کھانے سے پہلے",
    ar: "بِسْمِ اللَّهِ وَعَلَى بَرَكَةِ اللَّهِ",
    translit: "Bismillahi wa 'ala barakatillah.",
    en: "In the name of Allah and with the blessing of Allah.",
    ur: "اللہ کے نام سے اور اللہ کی برکت سے۔",
    when: "Before eating", whenUr: "کھانے سے پہلے",
    ref: "Sunan Abi Dawud 3767" },
  { cat: "prayer", catEn: "After Prayer", catUr: "نماز کے بعد",
    title: "Ayat al-Kursi — After Every Prayer", titleUr: "آیت الکرسی — ہر نماز کے بعد",
    ar: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    translit: "Allahu la ilaha illa Huwal-Hayyul-Qayyum, la ta'khudhuhu sinatun wa la nawm, lahu ma fis-samawati wa ma fil-ard, man dhal-ladhi yashfa'u 'indahu illa bi-idhnih, ya'lamu ma bayna aydihim wa ma khalfahum, wa la yuhituna bi-shay'in min 'ilmihi illa bima sha', wasi'a kursiyyuhus-samawati wal-ard, wa la ya'uduhu hifzuhuma, wa Huwal-'Aliyyul-'Azim.",
    en: "Allah — there is no god but He, the Ever-Living, the Sustainer of all. Neither drowsiness nor sleep overtakes Him. Everything in the heavens and the earth belongs to Him. Who can intercede with Him except by His permission? He knows what is before them and what is behind them, and they grasp nothing of His knowledge except what He wills. His Throne covers the heavens and the earth, and guarding them does not tire Him. He is the Most High, the Greatest.",
    ur: "اللہ — اس کے سوا کوئی معبود نہیں، وہ زندہ ہے اور ہر چیز کو سنبھالنے والا ہے۔ اسے نہ اونگھ آتی ہے نہ نیند۔ جو کچھ آسمانوں میں اور زمین میں ہے، سب اسی کا ہے۔ اس کے پاس اس کی اجازت کے بغیر کون سفارش کر سکتا ہے؟ وہ جانتا ہے جو ان کے آگے ہے اور جو ان کے پیچھے ہے، اور وہ اس کے علم میں سے کچھ بھی نہیں گھیر سکتے سوائے اس کے جو وہ چاہے۔ اس کی کرسی آسمانوں اور زمین کو گھیرے ہوئے ہے، اور ان کی حفاظت اسے تھکاتی نہیں۔ وہی سب سے بلند اور سب سے عظیم ہے۔",
    when: "After every prayer", whenUr: "ہر نماز کے بعد",
    ref: "Surah Al-Baqarah 2:255" },
  { cat: "daily", catEn: "Daily Life", catUr: "روزمرہ",
    title: "When You Are Worried — The Dua of Musa", titleUr: "جب پریشان ہوں — موسیٰ علیہ السلام کی دعا",
    ar: "رَبِّ اشْرَحْ لِي صَدْرِي ﴿٢٥﴾ وَيَسِّرْ لِي أَمْرِي ﴿٢٦﴾ وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي ﴿٢٧﴾ يَفْقَهُوا قَوْلِي ﴿٢٨﴾",
    translit: "Rabbi ishrah li sadri, wa yassir li amri, wahlul 'uqdatan min lisani, yafqahu qawli.",
    en: "My Lord, open my heart for me, make my task easy for me, and remove the knot from my tongue so they understand my words.",
    ur: "اے میرے رب! میرا سینہ کھول دے، میرا کام آسان کر دے، اور میری زبان کی گرہ کھول دے تاکہ لوگ میری بات سمجھیں۔",
    when: "When you are worried or afraid", whenUr: "جب پریشان یا ڈر لگے",
    ref: "Surah Ta-Ha 20:25–28" },
  { cat: "prayer", catEn: "After Prayer", catUr: "نماز کے بعد",
    title: "For Your Parents", titleUr: "والدین کے لیے",
    ar: "رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا",
    translit: "Rabbir hamhuma kama rabbayani saghira.",
    en: "My Lord, have mercy on them (my parents) as they raised me when I was small.",
    ur: "اے میرے رب! میرے والدین پر رحم فرما جیسے انہوں نے بچپن میں میری پرورش کی۔",
    when: "Any time, especially after prayers", whenUr: "کسی بھی وقت، خاص طور پر نماز کے بعد",
    ref: "Surah Al-Isra 17:24" }
];

const GOOD_DEEDS = [
  { en: "Smile at your mother and say something kind to her.", ur: "اپنی ماں کو مسکرا کر دیکھیں اور کوئی اچھی بات کہیں۔" },
  { en: "Say Salam to three people you do not know.", ur: "تین اجنبی لوگوں کو سلام کہیں۔" },
  { en: "Give a little charity, even one rupee.", ur: "تھوڑا سا صدقہ دیں، چاہے ایک روپیہ ہی ہو۔" },
  { en: "Forgive one person today.", ur: "آج ایک شخص کو معاف کر دیں۔" },
  { en: "Read one page of the Quran.", ur: "قرآن کا ایک صفحہ پڑھیں۔" },
  { en: "Help someone with a small task.", ur: "کسی کی چھوٹی سی مدد کریں۔" },
  { en: "Say a kind word to someone who is sad.", ur: "کسی اداس شخص سے اچھی بات کہیں۔" }
];

/* Day of year (1-366) — drives the daily rotation. */
function dayOfYear(d) {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d - start) / 86400000);
}
function todaysVerse() { return VERSES[dayOfYear(new Date()) % VERSES.length]; }
function todaysDeed() { return GOOD_DEEDS[dayOfYear(new Date()) % GOOD_DEEDS.length]; }

/* Daily missions — 3 small missions a day: one Quran, one dhikr, one
   prayer/reflection. Each is completable in a few minutes. References are
   shown only where already established on this site; missions without a
   reference show none. */
const MISSION_POOLS = {
  quran: [
    { en: "Read one page of the Quran.", ur: "قرآن کا ایک صفحہ پڑھیں۔" },
    { en: "Read Surah Al-Ikhlas 3 times.", ur: "سورۃ الاخلاص 3 بار پڑھیں۔", ref: "Sahih al-Bukhari 5013" },
    { en: "Read today's verse and its meaning.", ur: "آج کی آیت اور اس کا معنی پڑھیں۔" },
    { en: "Read Ayat al-Kursi once.", ur: "آیت الکرسی ایک بار پڑھیں۔", ref: "Surah Al-Baqarah 2:255" },
    { en: "Listen to one surah.", ur: "ایک سورۃ سنیں۔" },
    { en: "Read Surah Al-Mulk before sleeping.", ur: "سونے سے پہلے سورۃ الملک پڑھیں۔", ref: "Jami' at-Tirmidhi 2891" },
    { en: "Memorise one short verse today.", ur: "آج ایک چھوٹی سی آیت یاد کریں۔" }
  ],
  dhikr: [
    { en: "Say SubhanAllah 100 times.", ur: "100 بار سبحان اللہ کہیں۔" },
    { en: "Say Astaghfirullah 100 times.", ur: "100 بار استغفر اللہ کہیں۔" },
    { en: "Say Salawat 100 times.", ur: "100 بار درود شریف پڑھیں۔" },
    { en: "Say Alhamdulillah 100 times.", ur: "100 بار الحمد للہ کہیں۔" },
    { en: "Say SubhanAllah wa bihamdihi 100 times.", ur: "100 بار سبحان اللہ وبحمدہ کہیں۔", ref: "Sahih al-Bukhari 6405" },
    { en: "Say the four most beloved words to Allah.", ur: "اللہ کو سب سے پسندیدہ چار کلمے کہیں۔", ref: "Sahih Muslim 2695" },
    { en: "Say La ilaha illallah 100 times.", ur: "100 بار لا الہ الا اللہ کہیں۔" }
  ],
  prayer: [
    { en: "Pray all 5 prayers today.", ur: "آج پانچوں نمازیں پڑھیں۔" },
    { en: "Pray Fajr on time.", ur: "فجر کی نماز وقت پر پڑھیں۔" },
    { en: "Make dua for your parents.", ur: "اپنے والدین کے لیے دعا کریں۔" },
    { en: "Give a little charity.", ur: "تھوڑا سا صدقہ دیں۔" },
    { en: "Forgive someone today.", ur: "آج کسی کو معاف کر دیں۔" },
    { en: "Smile at your mother and say something kind.", ur: "اپنی ماں کو مسکرا کر دیکھیں اور اچھی بات کہیں۔" },
    { en: "Say Salam to three people.", ur: "تین لوگوں کو سلام کہیں۔" }
  ],
  /* Before Sleep — one mission a day from the sleep page. The first
     item opens the full checklist; the others are single verified
     acts from it, each with its own reference. */
  sleep: [
    { en: "Do the Before Sleep checklist tonight.", ur: "آج رات سونے سے پہلے والی چیک لسٹ مکمل کریں۔" },
    { en: "Read Ayat al-Kursi before sleeping.", ur: "سونے سے پہلے آیت الکرسی پڑھیں۔", ref: "Surah Al-Baqarah 2:255" },
    { en: "Recite the last three surahs before sleeping.", ur: "سونے سے پہلے آخری تین سورتیں پڑھیں۔", ref: "Sahih al-Bukhari 5017" },
    { en: "Say the sleep dua before sleeping.", ur: "سونے سے پہلے سونے کی دعا کہیں۔", ref: "Sahih al-Bukhari 6324" }
  ]
};
/* Daily themes — one theme per day, so missions never feel the same.
   The theme changes the mission wording pool and the reward line. */
const MISSION_THEMES = [
  { id: "water", en: "Water Day", ur: "پانی کا دن",
    lineEn: "Every drop counts — one dhikr, one drop of light.",
    lineUr: "ہر قطرہ شمار ہوتا ہے — ایک ذکر، روشنی کا ایک قطرہ۔",
    rewardEn: "You made a river of good today.",
    rewardUr: "آج آپ نے نیکیوں کی ندی بہائی۔" },
  { id: "light", en: "Light Day", ur: "روشنی کا دن",
    lineEn: "One small light pushes away darkness.",
    lineUr: "ایک چھوٹی سی روشنی اندھیرا دور کر دیتی ہے۔",
    rewardEn: "Your day is full of light.",
    rewardUr: "آپ کا دن روشنی سے بھر گیا۔" },
  { id: "mountain", en: "Mountain Day", ur: "پہاڑ کا دن",
    lineEn: "One step at a time reaches the top.",
    lineUr: "ایک قدم اٹھاتے ہوئے چوٹی تک پہنچا جاتا ہے۔",
    rewardEn: "You climbed high today.",
    rewardUr: "آج آپ بہت اوپر چڑھے۔" },
  { id: "garden", en: "Garden Day", ur: "باغ کا دن",
    lineEn: "Every good deed plants a seed.",
    lineUr: "ہر نیک کام ایک بیج بوتا ہے۔",
    rewardEn: "Your garden grew today.",
    rewardUr: "آج آپ کا باغ بڑھا۔" },
  { id: "star", en: "Star Night", ur: "ستاروں کی رات",
    lineEn: "Small lights shine in the dark.",
    lineUr: "چھوٹی روشنیاں اندھیرے میں چمکتی ہیں۔",
    rewardEn: "You shone bright today.",
    rewardUr: "آج آپ روشن رہے۔" },
  { id: "rain", en: "Rain Day", ur: "بارش کا دن",
    lineEn: "Blessings fall like rain.",
    lineUr: "رحمتیں بارش کی طرح برستی ہیں۔",
    rewardEn: "You gathered blessings today.",
    rewardUr: "آج آپ نے رحمتیں سمیٹیں۔" },
  { id: "heart", en: "Heart Day", ur: "دل کا دن",
    lineEn: "A soft heart is a strong heart.",
    lineUr: "نرم دل مضبوط دل ہوتا ہے۔",
    rewardEn: "Your heart did good today.",
    rewardUr: "آج آپ کے دل نے نیکی کی۔" }
];
function todaysTheme() { return MISSION_THEMES[dayOfYear(new Date()) % MISSION_THEMES.length]; }
function todaysMissions() {
  var doy = dayOfYear(new Date());
  var t = doy % MISSION_THEMES.length; /* theme shifts the pool, so missions vary */
  var qi = (doy + t) % 7, di = (doy + 2 + t) % 7, pi = (doy + 4 + t) % 7, si = (doy + 6 + t) % 4;
  return [
    { type: "quran", typeEn: "Quran", typeUr: "قرآن", points: 10,
      id: "q" + qi, mission: MISSION_POOLS.quran[qi] },
    { type: "dhikr", typeEn: "Dhikr", typeUr: "ذکر", points: 10,
      id: "d" + di, mission: MISSION_POOLS.dhikr[di] },
    { type: "prayer", typeEn: "Prayer & Deeds", typeUr: "نماز اور نیک کام", points: 10,
      id: "p" + pi, mission: MISSION_POOLS.prayer[pi] },
    { type: "sleep", typeEn: "Before Sleep", typeUr: "سونے سے پہلے", points: 10,
      id: "s" + si, mission: MISSION_POOLS.sleep[si] }
  ];
}

/* Prayer times + Qibla — cities with latitude, longitude and standard-time
   UTC offset. Times are calculated offline and labelled approximate; the
   visitor can always set their own times instead. */
const PRAYER_CITIES = [
  { id: "lahore", en: "Lahore", ur: "لاہور", lat: 31.52, lon: 74.36, tz: 5 },
  { id: "karachi", en: "Karachi", ur: "کراچی", lat: 24.86, lon: 67.01, tz: 5 },
  { id: "islamabad", en: "Islamabad", ur: "اسلام آباد", lat: 33.68, lon: 73.05, tz: 5 },
  { id: "makkah", en: "Makkah", ur: "مکہ", lat: 21.42, lon: 39.82, tz: 3 },
  { id: "madinah", en: "Madinah", ur: "مدینہ", lat: 24.47, lon: 39.61, tz: 3 },
  { id: "london", en: "London", ur: "لندن", lat: 51.51, lon: -0.13, tz: 0 },
  { id: "newyork", en: "New York", ur: "نیو یارک", lat: 40.71, lon: -74.01, tz: -5 },
  { id: "jakarta", en: "Jakarta", ur: "جکارتہ", lat: -6.21, lon: 106.85, tz: 7 }
];
const PRAYER_NAMES = [
  { id: "fajr", en: "Fajr", ur: "فجر" },
  { id: "dhuhr", en: "Dhuhr", ur: "ظہر" },
  { id: "asr", en: "Asr", ur: "عصر" },
  { id: "maghrib", en: "Maghrib", ur: "مغرب" },
  { id: "isha", en: "Isha", ur: "عشاء" }
];
const KAABA = { lat: 21.4225, lon: 39.8262 };
