import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Send, MessageSquare, HelpCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    category: '',
    message: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: 'Contact form not connected',
      description: 'No message was sent. You can browse the Help Center for current product information.',
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <PageTransition>
      <main id="main-content" role="main" className="max-w-6xl mx-auto px-6 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-display font-bold text-foreground mb-4">Get help with FinSage</h1>
          <p className="text-xl text-muted-foreground">Find answers about the tools and the information they show.</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Contact Form */}
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display">
                <MessageSquare className="h-5 w-5 text-primary" />
                Contact form preview
              </CardTitle>
              <CardDescription>
                This form is not connected yet. Submitting it will not send your message.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">General Inquiry</SelectItem>
                      <SelectItem value="support">Technical Support</SelectItem>
                      <SelectItem value="billing">Billing Question</SelectItem>
                      <SelectItem value="feature">Feature Request</SelectItem>
                      <SelectItem value="partnership">Partnership</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({...formData, subject: e.target.value})}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    rows={6}
                    value={formData.message}
                    onChange={(e) => setFormData({...formData, message: e.target.value})}
                    placeholder="Tell us how we can help..."
                    required
                  />
                </div>

                <Button type="submit" className="w-full gradient-bg text-primary-foreground">
                  <Send className="mr-2 h-4 w-4" />
                  Preview form response
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Product information */}
          <div className="space-y-8">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="font-display">Useful starting points</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link to="/help" className="flex min-h-11 items-center justify-between rounded-lg px-3 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Help Center <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                <Link to="/features" className="flex min-h-11 items-center justify-between rounded-lg px-3 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Explore the tools <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                <Link to="/privacy" className="flex min-h-11 items-center justify-between rounded-lg px-3 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Privacy information <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-display">
                  <HelpCircle className="h-5 w-5 text-primary" />
                  Frequently Asked Questions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium text-foreground mb-2">Can I get investment advice?</h4>
                  <p className="text-sm text-muted-foreground">
                    No. FinSage provides tracking tools and educational information, not personalized financial, investment, or tax advice.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground mb-2">How often does the market briefing refresh?</h4>
                  <p className="text-sm text-muted-foreground">
                    It is scheduled to refresh every 30 minutes. Headlines can be delayed, incomplete, or temporarily unavailable.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground mb-2">Are Premium plans available?</h4>
                  <p className="text-sm text-muted-foreground">
                    Subscriptions and payments are not available yet. See the Features page for tools you can use now.
                  </p>
                </div>
              </CardContent>
            </Card>

          </div>
        </div>
      </main>

      </PageTransition>
      <Footer />
    </div>
  );
};

export default Contact;
