import React from 'react';
import { ArrowRight, Download, Lock, Plus, Type, UserRound } from 'lucide-react';
import { Logo } from './Logo';
import { useReveal } from './useReveal';
import { SampleThumbnail, type SampleKind } from './SampleThumbnail';

const delay = (seconds: number) => ({ '--delay': `${seconds}s` }) as React.CSSProperties;

const Wrap: React.FC<{ id?: string; className?: string; children: React.ReactNode }> = ({ id, className = '', children }) => (
  <section id={id} className={`mx-auto w-full max-w-6xl px-5 py-20 md:px-8 md:py-28 ${className}`}>
    {children}
  </section>
);

const Cta: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <a href="#studio" className="btn btn-primary text-lg">
    {children} <ArrowRight className="nudge size-5" aria-hidden="true" />
  </a>
);

const NAV = [
  ['#why', 'Why it works'],
  ['#features', 'What you get'],
  ['#how', 'How it works'],
  ['#faq', 'FAQ'],
];

const HOOKS: { kind: SampleKind; title: string }[] = [
  { kind: 'edge', title: 'I had one way down. It was gone.' },
  { kind: 'close', title: 'Why I almost turned back at the top' },
  { kind: 'wide', title: '14 hours on a wall with no rope' },
];

const STEPS = [
  ['Drop a video or paste a link', 'Upload an MP4, MOV or WebM, or paste a YouTube link. No long upload: we only need a few frames.'],
  ['We find the hook', 'AI studies those frames and plans three different reasons for a stranger to stop scrolling.'],
  ['Post the winner', 'Reword the headline, add your watermark if you want one, then download. Not sold? Run it again for new ideas.'],
];

const FAQ = [
  ['Is it free?', 'Yes, while we are in beta. Everyone shares a daily limit, so if it runs out, come back the next day.'],
  ['Do you store my video?', 'No. An uploaded file never leaves your device. A few small frames, plus your photo and notes if you add them, are sent to our AI provider to make the thumbnails.'],
  ['Can I use a YouTube link?', 'Yes, for any public or unlisted video, including Shorts. We use the title and the still frames YouTube publishes for it. Uploading the file gives the AI more to look at. Please only use videos you have the right to use.'],
  ['Which files work?', 'MP4, MOV and WebM. If a file will not load, export it as a standard H.264 MP4 and try again.'],
  ['Can I put my own face on it?', 'Yes. Add a clear, well-lit photo in the studio and it becomes the main subject. AI likeness is not perfect, so check the result before you post.'],
];

export const LandingPage: React.FC = () => {
  useReveal();

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-black">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
          <Logo />
          <nav className="hidden gap-8 text-sm font-medium text-neutral-400 md:flex">
            {NAV.map(([href, label]) => (
              <a key={href} href={href} className="transition-colors hover:text-white">
                {label}
              </a>
            ))}
          </nav>
          <a href="#studio" className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-black transition-colors hover:bg-hook">
            Open studio
          </a>
        </div>
      </header>

      <main>
        <Wrap className="grid items-center gap-14 md:py-24 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <h1 className="display text-[clamp(3.1rem,8.2vw,5.75rem)]">
              <span className="rise inline-block">Great video.</span>{' '}
              <span className="rise inline-block text-brand" style={delay(0.12)}>
                Zero clicks.
              </span>{' '}
              <span className="rise inline-block" style={delay(0.24)}>
                Fix that.
              </span>
            </h1>
            <p className="rise mt-7 max-w-lg text-lg leading-relaxed text-neutral-300 md:text-xl" style={delay(0.32)}>
              Your thumbnail gets one glance. Drop in your video or paste a YouTube link and get three that make people stop, each with its own hook and title.
            </p>
            <div className="rise mt-9 flex flex-wrap gap-3" style={delay(0.4)}>
              <Cta>Make my thumbnails</Cta>
              <a href="#why" className="btn btn-quiet text-lg">
                See the difference
              </a>
            </div>
            <p className="rise mt-6 text-sm text-neutral-400" style={delay(0.48)}>Free in beta. No sign-up.</p>
          </div>
          <div className="mx-auto grid w-full max-w-xl grid-cols-2 gap-3">
            <div className="rise col-span-2" style={delay(0.2)}>
              <SampleThumbnail kind="edge" />
            </div>
            <div className="rise" style={delay(0.45)}>
              <SampleThumbnail kind="close" />
            </div>
            <div className="rise" style={delay(0.6)}>
              <SampleThumbnail kind="wide" />
            </div>
          </div>
        </Wrap>

        <div className="border-y border-line bg-panel">
          <Wrap id="why">
            <h2 data-reveal className="display max-w-3xl text-5xl md:text-7xl">Nobody clicks a screenshot.</h2>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-neutral-300">
              You spent days on the edit, then grabbed a random frame at midnight. Here is that frame, and the same moment with a reason to click.
            </p>
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              <figure data-reveal>
                <SampleThumbnail kind="raw" />
                <figcaption className="mt-4 text-neutral-400">
                  <strong className="text-white">The screenshot.</strong> Flat, distant, easy to skip.
                </figcaption>
              </figure>
              <figure data-reveal style={delay(0.15)}>
                <SampleThumbnail kind="close" />
                <figcaption className="mt-4 text-neutral-400">
                  <strong className="text-white">The hook.</strong> One subject, one feeling, one question.
                </figcaption>
              </figure>
            </div>
            <p className="mt-6 text-sm text-neutral-500">Illustrated examples.</p>
          </Wrap>
        </div>

        <Wrap id="features">
          <h2 data-reveal className="display max-w-3xl text-5xl md:text-7xl">One video. Three ways to win the click.</h2>
          <div className="mt-12 grid gap-4 md:grid-cols-6">
            <article className="card p-6 md:col-span-6 md:p-8">
              <h3 className="text-2xl font-bold">Three angles, not three copies</h3>
              <p className="mt-2 max-w-2xl text-neutral-400">
                Each thumbnail sells a different side of the same story, and comes with a title to match.
              </p>
              <div className="mt-7 grid gap-5 sm:grid-cols-3">
                {HOOKS.map(({ kind, title }, i) => (
                  <div key={kind} data-reveal style={delay(i * 0.12)}>
                    <SampleThumbnail kind={kind} />
                    <p className="mt-3 font-semibold leading-snug">{title}</p>
                  </div>
                ))}
              </div>
            </article>
            <article data-reveal className="lift rounded-2xl bg-brand p-6 md:col-span-3 md:p-8">
              <Type className="size-8" aria-hidden="true" />
              <h3 className="mt-10 text-2xl font-bold">Words that hit</h3>
              <p className="mt-2 leading-relaxed">
                Two to four words about your video, never a lazy “WOW”. Big enough to read on a phone, and never garbled by AI.
              </p>
            </article>
            <article data-reveal className="lift rounded-2xl bg-white p-6 text-black md:col-span-3 md:p-8">
              <UserRound className="size-8" aria-hidden="true" />
              <h3 className="mt-10 text-2xl font-bold">Your face, front and centre</h3>
              <p className="mt-2 leading-relaxed text-neutral-700">
                Add one photo and star in your own thumbnail. No studio lights, no awkward shocked-face selfie.
              </p>
            </article>
            <article data-reveal className="lift card flex gap-5 p-6 md:col-span-3 md:p-8">
              <Lock className="size-6 shrink-0 text-hook" aria-hidden="true" />
              <div>
                <h3 className="text-xl font-bold">Your video stays yours</h3>
                <p className="mt-2 leading-relaxed text-neutral-400">The file never leaves your device. We only send a few small frames.</p>
              </div>
            </article>
            <article data-reveal className="lift card flex gap-5 p-6 md:col-span-3 md:p-8">
              <Download className="size-6 shrink-0 text-hook" aria-hidden="true" />
              <div>
                <h3 className="text-xl font-bold">Ready to upload</h3>
                <p className="mt-2 leading-relaxed text-neutral-400">1280 × 720 JPEG, the size YouTube recommends. Download and post.</p>
              </div>
            </article>
          </div>
        </Wrap>

        <div className="border-y border-line bg-panel">
          <Wrap id="how">
            <h2 data-reveal className="display max-w-3xl text-5xl md:text-7xl">From raw footage to ready to post.</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3">
              {STEPS.map(([title, text], i) => (
                <li key={title} data-reveal style={delay(i * 0.12)} className="border-t-4 border-brand pt-6">
                  <span className="display text-5xl text-hook">{i + 1}</span>
                  <h3 className="mt-5 text-2xl font-bold">{title}</h3>
                  <p className="mt-2 leading-relaxed text-neutral-400">{text}</p>
                </li>
              ))}
            </ol>
          </Wrap>
        </div>

        <Wrap id="faq" className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <h2 data-reveal className="display text-5xl md:text-6xl">Before you drop that video</h2>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map(([question, answer]) => (
              <details key={question} className="group">
                <summary className="flex list-none items-center justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {question}
                  <Plus className="size-5 shrink-0 text-brand transition-transform group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="pb-6 pr-8 leading-relaxed text-neutral-400">{answer}</p>
              </details>
            ))}
          </div>
        </Wrap>

        <section className="bg-brand">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-5 py-20 md:px-8 md:py-24">
            <h2 data-reveal className="display max-w-4xl text-5xl md:text-8xl">Stop getting scrolled past.</h2>
            <a href="#studio" className="btn bg-black text-lg text-white hover:bg-white hover:text-black">
              Make my thumbnails <ArrowRight className="nudge size-5" aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-10 md:px-8">
        <Logo />
        <p className="text-sm text-neutral-400">© {new Date().getFullYear()} GetThumbnail</p>
      </footer>
    </>
  );
};
