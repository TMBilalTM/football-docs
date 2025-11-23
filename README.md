## Maç Nabzı – API-Football Dashboard

Modern, Google maç kartı tarzında skor merkezi. API-Football verisiyle canlı skor, yaklaşan maçlar ve Premier League tablosunu tek ekranda sunar. Arayüzde Magic UI / Aceternity benzeri mat cam kartlar ve gradientler kullanıldı.

### Özellikler

- **Canlı nabız:** API-Football `fixtures` ucu üzerinden canlı maçlar kısa listesi.
- **Öne çıkan kartı:** En önemsenen maç için gradientli skor kartı.
- **Anlık istatistikler:** Canlı sayısı, yaklaşan kickoff, gün içi gol toplamı.
- **Tablo görünümü:** Premier League ilk 6 takım form + puan bilgisi (`standings`).
- **Akıllı cache:** Basit hafıza cache’i ile her uç için 15-120 dakikalık TTL; günlük 100 istek limiti korunur.
- **Graceful fallback:** API anahtarı yoksa veya kota dolduysa mock verilerle UI bozulmaz.

### Hızlı Başlangıç

1. **Gereksinimler**
	- Node.js >= **20.9** (Next.js 16 için zorunlu). `nvm use 20` ya da benzer araçla uygun sürüme geçin.
	- NPM (projede npm kullanılıyor).

2. **Env dosyasını ayarla**

	```bash
	cp .env.example .env.local
	```

	`.env.local` dosyasında aşağıyı doldurun:

	```bash
	API_FOOTBALL_KEY=9693efdea4910acd7cb3724ea54f986f
	# Opsiyonel: varsayılan Europe/Istanbul yerine farklı timezone
	API_FOOTBALL_TIMEZONE=Europe/Istanbul
	```

3. **Geliştirme sunucusu**

	```bash
	npm install
	npm run dev
	```

	Tarayıcıda [http://localhost:3000](http://localhost:3000) adresine gidin.

4. **Üretim build’i**

	```bash
	npm run build
	npm run start
	```

### Veri Kaynakları ve Cache Süreleri

| Endpoint | Amaç | TTL |
| --- | --- | --- |
| `fixtures?date=<today>` | Bugünkü maçlar + canlı durum | 15 dk |
| `fixtures?last=12` | Son sonuçlar | 30 dk |
| `standings?league=39&season=<auto>` | Premier League tablo | 120 dk |

`src/lib/cache.ts` içindeki in-memory store, Next.js server runtime’ı boyunca kaldığı için aynı istek tekrarlandığında limit harcanmaz. Gerekiyorsa `purgeCache()` ile temizleyebilirsiniz.

### Proje Yapısı

- `src/lib/api-football.ts` – API istekleri + tipler + dashboard yükleyicisi.
- `src/lib/mock-data.ts` – Anahtar bulunamazsa kullanılan örnek maçlar.
- `src/components/*` – Cam görünümlü kart ve tablo bileşenleri.
- `src/app/page.tsx` – Tüm dashboard düzeni.

### Sonraki Adımlar

- Cihaz bazlı tema geçişi veya kullanıcıya özel lig filtreleri ekleyin.
- Edge cache (KV / Redis) bağlayarak in-memory sınırlarını aşabilirsiniz.

Herhangi bir sorunda `npm run lint` ile hızlı kontrol yapabilir veya `API_FOOTBALL_KEY` değerini doğrulayabilirsiniz.
