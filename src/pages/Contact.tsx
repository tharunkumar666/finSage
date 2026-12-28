import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Info, Plus, Send } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FieldError } from '@/components/ui/field-error';
import { sendContactMessage } from '@/services/contact';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import GrievanceContact from '@/components/legal/GrievanceContact';
import PageTransition from '@/components/PageTransition';
import '@/styles/landing.css';
import '@/styles/pages.css';

const faqs = [
  { q: 'Can I get investment advice?', a: 'No. FinSage provides tracking tools and educational information, not personalized financial, investment, or tax advice.' },
  { q: 'How often does the market briefing refresh?', a: 'It is scheduled to refresh every 15 minutes. Headlines can be delayed, incomplete, or temporarily unavailable.' },
  { q: 'Are Premium plans available?', a: 'Subscriptions and payments are not available yet. See the Features page for tools you can use now.' },
];

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    category: '',
    message: ''
  });
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const [problems, setProblems] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    const found: Record<string, string> = {};
    if (!formData.name.trim()) found.name = 'Enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) found.email = 'Enter your email, such as name@example.com.';
    if (!formData.category) found.category = 'Choose what your message is about.';
    if (!formData.subject.trim()) found.subject = 'Enter a subject.';
    if (!formData.message.trim()) found.message = 'Write your message.';
    setProblems(found);
    const [first] = Object.keys(found);
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    setError('');
    setStatus('sending');
    try {
      await sendContactMessage({ ...formData, website });
      setStatus('sent');
      setFormData({ name: '', email: '', subject: '', category: '', message: '' });
    } catch (caught) {
      setStatus('idle');
      setError(caught instanceof Error ? caught.message : 'Your message could not be sent. Try again.');
    }
  };

  const clear = (id: string) => setProblems(({ [id]: _cleared, ...rest }) => rest);

  return (
    <div className="pg min-h-dvh">
      <Header />

      <PageTransition>
      <main id="main-content" role="main">
        <section className="lp-container pg-contact" aria-labelledby="contact-heading">
          <div>
            <h1 id="contact-heading">Get help with FinSage</h1>
            <p className="pg-hero__lead">Find answers about the tools and the information they show.</p>
            <p id="starting-heading" className="pg-links-head">Useful starting points</p>
            <ul className="pg-links" aria-labelledby="starting-heading">
              <li><Link to="/help"><span>Help Center</span><ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></li>
              <li><Link to="/features"><span>Explore the tools</span><ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></li>
              <li><Link to="/privacy"><span>Privacy information</span><ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></li>
            </ul>
            <p id="grievance-heading" className="pg-links-head">Privacy requests and complaints</p>
            <GrievanceContact />
            <p>We reply within one month.</p>
          </div>

          <div className="pg-form-card" role="group" aria-labelledby="form-heading">
            <p id="form-heading" className="pg-form-title">Send us a message</p>
            <p className="pg-note">
              <Info className="h-4 w-4" aria-hidden="true" />
              We use your name and email only to reply. Do not send passwords or account numbers.
            </p>
            <form onSubmit={handleSubmit} noValidate className="pg-form pg-form--loose mt-6">
              <div className="pg-form-grid">
                <div className="pg-field">
                  <Label htmlFor="name">Full name</Label>
                  <Input
                    id="name"
                    maxLength={100}
                    autoComplete="name"
                    value={formData.name}
                    aria-invalid={Boolean(problems.name)}
                    aria-describedby="name-error"
                    onChange={(e) => { clear('name'); setFormData({...formData, name: e.target.value}); }}
                    required
                  />
                  <FieldError id="name-error">{problems.name}</FieldError>
                </div>
                <div className="pg-field">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={formData.email}
                    aria-invalid={Boolean(problems.email)}
                    aria-describedby="email-error"
                    onChange={(e) => { clear('email'); setFormData({...formData, email: e.target.value}); }}
                    required
                  />
                  <FieldError id="email-error">{problems.email}</FieldError>
                </div>
              </div>

              <div className="pg-field">
                <Label htmlFor="category">Category</Label>
                <Select value={formData.category} onValueChange={(value) => { clear('category'); setFormData({...formData, category: value}); }}>
                  <SelectTrigger id="category" aria-invalid={Boolean(problems.category)} aria-describedby="category-error">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="privacy">Privacy request or complaint</SelectItem>
                    <SelectItem value="general">General inquiry</SelectItem>
                    <SelectItem value="support">Technical support</SelectItem>
                    <SelectItem value="feature">Feature request</SelectItem>
                    <SelectItem value="partnership">Partnership</SelectItem>
                  </SelectContent>
                </Select>
                <FieldError id="category-error">{problems.category}</FieldError>
              </div>

              <div className="pg-field">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  maxLength={150}
                  value={formData.subject}
                  aria-invalid={Boolean(problems.subject)}
                  aria-describedby="subject-error"
                  onChange={(e) => { clear('subject'); setFormData({...formData, subject: e.target.value}); }}
                  required
                />
                <FieldError id="subject-error">{problems.subject}</FieldError>
              </div>

              <div className="pg-field">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  maxLength={5000}
                  rows={6}
                  value={formData.message}
                  aria-invalid={Boolean(problems.message)}
                  aria-describedby="message-error"
                  onChange={(e) => { clear('message'); setFormData({...formData, message: e.target.value}); }}
                  placeholder="Tell us how we can help…"
                  required
                />
                <FieldError id="message-error">{problems.message}</FieldError>
              </div>

              {/* Hidden from people; bots that fill it in are ignored. */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>

              {error && <FieldError role="alert">{error}</FieldError>}
              <Button type="submit" size="lg" className="mt-2 w-full" loading={status === 'sending'}>
                {status !== 'sending' && <Send aria-hidden="true" />}
                Send message
              </Button>
              <p className="pg-help empty:hidden" role="status" aria-live="polite">{status === 'sent' && 'Thank you. We have your message and will reply by email within one month.'}</p>
            </form>
          </div>
        </section>

        <section className="pg-section" aria-labelledby="faq-heading">
          <div className="lp-container lp-rows-wrap">
            <div className="lp-head">
              <h2 id="faq-heading">Frequently asked questions</h2>
            </div>
            <ul className="lp-faq">
              {faqs.map((item) => (
                <li key={item.q}>
                  <details>
                    <summary><h3>{item.q}</h3><Plus className="h-5 w-5" aria-hidden="true" /></summary>
                    <div className="lp-faq__answer"><div><p>{item.a}</p></div></div>
                  </details>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      </PageTransition>
      <Footer />
    </div>
  );
};

export default Contact;
