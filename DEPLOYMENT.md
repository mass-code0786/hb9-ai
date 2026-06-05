# HB9 AI Deployment Guide

## VPS Deployment

1. Provision an Ubuntu VPS with Node.js 20+, PostgreSQL, Redis, and Nginx.
2. Point your domain DNS `A` record to the VPS IP.
3. Clone the project and install dependencies:

```bash
npm install
cp .env.production.example .env
npm run db:migrate
npm run db:seed
npm run build
npm run start
```

4. Run the app with PM2:

```bash
npm install -g pm2
pm2 start npm --name hb9-ai -- start
pm2 save
```

5. Configure Nginx reverse proxy to `http://localhost:3000`.
6. Install SSL:

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

## Production Checklist

- Set `JWT_SECRET` and `SETTINGS_ENCRYPTION_KEY` to long random values.
- Set `NEXT_PUBLIC_APP_URL=https://yourdomain.com`.
- Configure `REDIS_URL`.
- Set `PAYMENT_PROVIDER=razorpay` and Razorpay keys.
- Set `USE_REAL_AI=true` and `OPENAI_API_KEY`.
- Set `USE_REAL_CALLING=true`, `CALL_PROVIDER=twilio`, and Twilio credentials.
- Schedule monthly usage reset:

```bash
0 0 1 * * cd /path/to/hb9-ai && npm run usage:reset
```

## Health Check

Use:

```bash
curl https://yourdomain.com/api/health
```
