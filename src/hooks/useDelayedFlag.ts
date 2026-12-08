// Skeleton rule (CONVENTIONS "four states", blueprint C47): show loading UI only after 300 ms, so fast
// loads never flash a skeleton. Returns true once `flag` has stayed true for `delayMs`.
import { useEffect, useState } from 'react';
import { motion } from '../theme/tokens';

export function useDelayedFlag(flag: boolean, delayMs: number = motion.skeletonDelay): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!flag) {
      setShown(false);
      return;
    }
    const id = setTimeout(() => setShown(true), delayMs);
    return () => clearTimeout(id);
  }, [flag, delayMs]);
  return flag && shown;
}
