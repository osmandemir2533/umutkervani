import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '../../shared/components/Reveal'
import { ILETISIM, SITE_LEGAL_NAME, SITE_NAME } from './siteContent'
import { goHomeAndScrollTo } from './scrollToSection'

type AccordionItem = {
  id: string
  title: string
  body: ReactNode
}

const INSTALL_STEPS: { title: string; text: ReactNode; img: string; alt: string }[] = [
  {
    title: '1. Adım — Siteyi Chrome’da açın',
    text: (
      <>
        Telefondaki <strong>Chrome</strong> uygulamasıyla{' '}
        <a
          href="https://balikesirumutkervani.com"
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-[var(--uk-green)] underline underline-offset-2"
        >
          balikesirumutkervani.com
        </a>{' '}
        adresine girin. Sağ üstteki <strong>üç nokta (⋮)</strong> menüsüne dokunun.
      </>
    ),
    img: 'https://i.imgur.com/GnFwaDJ.jpeg',
    alt: 'Chrome menüsünden üç nokta seçimi',
  },
  {
    title: '2. Adım — Menüyü aşağı kaydırın',
    text: (
      <>
        Açılan menüde seçenekleri <strong>aşağı doğru kaydırarak</strong> ilerleyin. Uygulama
        yükleme ile ilgili satırlar menünün alt kısmında yer alır.
      </>
    ),
    img: 'https://i.imgur.com/miO4uj2.jpeg',
    alt: 'Chrome menüsünü aşağı kaydırma',
  },
  {
    title: '3. Adım — Yükle / kısayol oluştur',
    text: (
      <>
        Listeden <strong>“Yükle”</strong> veya <strong>“Kısayol oluştur”</strong> seçeneğine
        dokunun. Cihazınıza göre yazım biraz farklı görünebilir; ikisi de aynı işe yarar.
      </>
    ),
    img: 'https://i.imgur.com/2TUYesF.jpeg',
    alt: 'Yükle ve kısayol oluştur seçenekleri',
  },
  {
    title: '4. Adım — Uygulama olarak yükleyin',
    text: (
      <>
        Gelen pencerede <strong>“Sayfayı uygulama olarak yükle”</strong> (veya benzeri)
        seçeneğini onaylayın. Kısa bir süre sonra site, telefonunuzun uygulama listesinde
        diğer uygulamalar gibi görünecektir. Ana ekrandan tek dokunuşla açabilirsiniz.
      </>
    ),
    img: 'https://i.imgur.com/3rDYHkL.jpeg',
    alt: 'Sayfayı uygulama olarak yükle onayı',
  },
]

function Accordion({
  item,
  open,
  onToggle,
}: {
  item: AccordionItem
  open: boolean
  onToggle: () => void
}) {
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open || !boxRef.current) return
    const el = boxRef.current
    const t = window.setTimeout(() => {
      const sticky = document.querySelector('.uk-public .sticky')
      const headerH = sticky ? sticky.getBoundingClientRect().height : 80
      const y = el.getBoundingClientRect().top + window.scrollY - headerH - 8
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' })
    }, 80)
    return () => window.clearTimeout(t)
  }, [open])

  return (
    <div
      ref={boxRef}
      className="overflow-hidden rounded-2xl border border-[var(--uk-green)]/15 bg-[var(--uk-surface)]"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-4 text-left sm:px-5"
      >
        <span className="font-brand text-base font-bold text-[var(--uk-green)] sm:text-lg">
          {item.title}
        </span>
        <span
          className={[
            'inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--uk-green)]/25 text-[var(--uk-green)] transition',
            open ? 'rotate-180 bg-[var(--uk-green)]/10' : 'bg-[var(--uk-sand)]',
          ].join(' ')}
          aria-hidden
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M6 9l6 6 6-6"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>
      {open && (
        <div className="border-t border-[var(--uk-green)]/10 px-4 py-4 text-sm leading-relaxed text-justify text-[var(--uk-ink)] sm:px-5 sm:py-5">
          {item.body}
        </div>
      )}
    </div>
  )
}

export default function SssPage() {
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [])

  function goToBagisSection(e: MouseEvent<HTMLAnchorElement>) {
    e.preventDefault()
    // Header’daki “Bağış Yap” ile aynı davranış
    goHomeAndScrollTo('bagis')
  }

  const items: AccordionItem[] = [
    {
      id: 'biz-kimiz',
      title: 'Biz kimiz?',
      body: (
        <div className="space-y-3 text-[var(--uk-muted)]">
          <p>
            <strong className="text-[var(--uk-ink)]">{SITE_NAME}</strong>, Balıkesir’de faaliyet
            gösteren bir insani yardım ve eğitim-kültür derneğidir. Resmî adımız{' '}
            <strong className="text-[var(--uk-ink)]">{SITE_LEGAL_NAME}</strong> çerçevesinde;
            ihtiyaç sahibi ailelere gıda, giyim, nakdi destek, eğitim ve benzeri yardımlarla
            ulaşmaya çalışırız.
          </p>
          <p>
            Çalışmalarımız <strong className="text-[var(--uk-ink)]">Balıkesir özelinde</strong>{' '}
            yürür. İhtiyaç sahibi kardeşlerimiz bize başvurur; ekibimiz başvuruyu inceler, gerekirse
            evlerine giderek durumu yerinde tespit eder ve hayırseverlerle ihtiyaç sahipleri arasında
            gönül bağı kurarız. Amacımız; Allah rızası için her ihtiyaç sahibine el uzatmak,
            gönülleri ferahlatmak ve ümmetin kardeşliğini yaşatmaktır.
          </p>
          <p>
            Umut Kervanı ailesinin bir parçası olarak aynı hayır niyetiyle; yerel ihtiyaçlara hızlı
            ve düzenli cevap vermeyi hedefleriz. Genel web sitemizden derneğin diğer faaliyetlerini
            ve haberlerini de takip edebilirsiniz:
          </p>
          <p className="text-left">
            <a
              href="https://umutkervani.org.tr/"
              target="_blank"
              rel="noreferrer"
              className="inline-block font-semibold text-[var(--uk-green)] underline underline-offset-2 whitespace-nowrap"
            >
              https://umutkervani.org.tr/
            </a>
          </p>
        </div>
      ),
    },
    {
      id: 'basvuru',
      title: 'Muhtaç başvuru formu nedir, nasıl başvururum?',
      body: (
        <div className="space-y-3 text-[var(--uk-muted)]">
          <p>
            Muhtaç başvuru formu; Balıkesir’de yardım talebinde bulunmak isteyen kişilerin kişisel
            ve ihtiyaç bilgilerini derneğimize ilettiği çevrimiçi formdur. Formu doldurduktan sonra
            ekibimiz başvuruyu inceler; gerektiğinde saha ziyareti planlanır.
          </p>
          <p>
            Başvurmak için aşağıdaki bağlantıyı kullanabilirsiniz:
          </p>
          <p>
            <Link
              to="/basvuru"
              className="font-semibold text-[var(--uk-green)] underline underline-offset-2"
            >
              Muhtaç başvuru formuna git →
            </Link>
          </p>
        </div>
      ),
    },
    {
      id: 'iletisim-sorun',
      title: 'Bir sorunum var; kime ulaşayım?',
      body: (
        <div className="space-y-3 text-[var(--uk-muted)]">
          <p>
            Yardım süreci, başvuru durumu veya dernek işleyişiyle ilgili sorularınız için dernek
            yetkilisiyle iletişime geçebilirsiniz.
          </p>
          <p>
            <strong className="text-[var(--uk-ink)]">Yetkili:</strong> Mehdi Demir
            <br />
            <strong className="text-[var(--uk-ink)]">Telefon:</strong>{' '}
            <a
              href={`tel:${ILETISIM.telefon.replace(/\s/g, '')}`}
              className="font-semibold text-[var(--uk-green)] underline underline-offset-2"
            >
              {ILETISIM.telefon}
            </a>
          </p>
          <p className="text-xs">
            Siteyle ilgili teknik eksik, hata veya öneriler için geliştirici iletişim sayfasına
            bakabilirsiniz (aşağıdaki ilgili madde).
          </p>
        </div>
      ),
    },
    {
      id: 'adres',
      title: 'Yerimiz nerede?',
      body: (
        <div className="space-y-3 text-[var(--uk-muted)]">
          <p>
            <strong className="text-[var(--uk-ink)]">Adres:</strong>
            <br />
            {ILETISIM.adresSatir}
          </p>
          <p>
            <a
              href={ILETISIM.mapsLink}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[var(--uk-green)] underline underline-offset-2"
            >
              Haritada aç →
            </a>
          </p>
          <div className="overflow-hidden rounded-xl border border-[var(--uk-green)]/15">
            <iframe
              title="Dernek konumu"
              src={ILETISIM.mapEmbedUrl}
              className="h-56 w-full border-0 sm:h-64"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      ),
    },
    {
      id: 'bagis',
      title: 'Nasıl bağış yapabilirim?',
      body: (
        <div className="space-y-3 text-[var(--uk-muted)]">
          <p>
            Ana sayfadaki <strong className="text-[var(--uk-ink)]">Bağış Yap</strong> bölümünden
            hesap adı, banka adı ve IBAN bilgilerine ulaşabilirsiniz. IBAN’ı seçip kopyalayarak
            bankanız üzerinden bağışınızı iletebilirsiniz.
          </p>
          <p>
            <a
              href="/#/"
              onClick={goToBagisSection}
              className="cursor-pointer font-semibold text-[var(--uk-green)] underline underline-offset-2"
            >
              Bağış bilgilerine git →
            </a>
          </p>
        </div>
      ),
    },
    {
      id: 'install',
      title: 'Sitemizi telefona uygulama olarak nasıl yüklerim?',
      body: (
        <div className="space-y-6">
          <p className="text-[var(--uk-muted)]">
            Aşağıdaki adımları sırayla takip ederek Balıkesir Umut Kervanı sitesini Android
            telefonunuza uygulama gibi ekleyebilirsiniz. Böylece tarayıcıya girmeden ana
            ekrandan hızlıca açarsınız.
          </p>
          {INSTALL_STEPS.map((step) => (
            <div key={step.title} className="space-y-3">
              <h3 className="font-semibold text-[var(--uk-ink)]">{step.title}</h3>
              <p className="text-[var(--uk-muted)]">{step.text}</p>
              <img
                src={step.img}
                alt={step.alt}
                loading="lazy"
                decoding="async"
                className="w-full max-w-md rounded-xl border border-[var(--uk-green)]/15 shadow-sm"
              />
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 'gelistirici',
      title: 'Siteyle ilgili eksik, sorun ve önerileriniz',
      body: (
        <div className="space-y-3 text-[var(--uk-muted)]">
          <p>
            Siteyle alakalı eksik, sorun veya önerileriniz için aşağıdaki bağlantıdan
            geliştiricinin iletişim sayfasına ulaşabilirsiniz.
          </p>
          <p>
            <a
              href="https://osmandemir2533.github.io/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[var(--uk-green)] underline underline-offset-2 break-all"
            >
              https://osmandemir2533.github.io/
            </a>
          </p>
        </div>
      ),
    },
  ]

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <Reveal direction="up">
        <div className="uk-public-section-head mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--uk-gold-text)]">
            Yardım
          </p>
          <h1 className="font-brand text-3xl font-bold text-[var(--uk-green)] sm:text-4xl">
            Sıkça Sorulan Sorular
          </h1>
          <div className="uk-ornament w-28" />
        </div>
      </Reveal>

      <div className="space-y-3">
        {items.map((item) => (
          <Accordion
            key={item.id}
            item={item}
            open={openId === item.id}
            onToggle={() => setOpenId((cur) => (cur === item.id ? null : item.id))}
          />
        ))}
      </div>
    </div>
  )
}
