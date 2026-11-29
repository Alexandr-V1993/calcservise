import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <p className="text-6xl font-extrabold text-emerald-600">404</p>
      <h1 className="mt-4 text-2xl font-bold">Страница не найдена</h1>
      <p className="mt-2 text-stone-500">Возможно, калькулятор переехал. Попробуйте поиск (⌘K) или вернитесь на главную.</p>
      <Link href="/" className="btn-primary mt-6">На главную</Link>
    </div>
  );
}
