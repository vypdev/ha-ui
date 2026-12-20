'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes, type ReactNode} from 'react';
import type {NavigationState} from '@vypdev/ha-ui/contracts';
import type {HaTabs, NavigationSelectionEvent, TabsAppearance} from '@vypdev/ha-ui/tabs';

export interface TabsProps extends Pick<HTMLAttributes<HaTabs>,'id'|'className'|'style'|'dir'|'lang'> {
  state: NavigationState;
  appearance?: TabsAppearance;
  onSelectionRequest?: (event:NavigationSelectionEvent)=>void;
  children?: ReactNode;
}
/** Only React bindings; the app explicitly registers the shared element at its client boundary. */
export function Tabs({state,appearance,onSelectionRequest,children,id,className,style,dir,lang}:TabsProps) {
  const element=useRef<HaTabs|null>(null);
  useLayoutEffect(()=>{element.current!.state=state;},[state]);
  useLayoutEffect(()=>{
    const host=element.current!;
    const handle=(event:NavigationSelectionEvent)=>{if(event.composedPath()[0]===host)onSelectionRequest?.(event);};
    host.addEventListener('ha-selection-request',handle);
    return ()=>host.removeEventListener('ha-selection-request',handle);
  },[onSelectionRequest]);
  return createElement('vyp-ha-tabs',{ref:element,id,className,style,dir,lang,appearance},children);
}
export {TextField} from './text-field.js';
export type {TextFieldProps} from './text-field.js';
export {DateField} from './date-field.js';
export {TimeField} from './time-field.js';
export {DateRangeField} from './date-range-field.js';
export type {DateFieldProps} from './date-field.js';
export type {TimeFieldProps} from './time-field.js';
export type {DateRangeFieldProps} from './date-range-field.js';
export {NumberField} from './number-field.js';
export type {NumberFieldProps} from './number-field.js';
export {Slider} from './slider.js';
export type {SliderProps} from './slider.js';
export {Toast} from './toast.js';
export {DataTable} from './data-table.js';
export type {ToastProps} from './toast.js';
export type {DataTableProps} from './data-table.js';
export {Button} from './button.js';
export type {ButtonProps} from './button.js';
export {Select} from './select.js';
export type {SelectProps} from './select.js';
export {Checkbox} from './checkbox.js';
export type {CheckboxProps} from './checkbox.js';
export {Dialog} from './dialog.js';
export type {DialogProps} from './dialog.js';
export {Card} from './card.js';
export type {CardProps} from './card.js';
export {Grid,Row,Sections,SectionsView,MasonryView,SectionSizePicker,SectionCardEditor} from './layout.js';
export type {GridProps,RowProps,SectionsProps,SectionsViewProps,MasonryViewProps,SectionSizePickerProps,SectionCardEditorProps} from './layout.js';
export {Feedback} from './feedback.js';
export type {FeedbackProps} from './feedback.js';

export {TextArea} from './text-area.js';
export type {TextAreaProps} from './text-area.js';

export {Switch} from './switch.js';
export type {SwitchProps} from './switch.js';

export {IconButton} from './icon-button.js';
export type {IconButtonProps} from './icon-button.js';

export {Radio} from './radio.js';
export {RadioGroup} from './radio-group.js';
export {ButtonToggleGroup, type ButtonToggleGroupProps} from './button-toggle-group.js';
export type {RadioProps} from './radio.js';
export type {RadioGroupProps} from './radio-group.js';

export {InteractiveRow,List} from './interactive-list.js';
export type {InteractiveRowProps,ListProps} from './interactive-list.js';
export {Tooltip} from './tooltip.js';
export type {TooltipProps} from './tooltip.js';

export {Menu} from './menu.js';
export type {MenuProps} from './menu.js';
export {Expansion} from './expansion.js';
export type {ExpansionProps} from './expansion.js';

export {Chip, ChipSet} from './chip.js';
export type {ChipProps, ChipSetProps} from './chip.js';

export {Badge} from './badge.js';
export type {BadgeProps} from './badge.js';

export {SettingsSection,FormRow,PageActions} from './settings.js';
export type {SettingsSectionProps,FormRowProps,PageActionsProps} from './settings.js';

export {Progress} from './progress.js';
export type {ProgressProps} from './progress.js';

export {AppShell} from './shell.js';
export type {AppShellProps} from './shell.js';
export {SearchFilters} from './search-filters.js';
export type {SearchFiltersProps} from './search-filters.js';
export {Picker} from './picker.js';
export type {PickerProps} from './picker.js';
export {Heading, StateDisplay, Tile, TileFeatures} from './dashboard.js';
export type {HeadingProps, StateDisplayProps, TileProps, TileFeaturesProps} from './dashboard.js';
export {FavoriteColors} from './favorite-colors.js';
export type {FavoriteColorsProps} from './favorite-colors.js';
