import type { TextareaHTMLAttributes } from 'react';

export default function TextArea({ invalid, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      rows={4}
      {...props}
      className={`w-full rounded-[10px] border bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-brand focus:ring-3 focus:ring-blue-brand/15 ${invalid ? 'border-red-400' : 'border-slate-200'}`}
    />
  );
}
