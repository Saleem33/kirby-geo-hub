// Module declarations for packages without bundled types

declare module 'tailwind-merge' {
  export type ClassValue = string | undefined | null | false | ClassValue[]
  export function twMerge(...classes: (string | undefined | null | false)[]): string
  export function extendTailwindMerge(config: Record<string, unknown>): typeof twMerge
}

declare module 'react-hot-toast' {
  import type { ReactNode, CSSProperties } from 'react'

  type ToastType = 'success' | 'error' | 'loading' | 'blank' | 'custom'

  interface Toast {
    type: ToastType
    id: string
    message: ReactNode
    pauseDuration: number
    visible: boolean
    style?: CSSProperties
    className?: string
    duration?: number
  }

  interface ToastOptions {
    id?: string
    icon?: ReactNode
    duration?: number
    style?: CSSProperties
    className?: string
    position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'
  }

  interface ToasterProps {
    position?: ToastOptions['position']
    toastOptions?: ToastOptions
    containerStyle?: CSSProperties
    containerClassName?: string
  }

  function toast(message: string, options?: ToastOptions): string
  namespace toast {
    function success(message: string, options?: ToastOptions): string
    function error(message: string, options?: ToastOptions): string
    function loading(message: string, options?: ToastOptions): string
    function dismiss(id?: string): void
    function promise<T>(
      promise: Promise<T>,
      messages: { loading: string; success: string; error: string },
      options?: ToastOptions
    ): Promise<T>
  }

  function Toaster(props: ToasterProps): JSX.Element

  export { Toaster, toast as default, toast }
}
