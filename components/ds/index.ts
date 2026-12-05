/**
 * Evolvea design system for the web — port of evolvea_app/src/components
 * (APIs per evolvea_app/docs/COMPONENTS.md) plus the web additions of
 * design/DESIGN-WEB.md. See components/ds/README.md.
 *
 * DsRoot is NOT exported here (server-only, reads cookies): import it from
 * "@/components/ds/DsRoot" in layouts.
 */
export { Icon, ICON_NAMES, type IconName, type IconProps } from "./Icon";
export { Button, IconButton, buttonClass, type ButtonProps, type ButtonVariant, type ButtonSize, type IconButtonProps } from "./Button";
export { BottomDock, type BottomDockProps } from "./BottomDock";
export { AppNav, NavIdentity, NavAction, activeTabIndex, type AppNavProps, type AppNavTab } from "./AppNav";
export { Group, Row, GroupItem, useInList, type GroupProps, type RowProps, type RowTrailing } from "./Group";
export { SectionHeader, DayHeader, type SectionHeaderProps } from "./SectionHeader";
export { Chip, ChipList, Tag } from "./Chip";
export { FactStrip, StatStrip, KeyValueList, type Fact, type Stat } from "./FactStrip";
export { Note, type NoteProps } from "./Note";
export { Disclosure, type DisclosureProps } from "./Disclosure";
export { Sheet, type SheetProps } from "./Sheet";
export { ConfirmDialog, type ConfirmDialogProps } from "./ConfirmDialog";
export { Toasts, showToast, dismissToast, type ToastOptions, type ToastAction } from "./Toasts";
export { TierGlyph, TierBar, TierCounts, TierLegend, countTiers, type TierCountsValue, type TierBarProps } from "./Tier";
export { EmptyState, type EmptyStateProps } from "./EmptyState";
export { NumberedStep, type NumberedStepProps } from "./NumberedStep";
export { SettingsRow, type SettingsRowProps } from "./SettingsRow";
export { OptionList, type Option, type OptionListProps } from "./OptionList";
export { TextSizeControl, TextSizePreview, useTextSizeName, type TextSizeControlProps } from "./TextSizeControl";
export { TextScaleProvider, useTextScale } from "./TextScale";
export { PlayerTopBar, type PlayerTopBarProps } from "./PlayerTopBar";
export { usePresence, useModal, useModalOpen, useIsClient, isModalOpen, focusables, reducedMotion, type ModalOptions } from "./useModal";
export { Avatar, initialOf } from "./Avatar";
export {
  TextField,
  TextArea,
  SelectField,
  Checkbox,
  Switch,
  FieldError,
  RadioCards,
  Segmented,
  Stepper,
  type TextFieldProps,
  type TextAreaProps,
  type SelectFieldProps,
  type CheckboxProps,
  type SwitchProps,
  type RadioCardOption,
} from "./Form";
export { Skeleton, SkeletonFrame, SkeletonRows, ScreenSkeleton, PlayerSkeleton } from "./Skeleton";
export { ThemeSetting, LanguageSetting } from "./Settings";
export { ThemeSync } from "./ThemeSync";
export { dsViewport, dsViewportV2 } from "./viewport";
export { TEXT_SCALES, TEXT_SCALE_NAMES, textScaleIndex } from "@/lib/ui/textScale";
