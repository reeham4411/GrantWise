# GrantWise Frontend

> Next.js 16 · TypeScript · Tailwind CSS · Framer Motion · Lucide Icons

Premium AI-powered RFP intelligence dashboard — connects to the GrantWise FastAPI backend.

---

## Quick Start

```bash
cd frontend
npm install

# Copy env and set your backend URL
cp .env.local .env.local
# Edit NEXT_PUBLIC_API_BASE_URL=http://localhost:8000

npm run dev
# → http://localhost:3000
```

## Pages

| Route | Page |
|---|---|
| `/` | Landing page (Duna-inspired hero) |
| `/dashboard` | Opportunity pipeline table |
| `/upload` | Drag-and-drop PDF upload + AI analysis |
| `/profile` | Organization profile CRUD |
| `/opportunities/[id]` | Full analysis detail (5 tabs) |
| `/review` | Human Review Queue |
| `/settings` | API connection + decision rules |

## Environment Variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Backend URL (default: `http://localhost:8000`) |

## Stack

- **Next.js 16** App Router + TypeScript
- **Tailwind CSS** for utility styling
- **Framer Motion** for page animations
- **Lucide Icons** for all iconography
- **Radix UI** primitives for accessible components

## Folder Structure

```
frontend/
├── app/                  # Next.js App Router pages
│   ├── page.tsx          # Landing page
│   ├── dashboard/
│   ├── upload/
│   ├── profile/
│   ├── opportunities/[id]/
│   ├── review/
│   └── settings/
├── components/
│   ├── app/              # App-shell (sidebar, layout)
│   ├── landing/          # Landing page sections
│   └── ui/               # Shared badges, states
├── lib/
│   ├── api.ts            # Typed API client
│   ├── types.ts          # TypeScript interfaces
│   └── utils.ts          # cn(), formatDate()
└── public/
    └── hero.png          # Landing hero image
```

## Deployment (Vercel)

1. Push `frontend/` folder to GitHub
2. Import in Vercel → set **Root Directory** to `frontend`
3. Add environment variable `NEXT_PUBLIC_API_BASE_URL=https://your-backend.railway.app`
4. Deploy
