'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import {
  createQuestionFormSchema,
  DIFFICULTIES,
  type IQuestion,
  QUESTION_CATEGORIES,
  QUESTION_STATUSES,
  type QuestionFormData,
  questionFormToBody,
  useCreateQuestionMutation,
  useUpdateQuestionMutation,
} from '@/api/questions';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { HttpStatus } from '@/enums/enum';
import { useTranslations } from '@/hooks';
import type { IApiError } from '@/types/type';

const EMPTY: QuestionFormData = {
  title: '',
  category: 'FRONTEND',
  subCategory: '',
  difficulty: 'MID',
  contentMarkdown: '',
  sampleAnswer: '',
  trapPoints: '',
  tags: '',
  sourceUrl: '',
  status: 'APPROVED',
};

const toFormData = (question: IQuestion): QuestionFormData => ({
  title: question.title,
  category: question.category,
  subCategory: question.subCategory ?? '',
  difficulty: question.difficulty,
  contentMarkdown: question.contentMarkdown,
  sampleAnswer: question.sampleAnswer ?? '',
  trapPoints: question.trapPoints.join('\n'),
  tags: question.tags.join(', '),
  sourceUrl: question.sourceUrl ?? '',
  status: question.status,
});

interface Props {
  open: boolean;
  /** The question being edited; `null` creates a new one. */
  question: IQuestion | null;
  onClose: () => void;
}

export function QuestionFormDialog({ open, question, onClose }: Props) {
  const { t } = useTranslations('admin');
  const { t: tQuestions } = useTranslations('questions');
  const { t: tCommon } = useTranslations('common');
  const { t: tValidation } = useTranslations('validation');
  const create = useCreateQuestionMutation();
  const update = useUpdateQuestionMutation();
  const [error, setError] = useState<string | null>(null);
  const schema = useMemo(() => createQuestionFormSchema({ required: tValidation('required') }), [tValidation]);
  const form = useForm<QuestionFormData>({ resolver: zodResolver(schema), defaultValues: EMPTY });
  const isPending = create.isPending || update.isPending;

  useEffect(() => {
    if (!open) return;

    setError(null);
    form.reset(question ? toFormData(question) : EMPTY);
  }, [open, question, form]);

  const submit = async (data: QuestionFormData) => {
    setError(null);

    try {
      const body = questionFormToBody(data);

      if (question) await update.mutateAsync({ id: question.id, body });
      else await create.mutateAsync(body);

      toast.success(t('saved'));
      onClose();
    } catch (cause) {
      setError((cause as IApiError).status === HttpStatus.CONFLICT ? t('duplicateTitle') : t('saveFailed'));
    }
  };

  const select = (name: 'category' | 'difficulty' | 'status', label: string, options: readonly string[]) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select value={field.value} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger className='w-full'>
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option}>
                  {tQuestions(`${name}.${option}` as Parameters<typeof tQuestions>[0])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !isPending && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-3xl'>
        <DialogHeader>
          <DialogTitle>{question ? t('form.editTitle') : t('form.createTitle')}</DialogTitle>
          <DialogDescription>{t('form.description')}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className='grid gap-4 md:grid-cols-2' noValidate>
            <FormField
              control={form.control}
              name='title'
              render={({ field }) => (
                <FormItem className='md:col-span-2'>
                  <FormLabel>{t('form.title')}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {select('category', t('form.category'), QUESTION_CATEGORIES)}
            <FormField
              control={form.control}
              name='subCategory'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('form.subCategory')}</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder={t('form.subCategoryPlaceholder')} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {select('difficulty', t('form.difficulty'), DIFFICULTIES)}
            {select('status', t('form.status'), QUESTION_STATUSES)}
            <FormField
              control={form.control}
              name='contentMarkdown'
              render={({ field }) => (
                <FormItem className='md:col-span-2'>
                  <FormLabel>{t('form.contentMarkdown')}</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={5} className='font-mono text-sm' />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='sampleAnswer'
              render={({ field }) => (
                <FormItem className='md:col-span-2'>
                  <FormLabel>{t('form.sampleAnswer')}</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={5} className='font-mono text-sm' />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='trapPoints'
              render={({ field }) => (
                <FormItem className='md:col-span-2'>
                  <FormLabel>{t('form.trapPoints')}</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={3} />
                  </FormControl>
                  <FormDescription>{t('form.trapPointsHint')}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='tags'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('form.tags')}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormDescription>{t('form.tagsHint')}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='sourceUrl'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('form.sourceUrl')}</FormLabel>
                  <FormControl>
                    <Input {...field} type='url' placeholder='https://' />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {error ? (
              <p role='alert' className='text-destructive text-sm md:col-span-2'>
                {error}
              </p>
            ) : null}
            <DialogFooter className='md:col-span-2'>
              <Button type='button' variant='outline' onClick={onClose} disabled={isPending}>
                {tCommon('cancel')}
              </Button>
              <Button type='submit' disabled={isPending}>
                {isPending ? <Loader className='size-4 animate-spin' /> : null}
                {isPending ? t('form.saving') : tCommon('save')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
