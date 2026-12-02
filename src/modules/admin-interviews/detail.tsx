'use client';

import { ArrowLeft, Loader } from 'lucide-react';

import { useAdminInterviewQuery } from '@/api/interview';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks';
import { Link } from '@/i18n/navigation';
import { FeedbackReport } from '@/modules/interview-room/components/feedback-report';
import { Transcript } from '@/modules/interview-room/components/transcript';
import { DifficultyBadge } from '@/modules/questions/components/question-badges';

/** Read-only view of one user's interview for admins: who took it, the feedback and the transcript. */
export default function AdminInterviewDetailPage({ sessionId }: { sessionId: string }) {
  const { t, locale } = useTranslations('interview');
  const { t: tAdmin } = useTranslations('admin.interviews');
  const { data: session, isLoading, isError } = useAdminInterviewQuery(sessionId);

  if (isLoading) return <Loader className='text-muted-foreground mx-auto mt-20 size-6 animate-spin' />;
  if (isError || !session) return <p className='text-destructive text-sm'>{t('room.loadError')}</p>;

  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(session.createdAt)
  );

  return (
    <>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='space-y-1'>
          <h1 className='text-xl font-bold'>{session.questionTitle ?? session.targetRole}</h1>
          <p className='text-muted-foreground text-sm'>
            {tAdmin('takenBy', { name: session.user.fullName ?? session.user.email, email: session.user.email, date })}
          </p>
          <div className='flex flex-wrap gap-2'>
            <Badge variant='secondary'>{t(`mode.${session.mode}`)}</Badge>
            <DifficultyBadge difficulty={session.targetLevel} />
            <Badge variant='outline'>{t(`status.${session.status}`)}</Badge>
          </div>
        </div>
        <Button variant='outline' asChild>
          <Link href={ROUTES.ADMIN_INTERVIEWS}>
            <ArrowLeft className='size-4' />
            {tAdmin('back')}
          </Link>
        </Button>
      </div>

      {session.feedback ? (
        <FeedbackReport feedback={session.feedback} hintsUsed={session.hintsUsed} />
      ) : (
        <p className='text-muted-foreground text-sm'>{tAdmin('noFeedback')}</p>
      )}
      {session.messages.length ? (
        <section className='surface'>
          <h2 className='border-b p-4 font-semibold'>{t('feedback.transcript')}</h2>
          <Transcript messages={session.messages} isThinking={false} />
        </section>
      ) : (
        <p className='text-muted-foreground text-sm'>{tAdmin('notStarted')}</p>
      )}
    </>
  );
}
