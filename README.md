This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Command Center Admin Panel & MongoDB / Cloudinary Setup

The portfolio includes a moderated **06 // SQUAD BOARD** (MongoDB Atlas), dynamic **Missions** CRUD with signed **Cloudinary** uploads, and a protected **Command Center** admin panel at `/admin`.

1. **Create a MongoDB Atlas database & user**:
   - Create a free Cluster in MongoDB Atlas.
   - Under **Database Access**, create a database user with `readWrite` permissions on your `portfolio` database.
   - Under **Network Access**, add `0.0.0.0/0` so Vercel Serverless Functions can connect from any region.
   - Click **Connect -> Drivers** and copy the `mongodb+srv://...` connection string into `MONGODB_URI` (and set `MONGODB_DB=portfolio`).
2. **Add Cloudinary credentials**:
   - Copy **Cloud Name**, **API Key**, and **API Secret** from your Cloudinary Dashboard into `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
3. **Set your Admin credentials & JWT secret**:
   - Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env.local` (simple normal email + password login; optionally supports `ADMIN_PASSWORD_HASH` via `npm run hash-password`).
   - Generate a random 64-character hex string for `JWT_SECRET`.
4. **Configure local & Vercel environment variables**:
   - Copy `.env.example` to `.env.local` and fill all 8 variables (`MONGODB_URI`, `MONGODB_DB`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_SECRET`).
   - Add those exact same 8 variables in **Vercel Dashboard -> Project Settings -> Environment Variables**, then trigger a **Redeploy**.
5. **Sign in**:
   - Open `/admin` (or `/admin/login`) directly in your browser to approve pending reviews, manage missions, and inspect environment health.
