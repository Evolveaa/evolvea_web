/**
 * Design v2 foundation (design/v2/SPEC.md). Primitives for the screen wave, CSS in styles/ds/v2.css
 * (scoped under `.ev`, every class prefixed `v2-`). Wrap v2 pages in <V2Screen> (container queries + sphere sprite).
 */
export { V2Icon, type V2IconSize } from "./V2Icon";
export { V2Screen } from "./Screen";
export { Sphere, SphereRef, V2Sprite, type SphereProps } from "./Sphere";
export { Card, CardHeader, type CardProps, type CardTone } from "./Card";
export { DisplayTitle, ReadText, Numeral, SectionLabel, SectionHead, type DisplaySize } from "./Type";
export { AreaMark, AreaTag, AreaChip, AreaCount, areaClass, useAreaName } from "./Area";
export { ArtSvg, AreaSpot, StateArt, MethodPictogram, coverMark, STATE_ART_NAMES, METHOD_ART_NAMES, type StateArtName, type MethodArtName } from "./Art";
export { Cover, PrintStack, PrintFrame, ExerciseCard, type CoverProps, type CoverMode, type CoverPicture, type ExerciseCardProps } from "./Cover";
export { FactTiles, type Fact } from "./Facts";
export { AuthorChip, AuthorChips } from "./AuthorChip";
export { TierTiles, TierTally, V2TierGlyph, V2SkippedGlyph, type TierCountsProp } from "./Tier";
export { WeekStrip, type WeekDay } from "./WeekStrip";
export { ConversationMap, GhostMap, type ConversationMapProps, type NodeState } from "./ConversationMap";
export { PositionLine } from "./PositionLine";
export { BrandPanel, type BrandPanelProps } from "./BrandPanel";
export { BrandMark } from "./BrandMark";
export { PrivacyTiles } from "./PrivacyTiles";
export { ChildAvatar, InitialsAvatar, type AvatarSize } from "./Avatars";
export { TextSizeSegmented } from "./TextSizeSegmented";
export { Segmented, type SegmentedOption, type SegmentedProps } from "./Segmented";
export { CodeBoxes } from "./CodeBoxes";
export { AREAS_V2, AREA_KEYS, DOMAIN_KEYS, areaFamily, areaOfConversation, conversationNumber, type AreaKey, type DomainKey, type AreaOrDomain } from "@/lib/v2/areas";
export { avatarVariant, type V2IconName } from "@/lib/v2/art";
