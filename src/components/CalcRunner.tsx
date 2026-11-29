'use client';

import type { CategorySlug } from '@/lib/types';
import { CalculatorForm } from './CalculatorForm';
import { CurrencyConverter } from './CurrencyConverter';
import { UnitConverter } from './UnitConverter';
import { PasswordGenerator } from './PasswordGenerator';
import { TextCounter } from './TextCounter';

export function CalcRunner({ slug, kind, category }: { slug: string; kind?: string; category: CategorySlug }) {
  switch (kind) {
    case 'currency':
      return <CurrencyConverter />;
    case 'units':
      return <UnitConverter />;
    case 'password':
      return <PasswordGenerator />;
    case 'text':
      return <TextCounter />;
    default:
      return <CalculatorForm slug={slug} category={category} />;
  }
}
