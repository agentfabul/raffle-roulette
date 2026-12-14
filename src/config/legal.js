/**
 * Details shown on the Terms of Use and Privacy Policy pages.
 * Fill these in before sharing the site widely. Empty values are left out
 * of the pages (they fall back to neutral wording).
 *
 * The page text is a plain-language starting point, not legal advice.
 * Have it reviewed if you run raffles commercially or in a regulated place.
 */
export const LEGAL = {
  /** Who runs this website, e.g. "Jane Doe" or "Acme Events Ltd." */
  operator: '',
  /** Contact for privacy or terms questions: an email address or a URL. */
  contact: 'fabuljohnloyd27@gmail.com',
  /** Country or state whose law governs the Terms, e.g. "the Philippines". */
  governingLaw: '',
  /** When these texts last changed (shown on both pages). */
  lastUpdated: '2026-12-14',
}

export const operatorName = () => LEGAL.operator || 'the operator of this website'
