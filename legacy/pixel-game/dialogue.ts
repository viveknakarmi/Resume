/**
 * dialogue.ts
 *
 * Story beats, signs, and character dialogue boxes.
 */

export interface DialogueBox {
  speaker: string;
  lines: string[];
  currentLineIndex: number;
  active: boolean;
  charTimer: number;
  visibleChars: number;
  onComplete?: () => void;
}

export function createDialogueBox(): DialogueBox {
  return {
    speaker: '',
    lines: [],
    currentLineIndex: 0,
    active: false,
    charTimer: 0,
    visibleChars: 0,
  };
}

export function startDialogue(box: DialogueBox, speaker: string, lines: string[], onComplete?: () => void) {
  box.speaker = speaker;
  box.lines = lines;
  box.currentLineIndex = 0;
  box.active = true;
  box.charTimer = 0;
  box.visibleChars = 0;
  box.onComplete = onComplete;
}

export function advanceDialogue(box: DialogueBox): boolean {
  if (!box.active) return false;

  const currentLine = box.lines[box.currentLineIndex] || '';
  if (box.visibleChars < currentLine.length) {
    // Reveal all characters in current line immediately
    box.visibleChars = currentLine.length;
    return true;
  }

  // Next line
  box.currentLineIndex++;
  if (box.currentLineIndex >= box.lines.length) {
    box.active = false;
    if (box.onComplete) {
      box.onComplete();
    }
    return false;
  }

  box.visibleChars = 0;
  box.charTimer = 0;
  return true;
}

export function updateDialogue(box: DialogueBox, dt: number) {
  if (!box.active) return;

  const currentLine = box.lines[box.currentLineIndex] || '';
  if (box.visibleChars < currentLine.length) {
    box.charTimer += dt;
    if (box.charTimer >= 0.025) {
      box.charTimer = 0;
      box.visibleChars++;
    }
  }
}
