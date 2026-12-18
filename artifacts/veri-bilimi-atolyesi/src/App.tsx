import { useState, type FormEvent } from 'react';
import { Link, Route, Switch, Redirect, useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { useGetCurrentUser, useLoginUser, useLogoutUser, useRegisterUser, useRequestPasswordReset, getGetCurrentUserQueryKey } from '@workspace/api-client-react';
import type { ForgotPasswordInput, LoginInput, RegisterInput, PublicUser } from '@workspace/api-client-react';
import { ArrowDown, ArrowRight, BookOpen, CalendarDays, ChevronDown, FileText, LockKeyhole, LogOut, Search, X } from 'lucide-react';

type EventItem = {
  id: string; title: string; summary: string; topics: string[]; format: string; cost: string;
  publicData: boolean; kind: string; date: string; duration: string; level: string;
};

const events: EventItem[] = [
  { id:'e01',title:'Python ile Veriye İlk Adım',summary:'Veri okuryazarlığından küçük bir analize uzanan, bol uygulamalı başlangıç atölyesi.',topics:['Python','Veri analizi'],format:'Çevrim içi',cost:'Ücretsiz örnek',publicData:true,kind:'Atölye',date:'18 Şubat 2027',duration:'2 gün · 6 saat',level:'Başlangıç' },
  { id:'e02',title:'R ile Kamu Verisini Anlamak',summary:'Açık veri kümelerini keşfedin, temizleyin ve anlaşılır grafiklerle anlatın.',topics:['R','Açık veri'],format:'Hibrit',cost:'Ücretsiz örnek',publicData:true,kind:'Uygulamalı eğitim',date:'02 Mart 2027',duration:'3 oturum',level:'Başlangıç' },
  { id:'e03',title:'SQL ile Veri Sorgulama',summary:'İlişkisel veri tabanlarında aradığınız bilgiye güvenli ve tekrarlanabilir biçimde ulaşın.',topics:['SQL','Veri tabanı'],format:'Çevrim içi',cost:'Ücret bilgisi örnek',publicData:false,kind:'Boot-camp',date:'11 Mart 2027',duration:'4 hafta',level:'Temel' },
  { id:'e04',title:'Yapay Zekâya Sorumlu Başlangıç',summary:'Kamu hizmetlerinde yapay zekâ kullanım alanlarını, sınırlarını ve risklerini birlikte değerlendirin.',topics:['Yapay Zekâ','Etik'],format:'Yüz yüze',cost:'Ücretsiz örnek',publicData:true,kind:'Seminer',date:'24 Mart 2027',duration:'Yarım gün',level:'Her seviye' },
  { id:'e05',title:'Deep Learning Kavramları',summary:'Sinir ağlarının temel fikirlerini görsel örneklerle tanıyın; nerede işe yaradığını tartışın.',topics:['Deep Learning','Yapay Zekâ'],format:'Çevrim içi',cost:'Ücret bilgisi örnek',publicData:true,kind:'Tanıtım dersi',date:'06 Nisan 2027',duration:'2 saat',level:'Orta' },
  { id:'e06',title:'Power BI ile Anlatılabilir Raporlar',summary:'Kamuya açık örnek verilerle sade, erişilebilir ve karar desteği sağlayan raporlar tasarlayın.',topics:['Power BI','Görselleştirme'],format:'Hibrit',cost:'Ücretsiz örnek',publicData:true,kind:'Atölye',date:'15 Nisan 2027',duration:'1 gün',level:'Başlangıç' },
  { id:'e07',title:'Python ile Veri Temizleme',summary:'Eksik, yinelenen ve tutarsız kayıtları sistematik adımlarla ele almayı deneyin.',topics:['Python','Veri analizi'],format:'Çevrim içi',cost:'Ücret bilgisi örnek',publicData:false,kind:'Uygulamalı eğitim',date:'28 Nisan 2027',duration:'2 oturum',level:'Temel' },
  { id:'e08',title:'Açık Veriyle Politika Analizi',summary:'Açık veri kaynaklarından bir soruyu tanımlayın ve bulguları kısa bir anlatıya dönüştürün.',topics:['R','Açık veri','SQL'],format:'Yüz yüze',cost:'Ücretsiz örnek',publicData:true,kind:'Atölye',date:'05 Mayıs 2027',duration:'1 gün',level:'Orta' },
];
const quickTopics = ['Python','R','SQL','Yapay Zeka','Deep Learning','PowerBI'];
const bootcampTrackerPath = `${import.meta.env.BASE_URL}takip.html`;
const normalizeTopic = (value: string) => value
  .normalize('NFD')
  .replace(/\p{M}/gu, '')
  .toLocaleLowerCase('tr-TR')
  .replace(/\s+/g, '');
const audiences = [
  ['01','Kodlama deneyimi olmayan kamu çalışanları','Gündelik iş akışını daha anlaşılır, ölçülebilir bir dijital çözüme dönüştürmek isteyenler.'],
  ['02','Veri ve analiz uzmanları','Saha bilgisini ekiplerin erişebileceği açık ve sürdürülebilir bir araca taşımak isteyenler.'],
  ['03','Yapay zekâyı işine katmak isteyenler','Bir ihtiyacı tanımlayıp teknoloji seçeneklerini sorumlu biçimde değerlendirmek isteyenler.'],
];
const workshops = [
  ['01','Bir soruyu netleştirin','İşinizde karşılığı olan küçük bir ihtiyacı seçin; kim için ve neden önemli olduğunu tarif edin.','İhtiyaç haritası'],
  ['02','Veriyle düşünün','Verinin kaynağını, niteliğini ve güvenli kullanım sınırlarını birlikte değerlendirin.','Veri okuryazarlığı'],
  ['03','İlk çözümünüzü kurun','Uygun araçlarla basit bir analiz, rapor ya da etkileşimli prototip hazırlayın.','Uygulama pratiği'],
  ['04','Sonraki adımı belirleyin','Öğrendiklerinizi paylaşın ve kurum içi koşulları gözeten bir devam planı çıkarın.','Uygulanabilir plan'],
];
const faqs = [
  ['Bu sayfadaki etkinlikler gerçek duyurular mı?','Hayır. Buradaki etkinlikler arama ve keşif deneyimini göstermek için hazırlanmış örnek kartlardır; canlı ilan veya resmî kurum duyurusu değildir.'],
  ['Atölye için kodlama bilmem gerekiyor mu?','Hayır. Başlangıç içerikleri kodlama deneyimi olmayan katılımcıları da düşünerek tasarlanır. Her etkinliğin düzeyi ayrıca kartında belirtilir.'],
  ['Başvurularımı nereden takip edebilirim?','Hesabınızdan Başvurularım sayfasına ulaşabilirsiniz. Başvuru desteği henüz etkin olmadığı için bu bölüm şimdilik boş durumunu gösterir.'],
];

function App() {
  const current = useGetCurrentUser({
    query: { queryKey: getGetCurrentUserQueryKey(), retry: false },
  });
  const user = current.data?.user ?? undefined;
  const [mobileMenu, setMobileMenu] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [topicInput, setTopicInput] = useState('');
  const [topics, setTopics] = useState<string[]>([]);
  const [topicError, setTopicError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const logout = useLogoutUser();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const addTopic = (value: string) => {
    const clean = value.trim();
    if (!clean) { setTopicError('Bir arama terimi yazın'); return; }
    setTopicError('');
    if (!topics.some((item) => normalizeTopic(item) === normalizeTopic(clean))) setTopics((old) => [...old, clean]);
    setTopicInput('');
  };
  const matchingEvents = events.filter((event) => topics.length === 0 || topics.some((selected) => event.topics.some((topic) => normalizeTopic(topic).includes(normalizeTopic(selected)) || normalizeTopic(selected).includes(normalizeTopic(topic)))));
  const doLogout = () => logout.mutate(undefined, { onSettled: () => {
    localStorage.clear(); sessionStorage.clear(); window.location.reload();
  } });

  return <div className="site">
    <header className="wrap topbar" data-testid="site-header">
      <Link className="brand" href="/" aria-label="Veri Bilimi Atölyesi ana sayfa" data-testid="link-home">
         <span className="brand-mark" aria-hidden="true">V</span><span>Veri Bilimi<small><span>Etkinlik ve Boot-Camp</span> <span>Takip Atölyesi</span></small></span>
      </Link>
      <nav className={`navlinks ${mobileMenu ? 'is-open' : ''}`} aria-label="Ana menü" data-testid="navigation-main">
        <a href="#kesfet" onClick={() => setMobileMenu(false)} data-testid="link-nav-kesfet">Etkinlikleri keşfet</a>
        <a href={bootcampTrackerPath} onClick={() => setMobileMenu(false)} data-testid="link-nav-bootcamp-tracker">Bootcamp Takip</a>
        <a href="#atolye" onClick={() => setMobileMenu(false)} data-testid="link-nav-atolye">Atölye</a>
        <a href="#sss" onClick={() => setMobileMenu(false)} data-testid="link-nav-sss">Sık sorulanlar</a>
      </nav>
      <div className="account-wrap">
         <button className="account-button" aria-label={user ? user.fullName : 'Hesabım'} aria-expanded={accountOpen} aria-haspopup="menu" onClick={() => setAccountOpen(!accountOpen)} data-testid="button-account-menu">
          {user ? <><span>{user.fullName}</span><ChevronDown size={15} /></> : <><LockKeyhole size={15} /><span>Hesabım</span><ChevronDown size={15} /></>}
        </button>
        {accountOpen && <div className="account-menu" role="menu" data-testid="menu-account">
          {user ? <><div className="account-user" data-testid="text-account-user">{user.fullName}</div><Link href="/applications" role="menuitem" onClick={() => setAccountOpen(false)} data-testid="link-my-applications"><FileText size={15} />Başvurularım</Link><button role="menuitem" onClick={doLogout} disabled={logout.isPending} data-testid="button-logout"><LogOut size={15} />{logout.isPending ? 'Çıkış yapılıyor…' : 'Çıkış Yap'}</button></> :
            <><Link href="/login" role="menuitem" onClick={() => setAccountOpen(false)} data-testid="link-login">Giriş Yap</Link><Link href="/register" role="menuitem" onClick={() => setAccountOpen(false)} data-testid="link-register">Kayıt Ol</Link></>}
        </div>}
      </div>
      <button className="menu-toggle" aria-label={mobileMenu ? 'Menüyü kapat' : 'Menüyü aç'} aria-expanded={mobileMenu} onClick={() => setMobileMenu(!mobileMenu)} data-testid="button-mobile-menu"><span></span><span></span></button>
    </header>

    <Switch>
      <Route path="/login"><AuthPage type="login" user={user} isLoading={current.isLoading} /></Route>
      <Route path="/register"><AuthPage type="register" user={user} isLoading={current.isLoading} /></Route>
      <Route path="/forgot-password"><AuthPage type="forgot" user={user} isLoading={current.isLoading} /></Route>
      <Route path="/applications">{current.isLoading ? <div className="page-shell"><LoadingState /></div> : user ? <Applications user={user} /> : <Redirect to="/login" />}</Route>
      <Route>
        <main>
          <section className="wrap hero" id="baslangic" aria-labelledby="hero-title" data-testid="section-intro">
            <div className="hero-grid">
              <div>
                <div className="eyebrow">Kamu için uygulamalı öğrenme</div>
                <h1 id="hero-title">Veriyle daha iyi<br /><em>düşünmenin</em> ilk<br />adımı burada.</h1>
                <p className="hero-copy">Kamu çalışanları için veri bilimi öğrenme yollarını, örnek etkinlikleri ve uygulamalı atölye içeriklerini keşfedin. Merakınızı, işinizde karşılığı olan bir pratiğe dönüştürün.</p>
                <div className="hero-actions"><a className="button button-teal" href="#kesfet" data-testid="link-hero-discover">Etkinlikleri keşfet <ArrowRight size={15} /></a><a className="quiet-link" href="#atolye" data-testid="link-hero-workshop">Atölyeyi tanıyın <ArrowDown size={14} /></a></div>
                <p className="hero-note">Bağımsız bir öğrenme alanı. Her seviyeye açık, resmî kurum duyurusu değildir.</p>
              </div>
           <div className="hero-art" aria-label="Öğrenme sürecini temsil eden örnek arayüz" data-testid="illustration-app-preview">
                <div className="floating-tag one"><span>VERİYLE DÜŞÜN</span>İyi soru, ilk adım</div>
               <div className="app-window"><div className="window-top"><i></i><i></i><i></i><span className="window-title">KEŞİF DEFTERİ · ÖRNEK</span></div><div className="window-body"><div className="window-label">Birlikte öğrenme rotası</div><div className="window-head">Sorudan içgörüye.</div><div className="learning-steps"><div><b>İhtiyaç</b><span>Doğru soruyu bulun</span></div><div><b>Veri</b><span>Kaynağı keşfedin</span></div><div><b>Uygulama</b><span>Sonucu paylaşın</span></div></div></div></div>
                <div className="floating-tag two"><span>UYGULAMALI</span>Bir sonraki adım sizin</div>
              </div>
            </div>
          </section>
          <div className="ribbon" aria-label="Atölye ilkeleri" data-testid="strip-atolye-ozellikleri"><div className="wrap ribbon-inner">{['Öğrenirken uygulayın','Kamusal faydayı gözetin','Her seviyeye açık','Bağımsız öğrenme alanı'].map((label) => <span className="ribbon-item" key={label}><i className="ribbon-dot" />{label}</span>)}</div></div>

          <section className="section finder" id="kesfet" aria-labelledby="finder-heading" data-testid="section-event-finder">
            <div className="wrap">
              <div className="section-head"><div><div className="eyebrow">Konuya göre keşfet</div><h2 id="finder-heading">Öğrenme rotanızı bulun.</h2></div><p>İlgi duyduğunuz başlıkları ekleyin. Size uygun örnek etkinlikleri birlikte süzelim.</p></div>
              <div className="finder-shell">
                <div className="finder-top"><div><h3>Bir konu yazın ya da seçin</h3><p>Birden fazla konu ekleyebilirsiniz. Seçimlerinizi x düğmesiyle kaldırın.</p></div><Search size={22} color="#008da9" aria-hidden="true" /></div>
                <p className="sample-note" data-testid="notice-sample-events"><BookOpen size={16} aria-hidden="true" /><span><strong>Örnek içerik bilgilendirmesi:</strong> Aşağıdaki etkinlik kartları keşif deneyimini göstermek için hazırlanmış temsili örneklerdir; canlı ilan veya resmî kurum duyurusu değildir.</span></p>
                <form className="topic-form" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); addTopic(topicInput); }} data-testid="form-topic-search">
                  <label htmlFor="topic-search" className="sr-only">Aranacak konu</label><input id="topic-search" className="topic-input" value={topicInput} onChange={(event) => { setTopicInput(event.target.value); if (topicError) setTopicError(''); }} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addTopic(topicInput); } }} placeholder="Örn. Python, açık veri…" data-testid="input-topic-search" />
                  <button className="topic-add" type="submit" data-testid="button-add-topic">Konu ekle</button>
                </form>
                {topicError && <p className="topic-error" role="alert" data-testid="error-topic-search">{topicError}</p>}
                <span className="quick-label">Hızlı konular</span>
                <div className="quick-topics">{quickTopics.map((topic) => <button type="button" className="quick-topic" key={topic} onClick={() => addTopic(topic)} data-testid={`button-quick-topic-${topic.toLocaleLowerCase().replaceAll(' ','-')}`}>{topic}</button>)}</div>
                {topics.length > 0 && <div className="selected-topics" aria-label="Seçilen konular" data-testid="list-selected-topics">{topics.map((topic) => <span className="topic-chip" key={topic} data-testid={`chip-topic-${topic.toLocaleLowerCase().replaceAll(' ','-')}`}>{topic}<button type="button" aria-label={`${topic} konusunu kaldır`} onClick={() => setTopics((old) => old.filter((item) => item !== topic))} data-testid={`button-remove-topic-${topic.toLocaleLowerCase().replaceAll(' ','-')}`}><X size={13} /></button></span>)}</div>}
              </div>
              <div className="filter-row"><span className="filter-count" data-testid="text-event-count">{matchingEvents.length} örnek etkinlik</span>{topics.length > 0 && <button className="clear-topics" type="button" onClick={() => setTopics([])} data-testid="button-clear-topics">Seçimleri temizle</button>}</div>
               {matchingEvents.length ? <div className="event-grid" data-testid="grid-events">{matchingEvents.map((event) => <button className="event-card" key={event.id} type="button" onClick={() => setSelectedEvent(event)} aria-label={`${event.title} ayrıntılarını aç`} data-testid={`card-event-${event.id}`}>
                 <div className="event-card-top"><span className="event-kind">{event.kind}</span><span className="event-format">{event.format}</span></div><div className="event-badges"><span className="event-badge">{event.cost.startsWith('Ücretsiz') ? 'Ücretsiz · örnek' : 'Ücret bilgisi · örnek'}</span>{event.publicData && <span className="event-badge event-badge-public">Kamuda Veri · örnek</span>}</div><h4>{event.title}</h4><p>{event.summary}</p><div className="event-topics">{event.topics.slice(0,2).map((topic) => <span key={topic}>{topic}</span>)}</div><div className="event-meta"><span><CalendarDays size={13} /> {event.date}</span><span>Ayrıntılar <ArrowRight size={13} /></span></div>
               </button>)}</div> : <div className="empty-result" role="status" data-testid="empty-event-results"><strong>Bu etiketlerle uyumlu etkinlik bulamadık. Yeni bir etiket ekleyin.</strong></div>}
            </div>
          </section>

          <section className="section audience" id="atolye" aria-labelledby="audience-title" data-testid="section-audience"><div className="wrap"><div className="section-head"><div><div className="eyebrow">Kimler için?</div><h2 id="audience-title">Veriyle çalışmak isteyen herkes için.</h2></div><p>Bu atölye, kamu hizmetlerinde veriyi daha bilinçli kullanmak isteyen farklı roller için güvenli ve destekleyici bir başlangıç alanı sunar.</p></div><div className="audience-grid">{audiences.map(([n,title,text]) => <article className="audience-card" key={n} data-testid={`card-audience-${n}`}><span className="number">{n} / KATILIMCI</span><h3>{title}</h3><p>{text}</p></article>)}</div></div></section>
          <section className="section journey" id="oturumlar" aria-labelledby="journey-title" data-testid="section-learning-path"><div className="wrap"><div className="section-head"><div><div className="eyebrow">Öğrenme yaklaşımı</div><h2 id="journey-title">Sorudan, işe yarayan bir pratiğe.</h2></div><p>Küçük ve anlaşılır adımlarla ilerleyin. Her aşamada kamusal faydayı, veri güvenliğini ve erişilebilirliği göz önünde tutun.</p></div><div className="session-list">{workshops.map(([n,title,text,tag]) => <article className="session" key={n} data-testid={`session-${n}`}><div className="session-num">{n}</div><div><h3>{title}</h3><p>{text}</p></div><span className="session-tag">{tag}</span></article>)}</div></div></section>
          <section className="section benefits" aria-labelledby="benefit-title" data-testid="section-benefits"><div className="wrap benefit-layout"><div className="benefit-intro"><div className="eyebrow">Atölyeden geriye</div><h2 id="benefit-title">Sadece bilgi değil, bir sonraki adım.</h2><p>Öğrendiklerinizi gerçek iş ihtiyacınızla birleştirip, neyin mümkün olduğunu daha net görün.</p></div><div className="benefit-list">{[['01','Veri okuryazarlığı','Kaynakları, sınırlılıkları ve verinin ne söylediğini daha bilinçli değerlendirin.'],['02','Uygulama pratiği','Küçük bir analiz veya raporu baştan sona oluşturmayı deneyin.'],['03','Sorumlu teknoloji','Gizlilik, güvenlik ve erişilebilirlik ilkelerini çözümün parçası yapın.']].map(([n,title,text]) => <article className="benefit" key={n} data-testid={`benefit-${n}`}><span className="benefit-index">{n}</span><div><h3>{title}</h3><p>{text}</p></div></article>)}</div></div></section>
          <section className="section faq" id="sss" aria-labelledby="faq-title" data-testid="section-faq"><div className="wrap faq-layout"><div className="faq-intro"><div className="eyebrow">Aklınıza takılanlar</div><h2 id="faq-title">Başlamadan önce.</h2><p>Keşif alanı ve öğrenme yaklaşımı hakkında kısa yanıtlar.</p></div><div className="faq-list">{faqs.map(([question,answer],index) => <div className="faq-item" key={question} data-testid={`faq-item-${index+1}`}><button className="faq-question" aria-expanded={openFaq===index} aria-controls={`faq-answer-${index}`} onClick={() => setOpenFaq(openFaq===index?null:index)} data-testid={`button-faq-${index+1}`}><span>{question}</span><span aria-hidden="true">+</span></button>{openFaq===index && <div className="faq-answer" id={`faq-answer-${index}`} data-testid={`answer-faq-${index+1}`}>{answer}</div>}</div>)}</div></div></section>
          <section className="cta-band" data-testid="section-account-cta"><div className="wrap cta-inner"><div><h2>Öğrenme yolculuğunuzu kendi hesabınızda takip edin.</h2><p>Hesap açmak örnek etkinlikleri keşfetmek için gerekli değildir.</p></div><Link href={user ? '/applications' : '/register'} className="button button-teal" data-testid="link-account-cta">{user ? 'Başvurularım' : 'Kayıt ol'} <ArrowRight size={15} /></Link></div></section>
        </main>
      </Route>
    </Switch>
    <footer className="footer" data-testid="site-footer"><div className="wrap footer-inner"><span>Veri Bilimi Atölyesi</span><span className="footer-note">Kamu çalışanlarının veri bilimi öğrenmesini desteklemek üzere hazırlanmış bağımsız bir öğrenme alanıdır. Belirli bir kurumun resmî duyurusu değildir. Etkinlik içerikleri temsili örneklerdir.</span></div></footer>
    {selectedEvent && <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedEvent(null); }} data-testid="overlay-event-detail"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="event-detail-title" data-testid="dialog-event-detail"><button className="modal-close" onClick={() => setSelectedEvent(null)} aria-label="Etkinlik ayrıntılarını kapat" data-testid="button-close-event-detail"><X size={18} /></button><div className="eyebrow">{selectedEvent.kind} · ÖRNEK</div><h2 id="event-detail-title" data-testid="text-event-detail-title">{selectedEvent.title}</h2><p className="modal-copy">{selectedEvent.summary}</p><p className="sample-note"><BookOpen size={16} /><span>Bu kart temsili bir örnektir; güncel etkinlik ilanı veya resmî duyuru değildir.</span></p><div className="detail-tags">{selectedEvent.topics.map((topic) => <span key={topic}>{topic}</span>)}</div><div className="detail-grid"><div className="detail-item"><span>Tarih örneği</span><strong>{selectedEvent.date}</strong></div><div className="detail-item"><span>Biçim</span><strong>{selectedEvent.format}</strong></div><div className="detail-item"><span>Süre</span><strong>{selectedEvent.duration}</strong></div><div className="detail-item"><span>Düzey</span><strong>{selectedEvent.level}</strong></div><div className="detail-item"><span>Ücret bilgisi</span><strong>{selectedEvent.cost}</strong></div><div className="detail-item"><span>Açık veri kullanımı</span><strong>{selectedEvent.publicData ? 'Örnek içerikte var' : 'Örnek içerikte belirtilmemiş'}</strong></div></div><button className="button button-outline" onClick={() => setSelectedEvent(null)} data-testid="button-dismiss-event-detail">Listeye dön</button></div></div>}
  </div>;
}

function AuthPage({ type, user, isLoading }: { type: 'login'|'register'|'forgot'; user?: PublicUser; isLoading: boolean }) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const login = useLoginUser();
  const register = useRegisterUser();
  const forgot = useRequestPasswordReset();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  if (isLoading) return <div className="page-shell"><LoadingState /></div>;
  if (user && type !== 'forgot') return <Redirect to="/applications" />;
  const title = type === 'login' ? 'Giriş yapın.' : type === 'register' ? 'Hesabınızı oluşturun.' : 'Şifrenizi sıfırlayın.';
  const intro = type === 'login' ? 'Hesabınıza erişmek için e-posta adresinizi ve şifrenizi girin.' : type === 'register' ? 'Öğrenme alanında kullanmak üzere temel hesap bilgilerinizi ekleyin.' : 'Hesabınızın e-posta adresini yazın. Size her durumda aynı bilgilendirme gösterilir.';
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setNotice('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') || '').trim();
    if (type === 'login') {
      const data: LoginInput = { email, password: String(form.get('password') || '') };
      login.mutate({ data }, { onSuccess: (loggedIn) => { queryClient.setQueryData(getGetCurrentUserQueryKey(), loggedIn); setLocation('/applications'); }, onError: () => setError('E-posta veya şifre hatalı.') });
    } else if (type === 'register') {
      const fullName = String(form.get('fullName') || '').trim();
      const institution = String(form.get('institution') || '').trim();
      const password = String(form.get('password') || '');
      if (!fullName) { setError('Ad Soyad zorunludur'); return; }
      if (!institution) { setError('Kurum Adı zorunludur'); return; }
      if (!email) { setError('E-posta zorunludur'); return; }
      if (!password) { setError('Şifre zorunludur'); return; }
      if (password.length < 8) { setError('Şifre en az 8 karakter olmalı'); return; }
      const confirmPassword = String(form.get('confirmPassword') || '');
      if (!confirmPassword) { setError('Şifre Tekrar zorunludur'); return; }
      if (password !== confirmPassword) { setError('Şifreler eşleşmiyor.'); return; }
      if (!form.get('consent')) { setError('Devam etmek için onay kutusunu işaretleyin'); return; }
      const data: RegisterInput = { fullName, institution, email, password, consent: true };
      register.mutate({ data }, { onSuccess: (registered) => { queryClient.setQueryData(getGetCurrentUserQueryKey(), registered); setLocation('/applications'); }, onError: () => setError('Kayıt tamamlanamadı. Bilgilerinizi kontrol edip yeniden deneyin.') });
    } else {
      const data: ForgotPasswordInput = { email };
      forgot.mutate({ data }, { onSettled: () => setNotice('Bu adres kayıtlıysa şifre sıfırlama bağlantısı gönderdik.') });
    }
  };
  const pending = login.isPending || register.isPending || forgot.isPending;
  return <main className="page-shell" data-testid={`page-${type}`}>
    <div className="auth-layout">
      <aside className="auth-aside"><div><div className="eyebrow">Veri Bilimi Atölyesi</div><h1>Öğrenmek, birlikte düşünmekle başlar.</h1><p>Kamu çalışanları için bağımsız, pratik ve kapsayıcı bir veri bilimi öğrenme alanı.</p></div><div className="auth-aside-bottom">Bu site herhangi bir kamu kurumunu temsil etmez. Etkinlik kartları keşif için hazırlanmış örneklerdir.</div></aside>
      <section className="auth-form-wrap" aria-labelledby="auth-title"><h2 id="auth-title">{title}</h2><p className="form-intro">{intro}</p>
        {notice && <p className="form-success" role="status" data-testid="status-forgot-password">{notice}</p>}
        {error && <p className="form-error" role="alert" data-testid="error-auth-form">{error}</p>}
        <form onSubmit={handleSubmit} noValidate data-testid={`form-${type}`}>
           {type === 'register' && <><div className="field"><label htmlFor="fullName">Ad Soyad</label><input id="fullName" name="fullName" autoComplete="name" data-testid="input-full-name" /></div><div className="field"><label htmlFor="institution">Kurum Adı</label><input id="institution" name="institution" autoComplete="organization" data-testid="input-institution" /></div></>}
          <div className="field"><label htmlFor="email">E-posta</label><input id="email" name="email" type="email" autoComplete="email" data-testid="input-email" /></div>
          {type !== 'forgot' && <div className="field"><label htmlFor="password">Şifre</label><input id="password" name="password" type="password" autoComplete={type === 'login' ? 'current-password' : 'new-password'} data-testid="input-password" /></div>}
           {type === 'register' && <><div className="field"><label htmlFor="confirmPassword">Şifre Tekrar</label><input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" data-testid="input-password-confirm" /></div><label className="consent"><input type="checkbox" name="consent" data-testid="checkbox-consent" /><span>Aydınlatma metnini okudum, bilgilerimin üyelik amacıyla işlenmesini onaylıyorum.</span></label></>}
          <button type="submit" className="button button-teal auth-submit" disabled={pending} data-testid={`button-submit-${type}`}>{pending ? 'İşleniyor…' : type === 'login' ? 'Giriş Yap' : type === 'register' ? 'Hesap oluştur' : 'Bilgilendirme al'} <ArrowRight size={15} /></button>
        </form>
        <div className="form-links">
          {type === 'login' ? <><Link href="/forgot-password" data-testid="link-forgot-password">Şifremi unuttum</Link><Link href="/register" data-testid="link-to-register">Hesabınız yok mu? Kayıt olun</Link></> :
            type === 'register' ? <Link href="/login" data-testid="link-to-login">Zaten hesabınız var mı? Giriş yapın</Link> : <Link href="/login" data-testid="link-back-login">Giriş ekranına dön</Link>}
        </div>
        {type === 'forgot' && <p className="privacy-note" data-testid="text-reset-disclaimer">Sunucu şu anda e-posta gönderimi yapmaz. Bu ekran yalnızca isteği alır ve kayıtlı olup olmadığını açıklamaz.</p>}
      </section>
    </div>
  </main>;
}

function LoadingState() {
  return <div className="auth-loading" aria-label="Yükleniyor" data-testid="loading-account"><div className="skeleton" style={{width:'34%'}} /><div className="skeleton" style={{width:'78%',height:28}} /><div className="skeleton" style={{width:'59%'}} /></div>;
}

function Applications({ user }: { user: PublicUser }) {
  return <main className="page-shell" data-testid="page-applications"><section className="applications-panel"><div className="applications-head"><div><div className="eyebrow">Hesap alanı</div><h1>Başvurularım</h1><p data-testid="text-applications-owner">{user.fullName} · {user.institution}</p></div><FileText size={28} color="#008da9" aria-hidden="true" /></div><div className="empty-applications"><div className="empty-icon"><CalendarDays size={25} /></div><h2>Henüz başvuru kaydı yok.</h2><p>Başvuru yönetimi henüz desteklenmiyor. Bu alan, başvurular özelliği kullanıma açıldığında kayıtlarınızı gösterecek.</p><Link href="/#kesfet" className="button button-teal" data-testid="link-explore-from-applications">Örnek etkinlikleri keşfet <ArrowRight size={15} /></Link></div></section></main>;
}

export default App;
