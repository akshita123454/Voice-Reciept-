interface ProgressStepsProps {
  current: number;
}

const STEPS = ['Worker speaks', 'Check terms', 'Other side confirms', 'Receipt'];

export function ProgressSteps({ current }: ProgressStepsProps): JSX.Element {
  return (
    <ol className="progress-steps" aria-label={`Step ${current + 1} of ${STEPS.length}`}>
      {STEPS.map((label, index) => (
        <li key={label} className={index < current ? 'done' : index === current ? 'current' : ''}>
          <span>{index < current ? '✓' : index + 1}</span>
          <small>{label}</small>
        </li>
      ))}
    </ol>
  );
}
