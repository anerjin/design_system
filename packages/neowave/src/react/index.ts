// NEOWAVE Design System — React Components
//
// 카테고리는 Actions · Data Display · Navigation · Feedback · Data Input · Layout · Mockup 순서다.
// Extras는 위 분류에 들지 않는 NEOWAVE 고유 컴포넌트다.

/* ------------------------------------------------------------------ */
/* 공통                                                                */
/* ------------------------------------------------------------------ */
export { cx } from './utils';
export type { Color, Size, StatusColor } from './utils';

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */
export { ActionBar } from './ActionBar';
export type { ActionBarProps, ActionBarPosition } from './ActionBar';

export { Button } from './Button';
export type { ButtonProps, ButtonColor, ButtonVariant, ButtonSize, ButtonShape, ButtonAlign } from './Button';

export { CopyButton, CopyField, copyToClipboard } from './CopyButton';
export type { CopyButtonProps, CopyButtonStatus, CopyButtonFeedback, CopyFieldProps } from './CopyButton';

export { ResendButton } from './ResendButton';
export type { ResendButtonProps, ResendButtonDisplay, ResendButtonFormat } from './ResendButton';

export { SectionHeading } from './SectionHeading';
export type {
  SectionHeadingProps,
  SectionHeadingSize,
  SectionHeadingAlign,
  SectionHeadingVariant,
  SectionHeadingTitleTag,
  SectionHeadingTag,
  SectionHeadingTitleProps,
} from './SectionHeading';

export { Dropdown } from './Dropdown';
export type { DropdownProps, DropdownItem, DropdownPlacement, DropdownAlign } from './Dropdown';

export { Modal, ModalTitle, ModalBody, ModalActions } from './Modal';
export type { ModalProps, ModalSize, ModalPlacement, ModalComponent, ModalSectionProps } from './Modal';

export { BottomSheet } from './BottomSheet';
export type { BottomSheetProps, BottomSheetHeight, BottomSheetVariant, BottomSheetFooterLayout } from './BottomSheet';

export { Command, CommandDialog, CommandTrigger, COMMAND_DIALOG_KEYS } from './Command';
export type { CommandProps, CommandDialogProps, CommandItem, CommandGroup, CommandTriggerProps } from './Command';

export { Suggestions, suggestionId, suggestionsKeyDown } from './Suggestions';
export type { SuggestionsProps, SuggestionItem, SuggestionsPlacement, SuggestionsKeyOptions, SuggestionsIconStyle } from './Suggestions';

export { Swap } from './Swap';
export type { SwapProps, SwapEffect } from './Swap';

export { ThemeController, NEOWAVE_THEMES, DEFAULT_THEME } from './ThemeController';
export type { ThemeControllerProps, ThemeControllerVariant, ThemeControllerSize, ThemeControllerAxis, NeowaveTheme } from './ThemeController';

// 스타일 테마 · 모드 · 브랜드 색: applyAppearance, useAppearance, themeScript, resolveColor, observeTheme …
export * from './theme';

export { Fab } from './Fab';
export type { FabProps, FabAction } from './Fab';

export { ZoomControl } from './ZoomControl';
export type { ZoomControlProps, ZoomControlVariant, ZoomControlSize } from './ZoomControl';

/* ------------------------------------------------------------------ */
/* Data display                                                        */
/* ------------------------------------------------------------------ */
export { Accordion } from './Accordion';
export type { AccordionProps, AccordionItem, AccordionVariant, AccordionIcon, AccordionHeadingLevel } from './Accordion';

export { Attachment } from './Attachment';
export type { AttachmentProps, AttachmentSize, AttachmentTone } from './Attachment';

export { Avatar, AvatarGroup, AvatarLabel, avatarInitials } from './Avatar';
export type { AvatarProps, AvatarGroupProps, AvatarLabelProps, AvatarShape, AvatarSize, AvatarStatus, AvatarRing } from './Avatar';

export { Badge } from './Badge';
export type { BadgeProps, BadgeVariant, BadgeCategory } from './Badge';

export { Card, CardFigure, CardHeader, CardBody, CardTitle, CardActions, CardFooter } from './Card';
export type {
  CardProps,
  CardVariant,
  CardComponent,
  CardFigureProps,
  CardHeaderProps,
  CardBodyProps,
  CardFooterProps,
  CardTitleProps,
  CardTitleSize,
  CardActionsProps,
  CardActionsAlign,
} from './Card';

export { Comment } from './Comment';
export type { CommentProps, CommentSize, CommentVariant } from './Comment';
export { CommentList, CommentListItem } from './CommentList';
export type { CommentListProps, CommentListItemProps, CommentListSize, CommentListComponent } from './CommentList';

export { Carousel, CarouselDots } from './Carousel';
export type { CarouselProps, CarouselItem, CarouselDirection, CarouselSnap, CarouselEffect, CarouselDotsProps } from './Carousel';

export { ChatBubble } from './ChatBubble';
export type {
  ChatBubbleProps,
  ChatSide,
  ChatBubbleSize,
  ChatBubbleVariant,
  ChatBubblePosition,
  ChatBubbleStatus,
} from './ChatBubble';

export { Collapse } from './Collapse';
export type { CollapseProps, CollapseIcon, CollapseVariant, CollapseSize, CollapseIconPosition } from './Collapse';

export { Countdown, CountdownTimer } from './Countdown';
export type { CountdownProps, CountdownTimerProps, CountdownTimerSize, CountdownVariant } from './Countdown';

export { Diff } from './Diff';
export type { DiffProps, DiffHandle } from './Diff';

export { HighlightText, splitHighlight, splitIndices } from './HighlightText';
export type { HighlightTextProps, HighlightTextVariant } from './HighlightText';

export { Kbd, KbdGroup } from './Kbd';
export type { KbdProps, KbdGroupProps, KbdVariant } from './Kbd';

export { Mention, MentionText, splitMentions } from './Mention';
export type { MentionProps, MentionTextProps, MentionSegment, MentionVariant } from './Mention';

export { Legend, legendSeriesColor } from './Legend';
export type { LegendProps, LegendItem, LegendShape, LegendDirection, LegendVariant, LegendValueAlign } from './Legend';

export { List } from './List';
export type { ListProps, ListItem, ListVariant, ListItemTone, ListSize } from './List';
export { SwipeActions } from './SwipeActions';
export type { SwipeActionsProps, SwipeAction, SwipeActionsVariant } from './SwipeActions';

export { ShortcutList, matchShortcut } from './ShortcutList';
export type { ShortcutListProps, ShortcutItem, ShortcutGroup, ShortcutCombo, ShortcutListSize, ShortcutListTitleTag, ShortcutListVariant } from './ShortcutList';

export { Stat, describeStatDelta } from './Stat';
export type { StatProps, StatItem, StatsDirection, StatFigurePosition, StatFigureTile, StatDelta, StatDeltaFormat, StatSize } from './Stat';

export { CalendarHeatmap } from './CalendarHeatmap';
export type { CalendarHeatmapProps, CalendarHeatmapDay, CalendarHeatmapColor, CalendarHeatmapSize, CalendarHeatmapShape, CalendarHeatmapLayout } from './CalendarHeatmap';
export { RatingSummary } from './RatingSummary';
export type { RatingSummaryProps, RatingSummaryLayout, RatingSummarySize, RatingSummaryCountFormat, RatingSummaryAspect } from './RatingSummary';

export { DotMatrix } from './DotMatrix';
export type { DotMatrixProps, DotMatrixSize, DotMatrixShape } from './DotMatrix';

export { DotNumber } from './DotNumber';
export type { DotNumberProps, DotNumberShape } from './DotNumber';

export { Sparkline } from './Sparkline';
export type { SparklineProps, SparklineVariant, SparklineAlign } from './Sparkline';

export { Status } from './Status';
export type { StatusProps, StatusVariant } from './Status';

export { Table } from './Table';
export type { TableProps, TableColumn, TableAlign, SortConfig, SortDirection } from './Table';

export { Timeline } from './Timeline';
export type { TimelineProps, TimelineItem, TimelineDirection, TimelineTone } from './Timeline';
export { DescriptionList } from './DescriptionList';
export type { DescriptionListProps, DescriptionListItem, DescriptionListLayout, DescriptionListSize, DescriptionListVariant, DescriptionListTone } from './DescriptionList';

/* ------------------------------------------------------------------ */
/* Navigation                                                         */
/* ------------------------------------------------------------------ */
export { AppBar, AppBarAction } from './AppBar';
export type { AppBarProps, AppBarActionProps, AppBarAlign, AppBarDivider, AppBarTitleTag } from './AppBar';

export { Breadcrumb } from './Breadcrumb';
export type { BreadcrumbProps, BreadcrumbItem, BreadcrumbSeparator, BreadcrumbOverflow } from './Breadcrumb';

export { Dock } from './Dock';
export type { DockProps, DockItem, DockVariant, DockLabels } from './Dock';

export { Link } from './Link';
export type { LinkProps } from './Link';

export { Menu } from './Menu';
export type { MenuProps, MenuItem, MenuDirection, MenuVariant } from './Menu';

export { Navbar } from './Navbar';
export type { NavbarProps, NavItem, NavbarVariant, NavbarPosition, NavbarAlign } from './Navbar';

export { Pagination } from './Pagination';
export type { PaginationProps, PaginationAlign } from './Pagination';

export { Steps } from './Steps';
export type { StepsProps, StepItem, StepsDirection, StepStatus, StepsSize } from './Steps';

export { StepPanel } from './StepPanel';
export type { StepPanelProps, StepPanelDirection, StepPanelTransition } from './StepPanel';

export { Tabs } from './Tabs';
export type { TabsProps, TabItem, TabsVariant, TabsPlacement } from './Tabs';

export { Tree } from './Tree';
export type { TreeProps, TreeNode, TreeItemState, TreeExpandedChange, TreeSize, TreeSelectable } from './Tree';

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */
export { Alert } from './Alert';
export type { AlertProps, AlertVariant, AlertLayout } from './Alert';

export { DropOverlay } from './DropOverlay';
export type { DropOverlayProps } from './DropOverlay';
export { EmptyState } from './EmptyState';
export type { EmptyStateProps, EmptyStateSize, EmptyStateVariant, EmptyStateAlign, EmptyStateTitleTag } from './EmptyState';

export { Loading, LoadingOverlay } from './Loading';
export type { LoadingProps, LoadingOverlayProps, LoadingVariant, LabelPosition } from './Loading';

export { Progress } from './Progress';
export type { ProgressProps } from './Progress';

export { RadialProgress } from './RadialProgress';
export type { RadialProgressProps } from './RadialProgress';

export { Skeleton, SkeletonText } from './Skeleton';
export type { SkeletonProps, SkeletonTextProps, SkeletonShape, SkeletonAnimation } from './Skeleton';

export { Toast, toast } from './Toast';
export type { ToastProps, ToastPlacement, ToastOptions, ToastAction, ToastHandle, ToastUpdate, ToastPromiseMessages } from './Toast';

export { Tooltip, TooltipShortcut } from './Tooltip';
export type { TooltipProps, TooltipPlacement, TooltipAlign, TooltipShortcutProps } from './Tooltip';

/* ------------------------------------------------------------------ */
/* Data input                                                          */
/* ------------------------------------------------------------------ */
export { Calendar } from './Calendar';
export type { CalendarProps, CalendarMode, CalendarRange, CalendarSize, CalendarWeekStart } from './Calendar';

export { Checkbox, CheckboxGroup } from './Checkbox';
export type { CheckboxProps, CheckboxGroupProps, ChoiceVariant } from './Checkbox';

export { ChoiceCard } from './ChoiceCard';
export type { ChoiceCardProps } from './ChoiceCard';

export { Composer } from './Composer';
export type { ComposerProps, ComposerLayout, ComposerSubmitKey } from './Composer';

export { Fieldset, FieldsetHint, Label, FloatingLabel } from './Fieldset';
export type { FieldsetProps, FieldsetComponent, FieldsetHintProps, FieldsetHintColor, LabelProps, LabelSize, FloatingLabelProps } from './Fieldset';

export { FileInput } from './FileInput';
export type { FileInputProps } from './FileInput';

export { Filter } from './Filter';
export type { FilterProps, FilterOption, FilterSize } from './Filter';
export { FilterBar, FilterChips } from './FilterBar';
export type { FilterBarProps, FilterChip, FilterChipsProps } from './FilterBar';

export { CodeInput } from './CodeInput';
export type { CodeInputProps, CodeInputSize, CodeInputVariant } from './CodeInput';

export { Input, Textarea } from './Input';
export type { InputProps, TextareaProps, FieldColor } from './Input';

export { NumberInput } from './NumberInput';
export type { NumberInputProps, NumberInputSize, NumberInputControls } from './NumberInput';

export { Radio, RadioGroup } from './Radio';
export type { RadioProps, RadioGroupProps } from './Radio';

export { Swatch, SwatchGroup } from './Swatch';
export type { SwatchProps, SwatchGroupProps, SwatchShape, SwatchIndicator } from './Swatch';

export { TagInput } from './TagInput';
export type { TagInputProps, TagInputVariant, TagInputSize } from './TagInput';

export { ColorPicker } from './ColorPicker';
export type { ColorPickerProps, ColorPickerPreset, ColorPickerSize, ColorPickerVariant } from './ColorPicker';

export { Range } from './Range';
export type { RangeProps } from './Range';

export { Rating } from './Rating';
export type { RatingProps, RatingShape, RatingVariant } from './Rating';

export { Select, Option, OptGroup } from './Select';
export type { SelectProps, SelectOption, SelectShape } from './Select';

export { SettingRow, SettingGroup } from './SettingRow';
export type { SettingRowProps, SettingRowLayout, SettingGroupProps, SettingGroupVariant } from './SettingRow';

export { Toggle } from './Toggle';
export type { ToggleProps } from './Toggle';

export { Validator } from './Validator';
export type { ValidatorProps } from './Validator';

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */
export { Divider } from './Divider';
export type { DividerProps, DividerDirection, DividerPlacement, DividerVariant, DividerSpacing, DividerSize } from './Divider';

export { Drawer } from './Drawer';
export type { DrawerProps, DrawerSide, DrawerSize, DrawerVariant } from './Drawer';

export { Footer, FooterTitle } from './Footer';
export type { FooterProps, FooterTitleProps, FooterDirection, FooterComponent } from './Footer';

export { Hero } from './Hero';
export type { HeroProps, HeroAlign } from './Hero';

export { Indicator } from './Indicator';
export type { IndicatorProps, IndicatorPlacement, IndicatorTag, IndicatorOffset } from './Indicator';

export { Join, JoinItem } from './Join';
export type { JoinProps, JoinItemProps, JoinDirection, JoinComponent } from './Join';

export { Mask } from './Mask';
export type { MaskProps, MaskShape, MaskHalf, MaskFade, MaskFadeSize } from './Mask';

export { Stack } from './Stack';
export type { StackProps, StackAlign, StackVariant } from './Stack';

/* ------------------------------------------------------------------ */
/* Mockup                                                              */
/* ------------------------------------------------------------------ */
export { MockupBrowser, MockupCode, MockupPhone, MockupWindow } from './Mockup';
export type {
  MockupBrowserProps,
  MockupCodeProps,
  MockupCodeLine,
  MockupCodeTone,
  MockupCodeDiff,
  MockupPhoneProps,
  MockupPhoneCamera,
  MockupPhoneOrientation,
  MockupWindowProps,
  MockupWindowButtons,
} from './Mockup';

/* ------------------------------------------------------------------ */
/* Extras — 위 분류에 들지 않는 NEOWAVE 고유 컴포넌트                  */
/* ------------------------------------------------------------------ */
export { Chart } from './Chart';
export type { ChartProps, ChartDataPoint, ChartDataset, ChartKind } from './Chart';
export * from './ContextMenu';
export * from './Popover';
export * from './Resizable';

export { DatePicker } from './DatePicker';
export type { DatePickerProps } from './DatePicker';

export { Icon } from './Icon';
export type { IconProps, IconName } from './Icon';
export { IconTile } from './Icon';
export type { IconTileProps, IconTileSize, IconTileShape, IconTileTone, IconTileVariant, IconTileCategory } from './Icon';

export { Typography } from './Typography';
export type {
  TypographyProps,
  TypographyVariant,
  TypographyAlign,
  TypographyWeight,
  TypographyColor,
  TypographyTransform,
  TypographyDecoration,
  TypographyDisplay,
} from './Typography';

/* ------------------------------------------------------------------ */
/* Effects — 다른 컴포넌트에 얹어 쓰는 모션 효과 (opt-in)               */
/* ------------------------------------------------------------------ */
export { AutoHeight } from './AutoHeight';
export type { AutoHeightProps, AutoHeightAxis, AutoHeightEnter } from './AutoHeight';

export { CountingNumber } from './CountingNumber';
export type { CountingNumberProps } from './CountingNumber';

export { Highlight } from './Highlight';
export type { HighlightProps, HighlightMode, HighlightVariant } from './Highlight';

export { RotatingText } from './RotatingText';
export type { RotatingTextProps, RotatingTextEffect, RotatingTextEmphasis } from './RotatingText';

export { ScrollProgress } from './ScrollProgress';
export type { ScrollProgressProps, ScrollProgressPosition, ScrollProgressVariant, ScrollProgressSize } from './ScrollProgress';

export { ShimmeringText } from './ShimmeringText';
export type { ShimmeringTextProps, ShimmeringTextTone, ShimmeringTextVariant } from './ShimmeringText';

export { Shine } from './Shine';
export type { ShineProps, ShineTrigger, ShineRadius, ShineVariant } from './Shine';

export { SlidingNumber } from './SlidingNumber';
export type { SlidingNumberProps } from './SlidingNumber';

export { Tilt } from './Tilt';
export type { TiltProps, TiltRadius } from './Tilt';

export { TypingText } from './TypingText';
export type { TypingTextProps, TypingTextCaret, TypingTextUnit } from './TypingText';
