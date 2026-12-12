import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Info, Plus, Send } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';
import '@/styles/landing.css';
import '@/styles/pages.css';

const faqs = [
  { q: 'Can I get investment advice?', a: 'No. FinSage provides tracking tools and educational information, not personalized financial, investment, or tax advice.' },
  { q: 'How often does the market briefing refresh?', a: 'It is scheduled to refresh every 30 minutes. Headlines can be delayed, incomplete, or temporarily unavailable.' },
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
  const [notice, setNotice] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('No message was sent: this form is not connected yet.');
    toast({
      title: 'Contact form not connected',
      description: 'No message was sent. You can browse the Help Center for current product information.',
    });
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
              <li><Link to="/help">Help Center <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></li>
              <li><Link to="/features">Explore the tools <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></li>
              <li><Link to="/privacy">Privacy information <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></li>
            </ul>
          </div>

          <div className="pg-form-panel" role="group" aria-labelledby="form-heading">
            <p id="form-heading" className="pg-form-title">Contact form preview</p>
            <p className="pg-note">
              <Info className="h-4 w-4" aria-hidden="true" />
              This form is not connected yet. Submitting it will not send your message.
            </p>
            <form onSubmit={handleSubmit} className="pg-form pg-form--loose mt-8" data-endpoint="">
              <div className="pg-form-grid">
                <div className="pg-field">
                  <Label htmlFor="name">Full name</Label>
                  <Input
                    id="name"
                    autoComplete="name"
                    className="pg-input"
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
                    className="pg-input"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="pg-field">
                <Label htmlFor="category">Category</Label>
                <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                  <SelectTrigger id="category" className="pg-select">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General inquiry</SelectItem>
                    <SelectItem value="support">Technical support</SelectItem>
                    <SelectItem value="billing">Billing question</SelectItem>
                    <SelectItem value="feature">Feature request</SelectItem>
                    <SelectItem value="partnership">Partnership</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="pg-field">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  className="pg-input"
                  value={formData.subject}
                  onChange={(e) => setFormData({...formData, subject: e.target.value})}
                  required
                />
              </div>

              <div className="pg-field">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  rows={6}
                  className="pg-input"
                  value={formData.message}
                  onChange={(e) => setFormData({...formData, message: e.target.value})}
                  placeholder="Tell us how we can help…"
                  required
                />
              </div>

              <button type="submit" className="lp-btn lp-btn--outline pg-btn--block">
                <Send className="h-4 w-4" aria-hidden="true" />
                Preview form response
              </button>
              <p className="pg-help" role="status" aria-live="polite">{notice}</p>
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
