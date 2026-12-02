'use client';

import { Bookmark, BookmarkCheck, Loader } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import {
  useDeleteSavedQuestionMutation,
  useSavedOutlineMutation,
  useSavedRefsQuery,
  useSaveQuestionMutation,
} from '@/api/saved';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTranslations } from '@/hooks';
import { cn } from '@/lib/utils';

type Props = ({ questionId: string; messageId?: never } | { messageId: string; questionId?: never }) & {
  /** `compact`: small text button under a transcript message. */
  compact?: boolean;
  className?: string;
};

/** Toggle that keeps a bank question or an interviewer question in the user's saved questions. */
export function SaveQuestionButton({ questionId, messageId, compact = false, className }: Props) {
  const { t, locale } = useTranslations('saved');
  const { t: tCommon } = useTranslations('common');
  const { data: refs } = useSavedRefsQuery();
  const save = useSaveQuestionMutation();
  const remove = useDeleteSavedQuestionMutation();
  const outline = useSavedOutlineMutation();
  const [isConfirming, setIsConfirming] = useState(false);
  const saved = refs?.find((ref) => (questionId ? ref.questionId === questionId : ref.messageId === messageId));
  const isPending = save.isPending || remove.isPending;
  const StateIcon = saved ? BookmarkCheck : Bookmark;
  const Icon = isPending ? Loader : StateIcon;

  const confirmRemove = () => {
    if (!saved) return setIsConfirming(false);

    remove.mutate(saved.id, {
      onSuccess: () => {
        toast.success(t('removed'));
        setIsConfirming(false);
      },
      onError: () => toast.error(t('removeFailed')),
    });
  };

  const toggle = () => {
    // Removing also deletes the note and outline, so it is confirmed first.
    if (saved) return setIsConfirming(true);

    save.mutate(questionId ? { questionId } : { messageId }, {
      onSuccess: (item) => {
        toast.success(t('savedToast'));
        // The study outline is written in the background once the interview is over; the saved page can retry it.
        if (item.canOutline && !item.outline.length) outline.mutate({ id: item.id, locale });
      },
      onError: () => toast.error(t('saveFailed')),
    });
  };

  return (
    <>
      <Button
        type='button'
        variant={compact ? 'ghost' : 'outline'}
        size={compact ? 'sm' : 'lg'}
        className={cn(compact && 'text-muted-foreground h-7 px-2 text-xs', className)}
        onClick={toggle}
        disabled={isPending || !refs}
        aria-pressed={Boolean(saved)}
      >
        <Icon className={cn(compact ? 'size-3.5' : 'size-4', isPending && 'animate-spin')} aria-hidden />
        {saved ? t('saved') : t('save')}
      </Button>
      <Dialog open={isConfirming} onOpenChange={setIsConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('removeTitle')}</DialogTitle>
            <DialogDescription>{t('removeDescription')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant='outline' onClick={() => setIsConfirming(false)} disabled={remove.isPending}>
              {tCommon('cancel')}
            </Button>
            <Button variant='destructive' onClick={confirmRemove} disabled={remove.isPending}>
              {t('remove')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
