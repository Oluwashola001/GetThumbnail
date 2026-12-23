# GetThumbnail

Upload a video or paste a YouTube link and get a YouTube thumbnail with a title.

1. The browser takes 6 small frames from an uploaded video, which itself is never uploaded. For a link, `api/youtube.ts` fetches the title and the 3 stills YouTube publishes. It never downloads the video.
2. `api/analyze.ts` asks a vision model to weigh up several ideas and return the best one.
3. `api/image.ts` paints that idea from a frame and the optional reference photo.
4. `services/compose.ts` draws the headline and optional watermark in the browser, so both can be edited without another AI call.

The models run on [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/), which has a free daily allowance shared by all visitors.

## Setup

1. In the Cloudflare dashboard, copy your account ID and create an API token with permission to use Workers AI.
2. Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in Vercel under Settings > Environment Variables, then redeploy.

### OpenAI instead of Cloudflare

Set `OPENAI_API_KEY` as well and redeploy: planning and painting then use OpenAI, which is paid. Remove it and redeploy to go back to Cloudflare. The site is public, so set a spend limit in the OpenAI dashboard and turn on "Enforce a hard limit".

## Run locally

Copy `.env.example` to `.env.local`, fill in both values, then:

```bash
npm install
npm run dev
```
