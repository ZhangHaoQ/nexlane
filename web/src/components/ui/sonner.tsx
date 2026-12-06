/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
'use client'

import {
  CircleCheckIcon,
  CircleXIcon,
  InfoIcon,
  LoaderCircleIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

import { useTheme } from '@/context/theme-provider'

const Toaster = (props: ToasterProps) => {
  const { resolvedTheme } = useTheme()

  return (
    <Sonner
      theme={resolvedTheme}
      className='toaster group'
      icons={{
        success: <CircleCheckIcon className='size-4' />,
        info: <InfoIcon className='size-4' />,
        warning: <TriangleAlertIcon className='size-4' />,
        error: <CircleXIcon className='size-4' />,
        loading: (
          <LoaderCircleIcon className='size-4 animate-spin motion-reduce:animate-none' />
        ),
      }}
      // Neutral surface for every type; only the icon carries the status color.
      toastOptions={{
        classNames: {
          toast:
            'gap-3! rounded-2xl! py-3.5! ps-4! pe-11! text-sm! shadow-[0_16px_40px_-16px_rgb(0_0_0/0.5)]!',
          title: 'font-medium! leading-5!',
          description: 'text-muted-foreground! text-xs! leading-5!',
          icon: 'size-5! [&>svg]:size-5! text-muted-foreground in-data-[type=error]:text-destructive in-data-[type=info]:text-info in-data-[type=success]:text-success in-data-[type=warning]:text-warning',
          closeButton:
            'top-1/2! size-7! border-0! bg-transparent! text-muted-foreground! hover:bg-accent! hover:text-foreground! rounded-full!',
          actionButton:
            'bg-muted! text-foreground! hover:bg-accent! h-8! rounded-full! px-3.5! text-xs! font-medium! transition-colors!',
          cancelButton:
            'bg-transparent! text-muted-foreground! hover:text-foreground! h-8! rounded-full! px-3! text-xs! font-medium!',
        },
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
          '--toast-close-button-start': 'auto',
          '--toast-close-button-end': '0.5rem',
          '--toast-close-button-transform': 'translateY(-50%)',
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
