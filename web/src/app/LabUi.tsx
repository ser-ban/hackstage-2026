import { useState, type ReactNode } from 'react';
import { ArrowRight, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Evidence } from '@shared/contracts';
import {
  AiMark,
  AnchorLabel,
  Avatar,
  Banner,
  Button,
  Chip,
  Dialog,
  EmptyState,
  ErrorState,
  EvidenceChips,
  FitTag,
  Money,
  PageShell,
  Paper,
  PlatformIcon,
  Quote,
  Sheet,
  Skeleton,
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

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section data-block={title} className="flex flex-col gap-4 border-t border-rule-1 py-8">
      <h2 className="m-0 text-h2">{title}</h2>
      {children}
    </section>
  );
}

const row = 'flex flex-wrap items-center gap-4';

/** `/lab/ui`: every primitive of @/ui on one page, for review at 1280 x 720. Fictional data only. */
export function LabUi() {
  const [chip, setChip] = useState(true);
  const [cents, setCents] = useState(350_000);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('mgr_label');
  const [text, setText] = useState('');
  const [sheet, setSheet] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <PageShell area="neutral">
      <h1 className="m-0 text-h1">Primitives</h1>

      <Block title="Button">
        <div className={row}>
          <Button size="lg" iconRight={<ArrowRight size={18} />}>
            Find who fits
          </Button>
          <Button>Send offer</Button>
          <Button size="sm">Small</Button>
          <Button variant="ghost" iconLeft={<Send size={18} />}>
            Counter
          </Button>
          <Button variant="quiet">Cancel</Button>
          <Button variant="danger">Decline</Button>
          <Button disabled>Disabled</Button>
          <Button
            loading={busy}
            onClick={() => {
              setBusy(true);
              setTimeout(() => setBusy(false), 2500);
            }}
          >
            Sending
          </Button>
          <Button asChild variant="ghost">
            <Link to="/">A link</Link>
          </Button>
        </div>
      </Block>

      <Block title="Surface">
        <div className="grid gap-6 md:grid-cols-4">
          <Surface level={1}>Level 1</Surface>
          <Surface level={2}>Level 2</Surface>
          <Surface level={3}>Level 3</Surface>
          <Surface level={2} interactive selected={chip} onClick={() => setChip((v) => !v)} tabIndex={0} role="button">
            Interactive, {chip ? 'selected' : 'not selected'}
          </Surface>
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
          <FitTag level="strong" />
          <FitTag level="partial" />
          <FitTag level="loose" />
        </div>
        <p className="m-0 max-w-narrow text-body-lg text-fg-2">
          <AiMark>Films early gym sessions for students, the audience this launch is aimed at.</AiMark>
        </p>
        <EvidenceChips evidence={EVIDENCE} />
        <p
          data-clamp=""
          className="m-0 w-[264px] text-body-lg text-fg-2"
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
      </Block>

      <Block title="Money, AnchorLabel">
        <div className="flex flex-wrap items-end gap-8">
          <Money cents={cents} size="xl" tone="gold" />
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
      </Block>

      <Block title="Stepper">
        <div className="flex flex-wrap items-start gap-12">
          <Stepper label="Price" value={cents} onChange={setCents} anchorCents={400_000} />
          <Stepper label="Quantity" unit="count" value={qty} onChange={setQty} />
          <Stepper label="Price, disabled" value={150_000} onChange={() => undefined} disabled />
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

      <Block title="Skeleton">
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton lines={3} />
          <Skeleton shape="block" height={96} />
          <div className={row}>
            <Skeleton shape="circle" width={56} />
            <Skeleton width={160} />
          </div>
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
              <Money cents={cents} size="lg" tone="gold" />
              <Button onClick={() => setSheet(false)}>Send offer</Button>
            </div>
          }
        >
          <div className="flex flex-col gap-6">
            <Stepper label="Price" value={cents} onChange={setCents} anchorCents={400_000} />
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
            <div className="flex justify-end gap-3">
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

      <Block title="Tabs, TextArea, Quote">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'mgr_label', label: 'Velar Music', count: 4 },
            { value: 'mgr_agency', label: 'Agency', count: 3 },
            { value: 'independent', label: 'Independent', count: 2 },
          ]}
        />
        <div className="grid gap-8 md:grid-cols-2">
          <TextArea label="Your brief" value={text} onChange={setText} maxLength={2000} placeholder="What are you launching, for whom, with what budget?" />
          <Quote attribution="ZMEU Energy">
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
        <div className="grid gap-6 md:grid-cols-2">
          <Surface>
            <EmptyState title="No offers yet." body="Offers sent to this roster appear here." />
          </Surface>
          <Surface>
            <ErrorState body="Check the connection and try again." onRetry={() => toast({ title: 'Retried.' })} />
          </Surface>
        </div>
      </Block>

      <Block title="Avatar, PlatformIcon">
        <div className={row}>
          <Avatar id="tiktok:tavo" name="TAVO" size="xs" />
          <Avatar id="tiktok:ada.solc" name="Ada Solc" size="sm" />
          <Avatar id="instagram:veda.lorin" name="Veda Lorin" />
          <Avatar id="tiktok:radu" name="Radu Pe Bară" size="lg" ring="example" />
          <Avatar id="youtube:blocul7" name="Blocul 7" size="xl" ring="match" />
          <PlatformIcon platform="instagram" withLabel />
          <PlatformIcon platform="tiktok" withLabel />
          <PlatformIcon platform="youtube" withLabel />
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
