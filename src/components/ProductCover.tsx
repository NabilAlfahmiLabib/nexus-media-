import {useEffect, useState} from 'react';
import {FileSpreadsheet, FileText, Layers} from 'lucide-react';
import type {ProductCategory} from '../types';

interface ProductCoverProps {
  src: string;
  alt: string;
  title: string;
  category: ProductCategory;
  format?: string;
  className?: string;
  compact?: boolean;
}

/**
 * Resilient 4:3 cover visual supporting both studio imagery and an architectural
 * typographic fallback when no thumbnail URL is set or image loading fails.
 */
export function ProductCover({
  src,
  alt,
  title,
  category,
  format,
  className = '',
  compact = false,
}: ProductCoverProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showImage = Boolean(src) && !failed;

  const CategoryIcon =
    category === 'Nexus Business'
      ? FileSpreadsheet
      : category === 'Nexus Productivity'
        ? Layers
        : FileText;

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-soft-grey aspect-[4/3] ${className}`}>
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden aspect-[4/3] bg-navy text-white flex flex-col justify-between ${
        compact ? 'p-2' : 'p-6'
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)',
          backgroundSize: compact ? '12px 12px' : '28px 28px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -bottom-10 h-40 w-40 rounded-full bg-electric/30 blur-2xl"
      />
      <div className="relative flex items-center justify-between">
        <CategoryIcon className={compact ? 'h-4 w-4 text-white/80' : 'h-5 w-5 text-electric'} />
        {!compact && (
          <span className="font-mono text-[11px] tracking-wide text-white/65">
            {category.replace('Nexus ', '')}
          </span>
        )}
      </div>
      {!compact && (
        <div className="relative">
          <p className="font-display text-lg font-semibold leading-snug tracking-tight text-white line-clamp-2">
            {title}
          </p>
          {format && (
            <p className="mt-2 text-xs text-white/65 truncate">{format}</p>
          )}
        </div>
      )}
    </div>
  );
}
