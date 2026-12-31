'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface CopyLinkButtonProps {
  url: string;
  label?: string;
  compact?: boolean;
  iconOnly?: boolean;
  className?: string;
}

export function CopyLinkButton({
  url,
  label = 'Copy link',
  compact = false,
  iconOnly = false,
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

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? 'Đã sao chép liên kết' : `${label}: ${url}`}
        title={copied ? 'Đã sao chép liên kết' : label}
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-transparent text-cms-muted transition hover:border-cms-border hover:bg-cms-surface-hover hover:text-cms-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cms-accent ${className}`}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-cms-success" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'Đã sao chép liên kết' : `${label}: ${url}`}
      title={url}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-cms-border bg-cms-surface font-medium text-cms-ink transition hover:border-cms-border-strong hover:bg-cms-surface-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cms-accent ${
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-cms-success" aria-hidden="true" />
          <span className="text-cms-success">Đã copy</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-cms-muted" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
