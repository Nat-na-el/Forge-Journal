// src/pages/Landing.jsx — Journalx landing page.
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CheckCircle2, ChevronRight, Flame,
  Github, Globe, LineChart, NotebookPen, ShieldCheck, Target, Trophy,
  ChartLine,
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
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return ref;
}

function Counter({ to, suffix = '' }) {
  const [value, setValue] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf;
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 1200);
        setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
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

function LogoMark() {
  return (
    <span className="jx-mark" aria-hidden="true">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
        <path d="M4 17l5-6 4 3 7-8" stroke="#1c1005" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15 6h5v5" stroke="#1c1005" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const rootRef = useReveal();

  return (
    <div className="jx" ref={rootRef}>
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
            <button className="jx-btn jx-btn-amber jx-btn-sm" onClick={() => navigate('/register')}>Start free</button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="jx-hero">
          <div className="jx-hero-bg" aria-hidden="true" />
          <div className="jx-wrap jx-hero-grid">
            <div className="jx-reveal jx-in">
              <span className="jx-eyebrow"><span className="jx-dot" />Trading journal for prop-firm traders</span>
              <h1 className="jx-h1">Forge discipline.<br /><span className="jx-grad">Know your edge.</span></h1>
              <p className="jx-sub">
                Journalx turns every trade into evidence: accounts, playbooks, daily
                reviews and analytics that show exactly where your edge — and your
                leaks — are.
              </p>
              <div className="jx-cta-row">
                <button className="jx-btn jx-btn-amber" onClick={() => navigate('/register')}>
                  Start free <ArrowRight size={19} />
                </button>
                <button className="jx-btn jx-btn-ghost" onClick={() => navigate('/login')}>Sign in</button>
              </div>
              <div className="jx-trust">
                <span><ShieldCheck size={17} />Your data stays yours</span>
                <span><Flame size={17} />Free plan, no card</span>
                <span><Globe size={17} />Phone and desktop</span>
              </div>
            </div>

            <div className="jx-reveal jx-in jx-d2">
              <div className="jx-dash" aria-label="Example Journalx dashboard">
                <div className="jx-float jx-float-1">Best-day share<b className="jx-amber-t">within limit</b></div>
                <div className="jx-float jx-float-2">Playbook rules<b className="jx-up">followed</b></div>
                <div className="jx-dash-head">
                  <span className="jx-dash-title">Account overview</span>
                  <span className="jx-chip">Example</span>
                </div>
                <div className="jx-stats">
                  <div className="jx-stat"><small>Win rate</small><b className="jx-up">—%</b></div>
                  <div className="jx-stat"><small>Avg R</small><b className="jx-amber-t">—R</b></div>
                  <div className="jx-stat"><small>Equity</small><b>—</b></div>
                </div>
                <div className="jx-chart">
                  <svg viewBox="0 0 520 190" width="100%" height="170" role="img" aria-label="Illustrative equity curve">
                    <defs>
                      <linearGradient id="jxFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="jxStroke" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#ea580c" />
                      </linearGradient>
                    </defs>
                    {[38, 76, 114, 152].map((y) => (
                      <line key={y} x1="0" y1={y} x2="520" y2={y} stroke="rgba(255,255,255,.07)" strokeDasharray="4 6" />
                    ))}
                    <path className="jx-area" fill="url(#jxFill)" d="M0,158 C60,150 90,128 140,132 C190,136 215,104 270,98 C325,92 350,116 400,84 C440,58 480,44 520,30 L520,190 L0,190 Z" />
                    <path className="jx-line" fill="none" stroke="url(#jxStroke)" strokeWidth="3.5" strokeLinecap="round"
                      d="M0,158 C60,150 90,128 140,132 C190,136 215,104 270,98 C325,92 350,116 400,84 C440,58 480,44 520,30" />
                    <circle cx="520" cy="30" r="5" fill="#f59e0b" />
                  </svg>
                </div>
              </div>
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
                    className={`jx-btn ${plan.popular ? 'jx-btn-amber' : 'jx-btn-ghost'}`}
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
              <h2>Your next trade deserves<br /><span className="jx-grad">a proper review.</span></h2>
              <p>Start free, log your first trades today, and let the numbers tell you what to fix.</p>
              <div className="jx-cta-row" style={{ justifyContent: 'center' }}>
                <button className="jx-btn jx-btn-amber" onClick={() => navigate('/register')}>
                  Start free <ArrowRight size={19} />
                </button>
                <button className="jx-btn jx-btn-ghost" onClick={() => navigate('/login')}>Sign in</button>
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
