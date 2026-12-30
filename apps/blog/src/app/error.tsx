'use client';

import { ErrorState } from '@/components/ui/state-blocks';

interface BlogErrorPageProps {
  reset: () => void;
}

export default function BlogErrorPage({ reset }: BlogErrorPageProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <ErrorState onRetry={reset} />
    </div>
  );
}
