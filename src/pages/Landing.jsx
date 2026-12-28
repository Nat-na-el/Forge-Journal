// src/pages/Landing.jsx — Journalx landing page (rich blue-black, animated background).
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CheckCircle2, ChevronRight, Flame,
  Github, Globe, LineChart, NotebookPen, ShieldCheck, Target, Trophy,
  ChartLine, Sparkles,
} from 'lucide-react';
import './landing.css';

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const els = root.querySelectorAll('.jx-reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('jx-in'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('jx-in'); io.unobserve(e.target); }
      }),
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return ref;
}

/* Lightweight particle-network canvas behind everything. */
function ParticleField() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let w = 0;
    let h = 0;
    let pts = [];
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mobile = w < 640;
      const count = mobile
        ? Math.min(34, Math.max(16, Math.round((w * h) / 32000)))
        : Math.min(72, Math.max(30, Math.round((w * h) / 26000)));
      pts = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.7 + 0.6,
        hue: [217, 199, 258][Math.floor(Math.random() * 3)],
      }));
    };

    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;
        const mdx = p.x - mouse.x;
        const mdy = p.y - mouse.y;
        const md = Math.hypot(mdx, mdy);
        if (md < 130 && md > 0.1) {
          p.x += (mdx / md) * 0.55;
          p.y += (mdy / md) * 0.55;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 70%, 58%, 0.55)`;
        ctx.shadowColor = `hsla(${p.hue}, 70%, 50%, 0.5)`;
        ctx.shadowBlur = 4;
        ctx.fill();
        ctx.shadowBlur = 0;
        for (let j = i + 1; j < pts.length; j += 1) {
          const q = pts[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 118) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `hsla(217, 70%, 55%, ${0.12 * (1 - d / 118)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(frame);
    };

    let running = !reduced;
    const onVisibility = () => {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!reduced && !running) { running = true; raf = requestAnimationFrame(frame); }
    };
    const onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999; };
    resize();
    if (reduced) {
      frame();
      cancelAnimationFrame(raf);
    } else {
      raf = requestAnimationFrame(frame);
    }
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, []);
  return <canvas ref={canvasRef} className="jx-particles" aria-hidden="true" />;
}

function Counter({ to, suffix = '' }) {
  const [value, setValue] = useState(to); // final value first — never blank
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf;
    if (!('IntersectionObserver' in window)) { setValue(to); return undefined; }
    const fallback = setTimeout(() => setValue(to), 3000);
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      clearTimeout(fallback);
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 1300);
        setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.15, rootMargin: '0px 0px -20px 0px' });
    io.observe(el);
    return () => { io.disconnect(); clearTimeout(fallback); cancelAnimationFrame(raf); };
  }, [to]);
  return <b ref={ref}>{value}{suffix}</b>;
}

const FEATURES = [
  { icon: BookOpen, title: 'Trade journaling', text: 'Log entry, exit, size, fees, tags and screenshots in seconds — or import a CSV. Every account in one place.' },
  { icon: LineChart, title: 'Analytics that matter', text: 'Win rate, average R multiple, profit factor, equity curve and calendar P&L, computed from your own trades.' },
  { icon: Target, title: 'Prop-firm accounts', text: 'Track evaluations and funded accounts against daily loss, max drawdown and best-day consistency rules.' },
  { icon: NotebookPen, title: 'Playbooks & daily journal', text: 'Write setups as rule checklists, tick them off per trade, and keep a Day View recap for every session.' },
  { icon: Trophy, title: 'Challenges & payouts', text: 'Set streak, discipline and profit challenges, and record payouts as your accounts progress.' },
  { icon: ChartLine, title: 'Backtesting & Spaces', text: 'Replay candles bar by bar, log backtest trades beside live ones, and share ideas in Spaces.' },
];

const STEPS = [
  { title: 'Log your trades', text: 'Add trades manually or import a CSV. Attach screenshots, tags and the playbook you followed.' },
  { title: 'See your numbers', text: 'Journalx turns the log into win rate, R multiples, equity curve and per-pair breakdowns.' },
  { title: 'Review and improve', text: 'Check the Day View, watch challenge progress, and fix the leak the data points at.' },
];

const PLANS = [
  { name: 'Starter', price: 0, per: 'forever', cta: 'Start free', features: ['Trade logging and Day View', 'Dashboard and analytics', 'Playbooks and notebook', 'CSV import and export'] },
  { name: 'Pro', price: 35, per: 'per month', cta: 'Start with Pro', popular: true, features: ['Everything in Starter', 'Multi-account tracking', { text: 'MT5 account sync', soon: true }, 'AI mentor coaching'] },
  { name: 'Ultra', price: 99, per: 'per month', cta: 'Start with Ultra', features: ['Everything in Pro', 'Backtest and replay tools', 'Challenges and Spaces', 'Priority support'] },
];

const FAQS = [
  { q: 'How secure is my trading data?', a: 'Your journal lives in Supabase under your own account, protected by row-level security so only you can read or write it.' },
  { q: 'Can I import my existing trades?', a: 'Yes — CSV import is built in, including semicolon-delimited broker exports, and re-importing the same file will not create duplicates. MT5 sync is coming soon.' },
  { q: 'What markets does Journalx support?', a: 'Anything you can log: forex, indices, metals, crypto, stocks and futures.' },
  { q: 'Can I use Journalx on mobile?', a: 'Yes. The web app is responsive and works in a phone browser. There is no native app yet.' },
  { q: 'How do paid plans work?', a: 'Starter is free forever. Paid plans are monthly with no contract; card checkout is coming soon, and you can start free today.' },
];

const TICKER = ['XAUUSD', 'EURUSD', 'GBPJPY', 'US30', 'NAS100', 'BTCUSD', 'GBPUSD', 'USDJPY', 'US500', 'ETHUSD'];

/* Illustrative candles for the mock — shapes only, no prices. */
const CANDLES = [
  { h: 34, up: true }, { h: 48, up: true }, { h: 30, up: false }, { h: 56, up: true },
  { h: 42, up: false }, { h: 64, up: true }, { h: 50, up: true }, { h: 38, up: false },
  { h: 72, up: true }, { h: 58, up: true }, { h: 80, up: true }, { h: 66, up: false },
  { h: 88, up: true }, { h: 96, up: true },
];

function LogoMark() {
  return (
    <span className="jx-mark" aria-hidden="true">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
        <path d="M4 17l5-6 4 3 7-8" stroke="#eaf6ff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15 6h5v5" stroke="#eaf6ff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function AnimatedBackground() {
  return (
    <div className="jx-bg" aria-hidden="true">
      <div className="jx-aurora jx-aurora-1" />
      <div className="jx-aurora jx-aurora-2" />
      <div className="jx-aurora jx-aurora-3" />
      <div className="jx-aurora jx-aurora-4" />
      <div className="jx-stars jx-stars-1" />
      <div className="jx-stars jx-stars-2" />
      <div className="jx-stars jx-stars-3" />
      <div className="jx-grid-floor" />
      <div className="jx-beam jx-beam-1" />
      <div className="jx-beam jx-beam-2" />
      <ParticleField />
      <div className="jx-vignette" />
    </div>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const rootRef = useReveal();
  const heroRef = useRef(null);

  /* Pointer spotlight + gentle dashboard tilt in the hero. */
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return undefined;
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
      el.style.setProperty('--rx', `${(((e.clientY - r.top) / r.height) - 0.5) * -5}deg`);
      el.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width) - 0.5) * 7}deg`);
    };
    el.addEventListener('pointermove', onMove, { passive: true });
    return () => el.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <div className="jx" ref={rootRef}>
      <AnimatedBackground />
      <header className="jx-nav">
        <div className="jx-wrap jx-nav-in">
          <a className="jx-logo" href="#top"><LogoMark />Journalx</a>
          <nav className="jx-links" aria-label="Sections">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="jx-nav-cta">
            <button className="jx-btn jx-btn-ghost jx-btn-sm" onClick={() => navigate('/login')}>Sign in</button>
            <button className="jx-btn jx-btn-primary jx-btn-sm" onClick={() => navigate('/register')}>Start free</button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="jx-hero" ref={heroRef}>
          <div className="jx-spotlight" aria-hidden="true" />
          <div className="jx-wrap jx-hero-grid">
            <div className="jx-reveal jx-in">
              <span className="jx-eyebrow"><span className="jx-dot" />Trading journal for prop-firm traders</span>
              <h1 className="jx-h1">
                Forge discipline.<br />
                <span className="jx-grad">Know your edge.</span>
              </h1>
              <p className="jx-sub">
                Journalx turns every trade into evidence: accounts, playbooks, daily
                reviews and analytics that show exactly where your edge — and your
                leaks — are.
              </p>
              <div className="jx-cta-row">
                <button className="jx-btn jx-btn-primary jx-btn-lg" onClick={() => navigate('/register')}>
                  Start free <ArrowRight size={19} />
                </button>
                <button className="jx-btn jx-btn-ghost jx-btn-lg" onClick={() => navigate('/login')}>Sign in</button>
              </div>
              <div className="jx-trust">
                <span><ShieldCheck size={17} />Your data stays yours</span>
                <span><Flame size={17} />Free plan, no card</span>
                <span><Globe size={17} />Phone and desktop</span>
              </div>
            </div>

            <div className="jx-reveal jx-in jx-d2 jx-dash-scene">
              <div className="jx-dash" aria-label="Example Journalx dashboard">
                <div className="jx-dash-shine" aria-hidden="true" />
                <div className="jx-float jx-float-1">Best-day share<b className="jx-cyan-t">18% · within limit</b></div>
                <div className="jx-float jx-float-2">Playbook rules<b className="jx-up">9/10 followed</b></div>
                <div className="jx-float jx-float-3"><Sparkles size={15} /> Review streak<b className="jx-violet-t">6 days</b></div>
                <div className="jx-dash-head">
                  <span className="jx-dash-title"><span className="jx-live-dot" />Account overview</span>
                  <span className="jx-chip">Example</span>
                </div>
                <div className="jx-stats">
                  <div className="jx-stat"><small>Win rate</small><b className="jx-up">58%</b></div>
                  <div className="jx-stat"><small>Avg R</small><b className="jx-cyan-t">+1.8R</b></div>
                  <div className="jx-stat"><small>Profit factor</small><b>1.64</b></div>
                </div>
                <div className="jx-chart">
                  <svg viewBox="0 0 520 190" width="100%" height="170" role="img" aria-label="Illustrative equity curve">
                    <defs>
                      <linearGradient id="jxFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1e40af" stopOpacity="0.45" />
                        <stop offset="55%" stopColor="#0e7490" stopOpacity="0.16" />
                        <stop offset="100%" stopColor="#0e7490" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="jxStroke" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#2563eb" />
                        <stop offset="55%" stopColor="#0e7490" />
                        <stop offset="100%" stopColor="#7c6bb0" />
                      </linearGradient>
                      <filter id="jxGlow" x="-20%" y="-40%" width="140%" height="180%">
                        <feGaussianBlur stdDeviation="5" result="b" />
                        <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
                      </filter>
                    </defs>
                    {[38, 76, 114, 152].map((y) => (
                      <line key={y} x1="0" y1={y} x2="520" y2={y} stroke="rgba(120,150,210,.10)" strokeDasharray="4 6" />
                    ))}
                    <path className="jx-area" fill="url(#jxFill)" d="M0,158 C60,150 90,128 140,132 C190,136 215,104 270,98 C325,92 350,116 400,84 C440,58 480,44 520,30 L520,190 L0,190 Z" />
                    <path className="jx-line-glow" fill="none" stroke="#0e7490" strokeOpacity="0.18" strokeWidth="9" strokeLinecap="round"
                      d="M0,158 C60,150 90,128 140,132 C190,136 215,104 270,98 C325,92 350,116 400,84 C440,58 480,44 520,30" />
                    <path className="jx-line" fill="none" stroke="url(#jxStroke)" strokeWidth="3.5" strokeLinecap="round" filter="url(#jxGlow)"
                      d="M0,158 C60,150 90,128 140,132 C190,136 215,104 270,98 C325,92 350,116 400,84 C440,58 480,44 520,30" />
                    <circle className="jx-end-pulse" cx="512" cy="32" r="7" fill="none" stroke="#0e7490" strokeWidth="2" />
                    <circle cx="512" cy="32" r="5" fill="#93c5fd" />
                  </svg>
                  <div className="jx-candles" aria-hidden="true">
                    {CANDLES.map((c, i) => (
                      <span
                        key={i}
                        className={`jx-candle ${c.up ? 'jx-candle-up' : 'jx-candle-down'}`}
                        style={{ height: `${c.h}%`, animationDelay: `${i * 0.18}s` }}
                      />
                    ))}
                  </div>
                </div>
                <p className="jx-dash-note">Example data — your numbers come from your own trades.</p>
              </div>
            </div>
          </div>

          <div className="jx-ticker" aria-hidden="true">
            <div className="jx-ticker-track">
              {[0, 1].map((copy) => (
                <div className="jx-ticker-set" key={copy}>
                  {TICKER.map((s) => (
                    <span className="jx-tick" key={`${copy}-${s}`}>
                      <i className="jx-tick-dot" />{s}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="jx-section" id="features">
          <div className="jx-wrap">
            <p className="jx-kicker jx-reveal">Features</p>
            <h2 className="jx-h2 jx-reveal">Everything a serious journal needs</h2>
            <p className="jx-lead jx-reveal">One workspace for trades, accounts, playbooks, reviews and community — no spreadsheet archaeology.</p>
            <div className="jx-grid">
              {FEATURES.map((f, i) => (
                <article key={f.title} className={`jx-card jx-reveal jx-d${(i % 3) + 1}`}>
                  <div className="jx-icon"><f.icon size={25} /></div>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="jx-section" id="how" style={{ paddingTop: 0 }}>
          <div className="jx-wrap">
            <p className="jx-kicker jx-reveal">How it works</p>
            <h2 className="jx-h2 jx-reveal">Three steps to a cleaner process</h2>
            <p className="jx-lead jx-reveal">Minutes a day. The compounding is in the review.</p>
            <div className="jx-steps">
              {STEPS.map((s, i) => (
                <article key={s.title} className={`jx-step jx-reveal jx-d${i + 1}`}>
                  <div className="jx-step-num">0{i + 1}</div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="jx-section" style={{ paddingTop: 0 }}>
          <div className="jx-wrap">
            <div className="jx-band jx-reveal">
              <div>
                <h2>Built around the rules prop firms judge you on</h2>
                <p>
                  Daily loss, maximum drawdown, best-day consistency, streaks and
                  payout progress — tracked from your logged trades, so a breach
                  never surprises you.
                </p>
              </div>
              <div className="jx-counters">
                <div className="jx-counter"><Counter to={6} /><span>tools in one journal</span></div>
                <div className="jx-counter"><Counter to={3} /><span>steps to review</span></div>
                <div className="jx-counter"><Counter to={0} suffix="" /><span>spreadsheets needed</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="jx-section" id="pricing" style={{ paddingTop: 0 }}>
          <div className="jx-wrap">
            <p className="jx-kicker jx-reveal">Pricing</p>
            <h2 className="jx-h2 jx-reveal">Start free. Scale when ready.</h2>
            <p className="jx-lead jx-reveal">No hidden fees and no contract. Paid checkout is coming soon — the free plan is live today.</p>
            <div className="jx-price-grid">
              {PLANS.map((plan, i) => (
                <article key={plan.name} className={`jx-plan jx-reveal jx-d${i + 1}${plan.popular ? ' jx-plan-pop' : ''}`}>
                  {plan.popular && <span className="jx-pop">Most popular</span>}
                  <h3>{plan.name}</h3>
                  <div className="jx-price">${plan.price}</div>
                  <div className="jx-per">{plan.per}</div>
                  <ul>
                    {plan.features.map((f) => {
                      const item = typeof f === 'string' ? { text: f } : f;
                      return (
                        <li key={item.text}>
                          <CheckCircle2 size={18} />
                          <span>{item.text}{item.soon && <span className="jx-soon">coming soon</span>}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <button
                    className={`jx-btn ${plan.popular ? 'jx-btn-primary' : 'jx-btn-ghost'}`}
                    onClick={() => navigate('/register')}
                  >
                    {plan.cta}
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="jx-section" id="faq" style={{ paddingTop: 0 }}>
          <div className="jx-wrap">
            <p className="jx-kicker jx-reveal">FAQ</p>
            <h2 className="jx-h2 jx-reveal">Questions, answered</h2>
            <p className="jx-lead jx-reveal">Anything else? Journalx is built in the open on GitHub.</p>
            <div className="jx-faq">
              {FAQS.map((f, i) => (
                <details key={f.q} className={`jx-reveal jx-d${(i % 3) + 1}`}>
                  <summary>{f.q}<ChevronRight size={19} /></summary>
                  <div className="jx-a">{f.a}</div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="jx-section" style={{ paddingTop: 0 }}>
          <div className="jx-wrap">
            <div className="jx-final jx-reveal">
              <div className="jx-final-glow" aria-hidden="true" />
              <h2>Your next trade deserves<br /><span className="jx-grad">a proper review.</span></h2>
              <p>Start free, log your first trades today, and let the numbers tell you what to fix.</p>
              <div className="jx-cta-row" style={{ justifyContent: 'center' }}>
                <button className="jx-btn jx-btn-primary jx-btn-lg" onClick={() => navigate('/register')}>
                  Start free <ArrowRight size={19} />
                </button>
                <button className="jx-btn jx-btn-ghost jx-btn-lg" onClick={() => navigate('/login')}>Sign in</button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="jx-footer" id="contact">
        <div className="jx-wrap jx-footer-in">
          <a className="jx-logo" href="#top" style={{ fontSize: 18 }}><LogoMark />Journalx</a>
          <nav aria-label="Footer">
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
            <a href="https://github.com/Nat-na-el/Forge-Journal" target="_blank" rel="noopener noreferrer">
              <Github size={15} style={{ verticalAlign: -2, marginRight: 5 }} />GitHub
            </a>
          </nav>
          <span>© {new Date().getFullYear()} Journalx</span>
        </div>
      </footer>
    </div>
  );
}
