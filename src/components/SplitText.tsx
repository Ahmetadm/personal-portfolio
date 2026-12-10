import { Fragment, type ElementType, type ReactNode } from 'react';

/**
 * Splits a string into masked words so GSAP can reveal them line by line.
 * Wrap words in *asterisks* to render them as italic serif accents.
 */
export function SplitText({
  text,
  as: Tag = 'span',
  className,
  wordClass = 'w',
  ...rest
}: {
  text: string;
  as?: ElementType;
  className?: string;
  wordClass?: string;
  [attr: `data-${string}`]: unknown;
}) {
  const words = text.split(' ');
  return (
    <Tag className={className} aria-label={text.replace(/\*/g, '')} {...rest}>
      {words.map((raw, i) => {
        const italic = raw.startsWith('*');
        const clean = raw.replace(/\*/g, '');
        let content: ReactNode = clean;
        if (italic) content = <em>{clean}</em>;
        return (
          <Fragment key={i}>
            <span className="mask" aria-hidden="true">
              <span className={wordClass}>{content}</span>
            </span>
            {i < words.length - 1 ? ' ' : null}
          </Fragment>
        );
      })}
    </Tag>
  );
}
