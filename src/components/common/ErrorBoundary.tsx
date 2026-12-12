import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { desktopBridge } from '@/lib/desktop-bridge';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Đã xảy ra lỗi giao diện không mong muốn.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    void desktopBridge.reportRendererError({
      message: error.message || 'Renderer ErrorBoundary caught an error',
      source: 'React.ErrorBoundary',
      stack: errorInfo.componentStack || error.stack,
    });
  }

  private handleReload = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <div className="w-full max-w-md rounded-xl border border-rose-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 text-rose-700">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h1 className="text-base font-semibold">Đã xảy ra lỗi hiển thị</h1>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {this.state.errorMessage}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Lỗi đã được ghi nhận vào nhật ký cục bộ của ứng dụng.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <RotateCcw className="h-4 w-4" />
              Thử tải lại giao diện
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
