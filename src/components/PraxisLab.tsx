import { useEffect, useRef } from 'react';
import { mountPraxisLab } from '../features/praxislabor/praxis.js';
import '../features/praxislabor/praxis.css';

export function PraxisLab() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => host.current ? mountPraxisLab(host.current) : undefined, []);
  return <div ref={host} className="praxis-host" />;
}
