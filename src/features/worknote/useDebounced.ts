import { useEffect, useState } from 'react';

/** 찾기칸 — 글자마다 서버를 부르지 않도록 잠깐 기다린다. */
export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
