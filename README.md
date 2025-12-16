# Telegram API Proxy for Railway

یک پروکسی ساده برای دسترسی به API تلگرام از ایران.

## 🚀 Deploy on Railway

### روش ۱: با Railway CLI

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Initialize and deploy
railway init
railway up
```

### روش ۲: از طریق Dashboard

1. برو به [Railway Dashboard](https://railway.com/dashboard)
2. روی **"New Project"** کلیک کن
3. **"Deploy from GitHub repo"** رو انتخاب کن
4. این فولدر `telegram-proxy` رو deploy کن
5. بعد از deploy، URL رو از Settings > Domains بگیر

## ⚙️ Environment Variables (اختیاری)

| Variable | Description |
|----------|-------------|
| `PORT` | پورت سرور (پیش‌فرض: 3000) |
| `PROXY_SECRET` | کلید امنیتی برای احراز هویت |

## 📡 استفاده در ربات

بعد از deploy، URL مثل این میشه:
```
https://telegram-proxy-production.up.railway.app
```

این رو تو `.env` ربات بذار:

```env
TELEGRAM_API_ROOT=https://telegram-proxy-production.up.railway.app
```

اگه `PROXY_SECRET` تنظیم کردی، باید هدر هم بفرستی (که در حال حاضر Telegraf ساپورت نمیکنه، پس نذار).

## 🔒 امنیت

- این پروکسی فقط درخواست‌های `/bot*` رو پروکسی میکنه
- توکن ربات از طریق URL میره، نه از طریق پروکسی
- برای امنیت بیشتر، `PROXY_SECRET` تنظیم کن

## 📊 هزینه Railway

Railway یک پلن رایگان داره که برای این پروکسی کافیه:
- $5 اعتبار رایگان ماهانه
- این پروکسی تقریباً $0.5/ماه مصرف میکنه

## تست

```bash
curl https://your-railway-url.up.railway.app/health
```

