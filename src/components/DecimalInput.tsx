import React from 'react';

interface DecimalInputProps {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  placeholder?: string;
}

export default function DecimalInput({
  value,
  onChange,
  min = 0,
  max,
  step = 0.5,
  className = '',
  placeholder,
}: DecimalInputProps) {
  return (
    <input
      type="number"
      value={Number.isNaN(value) ? 0 : value}
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      onChange={(e) => {
        const parsed = parseFloat(e.target.value);
        onChange(Number.isNaN(parsed) ? 0 : parsed);
      }}
      className={className}
    />
  );
}
