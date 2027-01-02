'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { Paperclip, Send, X } from 'lucide-react';
import { Button } from '@/components/shadcn/button';
import { Textarea } from '@/components/shadcn/textarea';
import { ChatMessage, ChatParticipant } from '@/types/chat';
import { Project } from '@tornotron/echno-core/project/types';
import { Task } from '@tornotron/echno-core/task/types';
import { Issue } from '@tornotron/echno-core/issue/types';
import { formatFileSize } from '@tornotron/echno-core/attachment/types';
import {
  parseMentions,
  stripMentions,
} from '@/features/chat/utils/message-parser';
import { useMention } from '@/hooks/chat/use-mention';
import { ChatMentionPopup } from './chat-mention-popup';

interface ChatComposerProps {
  onSend: (
    content: string,
    replyToId?: number,
    mentions?: number[],
    attachments?: File[]
  ) => void;
  replyTo?: ChatMessage | null;
  onCancelReply?: () => void;
  disabled?: boolean;
  placeholder?: string;
  editContent?: string;
  onCancelEdit?: () => void;
  /** Room participants for @member mentions */
  participants?: ChatParticipant[];
  /** Projects for @Project mentions */
  projects?: Project[];
  /** Tasks for @Task mentions */
  tasks?: Task[];
  /** Issues for @Issue mentions */
  issues?: Issue[];
  /** Called when the mention list opens, so its lists can load on first use */
  onMentionOpen?: () => void;
}

export function ChatComposer({
  onSend,
  replyTo,
  onCancelReply,
  disabled,
  placeholder = 'Message… (type @ to mention)',
  editContent,
  onCancelEdit,
  participants = [],
  projects = [],
  tasks = [],
  issues = [],
  onMentionOpen,
}: ChatComposerProps) {
  const [value, setValue] = useState(editContent ?? '');
  const [prevEditContent, setPrevEditContent] = useState(editContent);
  const [files, setFiles] = useState<File[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isEditing = editContent !== undefined;
  const replyToPreview = replyTo ? stripMentions(replyTo.content) : '';

  const mention = useMention(
    { participants, projects, tasks, issues },
    textareaRef,
    value,
    setValue
  );

  useEffect(() => {
    if (mention.open) onMentionOpen?.();
  }, [mention.open, onMentionOpen]);

  // Sync when the user starts editing a different message
  if (editContent !== prevEditContent) {
    setPrevEditContent(editContent);
    if (editContent !== undefined) {
      setValue(editContent);
    }
  }

  // Focus textarea when entering edit mode
  useEffect(() => {
    if (editContent !== undefined) {
      textareaRef.current?.focus();
    }
  }, [editContent]);

  // Auto-resize textarea to fit content
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed) return;

    const segments = parseMentions(trimmed);
    const mentions = segments
      .filter((s) => s.type === 'mention')
      .map((s) => (s as { type: 'mention'; employeeId: number }).employeeId);

    const attachments = isEditing || files.length === 0 ? undefined : files;
    onSend(trimmed, replyTo?.id, mentions, attachments);
    setValue('');
    setFiles([]);
    onCancelReply?.();
    textareaRef.current?.focus();
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files ? [...e.target.files] : [];
    if (picked.length > 0) {
      setFiles((prev) => [...prev, ...picked]);
    }
    // Reset so re-selecting the same file fires another change event
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // When mention popup is open, intercept navigation keys
    if (mention.open) {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        mention.moveUp();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        mention.moveDown();
        return;
      }
      // With nothing to pick, Enter keeps its usual meaning.
      if (e.key === 'Enter' && mention.items.length > 0) {
        e.preventDefault();
        mention.selectItem();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        mention.dismiss();
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === 'Escape') {
      onCancelReply?.();
      onCancelEdit?.();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newVal = e.target.value;
    setValue(newVal);
    mention.onValueChange(newVal, e.target.selectionStart ?? newVal.length);
  };

  return (
    <div className="bg-background border-t px-3 py-2 sm:px-4 sm:py-3">
      {/* Reply preview strip */}
      {replyTo && (
        <div className="border-primary/50 bg-muted mb-2 flex items-center gap-2 rounded-lg border-l-2 py-1.5 pr-2 pl-2">
          <div className="text-muted-foreground flex-1 truncate text-xs">
            <span className="text-foreground font-medium">
              Replying to {replyTo.sender?.name ?? `User ${replyTo.senderId}`}:
            </span>{' '}
            {replyToPreview.slice(0, 100)}
            {replyToPreview.length > 100 ? '…' : ''}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5 shrink-0"
            onClick={onCancelReply}
            aria-label="Cancel reply"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}

      {/* Edit mode indicator */}
      {isEditing && (
        <div className="mb-2 flex items-center gap-2 rounded-lg border-l-2 border-yellow-500/60 bg-yellow-50 py-1.5 pr-2 pl-2 text-xs text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">
          <span className="flex-1 font-medium">Editing message</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5 shrink-0 text-yellow-700 hover:text-yellow-900 dark:text-yellow-400"
            onClick={onCancelEdit}
            aria-label="Cancel edit"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}

      {/* Selected attachments */}
      {files.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {files.map((file, i) => (
            <div
              key={`${file.name}-${i}`}
              className="bg-muted flex max-w-[220px] items-center gap-1.5 rounded-lg border py-1 pr-1 pl-2 text-xs"
            >
              <Paperclip className="text-muted-foreground h-3 w-3 shrink-0" />
              <span className="truncate font-medium">{file.name}</span>
              <span className="text-muted-foreground shrink-0 tabular-nums">
                {formatFileSize(file.size)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 shrink-0"
                onClick={() => removeFile(i)}
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Input row */}
      <div className="relative flex items-end gap-1.5 sm:gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground h-10 w-10 shrink-0 sm:h-9 sm:w-9"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isEditing}
          aria-label="Attach file"
        >
          <Paperclip className="h-4 w-4" />
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          aria-hidden="true"
          onChange={handleFilesSelected}
        />

        {/* Mention popup (positioned above the textarea) */}
        <ChatMentionPopup
          open={mention.open}
          mode={mention.mode}
          items={mention.items}
          activeIndex={mention.activeIndex}
          onSelect={(idx) => mention.selectItem(idx)}
          query={mention.query}
        />

        <Textarea
          aria-label="Message"
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          className="flex-1 resize-none overflow-hidden"
          style={{ minHeight: '40px', maxHeight: '160px' }}
        />

        <Button
          size="icon"
          className="h-10 w-10 shrink-0 sm:h-9 sm:w-9"
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>

      {/* Keyboard hint — desktop only */}
      <p className="text-muted-foreground/60 mt-1.5 hidden text-[11px] sm:block">
        <kbd className="bg-muted rounded-sm border px-1 font-mono text-xs">
          Enter
        </kbd>{' '}
        send ·{' '}
        <kbd className="bg-muted rounded-sm border px-1 font-mono text-xs">
          Shift+Enter
        </kbd>{' '}
        newline ·{' '}
        <kbd className="bg-muted rounded-sm border px-1 font-mono text-xs">
          @
        </kbd>{' '}
        mention
      </p>
    </div>
  );
}
