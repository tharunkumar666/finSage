import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useGoalQuestions } from '@/hooks/useGoalQuestions';
import { nextStep } from '@/lib/nextStep';
import type { Debt, FinancialGoal } from '@/types';

/** The dashboard's lead: one thing worth doing now, from the person's own figures. Absent when there is nothing to say. */
const NextStepCard = ({ goals, debts }: { goals: FinancialGoal[]; debts: Debt[] }) => {
  const { questions } = useGoalQuestions(goals);
  const step = nextStep(questions[0], debts);
  if (!step) return null;
  return (
    <section aria-labelledby="next-step-title" className={`dose-plastic dose-plastic--${step.part} mt-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-6`}>
      <div className="min-w-0">
        <p className="text-sm text-foreground/80">Next step</p>
        <h2 id="next-step-title" className="mt-1 break-words text-xl text-foreground">{step.title}</h2>
        <p className="mt-1 text-sm text-foreground/80">{step.detail}</p>
      </div>
      <Button asChild className="w-full shrink-0 sm:w-auto"><Link to={step.href}>{step.action}</Link></Button>
    </section>
  );
};

export default NextStepCard;
