import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type Block = { kind: 'p'; text: string } | { kind: 'ul'; items: string[] } | { kind: 'h'; text: string };

/**
 * "Markdown-lite": blank lines split paragraphs, lines starting with - / * / • become bullets,
 * lines starting with "## " become sub-headings. Rendered with interpolation only → never injects HTML.
 */
export function parseRichText(src: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: string[] = [];
  const flushPara = () => {
    if (para.length) blocks.push({ kind: 'p', text: para.join('\n') });
    para = [];
  };
  const flushList = () => {
    if (list.length) blocks.push({ kind: 'ul', items: list });
    list = [];
  };
  for (const raw of (src ?? '').split(/\r?\n/)) {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    if (bullet) {
      flushPara();
      list.push(bullet[1]!);
    } else if (/^#{1,3}\s+/.test(line)) {
      flushPara();
      flushList();
      blocks.push({ kind: 'h', text: line.replace(/^#{1,3}\s+/, '') });
    } else if (!line.trim()) {
      flushPara();
      flushList();
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return blocks;
}

@Component({
  selector: 'app-rich-text',
  templateUrl: './rich-text.component.html',
  styleUrl: './rich-text.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RichTextComponent {
  readonly text = input<string>('');
  protected readonly blocks = computed(() => parseRichText(this.text()));
}
