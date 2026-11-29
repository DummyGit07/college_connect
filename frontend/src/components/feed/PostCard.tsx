import { useState } from 'react';
import {
  ArrowBigDown,
  ArrowBigUp,
  Bookmark,
  Eye,
  EyeOff,
  Flag,
  HatGlasses,
  MessageSquare,
  MoreVertical,
  Trash2,
} from 'lucide-react';
import type { PostItem } from '../../lib/api';
import {
  formatIstDateTime,
  formatRelativeTime,
  getCampusBadgeClass,
  getTagBadgeClass,
} from './utils';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export interface PostCardProps {
  post: PostItem;
  isAdmin?: boolean;
  onVote: (postId: number, voteType: 1 | -1) => void;
  onCommentClick: (post: PostItem) => void;
  onDelete: (postId: number) => void;
  onToggleHide?: (postId: number) => void;
}

const CONTENT_COLLAPSE_LIMIT = 300;

/**
 * Anonymous feed post card with voting, tag pills, expandable content, and moderation menu.
 */
export function PostCard({
  post,
  isAdmin = false,
  onVote,
  onCommentClick,
  onDelete,
  onToggleHide,
}: PostCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isLong = post.content.length > CONTENT_COLLAPSE_LIMIT;
  const displayedContent =
    isLong && !expanded
      ? `${post.content.slice(0, CONTENT_COLLAPSE_LIMIT).trimEnd()}...`
      : post.content;

  const isUpvoted = post.my_vote === 1;
  const isDownvoted = post.my_vote === -1;

  return (
    <Card
      className={cn('p-4 transition-colors', post.is_hidden && 'opacity-75')}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <HatGlasses
            className="h-[18px] w-[18px] shrink-0 text-foreground"
            aria-hidden="true"
          />
          <span className="font-bold text-foreground">Random NPC from</span>
          <span
            className={cn(
              'rounded-base border-2 border-border px-1.5 py-0.5 text-[11px] font-bold',
              getCampusBadgeClass(post.campus)
            )}
          >
            {post.campus || 'Campus'}
          </span>
          <span aria-hidden="true">·</span>
          <time dateTime={post.created_at} title={formatIstDateTime(post.created_at)}>
            {formatRelativeTime(post.created_at)}
          </time>
          {post.is_hidden && (
            <span className="inline-flex items-center gap-1 rounded-base border-2 border-border bg-[#ffdc58] px-2 py-0.5 text-[11px] font-bold text-black">
              <EyeOff className="h-3 w-3" />
              Hidden
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {post.tags.length > 0 && (
            <div className="flex flex-wrap items-center justify-end gap-1">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className={cn(
                    'rounded-base border-2 border-border px-2 py-0.5 text-[11px] font-bold',
                    getTagBadgeClass(tag)
                  )}
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <DropdownMenu
            onOpenChange={(open) => {
              if (!open) setConfirmDelete(false);
            }}
          >
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Post options"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-base border-2 border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-background hover:text-foreground"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {post.is_own_post && !isAdmin && (
                <DropdownMenuItem
                  onSelect={() => onDelete(post.id)}
                  className="text-rose-500 focus:bg-rose-500 focus:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </DropdownMenuItem>
              )}

              {isAdmin && (
                <>
                  <DropdownMenuItem onSelect={() => onToggleHide?.(post.id)}>
                    {post.is_hidden ? (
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

                  {!confirmDelete ? (
                    <DropdownMenuItem
                      onSelect={(e) => {
                        e.preventDefault();
                        setConfirmDelete(true);
                      }}
                      className="text-rose-500 focus:bg-rose-500 focus:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete permanently
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      onSelect={() => {
                        setConfirmDelete(false);
                        onDelete(post.id);
                      }}
                      className="bg-rose-500 text-white focus:bg-rose-600 focus:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Confirm delete?
                    </DropdownMenuItem>
                  )}
                </>
              )}

              {!post.is_own_post && !isAdmin && (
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
      </div>

      {/* Body */}
      <div className="mt-3">
        <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground">
          {displayedContent}
        </p>
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="mt-1.5 cursor-pointer text-xs font-bold text-main underline-offset-2 hover:underline"
          >
            {expanded ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>

      {/* Action Bar */}
      <div className="mt-3.5 flex items-center justify-between border-t-2 border-border/20 pt-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onVote(post.id, 1)}
            aria-label="Upvote"
            aria-pressed={isUpvoted}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1 rounded-base border-2 px-2.5 py-1 text-xs font-bold transition-all',
              isUpvoted
                ? 'border-border bg-emerald-300 text-black shadow-shadow-sm'
                : 'border-transparent text-muted-foreground hover:border-border hover:bg-emerald-300/30 hover:text-foreground'
            )}
          >
            <ArrowBigUp className={cn('h-4 w-4', isUpvoted && 'fill-current')} />
            <span>{post.likes_count}</span>
          </button>

          <button
            type="button"
            onClick={() => onVote(post.id, -1)}
            aria-label="Downvote"
            aria-pressed={isDownvoted}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1 rounded-base border-2 px-2.5 py-1 text-xs font-bold transition-all',
              isDownvoted
                ? 'border-border bg-rose-400 text-black shadow-shadow-sm'
                : 'border-transparent text-muted-foreground hover:border-border hover:bg-rose-400/30 hover:text-foreground'
            )}
          >
            <ArrowBigDown className={cn('h-4 w-4', isDownvoted && 'fill-current')} />
            <span>{post.dislikes_count}</span>
          </button>

          <button
            type="button"
            onClick={() => onCommentClick(post)}
            aria-label="Comments"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-base border-2 border-transparent px-2.5 py-1 text-xs font-bold text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground"
          >
            <MessageSquare className="h-4 w-4" />
            <span>{post.comments_count}</span>
          </button>
        </div>

        <button
          type="button"
          disabled
          title="Bookmarks coming soon"
          aria-label="Bookmark (coming soon)"
          className="inline-flex h-7 w-7 cursor-not-allowed items-center justify-center rounded-base text-muted-foreground/40"
        >
          <Bookmark className="h-4 w-4" />
        </button>
      </div>
    </Card>
  );
}
