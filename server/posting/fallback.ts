// The plain-code answer, for a failed or refused model call and for a server with the model
// switched off and no saved sample: a general rule of thumb for the platform. It is the same for
// every creator on that platform, says so on screen, and carries no AI mark.
import type { Platform, PostingWindow } from "../../shared/contracts";

type Rule = { day: PostingWindow["day"]; from: string; to: string; why: { ro: string; en: string } };

const RULES: Record<Platform, Rule[]> = {
  tiktok: [
    { day: "tue", from: "19:00", to: "21:00", why: { ro: "Seara, în timpul săptămânii, lumea stă de obicei pe telefon după școală sau serviciu.", en: "On weekday evenings people are usually on their phones after school or work." } },
    { day: "thu", from: "19:00", to: "21:00", why: { ro: "Spre sfârșitul săptămânii, serile sunt mai libere.", en: "Towards the end of the week evenings are freer." } },
    { day: "sun", from: "11:00", to: "13:00", why: { ro: "Duminică dimineața nu se grăbește nimeni.", en: "Nobody is in a hurry on a Sunday morning." } },
  ],
  instagram: [
    { day: "wed", from: "12:00", to: "14:00", why: { ro: "În pauza de prânz, lumea își verifică de obicei telefonul.", en: "People often check their phones in the lunch break." } },
    { day: "thu", from: "19:00", to: "21:00", why: { ro: "Seara, după serviciu, e timp de stat pe telefon.", en: "In the evening, after work, there is time for the phone." } },
    { day: "sun", from: "10:00", to: "12:00", why: { ro: "Duminică dimineața nu se grăbește nimeni.", en: "Nobody is in a hurry on a Sunday morning." } },
  ],
  youtube: [
    { day: "fri", from: "17:00", to: "19:00", why: { ro: "Un clip lung se vede când începe weekendul.", en: "A long video is watched as the weekend starts." } },
    { day: "sat", from: "10:00", to: "12:00", why: { ro: "Sâmbătă dimineața e timp pentru un clip lung.", en: "Saturday morning leaves time for a long video." } },
    { day: "sun", from: "16:00", to: "18:00", why: { ro: "Duminică după-amiaza lumea stă de obicei acasă.", en: "On Sunday afternoon people are usually at home." } },
  ],
};

export function fallbackWindows(platform: Platform, lang: "ro" | "en"): PostingWindow[] {
  return RULES[platform].map((rule) => ({ day: rule.day, from: rule.from, to: rule.to, why: rule.why[lang] }));
}
