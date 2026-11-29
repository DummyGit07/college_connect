import { ArrowBigDown, ArrowBigUp, Clock, EyeOff, Flame, MapPin } from 'lucide-react';
import { ALLOWED_TAGS, type PostSort } from '../../lib/api';
import { getTagBadgeClass } from './utils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface FilterBarProps {
  sort: PostSort;
  onSortChange: (sort: PostSort) => void;
  campus: string;
  onCampusChange: (campus: string) => void;
  tag: string;
  onTagChange: (tag: string) => void;
  isAdmin?: boolean;
  hiddenOnly?: boolean;
  onHiddenOnlyChange?: (next: boolean) => void;
}

const SORT_OPTIONS: { value: PostSort; label: string; icon: typeof Clock }[] = [
  { value: 'latest', label: 'Latest', icon: Clock },
  { value: 'trending', label: 'Peak', icon: Flame },
  { value: 'most_liked', label: 'Most W', icon: ArrowBigUp },
  { value: 'most_disliked', label: 'Most L', icon: ArrowBigDown },
];

const CAMPUSES = ['All', 'Bhimtal', 'Haldwani', 'Dehradun'] as const;

/**
 * Unified feed filter bar housing sort pills, campus selector, and scrollable tag chips.
 */
export function FilterBar({
  sort,
  onSortChange,
  campus,
  onCampusChange,
  tag,
  onTagChange,
  isAdmin = false,
  hiddenOnly = false,
  onHiddenOnlyChange,
}: FilterBarProps) {
  return (
    <Card className="space-y-3 p-3">
      {/* Row 1: Sort pills + Campus select */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sort posts">
          {SORT_OPTIONS.map(({ value, label, icon: Icon }) => {
            const active = sort === value;
            return (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={active ? 'noShadow' : 'neutral'}
                onClick={() => onSortChange(value)}
                title={label}
                aria-pressed={active}
                className={cn(
                  'h-8 px-2.5 text-xs',
                  active && 'shadow-shadow-sm',
                  !active && 'shadow-none hover:bg-background'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </Button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {isAdmin && onHiddenOnlyChange && (
            <Button
              type="button"
              size="sm"
              variant={hiddenOnly ? 'noShadow' : 'neutral'}
              onClick={() => onHiddenOnlyChange(!hiddenOnly)}
              aria-pressed={hiddenOnly}
              title="Show hidden posts only"
              className={cn(
                'h-8 px-2.5 text-xs shadow-none',
                hiddenOnly && 'bg-[#ffdc58] text-black shadow-shadow-sm'
              )}
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>Hidden</span>
            </Button>
          )}

          <label className="relative inline-flex items-center">
            <MapPin className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-foreground" />
            <select
              aria-label="Filter by campus"
              value={campus}
              onChange={(e) => onCampusChange(e.target.value)}
              className="h-8 cursor-pointer appearance-none rounded-base border-2 border-border bg-secondary-background pl-7 pr-6 text-xs font-bold text-foreground outline-none transition-colors hover:bg-background focus:ring-2 focus:ring-ring"
            >
              {CAMPUSES.map((item) => (
                <option key={item} value={item === 'All' ? '' : item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Row 2: Horizontal scrollable tag chips */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="group"
        aria-label="Filter by tag"
      >
        <button
          type="button"
          onClick={() => onTagChange('')}
          aria-pressed={tag === ''}
          className={cn(
            'shrink-0 cursor-pointer rounded-base border-2 border-border px-2.5 py-1 text-xs font-bold transition-all',
            tag === ''
              ? 'bg-main text-main-foreground shadow-shadow-sm'
              : 'bg-secondary-background text-foreground hover:bg-background'
          )}
        >
          All
        </button>
        {ALLOWED_TAGS.map((item) => {
          const active = tag === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => onTagChange(active ? '' : item)}
              aria-pressed={active}
              className={cn(
                'shrink-0 cursor-pointer rounded-base border-2 border-border px-2.5 py-1 text-xs font-bold transition-all',
                active
                  ? 'bg-main text-main-foreground shadow-shadow-sm'
                  : `${getTagBadgeClass(item)} hover:brightness-95`
              )}
            >
              #{item}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
