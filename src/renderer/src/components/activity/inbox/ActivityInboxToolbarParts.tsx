// Menu rows, the Unreads toggle and the bulk bar's icon buttons for ActivityInboxToolbar.
import React, { useRef, useState } from 'react'
import { Check, MessageSquareDot } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'

export function PresetItem({
  label,
  count,
  disabled,
  onSelect
}: {
  label: string
  count?: number
  disabled?: boolean
  onSelect: () => void
}): React.JSX.Element {
  return (
    <DropdownMenuItem disabled={disabled ?? count === 0} onSelect={onSelect}>
      {label}
      {count === undefined ? null : (
        <span className="ml-auto text-xs tabular-nums text-muted-foreground">{count}</span>
      )}
    </DropdownMenuItem>
  )
}

export function StatusFilterItem({
  label,
  active,
  onSelect
}: {
  label: string
  active: boolean
  onSelect: () => void
}): React.JSX.Element {
  return (
    <DropdownMenuItem onSelect={onSelect}>
      <span>{label}</span>
      {active ? <Check className="ml-auto size-3.5 text-foreground" aria-hidden /> : null}
    </DropdownMenuItem>
  )
}

export function BulkIconButton({
  label,
  disabled,
  onClick,
  children
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* Why a span: a disabled button fires no pointer events, so its tooltip would never show. */}
        <span className="inline-flex shrink-0">
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
          >
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

export function UnreadsToggle({
  ref,
  iconOnly,
  pressed,
  onPressedChange
}: {
  ref: React.Ref<HTMLButtonElement>
  iconOnly: boolean
  pressed: boolean
  onPressedChange: (on: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()
  const label = t('activityInbox.unreads', 'Unreads')
  const labelRef = useRef<HTMLSpanElement>(null)
  const [tooltipOpen, setTooltipOpen] = useState(false)
  // Opens only when the label is hidden or cut; sr-only clips it to 1px, so one overflow check covers both.
  const handleTooltipOpen = (open: boolean): void => {
    const node = labelRef.current
    setTooltipOpen(open && node !== null && node.scrollWidth > node.clientWidth)
  }

  return (
    <Tooltip open={tooltipOpen} onOpenChange={handleTooltipOpen}>
      {/* Why a span: a trigger passed as the Toggle would overwrite its data-state="on" pressed styling. */}
      <TooltipTrigger asChild>
        <span className={cn('inline-flex', iconOnly ? 'shrink-0' : 'min-w-0')}>
          <Toggle
            ref={ref}
            variant="chip-filter"
            size="toolbar-compact"
            className="shrink"
            pressed={pressed}
            onPressedChange={onPressedChange}
          >
            <MessageSquareDot className="size-3" />
            <span
              ref={labelRef}
              className={iconOnly ? 'sr-only' : 'min-w-0 truncate @max-[232px]:sr-only'}
            >
              {label}
            </span>
          </Toggle>
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
