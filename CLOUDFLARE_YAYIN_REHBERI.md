# llinktr.com — GitHub & Cloudflare Workers + D1 Canlı Yayın Rehberi

Bu rehber, projenizi **%100 ücretsiz Cloudflare Workers + D1** planında canlıya almak için hazırlanmıştır. Kredi kartı veya Cloudflare R2 gerektirmez.

---

## Adım 1 — Projeyi GitHub'a Yükleme (Tek Tıkla)

1. [GitHub](https://github.com/new) üzerinden yeni ve **boş** bir depo oluşturun (*README veya .gitignore eklemeyin*).
2. Oluşan depo adresini kopyalayın (ör. `https://github.com/kullaniciadin/llinktr-cloudflare.git`).
3. Bu klasördeki **`github_yukle.bat`** dosyasına çift tıklayın.
4. Açılan ekrana GitHub depo adresinizi yapıştırıp `Enter`'a basın.
   - `.gitignore` dosyası `node_modules/`, `.wrangler/`, `.dev.vars` ve `*.sqlite` dosyalarını otomatik olarak hariç tutar; hiçbir gizli anahtar GitHub'a gönderilmez.

---

## Adım 2 — Ücretsiz Cloudflare D1 Veritabanını Oluşturma

Cloudflare hesabınızda bir kez D1 veritabanı oluşturup kimliğini `wrangler.toml` içine eklemeniz gerekir:

1. [Cloudflare Dashboard](https://dash.cloudflare.com) -> **Storage & Databases** -> **D1 SQL Database** -> **Create Database** tıklayın.
2. İsim olarak `llinktr-db` yazıp **Create** deyin.
3. Açılan sayfada **Database ID** değerini kopyalayın ve projenizdeki `wrangler.toml` dosyasındaki:
   ```toml
   database_id = "00000000-0000-0000-0000-000000000000"
   ```
   satırını kendi gerçek `database_id` değerinizle değiştirip değişiklikleri tekrar `github_yukle.bat` ile GitHub'a gönderin.
4. D1 veritabanı sayfasındaki **Console** sekmesine girin ve `schema-d1.sql` dosyasının içeriğini yapıştırıp **Execute** tuşuna basın *(veya terminalden `npx wrangler d1 execute llinktr-db --remote --file=./schema-d1.sql` çalıştırın)*.

---

## Adım 3 — GitHub Deposunu Cloudflare Workers'a Bağlama (Otomatik Deploy)

Her GitHub push'unda sitenin otomatik güncellenmesi için:

1. [Cloudflare Dashboard](https://dash.cloudflare.com) -> **Workers & Pages** -> **Create** -> **Workers** -> **Import a repository (Continue with GitHub)** seçin.
2. GitHub hesabınıza izin verip `llinktr-cloudflare` reponuzu seçin.
3. Build ayarlarını şu şekilde bırakın:
   - **Build command:** *(boş bırakılabilir veya `npm ci`)*
   - **Deploy command:** `npx wrangler deploy`
4. **Save and Deploy** deyin.
5. Worker oluştuktan sonra Worker ayarlarından **Settings -> Bindings**:
   - **D1 Database Binding** ekleyin: Variable name = `DB`, Database = `llinktr-db`.
6. **Settings -> Variables and Secrets** kısmından **Encrypted Secret** olarak mutlaka ekleyin:
   - `SESSION_SECRET`: En az 32 karakter rastgele güçlü bir gizli anahtar.
   - `ADMIN_PASSWORD`: `/admin31` Süper Admin giriş parolanız (ilk açılışta `mizancii31@gmail.com` hesabı bu parolayla otomatik oluşturulur).

Tebrikler! Artık GitHub'a yaptığınız her `git push` otomatik olarak `https://llinktr-com.<hesabin>.workers.dev` adresine (veya özel alan adınıza) saniyeler içinde yayınlanır.

---

## Alternatif: Doğrudan Bilgisayardan CLI ile Yayın (`yayinla.bat`)

GitHub bağlantısı dışında doğrudan yerel terminalden yayınlamak isterseniz `yayinla.bat` dosyasına çift tıklamanız yeterlidir. Betik sırasıyla:
1. `wrangler login` ile tarayıcı üzerinden Cloudflare oturumunu açar,
2. D1 veritabanını (`llinktr-db`) oluşturur ve `schema-d1.sql` tablolarını yükler,
3. `SESSION_SECRET` ve `ADMIN_PASSWORD` şifrelerini güvenli Cloudflare Secrets olarak kaydeder,
4. `npx wrangler deploy` ile Worker + statik varlıkları canlıya çıkarır.
