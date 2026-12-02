import { ChevronDown } from 'lucide-react';

import { JsonLd } from '@/components/seo/json-ld';
import { faqJsonLd } from '@/lib/seo';

/** Questions and answers as native `<details>`: readable by crawlers, usable without JavaScript. */
export function Faq({ title, items }: { title: string; items: { question: string; answer: string }[] }) {
  return (
    <section className='mx-auto w-full max-w-3xl space-y-6'>
      <JsonLd data={faqJsonLd(items)} />
      <h2 className='text-center text-2xl font-bold md:text-3xl'>{title}</h2>
      <div className='divide-y rounded-xl border'>
        {items.map((item) => (
          <details key={item.question} className='group p-4'>
            <summary className='flex cursor-pointer list-none items-center justify-between gap-4 font-medium'>
              <h3>{item.question}</h3>
              <ChevronDown className='size-4 shrink-0 transition-transform group-open:rotate-180' aria-hidden />
            </summary>
            <p className='text-muted-foreground mt-3 text-sm leading-relaxed'>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
