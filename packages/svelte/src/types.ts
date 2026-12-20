import type {Snippet} from 'svelte';
import type {HTMLAttributes} from 'svelte/elements';
import type {NavigationState} from '@vypdev/ha-ui/contracts';
import type {NavigationSelectionEvent, TabsAppearance} from '@vypdev/ha-ui/tabs';
export interface TabsProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {
  state:NavigationState;
  appearance?:TabsAppearance;
  onSelectionRequest?:(event:NavigationSelectionEvent)=>void;
  panels?:Readonly<Record<string,Snippet>>;
}

import type {TextFieldState} from '@vypdev/ha-ui/field-contracts';
import type {DateFieldState, DateFieldValue} from '@vypdev/ha-ui/date-field-contracts';
import type {TimeFieldState, TimeFieldValue} from '@vypdev/ha-ui/time-field-contracts';
import type {DateRangeFieldState, DateRangeValue} from '@vypdev/ha-ui/date-range-field-contracts';
import type {DateFieldEvent} from '@vypdev/ha-ui/date-field';
import type {TimeFieldEvent} from '@vypdev/ha-ui/time-field';
import type {DateRangeEvent} from '@vypdev/ha-ui/date-range-field';
import type {NumberFieldState, NumberFieldValue} from '@vypdev/ha-ui/number-field-contracts';
import type {NumberFieldEvent} from '@vypdev/ha-ui/number-field';
import type {SliderState} from '@vypdev/ha-ui/slider-contracts';
import type {SliderEvent} from '@vypdev/ha-ui/slider';
import type {ToastIntent, ToastState} from '@vypdev/ha-ui/toast-contracts';
import type {DataTableIntent, DataTableState} from '@vypdev/ha-ui/data-table-contracts';
import type {ToastRequestEvent} from '@vypdev/ha-ui/toast';
import type {DataTableEvent} from '@vypdev/ha-ui/data-table';

export interface ToastProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'dir' | 'lang'> {
  state: ToastState;
  onRequest?: (event: ToastRequestEvent) => void;
  onIntent?: (intent: ToastIntent) => void;
}

export interface DataTableProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'dir' | 'lang'> {
  state: DataTableState;
  children?: Snippet;
  searchAction?: Snippet;
  onRequest?: (event: DataTableEvent) => void;
  onIntent?: (intent: DataTableIntent) => void;
  onSearchRequest?: (event: SearchFilterEvent) => void;
  onSearchIntent?: (intent: SearchFilterIntent) => void;
}

export interface SliderProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'dir' | 'lang'> {
  state: SliderState;
  value: number;
  defaultValue?: number;
  disabled?: boolean;
  name?: string;
  form?: string;
  onValueRequest?: (event: SliderEvent) => void;
  onValueChange?: (value: number) => void;
  onValueCommit?: (value: number) => void;
}

export interface DateFieldProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'dir' | 'lang'> {
  state: DateFieldState;
  value: DateFieldValue;
  defaultValue?: DateFieldValue;
  name?: string;
  disabled?: boolean;
  form?: string;
  onValueRequest?: (event: DateFieldEvent) => void;
  onValueChange?: (value: DateFieldValue) => void;
}

export interface TimeFieldProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'dir' | 'lang'> {
  state: TimeFieldState;
  value: TimeFieldValue;
  defaultValue?: TimeFieldValue;
  name?: string;
  disabled?: boolean;
  form?: string;
  onValueRequest?: (event: TimeFieldEvent) => void;
  onValueChange?: (value: TimeFieldValue) => void;
}

export interface DateRangeFieldProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'dir' | 'lang'> {
  state: DateRangeFieldState;
  value: DateRangeValue;
  defaultValue?: DateRangeValue;
  name?: string;
  disabled?: boolean;
  form?: string;
  onValueRequest?: (event: DateRangeEvent) => void;
  onValueChange?: (value: DateRangeValue) => void;
}

export interface NumberFieldProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'dir' | 'lang'> {
  state: NumberFieldState;
  value: NumberFieldValue;
  defaultValue?: NumberFieldValue;
  name?: string;
  disabled?: boolean;
  form?: string;
  onValueRequest?: (event: NumberFieldEvent) => void;
  onValueChange?: (value: NumberFieldValue) => void;
}
import type {FieldValueEvent} from '@vypdev/ha-ui/field';
export interface TextFieldProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {
  state:TextFieldState;value:string;name?:string;defaultValue?:string;disabled?:boolean;form?:string;
  onValueRequest?:(event:FieldValueEvent)=>void;onValueChange?:(value:string)=>void;
}

import type {ButtonState,ButtonType,ButtonPressDetail} from '@vypdev/ha-ui/button-contracts';
import type {ButtonPressEvent} from '@vypdev/ha-ui/button';
export interface ButtonProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {
  state:ButtonState;type?:ButtonType;name?:string;value?:string;disabled?:boolean;formNoValidate?:boolean;form?:string;
  onPressRequest?:(event:ButtonPressEvent)=>void;onPress?:(detail:ButtonPressDetail)=>void;leading?:Snippet;trailing?:Snippet;
}

import type {SelectState,SelectSelection} from '@vypdev/ha-ui/select-contracts';
import type {SelectActionEvent,SelectValueEvent} from '@vypdev/ha-ui/select';
export interface SelectProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:SelectState;value:SelectSelection;name?:string;defaultValue?:SelectSelection;disabled?:boolean;form?:string;onValueRequest?:(event:SelectValueEvent)=>void;onValueChange?:(value:SelectSelection)=>void;onActionRequest?:(event:SelectActionEvent)=>void;}

import type {CheckboxState} from '@vypdev/ha-ui/checkbox-contracts';
import type {CheckboxChangeEvent} from '@vypdev/ha-ui/checkbox';
export interface CheckboxProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:CheckboxState;checked:boolean;defaultChecked?:boolean;value?:string;name?:string;disabled?:boolean;form?:string;onCheckedRequest?:(event:CheckboxChangeEvent)=>void;onCheckedChange?:(checked:boolean)=>void;}

import type {DialogRequestDetail,DialogState} from '@vypdev/ha-ui/dialog-contracts';
import type {DialogRequestEvent} from '@vypdev/ha-ui/dialog';
export interface DialogProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'>{
 state:DialogState;open:boolean;children?:Snippet;footer?:Snippet;
 onRequest?:(event:DialogRequestEvent)=>void;onAction?:(detail:DialogRequestDetail)=>void;
}

import type {CardState} from '@vypdev/ha-ui/card-contracts';
export interface CardProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'>{
 state:CardState;children?:Snippet;actions?:Snippet;
}

import type {GridState,RowState} from '@vypdev/ha-ui/layout-contracts';
export interface RowProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {
 state:RowState;leading?:Snippet;trailing?:Snippet;
}
export interface GridProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {
 state:GridState;children?:Snippet;
}

import type {FeedbackState} from '@vypdev/ha-ui/feedback-contracts';
export interface FeedbackProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'>{
 state:FeedbackState;action?:Snippet;icon?:Snippet;
}

import type {TextAreaState} from '@vypdev/ha-ui/textarea-contracts';
import type {TextAreaValueEvent} from '@vypdev/ha-ui/textarea';
export interface TextAreaProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {
  state:TextAreaState;value:string;name?:string;defaultValue?:string;disabled?:boolean;form?:string;
  onValueRequest?:(event:TextAreaValueEvent)=>void;onValueChange?:(value:string)=>void;
}

import type {SwitchState} from '@vypdev/ha-ui/switch-contracts';
import type {SwitchChangeEvent} from '@vypdev/ha-ui/switch';
export interface SwitchProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:SwitchState;checked:boolean;defaultChecked?:boolean;value?:string;name?:string;disabled?:boolean;form?:string;onCheckedRequest?:(event:SwitchChangeEvent)=>void;onCheckedChange?:(checked:boolean)=>void;}

import type {IconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
export interface IconButtonProps extends Omit<ButtonProps,'state'|'leading'|'trailing'> {state:IconButtonState;icon?:Snippet;}

import type {RadioState} from '@vypdev/ha-ui/radio-contracts';
import type {RadioChangeEvent} from '@vypdev/ha-ui/radio';
export interface RadioProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:RadioState;checked:boolean;defaultChecked?:boolean;value?:string;name?:string;disabled?:boolean;form?:string;onCheckedRequest?:(event:RadioChangeEvent)=>void;onCheckedChange?:(checked:boolean)=>void;}


import type {ButtonToggleGroupRequest, ButtonToggleGroupState, ButtonToggleGroupValue} from '@vypdev/ha-ui/button-toggle-group-contracts';
import type {ButtonToggleGroupEvent} from '@vypdev/ha-ui/button-toggle-group';
export interface ButtonToggleGroupProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'lang' | 'dir'> {
  state: ButtonToggleGroupState;
  value: ButtonToggleGroupValue;
  onValueRequest?: (event: ButtonToggleGroupEvent) => void;
  onValueChange?: (value: ButtonToggleGroupRequest['value']) => void;
}

import type {RadioGroupState,RadioSelection} from '@vypdev/ha-ui/radio-contracts';
import type {RadioValueEvent} from '@vypdev/ha-ui/radio-group';
export interface RadioGroupProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:RadioGroupState;value:RadioSelection;name?:string;defaultValue?:RadioSelection;disabled?:boolean;form?:string;onValueRequest?:(event:RadioValueEvent)=>void;onValueChange?:(value:RadioSelection)=>void;}

import type {InteractiveRowState,ListState,RowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
import type {RowPressEvent} from '@vypdev/ha-ui/interactive-row';
import type {ListPressEvent} from '@vypdev/ha-ui/list';
export interface InteractiveRowProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:InteractiveRowState;onPressRequest?:(event:RowPressEvent)=>void;onPress?:(detail:RowPressDetail)=>void;leading?:Snippet;trailing?:Snippet;secondary?:Snippet;}
export interface ListProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:ListState;onPressRequest?:(event:ListPressEvent)=>void;onPress?:(detail:RowPressDetail)=>void;leading?:Readonly<Record<string,Snippet>>;trailing?:Readonly<Record<string,Snippet>>;secondary?:Readonly<Record<string,Snippet>>;}

import type {TooltipState,TooltipRequestDetail} from '@vypdev/ha-ui/tooltip-contracts';
import type {TooltipRequestEvent} from '@vypdev/ha-ui/tooltip';
export interface TooltipProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:TooltipState;anchor?:HTMLElement|null;children?:Snippet;onOpenRequest?:(event:TooltipRequestEvent)=>void;onOpenChange?:(detail:TooltipRequestDetail)=>void;}

import type {MenuState,MenuRequestDetail,MenuSelectDetail} from '@vypdev/ha-ui/menu-contracts';
import type {MenuRequestEvent,MenuSelectEvent} from '@vypdev/ha-ui/menu';
export interface MenuProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:MenuState;onOpenRequest?:(event:MenuRequestEvent)=>void;onOpenChange?:(detail:MenuRequestDetail)=>void;onSelectRequest?:(event:MenuSelectEvent)=>void;onSelect?:(detail:MenuSelectDetail)=>void;}
import type {ExpansionState,ExpansionRequestDetail} from '@vypdev/ha-ui/expansion-contracts';
import type {ExpansionRequestEvent} from '@vypdev/ha-ui/expansion';
export interface ExpansionProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:ExpansionState;children?:Snippet;leading?:Snippet;actions?:Snippet;onExpandedRequest?:(event:ExpansionRequestEvent)=>void;onExpandedChange?:(detail:ExpansionRequestDetail)=>void;}

import type {ChipState,ChipIntent} from '@vypdev/ha-ui/chip-badge-contracts';
import type {ChipRequestEvent} from '@vypdev/ha-ui/chip';
export interface ChipProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:ChipState;onRequest?:(event:ChipRequestEvent)=>void;onIntent?:(detail:ChipIntent)=>void;}
export interface ChipSetProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'|'aria-label'|'aria-labelledby'> {children?:Snippet;}

import type {BadgeState,BadgeIntent} from '@vypdev/ha-ui/chip-badge-contracts';
import type {BadgeRequestEvent} from '@vypdev/ha-ui/badge';
export interface BadgeProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'> {state:BadgeState;onPressRequest?:(event:BadgeRequestEvent)=>void;onPress?:(detail:BadgeIntent)=>void;}

import type {SettingsSectionState,FormRowState,PageActionsState} from '@vypdev/ha-ui/settings-contracts';
export interface SettingsSectionProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'>{state:SettingsSectionState;children?:Snippet;}
export interface FormRowProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'>{state:FormRowState;children?:Snippet;prefix?:Snippet;}
export interface PageActionsProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'>{state:PageActionsState;children?:Snippet;}

import type {ProgressState} from '@vypdev/ha-ui/progress-contracts';
export interface ProgressProps extends Pick<HTMLAttributes<HTMLElement>,'id'|'class'|'style'|'lang'|'dir'>{state:ProgressState;}

import type {SectionsState, SectionsViewState, SectionSizePickerState, SectionCardEditorState} from '@vypdev/ha-ui/sections-contracts';
import type {MasonryViewState} from '@vypdev/ha-ui/masonry-contracts';
import type {SectionSizeEvent, SectionCardEditorEvent, SectionCardsReorderEvent, SectionsReorderEvent, SectionCardTransferEvent,
  SectionCreateEvent, SectionsViewPanelChangeEvent} from '@vypdev/ha-ui/sections';

export interface SectionSizePickerProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'lang' | 'dir'> {
  state: SectionSizePickerState;
  onRequest?: (event: SectionSizeEvent) => void;
}

export interface SectionCardEditorProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'lang' | 'dir'> {
  state: SectionCardEditorState;
  open: boolean;
  configuration?: Snippet;
  visibility?: Snippet;
  preview?: Snippet;
  code?: Snippet;
  help?: Snippet;
  onRequest?: (event: SectionCardEditorEvent) => void;
}
export interface SectionsProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'lang' | 'dir'> {
  state: SectionsState;
  cards?: Readonly<Record<string, Snippet>>;
  onReorderRequest?: (event: SectionCardsReorderEvent) => void;
}
export interface MasonryViewProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'lang' | 'dir'> {
  state: MasonryViewState;
  cards?: Readonly<Record<string, Snippet>>;
}
export interface SectionsViewProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'lang' | 'dir'> {
  state: SectionsViewState;
  sections?: Readonly<Record<string, Snippet>>;
  sidebar?: Snippet;
  header?: Snippet;
  footer?: Snippet;
  onReorderRequest?: (event: SectionsReorderEvent) => void;
  onTransferRequest?: (event: SectionCardTransferEvent) => void;
  onCreateRequest?: (event: SectionCreateEvent) => void;
  onPanelChange?: (event: SectionsViewPanelChangeEvent) => void;
}

import type {ShellIntent, ShellState} from '@vypdev/ha-ui/shell-contracts';
import type {ShellRequestEvent} from '@vypdev/ha-ui/shell';
export interface AppShellProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'lang' | 'dir'> {
  state: ShellState;
  children?: Snippet;
  sidebar?: Snippet;
  sidebarControl?: Snippet;
  sidebarFooter?: Snippet;
  leading?: Snippet;
  sectionNavigation?: Snippet;
  actions?: Snippet;
  floatingActions?: Snippet;
  onRequest?: (event: ShellRequestEvent) => void;
  onIntent?: (detail: ShellIntent) => void;
}

import type {SearchFilterIntent, SearchFiltersState} from '@vypdev/ha-ui/search-filters-contracts';
import type {SearchFilterEvent} from '@vypdev/ha-ui/search-filters';

export interface SearchFiltersProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'lang' | 'dir'> {
  state: SearchFiltersState;
  children?: Snippet;
  actions?: Snippet;
  onRequest?: (event: SearchFilterEvent) => void;
  onIntent?: (intent: SearchFilterIntent) => void;
}

import type {PickerIntent, PickerState} from '@vypdev/ha-ui/picker-contracts';
import type {AreaPickerAddEvent, PickerEvent} from '@vypdev/ha-ui/picker';

export interface PickerProps extends Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'lang' | 'dir'> {
  state: PickerState;
  onRequest?: (event: PickerEvent) => void;
  onIntent?: (intent: PickerIntent) => void;
  onAddAreaRequest?: (event: AreaPickerAddEvent) => void;
}

import type {HeadingIntent, HeadingState, StateDisplayState, TileIntent, TileState} from '@vypdev/ha-ui/dashboard-contracts';
import type {HeadingEvent, TileEvent, TileFeaturePosition} from '@vypdev/ha-ui/dashboard';

type DashboardAttributes = Pick<HTMLAttributes<HTMLElement>, 'id' | 'class' | 'style' | 'lang' | 'dir'>;

export interface TileProps extends DashboardAttributes {
  state: TileState;
  children?: Snippet;
  inlineFeatures?: Snippet;
  onRequest?: (event: TileEvent) => void;
  onIntent?: (intent: TileIntent) => void;
}

export interface TileFeaturesProps extends DashboardAttributes {
  position?: TileFeaturePosition;
  children?: Snippet;
}

export interface HeadingProps extends DashboardAttributes {
  state: HeadingState;
  children?: Snippet;
  onRequest?: (event: HeadingEvent) => void;
  onIntent?: (intent: HeadingIntent) => void;
}

export interface StateDisplayProps extends DashboardAttributes {state: StateDisplayState;}

import type {FavoriteColorIntent, FavoriteColorsState} from '@vypdev/ha-ui/favorite-colors-contracts';
import type {FavoriteColorEvent} from '@vypdev/ha-ui/favorite-colors';

export interface FavoriteColorsProps extends DashboardAttributes {
  state: FavoriteColorsState;
  onRequest?: (event: FavoriteColorEvent) => void;
  onIntent?: (intent: FavoriteColorIntent) => void;
}
