'use client';

import React, { useEffect, useRef } from 'react';
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  DoughnutController,
  ArcElement,
} from 'chart.js';
import { formatRupiah } from '@/lib/finance-utils';
import type { FundSummary } from '@/lib/finance-utils';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  DoughnutController,
  ArcElement
);

export function MonthlyCashflowChart({
  labels,
  income,
  expense,
}: {
  labels: string[];
  income: number[];
  expense: number[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Pemasukan',
            data: income,
            backgroundColor: '#047857',
            borderRadius: 6,
            maxBarThickness: 28,
          },
          {
            label: 'Pengeluaran',
            data: expense,
            backgroundColor: '#C59B27',
            borderRadius: 6,
            maxBarThickness: 28,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              color: '#334155',
              font: { size: 12, weight: 600 },
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${formatRupiah(Number(ctx.parsed.y || 0))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#64748b', font: { size: 11 } },
          },
          y: {
            grid: { color: 'rgba(15, 23, 42, 0.06)' },
            ticks: {
              color: '#64748b',
              font: { size: 11 },
              callback: (v) => {
                const n = Number(v);
                if (n >= 1000000) return `${(n / 1000000).toFixed(0)}jt`;
                if (n >= 1000) return `${(n / 1000).toFixed(0)}rb`;
                return String(n);
              },
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [labels, income, expense]);

  return (
    <div className="relative h-64 w-full">
      <canvas ref={canvasRef} aria-label="Grafik arus kas bulanan masjid" />
    </div>
  );
}

export function FundAllocationChart({ byFund }: { byFund: FundSummary[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const palette = ['#047857', '#064E3B', '#C59B27', '#1E3A5F', '#64748B'];

    chartRef.current = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: byFund.map((f) => f.fund),
        datasets: [
          {
            data: byFund.map((f) => Math.max(0, f.endingBalance)),
            backgroundColor: palette,
            borderWidth: 2,
            borderColor: '#FFFFFF',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              color: '#334155',
              font: { size: 12 },
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.label}: ${formatRupiah(Number(ctx.parsed || 0))}`,
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [byFund]);

  return (
    <div className="relative h-64 w-full">
      <canvas ref={canvasRef} aria-label="Distribusi saldo per jenis dana masjid" />
    </div>
  );
}
