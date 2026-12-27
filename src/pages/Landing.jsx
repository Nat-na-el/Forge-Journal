// src/pages/Landing.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  BarChart3,
  BookOpen,
  LineChart,
  ArrowRight,
  TrendingUp,
  Target,
  ShieldCheck,
  Brain,
  Trophy,
  Users,
  Globe,
  CheckCircle2,
  Infinity,
  ChevronRight,
  ChartLine,
  NotebookPen,
  Github
} from 'lucide-react';

const fadeInUp = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: "easeOut" }
  }
};

const HIGHLIGHT_COUNT = 4;

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2
    }
  }
};

export default function Landing() {
  const navigate = useNavigate();
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeHighlight, setActiveHighlight] = useState(0);

  useEffect(() => {
    // Simulate loading for smooth entrance animation
    setTimeout(() => setIsLoaded(true), 300);
  
    // Auto-rotate highlights
    const interval = setInterval(() => {
      setActiveHighlight(prev => (prev + 1) % HIGHLIGHT_COUNT);
    }, 6000);
  
    // Initialize flipping counter logic (adapted from CodePen)
    function Counter(selector, settings) {
      this.settings = Object.assign({
        digits: 5,
        delay: 250,
        direction: ''
      }, settings || {});
  
      this.DOM = {};
      this.build(selector);
  
      this.DOM.scope.addEventListener('transitionend', e => {
        if (e.pseudoElement === "::before" && e.propertyName === 'margin-top') {
          e.target.classList.remove('blur');
        }
      });
  
      this.count();
    }

    Counter.prototype = {
      build: function(selector) {
        var scopeElm = typeof selector === 'string'
              ? document.querySelector(selector)
              : selector
                ? selector
                : this.DOM.scope;
    
        scopeElm.innerHTML = Array(this.settings.digits + 1)
            .join('<div><b data-value="0"></b></div>');
    
        this.DOM = {
          scope: scopeElm,
          digits: scopeElm.querySelectorAll('b')
        };
      },
  
      count: function(newVal) {
        var countTo, settings = this.settings,
            digitsElms = this.DOM.digits;
        this.value = newVal || this.DOM.scope.dataset.value | 0;
        if (!this.value) return;
        countTo = (this.value + '').split('');
        if (settings.direction === 'rtl') {
          countTo = countTo.reverse();
          digitsElms = [].slice.call(digitsElms).reverse();
        }
        digitsElms.forEach(function(item, i) {
          if (+item.dataset.value !== Number(countTo[i]) && countTo[i] >= 0) {
            setTimeout(function(j) {
              var diff = Math.abs(countTo[j] - +item.dataset.value);
              item.dataset.value = countTo[j];
              if (diff > 3) item.className = 'blur';
            }, i * settings.delay, i);
          }
        });
      }
    };

    // Create counters for background
    new Counter('.stock-counter1', { digits: 6, direction: 'rtl', delay: 200 });
    new Counter('.stock-counter2', { digits: 5, direction: 'rtl', delay: 150 });
    new Counter('.stock-counter3', { digits: 7, direction: 'rtl', delay: 250 });

    // Randomly update counters every few seconds
    const randomCount = () => {
      document.querySelector('.stock-counter1').dataset.value = Math.floor(Math.random() * 1000000) + 100000;
      document.querySelector('.stock-counter2').dataset.value = Math.floor(Math.random() * 100000) + 10000;
      document.querySelector('.stock-counter3').dataset.value = Math.floor(Math.random() * 10000000) + 1000000;
    };
    randomCount();
    const counterInterval = setInterval(randomCount, 4000);
  
    return () => {
      clearInterval(counterInterval);
      clearInterval(interval);
    };
  }, []);

  const features = [
    {
      icon: <BarChart3 className="w-8 h-8 text-blue-600 dark:text-cyan-400" />,
      title: "Precision Trade Tracking",
      description: "Log trades in seconds: entry/exit, size, fees, tags and screenshots — manually, by CSV import, or synced from MT5. Multiple accounts included."
    },
    {
      icon: <LineChart className="w-8 h-8 text-cyan-600 dark:text-cyan-400" />,
      title: "Performance Reports",
      description: "Win rate, profit factor, expectancy, equity curve, calendar P&L and per-pair breakdowns from your own trades — with CSV export."
    },
    {
      icon: <NotebookPen className="w-8 h-8 text-purple-600 dark:text-purple-400" />,
      title: "Day View Journaling",
      description: "A calendar Day View with preparation and end-of-day recap templates, session logs, notes and screenshots for every trading day."
    },
    {
      icon: <ChartLine className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />,
      title: "Backtest & Replay",
      description: "Replay historical candles bar by bar and log backtest trades into the same journal, so practice and live results sit side by side."
    },
    {
      icon: <Target className="w-8 h-8 text-amber-600 dark:text-amber-400" />,
      title: "Goal Tracking System",
      description: "Set challenges for streaks, win rate, discipline and profit, and watch progress update automatically from your logged trades."
    },
    {
      icon: <Users className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />,
      title: "Playbooks & Community",
      description: "Write your setups as playbooks with rule checklists, tick them off per trade, and share ideas with other traders in Spaces."
    }
  ];

  const highlights = [
    {
      title: "Built around prop-firm rules",
      role: "Daily loss, max drawdown, consistency",
      content: "Track the numbers prop firms actually judge you on — daily P&L, best-day share, drawdown and streaks — before they become a breach."
    },
    {
      title: "Playbook rule checklists",
      role: "Discipline you can measure",
      content: "Every trade can snapshot the rules you followed or broke, so your review shows whether the loss was the market or the execution."
    },
    {
      title: "MT5 sync and CSV import",
      role: "No double entry",
      content: "Connect a MetaTrader 5 account with a read-only investor password, or import a CSV — re-importing the same file will not duplicate trades."
    },
    {
      title: "An AI mentor grounded in your data",
      role: "Coaching from your journal",
      content: "Ask for a review and the mentor answers from your real win rate, profit factor and habits — not generic advice."
    }
  ];

  const pricingPlans = [
    {
      name: "Starter",
      price: 0,
      period: "forever",
      features: [
        "Trade logging and Day View",
        "Dashboard and reports",
        "Playbooks and notebook",
        "CSV import and export"
      ],
      buttonText: "Get Started Free",
      buttonVariant: "outline",
      buttonAction: () => navigate('/register')
    },
    {
      name: "Pro",
      price: 35,
      period: "month",
      features: [
        "Everything in Starter",
        "Multi-account tracking",
        "MT5 account sync",
        "AI mentor coaching"
      ],
      buttonText: "Start with Pro",
      buttonVariant: "default",
      popular: true,
      buttonAction: () => navigate('/register')
    },
    {
      name: "Ultra",
      price: 99,
      period: "month",
      features: [
        "Everything in Pro",
        "Backtest and replay tools",
        "Challenges and Spaces",
        "Priority support"
      ],
      buttonText: "Start with Ultra",
      buttonVariant: "default",
      buttonAction: () => navigate('/register')
    }
  ];

  const howItWorks = [
    {
      step: 1,
      title: "Log Your Trades",
      description: "Record entry, exit, size, fees, tags and screenshots — or sync from MT5.",
      icon: <BookOpen className="w-12 h-12 text-blue-500" />
    },
    {
      step: 2,
      title: "See Your Numbers",
      description: "See win rate, profit factor, streaks and your best and worst pairs update from your trades.",
      icon: <Brain className="w-12 h-12 text-purple-500" />
    },
    {
      step: 3,
      title: "Track Progress",
      description: "Review each day in the Day View and track challenges against your prop-firm limits.",
      icon: <TrendingUp className="w-12 h-12 text-green-500" />
    },
    {
      step: 4,
      title: "Trade Your Playbook",
      description: "Follow your rule checklists, ask the AI mentor for a review, and repeat what works.",
      icon: <Trophy className="w-12 h-12 text-yellow-500" />
    }
  ];

  const faqs = [
    {
      question: "How secure is my trading data?",
      answer: "Your journal is stored in Supabase under your own account, protected by row-level security so only you can read or write it. MT5 connections use a read-only investor password — never your master password."
    },
    {
      question: "Can I import my existing trades?",
      answer: "Yes. Import from CSV (including semicolon-delimited broker exports) or sync a MetaTrader 5 account. Re-importing the same CSV will not create duplicates."
    },
    {
      question: "What does the AI mentor do?",
      answer: "It reviews your logged trades — win rate, profit factor, risk habits, best and worst pairs — and suggests concrete process changes. It is a coach, not a signal service, and it never tells you what to buy or sell."
    },
    {
      question: "What markets does Forge Journal support?",
      answer: "Anything you can log: forex, indices, metals, crypto, stocks and futures. MT5 sync covers brokers on MetaTrader 5."
    },
    {
      question: "Can I use Forge Journal on mobile?",
      answer: "Yes, the web app is responsive and works in a phone browser. There is no native app yet."
    },
    {
      question: "What's the cancellation policy?",
      answer: "Paid plans are monthly with no contract. You can cancel anytime and keep access until the end of the billing period."
    }
  ];

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-black via-gray-950 to-black text-white overflow-hidden">
      {/* Background Effects */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        {/* Stock Market Counters */}
        <div className="absolute top-1/4 left-1/4 opacity-20 scale-150 blur-md animate-pulse-slow">
          <div className="stock-counter stock-counter1" data-value="123456"></div>
        </div>
        <div className="absolute bottom-1/3 right-1/3 opacity-20 scale-125 blur-md animate-pulse-slow delay-500">
          <div className="stock-counter stock-counter2" data-value="78901"></div>
        </div>
        <div className="absolute top-2/3 left-2/3 opacity-20 scale-200 blur-md animate-pulse-slow delay-1000">
          <div className="stock-counter stock-counter3" data-value="2345678"></div>
        </div>
        
        {/* Floating Particles */}
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-blue-500/10 blur-xl animate-float"
            style={{
              width: `${Math.random() * 40 + 20}px`,
              height: `${Math.random() * 40 + 20}px`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDuration: `${Math.random() * 20 + 10}s`,
              animationDelay: `${Math.random() * 5}s`
            }}
          ></div>
        ))}
      </div>

      {/* Hero Section */}
      <motion.section
        initial="hidden"
        animate={isLoaded ? "visible" : "hidden"}
        variants={staggerContainer}
        className="relative z-10 min-h-screen flex flex-col justify-center px-6 lg:px-12 py-20"
      >
        <div className="max-w-6xl mx-auto text-center lg:text-left lg:flex lg:items-center lg:gap-12">
          <motion.div variants={fadeInUp} className="lg:w-1/2 mb-12 lg:mb-0">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-black mb-8 leading-tight">
              Master Your Trades
              <br />
              <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                Know Your Edge
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 mb-12 max-w-2xl mx-auto lg:mx-0">
              The trading journal for prop-firm traders. Track every trade, review every day, and see exactly where your edge — and your leaks — are.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Button
                onClick={() => navigate('/register')}
                className="group h-14 px-8 text-lg font-bold bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 transition-all duration-300 rounded-xl shadow-lg shadow-blue-900/30"
              >
                Start Free
                <ChevronRight className="ml-2 h-6 w-6 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/login')}
                className="h-14 px-8 text-lg font-bold text-white border-white/20 hover:border-white/40 hover:bg-white/5 rounded-xl"
              >
                Log In
              </Button>
            </div>
            <div className="mt-10 flex justify-center lg:justify-start gap-6 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-green-400" />
                <span>Your data stays yours</span>
              </div>
              <div className="flex items-center gap-2">
                <Infinity className="h-5 w-5 text-blue-400" />
                <span>MT5 sync + CSV import</span>
              </div>
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-purple-400" />
                <span>Works on phone and desktop</span>
              </div>
            </div>
          </motion.div>
          <motion.div variants={fadeInUp} className="lg:w-1/2 relative">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-blue-900/30 border border-white/10 p-4 backdrop-blur-sm bg-black/30">
              {/* Dashboard preview (illustrative numbers) */}
              <div className="space-y-4">
                <div className="text-[11px] uppercase tracking-wide text-gray-500">Example dashboard</div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 bg-black/40 rounded-xl">
                    <div className="text-sm text-gray-400">Win Rate</div>
                    <div className="text-2xl font-bold text-green-400">68%</div>
                  </div>
                  <div className="p-3 bg-black/40 rounded-xl">
                    <div className="text-sm text-gray-400">PnL</div>
                    <div className="text-2xl font-bold text-green-400">+$4,280</div>
                  </div>
                  <div className="p-3 bg-black/40 rounded-xl">
                    <div className="text-sm text-gray-400">R:R Avg</div>
                    <div className="text-2xl font-bold text-purple-400">2.8</div>
                  </div>
                </div>
                <div className="h-40 bg-black/40 rounded-xl flex items-center justify-center text-gray-400">
                  <LineChart className="h-16 w-16" />
                  <span className="ml-2">Performance Chart</span>
                </div>
                <div className="p-3 bg-black/40 rounded-xl">
                  <div className="text-sm text-gray-400 mb-2">Recent Trade</div>
                  <div className="flex justify-between">
                    <span>EUR/USD Long</span>
                    <span className="text-green-400">+$420</span>
                  </div>
                </div>
              </div>
              <div className="absolute -inset-8 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 blur-3xl opacity-50 animate-pulse-slow"></div>
            </div>
          </motion.div>
        </div>
      </motion.section>

      {/* Features Section */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={staggerContainer}
        className="py-24 px-6 relative z-10"
      >
        <div className="max-w-7xl mx-auto">
          <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl font-bold text-center mb-6">
            Built for Discipline
          </motion.h2>
          <motion.p variants={fadeInUp} className="text-xl text-gray-300 text-center mb-16 max-w-3xl mx-auto">
            Everything a serious journal needs: trades, Day View, playbooks, reports, backtest, challenges and an AI mentor.
          </motion.p>
          <motion.div variants={staggerContainer} className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                variants={fadeInUp}
                className="group p-8 rounded-2xl bg-black/30 border border-white/10 hover:border-blue-500/30 hover:bg-black/50 transition-all duration-300 backdrop-blur-md shadow-xl hover:shadow-2xl hover:shadow-blue-900/20"
              >
                <div className="mb-6 p-4 w-fit rounded-xl bg-gradient-to-br from-black/50 to-gray-900/50 border border-white/5 group-hover:border-blue-500/20 transition-colors">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-4 group-hover:text-blue-400 transition-colors">{feature.title}</h3>
                <p className="text-gray-300">{feature.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </motion.section>

      {/* How It Works */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={staggerContainer}
        className="py-24 px-6 bg-gradient-to-b from-transparent to-black relative z-10"
      >
        <div className="max-w-7xl mx-auto">
          <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl font-bold text-center mb-16">
            How It Works
          </motion.h2>
          <div className="grid md:grid-cols-4 gap-8">
            {howItWorks.map((step, index) => (
              <motion.div
                key={index}
                variants={fadeInUp}
                className="relative p-6 rounded-2xl bg-black/30 border border-white/10 backdrop-blur-md"
              >
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold px-4 py-1 rounded-full shadow-md">
                  Step {step.step}
                </div>
                <div className="text-center mb-4 mt-4">
                  {step.icon}
                </div>
                <h3 className="text-xl font-bold text-center mb-4">{step.title}</h3>
                <p className="text-gray-300 text-center">{step.description}</p>
                {index < howItWorks.length - 1 && (
                  <div className="hidden md:block absolute top-1/2 right-0 translate-x-1/2 -translate-y-1/2 text-blue-500">
                    <ArrowRight size={32} />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Highlights */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={staggerContainer}
        className="py-24 px-6 relative z-10"
      >
        <div className="max-w-7xl mx-auto text-center">
          <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl font-bold mb-16">
            Why Forge Journal
          </motion.h2>
          <div className="relative max-w-4xl mx-auto min-h-[260px]">
            {highlights.map((highlight, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0 }}
                animate={{ opacity: index === activeHighlight ? 1 : 0 }}
                transition={{ duration: 0.5 }}
                className="absolute top-0 left-0 w-full"
                style={{ pointerEvents: index === activeHighlight ? "auto" : "none" }}
              >
                <div className="p-8 rounded-2xl bg-black/30 border border-white/10 backdrop-blur-md shadow-2xl">
                  <div className="flex justify-center mb-6">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center">
                      <BookOpen className="h-8 w-8 text-white" />
                    </div>
                  </div>
                  <p className="text-lg text-gray-200 mb-6">{highlight.content}</p>
                  <div className="text-sm font-semibold">{highlight.title}</div>
                  <div className="text-sm text-gray-400">{highlight.role}</div>
                </div>
              </motion.div>
            ))}
          </div>
          <div className="flex justify-center gap-2 mt-8">
            {highlights.map((_, index) => (
              <button
                key={index}
                aria-label={`Show highlight ${index + 1}`}
                onClick={() => setActiveHighlight(index)}
                className={`h-2 rounded-full transition-all ${
                  index === activeHighlight ? "bg-blue-500 w-6" : "bg-gray-600 w-2"
                }`}
              />
            ))}
          </div>
        </div>
      </motion.section>

      {/* Pricing Section */}
      <motion.section
        id="pricing"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={staggerContainer}
        className="py-24 px-6 relative z-10"
      >
        <div className="max-w-7xl mx-auto text-center">
          <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl font-bold mb-6">
            Simple Pricing. Powerful Value.
          </motion.h2>
          <motion.p variants={fadeInUp} className="text-xl text-gray-300 mb-16 max-w-3xl mx-auto">
            Start free. Scale when ready. No hidden fees, no contracts – just pure trading power.
          </motion.p>
          <div className="grid md:grid-cols-3 gap-8">
            {pricingPlans.map((plan, index) => (
              <motion.div
                key={index}
                variants={fadeInUp}
                className={`p-8 rounded-2xl border backdrop-blur-md shadow-xl transition-all duration-300 ${
                  plan.popular
                    ? "bg-gradient-to-b from-black/50 to-gray-900/50 border-blue-500/30 scale-105"
                    : "bg-black/30 border-white/10 hover:border-blue-500/20"
                }`}
              >
                {plan.popular && (
                  <div className="inline-block px-4 py-1 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full text-sm font-bold mb-4">
                    Most Popular
                  </div>
                )}
                <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                <div className="text-5xl font-black mb-2">
                  ${plan.price}
                </div>
                <div className="text-sm text-gray-400 mb-8">per {plan.period}</div>
                <ul className="space-y-4 text-left mb-8 text-sm">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  onClick={plan.buttonAction}
                  variant={plan.buttonVariant}
                  className="w-full h-12 text-lg font-bold rounded-xl"
                >
                  {plan.buttonText}
                </Button>
              </motion.div>
            ))}
          </div>
          <p className="mt-12 text-sm text-gray-500">Monthly plans, no contract. Cancel anytime.</p>
        </div>
      </motion.section>

      {/* FAQ Section */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={staggerContainer}
        className="py-24 px-6 relative z-10"
      >
        <div className="max-w-4xl mx-auto">
          <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl font-bold text-center mb-16">
            Frequently Asked Questions
          </motion.h2>
          <div className="space-y-6">
            {faqs.map((faq, index) => (
              <motion.div key={index} variants={fadeInUp}>
                <details className="group">
                  <summary className="flex justify-between items-center py-4 px-6 bg-black/30 rounded-xl border border-white/10 cursor-pointer hover:bg-black/50 transition-all">
                    <span className="text-lg font-semibold">{faq.question}</span>
                    <ChevronRight className="h-5 w-5 text-gray-400 group-open:rotate-90 transition-transform" />
                  </summary>
                  <div className="mt-2 px-6 py-4 text-gray-300">
                    {faq.answer}
                  </div>
                </details>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* CTA Section */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={staggerContainer}
        className="py-24 px-6 text-center relative z-10"
      >
        <div className="max-w-4xl mx-auto relative">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 blur-3xl rounded-full opacity-50"></div>
          <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl font-bold mb-6 relative">
            Ready to Journal Properly?
          </motion.h2>
          <motion.p variants={fadeInUp} className="text-xl text-gray-300 mb-12 relative">
            Start free, log your first trades today, and upgrade only if you need more.
          </motion.p>
          <motion.div variants={fadeInUp} className="flex justify-center gap-4 relative">
            <Button
              onClick={() => navigate('/register')}
              className="group h-14 px-10 text-lg font-bold bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 transition-all duration-300 rounded-xl shadow-lg shadow-blue-900/30"
            >
              Start Free
              <ChevronRight className="ml-2 h-6 w-6 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/login')}
              className="h-14 px-10 text-lg font-bold text-white border-white/20 hover:border-white/40 hover:bg-white/5 rounded-xl"
            >
              Log In
            </Button>
          </motion.div>
        </div>
      </motion.section>

      {/* Contact Section */}
      <motion.section
        id="contact"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={staggerContainer}
        className="py-24 px-6 relative z-10"
      >
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Get in Touch</h2>
          <p className="text-gray-300 mb-8">
            Forge Journal is built in the open. Questions, bugs and feature
            requests are welcome on GitHub.
          </p>
          <a
            href="https://github.com/Nat-na-el/Forge-Journal/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 transition-colors font-semibold"
          >
            <Github className="h-5 w-5" />
            Open an issue on GitHub
          </a>
        </div>
      </motion.section>

      {/* Footer */}
      <footer className="py-12 px-6 bg-black text-gray-400 border-t border-gray-800 relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center text-white font-bold text-2xl">
              F
            </div>
            <span className="text-xl font-bold text-white">Forge Journal</span>
          </div>
          <nav className="flex gap-6">
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#contact" className="hover:text-white transition-colors">Contact</a>
            <a
              href="https://github.com/Nat-na-el/Forge-Journal"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              GitHub
            </a>
          </nav>
          <div>© {new Date().getFullYear()} Forge Journal</div>
        </div>
      </footer>
    </div>
  );
}
