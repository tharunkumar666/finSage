
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, Check, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const RiskQuiz = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const outcomeRef = useRef<HTMLHeadingElement>(null);
  const stepLabelRef = useRef<HTMLParagraphElement>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [isCompleted, setIsCompleted] = useState(false);
  const [riskScore, setRiskScore] = useState(0);
  const [riskLevel, setRiskLevel] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [hasInvestments, setHasInvestments] = useState(false);

  useEffect(() => {
    checkExistingInvestments();
  }, []);

  const checkExistingInvestments = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('investments')
        .select('id')
        .eq('user_id', user.id)
        .limit(1);

      if (error) throw error;
      setHasInvestments(data && data.length > 0);
    } catch (error) {
      console.error('Error checking investments:', error);
    }
  };

  const questions = [
    {
      id: 1,
      question: "What is your age group?",
      options: [
        { text: "Under 25", score: 4 },
        { text: "25-35", score: 3 },
        { text: "36-50", score: 2 },
        { text: "Over 50", score: 1 }
      ]
    },
    {
      id: 2,
      question: "What is your investment experience?",
      options: [
        { text: "Complete beginner", score: 1 },
        { text: "Some experience", score: 2 },
        { text: "Moderate experience", score: 3 },
        { text: "Highly experienced", score: 4 }
      ]
    },
    {
      id: 3,
      question: "How long do you plan to invest?",
      options: [
        { text: "Less than 1 year", score: 1 },
        { text: "1-3 years", score: 2 },
        { text: "3-10 years", score: 3 },
        { text: "More than 10 years", score: 4 }
      ]
    },
    {
      id: 4,
      question: "How would you react to a 20% drop in your portfolio value?",
      options: [
        { text: "Sell everything immediately", score: 1 },
        { text: "Sell some investments", score: 2 },
        { text: "Hold and wait", score: 3 },
        { text: "Buy more at lower prices", score: 4 }
      ]
    },
    {
      id: 5,
      question: "What is your primary investment goal?",
      options: [
        { text: "Capital preservation", score: 1 },
        { text: "Steady income", score: 2 },
        { text: "Moderate growth", score: 3 },
        { text: "Maximum growth", score: 4 }
      ]
    },
    {
      id: 6,
      question: "What percentage of your income can you invest?",
      options: [
        { text: "Less than 5%", score: 1 },
        { text: "5-10%", score: 2 },
        { text: "10-20%", score: 3 },
        { text: "More than 20%", score: 4 }
      ]
    },
    {
      id: 7,
      question: "How important is liquidity (easy access to your money)?",
      options: [
        { text: "Very important", score: 1 },
        { text: "Somewhat important", score: 2 },
        { text: "Not very important", score: 3 },
        { text: "Not important at all", score: 4 }
      ]
    },
    {
      id: 8,
      question: "What is your knowledge of financial markets?",
      options: [
        { text: "Very limited", score: 1 },
        { text: "Basic understanding", score: 2 },
        { text: "Good understanding", score: 3 },
        { text: "Expert level", score: 4 }
      ]
    },
    {
      id: 9,
      question: "How do you typically make financial decisions?",
      options: [
        { text: "Very cautiously", score: 1 },
        { text: "After careful research", score: 2 },
        { text: "With moderate research", score: 3 },
        { text: "Quickly and confidently", score: 4 }
      ]
    },
    {
      id: 10,
      question: "What would you prefer in terms of returns?",
      options: [
        { text: "Low returns, low risk", score: 1 },
        { text: "Moderate returns, moderate risk", score: 2 },
        { text: "Good returns, some risk", score: 3 },
        { text: "High returns, high risk", score: 4 }
      ]
    }
  ];

  const handleAnswer = (score: number) => {
    if (isProcessing) return;
    
    setIsProcessing(true);
    const newAnswers = [...answers, score];
    setAnswers(newAnswers);
    
    // Auto-forward to next question after 500ms delay
    setTimeout(() => {
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
        setIsProcessing(false);
      } else {
        calculateResult(newAnswers);
      }
    }, 500);
  };

  const calculateResult = async (finalAnswers: number[]) => {
    const totalScore = finalAnswers.reduce((sum, score) => sum + score, 0);
    
    let level = '';
    if (totalScore <= 20) level = 'Conservative';
    else if (totalScore <= 30) level = 'Moderate';
    else level = 'Aggressive';
    
    setRiskScore(totalScore);
    setRiskLevel(level);

    await saveResult(level);
  };

  // The assessment is complete only once the result is really saved.
  const saveResult = async (level: string) => {
    setIsSaving(true);
    try {
      if (!user) throw new Error('Not signed in');
      const { error } = await supabase
        .from('profiles')
        .upsert({ user_id: user.id, risk_profile: level }, { onConflict: 'user_id' });
      if (error) throw error;
      setSaveFailed(false);
      setIsCompleted(true);
    } catch (error) {
      console.error('Error saving risk profile:', error);
      setSaveFailed(true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleStartOver = () => {
    setCurrentQuestion(0);
    setAnswers([]);
    setIsCompleted(false);
    setSaveFailed(false);
    setRiskScore(0);
    setRiskLevel('');
    setIsProcessing(false);
  };

  const handleContinue = () => {
    navigate('/investment-journey');
  };

  const handleGoToDashboard = () => {
    navigate('/dashboard');
  };

  const progress = ((currentQuestion + 1) / questions.length) * 100;

  // The last answer sits low on a phone: bring the outcome into view and tell screen readers.
  useEffect(() => {
    if (!saveFailed && !isCompleted) return;
    window.scrollTo(0, 0);
    outcomeRef.current?.focus({ preventScroll: true });
  }, [saveFailed, isCompleted]);

  // Keep keyboard focus in the flow when the answered question unmounts.
  useEffect(() => {
    if (currentQuestion > 0) stepLabelRef.current?.focus();
  }, [currentQuestion]);

  if (saveFailed) {
    return (
      <div className="min-h-screen bg-background pb-20 md:pb-0">
        <Header />
        <main id="main-content" className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-16">
          <section aria-labelledby="risk-unsaved-title" className="mx-auto max-w-xl">
            <h1 id="risk-unsaved-title" ref={outcomeRef} tabIndex={-1} className="outline-none font-display text-3xl tracking-[-0.03em] text-foreground sm:text-4xl">Your result isn’t saved</h1>
            <p role="alert" className="mt-4 flex items-start gap-2 text-base text-foreground">
              <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-error" aria-hidden="true" />
              <span><span className="font-medium text-error">Error:</span> we couldn’t save your risk profile, so your account hasn’t changed. Check your connection and try again. Your answers are still here.</span>
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" loading={isSaving} onClick={() => void saveResult(riskLevel)}>Try saving again</Button>
              <Button size="lg" variant="secondary" disabled={isSaving} onClick={handleStartOver}>Start over</Button>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  if (isCompleted) {
    return (
      <div className="min-h-screen bg-background pb-20 md:pb-0">
        <Header />

        <main id="main-content" className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-16">
          <motion.section
            aria-labelledby="risk-result-title"
            className="mx-auto max-w-xl"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.15 : 0.42, ease: EASE_OUT }}
          >
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Check className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Question {questions.length} of {questions.length} answered
            </p>
            <h1 id="risk-result-title" ref={outcomeRef} tabIndex={-1} className="outline-none mt-3 font-display text-3xl tracking-[-0.03em] text-foreground sm:text-4xl">
              Assessment complete
            </h1>

            {/* The result as a pharmacy label on a plastic tray: the one moment this flow ends on. */}
            <div className="dose-plastic mt-8 p-3 sm:p-4">
              <dl className="dose-label border border-border shadow-none">
                <dt className="border-b border-border px-5 py-3 font-body text-sm text-muted-foreground">Your risk profile</dt>
                <dd className="px-5 pb-6 pt-5 font-display text-4xl tracking-[-0.03em] text-foreground sm:text-5xl">
                  {riskLevel}
                </dd>
                <dd className="dose-label__stub px-5 py-3 text-sm text-foreground">Score: {riskScore}/40</dd>
              </dl>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {hasInvestments ? (
                <Button onClick={handleContinue} size="lg">
                  Improve investment
                  <ArrowRight aria-hidden="true" />
                </Button>
              ) : (
                <Button onClick={handleContinue} size="lg">
                  Start investment journey
                  <ArrowRight aria-hidden="true" />
                </Button>
              )}
              <Button
                variant="secondary"
                size="lg"
                onClick={hasInvestments ? handleGoToDashboard : handleStartOver}
              >
                {hasInvestments ? 'Go to dashboard' : 'Retake assessment'}
              </Button>
            </div>
          </motion.section>
        </main>

        <Footer />
      </div>
    );
  }

  const current = questions[currentQuestion];
  const isLastQuestion = currentQuestion === questions.length - 1;
  const pickedScore = isProcessing ? answers[currentQuestion] : undefined;

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <main id="main-content" className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-16">
        <div className="mx-auto max-w-xl">
          <h1 className="font-display text-3xl tracking-[-0.03em] text-foreground sm:text-4xl">Risk assessment</h1>
          <p className="mt-3 text-base text-muted-foreground">Help us understand your investment preferences</p>

          <div className="mt-10">
            <p ref={stepLabelRef} tabIndex={-1} className="w-fit rounded-control text-sm font-medium text-foreground focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              Question <span className="font-figure">{currentQuestion + 1}</span> of <span className="font-figure">{questions.length}</span>
            </p>
            <div
              role="progressbar"
              aria-label="Assessment progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              className="mt-3 h-2 w-full overflow-hidden rounded-pill bg-muted"
            >
              <div
                className="h-full w-full origin-left rounded-pill bg-foreground motion-safe:transition-transform motion-safe:duration-long motion-safe:ease-dose"
                style={{ transform: `scaleX(${progress / 100})` }}
              />
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.fieldset
              key={current.id}
              className="mt-10 min-w-0 border-0 p-0"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -12 }}
              transition={{ duration: prefersReducedMotion ? 0.15 : 0.22, ease: EASE_OUT }}
            >
              <legend className="font-display text-2xl tracking-[-0.03em] text-foreground">
                {current.question}
              </legend>

              <div className="mt-6 space-y-3">
                {current.options.map((option, index) => {
                  const isPicked = pickedScore === option.score;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleAnswer(option.score)}
                      disabled={isProcessing}
                      aria-pressed={isPicked}
                      className={`flex min-h-14 w-full items-center justify-between gap-4 rounded-control border px-5 py-3 text-left text-base transition-[background-color,border-color,color,opacity,transform] duration-micro ease-dose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-px disabled:cursor-not-allowed ${
                        isPicked
                          ? 'border-signal-deep bg-signal-soft font-medium text-signal-on-soft'
                          : 'border-border bg-card text-foreground [@media(hover:hover)]:hover:border-[var(--color-field-edge)] [@media(hover:hover)]:hover:bg-accent disabled:pointer-events-none disabled:opacity-[0.55]'
                      }`}
                    >
                      <span>{option.text}</span>
                      <Check className={`h-5 w-5 shrink-0 ${isPicked ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 min-h-[1.5rem] text-sm text-muted-foreground" aria-live="polite">
                {isProcessing && isLastQuestion ? 'Saving your result…' : ''}
              </p>
            </motion.fieldset>
          </AnimatePresence>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default RiskQuiz;
