import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BarChart2, Image, Loader2 } from 'lucide-react';
import { ALLOWED_TAGS, api, type PostItem } from '../../lib/api';
import { getTagBadgeClass } from './utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface CreatePostSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (post: PostItem) => void;
}

const MAX_CONTENT_LENGTH = 10000;
const MAX_TAGS = 3;

/**
 * Slide-up bottom sheet on mobile / centered modal on desktop for creating a new anonymous post.
 */
export function CreatePostSheet({ isOpen, onClose, onCreated }: CreatePostSheetProps) {
  const [content, setContent] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
  }, [content]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((item) => item !== tag);
      }
      if (prev.length >= MAX_TAGS) {
        return prev;
      }
      return [...prev, tag];
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const created = await api.createPost(trimmed, selectedTags);
      setContent('');
      setSelectedTags([]);
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create Yapp.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !submitting) {
          setError(null);
          onClose();
        }
      }}
    >
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Yapp Something</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-4">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={MAX_CONTENT_LENGTH}
            rows={4}
            placeholder="Don't hold back..."
            className="w-full resize-none bg-transparent text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
          />

          <div className="mt-1 flex items-center justify-end">
            <span className="text-[11px] font-bold tabular-nums text-muted-foreground">
              {content.length.toLocaleString()} / {MAX_CONTENT_LENGTH.toLocaleString()}
            </span>
          </div>

          {/* Optional Tag Selector */}
          <div className="mt-3 border-t-2 border-border/20 pt-3">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>Tags (optional)</span>
              <span>
                {selectedTags.length}/{MAX_TAGS}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALLOWED_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                const disabled = !active && selectedTags.length >= MAX_TAGS;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    disabled={disabled}
                    aria-pressed={active}
                    className={cn(
                      'cursor-pointer rounded-base border-2 border-border px-2.5 py-1 text-xs font-bold transition-all',
                      active
                        ? 'bg-main text-main-foreground shadow-shadow-sm'
                        : disabled
                          ? 'cursor-not-allowed bg-background text-muted-foreground opacity-50'
                          : `${getTagBadgeClass(tag)} hover:brightness-95`
                    )}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="mt-3 rounded-base border-2 border-border bg-rose-300 px-3 py-2 text-xs font-bold text-black">
              {error}
            </p>
          )}

          {/* Bottom Toolbar */}
          <div className="mt-4 flex items-center justify-between border-t-2 border-border pt-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled
                title="Image upload coming soon"
                aria-label="Add image (coming soon)"
                className="inline-flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-base text-muted-foreground/40"
              >
                <Image className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled
                title="Polls coming soon"
                aria-label="Add poll (coming soon)"
                className="inline-flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-base text-muted-foreground/40"
              >
                <BarChart2 className="h-4 w-4" />
              </button>
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={submitting || !content.trim()}
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{submitting ? 'Dropping...' : 'Drop the Yapp'}</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
