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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    if (!formData.category) {
      setError('Choose what your message is about.');
      document.getElementById('category')?.focus();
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
            <form onSubmit={handleSubmit} className="pg-form pg-form--loose mt-6">
              <div className="pg-form-grid">
                <div className="pg-field">
                  <Label htmlFor="name">Full name</Label>
                  <Input
                    id="name"
                    maxLength={100}
                    autoComplete="name"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                  />
                </div>
                <div className="pg-field">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="pg-field">
                <Label htmlFor="category">Category</Label>
                <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                  <SelectTrigger id="category">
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
              </div>

              <div className="pg-field">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  maxLength={150}
                  value={formData.subject}
                  onChange={(e) => setFormData({...formData, subject: e.target.value})}
                  required
                />
              </div>

              <div className="pg-field">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  maxLength={5000}
                  rows={6}
                  value={formData.message}
                  onChange={(e) => setFormData({...formData, message: e.target.value})}
                  placeholder="Tell us how we can help…"
                  required
                />
              </div>

              {/* Hidden from people; bots that fill it in are ignored. */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>

              {error && <FieldError role="alert">{error}</FieldError>}
              <Button type="submit" variant="secondary" size="lg" className="mt-2 w-full" loading={status === 'sending'}>
                {status !== 'sending' && <Send aria-hidden="true" />}
                Send message
              </Button>
              <p className="pg-help" role="status" aria-live="polite">{status === 'sent' && 'Thank you. We have your message and will reply by email within one month.'}</p>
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
