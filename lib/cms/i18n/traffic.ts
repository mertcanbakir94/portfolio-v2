/* Strings of the visitors card on "Genel bakış". */
import type { TrafficProblem } from "@/lib/cms/services/traffic";
import type { Strings } from "./index";

export const TRAFFIC: Strings<{
  title: string;
  loading: string;
  range: string;
  ranges: Record<7 | 30, string>;
  visitors: string;
  pageviews: string;
  dailyAverage: string;
  versusPrevious: string;
  chart: string;
  chartValue: string;
  notCounted: string;
  startsOn: string;
  day: string;
  empty: string;
  lists: string;
  tabs: { sources: string; pages: string; countries: string };
  columns: { sources: string; pages: string; countries: string; percent: string; visitors: string; pageviews: string };
  direct: string;
  unknownCountry: string;
  others: string;
  home: string;
  noRows: string;
  problems: Record<TrafficProblem, { title: string; text: string }>;
}> = {
  tr: {
    title: "Ziyaretçiler",
    loading: "Ziyaretçi verileri yükleniyor",
    range: "Tarih aralığı",
    ranges: { 7: "7 gün", 30: "30 gün" },
    visitors: "Ziyaretçi",
    pageviews: "Sayfa görüntüleme",
    dailyAverage: "Günlük ortalama",
    versusPrevious: "önceki 7 güne göre",
    chart: "Günlük ziyaretçi grafiği",
    chartValue: "{date}: {visitors} ziyaretçi, {pageviews} sayfa görüntüleme",
    notCounted: "{date}: sayım başlamamıştı",
    startsOn: "Sayım {date} tarihinde başladı.",
    day: "Gün",
    empty: "Henüz ziyaret kaydedilmedi. İlk ziyaretler birkaç dakika içinde burada görünür.",
    lists: "Ziyaret ayrıntıları",
    tabs: { sources: "Kaynaklar", pages: "Sayfalar", countries: "Ülkeler" },
    columns: { sources: "Kaynak", pages: "Sayfa", countries: "Ülke", percent: "Oran", visitors: "Ziyaretçi", pageviews: "Görüntüleme" },
    direct: "Doğrudan giriş",
    unknownCountry: "Bilinmiyor",
    others: "Diğer",
    home: "Anasayfa",
    noRows: "Bu aralıkta kayıt yok.",
    problems: {
      missingToken: { title: "Vercel bağlantısı bekleniyor", text: "Ziyaretçi sayılarını göstermek için Vercel projesine ANALYTICS_TOKEN adıyla bir erişim anahtarı ekle ve siteyi yeniden dağıt." },
      rejectedToken: { title: "Vercel erişim anahtarı kabul edilmedi", text: "Anahtarın süresi dolmuş olabilir. Yeni bir anahtar oluşturup ANALYTICS_TOKEN değerini güncelle ve siteyi yeniden dağıt." },
      unavailable: { title: "Ziyaretçi verileri alınamadı", text: "Vercel şu an yanıt vermiyor. Sayım sürüyor, sayfayı biraz sonra yenile." },
    },
  },
  en: {
    title: "Visitors",
    loading: "Loading visitor data",
    range: "Date range",
    ranges: { 7: "7 days", 30: "30 days" },
    visitors: "Visitors",
    pageviews: "Page views",
    dailyAverage: "Daily average",
    versusPrevious: "vs previous 7 days",
    chart: "Daily visitors chart",
    chartValue: "{date}: {visitors} visitors, {pageviews} page views",
    notCounted: "{date}: counting had not started",
    startsOn: "Counting started on {date}.",
    day: "Day",
    empty: "No visits recorded yet. The first ones show up here within minutes.",
    lists: "Visit details",
    tabs: { sources: "Sources", pages: "Pages", countries: "Countries" },
    columns: { sources: "Source", pages: "Page", countries: "Country", percent: "Share", visitors: "Visitors", pageviews: "Views" },
    direct: "Direct",
    unknownCountry: "Unknown",
    others: "Other",
    home: "Home page",
    noRows: "Nothing recorded in this range.",
    problems: {
      missingToken: { title: "Waiting for the Vercel connection", text: "To show visitor numbers, add an access token named ANALYTICS_TOKEN to the Vercel project and redeploy the site." },
      rejectedToken: { title: "Vercel did not accept the access token", text: "It may have expired. Create a new one, update ANALYTICS_TOKEN and redeploy the site." },
      unavailable: { title: "Visitor data could not be loaded", text: "Vercel is not answering right now. Counting continues; refresh the page in a while." },
    },
  },
};
