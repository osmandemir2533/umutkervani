import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type LocaleCode = 'tr' | 'en' | 'ar' | 'fa' | 'uz'

type Dict = Record<string, string>

const DICTS: Record<LocaleCode, Dict> = {
  tr: {
    brandSub: 'Balıkesir · İnsani Yardım Derneği',
    navAnasayfa: 'Anasayfa',
    navDuyurular: 'Duyurular',
    siteyeDon: 'Siteye dön',
    navBasvuru: 'Başvuru',
    navBagis: 'Bağış',
    navIletisim: 'İletişim',
    bagisYap: 'Bağış Yap',
    yonetici: 'Yönetici Giriş',
    cikisYap: 'Çıkış Yap',
    paneleGit: 'Panele git',
    heroLead:
      'Allah rızası için hayırda vesile olmak niyetiyle buradayız; Balıkesir’de her ihtiyaç sahibine el uzatmak, gönülleri ferahlatmak ve ümmetin kardeşliğini yaşatmak için çalışıyoruz.',
    muhtacBasvuru: 'Muhtaç başvurusu',
    duyurular: 'Duyurular',
    detayiOku: 'Detayı oku',
    baglantiyaGit: 'Bağlantıya git',
    kapat: 'Kapat',
    basvuruBaslik: 'Muhtaç Başvuru Formu',
    basvuruP1:
      'Allah’ın izniyle ihtiyaç sahiplerine ulaşmak için çalışıyoruz. Başvuru formunu dolduran kardeşlerimizin bilgileri yalnızca yardım süreci için değerlendirilir; ekibimiz durumu inceler, gerektiğinde yerinde tespit eder ve imkânlar ölçüsünde destek sunmaya çalışır.',
    basvuruP2:
      'Doğru ve eksiksiz bilgi vermeniz, yardımı hak edenlere daha hızlı ulaşmamıza vesile olur.',
    basvuruAyetAr: 'فَاسْتَبِقُوا الْخَيْرَاتِ',
    basvuruAyetTr: 'Hayırlı işlerde yarışın. (Bakara 2/148)',
    basvuruFormunaGit: 'Başvuru formuna git',
    iletisimeGec: 'İletişime geç',
    adim1: 'Formu eksiksiz doldurun',
    adim2: 'Ekibimiz başvuruyu inceler',
    adim3: 'Gerekirse yerinde tespit yapılır',
    bagisBaslik: 'Bağış yapın',
    bagisLead:
      'Hayra vesile olan, hayrı işleyen gibidir. Banka uygulamanızdan aşağıdaki IBAN’a transfer yaparak desteğinizi ulaştırabilirsiniz.',
    hayraOrtak: 'Hayra ortak olun',
    bagisSide:
      'Verdiğiniz her destek, bir ailenin yükünü hafifletmeye vesile olabilir. Allah kabul etsin.',
    bagisAyetAr: 'لَن تَنَالُوا الْبِرَّ حَتَّىٰ تُنفِقُوا مِمَّا تُحِبُّونَ',
    bagisAyetTr: 'Sevdiğiniz şeylerden infak etmedikçe iyiliğe eremezsiniz. (Âl-i İmrân 3/92)',
    hesapAdi: 'Hesap adı',
    bankaAdi: 'Banka adı',
    iban: 'IBAN',
    iletisimBaslik: 'İletişim & sosyal medya',
    iletisimLead: 'Her türlü soru, öneri ve yardım talebi için bize yazabilir veya arayabilirsiniz.',
    telefon: 'Telefon',
    eposta: 'E-posta',
    konum: 'Konum',
    haritadaAc: 'Haritada aç',
    footerAbout:
      'Allah rızası için hayırda vesile olmak niyetiyle buradayız; Balıkesir’de her ihtiyaç sahibine el uzatmak, gönülleri ferahlatmak ve ümmetin kardeşliğini yaşatmak için çalışıyoruz.',
    hizliErisim: 'Hızlı erişim',
    navSss: 'SSS',
    yoneticiGiris: 'Yönetici girişi',
    yukariCik: 'Yukarı çık',
    dil: 'Dil',
    temaAcik: 'Açık mod',
    temaKoyu: 'Koyu mod',
    duyuruYok: 'Şu an yayınlanmış duyuru bulunmuyor.',
  },
  en: {
    brandSub: 'Balıkesir · Humanitarian Aid Association',
    navAnasayfa: 'Home',
    navDuyurular: 'Announcements',
    siteyeDon: 'Back to site',
    navBasvuru: 'Application',
    navBagis: 'Donate',
    navIletisim: 'Contact',
    bagisYap: 'Donate',
    yonetici: 'Admin Login',
    cikisYap: 'Sign out',
    paneleGit: 'Go to panel',
    heroLead:
      'Seeking Allah’s pleasure, we strive to reach every person in need in Balıkesir, ease hearts, and live the brotherhood of the ummah through charity.',
    muhtacBasvuru: 'Aid application',
    duyurular: 'Announcements',
    detayiOku: 'Read more',
    baglantiyaGit: 'Open link',
    kapat: 'Close',
    basvuruBaslik: 'Aid Application Form',
    basvuruP1:
      'With Allah’s permission we work to reach those in need. Application details are used only for the aid process; our team reviews each case and may visit when needed.',
    basvuruP2: 'Accurate information helps us reach those who deserve support more quickly.',
    basvuruAyetAr: 'فَاسْتَبِقُوا الْخَيْرَاتِ',
    basvuruAyetTr: 'Race with one another in good works. (Al-Baqarah 2:148)',
    basvuruFormunaGit: 'Go to the form',
    iletisimeGec: 'Contact us',
    adim1: 'Complete the form carefully',
    adim2: 'Our team reviews the application',
    adim3: 'On-site visit if needed',
    bagisBaslik: 'Donate',
    bagisLead:
      'Whoever facilitates a good deed is like the one who does it. You can support us via the IBAN below.',
    hayraOrtak: 'Join in doing good',
    bagisSide: 'Every contribution may ease a family’s burden. May Allah accept it.',
    bagisAyetAr: 'لَن تَنَالُوا الْبِرَّ حَتَّىٰ تُنفِقُوا مِمَّا تُحِبُّونَ',
    bagisAyetTr: 'You will never attain righteousness until you spend from what you love. (Āl ʿImrān 3:92)',
    hesapAdi: 'Account name',
    bankaAdi: 'Bank name',
    iban: 'IBAN',
    navSss: 'FAQ',
    iletisimBaslik: 'Contact & social media',
    iletisimLead: 'For any question, suggestion or aid request, write to us or call.',
    telefon: 'Phone',
    eposta: 'Email',
    konum: 'Location',
    haritadaAc: 'Open in Maps',
    footerAbout:
      'Balıkesir Umut Kervanı Association works seeking Allah’s pleasure to reach those in need.',
    hizliErisim: 'Quick links',
    yoneticiGiris: 'Admin login',
    yukariCik: 'Back to top',
    dil: 'Language',
    temaAcik: 'Light mode',
    temaKoyu: 'Dark mode',
    duyuruYok: 'No announcements published yet.',
  },
  ar: {
    brandSub: 'باليكسير · جمعية الإغاثة الإنسانية',
    navAnasayfa: 'الرئيسية',
    navDuyurular: 'الإعلانات',
    siteyeDon: 'العودة للموقع',
    navBasvuru: 'طلب مساعدة',
    navBagis: 'تبرع',
    navIletisim: 'تواصل',
    bagisYap: 'تبرّع الآن',
    yonetici: 'دخول الإدارة',
    cikisYap: 'تسجيل الخروج',
    paneleGit: 'لوحة التحكم',
    heroLead:
      'نسعى ابتغاء مرضاة الله أن نمدّ يد العون لكل محتاج في باليكسير، ونفرّج الكروب ونحيي أخوة الأمة بالخير.',
    muhtacBasvuru: 'طلب مساعدة',
    duyurular: 'الإعلانات',
    detayiOku: 'اقرأ التفاصيل',
    baglantiyaGit: 'افتح الرابط',
    kapat: 'إغلاق',
    basvuruBaslik: 'نموذج طلب المساعدة',
    basvuruP1:
      'بإذن الله نسعى للوصول إلى المحتاجين. تُستخدم بيانات الاستمارة فقط لعملية المساعدة؛ يراجعها فريقنا وقد يقوم بزيارة ميدانية عند الحاجة.',
    basvuruP2: 'المعلومات الصحيحة تساعدنا على الوصول إلى المستحقين بسرعة أكبر.',
    basvuruAyetAr: 'فَاسْتَبِقُوا الْخَيْرَاتِ',
    basvuruAyetTr: 'فسابقوا إلى الخيرات. (البقرة 2/148)',
    basvuruFormunaGit: 'اذهب إلى النموذج',
    iletisimeGec: 'تواصل معنا',
    adim1: 'املأ النموذج بالكامل',
    adim2: 'يراجع فريقنا الطلب',
    adim3: 'زيارة ميدانية عند الحاجة',
    bagisBaslik: 'تبرّع',
    bagisLead: 'من كان سببًا في الخير فله مثل أجر فاعله. يمكنكم التحويل عبر رقم الآيبان أدناه.',
    hayraOrtak: 'شاركنا في الخير',
    bagisSide: 'كل دعم قد يخفف عبء أسرة. تقبل الله.',
    bagisAyetAr: 'لَن تَنَالُوا الْبِرَّ حَتَّىٰ تُنفِقُوا مِمَّا تُحِبُّونَ',
    bagisAyetTr: 'لن تنالوا البر حتى تنفقوا مما تحبون. (آل عمران 3/92)',
    hesapAdi: 'اسم الحساب',
    bankaAdi: 'اسم البنك',
    iban: 'IBAN',
    navSss: 'الأسئلة',
    iletisimBaslik: 'التواصل ووسائل التواصل',
    iletisimLead: 'لأي سؤال أو اقتراح أو طلب مساعدة يمكنكم مراسلتنا أو الاتصال بنا.',
    telefon: 'الهاتف',
    eposta: 'البريد',
    konum: 'الموقع',
    haritadaAc: 'افتح في الخريطة',
    footerAbout:
      'جمعية أمل كاروان باليكسير للإغاثة الإنسانية تعمل ابتغاء مرضاة الله للوصول إلى المحتاجين.',
    hizliErisim: 'وصول سريع',
    yoneticiGiris: 'دخول الإدارة',
    yukariCik: 'إلى الأعلى',
    dil: 'اللغة',
    temaAcik: 'فاتح',
    temaKoyu: 'داكن',
    duyuruYok: 'لا توجد إعلانات منشورة حالياً.',
  },
  fa: {
    brandSub: 'بالیکسیر · انجمن امداد انسانی',
    navAnasayfa: 'خانه',
    navDuyurular: 'اطلاعیه‌ها',
    siteyeDon: 'بازگشت به سایت',
    navBasvuru: 'درخواست کمک',
    navBagis: 'کمک مالی',
    navIletisim: 'تماس',
    bagisYap: 'کمک کنید',
    yonetici: 'ورود مدیریت',
    cikisYap: 'خروج',
    paneleGit: 'پنل مدیریت',
    heroLead:
      'برای رضای خدا می‌کوشیم در بالیکسیر به هر نیازمندی دست یاری دراز کنیم، دل‌ها را آرام کنیم و اخوت امت را با خیر زنده بداریم.',
    muhtacBasvuru: 'درخواست کمک',
    duyurular: 'اطلاعیه‌ها',
    detayiOku: 'جزئیات را بخوانید',
    baglantiyaGit: 'باز کردن پیوند',
    kapat: 'بستن',
    basvuruBaslik: 'فرم درخواست کمک',
    basvuruP1:
      'به اذن خدا برای رسیدن به نیازمندان کار می‌کنیم. اطلاعات فرم فقط برای روند کمک بررسی می‌شود؛ در صورت نیاز بازدید حضوری انجام می‌شود.',
    basvuruP2: 'اطلاعات درست به ما کمک می‌کند سریع‌تر به مستحقان برسیم.',
    basvuruAyetAr: 'فَاسْتَبِقُوا الْخَيْرَاتِ',
    basvuruAyetTr: 'در کارهای نیک بر یکدیگر سبقت بگیرید. (بقره ۲/۱۴۸)',
    basvuruFormunaGit: 'رفتن به فرم',
    iletisimeGec: 'تماس بگیرید',
    adim1: 'فرم را کامل پر کنید',
    adim2: 'تیم ما درخواست را بررسی می‌کند',
    adim3: 'در صورت نیاز بازدید میدانی',
    bagisBaslik: 'کمک مالی',
    bagisLead: 'هر که وسیله خیر شود مانند انجام‌دهنده آن است. از طریق شماره شبا زیر می‌توانید حمایت کنید.',
    hayraOrtak: 'در خیر شریک شوید',
    bagisSide: 'هر حمایتی می‌تواند بار خانواده‌ای را سبک کند. خدا قبول کند.',
    bagisAyetAr: 'لَن تَنَالُوا الْبِرَّ حَتَّىٰ تُنفِقُوا مِمَّا تُحِبُّونَ',
    bagisAyetTr: 'هرگز به نیکی نمی‌رسید مگر از آنچه دوست دارید انفاق کنید. (آل عمران ۳/۹۲)',
    hesapAdi: 'نام حساب',
    bankaAdi: 'نام بانک',
    iban: 'IBAN',
    navSss: 'پرسش‌ها',
    iletisimBaslik: 'تماس و شبکه‌های اجتماعی',
    iletisimLead: 'برای هر پرسش، پیشنهاد یا درخواست کمک می‌توانید بنویسید یا تماس بگیرید.',
    telefon: 'تلفن',
    eposta: 'ایمیل',
    konum: 'موقعیت',
    haritadaAc: 'باز کردن در نقشه',
    footerAbout:
      'انجمن امدادی بالیکسیر اوموت کاروانی برای رضای خدا در خدمت نیازمندان است.',
    hizliErisim: 'دسترسی سریع',
    yoneticiGiris: 'ورود مدیریت',
    yukariCik: 'بازگشت به بالا',
    dil: 'زبان',
    temaAcik: 'روشن',
    temaKoyu: 'تیره',
    duyuruYok: 'در حال حاضر اطلاعیه‌ای منتشر نشده است.',
  },
  uz: {
    brandSub: 'Balıkesir · Insoniy yordam jamiyati',
    navAnasayfa: 'Bosh sahifa',
    navDuyurular: 'E’lonlar',
    siteyeDon: 'Saytga qaytish',
    navBasvuru: 'Yordam arizasi',
    navBagis: 'Ehson',
    navIletisim: 'Aloqa',
    bagisYap: 'Ehson qiling',
    yonetici: 'Boshqaruv kirishi',
    cikisYap: 'Chiqish',
    paneleGit: 'Panelga',
    heroLead:
      'Alloh rizosi uchun Balıkesirdagi har bir muhtojga qo‘l uzatish, qalblarni yengillashtirish va ummat birodarligini xayr bilan yashatish niyatidamiz.',
    muhtacBasvuru: 'Yordam arizasi',
    duyurular: 'E’lonlar',
    detayiOku: 'Batafsil o‘qing',
    baglantiyaGit: 'Havolaga o‘tish',
    kapat: 'Yopish',
    basvuruBaslik: 'Muhtojlik ariza shakli',
    basvuruP1:
      'Alloh izni bilan muhtojlarga yetib borishga harakat qilamiz. Ariza ma’lumotlari faqat yordam jarayoni uchun ko‘rib chiqiladi.',
    basvuruP2: 'To‘g‘ri ma’lumot berishingiz yordamni tezroq yetkazishga sabab bo‘ladi.',
    basvuruAyetAr: 'فَاسْتَبِقُوا الْخَيْرَاتِ',
    basvuruAyetTr: 'Ezgu ishlarda pishiqing. (Baqara 2/148)',
    basvuruFormunaGit: 'Ariza formasiga o‘tish',
    iletisimeGec: 'Bog‘lanish',
    adim1: 'Formani to‘liq to‘ldiring',
    adim2: 'Jamoamiz arizani ko‘rib chiqadi',
    adim3: 'Zarurat bo‘lsa joyida tekshiruv',
    bagisBaslik: 'Ehson qiling',
    bagisLead: 'Yaxshilikka sabab bo‘lgan kishi uni qilgan kabi. Quyidagi IBAN orqali yordam berishingiz mumkin.',
    hayraOrtak: 'Yaxshilikda sherik bo‘ling',
    bagisSide: 'Har bir yordam oilaning yukini yengillashtirishi mumkin. Alloh qabul qilsin.',
    bagisAyetAr: 'لَن تَنَالُوا الْبِرَّ حَتَّىٰ تُنفِقُوا مِمَّا تُحِبُّونَ',
    bagisAyetTr: 'Sevgan narsangizdan ehson qilmaguningizcha yaxshilikka erisha olmaysiz. (Oli Imron 3/92)',
    hesapAdi: 'Hisob nomi',
    bankaAdi: 'Bank nomi',
    iban: 'IBAN',
    navSss: 'TSS',
    iletisimBaslik: 'Aloqa va ijtimoiy tarmoqlar',
    iletisimLead: 'Har qanday savol, taklif yoki yordam so‘rovi uchun yozing yoki qo‘ng‘iroq qiling.',
    telefon: 'Telefon',
    eposta: 'Email',
    konum: 'Joylashuv',
    haritadaAc: 'Xaritada ochish',
    footerAbout:
      'Balıkesir Umut Kervanı jamiyati Alloh rizosi uchun muhtojlarga yetib borish niyatida ishlaydi.',
    hizliErisim: 'Tezkor kirish',
    yoneticiGiris: 'Boshqaruv kirishi',
    yukariCik: 'Yuqoriga',
    dil: 'Til',
    temaAcik: 'Yorug‘',
    temaKoyu: 'Qorong‘u',
    duyuruYok: 'Hozircha e’lon yo‘q.',
  },
}

const LOCALE_META: Record<LocaleCode, { label: string; dir: 'ltr' | 'rtl' }> = {
  tr: { label: 'TR', dir: 'ltr' },
  en: { label: 'EN', dir: 'ltr' },
  ar: { label: 'AR', dir: 'rtl' },
  fa: { label: 'FA', dir: 'rtl' },
  uz: { label: 'UZ', dir: 'ltr' },
}

type LocaleContextValue = {
  locale: LocaleCode
  setLocale: (code: LocaleCode) => void
  t: (key: string) => string
  dir: 'ltr' | 'rtl'
  locales: typeof LOCALE_META
}

const LocaleContext = createContext<LocaleContextValue | undefined>(undefined)

function isLocale(v: string | null): v is LocaleCode {
  return v === 'tr' || v === 'en' || v === 'ar' || v === 'fa' || v === 'uz'
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(() => {
    const saved = localStorage.getItem('uk-locale')
    return isLocale(saved) ? saved : 'tr'
  })

  const setLocale = useCallback((code: LocaleCode) => {
    setLocaleState(code)
    localStorage.setItem('uk-locale', code)
  }, [])

  const dir = LOCALE_META[locale].dir

  useEffect(() => {
    document.documentElement.lang = locale === 'fa' ? 'fa' : locale
    document.documentElement.setAttribute('data-locale', locale)
  }, [locale])

  const t = useCallback(
    (key: string) => DICTS[locale][key] ?? DICTS.tr[key] ?? key,
    [locale],
  )

  const value = useMemo(
    () => ({ locale, setLocale, t, dir, locales: LOCALE_META }),
    [locale, setLocale, t, dir],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error('useLocale yalnızca LocaleProvider içinde')
  return ctx
}

/*
 * وَمِنْ آيَاتِهِ خَلْقُ السَّمَاوَاتِ وَالْأَرْضِ وَاخْتِلَافُ أَلْسِنَتِكُمْ
 */
