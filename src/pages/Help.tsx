import { Link } from 'react-router-dom';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const helpItems = [
  {
    question: 'Where do I start?',
    answer: 'Choose a section from your dashboard: investments to record holdings, goals to set a target, or debt to compare payoff approaches. You can fill in your workspace a little at a time.'
  },
  {
    question: 'What does the market briefing include?',
    answer: 'It brings together headlines about India and US markets from Google News and Yahoo Finance. The feed is scheduled to refresh every 30 minutes. Headlines may be delayed, incomplete, or unavailable.'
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
  <div className="min-h-dvh bg-background">
    <Header />
    <main id="main-content" className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
      <p className="mb-3 text-sm font-semibold text-primary">Support</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground">Help with FinSage</h1>
      <p className="mb-8 mt-4 text-base leading-7 text-muted-foreground">Answers about the tools, market briefings, and what to expect from FinSage.</p>
      <Accordion type="single" collapsible className="space-y-2">
        {helpItems.map((item, index) => (
          <AccordionItem key={item.question} value={`item-${index}`} className="rounded-xl border border-border px-4">
            <AccordionTrigger className="text-left font-medium text-foreground">{item.question}</AccordionTrigger>
            <AccordionContent className="leading-6 text-muted-foreground">{item.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <p className="mt-8 text-sm text-muted-foreground">Looking for a specific tool? <Link to="/features" className="font-semibold text-primary underline-offset-4 hover:underline">Browse the Features page</Link>.</p>
    </main>
    <Footer />
  </div>
);

export default Help;
