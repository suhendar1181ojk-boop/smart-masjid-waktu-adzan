import React from 'react';
import { SmartMosqueApp } from '@/components/SmartMosqueApp';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const params = await searchParams;
  return <SmartMosqueApp initialViewParam={params?.view} />;
}
