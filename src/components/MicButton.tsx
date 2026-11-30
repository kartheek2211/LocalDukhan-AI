import { Mic } from 'lucide-react';

interface Props {
  listening: boolean;
  onClick: () => void;
  disabled?: boolean;
  label: string;
}

export function MicButton({ listening, onClick, disabled, label }: Props) {
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={`relative flex h-20 w-20 items-center justify-center rounded-full transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-accent-300 disabled:opacity-40 ${
          listening
            ? 'bg-error-500 scale-105'
            : 'bg-accent-600 hover:bg-accent-700 active:scale-95 shadow-lg shadow-accent-600/25'
        }`}
      >
        {listening && (
          <span className="absolute inset-0 rounded-full bg-error-500/60 animate-pulse-ring" />
        )}
        <Mic className="h-8 w-8 text-white" strokeWidth={2.5} />
      </button>
      <span className={`text-sm font-medium ${listening ? 'text-error-600' : 'text-stone-600'}`}>
        {listening ? 'Listening…' : label}
      </span>
    </div>
  );
}
