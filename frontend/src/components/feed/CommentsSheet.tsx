import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowBigDown,
  ArrowBigUp,
  Eye,
  EyeOff,
  Flag,
  HatGlasses,
  Loader2,
  MoreVertical,
  Send,
  Trash2,
} from 'lucide-react';
import { api, type CommentItem, type FeedWsEvent, type PostItem } from '../../lib/api';
import { formatIstDateTime, formatRelativeTime, getCampusBadgeClass } from './utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface CommentsSheetProps {
  post: PostItem | null;
  isAdmin?: boolean;
  liveEvent?: FeedWsEvent | null;
  onClose: () => void;
  onCommentAdded: (postId: number, commentId: number) => void;
}

const MAX_COMMENT_LENGTH = 2000;

/**
 * Slide-up bottom sheet / desktop modal displaying flat comments for a post with voting,
 * pagination ("Load more"), moderation menu, and sticky comment composer.
 */
export function CommentsSheet({
  post,
  isAdmin = false,
  liveEvent = null,
  onClose,
  onCommentAdded,
}: CommentsSheetProps) {
  if (!post) return null;

  return (
    <CommentsSheetContent
      key={post.id}
      post={post}
      isAdmin={isAdmin}
      liveEvent={liveEvent}
      onClose={onClose}
      onCommentAdded={onCommentAdded}
    />
  );
}

function CommentsSheetContent({
  post,
  isAdmin,
  liveEvent,
  onClose,
  onCommentAdded,
}: {
  post: PostItem;
  isAdmin: boolean;
  liveEvent: FeedWsEvent | null;
  onClose: () => void;
  onCommentAdded: (postId: number, commentId: number) => void;
}) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [prevLiveEvent, setPrevLiveEvent] = useState<FeedWsEvent | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  if (liveEvent !== prevLiveEvent) {
    setPrevLiveEvent(liveEvent);
    if (liveEvent) {
      if (liveEvent.type === 'new_comment' && liveEvent.post_id === post.id) {
        setComments((prev) => {
          if (prev.some((c) => c.id === liveEvent.comment.id)) {
            return prev;
          }
          return [
            {
              ...liveEvent.comment,
              my_vote: 0,
              is_own_comment: false,
            },
            ...prev,
          ];
        });
      } else if (liveEvent.type === 'comment_voted' && liveEvent.post_id === post.id) {
        setComments((prev) =>
          prev.map((c) =>
            c.id === liveEvent.comment_id
              ? {
                ...c,
                likes_count: liveEvent.likes_count,
                dislikes_count: liveEvent.dislikes_count,
              }
              : c
          )
        );
      } else if (liveEvent.type === 'comment_hidden' && liveEvent.post_id === post.id) {
        setComments((prev) => {
          if (!isAdmin && liveEvent.is_hidden) {
            return prev.filter((c) => c.id !== liveEvent.comment_id);
          }
          return prev.map((c) =>
            c.id === liveEvent.comment_id
              ? { ...c, is_hidden: liveEvent.is_hidden, hidden_by: liveEvent.hidden_by }
              : c
          );
        });
      } else if (liveEvent.type === 'comment_deleted' && liveEvent.post_id === post.id) {
        setComments((prev) => {
          if (!isAdmin || liveEvent.action === 'deleted') {
            return prev.filter((c) => c.id !== liveEvent.comment_id);
          }
          return prev.map((c) =>
            c.id === liveEvent.comment_id
              ? { ...c, is_hidden: true, hidden_by: 'author' }
              : c
          );
        });
      }
    }
  }

  useEffect(() => {
    let cancelled = false;

    api
      .getComments(post.id, { limit: 20 })
      .then((res) => {
        if (cancelled) return;
        setComments(res.comments);
        setNextCursor(res.next_cursor);
        setHasMore(res.has_more);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load comments.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [post.id]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || !nextCursor) return;
    const beforeId = Number(nextCursor);
    if (Number.isNaN(beforeId)) return;

    setLoadingMore(true);
    try {
      const res = await api.getComments(post.id, { limit: 10, before_id: beforeId });
      setComments((prev) => {
        const existingIds = new Set(prev.map((c) => c.id));
        const unique = res.comments.filter((c) => !existingIds.has(c.id));
        return [...prev, ...unique];
      });
      setNextCursor(res.next_cursor);
      setHasMore(res.has_more);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load more comments.');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newComment.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const created = await api.createComment(post.id, trimmed);
      setComments((prev) => {
        if (prev.some((c) => c.id === created.id)) {
          return prev.map((c) => (c.id === created.id ? created : c));
        }
        return [created, ...prev];
      });
      setNewComment('');
      onCommentAdded(post.id, created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post comment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVoteComment = async (commentId: number, voteType: 1 | -1) => {
    try {
      const res = await api.voteComment(commentId, voteType);
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? {
              ...c,
              likes_count: res.likes_count,
              dislikes_count: res.dislikes_count,
              my_vote: res.my_vote,
            }
            : c
        )
      );
    } catch {
      // Ignore transient vote errors
    }
  };

  const handleToggleHideComment = async (commentId: number) => {
    try {
      const res = await api.toggleHideComment(commentId);
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? { ...c, is_hidden: res.is_hidden, hidden_by: res.hidden_by }
            : c
        )
      );
    } catch {
      // Ignore errors
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    setConfirmDeleteId(null);
    try {
      await api.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch {
      // Ignore errors
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[85vh] flex-col p-0"
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>Comments</DialogTitle>
        </DialogHeader>

        {/* Comments List */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : error ? (
            <p className="rounded-base border-2 border-border bg-rose-300 px-3 py-2 text-xs font-bold text-black">
              {error}
            </p>
          ) : comments.length === 0 ? (
            <p className="py-10 text-center text-xs font-bold text-muted-foreground">
              No comments yet. Be the first to reply.
            </p>
          ) : (
            <div className="divide-y-2 divide-border/15">
              {comments.map((c) => {
                const isUpvoted = c.my_vote === 1;
                const isDownvoted = c.my_vote === -1;
                const confirming = confirmDeleteId === c.id;

                return (
                  <div
                    key={c.id}
                    className={cn('py-3 first:pt-1 last:pb-1', c.is_hidden && 'opacity-70')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <HatGlasses
                          className="h-[18px] w-[18px] shrink-0 text-foreground"
                          aria-hidden="true"
                        />
                        <span className="font-bold text-foreground">
                          Random NPC from
                        </span>
                        <span
                          className={cn(
                            'rounded-base border-2 border-border px-1.5 py-0.5 text-[11px] font-bold',
                            getCampusBadgeClass(c.campus)
                          )}
                        >
                          {c.campus || 'Campus'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={c.created_at} title={formatIstDateTime(c.created_at)}>
                          {formatRelativeTime(c.created_at)}
                        </time>
                        {c.is_hidden && (
                          <span className="inline-flex items-center gap-1 rounded-base border-2 border-border bg-[#ffdc58] px-1.5 py-0.5 text-[10px] font-bold text-black">
                            <EyeOff className="h-2.5 w-2.5" />
                            Hidden
                          </span>
                        )}
                      </div>

                      <DropdownMenu
                        onOpenChange={(open) => {
                          if (!open) setConfirmDeleteId(null);
                        }}
                      >
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label="Comment options"
                            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-base border-2 border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-background hover:text-foreground"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {c.is_own_comment && !isAdmin && (
                            <DropdownMenuItem
                              onSelect={() => handleDeleteComment(c.id)}
                              className="text-rose-500 focus:bg-rose-500 focus:text-white"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </DropdownMenuItem>
                          )}

                          {isAdmin && (
                            <>
                              <DropdownMenuItem onSelect={() => handleToggleHideComment(c.id)}>
                                {c.is_hidden ? (
                                  <>
                                    <Eye className="h-3.5 w-3.5" />
                                    Unhide
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5" />
                                    Hide
                                  </>
                                )}
                              </DropdownMenuItem>

                              {!confirming ? (
                                <DropdownMenuItem
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    setConfirmDeleteId(c.id);
                                  }}
                                  className="text-rose-500 focus:bg-rose-500 focus:text-white"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete permanently
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  onSelect={() => handleDeleteComment(c.id)}
                                  className="bg-rose-500 text-white focus:bg-rose-600 focus:text-white"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Confirm delete?
                                </DropdownMenuItem>
                              )}
                            </>
                          )}

                          {!c.is_own_comment && !isAdmin && (
                            <DropdownMenuItem disabled className="justify-between">
                              <span className="inline-flex items-center gap-2">
                                <Flag className="h-3.5 w-3.5" />
                                Report
                              </span>
                              <span className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px]">
                                Soon
                              </span>
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                      {c.content}
                    </p>

                    <div className="mt-2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleVoteComment(c.id, 1)}
                        aria-label="Upvote comment"
                        aria-pressed={isUpvoted}
                        className={cn(
                          'inline-flex cursor-pointer items-center gap-1 rounded-base border-2 px-2 py-0.5 text-xs font-bold transition-all',
                          isUpvoted
                            ? 'border-border bg-emerald-300 text-black shadow-shadow-sm'
                            : 'border-transparent text-muted-foreground hover:border-border hover:bg-emerald-300/30 hover:text-foreground'
                        )}
                      >
                        <ArrowBigUp className={cn('h-3.5 w-3.5', isUpvoted && 'fill-current')} />
                        <span>{c.likes_count}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleVoteComment(c.id, -1)}
                        aria-label="Downvote comment"
                        aria-pressed={isDownvoted}
                        className={cn(
                          'inline-flex cursor-pointer items-center gap-1 rounded-base border-2 px-2 py-0.5 text-xs font-bold transition-all',
                          isDownvoted
                            ? 'border-border bg-rose-400 text-black shadow-shadow-sm'
                            : 'border-transparent text-muted-foreground hover:border-border hover:bg-rose-400/30 hover:text-foreground'
                        )}
                      >
                        <ArrowBigDown
                          className={cn('h-3.5 w-3.5', isDownvoted && 'fill-current')}
                        />
                        <span>{c.dislikes_count}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {hasMore && (
            <div className="mt-3 flex justify-center">
              <Button
                type="button"
                variant="neutral"
                size="sm"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{loadingMore ? 'Loading...' : 'Load more'}</span>
              </Button>
            </div>
          )}
        </div>

        {/* Sticky Bottom Input */}
        <form
          onSubmit={handleSubmit}
          className="flex shrink-0 items-center gap-2 border-t-2 border-border px-3 py-2.5"
        >
          <Input
            ref={inputRef}
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            maxLength={MAX_COMMENT_LENGTH}
            placeholder="Write an anonymous comment..."
            className="h-9 flex-1 text-xs"
          />
          <Button
            type="submit"
            size="icon"
            disabled={submitting || !newComment.trim()}
            aria-label="Send comment"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
