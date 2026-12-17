// Controlled inputs on Android can lose characters when typing fast: a re-render that arrives late hands the input
// an older `value` and overwrites what was typed since (C33, the homework sheets). The input shows `text`, which
// updates the moment the user types; `value` from the parent only replaces it when it is NOT an echo of something
// this input already sent (a reset, a quick comment, a server-side fix).
import { useCallback, useEffect, useRef, useState } from 'react';

export function useBufferedText(value: string, onChange: (text: string) => void): [string, (text: string) => void] {
  const [text, setText] = useState(value);
  // What this input sent and the parent has not echoed back yet, oldest first.
  const sent = useRef<string[]>([]);

  useEffect(() => {
    const echoed = sent.current.indexOf(value);
    if (echoed >= 0) {
      sent.current.splice(0, echoed + 1);
      return;
    }
    sent.current = [];
    setText(value);
  }, [value]);

  const change = useCallback(
    (next: string) => {
      sent.current.push(next);
      setText(next);
      onChange(next);
    },
    [onChange],
  );

  return [text, change];
}
