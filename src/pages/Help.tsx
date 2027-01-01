import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import '@/styles/landing.css';
import '@/styles/pages.css';

const helpItems = [
  {
    question: 'Where do I start?',
    answer: 'Choose a section from your dashboard: investments to record holdings, goals to set a target, or debt to compare payoff approaches. You can fill in your workspace a little at a time.'
  },
  {
    question: 'What does the market briefing include?',
    answer: 'It has two views, and switches between them by itself: India from 8:30 am to 4 pm IST, World the rest of the day. Tap either to choose; your pick stays until the next switch. India covers the Sensex and Nifty, companies in the news, and RBI, SEBI, rupee, bond, commodity and IPO news when there is any. World covers markets in the US, Europe, Asia-Pacific, Latin America, the Middle East and Africa. Headlines come from Google News and Yahoo Finance. The feed is scheduled to refresh every 15 minutes. Headlines may be delayed, incomplete, or unavailable.'
  },
  {
    question: 'Where are the market view and stock insights?',
    answer: 'The market view is on your dashboard. For a stock listed on NSE, open Investments, tap the options button beside the holding and choose Stock insights. The figures come from NSE India after the market closes and are collected on weekday evenings, so a stock you add today appears after the next update. They can be delayed, incomplete, or unavailable.'
  },
  {
    question: 'Does FinSage tell me what to buy or sell?',
    answer: 'No. FinSage provides tracking tools, calculations, and educational summaries. It does not provide personalized financial, investment, or tax advice. Check information with reliable sources and a qualified professional before acting.'
  },
  {
    question: 'Are Premium plans available?',
    answer: 'Premium subscriptions and payment are not available yet. You can use the existing tools listed on the Features page.'
  },
  {
    question: 'Where can I learn how my information is handled?',
    answer: 'Read the Privacy Policy and Terms pages for details about the service and its limits.'
  },
];

const Help = () => (
  <div className="pg min-h-dvh">
    <Header />
    <main id="main-content">
      <section className="pg-hero pg-hero--quiet" aria-labelledby="help-heading">
        <div className="lp-container lp-rows-wrap">
          <div className="pg-sticky">
            <h1 id="help-heading">Help with FinSage</h1>
            <p className="pg-hero__lead">Answers about the tools, market briefings, and what to expect from FinSage.</p>
            <p className="pg-hero__aside">
              Looking for a specific tool? <Link to="/features" className="lp-link">Browse the Features page</Link>
            </p>
          </div>
          <ul className="lp-faq">
            {helpItems.map((item, index) => (
              <li key={item.question}>
                <details open={index === 0}>
                  <summary><h2 className="pg-faq-q">{item.question}</h2><Plus className="h-5 w-5" aria-hidden="true" /></summary>
                  <div className="lp-faq__answer"><div><p>{item.answer}</p></div></div>
                </details>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default Help;
