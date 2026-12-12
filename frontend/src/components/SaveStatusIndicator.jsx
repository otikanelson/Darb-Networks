/**
 * Save status indicator for autosave feedback
 */

import React, { useState, useEffect, useRef } from 'react';
import { Check, AlertCircle, WifiOff } from 'lucide-react';
import DarbLoader from '../DarbLoader';

const SaveStatusIndicator = ({ lastSaved, isSaving, error }) => {
  const [, forceRender] = useState(0);
  const tickRef = useRef(null);

  // Tick every 30s so the relative timestamp stays current
  useEffect(() => {
    if (!lastSaved) return;
    tickRef.current = setInterval(() => forceRender(n => n + 1), 30_000);
    return () => clearInterval(tickRef.current);
  }, [lastSaved]);

  const formatTime = (date) => {
    const diffMs = Date.now() - date;
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHrs = Math.floor(diffMins / 60);
    if (diffSecs < 60) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    return `${diffHrs}h ago`;
  };

  if (isSaving) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-gray-500">
        <DarbLoader size={12} variant="spinner" />
        <span>Saving…</span>
      </div>
    );
  }

  if (error === 'offline') {
    return (
      <div className="flex items-center gap-1.5 text-xs text-amber-600">
        <WifiOff className="h-3.5 w-3.5" />
        <span>Offline, saved on this device</span>
      </div>
    );
  }

  if (error) {
    // error is the server's reason (e.g. "Document links must start with https://")
    const reason = typeof error === 'string' && error !== 'error' ? error : null;
    return (
      <div className="flex max-w-[16rem] items-start gap-1.5 text-xs text-red-500" title={reason || undefined}>
        <AlertCircle className="mt-px h-3.5 w-3.5 flex-shrink-0" />
        <span className="line-clamp-2">{reason ? `Not saved: ${reason}` : 'Save failed'}</span>
      </div>
    );
  }

  if (lastSaved) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-green-600">
        <Check className="h-3.5 w-3.5" />
        <span>Saved · {formatTime(lastSaved)}</span>
      </div>
    );
  }

  return null;
};

export default SaveStatusIndicator;