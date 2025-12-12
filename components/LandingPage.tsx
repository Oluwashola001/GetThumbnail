import React from 'react';
import { motion } from 'framer-motion';
import { Play, Zap, Layout, Globe, ChevronDown, Check, Star, Shield, HelpCircle, Mail, Twitter, Eye, MonitorPlay, MousePointer, Activity, BarChart, ArrowRight, TrendingUp, Users, DollarSign } from 'lucide-react';

interface LandingPageProps {
  onEnter: () => void;
}

const Section: React.FC<{ children: React.ReactNode; className?: string; id?: string }> = ({ children, className = "", id }) => (
  <motion.section 
    id={id}
    initial={{ opacity: 0, y: 50 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-10%" }}
    transition={{ duration: 0.7, ease: "easeOut" }}
    className={`min-h-[80vh] w-full flex flex-col justify-center relative py-24 px-6 border-b border-neutral-900 ${className}`}
  >
    {children}
  </motion.section>
);

const TestimonialCard: React.FC<{ name: string; text: string; sub: string }> = ({ name, text, sub }) => (
  <div className="bg-neutral-900/50 border border-neutral-800 p-8 rounded-2xl min-w-[350px] mx-4">
    <div className="flex gap-1 mb-4">
      {[1,2,3,4,5].map(i => <Star key={i} className="w-4 h-4 text-yellow-500 fill-yellow-500" />)}
    </div>
    <p className="text-neutral-300 text-lg italic mb-6 leading-relaxed">"{text}"</p>
    <div>
      <div className="font-bold text-white">{name}</div>
      <div className="text-xs text-neutral-500 uppercase tracking-widest">{sub}</div>
    </div>
  </div>
);

export const LandingPage: React.FC<LandingPageProps> = ({ onEnter }) => {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const testimonials = [
    { name: "Alex K.", sub: "1.2M Subscribers", text: "I used to spend hours in Photoshop. Now I just upload my raw footage and get 3 bangers in seconds." },
    { name: "Sarah Tech", sub: "500K Subscribers", text: "The click-through rate on my latest video jumped by 40% after using this tool. It understands the algo." },
    { name: "Gaming Daily", sub: "2.8M Subscribers", text: "Finally an AI that understands gaming context. It captured the exact moment I needed." },
    { name: "Cooking w/ Joy", sub: "850K Subscribers", text: "The food shots it extracts are incredible. High contrast, appetizing, and perfectly framed." },
    { name: "Crypto King", sub: "300K Subscribers", text: "Saves me $500/month on designers. The variety of styles helps me A/B test effectively." },
  ];

  return (
    <div className="bg-shattered-glass relative w-full text-white selection:bg-red-500/30 overflow-x-hidden">
      
      {/* Sticky Glass Header */}
      <nav className="glass-header fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-12 py-4">
        <div className="text-xl font-bold tracking-tighter flex items-center gap-2 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <div className="w-3 h-3 bg-[#FF0000] rounded-sm rotate-45" />
          GETTHUMBNAIL
        </div>
        <div className="hidden lg:flex gap-8 text-xs font-bold text-neutral-400 uppercase tracking-widest">
          <button onClick={() => scrollTo('concept')} className="hover:text-white transition-colors">Concept</button>
          <button onClick={() => scrollTo('engine')} className="hover:text-white transition-colors">The Engine</button>
          <button onClick={() => scrollTo('workflow')} className="hover:text-white transition-colors">How It Works</button>
          <button onClick={() => scrollTo('impact')} className="hover:text-white transition-colors">Impact</button>
          <button onClick={() => scrollTo('testimonials')} className="hover:text-white transition-colors">Reviews</button>
        </div>
        <button 
          onClick={onEnter}
          className="bg-white text-black px-6 py-2.5 rounded-full text-xs font-bold hover:bg-neutral-200 transition-colors shadow-[0_0_15px_rgba(255,255,255,0.3)]"
        >
          LAUNCH APP
        </button>
      </nav>

      {/* 1. Hero Section */}
      <section className="min-h-screen w-full flex flex-col justify-center items-center text-center px-6 pt-20 relative">
        <div className="z-10 max-w-5xl">
          <span className="text-[#FF0000] font-bold tracking-[0.4em] text-xs md:text-sm uppercase mb-6 block">
            The Next Gen Studio
          </span>
          {/* Sizing adjusted to fit "THUMBNAILS" nicely */}
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-black text-white leading-[0.9] tracking-tighter mb-8 drop-shadow-2xl">
            THUMBNAILS <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-b from-white to-neutral-600">
              ON DEMAND
            </span>
          </h1>

          <p className="text-neutral-400 text-lg md:text-xl mb-12 max-w-2xl mx-auto font-light leading-relaxed">
            Stop guessing. Start dominating. Our proprietary AI engine generates high-CTR, 
            viral-ready thumbnails from your video context in seconds.
          </p>

          <div className="flex flex-col md:flex-row gap-4 justify-center items-center">
             <button
              onClick={onEnter}
              className="bg-[#FF0000] hover:bg-red-600 text-white px-10 py-5 rounded-full font-bold text-lg flex items-center gap-3 transition-all hover:scale-105 shadow-[0_0_40px_rgba(255,0,0,0.4)]"
            >
              START GENERATING <Play className="w-4 h-4 fill-white" />
            </button>
            <button 
              onClick={() => scrollTo('concept')}
              className="text-neutral-400 hover:text-white text-sm font-medium px-6 py-4 flex items-center gap-2"
            >
              Learn more <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Concept */}
      <Section id="concept" className="bg-black/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-block bg-neutral-900 text-[#FF0000] px-4 py-1 rounded-full text-xs font-bold mb-6 border border-neutral-800">
                THE PROBLEM
              </div>
              <h2 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
                THUMBNAILS ARE <br/> <span className="text-neutral-500">HARD WORK.</span>
              </h2>
              <p className="text-xl text-neutral-400 leading-relaxed mb-6">
                Most videos fail because they don't get the click. You spend days editing, only to upload a screenshot that nobody notices.
              </p>
              <p className="text-xl text-white leading-relaxed">
                We built an engine that reads your video frame-by-frame, understands the narrative arc, and synthesizes a single image that screams "Click Me".
              </p>
            </div>
            <div className="relative rounded-2xl overflow-hidden border border-neutral-800 shadow-2xl">
               <div className="absolute inset-0 bg-gradient-to-tr from-red-900/20 to-transparent mix-blend-overlay" />
               <img src="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=1000&auto=format&fit=crop" alt="AI Analysis" className="w-full h-auto opacity-80" />
               <div className="absolute bottom-6 left-6 right-6 bg-black/80 backdrop-blur p-4 rounded-xl border border-white/10">
                 <div className="flex items-center gap-3 mb-2">
                   <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                   <span className="text-xs font-mono text-green-500">ANALYSIS COMPLETE</span>
                 </div>
                 <div className="w-full bg-neutral-800 h-1 rounded-full overflow-hidden">
                   <div className="bg-green-500 w-full h-full" />
                 </div>
               </div>
            </div>
          </div>
        </div>
      </Section>

      {/* 3. Engine Features (Colorful Icons) */}
      <Section id="engine">
        <div className="max-w-6xl mx-auto w-full">
           <div className="mb-16 text-center md:text-left">
             <h2 className="text-4xl md:text-6xl font-bold mb-4">THE ENGINE</h2>
             <p className="text-neutral-500 text-xl">Powered by Vision-Language Models.</p>
           </div>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { icon: Zap, title: "Instant Synthesis", desc: "No queues. No waiting. Get 3 variations in under 10 seconds.", color: "text-yellow-400" },
                { icon: Layout, title: "Psychological Composition", desc: "Trained on millions of top-performing videos to understand what drives clicks.", color: "text-blue-500" },
                { icon: Globe, title: "Context Aware", desc: "We analyze your video file deeply to extract the most click-worthy visual hook.", color: "text-green-500" },
                { icon: MousePointer, title: "Clickbait Optimization", desc: "Automatically enhances expressions and lighting to maximize CTR.", color: "text-purple-500" },
                { icon: Activity, title: "Trend Analysis", desc: "Uses real-time data on trending thumbnail styles from top creators.", color: "text-pink-500" },
                { icon: BarChart, title: "A/B Ready Assets", desc: "Generates distinct variations specifically designed for A/B testing.", color: "text-orange-500" }
              ].map((f, i) => (
                <div key={i} className="bg-neutral-900/30 border border-neutral-800 p-8 rounded-2xl hover:border-neutral-600 transition-colors group">
                  <f.icon className={`w-10 h-10 mb-6 group-hover:scale-110 transition-transform ${f.color}`} />
                  <h3 className="text-2xl font-bold mb-3">{f.title}</h3>
                  <p className="text-neutral-400 leading-relaxed">{f.desc}</p>
                </div>
              ))}
           </div>
        </div>
      </Section>

      {/* 4. Workflow (Connected Timeline) */}
      <Section id="workflow" className="bg-gradient-to-b from-black to-neutral-900">
        <div className="max-w-6xl mx-auto w-full">
          <h2 className="text-4xl md:text-6xl font-bold mb-20 text-center">HOW IT WORKS</h2>
          <div className="relative">
             {/* Connection Line */}
             <div className="hidden md:block absolute top-12 left-0 right-0 h-0.5 bg-neutral-800 z-0"></div>
             
             <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
                {[
                  { step: "01", title: "Upload Video", desc: "Drag and drop your MP4 file. We process it locally." },
                  { step: "02", title: "AI Analysis", desc: "Our engine scans for emotion, action, and key moments." },
                  { step: "03", title: "Instant Generation", desc: "Receive 3 high-CTR variations in seconds." }
                ].map((item, i) => (
                  <div key={i} className="flex flex-col items-center text-center">
                    <div className="w-24 h-24 bg-black border-4 border-neutral-800 rounded-full flex items-center justify-center text-2xl font-black text-white mb-6 shadow-xl relative z-10">
                      {item.step}
                    </div>
                    <h3 className="text-2xl font-bold mb-3">{item.title}</h3>
                    <p className="text-neutral-400 max-w-xs">{item.desc}</p>
                  </div>
                ))}
             </div>
          </div>
        </div>
      </Section>

      {/* 5. Impact (Replaces Gallery) */}
      <Section id="impact">
        <div className="max-w-6xl mx-auto w-full">
           <div className="mb-24 text-center">
              <h2 className="text-5xl md:text-7xl font-black mb-6 tracking-tighter">
                REAL RESULTS <br/> 
                <span className="text-[#FF0000]">
                  FOR CREATORS
                </span>
              </h2>
              <p className="text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed">
                We don't just make pretty pictures. We make images that convert traffic into views.
              </p>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
             {[
               { icon: TrendingUp, val: "+145%", label: "Average CTR Increase", col: "text-green-400" },
               { icon: Eye, val: "10M+", label: "Views Generated", col: "text-blue-400" },
               { icon: Users, val: "2.4M", label: "New Subscribers Gained", col: "text-purple-400" },
               { icon: DollarSign, val: "$500k+", label: "Est. Creator Revenue", col: "text-yellow-400" }
             ].map((stat, i) => (
               <div key={i} className="bg-neutral-900/40 border border-neutral-800 p-8 rounded-2xl flex flex-col items-start justify-between min-h-[200px]">
                 <stat.icon className={`w-8 h-8 ${stat.col} mb-4`} />
                 <div>
                   <div className="text-5xl font-black text-white mb-2 tracking-tighter">{stat.val}</div>
                   <div className="text-sm font-bold text-neutral-500 uppercase tracking-widest">{stat.label}</div>
                 </div>
               </div>
             ))}
           </div>
        </div>
      </Section>

      {/* 6. Testimonials (Infinite Scroll) */}
      <Section id="testimonials" className="bg-black/80 overflow-hidden">
        <div className="w-full">
           <div className="text-center mb-16">
             <Star className="w-12 h-12 text-yellow-500 mx-auto mb-6" />
             <h2 className="text-3xl md:text-5xl font-bold">TRUSTED BY CREATORS</h2>
           </div>
           
           <div className="flex w-full overflow-hidden relative">
             <div className="flex animate-scroll hover:[animation-play-state:paused]">
               {/* Doubled list for smooth loop */}
               {[...testimonials, ...testimonials].map((t, i) => (
                 <TestimonialCard key={i} {...t} />
               ))}
             </div>
             {/* Gradient Masks */}
             <div className="absolute top-0 left-0 w-24 h-full bg-gradient-to-r from-black to-transparent pointer-events-none" />
             <div className="absolute top-0 right-0 w-24 h-full bg-gradient-to-l from-black to-transparent pointer-events-none" />
           </div>
        </div>
      </Section>

      {/* 7. Pricing */}
      <Section id="pricing">
        <div className="max-w-4xl mx-auto w-full text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-12">SIMPLE PRICING</h2>
          <div className="bg-black border border-neutral-800 rounded-3xl p-12 relative overflow-hidden max-w-lg mx-auto shadow-2xl">
             <div className="absolute top-0 right-0 bg-[#FF0000] text-white text-xs font-bold px-4 py-2">BETA ACCESS</div>
             <h3 className="text-2xl font-bold mb-2">Creator Pro</h3>
             <div className="text-5xl font-black mb-6">$0<span className="text-xl font-normal text-neutral-500">/mo</span></div>
             <p className="text-neutral-400 mb-8 px-8">During our beta period, all features including 4K generation and unlimited variations are completely free.</p>
             <button onClick={onEnter} className="w-full bg-white text-black py-4 rounded-xl font-bold hover:bg-neutral-200 transition-colors uppercase tracking-wider">
              ENTER STUDIO
            </button>
          </div>
        </div>
      </Section>

      {/* 8. FAQ & Footer */}
      <Section id="faq" className="min-h-[50vh] bg-neutral-900/20">
        <div className="max-w-3xl mx-auto w-full">
          <h2 className="text-3xl font-bold mb-12 text-center">FAQ</h2>
          <div className="space-y-6">
            <div className="border border-neutral-800 bg-neutral-900/50 p-6 rounded-xl">
              <h3 className="font-bold mb-2 text-lg">Is it really free?</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">Yes. While we are in open beta, we are gathering user feedback to improve our models. All features are free.</p>
            </div>
            <div className="border border-neutral-800 bg-neutral-900/50 p-6 rounded-xl">
              <h3 className="font-bold mb-2 text-lg">Do you store my video?</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">No. Video analysis happens in real-time in your browser session. Files are discarded immediately after analysis is complete.</p>
            </div>
            <div className="border border-neutral-800 bg-neutral-900/50 p-6 rounded-xl">
              <h3 className="font-bold mb-2 text-lg">Can I use these for commercial channels?</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">Absolutely. You own 100% of the rights to any image generated by the platform.</p>
            </div>
            <div className="border border-neutral-800 bg-neutral-900/50 p-6 rounded-xl">
              <h3 className="font-bold mb-2 text-lg">What video formats are supported?</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">We support .MP4, .MOV, and .WEBM files. For best results, ensure your video is at least 720p.</p>
            </div>
            <div className="border border-neutral-800 bg-neutral-900/50 p-6 rounded-xl">
              <h3 className="font-bold mb-2 text-lg">Why did the generation fail?</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">Sometimes heavy server load or obscure video codecs can cause issues. Try refreshing or using a standard H.264 MP4 file.</p>
            </div>
          </div>
        </div>
      </Section>

      <footer className="border-t border-neutral-900 bg-black py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-lg font-bold tracking-tighter flex items-center gap-2">
            <div className="w-3 h-3 bg-[#FF0000] rounded-sm" />
            GETTHUMBNAIL
          </div>
          <div className="text-neutral-500 text-sm text-center md:text-left">
            © 2025 GetThumbnail AI. All rights reserved. <br/>
            Designed for Creators.
          </div>
          <div className="flex gap-6">
             <Mail className="w-5 h-5 text-neutral-600 hover:text-white cursor-pointer transition-colors" />
             <Twitter className="w-5 h-5 text-neutral-600 hover:text-white cursor-pointer transition-colors" />
             <HelpCircle className="w-5 h-5 text-neutral-600 hover:text-white cursor-pointer transition-colors" />
          </div>
        </div>
      </footer>
    </div>
  );
};