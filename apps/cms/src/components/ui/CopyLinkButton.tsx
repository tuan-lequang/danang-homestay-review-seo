'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface CopyLinkButtonProps {
  url: string;
  label?: string;
  compact?: boolean;
  className?: string;
}

export function CopyLinkButton({
  url,
  label = 'Copy link',
  compact = false,
  className = '',
}: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'Đã sao chép liên kết' : `${label}: ${url}`}
      title={url}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-cms-border bg-cms-surface font-medium text-cms-ink transition hover:border-cms-brand hover:text-cms-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-brand ${
        compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-1.5 text-sm'
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-cms-success" aria-hidden="true" />
          <span className="text-cms-success">Đã copy</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
