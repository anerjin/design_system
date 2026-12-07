import { CopyButton } from '@neowave/core';
import { Glyph } from './Glyph';

export function CodeBlock({ code, title = 'TypeScript / React' }: { code: string; title?: string }) {
  return (
    <div className="code-block">
      <div className="code-heading">
        <span>
          <Glyph name="code" size={14} />
          {title}
        </span>
        <CopyButton value={code} size="xs" variant="ghost" aria-label="코드 복사" />
      </div>
      <pre tabIndex={0}>
        <code>
          {code
            .split(
              /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:import|from|export|const|return|function|type|true|false)\b)/g,
            )
            .map((part, index) => (
              <span
                key={index}
                className={
                  /^["']/.test(part)
                    ? 'syntax-string'
                    : /^(import|from|export|const|return|function|type|true|false)$/.test(part)
                      ? 'syntax-keyword'
                      : undefined
                }
              >
                {part}
              </span>
            ))}
        </code>
      </pre>
    </div>
  );
}
