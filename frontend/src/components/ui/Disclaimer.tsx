import { useState } from 'react';

export function Disclaimer() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-amber-900/30 border-b border-amber-700/50 px-4 py-1.5 flex items-center justify-between">
      <span className="text-xs text-amber-300">
        This tool is for <strong>educational/research use only</strong>. Not for clinical decision-making.
      </span>
      <button
        onClick={() => setDismissed(true)}
        className="text-amber-400 hover:text-amber-200 text-xs ml-4"
      >
        Dismiss
      </button>
    </div>
  );
}
