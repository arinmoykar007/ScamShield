import { ui } from '../../../locales/ui';
import { useId, useRef, useState, type ComponentPropsWithRef } from 'react';
import { Button, IconButton } from '../buttons';
import { Icon } from '../../shared/brand/Icon';
import { HelperText } from './Field';

type Status = 'queued' | 'uploading' | 'uploaded' | 'error';
export type FileUploadProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'children' | 'value' | 'defaultValue' | 'multiple'
> & {
  label: string;
  maxBytes?: number;
  maxFiles?: number;
  formats: string;
  guidance: string;
  browseLabel?: string;
  status?: Status;
  message?: string;
  onFiles: (files: File[]) => void;
  onReject?: (reason: string) => void;
};
function matches(file: File, accept: string) {
  return accept.split(',').some((token) => {
    const rule = token.trim().toLowerCase();
    if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
    return rule.endsWith('/*') ? file.type.startsWith(rule.slice(0, -1)) : file.type === rule;
  });
}
export function FileUpload({
  label,
  formats,
  guidance,
  browseLabel = 'Browse files',
  maxBytes,
  maxFiles = 1,
  status,
  message,
  onFiles,
  onReject,
  onChange,
  disabled,
  id,
  ...native
}: FileUploadProps) {
  const generated = useId(),
    key = id ?? generated,
    root = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState(false),
    [problem, setProblem] = useState('');
  const blocked = disabled || status === 'uploading';
  function processFiles(files: File[], input: HTMLInputElement) {
    if (!files.length || blocked) return false;
    const reason =
      files.length > maxFiles
        ? 'Choose at most ' + maxFiles + ' file(s).'
        : files.some((f) => native.accept && !matches(f, native.accept))
          ? 'Unsupported file type.'
          : files.some((f) => maxBytes !== undefined && f.size > maxBytes)
            ? 'File exceeds the size limit.'
            : '';
    setProblem(reason);
    if (reason) {
      input.value = '';
      onReject?.(reason);
      return false;
    }
    onFiles(files);
    return true;
  }
  const state = problem ? 'error' : status;
  return (
    <div
      className="sf-upload"
      ref={root}
      data-status={state}
      data-drag={drag}
      data-disabled={disabled}
      onDragOver={(e) => {
        e.preventDefault();
        if (!blocked) setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const input = root.current?.querySelector('input');
        if (!input || blocked) return;
        const files = e.dataTransfer.files;
        if (typeof FileList !== 'undefined' && files instanceof FileList) {
          input.files = files;
          input.dispatchEvent(new Event('change', { bubbles: true }));
        } else processFiles(Array.from(files), input);
      }}
    >
      <Icon name="Upload" size={24} />
      <label htmlFor={key} className="ss-type-label-default">
        {ui(label)}
      </label>
      <input
        {...native}
        id={key}
        type="file"
        className="sr-only"
        tabIndex={-1}
        multiple={maxFiles > 1}
        disabled={blocked}
        aria-describedby={[
          native['aria-describedby'],
          key + '-rules',
          key + '-hint',
          state && key + '-status',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-invalid={state === 'error' || native['aria-invalid']}
        onChange={(e) => {
          processFiles(Array.from(e.currentTarget.files ?? []), e.currentTarget);
          onChange?.(e);
        }}
      />
      <Button
        aria-describedby={[
          native['aria-describedby'],
          key + '-rules',
          key + '-hint',
          state && key + '-status',
        ]
          .filter(Boolean)
          .join(' ')}
        disabled={blocked}
        appearance="outline"
        size="small"
        onClick={() => root.current?.querySelector('input')?.click()}
      >
        {browseLabel}
      </Button>
      <p id={key + '-rules'} className="ss-type-caption-default">
        {ui(formats)}
      </p>
      <p id={key + '-hint'} className="ss-type-caption-default">
        {ui(guidance)}
      </p>
      {state && (
        <div role="status" id={key + '-status'}>
          <HelperText
            tone={state === 'error' ? 'error' : state === 'uploaded' ? 'success' : 'neutral'}
            icon={state === 'uploading' ? 'LoaderCircle' : undefined}
          >
            {problem || message || state}
          </HelperText>
        </div>
      )}
    </div>
  );
}

export type FileItemProps = {
  filename: string;
  sizeLabel: string;
  status: Status;
  progress?: number;
  message?: string;
  onRemove?: () => void;
  onRetry?: () => void;
};
export function FileItem({
  filename,
  sizeLabel,
  status,
  progress = 0,
  message,
  onRemove,
  onRetry,
}: FileItemProps) {
  const percent = status === 'uploaded' ? 100 : Math.min(100, Math.max(0, progress));
  const icon = {
    queued: 'Clock',
    uploading: 'LoaderCircle',
    uploaded: 'CircleCheck',
    error: 'CircleX',
  } as const;
  return (
    <div className="sf-file" data-status={status}>
      <div className="sf-file-row">
        <Icon name="FileText" />
        <div className="sf-file-info">
          <span className="ss-type-label-default">{filename}</span>
          <span className="ss-type-caption-default text-ss-text-secondary">{sizeLabel}</span>
        </div>
        <div className="sf-file-actions">
          {status === 'error' && onRetry && (
            <IconButton
              appearance="ghost"
              size="small"
              icon="RefreshCw"
              aria-label={ui('Retry') + ' ' + filename}
              onClick={onRetry}
            />
          )}
          {onRemove && (
            <IconButton
              appearance="ghost"
              size="small"
              icon="X"
              aria-label={ui('Remove') + ' ' + filename}
              onClick={onRemove}
            />
          )}
        </div>
      </div>
      <div className="sf-between" role="status">
        <HelperText
          icon={icon[status]}
          tone={status === 'error' ? 'error' : status === 'uploaded' ? 'success' : 'neutral'}
        >
          {message ?? status}
        </HelperText>
        {(status === 'uploading' || status === 'uploaded') && (
          <span className="ss-type-label-small">{percent}%</span>
        )}
      </div>
      {status === 'uploading' && (
        <div
          role="progressbar"
          aria-label={ui('Upload progress for') + ' ' + filename}
          aria-valuenow={percent}
          className="sf-bands"
        >
          {[0, 1, 2, 3].map((n) => (
            <span key={n}>
              <span style={{ width: Math.min(100, Math.max(0, percent * 4 - n * 100)) + '%' }} />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
