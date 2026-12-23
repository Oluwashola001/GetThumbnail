# GetThumbnail

Upload a video and get three YouTube thumbnails with titles.

1. The browser takes 3 small frames from the video. The video itself is never uploaded.
2. `api/analyze.ts` asks a vision model for 3 thumbnail concepts.
3. `api/image.ts` paints each concept from a video frame and the optional reference photo.
4. The browser crops each image to 1280x720 and prints the headline on it.

The models run on [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/), which has a free daily allowance shared by all visitors.

## Setup

1. In the Cloudflare dashboard, copy your account ID and create an API token with permission to use Workers AI.
2. Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in Vercel under Settings > Environment Variables, then redeploy.

## Run locally

Copy `.env.example` to `.env.local`, fill in both values, then:

```bash
npm install
npm run dev
```
