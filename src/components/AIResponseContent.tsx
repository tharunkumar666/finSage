import type { ReactNode } from 'react';

interface AIResponseContentProps {
  content: string;
}

const cellsFromRow = (row: string) =>
  row.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));

const isTableDivider = (line: string) => {
  const cells = cellsFromRow(line);
  return cells.length > 1 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
};

const inlineContent = (value: string): ReactNode[] => {
  const normalized = value.replace(/<br\s*\/?>/gi, ' · ').replace(/\s+\|\s*/g, ' · ').trim();
  return normalized.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="rounded bg-muted px-1 py-0.5 text-[0.9em]">{part.slice(1, -1)}</code>;
    }
    return part;
  });
};

const renderTable = (headers: string[], rows: string[][], key: number) => (
  <div key={key}>
    <div className="hidden max-w-full overflow-x-auto rounded-lg border border-border sm:block" role="region" aria-label="AI summary table" tabIndex={0}>
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <caption className="sr-only">Details from the AI-generated summary</caption>
        <thead className="bg-muted/70 text-xs font-semibold text-foreground">
          <tr>{headers.map((header, index) => <th key={index} scope="col" className="px-4 py-3">{inlineContent(header)}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="align-top even:bg-muted/20">
              {headers.map((_, cellIndex) => <td key={cellIndex} className="max-w-[28rem] px-4 py-3 leading-6 text-muted-foreground">{inlineContent(row[cellIndex] || '—')}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="space-y-3 sm:hidden" role="list" aria-label="Summary table rows">
      {rows.map((row, rowIndex) => (
        <article key={rowIndex} className="rounded-lg border border-border bg-background/70 p-3" role="listitem">
          {headers.map((header, cellIndex) => (
            <div key={cellIndex} className="grid grid-cols-[minmax(5.5rem,0.38fr)_minmax(0,1fr)] gap-3 border-b border-border/60 py-2 first:pt-0 last:border-0 last:pb-0">
              <dt className="text-xs font-semibold leading-5 text-muted-foreground">{inlineContent(header)}</dt>
              <dd className="min-w-0 break-words text-sm leading-6 text-foreground">{inlineContent(row[cellIndex] || '—')}</dd>
            </div>
          ))}
        </article>
      ))}
    </div>
  </div>
);

export const AIResponseContent = ({ content }: AIResponseContentProps) => {
  const lines = content.replace(/\r/g, '').split('\n');
  const blocks: ReactNode[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line || /^[-*_]{3,}$/.test(line)) continue;

    if (line.includes('|') && index + 1 < lines.length && isTableDivider(lines[index + 1])) {
      const headers = cellsFromRow(line);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && lines[index].includes('|')) {
        rows.push(cellsFromRow(lines[index]));
        index += 1;
      }
      index -= 1;
      blocks.push(renderTable(headers, rows, index));
      continue;
    }

    const heading = line.match(/^#{1,3}\s+(.+)$/);
    if (heading) {
      blocks.push(<h3 key={index} className="pt-2 text-base font-semibold tracking-tight text-foreground first:pt-0 sm:text-lg">{inlineContent(heading[1])}</h3>);
      continue;
    }

    const listItem = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (listItem) {
      blocks.push(<div key={index} className="flex min-w-0 gap-3 rounded-lg border border-border/70 bg-background/70 p-3 sm:p-4"><span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" /><p className="min-w-0 text-sm leading-6 text-foreground/90 sm:text-[15px]">{inlineContent(listItem[1])}</p></div>);
      continue;
    }

    const isDisclaimer = /^\*\*disclaimer:\*\*/i.test(line);
    blocks.push(<p key={index} className={`text-sm leading-7 sm:text-[15px] ${isDisclaimer ? 'rounded-lg border-l-2 border-amber-500/70 bg-amber-500/[0.06] px-4 py-3 text-foreground/90' : 'text-muted-foreground'}`}>{inlineContent(line)}</p>);
  }

  return <div className="min-w-0 space-y-3 break-words">{blocks}</div>;
};

export default AIResponseContent;

