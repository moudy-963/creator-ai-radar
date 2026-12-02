# CreatorAIRadar.com

Video, ses ve içerik üreticileri için **Yapay Zeka Araçları Dizini, Karşılaştırma ve Otomatik AI Haber Radarı**.
Sıfır dış bağımlılıkla (kurulum gerektirmez) çalışır; **Cloudflare Pages**, **Vercel** veya **Netlify** üzerinde tamamen **ücretsiz** yayınlanabilir.

## 1. Bilgisayarında Önizleme
Terminalde proje klasörünün içindeyken şu komutu çalıştır:
```powershell
node scripts/dev-server.mjs
```
Ardından tarayıcıdan `http://127.0.0.1:3000` adresini aç.

## 2. Kendi Affiliate (Satış Ortaklığı) Linklerini Ekleme
`data/tools.js` dosyasını aç ve her aracın içindeki `affiliateUrl` satırına PartnerStack / Impact / Rewardful üzerinden aldığın kendi referans linkini yapıştır:
```js
affiliateUrl: "https://elevenlabs.io/?ref=SENIN_LINKIN"
```

## 3. Otomatik AI Haber & X (Twitter) Paylaşım Botunu Çalıştırma
`scripts/fetch-ai-news.mjs` dosyası TechCrunch AI, The Verge AI ve Product Hunt akışlarını tarar, haberleri sitene (`data/news.json`) ekler ve `data/social-drafts.md` içine hazır X/Twitter paylaşımları üretir.

- **Sadece RSS özetleri ile (ücretsiz):**
  ```powershell
  node scripts/fetch-ai-news.mjs
  ```
- **Yapay zeka ile özgün 3 maddelik özet + X flood üretimi (Gemini API):**
  ```powershell
  $env:GEMINI_API_KEY="BURAYA_GEMINI_API_KEY"
  node scripts/fetch-ai-news.mjs
  ```

## 4. Ücretsiz Yayına Alma (CreatorAIRadar.com)
1. Bu klasörü GitHub'a yükle (veya doğrudan **Cloudflare Pages** / **Netlify Drop** üzerine sürükle-bırak).
2. Aldığın `CreatorAIRadar.com` domainini Cloudflare Pages / Vercel panelinden tek tıkla bağla (SSL sertifikası ücretsiz ve otomatik gelir).
3. İsteğe bağlı: GitHub Actions ile `scripts/fetch-ai-news.mjs` dosyasını her sabah 09:00'da otomatik çalışacak şekilde zamanlayabilirsin.
