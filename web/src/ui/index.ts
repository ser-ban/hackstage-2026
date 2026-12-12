// The exports of @/ui: the 25 of docs/07-design.md section 4, in stub order, plus monogram(),
// then the additions of the second pass (docs/17-design-v2.md section 9).
export { Button, type ButtonProps } from './Button';
export { Surface, type SurfaceProps } from './Surface';
export { Avatar, monogram, type AvatarProps } from './Avatar';
export { FACE_CELL, FACE_COLS, FACE_COUNT, FACE_ROWS, FACES_ON, faceCell, facesUrl } from './faces';
export { Chip, type ChipProps } from './Chip';
export { Money, type MoneyProps } from './Money';
export { AnchorLabel, type AnchorLabelProps } from './AnchorLabel';
export { StatusPill, type StatusPillProps } from './StatusPill';
export { FitTag, type FitTagProps } from './FitTag';
export { AiMark, type AiMarkProps } from './AiMark';
export { Skeleton, type SkeletonProps } from './Skeleton';
export { Sheet, type SheetProps } from './Sheet';
export { Dialog, type DialogProps } from './Dialog';
export { Tabs, type TabsProps } from './Tabs';
export { Stepper, type StepperProps } from './Stepper';
export { TextArea, type TextAreaProps } from './TextArea';
export { PlatformIcon, type PlatformIconProps } from './PlatformIcon';
export { EvidenceChips, type EvidenceChipsProps } from './EvidenceChips';
export { Quote, type QuoteProps } from './Quote';
export { EmptyState, ErrorState, type EmptyStateProps, type ErrorStateProps } from './States';
export { Banner, type BannerProps } from './Banner';
export { Paper, type PaperProps } from './Paper';
export { FlyIn, type FlyInProps } from './FlyIn';
export { PageShell, type PageShellProps } from './PageShell';
export { toast, type ToastInput } from './toast';

// Second pass.
export { LightCard, type LightCardProps } from './Surface';
export { usePointerLight } from './use-pointer-light';
export { CountUp, useCountUp, type CountUpProps } from './CountUp';
export { Meter, type MeterProps } from './Meter';
export { Sheen, type SheenProps } from './Sheen';
export { Overline, type OverlineProps } from './Overline';
export { Stagger, type StaggerProps } from './Stagger';
export { PhoneFrame, type PhoneFrameProps } from './PhoneFrame';
export { Segmented, type SegmentedProps } from './Segmented';
export { SignTick, type SignTickProps } from './SignTick';
export { AuthorityRing, type AuthorityRingProps } from './AuthorityRing';
export { StepRail, type StepRailProps, type StepRailStep } from './StepRail';
