/** Render the reviewed, ordered, bilingual source segments without guessing
 * boundaries from the lossy flat CSV projection. Reject an incomplete or
 * non-lossless sidecar before writing a reader file.
 */
import { clean } from './segments.mjs';

const normalize = (text) => (text ?? '').replace(/\s+/gu, ' ').trim();
const PROJECTIONS = new Set(['isnad', 'secondary_isnad', 'tertiary_isnad',
  'matn', 'secondary_matn', 'tertiary_matn', 'commentary', 'compiler_commentary', 'editorial_note']);

/* These reviewed roles explicitly contain a transmission route, even when
 * the compatibility CSV projects them as commentary. Do not mark discussions,
 * shared-matn continuations, or mixed route-and-wording notices as chains. */
const ROUTES = new Set([
  'abridged_route_reference', 'added_variant_chain', 'addition_isnad', 'additional_isnad',
  'alternate_isnad', 'alternate_attribution', 'alternate_chain',
  'alternate_chain_and_report_reference', 'alternate_chain_note', 'alternate_chain_reference',
  'alternate_companion_route', 'alternate_corroborating_isnad', 'alternate_route',
  'alternate_route_reference', 'attached_chain', 'attached_incomplete_isnad',
  'comparative Prophetic route quotation', 'corroborating_attribution', 'corroborating_chain',
  'corroborating_chains', 'corroborating_companion_route', 'corroborating_isnad',
  'corroborating_route', 'corroborating_route_explicit_hearing', 'corroborating_route_reference',
  'corroborating_route_with_explicit_hearing', 'corroborating_shared_routes',
  'corroborating_written_route', 'embedded_chain', 'embedded_isnad', 'embedded_prophetic_chain',
  'indirect_route_reference', 'isnad_continuation', 'longer_route_reference',
  'mursal_alternate_chain', 'mursal_alternate_route', 'numbered_alternate_route_reference',
  'parallel_attribution', 'parallel_companion_route', 'parallel_companion_successor_attribution',
  'parallel_isnad', 'parallel_route_reference', 'parallel_shared_route',
  'partial_corroborating_isnad', 'postposed_isnad_confirmation', 'raised_alternate_route_reference',
  'raised_variant_attribution', 'route_reference', 'source-chain identification',
  'supporting_chain', 'supporting_chains', 'supporting_mawquf_chain', 'supporting_route',
  'uncertain_alternate_attribution', 'uncertain_isnad', 'unnumbered_isnad', 'variant_chain_reference',
]);
const roleOf = (segment) => segment.role.trim().replaceAll(' ', '_');
const ROLE_ONLY_CHAIN = new Set(['isnad', 'primary_isnad', 'secondary_isnad', 'tertiary_isnad',
  'parallel_isnad', 'alternate_isnad', 'shared_isnad_continuation', 'embedded_isnad',
  'isnad_continuation', 'recension_variant_isnad', 'named_parallel_isnad',
  'recension_isnad', 'alternate_version_chain_detail']);
const ROLE_ONLY_MATN = new Set(['matn','primary_matn','secondary_matn','tertiary_matn','alternate_matn',
  'parallel_matn','variant_matn','matn_continuation','embedded_matn','abridged_matn_reference',
  'shared_matn_continuation','main_matn_continuation','shared_matn','matn_with_disputed_attribution',
  'narrative_continuation','companion_report_continuation','attributed_saying']);
/* Abū Yaʿlā's reviewed segments use editorial spaces before punctuation differently
 * in a small number of rows. Only punctuation-adjacent spacing may differ. */
const punctuationSpaces = text => normalize(text).replace(/\s*([،؛:".])\s*/gu, '$1');

/* Ṣaḥīḥ Muslim's source table classifies these explicitly quoted recensional
 * or supplementary chains as commentary for flat-column compatibility. Their
 * actual wording is a chain or abbreviated route reference, not a substantive
 * compiler judgment or a narrator's discussion of chains. */
const MUSLIM_ROUTE_REFERENCES = new Set([
  '044-00065:1','044-00092:1','046-00013:1','047-00037:1','049-00042:1',
  '002-00136:MUR1:3','002-00137:MUR1:4','006-00697:MU-R2:commentary1',
  '014-00415:MU-R3:3','047-00123:3','049-00010:3',
]);
function partType(segment, sourceSlug) {
  if ((sourceSlug === 'sahih-muslim' && MUSLIM_ROUTE_REFERENCES.has(segment.segment_id)) || roleOf(segment) === 'recension_isnad') return 'isnad';
  if (segment.projection?.endsWith('isnad') || ROUTES.has(roleOf(segment)) || ROUTES.has(segment.role) || (!segment.projection && ROLE_ONLY_CHAIN.has(roleOf(segment)))) return 'isnad';
  if (segment.projection?.endsWith('matn') || segment.role === 'corroborating_matn_reference' || (!segment.projection && ROLE_ONLY_MATN.has(roleOf(segment)))) return 'matn';
  return 'remark';
}

export function reviewedParts(rows, segments, { punctuationSpacing = false, sourceSlug, preserveExact = false } = {}) {
  const roleOnly = segments.every(s => !s.projection);
  const byId = new Map();
  const ids = new Set(rows.map(row => row.id));
  const segmentIds = new Set();
  if (ids.size !== rows.length) throw new Error('Duplicate reviewed report ID');
  for (const segment of segments) {
    if (!ids.has(segment.id)) throw new Error('Unexpected reviewed segment report: ' + segment.id);
    if (!segment.segment_id || segmentIds.has(segment.segment_id)) throw new Error('Duplicate or missing segment ID: ' + segment.segment_id);
    segmentIds.add(segment.segment_id);
    if ((!roleOnly && !PROJECTIONS.has(segment.projection)) || !segment.role || !normalize(segment.ar) || !normalize(segment.en)) {
      throw new Error('Invalid bilingual segment: ' + segment.segment_id);
    }
    if (!byId.has(segment.id)) byId.set(segment.id, []);
    byId.get(segment.id).push(segment);
  }
  const result = new Map();
  for (const row of rows) {
    const parts = byId.get(row.id)?.sort((a,b) => Number(a.segment_order) - Number(b.segment_order));
    if (!parts?.length || parts.some((p,i) => Number(p.segment_order) !== i+1)) {
      throw new Error('Missing or noncontiguous reviewed segments for ' + row.id);
    }
    // The sole non-space discrepancy in the Abū Yaʿlā sidecar is a comma
    // between the chain and compiler's comment in report 7049. Restore it
    // only when the entire corrected sequence matches the canonical text.
    if (punctuationSpacing && row.id === 'AY-H7049' && parts.length === 2
      && parts[0].role === 'isnad' && parts[1].role === 'compiler commentary'
      && punctuationSpaces(parts[0].ar + ' ، ' + parts[1].ar) === punctuationSpaces(row.full_text_ar)) {
      parts[0] = {...parts[0], ar: parts[0].ar + ' ،'};
    }
    for (const lang of ['ar','en']) {
      const compare = punctuationSpacing && lang === 'ar' ? punctuationSpaces : normalize;
      if (compare(parts.map(p=>p[lang]).join(' ')) !== compare(row['full_text_'+lang])) {
        throw new Error('Reviewed segments fail lossless ' + lang + ' reconstruction for ' + row.id);
      }
    }
    result.set(row.id, parts.map(p => ({type:partType(p, sourceSlug), ar:preserveExact ? p.ar : clean(p.ar), en:preserveExact ? p.en : clean(p.en)})));
  }
  return result;
}
