/* ============================================================
   Strings of the sign-in screen and "Genel bakış".
   Other screens keep their strings in their own files here.
   ============================================================ */
import type { ActivityRecord } from "@/lib/cms/schema";
import type { TranslationArea } from "@/lib/cms/services/overview";
import type { Strings } from "./index";

export const LOGIN: Strings<{
  title: string;
  subtitle: string;
  email: string;
  emailPlaceholder: string;
  password: string;
  remember: string;
  forgot: string;
  submit: string;
  showPassword: string;
  hidePassword: string;
  errors: { invalid: string; rateLimited: string; notConfigured: string; missing: string };
  forgotLocal: string;
  forgotSent: string;
  forgotNeedEmail: string;
}> = {
  tr: {
    title: "Panele giriş yap",
    subtitle: "Site içeriğini düzenlemek için hesabınla giriş yap.",
    email: "E-posta",
    emailPlaceholder: "ad@alanadi.com",
    password: "Şifre",
    remember: "Beni hatırla",
    forgot: "Şifremi unuttum",
    submit: "Giriş yap",
    showPassword: "Şifreyi göster",
    hidePassword: "Şifreyi gizle",
    errors: {
      invalid: "E-posta ya da şifre hatalı.",
      rateLimited: "Çok fazla deneme yapıldı. {minutes} dakika sonra yeniden dene.",
      notConfigured: "Panel hesabı henüz kurulmadı. Proje klasöründe “npm run panel:setup” komutunu çalıştır.",
      missing: "E-posta adresini ve şifreni gir.",
    },
    forgotLocal: "Şifreni sıfırlamak için proje klasöründe “npm run panel:setup” komutunu çalıştır. Kendi şifreni belirlemek için sonuna “-- --password” ekle.",
    forgotSent: "Hesap kayıtlıysa sıfırlama bağlantısı e-postana gönderildi.",
    forgotNeedEmail: "Önce e-posta adresini yaz.",
  },
  en: {
    title: "Sign in to the panel",
    subtitle: "Sign in with your account to edit the site content.",
    email: "Email",
    emailPlaceholder: "name@domain.com",
    password: "Password",
    remember: "Remember me",
    forgot: "Forgot password",
    submit: "Sign in",
    showPassword: "Show password",
    hidePassword: "Hide password",
    errors: {
      invalid: "The email or password is wrong.",
      rateLimited: "Too many attempts. Try again in {minutes} minutes.",
      notConfigured: "The panel account is not set up yet. Run “npm run panel:setup” in the project folder.",
      missing: "Enter your email and password.",
    },
    forgotLocal: "To reset your password, run “npm run panel:setup” in the project folder. Add “-- --password” to choose your own.",
    forgotSent: "If the account exists, a reset link was sent to your email.",
    forgotNeedEmail: "Type your email address first.",
  },
};

type ActivityAction = ActivityRecord["action"];

export const OVERVIEW: Strings<{
  title: string;
  description: string;
  publish: string;
  published: string;
  pendingBanner: string;
  pendingNever: string;
  upToDate: string;
  nothingYet: string;
  seeChanges: string;
  notWired: string;
  stats: {
    publishedProjects: string;
    publishedNote: string;
    archivedProjects: string;
    archivedNote: string;
    archivedNone: string;
    missingTranslations: string;
    missingNote: string;
    missingNone: string;
    missingImages: string;
    missingImagesNote: string;
    missingImagesNone: string;
  };
  readiness: {
    title: string;
    empty: string;
    levels: { warning: string; todo: string; done: string };
    missingCovers: { title: string; text: string; action: string };
    projectTranslation: { title: string; text: string; action: string };
    homeTranslation: { title: string; text: string; action: string };
    seoTooLong: { title: string; text: string; action: string; fields: { seoTitle: string; description: string } };
    projectReady: { title: string };
  };
  coverage: { title: string; value: string; areas: Record<TranslationArea, string> };
  recent: { title: string; empty: string; entry: string; release: string; releaseEmpty: string; actions: Record<ActivityAction, string> };
  quick: { title: string; addProject: string; upload: string; editHome: string; openSeo: string };
}> = {
  tr: {
    title: "Genel bakış",
    description: "Site içeriğinin durumu ve yayından önce yapılacaklar.",
    publish: "Değişiklikleri yayınla",
    published: "{count} değişiklik yayınlandı.",
    pendingBanner: "Yayınlanmamış {count} değişiklik var. Son yayın: {date}.",
    pendingNever: "Yayınlanmamış {count} değişiklik var. Henüz yayın yapılmadı.",
    upToDate: "Tüm değişiklikler yayında. Son yayın: {date}.",
    nothingYet: "Henüz bir değişiklik yapılmadı.",
    seeChanges: "Değişiklikleri gör",
    notWired: "Site henüz panele bağlı değil: yayınladığın sürüm saklanır, site ise içeriği kod dosyalarından okumaya devam eder.",
    stats: {
      publishedProjects: "Yayındaki proje",
      publishedNote: "Proje listesinde {count} kart",
      archivedProjects: "Arşivdeki proje",
      archivedNote: "{names} · sitede görünmüyor",
      archivedNone: "Arşivde proje yok",
      missingTranslations: "Eksik çeviri",
      missingNote: "EN: {en} · TR: {tr} boş alan",
      missingNone: "Tüm alanlar iki dilde dolu",
      missingImages: "Eksik görsel",
      missingImagesNote: "Kapağı kodla çizilen proje",
      missingImagesNone: "Tüm projelerin kapağı var",
    },
    readiness: {
      title: "Yayına hazırlık",
      empty: "Yapılacak bir şey yok.",
      levels: { warning: "Uyarı", todo: "Yapılacak", done: "Tamam" },
      missingCovers: { title: "{count} projede kapak görseli yok", text: "Kapaklar kodla çiziliyor; görsel eklenince kendiliğinden değişir.", action: "Projeleri aç" },
      projectTranslation: { title: "{title}: {count} alanın çevirisi eksik", text: "EN: {en} · TR: {tr} boş alan.", action: "Projeyi aç" },
      homeTranslation: { title: "Anasayfa: {count} alanın çevirisi eksik", text: "EN: {en} · TR: {tr} boş alan.", action: "Anasayfayı aç" },
      seoTooLong: {
        title: "{field} ({lang}) {length} karakter",
        text: "En fazla {limit} karakter önerilir; uzun metin arama sonucunda kesilir.",
        action: "SEO ayarlarını aç",
        fields: { seoTitle: "Sayfa başlığı", description: "Açıklama" },
      },
      projectReady: { title: "{title} vaka çalışması TR ve EN olarak hazır" },
    },
    coverage: {
      title: "Çeviri durumu",
      value: "TR %{tr} · EN %{en}",
      areas: { home: "Anasayfa metinleri", projects: "Projeler", roles: "Deneyim", photos: "Fotoğraflar", settings: "SEO ve ayarlar" },
    },
    recent: {
      title: "Son değişiklikler",
      empty: "Henüz bir değişiklik yapılmadı.",
      entry: "{subject} · {action}",
      release: "{count} değişiklik yayınlandı",
      releaseEmpty: "Site yeniden yayınlandı",
      actions: {
        create: "eklendi",
        update: "güncellendi",
        delete: "silindi",
        archive: "arşive alındı",
        restore: "yeniden yayına alındı",
        reorder: "sıra değişti",
        upload: "yüklendi",
        replace: "değiştirildi",
        publish: "yayınlandı",
        lock: "şifre koyuldu",
        unlock: "şifre kaldırıldı",
      },
    },
    quick: { title: "Hızlı işlemler", addProject: "Proje ekle", upload: "Görsel yükle", editHome: "Anasayfa metinlerini düzenle", openSeo: "SEO ayarlarını aç" },
  },
  en: {
    title: "Overview",
    description: "The state of the site content and what to do before publishing.",
    publish: "Publish changes",
    published: "{count} changes published.",
    pendingBanner: "{count} unpublished changes. Last published: {date}.",
    pendingNever: "{count} unpublished changes. Nothing has been published yet.",
    upToDate: "Everything is published. Last published: {date}.",
    nothingYet: "No changes have been made yet.",
    seeChanges: "See changes",
    notWired: "The site is not connected to the panel yet: the release you publish is stored, and the site keeps reading its content from the code files.",
    stats: {
      publishedProjects: "Published projects",
      publishedNote: "{count} cards in the project list",
      archivedProjects: "Archived projects",
      archivedNote: "{names} · hidden on the site",
      archivedNone: "No archived projects",
      missingTranslations: "Missing translations",
      missingNote: "EN: {en} · TR: {tr} empty fields",
      missingNone: "Every field is filled in both languages",
      missingImages: "Missing images",
      missingImagesNote: "Projects whose cover is drawn in code",
      missingImagesNone: "Every project has a cover",
    },
    readiness: {
      title: "Ready to publish",
      empty: "Nothing to do.",
      levels: { warning: "Warning", todo: "To do", done: "Done" },
      missingCovers: { title: "{count} projects have no cover image", text: "Covers are drawn in code; they switch on their own once an image is added.", action: "Open projects" },
      projectTranslation: { title: "{title}: {count} fields need a translation", text: "EN: {en} · TR: {tr} empty fields.", action: "Open project" },
      homeTranslation: { title: "Home page: {count} fields need a translation", text: "EN: {en} · TR: {tr} empty fields.", action: "Open home page" },
      seoTooLong: {
        title: "{field} ({lang}) is {length} characters",
        text: "Up to {limit} characters is recommended; longer text is cut in search results.",
        action: "Open SEO settings",
        fields: { seoTitle: "Page title", description: "Description" },
      },
      projectReady: { title: "The {title} case study is ready in TR and EN" },
    },
    coverage: {
      title: "Translation status",
      value: "TR {tr}% · EN {en}%",
      areas: { home: "Home page copy", projects: "Projects", roles: "Experience", photos: "Photographs", settings: "SEO and settings" },
    },
    recent: {
      title: "Recent changes",
      empty: "No changes have been made yet.",
      entry: "{subject} · {action}",
      release: "{count} changes published",
      releaseEmpty: "Site published again",
      actions: {
        create: "added",
        update: "updated",
        delete: "deleted",
        archive: "archived",
        restore: "published again",
        reorder: "reordered",
        upload: "uploaded",
        replace: "replaced",
        publish: "published",
        lock: "password set",
        unlock: "password removed",
      },
    },
    quick: { title: "Quick actions", addProject: "Add project", upload: "Upload image", editHome: "Edit home page copy", openSeo: "Open SEO settings" },
  },
};
