import React, { useEffect, useRef, useState } from 'react';
import { formatRupiah } from '../utils/parser';

export default function AnimatedNumber({
  value,
  currency = true,
  compact = false,
  withSign = false,
  suffix = '',
  decimals = 0,
  duration = 550,
}) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startValue = prevRef.current;
    const endValue = Number(value) || 0;
    if (startValue === endValue) {
      setDisplayValue(endValue);
      return;
    }

    let rafId;
    const startTime = performance.now();

    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (endValue - startValue) * eased;
      setDisplayValue(current);

      if (progress < 1) {
        rafId = requestAnimationFrame(animate);
      } else {
        prevRef.current = endValue;
        setDisplayValue(endValue);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  if (currency) {
    return <span>{formatRupiah(displayValue, { compact, withSign })}</span>;
  }

  const formatted =
    decimals > 0
      ? Number(displayValue).toFixed(decimals)
      : new Intl.NumberFormat('id-ID').format(Math.round(displayValue));
  return (
    <span>
      {withSign && displayValue > 0 ? '+' : ''}
      {formatted}
      {suffix}
    </span>
  );
}
