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

const emptyCell = 'Not given';

const inlineContent = (value: string): ReactNode[] => {
  const normalized = value.replace(/<br\s*\/?>/gi, '; ').replace(/\s+\|\s*/g, '; ').trim();
  return normalized.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-medium text-foreground">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="rounded-md bg-muted px-1 py-0.5 font-figure text-[0.9em]">{part.slice(1, -1)}</code>;
    }
    return part;
  });
};

const renderTable = (headers: string[], rows: string[][], key: number) => (
  <div key={key}>
    <div className="hidden max-w-full overflow-x-auto rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:block" role="region" aria-label="AI summary table" tabIndex={0}>
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <caption className="sr-only">Details from the AI-generated summary</caption>
        <thead className="border-b border-border text-sm font-medium text-foreground">
          <tr>{headers.map((header, index) => <th key={index} scope="col" className="whitespace-nowrap px-3 py-2.5 font-medium first:pl-0">{inlineContent(header)}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="align-top">
              {headers.map((_, cellIndex) => <td key={cellIndex} className="max-w-[28rem] px-3 py-3 leading-6 tabular-nums text-muted-foreground first:pl-0">{inlineContent(row[cellIndex] || emptyCell)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="divide-y divide-border sm:hidden" role="list" aria-label="Summary table rows">
      {rows.map((row, rowIndex) => (
        <article key={rowIndex} className="py-3 first:pt-0 last:pb-0" role="listitem">
          <dl>
            {headers.map((header, cellIndex) => (
              <div key={cellIndex} className="grid grid-cols-[minmax(5.5rem,0.38fr)_minmax(0,1fr)] gap-3 py-1.5 first:pt-0 last:pb-0">
                <dt className="text-sm leading-5 text-muted-foreground">{inlineContent(header)}</dt>
                <dd className="min-w-0 break-words text-sm leading-6 tabular-nums text-foreground">{inlineContent(row[cellIndex] || emptyCell)}</dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </div>
  </div>
);

export const AIResponseContent = ({ content }: AIResponseContentProps) => {
  const lines = content.replace(/\r/g, '').split('\n');
  const blocks: ReactNode[] = [];
  // Consecutive list lines are collected into one real list instead of a stack of boxed rows.
  let listItems: ReactNode[] = [];
  const flushList = (key: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`list-${key}`} className="list-disc space-y-1.5 pl-5 marker:text-muted-foreground">
        {listItems}
      </ul>,
    );
    listItems = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line || /^[-*_]{3,}$/.test(line)) continue;

    const startsTable = line.includes('|') && index + 1 < lines.length && isTableDivider(lines[index + 1]);
    const listItem = startsTable ? null : line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (listItem) {
      listItems.push(<li key={index} className="min-w-0 pl-1 text-sm leading-6 text-foreground sm:text-[15px]">{inlineContent(listItem[1])}</li>);
      continue;
    }
    flushList(index);

    if (startsTable) {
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
      blocks.push(<h3 key={index} className="pt-2 font-display text-base text-foreground first:pt-0 sm:text-lg">{inlineContent(heading[1])}</h3>);
      continue;
    }

    const isDisclaimer = /^\*\*disclaimer:\*\*/i.test(line);
    blocks.push(<p key={index} className={`text-sm leading-7 sm:text-[15px] ${isDisclaimer ? 'border-l-2 border-border pl-4 text-foreground' : 'text-muted-foreground'}`}>{inlineContent(line)}</p>);
  }
  flushList(lines.length);

  return <div className="min-w-0 space-y-3 break-words">{blocks}</div>;
};

export default AIResponseContent;
