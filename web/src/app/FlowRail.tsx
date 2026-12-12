import { StepRail } from '@/ui';
import { brandSteps, flowCopy, managerSteps, type BrandFlow, type ManagerFlow } from './flow-steps';

/** The brand's steps, from what the page has loaded: Brief, Match, Offer, Preview, Booked. */
export function BrandRail(props: BrandFlow) {
  return <StepRail label={flowCopy.brand.rail} steps={brandSteps(props)} />;
}

/** The manager's steps: Inbox, Decide, Content, Share. */
export function ManagerRail(props: ManagerFlow) {
  return <StepRail label={flowCopy.manager.rail} steps={managerSteps(props)} />;
}
