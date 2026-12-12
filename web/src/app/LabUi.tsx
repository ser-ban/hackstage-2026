import { useState, type ReactNode } from 'react';
import { ArrowRight, Inbox, LayoutGrid, List, Play, RotateCcw, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Evidence } from '@shared/contracts';
import {
  AiMark,
  AnchorLabel,
  Avatar,
  Banner,
  Button,
  Chip,
  CountUp,
  Dialog,
  EmptyState,
  ErrorState,
  EvidenceChips,
  FitTag,
  LightCard,
  Meter,
  Money,
  Overline,
  PageShell,
  Paper,
  PhoneFrame,
  PlatformIcon,
  Quote,
  Segmented,
  Sheen,
  Sheet,
  SignTick,
  Skeleton,
  Stagger,
  StatusPill,
  Stepper,
  Surface,
  Tabs,
  TextArea,
  toast,
} from '@/ui';

const STATUSES = ['sent', 'viewed', 'countered', 'accepted', 'declined'] as const;
const EVIDENCE: Evidence[] = [
  { kind: 'caption', label: '6 dimineața, sala goală, cel mai bun antrenament' },
  { kind: 'city', label: 'Cluj' },
  { kind: 'engagement', label: '4.1% engagement' },
];
const ROWS = [
  { id: 'tiktok:tavo', name: 'TAVO', line: '1 TikTok video', cents: 400_000, status: 'accepted' },
  { id: 'tiktok:ada.solc', name: 'Ada Solc', line: '1 TikTok video', cents: 150_000, status: 'countered' },
  { id: 'instagram:veda.lorin', name: 'Veda Lorin', line: '1 Instagram reel', cents: 280_000, status: 'viewed' },
] as const;

function Block({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section data-block={title} className="flex flex-col gap-4 py-7">
      <header className="flex items-baseline gap-3">
        <h2 className="m-0 shrink-0 text-h2">{title}</h2>
        {note ? <p className="m-0 min-w-0 truncate text-label text-fg-3">{note}</p> : null}
        <span aria-hidden="true" className="rule-fade-right min-w-8 flex-1 self-center" />
      </header>
      {children}
    </section>
  );
}

/** A caption under one sample. */
function Cap({ children }: { children: ReactNode }) {
  return <span className="text-[12px] font-[480] leading-4 text-fg-3">{children}</span>;
}

const row = 'flex flex-wrap items-center gap-3';

/** `/lab/ui`: every primitive of @/ui on one page, in its states, for review at 1440 x 900 and 1150 x 720. Fictional data only. */
export function LabUi() {
  const [chip, setChip] = useState(true);
  const [cents, setCents] = useState(350_000);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('mgr_label');
  const [view, setView] = useState<'list' | 'grid' | 'inbox'>('list');
  const [lang, setLang] = useState<'ro' | 'en'>('ro');
  const [text, setText] = useState('');
  const [sheet, setSheet] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState(280_000);
  const [run, setRun] = useState(0);
  const [flash, setFlash] = useState(0);
  const [signed, setSigned] = useState(0);

  return (
    <PageShell area="neutral">
      <header className="flex flex-col gap-1 pb-2">
        <Overline>Lab</Overline>
        <h1 className="m-0 text-h1">Primitives</h1>
      </header>

      <Block title="Type" note="The scale of docs/17-design-v2.md section 2">
        <div className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <p className="m-0 text-display">Display 112%</p>
            <p className="m-0 text-h1">Page title, h1 at 24 px</p>
            <p className="m-0 text-h2">Section title, h2 at 16 px</p>
            <p className="m-0 text-h3">Card and row title, h3 at 14 px</p>
            <p className="m-0 text-body-lg text-fg-2">Body large, 16 px: the brief as written and the reasons.</p>
            <p className="m-0 text-body text-fg-2">Body, 14 px: the default text of the tool.</p>
            <p className="m-0 text-label text-fg-3">Label, 13 px: metadata, helper lines, table cells.</p>
            <Overline>Micro, 11 px: overlines and column heads</Overline>
          </div>
          <div className="flex flex-col gap-3">
            <p className="m-0 text-figure-xl text-fg-1">€12,480 figure-xl</p>
            <p className="m-0 text-figure-lg text-fg-1">€3,500 figure-lg</p>
            <p className="m-0 text-figure-md text-fg-1">€1,500 figure-md</p>
            <p className="m-0 text-figure-sm text-fg-1">€82.50 figure-sm</p>
            <p className="m-0 text-figure-lg text-fg-2">0123456789</p>
            <div className="flex flex-col gap-1 pt-1">
              <span className="text-[22px] font-[600] leading-7" style={{ fontStretch: '87%' }}>
                Width 87%: Hamburgefonstiv
              </span>
              <span className="text-[22px] font-[600] leading-7" style={{ fontStretch: '100%' }}>
                Width 100%: Hamburgefonstiv
              </span>
              <span className="text-[22px] font-[600] leading-7" style={{ fontStretch: '112%' }}>
                Width 112%: Hamburgefonstiv
              </span>
            </div>
          </div>
        </div>
      </Block>

      <Block title="Button" note="28, 32 and 38 px; ink, ghost, quiet, danger; tool and pill">
        <div className={row}>
          <Button size="lg" iconRight={<ArrowRight />}>
            Find who fits
          </Button>
          <Button>Send offer</Button>
          <Button size="sm">Small</Button>
          <Button variant="ghost" iconLeft={<Send />}>
            Counter
          </Button>
          <Button variant="ghost" size="sm">
            Small ghost
          </Button>
          <Button variant="quiet">Cancel</Button>
          <Button variant="danger">Decline</Button>
          <Button disabled>Disabled</Button>
          <Button variant="ghost" disabled>
            Disabled
          </Button>
          <Button
            loading={busy}
            onClick={() => {
              setBusy(true);
              setTimeout(() => setBusy(false), 2500);
            }}
          >
            Sending
          </Button>
          <Button asChild variant="ghost" iconRight={<ArrowRight />}>
            <Link to="/">A link</Link>
          </Button>
        </div>
        <div className={row}>
          <Button size="lg" shape="pill" iconRight={<ArrowRight />}>
            Find who fits
          </Button>
          <Button shape="pill" variant="ghost">
            Stage ghost
          </Button>
          <Cap>Pills are for stage pages only.</Cap>
        </div>
      </Block>

      <Block title="Surface, LightCard" note="Three elevations; pointer light on clickable cards">
        <div className="grid gap-3 md:grid-cols-4">
          <Surface level={1}>
            <Overline>Level 1</Overline>
            <p className="m-0 mt-1 text-label text-fg-2">A flush panel on the page.</p>
          </Surface>
          <Surface level={2}>
            <Overline>Level 2</Overline>
            <p className="m-0 mt-1 text-label text-fg-2">A card on a panel or on the page.</p>
          </Surface>
          <Surface level={3}>
            <Overline>Level 3</Overline>
            <p className="m-0 mt-1 text-label text-fg-2">Sheet, dialog, toast.</p>
          </Surface>
          <Surface level={2} interactive selected={chip} onClick={() => setChip((v) => !v)} tabIndex={0} role="button">
            <Overline>Interactive</Overline>
            <p className="m-0 mt-1 text-label text-fg-2">{chip ? 'Selected' : 'Not selected'}</p>
          </Surface>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {ROWS.map((r) => (
            <LightCard key={r.id} data-lightcard="" tabIndex={0} role="button" className="group flex items-center gap-3">
              <Avatar id={r.id} name={r.name} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-h3">{r.name}</span>
                <span className="block truncate text-label text-fg-3">{r.line}</span>
              </span>
              <ArrowRight aria-hidden="true" size={14} className="nudge text-fg-3" />
            </LightCard>
          ))}
        </div>
      </Block>

      <Block title="Chip, FitTag, AiMark, EvidenceChips">
        <div className={row}>
          <Chip>fitness</Chip>
          <Chip tone="match">TikTok first</Chip>
          <Chip tone="evidence">“sala goală”</Chip>
          <Chip size="lg">Bucharest</Chip>
          <Chip size="lg" tone="match">
            18-24
          </Chip>
          <Chip selected={chip} onClick={() => setChip((v) => !v)}>
            Toggle
          </Chip>
          <Chip onClick={() => toast({ title: 'Chosen.' })}>A choice</Chip>
          <FitTag level="strong" />
          <FitTag level="partial" />
          <FitTag level="loose" />
        </div>
        <p className="m-0 max-w-narrow text-body-lg text-fg-2">
          <AiMark>Films early gym sessions for students, the audience this launch is aimed at.</AiMark>
        </p>
        <EvidenceChips evidence={EVIDENCE} />
        <div className="flex flex-wrap items-start gap-8">
          <p
            data-clamp=""
            className="m-0 w-[264px] text-body text-fg-2"
            style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
          >
            <AiMark>
              Films early gym sessions for students, the audience this launch is aimed at, and posts from Cluj every week of the
              festival season with a steady, engaged following.
            </AiMark>
          </p>
          <div className="w-[264px]">
            <EvidenceChips evidence={EVIDENCE} max={2} />
          </div>
        </div>
      </Block>

      <Block title="Money, AnchorLabel, CountUp" note="Proportional lining figures; a changed amount can count">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <Money cents={cents} size="xl" tone="gold" countUp />
          <Money cents={cents} size="lg" />
          <Money cents={150_000} size="md" />
          <Money cents={8_250} size="sm" />
          <Money cents={9_000} negative />
          <Money cents={350_000} strike />
          <Money cents={400_000} tone="muted" />
          <span className="inline-flex items-baseline gap-2">
            <AnchorLabel kind="rate_card" />
            <Money cents={400_000} />
          </span>
          <span className="inline-flex flex-col">
            <Money cents={150_000} />
            <AnchorLabel kind="estimate" short />
          </span>
        </div>
        <AnchorLabel kind="estimate" />
        <div className={row}>
          <span key={run} className="inline-flex items-baseline gap-1.5 text-label text-fg-3">
            <CountUp value={2_940} from={0} className="text-figure-lg text-fg-1" />
            profiles
          </span>
          <span key={`m${run}`} className="inline-flex items-baseline gap-1.5 text-label text-fg-3">
            <Money cents={cents} size="lg" countUp countFrom={0} />
            counted from zero
          </span>
          <Button variant="ghost" size="sm" iconLeft={<RotateCcw />} onClick={() => setRun((n) => n + 1)}>
            Count again
          </Button>
          <Cap>The gold amount above counts when the stepper below moves.</Cap>
        </div>
      </Block>

      <Block title="Stepper, Meter" note="A budget in use is a gold meter with counted amounts">
        <div className="flex flex-wrap items-start gap-x-12 gap-y-6">
          <Stepper label="Price" value={cents} onChange={setCents} anchorCents={400_000} />
          <Stepper label="Quantity" unit="count" value={qty} onChange={setQty} />
          <Stepper label="Price, disabled" value={150_000} onChange={() => undefined} disabled />
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <Surface level={1} className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <Overline>Budget in offers</Overline>
              <span className="inline-flex items-baseline gap-1 text-label text-fg-3">
                <Money cents={used} size="md" countUp />
                of
                <Money cents={400_000} size="sm" tone="muted" />
              </span>
            </div>
            <Meter label="Budget in offers" value={used} max={400_000} tone="money" size="md" />
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setUsed((v) => Math.max(0, v - 70_000))}>
                Remove one
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setUsed((v) => Math.min(400_000, v + 70_000))}>
                Add one
              </Button>
            </div>
          </Surface>
          <Surface level={1} className="flex flex-col gap-3">
            <Overline>Fit</Overline>
            <div className="flex items-center gap-3">
              <FitTag level="strong" />
              <Meter label="Fit" value={0.86} tone="match" />
            </div>
            <div className="flex items-center gap-3">
              <FitTag level="partial" />
              <Meter label="Fit" value={0.55} />
            </div>
          </Surface>
          <Surface level={1} className="flex flex-col gap-3">
            <Overline>Neutral, small</Overline>
            <Meter label="Progress" value={3} max={8} />
            <Meter label="Progress" value={8} max={8} />
          </Surface>
        </div>
      </Block>

      <Block title="StatusPill">
        {(['brand', 'manager'] as const).map((viewer) => (
          <div key={viewer} className={row}>
            {STATUSES.map((s) => (
              <StatusPill
                key={s}
                status={s}
                viewer={viewer}
                awaiting={s === 'accepted' || s === 'declined' ? null : s === 'countered' ? 'brand' : 'manager'}
              />
            ))}
          </div>
        ))}
        <div className={row}>
          <StatusPill status="sent" awaiting="manager" viewer="manager" live />
          <StatusPill status="countered" awaiting="brand" viewer="brand" live />
          {STATUSES.map((s) => (
            <StatusPill key={s} status={s} viewer="manager" awaiting={null} size="sm" />
          ))}
        </div>
      </Block>

      <Block title="Rows, row-in, sign" note="Rows in one panel with hairlines; a row that changed says so once">
        <Surface level={1} padding="none" className="overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-6 border-b border-rule-1 px-4 py-2">
            <Overline as="span">Profile</Overline>
            <Overline as="span" className="text-right">
              Amount
            </Overline>
            <Overline as="span" className="w-[92px]">
              Status
            </Overline>
          </div>
          <Stagger key={run} className="divide-y divide-rule-1">
            {ROWS.map((r, i) => (
              <div
                key={`${r.id}-${i === 1 ? flash : 0}-${i === 0 ? signed : 0}`}
                className={`relative grid min-h-[56px] grid-cols-[1fr_auto_auto] items-center gap-x-6 px-4 py-3 ${i === 1 && flash > 0 ? 'row-in' : ''}`}
              >
                {i === 0 && signed > 0 ? <span aria-hidden="true" className="sign" /> : null}
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar id={r.id} name={r.name} size="sm" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 truncate text-h3">
                      {r.name}
                      {i === 0 && signed > 0 ? <SignTick className="text-state-ok" /> : null}
                    </span>
                    <span className="block truncate text-label text-fg-3">{r.line}</span>
                  </span>
                </span>
                <Money cents={r.cents} className="text-right" />
                <span className="w-[92px]">
                  <StatusPill status={r.status} awaiting={null} viewer="brand" size="sm" />
                </span>
              </div>
            ))}
          </Stagger>
        </Surface>
        <div className={row}>
          <Button variant="ghost" size="sm" iconLeft={<Play />} onClick={() => setRun((n) => n + 1)}>
            Settle the rows
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setFlash((n) => n + 1)}>
            Change the second row
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setSigned((n) => n + 1)}>
            Accept the first row
          </Button>
        </div>
      </Block>

      <Block title="Skeleton, Sheen" note="Work in progress shimmers; nothing else loops">
        <div className="grid items-center gap-6 md:grid-cols-3">
          <Skeleton lines={3} />
          <Skeleton shape="block" height={88} />
          <div className="flex items-center gap-3">
            <Skeleton shape="circle" width={40} />
            <Skeleton width={160} />
          </div>
        </div>
        <div className={row}>
          <Sheen className="text-body-lg">Reading the brief</Sheen>
          <Sheen className="text-label">Comparing 40 candidates with the brief</Sheen>
        </div>
      </Block>

      <Block title="Sheet, Dialog, toast">
        <div className={row}>
          <Button variant="ghost" onClick={() => setSheet(true)}>
            Open sheet
          </Button>
          <Button variant="ghost" onClick={() => setDialog(true)}>
            Open dialog
          </Button>
          <Button variant="ghost" onClick={() => setPreview(true)}>
            Preview document
          </Button>
          <Button variant="ghost" onClick={() => toast({ title: 'Saved.' })}>
            Toast
          </Button>
          <Button variant="ghost" onClick={() => toast({ title: 'Velar Music countered.', body: 'Open the offer to answer.', tone: 'live' })}>
            Live toast
          </Button>
          <Button variant="ghost" onClick={() => toast({ title: 'The offer was not sent.', tone: 'error' })}>
            Error toast
          </Button>
        </div>
        <Sheet
          open={sheet}
          onOpenChange={setSheet}
          title="Offer to Ada Solc"
          description="One TikTok video."
          footer={
            <div className="flex items-center justify-between gap-4">
              <Money cents={cents} size="lg" tone="gold" countUp />
              <Button onClick={() => setSheet(false)}>Send offer</Button>
            </div>
          }
        >
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <Overline>Price</Overline>
              <Stepper label="Price" value={cents} onChange={setCents} anchorCents={400_000} />
            </div>
            <TextArea label="Message" value={text} onChange={setText} maxLength={500} placeholder="A line for the manager." />
            <Skeleton lines={12} />
          </div>
        </Sheet>
        <Dialog
          open={dialog}
          onOpenChange={setDialog}
          title="Decline this offer?"
          description="The brand sees your answer at once."
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="quiet" onClick={() => setDialog(false)}>
                Keep it
              </Button>
              <Button variant="danger" onClick={() => setDialog(false)}>
                Decline
              </Button>
            </div>
          }
        >
          <TextArea label="Note" value={text} onChange={setText} maxLength={280} rows={2} />
        </Dialog>
        <Dialog open={preview} onOpenChange={setPreview} title="Contract preview" size="md">
          <Paper title="Contract de prestări servicii (model)" watermark="MODEL" meta={<span>No. LM-2026-0001</span>}>
            <p className="m-0">Deliverable: 1 TikTok video.</p>
            <p className="m-0 mt-4 flex items-baseline justify-between border-t-2 border-doc-money pt-3">
              <span>Fee</span>
              <Money cents={400_000} tone="gold" size="lg" />
            </p>
          </Paper>
        </Dialog>
      </Block>

      <Block title="Tabs, Segmented" note="One indicator slides between the options">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'mgr_label', label: 'Velar Music', count: 4 },
            { value: 'mgr_agency', label: 'Agency', count: 3 },
            { value: 'independent', label: 'Independent', count: 2 },
          ]}
        />
        <div className={row}>
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            items={[
              { value: 'list', label: 'List', icon: <List /> },
              { value: 'grid', label: 'Grid', icon: <LayoutGrid /> },
              { value: 'inbox', label: 'Inbox', icon: <Inbox /> },
            ]}
          />
          <Segmented
            label="Language"
            size="md"
            value={lang}
            onChange={setLang}
            items={[
              { value: 'ro', label: 'RO' },
              { value: 'en', label: 'EN' },
            ]}
          />
        </div>
      </Block>

      <Block title="TextArea, field, Quote" note="Focus is a violet ring with a halo">
        <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          <TextArea
            label="Your brief"
            size="lg"
            value={text}
            onChange={setText}
            maxLength={2000}
            placeholder="What are you launching, for whom, with what budget?"
          />
          <div className="flex flex-col gap-5">
            <TextArea label="Note" value={text} onChange={setText} rows={2} placeholder="A line for the manager." />
            <label className="flex flex-col gap-1.5">
              <span className="text-label text-fg-3">Campaign name</span>
              <input className="field" placeholder="Summer launch" />
            </label>
          </div>
          <Surface level={2} padding="none" className="md:col-span-2">
            <div className="px-4 pt-3.5">
              <TextArea
                label="Your brief"
                hideLabel
                hideCounter
                bare
                size="lg"
                rows={3}
                value={text}
                onChange={setText}
                maxLength={2000}
                placeholder="The same field, bare, inside a composer panel that draws the fill and the ring."
              />
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-rule-1 px-3 py-2.5">
              <span className="figure pl-1 text-[12px] leading-4 text-fg-3">{text.length} / 2000</span>
              <Button iconRight={<ArrowRight />}>Find who fits</Button>
            </div>
          </Surface>
          <Quote attribution="ZMEU Energy" className="md:col-span-2">
            We are launching a sugar-free energy drink before the festival season. Audience 18-24, TikTok first.
          </Quote>
        </div>
      </Block>

      <Block title="Banner, EmptyState, ErrorState">
        <Banner tone="info">Showing a saved result for this brief.</Banner>
        <Banner
          tone="warn"
          action={
            <Button variant="ghost" size="sm" onClick={() => toast({ title: 'Retried.' })}>
              Retry
            </Button>
          }
        >
          Thin coverage for this brief. Showing the closest matches.
        </Banner>
        <ErrorState compact title="The list could not be refreshed." onRetry={() => toast({ title: 'Retried.' })} />
        <div className="grid gap-3 md:grid-cols-2">
          <Surface>
            <EmptyState icon={<Inbox />} title="No offers yet." body="Offers sent to this roster appear here." />
          </Surface>
          <Surface>
            <ErrorState body="Check the connection and try again." onRetry={() => toast({ title: 'Retried.' })} />
          </Surface>
        </div>
      </Block>

      <Block title="Avatar, PlatformIcon, PhoneFrame">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
          <div className={row}>
            <Avatar id="tiktok:tavo" name="TAVO" size="xs" />
            <Avatar id="tiktok:ada.solc" name="Ada Solc" size="sm" />
            <Avatar id="instagram:veda.lorin" name="Veda Lorin" />
            <Avatar id="tiktok:radu" name="Radu Pe Bară" size="lg" ring="example" />
            <Avatar id="youtube:blocul7" name="Blocul 7" size="xl" ring="match" />
          </div>
          <div className={`${row} text-label text-fg-2`}>
            <PlatformIcon platform="instagram" size={16} withLabel />
            <PlatformIcon platform="tiktok" size={16} withLabel />
            <PlatformIcon platform="youtube" size={16} withLabel />
          </div>
          <PhoneFrame width={150} caption="Preview, 9:16">
            <div className="flex h-full w-full flex-col justify-end bg-gradient-to-b from-surface-3 to-surface-1 p-3">
              <Skeleton lines={2} />
            </div>
          </PhoneFrame>
        </div>
      </Block>

      <Block title="Texture" note="Grain and the two lights sit behind every page; these are the pieces">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative h-28 overflow-hidden rounded-md shadow-lift-1">
            <div className="tex-dots" style={{ zIndex: 0 }} />
            <span className="absolute bottom-2 left-3">
              <Cap>tex-dots</Cap>
            </span>
          </div>
          <div className="flex h-28 flex-col justify-center gap-4 rounded-md px-4 shadow-lift-1">
            <div className="rule-fade" />
            <div className="rule-fade-right" />
            <Cap>rule-fade, rule-fade-right</Cap>
          </div>
          <div className="flex h-28 flex-col justify-center gap-2 rounded-md px-4 shadow-lift-1">
            <Overline rule>Terms</Overline>
            <Overline trailing={<Chip>3</Chip>}>Offers</Overline>
            <Cap>Overline, with a rule or a trailing item</Cap>
          </div>
        </div>
      </Block>

      <Block title="Paper">
        <Paper title="Factură (model)" meta={<span>LM-2026-0001</span>}>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-doc-band text-left text-label">
                <th className="p-2">Line</th>
                <th className="p-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-doc-rule">
                <td className="p-2">TAVO, 1 TikTok video</td>
                <td className="p-2 text-right">
                  <Money cents={400_000} size="sm" />
                </td>
              </tr>
              <tr>
                <td className="border-t-2 border-doc-money p-2 text-doc-money">Total + VAT where applicable</td>
                <td className="border-t-2 border-doc-money p-2 text-right">
                  <Money cents={605_000} tone="gold" size="lg" />
                </td>
              </tr>
            </tbody>
          </table>
        </Paper>
      </Block>
    </PageShell>
  );
}
