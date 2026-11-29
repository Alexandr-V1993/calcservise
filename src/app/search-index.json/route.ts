import { CALCS } from '@/lib/calculators';

export const dynamic = 'force-static';

export function GET() {
  const data = CALCS.map((c) => ({ slug: c.slug, title: c.title, description: c.description, category: c.category, icon: c.icon, keywords: c.keywords }));
  return Response.json(data, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
