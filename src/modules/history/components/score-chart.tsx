'use client';

import type { IInterviewStats } from '@/api/interview';
import { useTranslations } from '@/hooks';

const WIDTH = 640;
const HEIGHT = 200;
const PAD = { top: 12, right: 16, bottom: 26, left: 30 };
const MAX_SCORE = 10;
const GRID = [0, 2.5, 5, 7.5, 10];

/** Line chart of the overall score of the latest scored interviews, oldest on the left. */
export function ScoreChart({ trend }: { trend: IInterviewStats['trend'] }) {
  const { t, locale } = useTranslations('interview.history.chart');
  const dateFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  const innerWidth = WIDTH - PAD.left - PAD.right;
  const innerHeight = HEIGHT - PAD.top - PAD.bottom;
  const x = (index: number) =>
    PAD.left + (trend.length > 1 ? (index / (trend.length - 1)) * innerWidth : innerWidth / 2);
  const y = (score: number) => PAD.top + (1 - score / MAX_SCORE) * innerHeight;
  const first = trend[0];
  const last = trend.at(-1);
  const change = first && last ? Math.round((last.overallScore - first.overallScore) * 10) / 10 : 0;

  return (
    <section className='surface space-y-3 p-5'>
      <div className='flex flex-wrap items-baseline justify-between gap-2'>
        <h2 className='text-base font-semibold'>{t('title')}</h2>
        {trend.length > 1 ? (
          <p className='text-muted-foreground text-sm'>
            {t(change >= 0 ? 'up' : 'down', { change: Math.abs(change).toFixed(1), count: trend.length })}
          </p>
        ) : null}
      </div>
      {first && last ? (
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className='h-auto max-h-56 w-full'
          role='img'
          aria-label={t('label', { count: trend.length, score: last.overallScore })}
        >
          {GRID.map((score) => (
            <g key={score}>
              <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(score)} y2={y(score)} className='stroke-border' />
              <text x={PAD.left - 8} y={y(score) + 4} textAnchor='end' className='fill-muted-foreground text-[11px]'>
                {score}
              </text>
            </g>
          ))}
          <polyline
            fill='none'
            strokeWidth={2}
            strokeLinejoin='round'
            strokeLinecap='round'
            className='stroke-foreground'
            points={trend.map(({ overallScore }, index) => `${x(index)},${y(overallScore)}`).join(' ')}
          />
          {trend.map(({ id, overallScore, completedAt }, index) => (
            <circle
              key={id}
              cx={x(index)}
              cy={y(overallScore)}
              r={4}
              className='fill-background stroke-foreground'
              strokeWidth={2}
            >
              <title>{t('point', { score: overallScore, date: dateFormat.format(new Date(completedAt)) })}</title>
            </circle>
          ))}
          <text
            x={x(0)}
            y={HEIGHT - 6}
            textAnchor={trend.length > 1 ? 'start' : 'middle'}
            className='fill-muted-foreground text-[11px]'
          >
            {dateFormat.format(new Date(first.completedAt))}
          </text>
          {trend.length > 1 ? (
            <text x={x(trend.length - 1)} y={HEIGHT - 6} textAnchor='end' className='fill-muted-foreground text-[11px]'>
              {dateFormat.format(new Date(last.completedAt))}
            </text>
          ) : null}
        </svg>
      ) : (
        <p className='text-muted-foreground py-8 text-center text-sm'>{t('empty')}</p>
      )}
    </section>
  );
}
