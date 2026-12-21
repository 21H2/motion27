import { useEffect, useLayoutEffect, type RefObject } from 'react'

export const useIsomorphicLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Set the DOM property to support React 18 as well as React 19. */
export function useInert<T extends HTMLElement>(ref: RefObject<T | null>, inactive: boolean) {
  useIsomorphicLayout(() => {
    if (ref.current) ref.current.inert = inactive
  }, [ref, inactive])
}
