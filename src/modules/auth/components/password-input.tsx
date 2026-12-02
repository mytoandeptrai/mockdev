'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

import { Input, type InputProps } from '@/components/ui/input';
import { useTranslations } from '@/hooks';

/** Password field with a show/hide toggle. */
export function PasswordInput(props: InputProps) {
  const { t } = useTranslations('auth');
  const [visible, setVisible] = useState(false);

  return (
    <div className='relative'>
      <Input {...props} type={visible ? 'text' : 'password'} className='h-11 pr-10' />
      <button
        type='button'
        className='text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2'
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? <EyeOff className='size-5' /> : <Eye className='size-5' />}
        <span className='sr-only'>{visible ? t('hidePassword') : t('showPassword')}</span>
      </button>
    </div>
  );
}
