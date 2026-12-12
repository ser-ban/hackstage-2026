// Every data shape of docs/04-contracts.md as a zod schema plus its inferred type.
// Field names are exactly those of the document. Each type `X` has a schema `XSchema`.
import { z } from "zod";
import {
  DELIVERABLE_TYPES,
  LANES,
  MANAGER_IDS,
  NICHES,
  PLATFORMS,
  QTY_MAX,
  QTY_MIN,
  TIERS,
} from "./constants";

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------

const cents = z.number().int();
const centsNonNeg = z.number().int().nonnegative();
const count = z.number().int().nonnegative();
const isoDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, "ISO 8601 UTC with milliseconds");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD");
const offerId = z.string().regex(/^off_[A-Za-z0-9_-]{1,24}$/, "off_ + 1 to 24 of [A-Za-z0-9_-]");
const campaignId = z.string().regex(/^cmp_[A-Za-z0-9_-]{1,24}$/, "cmp_ + 1 to 24 of [A-Za-z0-9_-]");
const nicheSlug = z.enum(NICHES);
const managerId = z.enum(MANAGER_IDS);
const langSchema = z.enum(["ro", "en"]);
const sourceSchema = z.enum(["ai", "fallback"]);
const providerSchema = z.enum(["openai", "anthropic"]);
const reasonSourceSchema = z.enum(["ai", "template"]);

export const PlatformSchema = z.enum(PLATFORMS);
export type Platform = z.infer<typeof PlatformSchema>;

export const LaneSchema = z.enum(LANES);
export type Lane = z.infer<typeof LaneSchema>;

export const TierSchema = z.enum(TIERS);
export type Tier = z.infer<typeof TierSchema>;

export const ActorSchema = z.enum(["brand", "manager"]);
export type Actor = z.infer<typeof ActorSchema>;

export const PayeeSchema = z.enum(["company", "individual"]);
export type Payee = z.infer<typeof PayeeSchema>;

export const AnchorKindSchema = z.enum(["rate_card", "estimate"]);
export type AnchorKind = z.infer<typeof AnchorKindSchema>;

export const ContractTypeSchema = z.enum(["services_agreement", "copyright_assignment"]);
export type ContractType = z.infer<typeof ContractTypeSchema>;

export const FitLevelSchema = z.enum(["strong", "partial", "loose"]);
export type FitLevel = z.infer<typeof FitLevelSchema>;

export const BrandSchema = z.object({
  name: z.string().min(1).max(80),
  contact: z.string().max(120),
});
export type Brand = z.infer<typeof BrandSchema>;

export const DeliverableSchema = z.object({
  type: z.enum(DELIVERABLE_TYPES),
  qty: z.number().int().min(QTY_MIN).max(QTY_MAX),
});
export type Deliverable = z.infer<typeof DeliverableSchema>;

export const EstimateSchema = z.object({
  lowCents: centsNonNeg,
  midCents: centsNonNeg,
  highCents: centsNonNeg,
});
export type Estimate = z.infer<typeof EstimateSchema>;

export const EvidenceSchema = z.object({
  kind: z.enum(["caption", "bio", "city", "niche", "engagement", "reach"]),
  label: z.string().min(1).max(200),
});
export type Evidence = z.infer<typeof EvidenceSchema>;

export const ManagerSchema = z.object({
  id: managerId,
  name: z.string().min(1),
  type: z.enum(["label", "agency"]),
  contact: z.string(),
  rosterCount: count,
  /** How many of the roster profiles are artists and how many are creators; counted by the loader. */
  rosterByKind: z.object({ artist: count, creator: count }),
});
export type Manager = z.infer<typeof ManagerSchema>;

// ---------------------------------------------------------------------------
// Creator shapes (section 2)
// ---------------------------------------------------------------------------

const cardManagerSchema = z.object({
  id: managerId,
  name: z.string().min(1),
  type: z.enum(["label", "agency"]),
});

const creatorCardShape = {
  id: z.string().min(3),
  lane: LaneSchema,
  platform: PlatformSchema,
  handle: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(["creator", "artist"]),
  followers: count,
  tier: TierSchema,
  niches: z.array(nicheSlug).min(1).max(3),
  city: z.string().nullable(),
  engagementPct: z.number().nonnegative(),
  // The profile's Authority score, 0 to 100. Display data: it arrives with the dataset and is passed through.
  // Nothing in this repository computes it, and it takes no part in ranking, fit levels, prices or prompts.
  authority: z.number().int().min(0).max(100),
  manager: cardManagerSchema.nullable(),
};

export const CreatorCardSchema = z.object(creatorCardShape);
export type CreatorCard = z.infer<typeof CreatorCardSchema>;

/** A card that can only sit in the roster lane. */
const rosterCardSchema = CreatorCardSchema.extend({ lane: z.literal("roster") });
/** A card that can only sit in the index lane: never a manager. */
const indexCardSchema = CreatorCardSchema.extend({ lane: z.literal("index"), manager: z.null() });

const profileExtras = {
  bio: z.string().max(220),
  recentCaptions: z.array(z.string().max(140)).max(3),
  synthetic: z.boolean(),
};

const rosterProfileSchema = rosterCardSchema.extend({
  ...profileExtras,
  deliverable: DeliverableSchema.extend({ qty: z.literal(1) }),
  estimate: EstimateSchema,
  anchorCents: centsNonNeg,
  anchorKind: AnchorKindSchema,
});

// Strict: an index profile carries no money field of any kind.
const indexProfileSchema = indexCardSchema
  .extend({
    ...profileExtras,
    status: z.string().min(1),
  })
  .strict();

export const CreatorProfileSchema = z.discriminatedUnion("lane", [rosterProfileSchema, indexProfileSchema]);
export type CreatorProfile = z.infer<typeof CreatorProfileSchema>;

// ---------------------------------------------------------------------------
// Parsed brief (section 3)
// ---------------------------------------------------------------------------

export const ParsedBriefSchema = z.object({
  kind: z.enum(["brief", "not_a_brief"]),
  lang: langSchema,
  title: z.string().max(60),
  summary: z.string().max(200),
  product: z.string().max(80),
  niches: z.array(nicheSlug).max(3),
  platforms: z.array(PlatformSchema).max(3),
  platformStrict: z.boolean(),
  cities: z.array(z.string()).max(4),
  audience: z.string().max(60).nullable(),
  budgetCents: centsNonNeg.nullable(),
  creatorCount: z.number().int().min(1).max(20).nullable(),
  tiers: z.array(TierSchema).max(4),
  talent: z.enum(["creators", "artists", "any"]),
  keywords: z.array(z.string()).max(8),
  outOfScope: z.enum(["outside_romania", "no_matching_niche", "not_influencer_marketing"]).nullable(),
});
export type ParsedBrief = z.infer<typeof ParsedBriefSchema>;

// ---------------------------------------------------------------------------
// Coverage, candidates, shortlist (section 4)
// ---------------------------------------------------------------------------

export const CoverageSchema = z.object({
  level: z.enum(["good", "thin", "none"]),
  strictMatches: count,
  considered: count,
  rosterSize: count,
  indexSize: count,
  relaxed: z.array(z.enum(["platform", "tier", "budget", "niche"])),
  message: z.string(),
});
export type Coverage = z.infer<typeof CoverageSchema>;

const itemCommon = {
  rank: z.number().int().min(1),
  fitLevel: FitLevelSchema,
  reason: z.string().min(1).max(180),
  reasonSource: reasonSourceSchema,
  evidence: z.array(EvidenceSchema).min(1).max(3),
  caveat: z.string().max(120).nullable(),
};

export const RosterItemSchema = z.object({
  ...itemCommon,
  creator: rosterCardSchema,
  deliverable: DeliverableSchema,
  estimate: EstimateSchema,
  anchorCents: centsNonNeg,
  anchorKind: AnchorKindSchema,
  inBudgetPick: z.boolean(),
});
export type RosterItem = z.infer<typeof RosterItemSchema>;

// Strict: exactly these fields, so a money field on an index item fails validation.
export const IndexItemSchema = z
  .object({
    ...itemCommon,
    creator: indexCardSchema,
    status: z.string().min(1),
  })
  .strict();
export type IndexItem = z.infer<typeof IndexItemSchema>;

export const ShortlistSchema = z.object({
  roster: z.array(RosterItemSchema).max(8),
  index: z.array(IndexItemSchema).max(8),
  coverage: CoverageSchema,
  source: sourceSchema,
  provider: providerSchema.nullable(),
  tookMs: count,
  cached: z.boolean(),
});
export type Shortlist = z.infer<typeof ShortlistSchema>;

export const ParseRequestSchema = z.object({
  text: z.string().min(5).max(2000),
});
export type ParseRequest = z.infer<typeof ParseRequestSchema>;

export const ParseResponseSchema = z.object({
  brief: ParsedBriefSchema,
  coverage: CoverageSchema,
  candidates: z.array(CreatorCardSchema).max(40),
  source: sourceSchema,
  provider: providerSchema.nullable(),
  cached: z.boolean(),
  tookMs: count,
});
export type ParseResponse = z.infer<typeof ParseResponseSchema>;

export const ShortlistRequestSchema = z.object({
  brief: ParsedBriefSchema,
  candidateIds: z.array(z.string()).min(1).max(40),
});
export type ShortlistRequest = z.infer<typeof ShortlistRequestSchema>;

// ---------------------------------------------------------------------------
// Offer (section 5)
// ---------------------------------------------------------------------------

export const OfferStatusSchema = z.enum(["sent", "viewed", "countered", "accepted", "declined"]);
export type OfferStatus = z.infer<typeof OfferStatusSchema>;

export const OfferEventSchema = z.object({
  type: OfferStatusSchema,
  actor: ActorSchema,
  at: isoDateTime,
  priceCents: centsNonNeg.nullable(),
  note: z.string().max(280).nullable(),
});
export type OfferEvent = z.infer<typeof OfferEventSchema>;

const offerBriefSchema = z.object({
  title: z.string().max(60),
  summary: z.string().max(200),
  text: z.string().min(1).max(2000),
  lang: langSchema,
});

const offerFitSchema = z.object({
  level: FitLevelSchema,
  reason: z.string().max(180),
  reasonSource: reasonSourceSchema,
  evidence: z.array(EvidenceSchema).max(3),
  caveat: z.string().max(120).nullable(),
});

export const OfferSchema = z.object({
  id: offerId,
  campaignId: campaignId,
  version: z.number().int().min(1),
  status: OfferStatusSchema,
  awaiting: ActorSchema.nullable(),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
  brand: BrandSchema,
  brief: offerBriefSchema,
  budgetCents: centsNonNeg.nullable(),
  creator: CreatorCardSchema,
  managerId: managerId.nullable(),
  payee: PayeeSchema,
  fit: offerFitSchema,
  deliverable: DeliverableSchema,
  dueDate: isoDate,
  message: z.string().max(500).nullable(),
  anchorCents: centsNonNeg,
  anchorKind: AnchorKindSchema,
  proposedPriceCents: centsNonNeg,
  currentPriceCents: centsNonNeg,
  agreedPriceCents: centsNonNeg.nullable(),
  events: z.array(OfferEventSchema).min(1),
});
export type Offer = z.infer<typeof OfferSchema>;

export const OffersResponseSchema = z.object({
  offers: z.array(OfferSchema),
  version: count,
  bootId: z.string().min(1),
});
export type OffersResponse = z.infer<typeof OffersResponseSchema>;

// priceCents is a plain number here on purpose: a price that is off-step, out of range or not
// an integer answers 400 invalid_price (the price check), not 400 invalid_request (the schema).
export const CreateOfferRequestSchema = z.object({
  id: offerId,
  campaignId: campaignId,
  brand: BrandSchema,
  brief: offerBriefSchema,
  budgetCents: centsNonNeg.nullable(),
  creatorId: z.string().min(3),
  fit: offerFitSchema,
  deliverable: DeliverableSchema,
  dueDate: isoDate,
  message: z.string().max(500).nullable(),
  priceCents: z.number(),
});
export type CreateOfferRequest = z.infer<typeof CreateOfferRequestSchema>;

export const OfferActionRequestSchema = z.object({
  actor: ActorSchema,
  type: z.enum(["view", "accept", "decline", "counter"]),
  priceCents: z.number().optional(),
  note: z.string().max(280).optional(),
});
export type OfferActionRequest = z.infer<typeof OfferActionRequestSchema>;

// ---------------------------------------------------------------------------
// Deal documents (section 7)
// ---------------------------------------------------------------------------

export const DealLineSchema = z.object({
  offerId: offerId,
  creator: z.object({
    id: z.string(),
    name: z.string(),
    handle: z.string(),
    platform: PlatformSchema,
  }),
  deliverable: DeliverableSchema,
  dueDate: isoDate,
  feeCents: centsNonNeg,
  payee: PayeeSchema,
  contractType: ContractTypeSchema,
  viaManager: z.string().nullable(),
  withheldCents: centsNonNeg,
  netToPayeeCents: centsNonNeg,
  managerCommissionCents: centsNonNeg.nullable(),
  toTalentCents: centsNonNeg.nullable(),
});
export type DealLine = z.infer<typeof DealLineSchema>;

export const DealTotalsSchema = z.object({
  creators: count,
  documents: count,
  subtotalCents: centsNonNeg,
  platformFeeBps: count,
  platformFeeCents: centsNonNeg,
  totalCents: centsNonNeg,
  withheldTotalCents: centsNonNeg,
  // What the payees receive together: the subtotal minus what is withheld at source.
  netToPayeesCents: centsNonNeg,
  copyrightContracts: count,
  servicesAgreements: count,
  budgetCents: centsNonNeg.nullable(),
  budgetUsedCents: centsNonNeg,
  // May be negative when the accepted offers exceed the budget.
  budgetLeftCents: cents.nullable(),
});
export type DealTotals = z.infer<typeof DealTotalsSchema>;

export const DealDocumentsSchema = z.object({
  campaignId: z.string().min(1),
  state: z.enum(["empty", "partial", "ready"]),
  brand: BrandSchema.nullable(),
  briefTitle: z.string().nullable(),
  openOffers: count,
  lines: z.array(DealLineSchema),
  totals: DealTotalsSchema,
  vatNote: z.string(),
  invoice: z
    .object({
      number: z.string(),
      issueDate: isoDate,
      dueDate: isoDate,
    })
    .nullable(),
  disclaimer: z.string(),
});
export type DealDocuments = z.infer<typeof DealDocumentsSchema>;

// ---------------------------------------------------------------------------
// Meta, health, field, admin, errors (section 8)
// ---------------------------------------------------------------------------

export const SampleBriefSchema = z.object({
  id: z.string().min(1),
  lang: langSchema,
  label: z.string().min(1).max(24),
  text: z.string().min(5).max(2000),
  thin: z.boolean().optional(),
  blank: z
    .object({
      start: count,
      end: count,
    })
    .optional(),
});
export type SampleBrief = z.infer<typeof SampleBriefSchema>;

/** A brief to start from: `text` holds placeholders in square brackets, never sent as they are. */
export const BriefTemplateSchema = z.object({
  id: z.string().regex(/^t_[a-z0-9_]{1,30}$/),
  label: z.string().min(1).max(24),
  lang: langSchema,
  text: z.string().min(1).max(2000),
});
export type BriefTemplate = z.infer<typeof BriefTemplateSchema>;

export const MetaSchema = z.object({
  appName: z.string(),
  niches: z.array(z.string()),
  deliverableTypes: z.object({
    tiktok: z.string(),
    instagram: z.string(),
    youtube: z.string(),
  }),
  rates: z.object({
    platformFeeBps: count,
    withholdingBps: count,
    managerCommissionBps: count,
  }),
  managers: z.array(ManagerSchema),
  sampleBriefs: z.array(SampleBriefSchema),
  // Additive: a server that predates the templates is read as having none.
  briefTemplates: z.array(BriefTemplateSchema).default([]),
  rosterSize: count,
  indexSize: count,
});
export type Meta = z.infer<typeof MetaSchema>;

const aiModeSchema = z.enum(["live", "cache_only"]);

export const HealthSchema = z.object({
  ok: z.literal(true),
  appName: z.string(),
  sha: z.string(),
  bootId: z.string(),
  uptimeS: z.number().nonnegative(),
  aiMode: aiModeSchema,
  provider: providerSchema.nullable(),
  rosterSize: count,
  indexSize: count,
});
export type Health = z.infer<typeof HealthSchema>;

/** [id, nicheIndex, platformCode, followers, laneCode] */
export const FieldTupleSchema = z.tuple([z.string(), count, count, count, count]);
export type FieldTuple = z.infer<typeof FieldTupleSchema>;

export const FieldResponseSchema = z.object({
  nodes: z.array(FieldTupleSchema),
});
export type FieldResponse = z.infer<typeof FieldResponseSchema>;

// The body itself is optional: no body means { includeDemoCampaign: true }.
export const AdminResetRequestSchema = z
  .object({
    includeDemoCampaign: z.boolean().optional(),
  })
  .optional();
export type AdminResetRequest = z.infer<typeof AdminResetRequestSchema>;

export const AdminResetResponseSchema = z.object({
  ok: z.literal(true),
  offers: count,
});
export type AdminResetResponse = z.infer<typeof AdminResetResponseSchema>;

export const AiModeRequestSchema = z.object({
  mode: aiModeSchema,
});
export type AiModeRequest = z.infer<typeof AiModeRequestSchema>;

export const AiModeResponseSchema = z.object({
  mode: aiModeSchema,
});
export type AiModeResponse = z.infer<typeof AiModeResponseSchema>;

export const AdminStatsSchema = z.object({
  calls: z
    .array(
      z.object({
        task: z.string(),
        provider: z.string(),
        model: z.string(),
        ms: count,
        outcome: z.enum(["ok", "timeout", "provider_error", "invalid_output"]),
        at: isoDateTime,
      }),
    )
    .max(20),
  breaker: z.enum(["closed", "open"]),
  cacheHits: count,
  modelCalls: count,
});
export type AdminStats = z.infer<typeof AdminStatsSchema>;

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.unknown()).optional(),
  }),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

// ---------------------------------------------------------------------------
// Content plan (docs/15-content-addon.md section 3). Additions only.
// ---------------------------------------------------------------------------

/**
 * What a creator films. The first four are faceless (hands, product, point of view, text on
 * screen); `day_in_life` and the last four put the creator on camera, in their own content.
 */
export const CONCEPT_FORMATS = [
  "pov",
  "product_in_hand",
  "day_in_life",
  "before_after",
  "text_overlay",
  "dance",
  "transition",
  "get_ready",
  "talk_to_camera",
] as const;
/** A generated preview is always faceless: it is offered only for these formats. */
export const PREVIEWABLE_FORMATS = ["pov", "product_in_hand", "before_after", "text_overlay"] as const;
export const ConceptFormatSchema = z.enum(CONCEPT_FORMATS);
export type ConceptFormat = z.infer<typeof ConceptFormatSchema>;

export const CONCEPT_IDS = ["k1", "k2", "k3"] as const;
export const ConceptIdSchema = z.enum(CONCEPT_IDS);
export type ConceptId = z.infer<typeof ConceptIdSchema>;

/** The length limits of one concept, in characters. The guards and the templates read them. */
export const CONCEPT_LIMITS = {
  title: 60,
  hook: 120,
  beat: 110,
  beatsMin: 3,
  beatsMax: 5,
  onScreenText: 40,
  onScreenMin: 1,
  onScreenMax: 3,
  caption: 150,
  sound: 80,
  whyItFits: 180,
  voiceover: 110,
  voiceoverMin: 1,
  voiceoverMax: 3,
} as const;

export function isPreviewableFormat(format: string): boolean {
  return (PREVIEWABLE_FORMATS as readonly string[]).includes(format);
}

/**
 * Talking preview, additive (docs/15-content-addon.md, "Talking preview"). These formats put the
 * creator on camera; a generated preview of one is a talking clip, and only for a creator who has
 * a face reference: a generated portrait of a fictional profile, or a photo given with consent.
 */
export const TALKING_FORMATS = ["talk_to_camera", "get_ready", "day_in_life", "dance", "transition"] as const;
export function isTalkingFormat(format: string): boolean {
  return (TALKING_FORMATS as readonly string[]).includes(format);
}
export const PREVIEW_CLIP_KINDS = ["faceless", "talking"] as const;
export const PreviewClipKindSchema = z.enum(PREVIEW_CLIP_KINDS);
export type PreviewClipKind = z.infer<typeof PreviewClipKindSchema>;
export const FACE_REFERENCE_KINDS = ["fictional", "consented"] as const;
export const FaceReferenceKindSchema = z.enum(FACE_REFERENCE_KINDS);
export type FaceReferenceKind = z.infer<typeof FaceReferenceKindSchema>;

/**
 * The routing table of generated previews: the concept's format selects the pipeline that makes
 * its clip. Two pipelines exist: `faceless` (a still of the action, then image-to-video) and
 * `talking` (a still of the person, the voice, then a talking-video model). A new pipeline is a
 * new value of `PreviewClipKind`, its rows here, its needs in `PREVIEW_PIPELINES` and one entry in
 * the job runner's table (server/content/preview-runner.ts).
 */
export const PREVIEW_PIPELINE_BY_FORMAT: Record<ConceptFormat, PreviewClipKind> = {
  pov: "faceless",
  product_in_hand: "faceless",
  before_after: "faceless",
  text_overlay: "faceless",
  talk_to_camera: "talking",
  get_ready: "talking",
  day_in_life: "talking",
  dance: "talking",
  transition: "talking",
};
/** What a pipeline needs from the creator before it may run at all. */
export const PREVIEW_PIPELINES: Record<PreviewClipKind, { needsFaceReference: boolean }> = {
  faceless: { needsFaceReference: false },
  talking: { needsFaceReference: true },
};

/** The pipeline that can make this concept's preview, or null: a talking clip only with a face reference. */
export function conceptPreviewKind(concept: { format: string }, hasFaceReference: boolean): PreviewClipKind | null {
  const kind = (PREVIEW_PIPELINE_BY_FORMAT as Record<string, PreviewClipKind | undefined>)[concept.format];
  if (kind === undefined) return null;
  return PREVIEW_PIPELINES[kind].needsFaceReference && !hasFaceReference ? null : kind;
}

export const ConceptSchema = z
  .object({
  id: ConceptIdSchema,
  format: ConceptFormatSchema,
  title: z.string().min(1).max(CONCEPT_LIMITS.title),
  hook: z.string().min(1).max(CONCEPT_LIMITS.hook),
  beats: z.array(z.string().min(1).max(CONCEPT_LIMITS.beat)).min(CONCEPT_LIMITS.beatsMin).max(CONCEPT_LIMITS.beatsMax),
  onScreenText: z
    .array(z.string().min(1).max(CONCEPT_LIMITS.onScreenText))
    .min(CONCEPT_LIMITS.onScreenMin)
    .max(CONCEPT_LIMITS.onScreenMax),
  caption: z
    .string()
    .max(CONCEPT_LIMITS.caption)
    .refine((text) => text.endsWith("#ad"), 'the caption ends with "#ad"'),
  sound: z.string().min(1).max(CONCEPT_LIMITS.sound),
  whyItFits: z.string().min(1).max(CONCEPT_LIMITS.whyItFits),
    // What the creator says, for them to record in their own voice. No voice is generated.
    voiceover: z
      .array(z.string().min(1).max(CONCEPT_LIMITS.voiceover))
      .min(CONCEPT_LIMITS.voiceoverMin)
      .max(CONCEPT_LIMITS.voiceoverMax),
    // Accepted on the way in, never trusted: the value is always worked out from the format.
    previewable: z.boolean().optional(),
  })
  .transform((concept) => ({ ...concept, previewable: isPreviewableFormat(concept.format) }));
export type Concept = z.infer<typeof ConceptSchema>;

// Captions on preview clips (docs/15-content-addon.md, "Captions on preview clips"). Additions only.
export const CAPTION_PRESETS = ["clean", "bold", "minimal", "label"] as const;
export const CaptionPresetSchema = z.enum(CAPTION_PRESETS);
export type CaptionPreset = z.infer<typeof CaptionPresetSchema>;
/** How often the creator's own posts carry emoji. "none" means the captions carry none either. */
export const CAPTION_EMOJI = ["none", "some", "often"] as const;
export const CaptionEmojiSchema = z.enum(CAPTION_EMOJI);
export type CaptionEmoji = z.infer<typeof CaptionEmojiSchema>;
/** The caption preset matched to the creator's own bio and captions by plain rules, and what was matched. */
export const CaptionStyleSchema = z.object({ preset: CaptionPresetSchema, emoji: CaptionEmojiSchema, summary: z.string().min(1) });
export type CaptionStyle = z.infer<typeof CaptionStyleSchema>;
/** One caption chunk and when it is on screen, in milliseconds from the start of the clip. */
export const CaptionCueSchema = z.object({ text: z.string().min(1), startMs: z.number().int().nonnegative(), endMs: z.number().int().positive() });
export type CaptionCue = z.infer<typeof CaptionCueSchema>;

export const ContentPreviewSchema = z.object({
  status: z.enum(["none", "queued", "rendering", "ready", "failed"]),
  kind: z.literal("video").nullable(),
  url: z.string().nullable(),
  posterUrl: z.string().nullable(),
  saved: z.boolean(),
  // Layer 2, additive: true when the server can make or serve a preview for the approved concept
  // right now (media policy on, the concept previewable, a saved clip or a live provider). The
  // web renders the control "Generate preview" only then.
  available: z.boolean().default(false),
  // The spoken lines as audio, when a voice is configured and the deal allows generated media.
  // `voice` says what the page must label it as: cloned from a consented sample, or a placeholder.
  audioUrl: z.string().nullable().default(null),
  voice: z.enum(["cloned", "placeholder"]).nullable().default(null),
  // Talking preview, additive. `clipKind` says what the clip is: faceless footage, or a person on
  // camera who speaks the lines (then the voice is inside the clip and `audioUrl` is null).
  // `face` says what the person in a talking clip was made from, so the page can label it.
  clipKind: PreviewClipKindSchema.nullable().default(null),
  face: FaceReferenceKindSchema.nullable().default(null),
  // Sound of a faceless clip, additive. `bed`: the preview has a generated sound bed (the
  // ambience of the place and the sounds of the action). In a saved clip it is mixed into the
  // file at `audioUrl`; in a live preview it is its own track at `bedUrl`, played quietly under
  // the voice. `music`: the file at `audioUrl` is a song excerpt supplied outside the repository.
  bed: z.boolean().default(false),
  bedUrl: z.string().nullable().default(null),
  music: z.boolean().default(false),
  // Captions, additive: the chunks the player draws over a finished clip. Absent until it is ready.
  captions: z.array(CaptionCueSchema).optional(),
  // Release, additive (docs/15-content-addon.md section 15): the talent side sees a preview first
  // and shares it with the brand. Absent reads as false. Until it is true the plan given to the
  // brand carries the status and nothing of the clip: `url`, `posterUrl`, `audioUrl`, `bedUrl` and
  // `captions` are withheld by the server. A studio plan has no brand side and no such step.
  released: z.boolean().optional(),
  // Why a preview failed, additive, only where the page can say more than "Preview failed.":
  // `voice_unavailable` when the voice provider refuses the account (credits used up, key not
  // accepted), so a talking preview, which is nothing without its voice, cannot be made.
  failure: z.enum(["voice_unavailable"]).optional(),
});
export type ContentPreview = z.infer<typeof ContentPreviewSchema>;

export const MEDIA_POLICIES = ["strategy_only", "preview_allowed"] as const;
export const MediaPolicySchema = z.enum(MEDIA_POLICIES);
export type MediaPolicy = z.infer<typeof MediaPolicySchema>;

// Likeness and consent (section 15), declared here because the plan carries the level.
/**
 * What a signed creator has agreed to, as the label records it. `none`: no generated face or
 * voice. `preview`: generated previews of approved concepts, never published. `licensed`: clips a
 * brand may publish; that level is recorded here and nothing in the product makes such a clip.
 */
export const LIKENESS_CONSENTS = ["none", "preview", "licensed"] as const;
export const LikenessConsentSchema = z.enum(LIKENESS_CONSENTS);
export type LikenessConsent = z.infer<typeof LikenessConsentSchema>;

export const ContentPlanSchema = z
  .object({
    offerId: offerId,
    source: sourceSchema,
    lang: langSchema,
    concepts: z.array(ConceptSchema).length(3),
    approvedConceptId: ConceptIdSchema.nullable(),
    approvedAt: isoDateTime.nullable(),
    // Generation is opt-in per deal: strategy only until the manager allows a preview.
    mediaPolicy: MediaPolicySchema.default("strategy_only"),
    // The inputs row of the page: the product photo the brand attached, when there is one.
    productPhotoUrl: z.string().nullable().default(null),
    // Talking preview, additive: the creator's face reference, when there is one. With it a
    // concept that puts the creator on camera can have a talking preview. `onDemand: true` means
    // no portrait exists yet: the creator is a fictional profile of the example roster, and the
    // portrait is made when the first talking preview is started (section 19). `url` is where it
    // will be; until then it answers with the profile's avatar when the server has one, else 404.
    faceReference: z.object({ url: z.string(), kind: FaceReferenceKindSchema, onDemand: z.boolean().optional() }).nullable().default(null),
    // Likeness and consent, additive: the level that holds for this creator today. Worked out at
    // read time. A talking preview is not started while it is `none`.
    likenessConsent: LikenessConsentSchema.optional(),
    preview: ContentPreviewSchema,
    createdAt: isoDateTime,
    // Captions, additive: the style matched to the creator's own posts. Worked out at read time.
    captionStyle: CaptionStyleSchema.optional(),
  })
  .superRefine((plan, ctx) => {
    if (new Set(plan.concepts.map((concept) => concept.id)).size !== plan.concepts.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["concepts"], message: "concept ids are distinct" });
    }
    if (new Set(plan.concepts.map((concept) => concept.format)).size !== plan.concepts.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["concepts"], message: "three different formats" });
    }
  });
export type ContentPlan = z.infer<typeof ContentPlanSchema>;

/**
 * `POST /api/offers/:id/content-plan/actions`. Only the manager acts; the brand answers 409.
 * `approve` sets the approved concept once; `set_media_policy` is the opt-in switch for a preview.
 */
export const ContentPlanActionRequestSchema = z.discriminatedUnion("type", [
  z.object({ actor: ActorSchema, type: z.literal("approve"), conceptId: ConceptIdSchema }),
  z.object({ actor: ActorSchema, type: z.literal("set_media_policy"), mediaPolicy: MediaPolicySchema }),
  // The manager shares a finished preview with the brand. Until then only the manager is given the clip.
  z.object({ actor: ActorSchema, type: z.literal("release_preview") }),
]);

/**
 * `GET /api/offers/:id/content-plan?viewer=manager`: who the plan is for. The default is the
 * brand, which is given nothing of a preview that has not been shared. There is no sign-in in
 * this demo: the viewer names itself, as the actor of an action does.
 */
export const ContentPlanViewerSchema = z.object({ viewer: ActorSchema.default("brand") });
export type ContentPlanActionRequest = z.infer<typeof ContentPlanActionRequestSchema>;

/** `POST /api/offers/:id/content-plan/preview` (layer 2). */
export const ContentPreviewRequestSchema = z.object({
  actor: ActorSchema,
});
export type ContentPreviewRequest = z.infer<typeof ContentPreviewRequestSchema>;

// ---------------------------------------------------------------------------
// Song studio (docs/15-content-addon.md section 10). Additions only.
// ---------------------------------------------------------------------------

/** The one preset of the studio. The artist and the label are fixed; song and mood are editable. */
export const STUDIO_PRESET = {
  artist: "INNA",
  label: "Global Records",
  song: "Morenito",
  mood: "Latin pop, summer",
} as const;

export const STUDIO_LIMITS = { song: 80, mood: 120 } as const;

/** `POST /api/studio/plan`. `output` is the label's opt-in for a generated preview; default strategy only. */
export const StudioPlanRequestSchema = z.object({
  song: z.string().trim().min(1).max(STUDIO_LIMITS.song),
  mood: z.string().trim().min(1).max(STUDIO_LIMITS.mood),
  lang: langSchema,
  output: MediaPolicySchema.optional(),
});
export type StudioPlanRequest = z.infer<typeof StudioPlanRequestSchema>;

/** Three concepts a creator can film with the song. No deal, no offer, no price. */
export const StudioPlanSchema = z
  .object({
    artist: z.string().min(1),
    label: z.string().min(1),
    song: z.string().min(1).max(STUDIO_LIMITS.song),
    mood: z.string().min(1).max(STUDIO_LIMITS.mood),
    source: sourceSchema,
    lang: langSchema,
    concepts: z.array(ConceptSchema).length(3),
    // Layer 2, additive. The server keeps the plan under `planId` so a preview can be asked for.
    planId: z.string().min(1).optional(),
    mediaPolicy: MediaPolicySchema.optional(),
    preview: ContentPreviewSchema.optional(),
    /** The concept the preview was made for. */
    previewConceptId: ConceptIdSchema.nullable().optional(),
    /** The concepts a preview can be made for right now; empty unless the label opted in. */
    previewAvailableFor: z.array(ConceptIdSchema).optional(),
  })
  .superRefine((plan, ctx) => {
    if (new Set(plan.concepts.map((concept) => concept.id)).size !== plan.concepts.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["concepts"], message: "concept ids are distinct" });
    }
    if (new Set(plan.concepts.map((concept) => concept.format)).size !== plan.concepts.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["concepts"], message: "three different formats" });
    }
  });
export type StudioPlan = z.infer<typeof StudioPlanSchema>;

/** `POST /api/studio/plans/:planId/preview`. */
export const StudioPreviewRequestSchema = z.object({ conceptId: ConceptIdSchema });
export type StudioPreviewRequest = z.infer<typeof StudioPreviewRequestSchema>;

/** `GET /api/studio/preview`: whether the output choice with a preview is offered at all. */
export const StudioPreviewAvailabilitySchema = z.object({ available: z.boolean() });
export type StudioPreviewAvailability = z.infer<typeof StudioPreviewAvailabilitySchema>;

// ---------------------------------------------------------------------------
// Song studio: the label's own creators that fit a song's mood
// ---------------------------------------------------------------------------

// Strict: a card and a reason, nothing else. No money field can be added to this shape.
export const StudioRosterFitSchema = z
  .object({
    creator: CreatorCardSchema.extend({ lane: z.literal("roster") }),
    reason: z.string().min(1).max(180),
  })
  .strict();
export type StudioRosterFit = z.infer<typeof StudioRosterFitSchema>;

/** Response of GET /api/studio/roster-fits: up to 6 of one manager's creators, best fit first. */
export const StudioRosterFitsSchema = z
  .object({
    managerId: managerId,
    mood: z.string(),
    fits: z.array(StudioRosterFitSchema).max(6),
  })
  .strict();
export type StudioRosterFits = z.infer<typeof StudioRosterFitsSchema>;

/**
 * `GET /api/content/consented-clip`: the one saved talking clip of a real person who agreed to
 * it (docs/15-content-addon.md, "A consented clip"). `available: false` when there is none: then
 * `url`, `displayName` and `note` are null and the lists are empty. `note` is the line a page
 * shows with the clip. `cues` are the caption chunks, timed to the clip; empty means no captions.
 */
export const ConsentedClipSchema = z.object({
  available: z.boolean(),
  url: z.string().nullable(),
  displayName: z.string().nullable(),
  voiceover: z.array(z.string()),
  note: z.string().nullable(),
  cues: z.array(CaptionCueSchema),
});
export type ConsentedClip = z.infer<typeof ConsentedClipSchema>;

/**
 * `GET /api/content/gallery?viewer=brand|manager`: every saved preview clip that may be shown,
 * newest first (docs/15-content-addon.md, "The gallery"). A clip of a deal carries the creator,
 * the brand and the offer; the studio clip and the consented clip have no deal. The brand is given
 * a deal's clip only after the manager has shared that preview. `labels` are the lines a page
 * must show with the clip: what it is, whose face and voice, that it is not published.
 */
export const GalleryItemSchema = z.object({
  /** `<plan key>-<concept id>`, or `consented`. */
  id: z.string().min(1),
  url: z.string(),
  /** A small poster (about 360 px wide) for a grid. */
  posterUrl: z.string().nullable(),
  /** The separate sound of a faceless clip, when it has one. A talking clip has its voice inside. */
  audioUrl: z.string().nullable(),
  bedUrl: z.string().nullable(),
  clipKind: PreviewClipKindSchema,
  voice: z.enum(["cloned", "placeholder"]).nullable(),
  bed: z.boolean(),
  music: z.boolean(),
  creator: z
    .object({ id: z.string(), name: z.string(), handle: z.string(), platform: z.string(), tier: z.string(), authority: z.number() })
    .nullable(),
  /** The person of the consented clip, who is on no roster. Null for every other clip. */
  displayName: z.string().nullable(),
  brand: z.string().nullable(),
  format: ConceptFormatSchema.nullable(),
  /** The concept's title; for the consented clip, the person's name. */
  title: z.string().min(1),
  caption: z.string().nullable(),
  labels: z.array(z.string().min(1)).min(1),
  /** The deal whose content plan shows this clip, when that offer exists and is accepted. */
  offerId: z.string().nullable(),
  durationS: z.number().positive(),
  savedAt: z.string(),
  /** The caption chunks the player draws over the clip; empty means none. */
  cues: z.array(CaptionCueSchema),
});
export type GalleryItem = z.infer<typeof GalleryItemSchema>;
export const GalleryResponseSchema = z.object({ viewer: z.enum(["brand", "manager"]), items: z.array(GalleryItemSchema) });
export type GalleryResponse = z.infer<typeof GalleryResponseSchema>;

/** Response of PUT /api/admin/media/songs/:name: where the uploaded excerpt is served from. */
export const SongUploadResponseSchema = z.object({
  ok: z.literal(true),
  name: z.string().regex(/^[a-z0-9-]{1,40}\.(mp3|m4a|mp4)$/),
  bytes: z.number().int().positive(),
  url: z.string().min(1),
});
export type SongUploadResponse = z.infer<typeof SongUploadResponseSchema>;

// ---------------------------------------------------------------------------
// Likeness and consent (docs/15-content-addon.md section 15). Additions only.
// ---------------------------------------------------------------------------

/** The fixed list of categories a creator can rule out. */
export const LIKENESS_EXCLUSIONS = ["alcohol", "gambling", "politics", "tobacco", "crypto"] as const;
export const LikenessExclusionSchema = z.enum(LIKENESS_EXCLUSIONS);
export type LikenessExclusion = z.infer<typeof LikenessExclusionSchema>;

/** A day that exists in the calendar, as YYYY-MM-DD. */
const calendarDate = isoDate.refine((text) => {
  const time = Date.parse(`${text}T00:00:00.000Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === text;
}, "a day that exists");

const likenessExcluded = z
  .array(LikenessExclusionSchema)
  .max(LIKENESS_EXCLUSIONS.length)
  .refine((list) => new Set(list).size === list.length, "each category at most once");

/**
 * One creator's record. `faceOnFile`, `faceKind` and `voiceOnFile` say what the server holds
 * (data/media/); they are never taken from a request. `until` is the last day the consent holds,
 * null for no end date. `updatedAt` is null for a creator with no record, who reads as `none`.
 */
export const LikenessSchema = z.object({
  consent: LikenessConsentSchema,
  faceOnFile: z.boolean(),
  faceKind: FaceReferenceKindSchema.nullable(),
  voiceOnFile: z.boolean(),
  excluded: likenessExcluded,
  until: calendarDate.nullable(),
  updatedAt: isoDateTime.nullable(),
});
export type Likeness = z.infer<typeof LikenessSchema>;

/** The level that holds on `today` (YYYY-MM-DD): the recorded one, or `none` once `until` has passed. */
export function consentInForce(record: Pick<Likeness, "consent" | "until">, today: string): LikenessConsent {
  return record.until !== null && record.until < today ? "none" : record.consent;
}

/** A record with the creator it belongs to. No money field. */
export const LikenessRosterItemSchema = LikenessSchema.extend({
  creatorId: z.string().min(3),
  name: z.string().min(1),
  handle: z.string().min(1),
  tier: TierSchema,
  platform: PlatformSchema,
  authority: z.number().int().min(0).max(100),
}).strict();
export type LikenessRosterItem = z.infer<typeof LikenessRosterItemSchema>;

/** Response of GET /api/likeness: every creator of one manager's roster, in roster order. */
export const LikenessRosterSchema = z
  .object({
    managerId: managerId,
    creators: z.array(LikenessRosterItemSchema),
  })
  .strict();
export type LikenessRoster = z.infer<typeof LikenessRosterSchema>;

/** `PATCH /api/likeness/:creatorId`: any of the three, at least one. Nothing else can be set. */
export const LikenessPatchRequestSchema = z
  .object({
    consent: LikenessConsentSchema.optional(),
    excluded: likenessExcluded.optional(),
    until: calendarDate.nullable().optional(),
  })
  .strict()
  .refine((body) => body.consent !== undefined || body.excluded !== undefined || body.until !== undefined, "one of consent, excluded or until");
export type LikenessPatchRequest = z.infer<typeof LikenessPatchRequestSchema>;

// ---------------------------------------------------------------------------
// Posting times (docs/15-content-addon.md section 22). Additions only.
// ---------------------------------------------------------------------------

export const POSTING_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const PostingDaySchema = z.enum(POSTING_DAYS);
export type PostingDay = z.infer<typeof PostingDaySchema>;

const clockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "HH:MM, 24 hours");

/** One window of a week in which to post, local time (Europe/Bucharest), with the reason in one sentence. */
export const PostingWindowSchema = z.object({
  day: PostingDaySchema,
  from: clockTime,
  to: clockTime,
  why: z.string().min(1).max(160),
});
export type PostingWindow = z.infer<typeof PostingWindowSchema>;

/**
 * `GET /api/offers/:id/posting-times`: when to post the agreed content of an accepted offer, and
 * why. A suggestion, never a measurement: the build holds no audience data. `source` says who
 * wrote it: `ai` (the model, from the profile and the brief; shown with the AI mark) or `fallback`
 * (a general rule of thumb for the platform, from plain code; shown without the mark).
 */
export const PostingTimesSchema = z.object({
  offerId: offerId,
  source: sourceSchema,
  lang: langSchema,
  platform: PlatformSchema,
  windows: z.array(PostingWindowSchema).min(1).max(3),
});
export type PostingTimes = z.infer<typeof PostingTimesSchema>;
