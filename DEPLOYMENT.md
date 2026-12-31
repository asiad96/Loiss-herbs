# Deployment Guide

This guide takes you from a freshly merged `main` branch to a live site your
friend can visit. Time to live: ~45 minutes, mostly waiting for builds.

**Stack:**

| Piece | Where |
|---|---|
| Django backend + Postgres | [Render](https://render.com) |
| React frontend | [Vercel](https://vercel.com) |
| Product/blog images | [Cloudinary](https://cloudinary.com) *(optional but recommended)* |
| Payments | [Stripe](https://stripe.com) |
| Emails | [Gmail SMTP](https://support.google.com/accounts/answer/185833) or [Mailgun](https://mailgun.com) |

---

## 1. Deploy the backend to Render

1. Go to [render.com](https://render.com) and sign in with GitHub.
2. Click **New → Blueprint**.
3. Select the `Loiss-herbs` repo.
4. Render reads [`render.yaml`](render.yaml) and sets up:
   - A free Postgres database called `loiss-herbs-db`
   - A web service called `loiss-herbs-api`
5. Click **Apply**.
6. Wait ~5 minutes for the first build. When it's live you'll get a URL like
   `https://loiss-herbs-api.onrender.com`.

> **Free tier note:** Render spins down after 15 min of inactivity, so the
> first request after a quiet period takes 30–60 seconds to wake up. Fine for
> an MVP; upgrade to their $7/mo starter when it matters.

7. Create the admin superuser. In the Render dashboard, open the service →
   **Shell** tab and run:
   ```bash
   python manage.py createsuperuser
   python manage.py seed   # optional: load sample products
   ```

---

## 2. Deploy the frontend to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **Add New → Project** and import the `Loiss-herbs` repo.
3. In the import screen, set:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite (auto-detected)
4. Expand **Environment Variables** and add:
   ```
   VITE_API_URL = https://loiss-herbs-api.onrender.com/api
   ```
   *(replace with your actual Render URL — don't forget `/api` at the end)*
5. Click **Deploy**. ~2 minutes later you'll have a URL like
   `https://loiss-herbs.vercel.app`.

---

## 3. Point the backend at the frontend

Back in **Render → your web service → Environment**, add these variables:

```
FRONTEND_URL          = https://loiss-herbs.vercel.app
CORS_ALLOWED_ORIGINS  = https://loiss-herbs.vercel.app
ALLOWED_HOSTS         = loiss-herbs-api.onrender.com
```

Hit **Save changes** — Render will redeploy automatically.

---

## 4. Set up Stripe (payments)

1. Sign up at [stripe.com](https://stripe.com).
2. In the Stripe dashboard, switch to **Test mode** (toggle top-right).
3. Go to **Developers → API keys** and copy:
   - Publishable key (`pk_test_…`)
   - Secret key (`sk_test_…`)
4. Add to Render env vars:
   ```
   STRIPE_PUBLIC_KEY = pk_test_...
   STRIPE_SECRET_KEY = sk_test_...
   ```
5. **Webhook setup** (so payments mark orders paid):
   - In Stripe → **Developers → Webhooks → Add endpoint**
   - Endpoint URL: `https://loiss-herbs-api.onrender.com/api/store/stripe/webhook/`
   - Events: `checkout.session.completed`
   - Click **Add endpoint**, then copy the **Signing secret** (`whsec_…`)
   - Add to Render: `STRIPE_WEBHOOK_SECRET = whsec_...`

Render redeploys automatically after each env change.

**When ready for real money:** flip Stripe out of test mode and swap the keys
for live ones (`pk_live_…` / `sk_live_…`).

---

## 5. Cloudinary for images (recommended)

Without Cloudinary, product and blog images uploaded through the admin will
disappear whenever Render redeploys (free tier has ephemeral disk). Fix:

1. Sign up at [cloudinary.com](https://cloudinary.com) (free).
2. From the dashboard copy **API Environment variable** — it looks like:
   `cloudinary://123456:AbCdEf@my-cloud`
3. Add to Render:
   ```
   CLOUDINARY_URL = cloudinary://123456:AbCdEf@my-cloud
   ```

Django detects this var and routes all media uploads through Cloudinary.

---

## 6. Real email (when you want order confirmations to actually send)

Simplest option — Gmail with an App Password:

1. Enable 2FA on the Gmail account.
2. Generate an [App Password](https://myaccount.google.com/apppasswords).
3. Add to Render:
   ```
   EMAIL_BACKEND     = django.core.mail.backends.smtp.EmailBackend
   EMAIL_HOST        = smtp.gmail.com
   EMAIL_PORT        = 587
   EMAIL_USE_TLS     = True
   EMAIL_HOST_USER   = your.email@gmail.com
   EMAIL_HOST_PASSWORD = the-app-password-you-generated
   DEFAULT_FROM_EMAIL = your.email@gmail.com
   HERBALIST_EMAIL   = lois@example.com
   ```

Until this is set, order/booking emails just print to the Render logs.

---

## 7. Custom domain (optional)

**Vercel** — Add your domain in the project's **Settings → Domains** tab.
Vercel walks you through the DNS records.

**Render** — Add a custom domain in the service's **Settings → Custom Domain**.
Point a CNAME at the Render URL.

Don't forget to update `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and
`FRONTEND_URL` on Render after switching domains.

---

## Future deploys

Every time you `git push` to `main`:

- Render automatically rebuilds and redeploys the backend
- Vercel automatically rebuilds and redeploys the frontend

No manual steps needed.

---

## Checklist before sharing with your friend

- [ ] Backend health check works: visit `https://<render-url>/admin/login/`
- [ ] Frontend loads: visit your Vercel URL
- [ ] Admin login works, you can create a product
- [ ] Product shows up on the frontend shop page
- [ ] Add to cart → checkout → Stripe test card `4242 4242 4242 4242` → order confirmation
- [ ] Register a test user, book a consultation
- [ ] Blog post appears, comment can be submitted
