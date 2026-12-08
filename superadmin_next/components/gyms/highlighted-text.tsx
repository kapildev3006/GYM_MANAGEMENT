"use client";

interface HighlightedTextProps {
  text: string;
  query: string;
  className?: string;
}

/** Highlights matching substring portions inside table/card titles. */
export function HighlightedText({
  text,
  query,
  className = "",
}: HighlightedTextProps) {
  const trimmed = query.trim();
  if (!trimmed) {
    return <span className={className}>{text}</span>;
  }

  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);

  if (idx === -1) {
    return <span className={className}>{text}</span>;
  }

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + trimmed.length);
  const after = text.slice(idx + trimmed.length);

  return (
    <span className={className}>
      {before}
      <mark className="rounded bg-[#F59E0B]/30 px-0.5 text-inherit">
        {match}
      </mark>
      {after}
    </span>
  );
}
