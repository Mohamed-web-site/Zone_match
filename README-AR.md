# البروكسي (Cloudflare Worker) — مجاني

1. دخل لـ https://dash.cloudflare.com ← Workers & Pages ← Create ← Create Worker.
2. سمّيه مثلا `matchzone-proxy` ثم Deploy.
3. Edit code ← مسح كلشي وحط محتوى ملف `worker.js` ← Deploy.
4. نسخ الرابط ديالو (بحال `https://matchzone-proxy.xxxx.workers.dev`).
5. فـ `index.html` قلب على `const PROXY_DEFAULT=''` وحط الرابط بين العلامتين، ثم نشر الموقع.
   (أو كل مستخدم يقدر يحطو من: البروفيل ← الإعدادات ← رابط البروكسي.)

تجربة: حل `https://الرابط/` كيبان «MATCHZONE proxy is running».
الخطة المجانية فيها 100,000 طلب فاليوم، والـ cache كيخلي كل المستخدمين يتقاسمو نفس الطلبات.

## مصادر البيانات الاحتياطية
- إلا طاحت ESPN، التطبيق كيجرب لوحدو: **LiveScore** (بلا مفتاح) ثم **football-data.org** (إلا حطيتي مفتاح فالإعدادات).
- مفتاح football-data.org مجاني: سجل فـ https://www.football-data.org/client/register وحط الـ token فـ: البروفيل ← الإعدادات ← «مفتاح football-data.org».
- الـ Worker كيقبل هاد المصادر، وكيعدي المفتاح بلا ما يخزنو.
