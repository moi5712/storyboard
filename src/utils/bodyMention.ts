/** @ 提及：在文字欄偵測並插入角色名；完成後以私有字元標記儲存（無 @） */
/** # 標注：在文字欄偵測並插入世界觀設定名；完成後以私有字元標記儲存（無 #） */

export const MENTION_START = '\uE000';
export const MENTION_END = '\uE001';
export const TERM_START = '\uE002';
export const TERM_END = '\uE003';

export interface MentionMatch {
  query: string;
  replaceStart: number;
}

export function findMentionAtCaret(text: string, caret: number): MentionMatch | null {
  if (caret < 0) return null;
  const before = text.slice(0, caret);
  const atIndex = before.lastIndexOf('@');
  if (atIndex === -1) return null;
  const query = before.slice(atIndex + 1);
  if (/[\s\n]/.test(query)) return null;
  return { query, replaceStart: atIndex };
}

export function findHashAtCaret(text: string, caret: number): MentionMatch | null {
  if (caret < 0) return null;
  const before = text.slice(0, caret);
  const hashIndex = before.lastIndexOf('#');
  if (hashIndex === -1) return null;
  const query = before.slice(hashIndex + 1);
  if (/[\s\n]/.test(query)) return null;
  return { query, replaceStart: hashIndex };
}

export function insertTermName(
  text: string,
  replaceStart: number,
  caret: number,
  name: string
): { text: string; caret: number } {
  const safeCaret = Math.min(Math.max(caret, replaceStart), text.length);
  const tag = `${TERM_START}${name}${TERM_END} `;
  const next = text.slice(0, replaceStart) + tag + text.slice(safeCaret);
  return { text: next, caret: replaceStart + tag.length };
}

/** Backspace 是否應刪除整個區塊（以 persisted 狀態為準，避免 Shift+Enter 換行被誤刪） */
export function shouldRemoveBlockOnBackspace(
  storedText: string,
  liveValue: string,
  caret: number,
  justShiftEntered = false
): boolean {
  if (storedText.length > 0) return false;
  if (justShiftEntered && liveValue === '\n') return false;
  if (liveValue === '' && caret === 0) return true;
  if (liveValue === '\n') return true;
  return false;
}

/** 游標是否在欄位開頭（可跳上一區塊） */
export function isMentionFieldAtStart(caret: number): boolean {
  return caret === 0;
}

/** 游標是否在欄位末尾（可跳下一區塊） */
export function isMentionFieldAtEnd(caret: number, value: string): boolean {
  if (caret >= value.length) return true;
  if (value === '\n' && caret === 0) return true;
  return false;
}

/** 游標所在位置的 slash 指令（/ 至游標間不可含空白或換行） */
export function findSlashAtCaret(text: string, caret: number): MentionMatch | null {
  if (caret < 0) return null;
  const before = text.slice(0, caret);
  const slashIndex = before.lastIndexOf('/');
  if (slashIndex === -1) return null;
  const query = before.slice(slashIndex + 1);
  if (/[\s\n]/.test(query)) return null;
  return { query, replaceStart: slashIndex };
}

/** 完成選取後插入標記角色名（不含 @） */
export function insertMentionName(
  text: string,
  replaceStart: number,
  caret: number,
  name: string
): { text: string; caret: number } {
  const safeCaret = Math.min(Math.max(caret, replaceStart), text.length);
  const mention = `${MENTION_START}${name}${MENTION_END} `;
  const next = text.slice(0, replaceStart) + mention + text.slice(safeCaret);
  return { text: next, caret: replaceStart + mention.length };
}

/** 匯出時移除提及標記，保留角色名 */
export function stripMentionMarkers(text: string): string {
  const token = new RegExp(`${MENTION_START}([^${MENTION_END}]+)${MENTION_END}`, 'g');
  return text.replace(token, '$1').replace(/@(\S+)/g, '$1');
}

export function filterCharactersByMention<T extends { name: string }>(
  characters: T[],
  query: string
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return characters;
  return characters.filter((c) => c.name.toLowerCase().includes(q));
}

export type MentionSegment =
  | { type: 'text'; value: string }
  | { type: 'mention'; value: string }
  | { type: 'term'; value: string };

const MENTION_TOKEN = new RegExp(`${MENTION_START}([^${MENTION_END}]+)${MENTION_END}`, 'g');
const TERM_TOKEN = new RegExp(`${TERM_START}([^${TERM_END}]+)${TERM_END}`, 'g');

/** 將文字拆成一般文字、角色提及、世界觀標籤 */
export function splitMentionSegments(
  text: string,
  characterNames?: Iterable<string>
): MentionSegment[] {
  // 合併兩種標記，按出現位置排序
  const tokens: Array<{ index: number; end: number; type: 'mention' | 'term'; value: string }> = [];

  MENTION_TOKEN.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MENTION_TOKEN.exec(text)) !== null) {
    tokens.push({ index: m.index, end: MENTION_TOKEN.lastIndex, type: 'mention', value: m[1] });
  }
  TERM_TOKEN.lastIndex = 0;
  while ((m = TERM_TOKEN.exec(text)) !== null) {
    tokens.push({ index: m.index, end: TERM_TOKEN.lastIndex, type: 'term', value: m[1] });
  }
  tokens.sort((a, b) => a.index - b.index);

  const names = characterNames ? new Set(characterNames) : null;
  const parts: MentionSegment[] = [];
  let lastIndex = 0;

  for (const token of tokens) {
    if (token.index > lastIndex) {
      parts.push({ type: 'text', value: text.slice(lastIndex, token.index) });
    }
    parts.push({ type: token.type, value: token.value });
    lastIndex = token.end;
  }

  const tail = text.slice(lastIndex);
  if (names && tail.includes('@')) {
    const legacyRegex = /@(\S+)/g;
    let tailIndex = 0;
    let legacyMatch: RegExpExecArray | null;
    while ((legacyMatch = legacyRegex.exec(tail)) !== null) {
      if (legacyMatch.index > tailIndex) {
        parts.push({ type: 'text', value: tail.slice(tailIndex, legacyMatch.index) });
      }
      const name = legacyMatch[1];
      if (names.has(name)) {
        parts.push({ type: 'mention', value: name });
      } else {
        parts.push({ type: 'text', value: legacyMatch[0] });
      }
      tailIndex = legacyRegex.lastIndex;
    }
    if (tailIndex < tail.length) {
      parts.push({ type: 'text', value: tail.slice(tailIndex) });
    }
  } else if (tail) {
    parts.push({ type: 'text', value: tail });
  }

  return parts;
}

/** 從 contenteditable DOM 序列化為儲存格式 */
export function serializeMentionField(root: HTMLElement): string {
  let result = '';
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      result += node.textContent ?? '';
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    if (el.dataset.mentionName) {
      result += `${MENTION_START}${el.dataset.mentionName}${MENTION_END}`;
      return;
    }
    if (el.dataset.termName) {
      result += `${TERM_START}${el.dataset.termName}${TERM_END}`;
      return;
    }
    if (el.tagName === 'BR') {
      result += '\n';
      return;
    }
    el.childNodes.forEach(walk);
  };
  root.childNodes.forEach(walk);
  return result;
}

/** 將儲存格式渲染至 contenteditable */
export function renderMentionContent(root: HTMLElement, text: string) {
  root.replaceChildren();
  for (const seg of splitMentionSegments(text)) {
    if (seg.type === 'mention') {
      const span = document.createElement('span');
      span.className = 'ui-body-mention';
      span.dataset.mentionName = seg.value;
      span.contentEditable = 'false';
      span.textContent = seg.value;
      root.appendChild(span);
      continue;
    }
    if (seg.type === 'term') {
      const span = document.createElement('span');
      span.className = 'ui-body-term';
      span.dataset.termName = seg.value;
      span.contentEditable = 'false';
      span.textContent = seg.value;
      root.appendChild(span);
      continue;
    }
    if (!seg.value) continue;
    const lines = seg.value.split('\n');
    lines.forEach((line, index) => {
      if (line) root.appendChild(document.createTextNode(line));
      if (index < lines.length - 1) root.appendChild(document.createElement('br'));
    });
  }
}

/** 取得 caret 在序列化字串中的偏移 */
export function getSerializedCaretOffset(root: HTMLElement): number {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return 0;
  const { startContainer, startOffset } = sel.getRangeAt(0);
  if (!root.contains(startContainer)) return 0;

  let offset = 0;

  const addNodeLength = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      offset += node.textContent?.length ?? 0;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    if (el.dataset.mentionName) {
      offset += MENTION_START.length + el.dataset.mentionName.length + MENTION_END.length;
      return;
    }
    if (el.dataset.termName) {
      offset += TERM_START.length + el.dataset.termName.length + TERM_END.length;
      return;
    }
    if (el.tagName === 'BR') {
      offset += 1;
      return;
    }
    el.childNodes.forEach(addNodeLength);
  };

  const walkToCaret = (node: Node): boolean => {
    if (node === startContainer) {
      if (node.nodeType === Node.TEXT_NODE) {
        offset += startOffset;
        return true;
      }
      for (let i = 0; i < startOffset; i++) {
        addNodeLength(node.childNodes[i]);
      }
      return true;
    }

    if (node.nodeType === Node.TEXT_NODE) {
      offset += node.textContent?.length ?? 0;
      return false;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    const el = node as HTMLElement;

    if (el.dataset.mentionName) {
      if (el.contains(startContainer)) {
        offset += MENTION_START.length + el.dataset.mentionName.length + MENTION_END.length;
        return true;
      }
      offset += MENTION_START.length + el.dataset.mentionName.length + MENTION_END.length;
      return false;
    }

    if (el.dataset.termName) {
      if (el.contains(startContainer)) {
        offset += TERM_START.length + el.dataset.termName.length + TERM_END.length;
        return true;
      }
      offset += TERM_START.length + el.dataset.termName.length + TERM_END.length;
      return false;
    }

    if (el.tagName === 'BR') {
      offset += 1;
      return false;
    }

    for (const child of Array.from(node.childNodes)) {
      if (walkToCaret(child)) return true;
    }
    return false;
  };

  for (const child of Array.from(root.childNodes)) {
    if (walkToCaret(child)) break;
  }

  return offset;
}

/** 依序列化偏移設定 caret */
export function setSerializedCaretOffset(root: HTMLElement, target: number) {
  const sel = window.getSelection();
  if (!sel) return;

  let remaining = target;
  const place = (node: Node, offset: number) => {
    const range = document.createRange();
    range.setStart(node, offset);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  };

  const walk = (node: Node): boolean => {
    if (node.nodeType === Node.TEXT_NODE) {
      const len = node.textContent?.length ?? 0;
      if (remaining <= len) {
        place(node, remaining);
        return true;
      }
      remaining -= len;
      return false;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    const el = node as HTMLElement;
    if (el.dataset.mentionName) {
      const name = el.dataset.mentionName;
      const len = MENTION_START.length + name.length + MENTION_END.length;
      if (remaining <= len) {
        const range = document.createRange();
        if (remaining <= MENTION_START.length) {
          range.setStartBefore(el);
        } else {
          range.setStartAfter(el);
        }
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        return true;
      }
      remaining -= len;
      return false;
    }
    if (el.dataset.termName) {
      const name = el.dataset.termName;
      const len = TERM_START.length + name.length + TERM_END.length;
      if (remaining <= len) {
        const range = document.createRange();
        if (remaining <= TERM_START.length) {
          range.setStartBefore(el);
        } else {
          range.setStartAfter(el);
        }
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        return true;
      }
      remaining -= len;
      return false;
    }
    if (el.tagName === 'BR') {
      if (remaining <= 1) {
        const range = document.createRange();
        range.setStartAfter(el);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        return true;
      }
      remaining -= 1;
      return false;
    }
    for (const child of Array.from(node.childNodes)) {
      if (walk(child)) return true;
    }
    return false;
  };

  for (const child of Array.from(root.childNodes)) {
    if (walk(child)) return;
  }

  const range = document.createRange();
  range.selectNodeContents(root);
  range.collapse(false);
  sel.removeAllRanges();
  sel.addRange(range);
}
