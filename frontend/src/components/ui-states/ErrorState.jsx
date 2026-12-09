import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ErrorState({ title = 'Could not load data', message = 'Something went wrong. Please try again.', onRetry }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-red-900">{title}</h3>
          <p className="mt-1 text-sm text-red-700">{message}</p>
          {onRetry ? (
            <Button variant="outline" size="sm" onClick={onRetry} className="mt-3 border-red-200 text-red-700 hover:bg-red-100">
              <RefreshCw className="h-4 w-4 mr-2" /> Retry
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
