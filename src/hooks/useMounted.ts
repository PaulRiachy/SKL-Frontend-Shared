// Whether the component is still on screen, for callbacks that can run after it closed (a sheet swiped away while its
// request is running: the outcome is then told by a toast instead of inside the sheet).
import { useEffect, useRef, type RefObject } from 'react';

export function useMounted(): RefObject<boolean> {
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return mounted;
}
