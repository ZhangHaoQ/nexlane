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
            'gap-3! rounded-xl! py-3! ps-4! pe-10! text-sm! shadow-[0_12px_32px_-12px_rgb(0_0_0/0.45)]!',
          title: 'font-medium! leading-5!',
          description: 'text-muted-foreground! text-xs! leading-5!',
          icon: 'text-muted-foreground in-data-[type=error]:text-destructive in-data-[type=info]:text-info in-data-[type=success]:text-success in-data-[type=warning]:text-warning',
          closeButton:
            'top-1/2! size-6! border-0! bg-transparent! text-muted-foreground! hover:bg-accent! hover:text-foreground! rounded-md!',
          actionButton:
            'bg-foreground! text-background! h-7! rounded-md! px-2.5! text-xs! font-medium!',
          cancelButton:
            'bg-muted! text-foreground! h-7! rounded-md! px-2.5! text-xs! font-medium!',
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
