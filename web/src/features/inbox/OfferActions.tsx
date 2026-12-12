import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import type { Offer, OfferActionRequest } from '@shared/contracts';
import { allowedActions } from '@shared/offer-machine';
import { ContentEntry } from '@/app';
import { cn, useOfferAction } from '@/lib';
import { Button, Dialog, ErrorState, SignTick, Stepper, TextArea } from '@/ui';
import { declinedBy } from './breakdown';
import { copy } from './copy';

export interface OfferActionsProps {
  offer: Offer;
  /** The counter being typed, in cents; null while the counter field is closed. */
  draftCents: number | null;
  /** Opens the field with a prefilled amount, moves it, or closes it with null. */
  onDraftChange: (cents: number | null) => void;
  /** The counter field's prefill: the suggested counter, or the current price. */
  counterPrefillCents: number;
  /** The offer was accepted while the viewer watched: a gold band crosses the bar once. */
  signed?: boolean;
  /** The bar's own frame (the hairline above it, its fill); not rendered when there is nothing to show. */
  className?: string;
}

type Decision = Pick<OfferActionRequest, 'type' | 'priceCents' | 'note'>;

const NOTE_MAX = 280;

/**
 * The bar at the foot of the offer: Accept, Counter and Decline for the manager. Which buttons
 * exist comes from the shared state machine; once none is allowed, the status line takes their
 * place. "Counter" turns the bar into a tray with the amount and an optional note.
 */
export function OfferActions({ offer, draftCents, onDraftChange, counterPrefillCents, signed = false, className }: OfferActionsProps) {
  const action = useOfferAction();
  const [confirmDecline, setConfirmDecline] = useState(false);
  const [last, setLast] = useState<Decision | null>(null);
  // The optional note that goes with a counter or a decline; one field is open at a time.
  const [note, setNote] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);

  const allowed = allowedActions(offer, 'manager');
  const pending = action.isPending ? action.variables?.type : null;
  const counterOpen = draftCents !== null && allowed.includes('counter');

  // Keyboard focus follows the counter field: to "Send counter" when it opens (to the amount when
  // that button is still disabled), back to "Counter" when it is cancelled.
  const formRef = useRef<HTMLFormElement>(null);
  const counterButtonRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (counterOpen && !wasOpen.current) {
      const send = formRef.current?.querySelector<HTMLButtonElement>('button[type="submit"]:not(:disabled)');
      const amount = formRef.current?.querySelector<HTMLInputElement>('[role="spinbutton"]');
      if (send) send.focus();
      else if (amount) {
        amount.focus();
        // After the field has redrawn its value for typing, so the first digit replaces it.
        requestAnimationFrame(() => amount.select());
      }
    } else if (!counterOpen && wasOpen.current) {
      counterButtonRef.current?.focus();
    }
    wasOpen.current = counterOpen;
  }, [counterOpen]);

  // "Add a note" moves focus into the field it reveals.
  useEffect(() => {
    if (noteOpen) noteRef.current?.focus();
  }, [noteOpen]);

  const clearNote = () => {
    setNote('');
    setNoteOpen(false);
  };

  const run = (decision: Decision) => {
    setLast(decision);
    action.mutate(
      { offerId: offer.id, actor: 'manager', ...decision },
      {
        onSuccess: () => {
          onDraftChange(null);
          setConfirmDecline(false);
          clearNote();
        },
      },
    );
  };
  /** The note as it is sent: trimmed, and left out when empty. */
  const noteToSend = () => note.trim() || undefined;

  // A refused action (409) means the offer moved on; the poll shows its new state and buttons.
  const failed = action.isError && action.error.status !== 409 && last !== null && allowed.length > 0;

  if (allowed.length === 0) {
    const line =
      offer.status === 'declined'
        ? declinedBy(offer) === 'brand'
          ? copy.statusLine.declinedByBrand
          : copy.statusLine.declined
        : offer.status === 'countered' || offer.status === 'accepted'
          ? copy.statusLine[offer.status]
          : null;
    if (line === null) return null;
    return (
      <div className={cn('relative flex min-h-[56px] flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3', className)}>
        {signed ? <span aria-hidden="true" className="sign" /> : null}
        <span
          aria-hidden="true"
          className={cn(
            'pop inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
            offer.status === 'accepted'
              ? 'bg-state-ok-wash text-state-ok shadow-[inset_0_0_0_1px_var(--state-ok-rule)]'
              : offer.status === 'declined'
                ? 'bg-state-no-wash text-state-no shadow-[inset_0_0_0_1px_var(--state-no-rule)]'
                : 'bg-tint-2 text-fg-2 shadow-[inset_0_0_0_1px_var(--rule-2)]',
          )}
        >
          {offer.status === 'accepted' ? (
            <SignTick size={14} />
          ) : offer.status === 'declined' ? (
            <X size={13} strokeWidth={2.2} />
          ) : (
            <ArrowLeftRight size={12} strokeWidth={2.2} />
          )}
        </span>
        <p role="status" className="rise m-0 min-w-[12rem] flex-1 text-body text-fg-1">
          {line}
        </p>
        {/* The next step rises in once the offer is accepted; after the sweep when that happened on screen. */}
        <ContentEntry offerId={offer.id} viewer="manager" className={cn('rise', signed && '![animation-delay:520ms]')} />
      </div>
    );
  }

  const sendCounter = () => {
    if (draftCents === null || draftCents === offer.currentPriceCents || action.isPending) return;
    run({ type: 'counter', priceCents: draftCents, note: noteToSend() });
  };
  const submitCounter = (e: FormEvent) => {
    e.preventDefault();
    sendCounter();
  };

  return (
    <div className={cn('flex flex-col', className)}>
      {failed ? (
        <div className="px-5 pt-3">
          <ErrorState compact title={copy.actionFailed} onRetry={() => last && run(last)} />
        </div>
      ) : null}

      {counterOpen ? (
        // The bar grows into a tray: the amount and, when asked for, the note beside it; the buttons below.
        <form ref={formRef} onSubmit={submitCounter} className="rise flex flex-col gap-3 px-5 pb-3 pt-3.5">
          <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
            <div className="flex flex-col gap-1.5">
              <span aria-hidden="true" className="text-micro text-fg-3">
                {copy.actions.counterLabel}
              </span>
              <Stepper value={draftCents} onChange={onDraftChange} label={copy.actions.counterLabel} disabled={action.isPending} />
            </div>
            {noteOpen ? (
              <TextArea
                ref={noteRef}
                value={note}
                onChange={setNote}
                label={copy.actions.noteLabel}
                maxLength={NOTE_MAX}
                rows={1}
                onSubmit={sendCounter}
                disabled={action.isPending}
                className="rise min-w-[220px] flex-1 [&>label]:text-micro"
              />
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" loading={pending === 'counter'} disabled={draftCents === offer.currentPriceCents || action.isPending}>
              {copy.actions.sendCounter}
            </Button>
            <Button
              type="button"
              variant="quiet"
              disabled={action.isPending}
              onClick={() => {
                clearNote();
                onDraftChange(null);
              }}
            >
              {copy.actions.cancelCounter}
            </Button>
            {noteOpen ? null : (
              <Button type="button" variant="quiet" disabled={action.isPending} onClick={() => setNoteOpen(true)}>
                {copy.actions.addNote}
              </Button>
            )}
          </div>
        </form>
      ) : (
        <div className="flex min-h-[56px] flex-wrap items-center gap-2 px-5 py-3">
          {allowed.includes('accept') ? (
            <Button loading={pending === 'accept'} disabled={action.isPending} onClick={() => run({ type: 'accept' })}>
              {copy.actions.accept}
            </Button>
          ) : null}
          {allowed.includes('counter') ? (
            <Button ref={counterButtonRef} variant="ghost" disabled={action.isPending} onClick={() => onDraftChange(counterPrefillCents)}>
              {copy.actions.counter}
            </Button>
          ) : null}
          {allowed.includes('decline') ? (
            <Button variant="danger" disabled={action.isPending} onClick={() => setConfirmDecline(true)} className="ml-auto">
              {copy.actions.decline}
            </Button>
          ) : null}
        </div>
      )}

      <Dialog
        open={confirmDecline}
        onOpenChange={(open) => {
          if (action.isPending) return;
          setConfirmDecline(open);
          if (!open) clearNote();
        }}
        title={copy.declineDialog.title}
        description={copy.declineDialog.body}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="ghost"
              disabled={action.isPending}
              onClick={() => {
                setConfirmDecline(false);
                clearNote();
              }}
            >
              {copy.declineDialog.keep}
            </Button>
            <Button variant="danger" loading={pending === 'decline'} onClick={() => run({ type: 'decline', note: noteToSend() })}>
              {copy.declineDialog.confirm}
            </Button>
          </div>
        }
      >
        <TextArea value={note} onChange={setNote} label={copy.actions.noteLabel} maxLength={NOTE_MAX} rows={2} disabled={action.isPending} />
      </Dialog>
    </div>
  );
}
