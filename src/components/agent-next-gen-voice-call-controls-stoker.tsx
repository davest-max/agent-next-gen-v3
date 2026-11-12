// VoiceCallControls — the fixed-to-the-bottom-of-the-content-area call
// toolbar for an active VOICE channel (Hold/Mute/Mask/Record/Keypad/Add
// video/Hang Up), per explicit request/reference screenshot. Sits in
// the exact spot `InteractionComposer` occupies for a chat channel — a
// `shrink-0` sibling directly below `InteractionTranscript`, in each of the
// three page components' own "voice has no composer" branch (see that
// branch's own doc comment, AgentNextGenPage.tsx/AgentWorkspace2WithDeskPage
// .tsx/AgentWorkspaceAdvancedPage.tsx) — so a live voice call gets this bar
// in that exact slot instead of nothing.
//
// Every button here except Hang Up is purely decorative/local-state (Hold/
// Mute/Mask/Record/Add video each just toggle their own icon and fire a
// toast; Keypad opens a small popover dialpad) — there's no real telephony
// backing any of this in the prototype, same "fake it with a toast"
// convention every other placeholder control in this app already follows
// (Send Transcript/Download Transcript/Translate Messages, etc.). Hang Up
// is the one exception: it's wired to a real `onHangUp` callback (the
// caller closes this channel, same as picking "Closed" from the status
// popover) since ending the call is the one action here an agent actually
// depends on to move on to logging an outcome.
//
// This bar used to carry THREE renderings — a WIDE two-row centered card, a
// COMPACT icon-only row, and a `stretch` single-row variant of the wide
// buttons for Phase 1/Phase 2 — auto-toggling between wide/compact via a
// `ResizeObserver` self-measuring this bar's own rendered width against a
// 768px breakpoint (a pattern `InteractionTranscript`'s own
// `transcriptNarrow`/`transcriptBubbleFullWidth`, agent-next-gen-
// transcript.tsx, and `ScheduleToolbar`'s own `containerRef`/`isWide`/
// `isCompact`, SchedulePanel.tsx, also use). Per an explicit bug report
// ("opened the details panel with the left nav closed, opened the left
// nav, then closing the details panel again didn't resize the bar back")
// and the explicit follow-up fix request that replaced trying to chase that
// bug further ("just take the existing compact version — stretch it the
// full width of the container and remove media queries"): all of that
// responsive machinery — the `ResizeObserver`/`isCompact` state, the wide
// two-row card, and the `stretch` single-row card — is gone. This bar now
// always renders what used to be the COMPACT (icon-only) JSX, unconditionally,
// stretched to fill whatever width its container gives it (`w-full` on the
// card below AND on the outer full-bleed wrapper — see that wrapper's own
// doc comment for why both levels need it explicitly rather than leaning on
// ambient flex stretch — no `max-w`/`mx-auto` cap) instead of only kicking
// in below a measured breakpoint. Below, every main control still drops its
// visible label for a hover/focus `Tooltip` (`CompactCallControlButton`),
// and the timer still shows its "MM:SS" digits next to a Clock icon —
// none of that content changed, only the "which rendering, and how wide"
// logic around it (Volume/Transcript were removed outright in a later
// pass — per explicit request, this bar no longer owns either concept at
// all). `stretch` stays as an accepted prop (default `false`)
// purely so Phase 1/Phase 2's existing call sites don't need to change
// their JSX — it no longer affects anything rendered here.
//
// Per a later explicit follow-up request/reference screenshot ("make the
// voice controls larger and label the buttons again"), every main control
// (Hold/Mask/Record/Keypad/Transcript/Volume/Mute/Add video) switched back
// from that icon-only `CompactCallControlButton` treatment to a labeled
// icon-over-text button instead — bigger tap target, and the label is now
// always-visible text again rather than only surfacing on hover/focus via
// `Tooltip`. This ISN'T a return to the old three-way wide/compact/stretch
// responsive split this file just spent the paragraph above removing —
// there's still exactly one rendering, it's just the LABELED one now
// instead of the icon-only one, still unconditionally stretched to its
// container's width. `WideCallControlButton` (below) — defined back when
// this file had that old wide rendering, but unused since it was removed —
// is what got reactivated for this, reworked to compose as a `Tooltip`/
// `Popover` trigger the same way `CompactCallControlButton` already does
// (see its own doc comment for why that requires `forwardRef`+`...rest`
// rather than a plain named-prop function). `CompactCallControlButton`
// itself is left defined but unused below — nothing left in this file
// calls it now that every control uses the labeled button instead — kept
// rather than deleted in case a genuinely narrow/compact rendering is ever
// wanted again later. Hang Up is the one control excluded from this
// change, per explicit request ("keep the End Call button filled red") —
// it stays the same solid-red `Button` it already was (see that render
// site's own doc comment), just bumped from `size="default"` to `size="lg"`
// so it still reads as proportionate next to the now-taller labeled
// buttons beside it.
//
// Per a later explicit follow-up request/reference screenshot ("make the
// end call button the same height as the mute and add video buttons and add
// the customer avatar. Add the name / number/email above the timer"): the
// trailing dark cluster (Mute/Add video/End Call) switched from
// `items-center` to `items-stretch` and End Call's fixed `size="lg"` height
// (h-9) got overridden to `h-auto`, so it now stretches to match whichever
// of Mute/Add video is tallest (their own `WideCallControlButton` shape is
// already `h-auto`, sized by content) instead of sitting short and centered
// next to them — no hardcoded pixel height to keep in sync if either of
// those buttons' own height ever changes. Separately, the leading slot
// gained an optional avatar chip + identity line (`customerLabel`/
// `customerInitials`, see their own doc comments on `VoiceCallControlsProps`
// below) stacked above the existing elapsed timer, per the reference
// screenshot's small purple circle + phone number/name sitting above the
// call duration. The avatar's purple background reuses this app's own
// existing "Voice channel = purple" accent convention (see
// `CHANNEL_TYPE_TAG_VARIANT`/`CHANNEL_TYPE_ICON_COLOR_CLASS`,
// agent-next-gen-contact-history.tsx and channel-row.tsx, both already
// purple for Voice) rather than inventing a new color. Its glyph is a
// generic `Plus` fallback (this design system's `interaction-nav-item.tsx`
// already falls back to a generic icon — there just a person outline —
// when there's no real contact match; `Plus` reads closer to the reference
// screenshot's unmatched-quickdial-number case, see `Interaction.id`'s own
// `quickdial:<number>` doc comment) shown in white — an explicit follow-up
// clarified this should be white, not the icon's original black/dark
// tone — with real initials (`customerInitials`) taking over instead once a
// caller has a genuine contact match, same "initials over generic icon
// once known" split that avatar convention already uses.
import React, { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  Button,
  Popover,
  Spinner,
  Tooltip,
  TabList,
  Tab,
  ListItem,
  ActionIconButton,
  Tag,
  SearchInput,
  Select,
  PhoneInput,
  isPhoneNumberComplete,
  formatPhoneForDisplay,
  PHONE_COUNTRIES,
  type PhoneValue,
  type PhoneCountry,
} from "@nicecxone/lyra-ui";
import { CREATE_NEW_AGENTS } from "@nicecxone/lyra-ui/agents-data";
import {
  Pause,
  Play,
  Mic,
  MicOff,
  AudioLines,
  AudioLinesOff,
  Circle,
  Grid3x3,
  Video,
  VideoOff,
  PhoneOff,
  Clock,
  User,
  Check,
  X,
  Phone,
  MessageSquare,
  Headset,
  ChevronRight,
  ChevronDown,
  Users,
  Split,
  Merge,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { formatElapsedTime, initialsFor, CURRENT_AGENT_NAME } from "@/components/agent-next-gen-shared-utils";
// Local copy of the stoker repo's TransferIcon (User + ArrowUpRight badge, with a
// `size` prop). This repo's own `TransferIcon` in agent-next-gen-transcript.tsx is a
// different icon (ArrowLeftRight), so importing it here would silently change its look.
function TransferIcon({ size = "sm" }: { size?: "sm" | "md" } = {}) {
  const boxClass = size === "md" ? "h-5 w-5" : "h-4 w-4";
  const badgeClass = size === "md" ? "absolute -right-1 -top-1 h-3 w-3" : "absolute -right-1 -top-1 h-2.5 w-2.5";
  return (
    <span className={cn("relative inline-flex items-center justify-center", boxClass)} aria-hidden="true">
      <User className={boxClass} strokeWidth={1.5} />
      <ArrowUpRight className={badgeClass} strokeWidth={2.5} />
    </span>
  );
}

/** One column: icon on top, visible label underneath — the main control
 *  shape this bar now uses everywhere (see this file's own top doc comment
 *  for the "why now again" history). Was originally used only by a since-
 *  removed wide rendering, unused for a while after that (only tooltip-only
 *  `CompactCallControlButton` remained), then reactivated and reworked
 *  here per a later explicit follow-up request.
 *
 *  Built with `React.forwardRef` and a `...rest` spread — same reasoning as
 *  `CompactCallControlButton`'s own doc comment just below gives for why
 *  that one needs it: this button has to compose correctly as either a
 *  `Popover`'s trigger child (Keypad clones its own
 *  click/ref/aria-* props onto its immediate child via Radix's
 *  `asChild`/`Slot`) or a plain button with native attributes
 *  (`disabled` on Record) — a fixed named-prop list would silently drop
 *  whichever of those it didn't explicitly declare. `label` itself no
 *  longer needs to reach a `Tooltip` the way it used to (that's now this
 *  button's own always-visible text, not hover-only content), so unlike
 *  `CompactCallControlButton`, most call sites below no longer wrap this in
 *  one at all — see each call site's own comment for the one exception
 *  (Record, which still has genuinely EXTRA hover content beyond its
 *  label: why it's disabled). */
const WideCallControlButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    icon: React.ReactNode;
    label: string;
    /** Tints icon+label the same blue "selected" treatment lyra-ui's own
     *  active states already use, once this control is toggled on (Hold/
     *  Mute/Mask/Record/Add video). Omit/`false` for the plain gray look. */
    active?: boolean;
    /** Hang Up doesn't use this component at all (see this file's own top
     *  doc comment for why it's excluded) — kept for parity with
     *  `CompactCallControlButton`'s own identical prop in case a future
     *  critical-styled control besides Hang Up ever needs this shape. */
    critical?: boolean;
    /** Same darker-at-rest treatment as `CompactCallControlButton`'s own
     *  `strong` prop — Mute/Add video pass this, matching the reference
     *  screenshot's visibly darker icons for that pair. */
    strong?: boolean;
    /** Same `ghost`/`outline` swap as `CompactCallControlButton`'s own
     *  `variant` prop — Mute/Add video pass `"outline"`, every other
     *  control keeps the default plain `ghost` look. */
    variant?: "ghost" | "outline";
  }
>(({ icon, label, active, critical, strong, variant = "ghost", className, ...rest }, ref) => {
  return (
    <Button
      ref={ref}
      variant={variant}
      className={cn(
        // Per explicit follow-up request/reference screenshot ("make the
        // voice controls larger"): `h-auto w-20` (unchanged from this
        // component's original wide-rendering sizing) plus `gap-1.5`/
        // `py-2` (was `gap-1`/`py-1.5`) for a bit more breathing room
        // around the now-larger icon (`h-5 w-5` at each call site below,
        // was `h-4 w-4` to match `CompactCallControlButton`'s icon-only
        // sizing) and the visible label text beneath it.
        "h-auto w-20 shrink-0 flex-col gap-1.5 rounded-lyra-sm px-1 py-2",
        critical
          ? "text-lyra-status-critical-strong hover:bg-lyra-status-critical-subtle hover:text-lyra-status-critical-strong active:bg-lyra-status-critical-medium"
          : active
          ? "text-lyra-fg-active-strong bg-lyra-bg-active-subtle hover:text-lyra-fg-active-strong"
          : strong
          ? "text-lyra-fg-default hover:text-lyra-fg-default"
          : "text-lyra-fg-secondary hover:text-lyra-fg-default",
        className
      )}
      {...rest}
    >
      {icon}
      <span className="lyra-body-xs w-full truncate text-center">{label}</span>
    </Button>
  );
});
WideCallControlButton.displayName = "WideCallControlButton";

/** Plain 40×40px icon-only button — the icon-only
 *  rendering of Hold/Mask/Record/Keypad/Consult/Mute/Add video/
 *  End Call once this bar's own measured width drops below the relevant
 *  breakpoint (`controlsCompact`/`controlsIconOnly`, this file's own top
 *  doc comment). `label` is still required on most call sites, it's just
 *  surfaced via a `Tooltip` at the call site instead of rendered directly
 *  here (Keypad's call site wraps `Tooltip` around the whole `Popover`
 *  instead, per that render site's own comment, since Keypad also needs to
 *  be a `Popover` trigger).
 *
 *  Was briefly UNUSED (every call site had switched to the labeled
 *  `WideCallControlButton` per an earlier follow-up request) — reactivated
 *  per the later request that added the two width-driven breakpoints
 *  above, at a bumped 40px box (was 32px/`h-8 w-8`) matching that
 *  request's own explicit sizing ask.
 *
 *  Built with `React.forwardRef` and a `...rest` spread (rather than a
 *  fixed named-prop list) specifically so it composes correctly as either a
 *  `Tooltip`'s or a `Popover`'s trigger child: both clone extra props
 *  (event handlers, a `ref` for position measurement, `aria-*` state) onto
 *  their immediate child via Radix's `asChild`/`Slot` mechanism, which only
 *  reaches the real DOM `<button>` if this component actually forwards a
 *  `ref` and spreads through whatever it's handed — a plain, non-forwardRef
 *  function component only works for `onClick` because that name happens
 *  to already be a named prop; a hover-only prop like `onPointerEnter`
 *  (which `Tooltip` needs) would be silently dropped the same way a `ref`
 *  would. */
const CompactCallControlButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    icon: React.ReactNode;
    active?: boolean;
    critical?: boolean;
    /**
     * Per explicit request ("make the mute and video icons darker"): swaps
     * this button's own DEFAULT (non-active, non-critical) resting color
     * from `fg-secondary` (60% opacity — this bar's usual resting-state
     * gray, still used by every other control here) to `fg-default` (80%
     * opacity) — the SAME token every one of these buttons already promotes
     * to on hover/focus (see the plain `else` branch below), just applied
     * at rest instead of only on interaction. Both are existing lyra-ui
     * neutral-text tiers (see lyra-tokens.css), not one-off colors, so this
     * stays inside the request's own "keep the same styling for lyra-ui"
     * instruction. Ignored once `active`/`critical` is true — those already
     * render in their own (even stronger) blue/red, so there's nothing left
     * for this to darken further. Mute and Video are the two call sites
     * that pass this below; every other control keeps the plain resting
     * `secondary` gray unchanged.
     */
    strong?: boolean;
    /**
     * Per explicit request ("make the mute / video buttons outline icon
     * buttons"): lets Mute/Video opt into `Button`'s real `"outline"`
     * variant (a bordered, `bg-lyra-bg-control` surface) instead of this
     * component's own default `"ghost"` (transparent until hover) — every
     * other control here (Hold/Mask/Record/Keypad/Consult) omits this
     * and keeps the existing plain `ghost` look unchanged. The `active`/
     * `critical`/`strong` tint classes above are unaffected either way —
     * they already override `outline`'s own default `bg`/`text` tokens via
     * `cn()`'s tailwind-merge the same way they already override `ghost`'s.
     */
    variant?: "ghost" | "outline";
  }
>(({ icon, active, critical, strong, variant = "ghost", className, ...rest }, ref) => {
  return (
    <Button
      ref={ref}
      variant={variant}
      size="icon"
      aria-pressed={critical ? undefined : active}
      className={cn(
        // 40px (`Button`'s own "icon-xl" size token) — per explicit
        // request ("...icon only buttons and 40px").
        "h-10 w-10 shrink-0 rounded-lyra-sm",
        critical
          ? "text-lyra-status-critical-strong hover:bg-lyra-status-critical-subtle hover:text-lyra-status-critical-strong active:bg-lyra-status-critical-medium"
          : active
          ? "text-lyra-fg-active-strong bg-lyra-bg-active-subtle hover:text-lyra-fg-active-strong"
          : strong
          ? "text-lyra-fg-default hover:text-lyra-fg-default"
          : "text-lyra-fg-secondary hover:text-lyra-fg-default",
        className
      )}
      {...rest}
    >
      {icon}
    </Button>
  );
});
CompactCallControlButton.displayName = "CompactCallControlButton";

/** Plain 3x4 dialpad — Keypad's own popover body, shared by both the wide
 *  and compact renderings. Each digit press just appends to this popover's
 *  own local display (no real DTMF tone/signal to send in this prototype);
 *  `Clear` resets it. Closes on outside click/Escape like any other plain,
 *  uncontrolled `Popover`. */
function DialPad() {
  const [digits, setDigits] = useState("");
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
  return (
    <div className="flex flex-col gap-3 p-3 w-[220px]">
      <div className="lyra-body-md-emphasis text-lyra-fg-default text-center min-h-[24px] tracking-wider">
        {digits || <span className="text-lyra-fg-secondary">Enter digits</span>}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {keys.map((key) => (
          <Button
            key={key}
            variant="outline"
            className="h-10 w-full lyra-body-md-emphasis"
            onClick={() => setDigits((d) => d + key)}
          >
            {key}
          </Button>
        ))}
      </div>
      <Button variant="ghost" size="sm" onClick={() => setDigits("")} disabled={!digits}>
        Clear
      </Button>
    </div>
  );
}

/** A row `ConferencePicker` (just below) lists under any of its three tabs
 *  — an avatar (initials over `CREATE_NEW_AGENTS`' own real per-agent
 *  `avatarClassName`, or a flat neutral tint for a skill queue, which has
 *  no such per-record color), a name, and a subtitle (an agent's real
 *  `role`, or a fixed "Skill queue" label). Deliberately NOT the full
 *  `CreateNewOutboundContact` shape `create-new.tsx`'s own Outbound picker
 *  uses — this popover has no channel/phone/status logic to drive, just
 *  "who am I looking at, who do I tap." */
interface ConferencePickerPerson {
  id: string;
  name: string;
  subtitle: string;
  avatarClassName: string;
  /** Whether this pick is a real agent/skill (`true`, every row from the
   *  Favorites/Agents/Skills tabs below) or a raw dialed number (`false`,
   *  the Dial Pad's own synthesized `dialedPerson`) — carried through
   *  `onSelect` → `VoiceCallConsult.isInternalAgent` → the merged
   *  `CallColleague.isInternalAgent` this bar's own roster already reads
   *  (that field's own doc comment, below) to decide whether a row gets a
   *  Transfer icon. Required (not optional) specifically so every NEW
   *  `ConferencePickerPerson` source added later has to make this call
   *  explicitly rather than silently defaulting to "agent" — a confirmed
   *  bug report ("ensure that an outbound to a generic phone number does
   *  not have a transfer icon... Transfer is only relevant to another
   *  agent or skill"): `handleMergeConsult` used to drop this distinction
   *  entirely, so a colleague added via a completed CONSULT (any of these
   *  three tabs, including a Dial Pad number) always read as `isInternalAgent
   *  ?? true` once merged — correct for the seed/demo data (which sets this
   *  field directly), wrong for the real live flow. */
  isInternalAgent: boolean;
}

/** "Favorites" — per explicit request ("no real multi-party state"), this
 *  isn't a real favorited-contacts list (there's nowhere in this app that
 *  lets an agent actually favorite/unfavorite a colleague for THIS
 *  picker specifically — `create-new.tsx`'s own Favorites group is a
 *  separate, unrelated piece of state for the Outbound flow). Just the
 *  first few real `CREATE_NEW_AGENTS` records, standing in for "people
 *  this agent conferences in often" — same "real data, decorative
 *  wiring" convention `EMAIL_FOCUS_*` (agent-next-gen-email-focus-card.tsx)
 *  already follows for its own hand-picked mock content. */
const CONFERENCE_FAVORITES: ConferencePickerPerson[] = CREATE_NEW_AGENTS.slice(0, 4).map((agent) => ({
  id: agent.id,
  name: agent.name,
  subtitle: agent.role,
  avatarClassName: agent.avatarClassName,
  isInternalAgent: true,
}));
/** "Agents" — a wider slice of the same real roster, per explicit request
 *  ("same as the reference and our own 'Add Participant' icon"), not a
 *  disjoint invented list. Capped at 8 (not all 100) — this is a small
 *  popover, not `create-new.tsx`'s own full paginated Agents group. */
const CONFERENCE_AGENTS: ConferencePickerPerson[] = CREATE_NEW_AGENTS.slice(0, 8).map((agent) => ({
  id: agent.id,
  name: agent.name,
  subtitle: agent.role,
  avatarClassName: agent.avatarClassName,
  isInternalAgent: true,
}));
/** The FULL real roster (not the 8-item idle slice above) — only ever read
 *  once an agent actually types something into the new Agents/Skills search
 *  field below (`ConferencePicker`'s own `trimmedSearch`). Per explicit
 *  follow-up request ("add a search field for Agents, Skills in the
 *  transfer popup"), same "idle shows a short curated slice, searching
 *  widens to the real full pool" convention `create-new.tsx`'s own Outbound
 *  picker already establishes (rule #12 there) — a search box that could
 *  only ever filter within the same 8 pre-picked agents would be close to
 *  useless. */
const CONFERENCE_ALL_AGENTS: ConferencePickerPerson[] = CREATE_NEW_AGENTS.map((agent: any) => ({
  id: agent.id,
  name: agent.name,
  subtitle: agent.role,
  avatarClassName: agent.avatarClassName,
  isInternalAgent: true,
}));
/** "Skills" — hand-authored, matching the same skill-name vocabulary
 *  already used elsewhere in this app (`EMAIL_FOCUS_*`'s own `skillName`
 *  values, `ContactHistoryEntry.skillName`) rather than a third,
 *  disconnected pool — a skill queue has no individual "agent" behind it
 *  to add by name, so `subtitle` is just a fixed "Skill queue" label and
 *  `avatarClassName` is one flat neutral tint for all of them (no
 *  per-record color the way a real agent roster has). */
const CONFERENCE_SKILLS: ConferencePickerPerson[] = [
  "General Support",
  "Billing",
  "Technical Support",
  "Sales",
  "Escalations",
].map((name) => ({
  id: `skill-${name.toLowerCase().replace(/\s+/g, "-")}`,
  name,
  subtitle: "Skill queue",
  avatarClassName: "bg-lyra-bg-surface-canvas text-lyra-fg-secondary",
  isInternalAgent: true,
}));

type ConferenceTabKey = "favorites" | "agents" | "skills";

/** Conference's own popover body — Favorites/Agents/Skills tabs over a row
 *  list built from the reference app's own `AgentRow`/`SkillRow`
 *  (`ConsultTransferPopover.tsx`): a `ListItem static` (no whole-row click —
 *  matches that reference exactly, right down to reusing its component)
 *  with a leading avatar, name/subtitle, and a trailing cluster of real
 *  `ActionIconButton`s — Call, Chat, Transfer — per a later explicit
 *  follow-up request ("hover in the conference popup shows call or chat
 *  icons, transfer icons ... match the stoker-agent-test conference popup
 *  flow and behavior"). Skills rows drop Chat (no individual person to
 *  message), same as `SkillRow`'s own Call/Transfer-only trailing cluster.
 *  Only Call does anything real here — it's this popover's one actual job
 *  (`onSelect`, starting the consult-then-merge flow below) — Chat/Transfer
 *  are decorative toasts, matching this app's own standing "not wired up
 *  yet" convention for every other not-yet-real action (including this
 *  app's OWN existing Transfer buttons elsewhere, agent-next-gen-
 *  transcript.tsx/channel-row.tsx) rather than inventing real behavior for
 *  either one here. `overflowMenu` on `TabList` per this repo's own
 *  standing rule (CONTRIBUTING.md — every `TabList` gets it, no
 *  exceptions) — `w-[440px]` (was `w-72`/288px, briefly `w-96`/384px) per
 *  an earlier explicit follow-up request ("make the conference popup wide
 *  enough to show all three tabs") is what actually keeps it from needing
 *  that overflow behavior in practice. `TabList`'s "N More" collapse isn't
 *  a content-fit measurement at all — it's a flat `wrapRef` width ≤400px
 *  check (`tabs.tsx`'s own `TAB_LIST_COMPACT_COLLAPSE_WIDTH`/`isNarrow`),
 *  so `w-96` (384px) still collapsed despite comfortably fitting all three
 *  labels — it was simply under the 400px line, full stop. `w-[440px]`
 *  matches the reference app's own identical fix for its Conference
 *  popover once ITS tab count changed (`LiveVoiceCallBar.tsx`'s
 *  `popoverClassName="z-[9999] w-[440px]"` — "wider than the default
 *  360px... that row still doesn't fit the default width"), not a value
 *  picked fresh here. */
// Believable delay for the new "Connecting to {name}..." step below — same
// scale/naming convention `VoiceCallControls`' own `HANG_UP_HOLD_MS`/
// `HANG_UP_EXIT_MS` already use for their fake-async hang-up transition,
// just module-level here since `ConferencePicker` is its own top-level
// component, not a local const inside `VoiceCallControls`'s body.
const CONSULT_CONNECTING_MS = 1500;

// This picker's own multi-step setup flow, per explicit follow-up request
// ("When an agent or skill or dialpad number is selected from the
// consult/transfer popup, include the need to select a skill and show the
// connection animation before the call connects"): picking someone used to
// call `onSelect` immediately and synchronously — no skill assignment, no
// sense that a real call is being placed. `"list"` is the original
// Favorites/Agents/Skills tab view (unchanged); `"select-skill"` and
// `"connecting"` are new, and REPLACE that view while active rather than
// layering on top of it — same "one popover, one view at a time" shape the
// bar's own `ConsultBanner` already uses in place of its normal controls.
// Deliberately local to THIS component, not lifted to `VoiceCallControls` —
// it's purely about HOW this picker gets to a final selection, not a
// decision any caller needs visibility into; `onSelect` (below) still only
// ever fires once, at the very end, with the exact same meaning/shape it
// always has ("the agent is now consulting/transferring to this person") —
// callers need no changes at all.
type ConsultSetupStep =
  | { stage: "list" }
  | { stage: "select-skill"; person: ConferencePickerPerson }
  | { stage: "connecting"; person: ConferencePickerPerson }
  /** The "Dial Pad" row's own screen — per explicit follow-up request
   *  ("make the dialpad row in the consult popup work. use the dialpad
   *  flow and behavior of the new outbound flow"): a `PhoneInput` +
   *  "Outbound Skill" `Select` + a "Call" button, the same shape lyra-ui's
   *  own `CreateNew` (New Outbound) dialpad group screen already uses —
   *  confirmed via follow-up Q&A to land in the SAME "Connecting to
   *  {number}..." stage every other pick already goes through (not New
   *  Outbound's own inline button-spinner treatment), so a dialed number
   *  behaves identically to picking a real Favorites/Agents/Skills row
   *  from here on. */
  | { stage: "dialpad" };

function ConferencePicker({
  onSelect,
  joinableCall,
  onJoinCall,
  skillOptions,
  onTransfer,
}: {
  onSelect: (person: ConferencePickerPerson) => void;
  /** Cold transfer straight to this row's person — no consult step first.
   *  See `VoiceCallControls`'s own `handleColdTransfer` doc comment. */
  onTransfer: (person: ConferencePickerPerson) => void;
  /** See `VoiceCallControlsProps.joinableCall`'s own doc comment — the one
   *  other live voice call (a customer call from an agent's own popover, or
   *  vice versa) this popover offers a one-click "Join call" shortcut for,
   *  instead of only ever being able to call someone NEW via the tabs
   *  below. */
  joinableCall?: { id: string; name: string };
  onJoinCall?: (interactionId: string) => void;
  /** Populates the new "Select Outbound Skill" step's own `Select` (see
   *  `ConsultSetupStep`'s own doc comment) — same `{value, label}[]` shape
   *  `AddChannelAdHocButton` already takes as a prop (agent-next-gen-add-
   *  channel-button.tsx), reused here rather than importing a fresh list:
   *  each page passes its own existing `OUTBOUND_CONFIG.skillOptions`
   *  straight through (`VoiceCallControlsProps.skillOptions`'s own doc
   *  comment). */
  skillOptions: { value: string; label: string }[];
}) {
  const [tab, setTab] = useState<ConferenceTabKey>("favorites");
  const isSkillsTab = tab === "skills";
  const isFavoritesTab = tab === "favorites";
  // See `ConsultSetupStep`'s own doc comment.
  const [setupStep, setSetupStep] = useState<ConsultSetupStep>({ stage: "list" });
  const [skillId, setSkillId] = useState(skillOptions[0]?.value ?? "");
  // Dial Pad's own number field — same `PhoneValue` shape (`countryCode` +
  // raw `number` digits) `PhoneInput` itself uses, so there's no local
  // re-shaping of what it hands back on every keystroke. `dialAttempted`
  // mirrors `create-new.tsx`'s own `phoneDialAttempted` — forces the
  // field's validation error to show the moment "Call" is pressed with an
  // incomplete number, rather than only after it's blurred.
  const [dialPhone, setDialPhone] = useState<PhoneValue>({ countryCode: "us", number: "" });
  const [dialAttempted, setDialAttempted] = useState(false);
  const dialCountry =
    PHONE_COUNTRIES.find((c: PhoneCountry) => c.code === dialPhone.countryCode) ?? PHONE_COUNTRIES[0];
  const isDialNumberValid = isPhoneNumberComplete(dialPhone.number, dialCountry);
  const handleDialNumber = () => {
    if (!isDialNumberValid) {
      setDialAttempted(true);
      return;
    }
    const dialedPerson: ConferencePickerPerson = {
      // Namespaced so it can never collide with a real roster id — same
      // `adhoc:` convention `create-new.tsx`'s own ad-hoc contact uses.
      id: `adhoc:${dialCountry.dial}${dialPhone.number}`,
      name: formatPhoneForDisplay(`${dialCountry.dial}${dialPhone.number}`),
      subtitle: "Dialed number",
      // `bg-lyra-bg-primary`/`text-lyra-fg-on-primary` — per explicit
      // follow-up request ("don't allow a white avatar, or any avatar
      // color that is too close to the background colors across the
      // project"): the old `bg-lyra-bg-surface-container-subtle` neutral
      // tint is the SAME token this bar's own cards/popovers already use
      // for their background, so that avatar circle was literally
      // invisible against them. This is the same solid, high-contrast
      // pairing the main identity avatar (this file's own no-contact-match
      // fallback) already uses for an identity with no other real color of
      // its own — reused, not a new one-off color.
      avatarClassName: "bg-lyra-bg-primary text-lyra-fg-on-primary",
      // Per explicit request ("ensure that an outbound to a generic phone
      // number does not have a transfer icon... Transfer is only relevant
      // to another agent or skill") — a raw dialed number is never a real
      // colleague to hand the call off to.
      isInternalAgent: false,
    };
    setSetupStep({ stage: "connecting", person: dialedPerson });
  };
  // Fires the REAL, external `onSelect` once the "Connecting..." stage has
  // played out — this is the only place that prop is ever called now (the
  // Call button below no longer calls it directly), so every existing
  // caller's own `onSelect` handler (closes the popover, sets `consult`,
  // holds the primary customer — unchanged) still fires at exactly the
  // moment the agent should land in `ConsultBanner`, just a beat later than
  // before. Re-fires (harmlessly re-running the same timeout) if `onSelect`
  // itself is ever a new function reference mid-flight — keyed on
  // `setupStep` instead would risk calling a stale closure.
  useEffect(() => {
    if (setupStep.stage !== "connecting") return;
    const timeout = window.setTimeout(() => onSelect(setupStep.person), CONSULT_CONNECTING_MS);
    return () => window.clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setupStep]);
  // Per explicit follow-up request ("add a search field for Agents, Skills
  // in the transfer popup") — Favorites intentionally has no search box of
  // its own (it's already just 4 hand-picked people, nothing to search),
  // so `search` only has any effect on the other two tabs; reset to "" on
  // every tab switch so a term typed under Agents doesn't silently carry
  // over and look like it's filtering Skills too.
  const [search, setSearch] = useState("");
  // Inline "Transfer?" confirm for the cold-transfer icon below — per
  // explicit request ("add in a confirmation to confirm transfer"),
  // answered as a lightweight inline flip rather than a second popover:
  // the Transfer icon itself swaps for a label + Check/X pair (same
  // established idiom `ParticipantRow`'s own Drop confirm already uses in
  // this file), auto-clearing after a few seconds if never confirmed. Only
  // one row can be armed at a time — a plain id, not a Set.
  const [confirmingTransferId, setConfirmingTransferId] = useState<string | null>(null);
  useEffect(() => {
    if (!confirmingTransferId) return;
    const timeout = window.setTimeout(() => setConfirmingTransferId(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [confirmingTransferId]);
  const trimmedSearch = search.trim().toLowerCase();
  const matchesSearch = (person: ConferencePickerPerson) =>
    person.name.toLowerCase().includes(trimmedSearch) || person.subtitle.toLowerCase().includes(trimmedSearch);
  const people = trimmedSearch
    ? (tab === "agents" ? CONFERENCE_ALL_AGENTS : CONFERENCE_SKILLS).filter(matchesSearch)
    : tab === "favorites"
      ? CONFERENCE_FAVORITES
      : tab === "agents"
        ? CONFERENCE_AGENTS
        : CONFERENCE_SKILLS;
  // Dial Pad — per explicit follow-up request ("make the dialpad row in
  // the consult popup work. use the dialpad flow and behavior of the new
  // outbound flow"): same `PhoneInput` + "Outbound Skill" `Select` shape
  // lyra-ui's own `CreateNew` (New Outbound) dialpad group screen already
  // uses, reused rather than reinvented — see CONTRIBUTING.md §1. Replaces
  // the tabs/list view outright, same "one popover, one view" shape every
  // other `ConsultSetupStep` stage already follows.
  if (setupStep.stage === "dialpad") {
    return (
      <div
        className="flex w-[440px] flex-col gap-4 p-4"
        onKeyDown={(e) => {
          // `PhoneInput` has no `onKeyDown`/`onSubmit` prop of its own —
          // same reasoning `create-new.tsx`'s own Enter-to-dial comment
          // gives — caught here via ordinary DOM bubbling instead.
          if (e.key === "Enter") {
            e.preventDefault();
            handleDialNumber();
          }
        }}
      >
        <PhoneInput value={dialPhone} onChange={setDialPhone} forceShowError={dialAttempted} />
        <Select
          label="Outbound Skill"
          placeholder="Select Outbound Skill"
          value={skillId || undefined}
          onValueChange={setSkillId}
          options={skillOptions}
        />
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="md" onClick={() => setSetupStep({ stage: "list" })}>
            Cancel
          </Button>
          <Button variant="default" size="md" onClick={handleDialNumber}>
            Call
          </Button>
        </div>
      </div>
    );
  }
  // "Select Outbound Skill" — only for an Agent/Favorites pick (see the
  // Call button's own `onClick` below for why a Skills-tab pick skips this
  // entirely: that selection already IS the skill, asking again would be
  // pure redundancy). Replaces the tabs/list view outright rather than
  // layering over it — same "one popover, one view" shape `ConsultBanner`
  // already uses in place of this bar's normal controls once a consult
  // starts.
  if (setupStep.stage === "select-skill") {
    const { person } = setupStep;
    return (
      <div className="flex flex-col w-[440px] gap-4 p-4">
        <div className="flex items-center gap-3">
          <div
            className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full lyra-body-sm-emphasis", person.avatarClassName)}
            aria-hidden="true"
          >
            {initialsFor(person.name)}
          </div>
          <div className="min-w-0">
            <div className="lyra-body-md-emphasis truncate text-lyra-fg-primary">{person.name}</div>
            <div className="lyra-body-sm truncate text-lyra-fg-secondary">{person.subtitle}</div>
          </div>
        </div>
        {/* Same "Outbound Skill" field (label/placeholder/shape) the Quick
            Dial/`AddChannelAdHocButton` flow already uses (agent-next-gen-
            add-channel-button.tsx) — reused, not reinvented, for the same
            "assign a skill before a call connects" moment. */}
        <Select
          label="Outbound Skill"
          placeholder="Select Outbound Skill"
          value={skillId || undefined}
          onValueChange={setSkillId}
          options={skillOptions}
        />
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="md" onClick={() => setSetupStep({ stage: "list" })}>
            Cancel
          </Button>
          <Button variant="default" size="md" onClick={() => setSetupStep({ stage: "connecting", person })}>
            Connect
          </Button>
        </div>
      </div>
    );
  }
  // "Connecting..." — the `useEffect` above fires the real `onSelect` after
  // `CONSULT_CONNECTING_MS`, which is what actually closes this popover and
  // lands the agent in `ConsultBanner`; nothing here does that itself, so
  // there's no Cancel at this stage (same "no backing out once underway"
  // the bar's own hang-up spinner already follows).
  if (setupStep.stage === "connecting") {
    const { person } = setupStep;
    return (
      <div className="flex w-[440px] flex-col items-center justify-center gap-3 p-8">
        <Spinner variant="circle" size="md" label="Connecting" />
        <div className="lyra-body-md text-lyra-fg-secondary">Connecting to {person.name}...</div>
      </div>
    );
  }
  return (
    <div className="flex flex-col w-[440px]">
      {/* "Join live call" — per explicit request ("a user has called an
          agent individually and later decides to add them into a
          conference"): sits ABOVE the Favorites/Agents/Skills tabs (not a
          fourth tab, not buried in the list) since it's a fundamentally
          different kind of action from the rest of this popover — every
          row below calls someone NEW, this one bridges a call that's
          ALREADY live elsewhere. `divider` left at its own default `true`
          (unlike the per-person rows further down, which explicitly turn
          it off) so this reads as its own distinct section, separated from
          the tabs below exactly the way the Dial Pad row already separates
          itself from the scrollable list under it. `Merge` — the same icon
          the "Merge Calls" kebab item and the "Merged call" roster badge
          already use for this identical bridge+conference-fold mechanism
          (`onJoinCall` is the caller's own `handleJoinLiveCall`) — not a
          new glyph for what's functionally the same action reached from a
          second entry point. */}
      {joinableCall && onJoinCall && (
        <ListItem
          static
          className="px-3 py-2"
          leading={
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lyra-accent-teal-soft text-lyra-accent-teal-strong lyra-body-sm-emphasis"
              aria-hidden="true"
            >
              {initialsFor(joinableCall.name)}
            </div>
          }
          title={joinableCall.name}
          subtitle="Live call"
          trailing={
            <Button size="sm" variant="outline" onClick={() => onJoinCall(joinableCall.id)}>
              <Merge className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              Join call
            </Button>
          }
        />
      )}
      <TabList overflowMenu className="px-2 pt-2">
        <Tab active={tab === "favorites"} onClick={() => { setTab("favorites"); setSearch(""); }}>Favorites</Tab>
        <Tab active={tab === "agents"} onClick={() => { setTab("agents"); setSearch(""); }}>Agents</Tab>
        <Tab active={tab === "skills"} onClick={() => { setTab("skills"); setSearch(""); }}>Skills</Tab>
      </TabList>
      {/* Search — per explicit follow-up request ("add a search field for
          Agents, Skills in the transfer popup"), Favorites-only excluded
          (see `search`'s own doc comment above). Matches name OR subtitle
          (role/"Skill queue"), same case-insensitive substring check
          `create-new.tsx`'s own Outbound picker uses for its contact
          search. Idle-favorites-vs-search-widens-the-pool split mirrors
          that same file's rule #12 — see `CONFERENCE_ALL_AGENTS`'s own doc
          comment for the "why" on the Agents side specifically. */}
      {!isFavoritesTab && (
        <div className="px-2 pt-2">
          <SearchInput
            size="sm"
            value={search}
            onValueChange={setSearch}
            placeholder={`Search ${isSkillsTab ? "skills" : "agents"}`}
          />
        </div>
      )}
      {/* Dial Pad — per explicit request/reference screenshot: its own
          full-width row directly under the tabs, outside the scrollable
          Favorites/Agents/Skills list below (so it never scrolls away) and
          separated from it by `ListItem`'s own bottom divider (`divider`
          left at its default `true` here — every row inside the list below
          explicitly passes `divider={false}` instead, since those read as
          one continuous block). Now wired to the "dialpad" setup step —
          per a later explicit follow-up ("make the dialpad row in the
          consult popup work") — resetting the number/skill fields fresh
          every time it's opened, same as tapping a real person's Call
          icon resets `skillId` below. */}
      <ListItem
        leading={<Grid3x3 className="h-5 w-5 text-lyra-fg-secondary" strokeWidth={1.5} aria-hidden="true" />}
        title="Dial Pad"
        trailing={<ChevronRight className="h-4 w-4 text-lyra-fg-secondary" strokeWidth={1.5} aria-hidden="true" />}
        onClick={() => {
          setDialPhone({ countryCode: "us", number: "" });
          setDialAttempted(false);
          setSkillId(skillOptions[0]?.value ?? "");
          setSetupStep({ stage: "dialpad" });
        }}
      />
      <div className="flex flex-col max-h-64 overflow-y-auto py-1">
        {people.map((person) => (
          <ListItem
            key={person.id}
            static
            divider={false}
            className="px-3 py-2"
            leading={
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full lyra-body-sm-emphasis",
                  person.avatarClassName
                )}
                aria-hidden="true"
              >
                {initialsFor(person.name)}
              </div>
            }
            title={person.name}
            subtitle={person.subtitle}
            trailing={
              <div className="flex items-center gap-0.5">
                {/* No longer calls `onSelect` directly — per `ConsultSetupStep`'s
                    own doc comment, a Skills-tab pick already IS the skill
                    (straight to "Connecting..."), while an Agent/Favorites
                    pick still needs the new "Select Outbound Skill" step
                    first. `onSelect` itself fires later, once the
                    "connecting" stage's own timer elapses. */}
                <ActionIconButton
                  size="sm"
                  title={`Consult with ${person.name}`}
                  onClick={() => {
                    if (isSkillsTab) {
                      setSetupStep({ stage: "connecting", person });
                      return;
                    }
                    setSkillId(skillOptions[0]?.value ?? "");
                    setSetupStep({ stage: "select-skill", person });
                  }}
                >
                  <Phone className="h-4 w-4" strokeWidth={1.5} />
                </ActionIconButton>
                {!isSkillsTab && (
                  <ActionIconButton size="sm" title={`Chat with ${person.name}`}>
                    <MessageSquare className="h-4 w-4" strokeWidth={1.5} />
                  </ActionIconButton>
                )}
                {confirmingTransferId === person.id ? (
                  <span className="flex items-center gap-0.5">
                    <span className="lyra-body-xs text-lyra-fg-secondary whitespace-nowrap px-1">Transfer?</span>
                    <ActionIconButton
                      size="sm"
                      title={`Confirm transfer to ${person.name}`}
                      onClick={() => {
                        setConfirmingTransferId(null);
                        onTransfer(person);
                      }}
                    >
                      <Check className="h-4 w-4 text-lyra-status-critical-strong" strokeWidth={2} />
                    </ActionIconButton>
                    <ActionIconButton size="sm" title="Cancel" onClick={() => setConfirmingTransferId(null)}>
                      <X className="h-4 w-4" strokeWidth={2} />
                    </ActionIconButton>
                  </span>
                ) : (
                  <ActionIconButton
                    size="sm"
                    title={`Transfer to ${person.name}`}
                    onClick={() => setConfirmingTransferId(person.id)}
                  >
                    {/* Per explicit request ("separate the consult icon
                        from a cold-transfer icon... the same arrow from
                        consult but only the arrow"): a bare `ArrowRight`,
                        not the person+arrow `TransferIcon` composite this
                        used to share with the real "Consult" action above
                        — same `h-4 w-4`/`strokeWidth={1.5}` as this row's
                        own Phone/MessageSquare icons. */}
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </ActionIconButton>
                )}
              </div>
            }
          />
        ))}
      </div>
    </div>
  );
}

/** A colleague actually merged into this call — ported from the reference
 *  app's identical `CallColleague` (`LiveVoiceCallBar.tsx`), narrowed to
 *  just `id`/`name`: this bar has no real per-participant hold/transfer
 *  (still one shared Hold button for the whole call — see this file's own
 *  top doc comment on why every control here stays decorative/whole-call),
 *  so `isOnHold`/`sourceSkillName`/`isCustomer` weren't ported — nothing
 *  here would ever read them. */
export interface CallColleague {
  id: string;
  name: string;
  /** Row-level hold for JUST this one colleague — ported from the
   *  reference's identical `CallColleague.isOnHold`/`onToggleColleagueHold`.
   *  Independent of the primary customer's own hold (`onHold`/`setOnHold`
   *  below) and of every OTHER colleague's — each participant pill in the
   *  strip (`ParticipantChip`, below) holds/resumes only the one person it
   *  represents. The bar's own main Hold button still holds/resumes
   *  EVERYONE at once (see `handleHoldClick` below) — same "one bulk
   *  action, plus independent per-person overrides afterward" relationship
   *  the reference's `toggleVoiceCallHold`/`togglePrimaryOnlyHold`/
   *  `toggleVoiceCallColleagueHold` establish. */
  isOnHold: boolean;
  /** Whether this colleague is an internal agent/skill queue (headset
   *  avatar) vs. a plain external number merged into the conference via the
   *  Dial Pad (initials avatar) — per explicit follow-up request (a seeded
   *  test conference mixing agents/skills/dialpad numbers: "why does this
   *  phone number have a headset icon?"). Optional, defaulting to `true`
   *  wherever it's read (`ParticipantRow`'s own call site, below) — every
   *  colleague this bar has ever actually produced up to now came from
   *  `ConferencePicker`'s Favorites/Agents/Skills tabs, so defaulting to
   *  `true` keeps every existing caller's behavior unchanged; only a
   *  caller that explicitly seeds a non-agent colleague (e.g. test data)
   *  needs to pass `false`. */
  isInternalAgent?: boolean;
}

/** A private, pre-merge consult in progress — ported from the reference
 *  app's identical `VoiceCallConsult`. `undefined` means "not consulting
 *  right now," same convention. Narrowed the same way `CallColleague` is
 *  above (no `sourceSkillName`/`isCustomer`/`mergeFromAssignmentId` — this
 *  bar has no skill-routed-to-a-specific-agent distinction, no customer
 *  tab in `ConferencePicker`, and no separate "Active Calls" merge source;
 *  every consult here starts the same way, from the same three tabs). */
interface VoiceCallConsult {
  id: string;
  name: string;
  /** Carried straight through from `ConferencePickerPerson.isInternalAgent`
   *  (that field's own doc comment) to the merged `CallColleague` this
   *  consult becomes on `handleMergeConsult` — whether this pick gets a
   *  Transfer icon once it's a real roster row. */
  isInternalAgent: boolean;
  /** Whether the CONSULT leg itself (not the primary customer) is
   *  currently the one on hold — per explicit follow-up request ("when
   *  consulting with another person need to provide a way to swap and hold
   *  between the consult and the customer"). Always `false` the moment a
   *  consult starts (the consult is "live"/being talked to; the customer
   *  is the one auto-held — see `ConferencePicker`'s own `onSelect`), and
   *  flips in lockstep with the customer's own `onHold` every time either
   *  party's Hold button is pressed (`handleSwapConsult`) — exactly one of
   *  the two is ever held at a time during a consult, never both/neither
   *  (this is what a design critique flagged as "either consult or live
   *  voice call can be active at once, so one or the other automatically
   *  goes on hold... if it's not merged yet" — once merged, each colleague
   *  instead holds independently, see `CallColleague.isOnHold`'s own doc
   *  comment). */
  isOnHold: boolean;
}

/** Shown under the main bar's own controls while a consult is in progress —
 *  replaces the old two-pill `ConsultBanner` (deleted) now that pill-shaped
 *  consult/conference UI is gone from this whole flow. The main bar's own
 *  identity/controls render UNCHANGED above this: its existing Hold/
 *  Resume button already reflects `customerOnHold` correctly (see
 *  `handleSwapConsult`), so this card only needs to represent the ONE
 *  other party — the consult target — instead of re-showing the customer
 *  a second time. Reuses `ParticipantRow`'s existing Hold/Transfer/Drop
 *  actions (the same three `ConsultBanner`'s own consult-target pill
 *  already had), plus the same "Merge call" button as before. No border/
 *  background of its own — per explicit follow-up ("the voice controls
 *  and participant list is within two containers, it only needs one"),
 *  this renders inside the SAME bordered card as the main controls (its
 *  call site supplies the one shared divider/padding for this whole
 *  section), not as a second nested box. Any pre-existing conference
 *  underneath (colleagues merged in before this new consult started)
 *  doesn't need its own label/disclosure here anymore either — the main
 *  identity block's own "Conference" `Tag` and the roster toggle (same
 *  shared section, below this card) already render regardless of whether
 *  a consult is active, so there's nothing left for this card to
 *  duplicate. */
function ConsultCard({
  consultName,
  consultOnHold,
  onToggleHold,
  onTransfer,
  onCancel,
  onMerge,
  trailingControlsPlain,
}: {
  consultName: string;
  consultOnHold: boolean;
  onToggleHold: () => void;
  onTransfer: () => void;
  /** Cancels the consult outright — wired to `ParticipantRow`'s own Drop
   *  action (with its existing inline "Drop {name}?" confirm), replacing
   *  `ConsultBanner`'s old separate "Cancel consult" text button. */
  onCancel: () => void;
  onMerge: () => void;
  /** Same prop/meaning as `VoiceCallControlsProps`'s own (true = narrow
   *  left-rail host) — per explicit follow-up request ("when at the
   *  bottom of screen the merge call button is far too large. For this
   *  width it can be in the same row as the other consult icons at a much
   *  more normal size"): the wide/bottom-bar host now puts "Merge Call" as
   *  a normal, content-width `size="sm"` button at the END of the SAME row
   *  as the Hold/Transfer/Drop icons, instead of its own full-width row
   *  below — that full-width treatment stays for the rail (confirmed via
   *  follow-up Q&A: rail unchanged, bottom-bar only), where the row is
   *  already narrow enough that a separate full-width button reads fine. */
  trailingControlsPlain?: boolean;
}) {
  if (!trailingControlsPlain) {
    return (
      <div className="flex items-center gap-2">
        <ParticipantRow
          label={consultName}
          kind="colleague"
          isInternalAgent
          isOnHold={consultOnHold}
          onToggleHold={onToggleHold}
          onTransfer={onTransfer}
          onHangUp={onCancel}
        />
        <Button variant="default" size="sm" className="shrink-0" onClick={onMerge}>
          Merge Call
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <ParticipantRow
        label={consultName}
        kind="colleague"
        isInternalAgent
        isOnHold={consultOnHold}
        onToggleHold={onToggleHold}
        onTransfer={onTransfer}
        onHangUp={onCancel}
        // Per explicit follow-up request ("in this smaller width I still
        // want to see the consult's name. push the controls under the
        // name to allow the full name to be read"): the rail's own
        // `max-w-[140px]` single-row name cap was truncating a real
        // consult name down to a couple of characters — `stacked` instead
        // gives the name its own full-width line, with Hold/Transfer/Drop
        // moved to a second line below it. See `ParticipantRow`'s own
        // `stacked` doc comment.
        stacked
      />
      <Button variant="default" size="sm" className="w-full justify-center" onClick={onMerge}>
        Merge Call
      </Button>
    </div>
  );
}

/** End Call's own popover content, once there's an actual Leave/End choice
 *  to make (`VoiceCallControls`'s own `showLeaveChoice`) — per explicit
 *  follow-up request ("look at ... Microsoft Teams and other similar apps
 *  for how a user can end a group call, or choose to leave it"). Follows
 *  Zoom's own shape for this exact choice (a single "End" trigger opens a
 *  small two-option pick, no further confirmation layered on top of
 *  picking one) rather than Teams' split-button-with-a-chevron — two plain
 *  stacked `Button`s, no extra paragraph, same minimal "a couple of
 *  buttons, nothing else" shape `ConsultBanner`'s own Cancel/Merge pair
 *  (just above) already uses for an identical "quick, final choice"
 *  moment. "Leave Call" first/`outline` (the lower-stakes, Zoom-style
 *  default), "End Call for Everyone" below it/`destructive` (the
 *  irreversible-for-others one) — deliberately not side-by-side, so this
 *  stays legible at this bar's own narrow (left-nav/floating) widths too,
 *  not just the wide bottom-bar host. */
function EndCallChoiceMenu({
  onLeave,
  onEndForEveryone,
  endForEveryoneDisabled,
}: {
  onLeave: () => void;
  onEndForEveryone: () => void;
  /** Per explicit follow-up request ("if the agent is on hold they are not
   *  able to end the call... They can choose to leave the call when on
   *  hold, but cannot end for everyone if they are on hold"): disables just
   *  "End Call for Everyone" while the agent is self-held — an agent who
   *  isn't actually on the line shouldn't be the one deciding to end it for
   *  everyone else still on it. "Leave Call" stays enabled either way —
   *  that's the agent removing only their own (already self-held) leg,
   *  which is unaffected by them not currently being on the line. */
  endForEveryoneDisabled?: boolean;
}) {
  return (
    <div className="flex w-56 flex-col gap-1.5 p-3">
      <Button variant="outline" size="md" className="w-full justify-center" onClick={onLeave}>
        Leave Call
      </Button>
      <Button
        variant="destructive"
        size="md"
        className="w-full justify-center"
        onClick={onEndForEveryone}
        disabled={endForEveryoneDisabled}
        title={endForEveryoneDisabled ? "Resume the call before ending it for everyone" : undefined}
      >
        End Call for Everyone
      </Button>
    </div>
  );
}

/** One row in the conference roster disclosure (below) and in `ConsultCard`
 *  above — replaces the old pill-shaped `ParticipantChip` (deleted) now
 *  that pill shapes are gone from this whole flow. Same three-way reuse
 *  that component had: "You" gets no actions (an agent can't hold,
 *  transfer, or hang up on themselves), the primary customer gets
 *  `onToggleHold` only, and a colleague gets all three. Every action here
 *  is always visible when its handler is passed — omitting a handler
 *  hides just that one action, and omitting all three renders a fully
 *  READ-ONLY row (see this component's own call sites: the plain-
 *  conference roster passes every handler; the mid-consult peek at an
 *  already-existing conference passes none, per the confirmed "the entire
 *  conference is either on hold or not" rule). `isInternalAgent` swaps the
 *  avatar from initials to a headset glyph — every colleague this bar can
 *  ever produce comes from `ConferencePicker`, so every colleague row
 *  passes this `true`; only the primary customer/"You" rows don't. */
function ParticipantRow({
  label,
  isSelf,
  isInternalAgent,
  isOnHold,
  onToggleHold,
  onTransfer,
  onHangUp,
  onSelect,
  selected,
  kind,
  stacked,
  className,
}: {
  label: string;
  isSelf?: boolean;
  isInternalAgent?: boolean;
  isOnHold?: boolean;
  /** Presence alone gates the Hold/Resume icon — omitted for "You". */
  onToggleHold?: () => void;
  /** Presence alone gates the Transfer icon — only ever passed for a
   *  colleague. Routed through the same inline "Transfer {name}?" Check/X
   *  confirm this row's own Drop already uses (`confirmingAction`, below) —
   *  only fires once that's confirmed, never on the raw click. */
  onTransfer?: () => void;
  /** Presence alone gates the Hang Up (drop) icon — only ever passed for a
   *  colleague. Routed through the same inline "Drop {name}?" Check/X
   *  confirm `ParticipantChip` already had. */
  onHangUp?: () => void;
  /** Makes the row itself clickable — used only by a merged-call row
   *  (`VoiceCallControls`'s own `mergedInteractions` rendering) to switch
   *  which bridged customer is focused. Omitted everywhere else. */
  onSelect?: () => void;
  /** Highlights this row as the currently-focused merged customer. Only
   *  meaningful alongside `onSelect`. */
  selected?: boolean;
  /** Which roster group this row belongs to — tints the avatar bubble so a
   *  "Conference" colleague and a "Merge Calls" bridged customer read as
   *  two different kinds of thing at a glance. Omitted (plain neutral
   *  avatar) for "You"/the primary customer, which aren't part of either
   *  group. */
  kind?: "colleague" | "merged";
  /** Puts the name on its own full-width line and the action icons on a
   *  second line below it (indented under the avatar), instead of sharing
   *  one row — per explicit follow-up request ("in this smaller width I
   *  still want to see the consult's name. push the controls under the
   *  name to allow the full name to be read"): only `ConsultCard`'s own
   *  narrow-rail rendering passes this, where the row's single-line
   *  `max-w-[140px]` name cap (the default layout's own doc comment,
   *  below) was truncating a real name down to a couple of characters —
   *  the roster list (both hosts) keeps the default single-row layout,
   *  where pinning icons to the row's right edge already reads cleanly
   *  since those rows are rarely this width-starved. */
  stacked?: boolean;
  className?: string;
}) {
  const canExpand = !!onToggleHold || !!onTransfer || !!onHangUp;
  // Was a plain `confirming` boolean (Drop only) — widened to also cover
  // Transfer's own inline confirm (per explicit request, "add in a
  // confirmation to confirm transfer"), since a colleague row can show
  // both icons and only one confirm should ever be showing at a time.
  // Auto-clears after a few seconds unconfirmed, same "lightweight inline
  // confirm, not a popover" answer used everywhere else this request
  // touched.
  const [confirmingAction, setConfirmingAction] = useState<"drop" | "transfer" | null>(null);
  useEffect(() => {
    if (!confirmingAction) return;
    const timeout = window.setTimeout(() => setConfirmingAction(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [confirmingAction]);
  const avatar = (
    <span
      className={cn(
        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full lyra-body-xs-emphasis",
        kind === "colleague"
          ? "bg-lyra-status-info-subtle text-lyra-status-info-strong"
          : kind === "merged"
            ? "bg-lyra-accent-teal-soft text-lyra-accent-teal-strong"
            // Solid primary blue, not the old `bg-lyra-bg-surface-
            // container-subtle` neutral tint — per explicit follow-up
            // request ("don't allow a white avatar, or any avatar color
            // that is too close to the background colors across the
            // project"): that neutral fill is the SAME token this row's
            // own background can carry when on hold (and the card/
            // popover around it always carries), so it was reading as no
            // avatar at all rather than a muted one. Same solid pairing
            // the main identity avatar already uses for its own no-
            // special-color ("just a plain person") case.
            : "bg-lyra-bg-primary text-lyra-fg-on-primary",
        onSelect && "cursor-pointer"
      )}
      aria-hidden="true"
      {...(onSelect ? { onClick: onSelect } : {})}
    >
      {isSelf
        ? // Per explicit request ("set the 'You' avatar circle to the
          // agent's initials, in this case JS") — the row's own visible
          // label stays "You" (`label="You"` at this row's call site), only
          // the avatar glyph changes, same `initialsFor` every other plain
          // (non-agent/skill) participant's avatar already uses.
          initialsFor(CURRENT_AGENT_NAME)
        : isInternalAgent
          ? <Headset className="h-3.5 w-3.5" strokeWidth={1.5} />
          : initialsFor(label)}
    </span>
  );
  // Per explicit follow-up request ("name and controls for each participant
  // need to be much closer together"): no more `flex-1` in the default
  // (non-`stacked`) layout — that grew the name to fill the ENTIRE row,
  // pushing the trailing Hold/Transfer/Drop icons all the way to the row's
  // far edge regardless of how short the name actually was. A fixed
  // `max-w-[140px]` (still `truncate` for a genuinely long name) lets the
  // name take only the room it needs there. `stacked` mode instead gives
  // the name its own full-width line (`min-w-0 flex-1`, no fixed cap) —
  // see this prop's own doc comment for why.
  const nameClassName = stacked
    ? "min-w-0 flex-1 truncate text-left lyra-body-sm text-lyra-fg-default"
    : "max-w-[140px] truncate text-left lyra-body-sm text-lyra-fg-default";
  // `Tooltip` — per explicit follow-up request ("want to see a hover label
  // over the names on these rows"): the name is truncated/width-capped
  // (`nameClassName`, above) so a long name can read as just a couple of
  // characters + "…" — a real, styled `Tooltip` surfaces the full text on
  // hover without needing a wider row. Replaces an earlier native `title`
  // attempt — its browser-default show delay was the "too slow" hover label
  // the same follow-up flagged, on top of being unstyled; this bar's every
  // other hover label (Mute/Hold/Mask/Record, above) already goes through
  // this same `Tooltip`, not a native `title`.
  const name = onSelect ? (
    <Tooltip content={label} placement="top">
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(nameClassName, "hover:underline")}
      >
        {label}
      </button>
    </Tooltip>
  ) : (
    <Tooltip content={label} placement="top">
      <span className={nameClassName}>{label}</span>
    </Tooltip>
  );
  // `ml-auto` (default layout only) — per explicit follow-up request
  // ("align and pin these icons to the right side of this width. I find
  // them too close currently, and not organized looking"): the name above
  // only ever takes the room its own text needs, so without this the icon
  // cluster used to sit immediately after whatever that happened to be —
  // reading as a different, inconsistent position per row depending on
  // each name's own length. `ml-auto` claims all remaining space on the
  // LEFT of this cluster instead, pinning it flush to the row's own right
  // edge every time. `stacked` mode drops it — that layout's own second
  // line has nothing else sharing it to pin away from.
  const actions = canExpand && (
    confirmingAction ? (
      <span className={cn("flex shrink-0 items-center gap-1.5", !stacked && "ml-auto")}>
        <span className="lyra-body-xs text-lyra-fg-secondary whitespace-nowrap">
          {confirmingAction === "drop" ? "Drop?" : "Transfer?"}
        </span>
        <button
          type="button"
          aria-label={confirmingAction === "drop" ? `Confirm drop ${label}` : `Confirm transfer to ${label}`}
          onClick={() => {
            const action = confirmingAction;
            setConfirmingAction(null);
            if (action === "drop") onHangUp?.();
            else onTransfer?.();
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-lyra-status-critical-strong hover:bg-lyra-state-hover"
        >
          <Check className="h-4 w-4" strokeWidth={2} />
        </button>
        <button
          type="button"
          aria-label="Cancel"
          onClick={() => setConfirmingAction(null)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-lyra-fg-secondary hover:bg-lyra-state-hover"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>
      </span>
    ) : (
      <span className={cn("flex shrink-0 items-center gap-1.5", !stacked && "ml-auto")}>
        {/* Per explicit request ("adjust the timing of the tooltip. let
            appear faster like 500ms"): these three buttons used to rely on
            the plain native `title` attribute for their hover label — the
            browser's own OS-default tooltip delay (typically 1-1.5s,
            nowhere near as fast as this bar's other controls, which all go
            through the shared `Tooltip` component's much quicker,
            consistently-timed show delay). Swapped to that same `Tooltip`,
            each with an explicit `delayMs={500}` — faster than the native
            delay these used to inherit, though still a bit slower than
            this component's own global default (80ms, `tooltip.tsx`) since
            these sit on a dense roster row where an instant tooltip on
            every incidental mouse-pass would be noisier than useful. */}
        {onToggleHold && (
          <Tooltip content={isOnHold ? `Resume ${label}` : `Hold ${label}`} placement="top" delayMs={500}>
            <button
              type="button"
              aria-label={isOnHold ? `Resume ${label}` : `Hold ${label}`}
              onClick={onToggleHold}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full hover:bg-lyra-state-hover",
                isOnHold ? "text-lyra-status-critical-strong" : "text-lyra-fg-secondary"
              )}
            >
              {isOnHold ? <Play className="h-4 w-4" strokeWidth={2} /> : <Pause className="h-4 w-4" strokeWidth={2} />}
            </button>
          </Tooltip>
        )}
        {onTransfer && (
          <Tooltip content={`Transfer call to ${label}`} placement="top" delayMs={500}>
            <button
              type="button"
              aria-label={`Transfer call to ${label}`}
              onClick={() => setConfirmingAction("transfer")}
              className="flex h-8 w-8 items-center justify-center rounded-full text-lyra-fg-secondary hover:bg-lyra-state-hover"
            >
              {/* Per explicit request — see the identical `ConferencePicker`
                  row swap's own doc comment above. Matches this row's own
                  Play/Pause/Check/X sibling icons' `h-4 w-4`/`strokeWidth={2}`,
                  not the picker row's `1.5`. */}
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </button>
          </Tooltip>
        )}
        {onHangUp && (
          <Tooltip content={`Drop ${label}`} placement="top" delayMs={500}>
            <button
              type="button"
              aria-label={`Drop ${label}`}
              onClick={() => setConfirmingAction("drop")}
              className="flex h-8 w-8 items-center justify-center rounded-full text-lyra-status-critical-strong hover:bg-lyra-state-hover"
            >
              <PhoneOff className="h-4 w-4" strokeWidth={2} />
            </button>
          </Tooltip>
        )}
      </span>
    )
  );
  const rowTint = cn(selected && "bg-lyra-status-info-subtle", isOnHold && "bg-lyra-status-critical-subtle");
  if (stacked) {
    return (
      <div className={cn("flex flex-col gap-1 px-2 py-1.5", rowTint, className)}>
        <div className="flex min-w-0 items-center gap-2.5">
          {avatar}
          {name}
        </div>
        {/* `pl-9` indents under the name — avatar's own `w-7` (28px) +
            this row's `gap-2.5` (10px) — so the icons read as belonging to
            the name above them, not just a bare second line. */}
        {actions && <div className="flex items-center gap-1.5 pl-9">{actions}</div>}
      </div>
    );
  }
  return (
    <div className={cn("flex items-center gap-2.5 px-2 py-1.5", rowTint, className)}>
      {avatar}
      {name}
      {actions}
    </div>
  );
}

export interface VoiceCallControlsProps {
  /** Ends the call — the caller closes this channel (same as picking
   *  "Closed" from the status popover). The only real, non-decorative
   *  action in this whole bar — see this file's own top doc comment. */
  onHangUp: () => void;
  /** Fires once a transfer actually completes — cold transfer straight from
   *  the Consult/Transfer picker (`ConferencePicker`'s own Transfer icon),
   *  finalizing an active consult via `ConsultCard`'s Transfer button, or
   *  transferring to a colleague already merged into the conference
   *  (`ParticipantRow`'s roster Transfer icon). All three end THIS agent's
   *  own leg exactly like `onHangUp` does (see each handler's own doc
   *  comment for why they reuse `handleEndForEveryone`) — this fires
   *  alongside that, not instead of it, so a caller can show its own
   *  "Transferred to {name}" confirmation (a toast) distinct from the
   *  "Call Ended" one `onHangUp` already drives. Per explicit request ("add
   *  a confirmation when an interaction is transferred: toast would be
   *  appropriate"). Optional so an existing caller that hasn't wired this
   *  yet still renders exactly as before, just without that toast. */
  onTransferComplete?: (name: string) => void;
  /** Starts a consult with this SKILL (by name, e.g. `"Technical Support"`
   *  — matched against `CONFERENCE_SKILLS`' own `name`) immediately, with
   *  no picker UI at all — per explicit request ("if ai-assist panel is
   *  active and shows these action buttons, go straight to consult with
   *  skill"): the AI Next Best Action suggestion card already names the
   *  exact skill it's suggesting, so routing the agent through the
   *  Consult/Transfer picker to find and click that SAME skill a second
   *  time is pure friction, not a real decision point. Fires once
   *  (`onConsultSkillRequestHandled` acknowledges it — this component
   *  can't clear its own prop) the moment it's set to a real, matching
   *  skill name; an unrecognized name or `null`/`undefined` does nothing.
   *  Optional — an existing caller that's never wired this through is
   *  completely unaffected. */
  consultSkillRequest?: string | null;
  onConsultSkillRequestHandled?: () => void;
  /** Seconds since this call started (`clockTick - Thread.startTick`, same
   *  tick source every other timer in this app reads off) — rendered as a
   *  running "MM:SS" (`formatElapsedTime`, same format/helper
   *  `InteractionNavItem`'s own per-channel elapsed timer uses) above the
   *  768px breakpoint, or a plain clock glyph with the same duration on a
   *  `Tooltip` below it — see this file's own top doc comment. Optional so
   *  an existing caller that hasn't wired this through yet still renders
   *  (just without the timer) instead of crashing. */
  elapsedSeconds?: number;
  /** Seconds since this call was put ON HOLD (`clockTick - Thread.
   *  heldSinceTick`, that field's own doc comment has the full "why" —
   *  agent-next-gen-interaction-dashboard.tsx) — rendered as a "· MM:SS"
   *  suffix on the Hold/Resume button's own label (wide) or tooltip
   *  (compact) whenever `onHold` is true, per explicit request ("add a hold
   *  timer for any voice call in a hold state ... viewed from the voice
   *  control bar"). Omit (or while `onHold` is false) to show the plain
   *  "Hold"/"Resume" label exactly as before. */
  heldElapsedSeconds?: number;
  /** Seconds since the CUSTOMER was put on hold during a conference — the
   *  exact parallel of `heldElapsedSeconds` above, just for `customerOnHold`
   *  instead of the agent's own hold. Per explicit follow-up request ("when
   *  in a conference, show the hold timer for customer or agent is on
   *  hold"): `customerOnHold` is local-only state this bar invented for the
   *  conference roster split (see that field's own doc comment), so unlike
   *  self-hold it has no page-level timestamp of its own unless a caller
   *  tracks one — a caller does so the same way it already tracks
   *  `heldSinceTick` for self-hold, via `onCustomerHoldChange` below. Omit
   *  (or while `customerOnHold` is false) to show no duration for the
   *  customer's own hold, same "optional, falls back to no timer" contract
   *  `heldElapsedSeconds` already has. */
  customerHeldElapsedSeconds?: number;
  /** Fires every time `customerOnHold` flips — pairs with
   *  `customerHeldElapsedSeconds` just above exactly the way `onHoldChange`
   *  already pairs with `heldElapsedSeconds` for self-hold. Optional so an
   *  existing caller that hasn't wired this through yet just doesn't get a
   *  customer-hold timer (the red line itself still shows correctly while
   *  self-held, same as before this prop existed). */
  onCustomerHoldChange?: (next: boolean) => void;
  /**
   * Opens/closes the small draggable video window (a `DraggablePanel`) the
   * caller renders elsewhere in the page — replaces this button's old
   * decorative-only "toggle local icon + toast" behavior with a real
   * window when wired. Omit to keep that old decorative fallback (still
   * toggles the icon and fires a toast, same as every other placeholder
   * control here) for a caller that hasn't wired a video window through
   * yet.
   */
  onToggleVideo?: () => void;
  /** Whether the caller's floating video window is currently open — only
   *  read when `onToggleVideo` is provided (otherwise this button tracks
   *  its own local decorative state instead, see `onToggleVideo`'s own
   *  doc comment). */
  videoOpen?: boolean;
  /** Whether this call is currently on hold — controlled from the caller
   *  once `onHoldChange` is wired, same "read the caller's real state once
   *  wired, else track local decorative state" split `videoOpen`/
   *  `onToggleVideo` above already establishes. Per explicit request
   *  ("putting an active call on hold from the call controls should ...
   *  add an on hold chip to the interactionNavItem"): unlike every other
   *  decorative toggle in this bar (Mute/Mask/Record), Hold now needs to
   *  survive this whole bar unmounting/remounting (it only renders for
   *  whichever interaction is currently ACTIVE — see each page's own
   *  `activeInteractionVoiceThread` render site) — a plain local `useState`
   *  can't do that on its own, so the caller lifts it onto the underlying
   *  `Thread` instead. Ignored (this button falls back to its own old local
   *  state) while `onHoldChange` is omitted. */
  onHold?: boolean;
  /** Fired with the NEW hold state whenever the Hold/Resume button is
   *  pressed. Only takes effect (makes `onHold` above controlled) when
   *  provided — omit to leave this button exactly as before (a purely
   *  local, decorative toggle with no effect outside this component). */
  onHoldChange?: (onHold: boolean) => void;
  /** Same optionally-controlled pattern as `onHold`/`onHoldChange` above,
   *  for the Consult popover's own open/closed state — lets a caller open
   *  this bar's Consult picker from somewhere else entirely (e.g. the
   *  record header's own "Consult / Transfer" button,
   *  agent-next-gen-transcript.tsx, per explicit follow-up request) instead
   *  of only from this bar's own Consult button. Ignored (falls back to
   *  local state) while `onConferenceOpenChange` is omitted. */
  conferenceOpen?: boolean;
  /** Fired with the NEW open state whenever the Consult popover opens or
   *  closes (its own button, Escape, an outside click, or a completed
   *  selection). Only takes effect (makes `conferenceOpen` above
   *  controlled) when provided — omit to leave this exactly as before (a
   *  purely local popover with no effect outside this component). */
  onConferenceOpenChange?: (open: boolean) => void;
  /** Repositions the Consult popover onto an arbitrary DOM node instead of
   *  this bar's own Consult button — e.g. the record header's own
   *  "Consult / Transfer" button, living somewhere else on the page
   *  entirely — per explicit request ("show the consult popup next to
   *  that selection, so a user doesn't have to jump away from where they
   *  just clicked"). Same `Popover` `virtualAnchorRef` escape hatch the
   *  "Merge Calls" picker already uses (AgentWorkspace2WithDeskPage.tsx) —
   *  the caller sets `.current` to the clicked element right before
   *  opening, and clears it back to `null` on close so this bar's own
   *  button becomes the anchor again by default. Omit to leave the
   *  popover always anchored to this bar's own button, exactly as before. */
  consultAnchorRef?: React.RefObject<HTMLElement | null>;
  /** One-way notification (NOT a controlled value the way `onHold`/
   *  `onConferenceOpenChange` are — nothing outside this bar ever needs to
   *  SET the roster, only read it) of the current merged-colleague roster,
   *  fired whenever a merge or a drop changes it — per explicit follow-up
   *  request ("show all participant names in the assignment card also with
   *  a similar 'conference' icon"): the left-nav assignment card needs this
   *  same list (to list every participant's name and show a conference
   *  icon) from a completely different part of the component tree, same
   *  "lift it so another surface can read it" reasoning `onHold` already
   *  established. Only `id`/`name` — see `Thread.colleagues`'s own doc
   *  comment (agent-next-gen-interaction-dashboard.tsx) for why that's
   *  deliberately narrower than this bar's own internal `CallColleague`
   *  (per-colleague hold state stays purely internal, irrelevant to the
   *  nav card). Omit to just skip the notification — this bar's own
   *  roster/participant strip behave identically either way. */
  onColleaguesChange?: (colleagues: { id: string; name: string }[]) => void;
  /** The PERSISTED roster to seed this bar's own local `colleagues` state
   *  from, on mount — the exact same `Thread.colleagues` value
   *  `onColleaguesChange` writes out to (see each page's own
   *  `<VoiceCallControls>` call site: both read from and write to that one
   *  field). Only read once, as `useState`'s own lazy initializer — this
   *  bar still owns the roster locally after that (per-colleague hold
   *  state, drop confirmations, etc. all stay internal, same as before);
   *  this prop exists purely so a REMOUNT (this bar's own `key` changes
   *  whenever the underlying call it's showing changes — see that prop's
   *  own doc comment) seeds back the right starting roster instead of
   *  always defaulting to empty. Without this, switching which bridged
   *  customer is displayed (a Merge Calls roster click) silently erased
   *  the OTHER customer's own conference the instant this bar remounted
   *  for them — see `colleagues`' own state doc comment below for the full
   *  bug writeup. Omit to keep the original always-starts-empty behavior
   *  (a caller with no conference concept at all). */
  initialColleagues?: { id: string; name: string; isInternalAgent?: boolean }[];
  /** Same identity this bar's own `key` prop is built from at the call
   *  site (`${interactionId}:${threadId}`) — passed through as a REGULAR
   *  prop too (not just baked into `key`, which this component can't read
   *  back) so the Conference tag's "just changed" bounce animation (see
   *  `conferenceBubbling`'s own doc comment) can tell apart "a genuinely
   *  new call, no bounce history yet" from "the same call this bar
   *  already showed, just remounted." Per explicit bug report ("the
   *  double bounce animation only happens in the first instance when a
   *  conference call is created. Adding more participants does not
   *  trigger the animation"): a colleague added via a path that ALSO
   *  switches which interaction is displayed (`handleJoinLiveCall`) causes
   *  exactly that remount, and the fresh instance's own local refs/state
   *  reset to nothing — its "previous colleague count" would otherwise
   *  read the ALREADY-POST-ADD count from `initialColleagues`, making the
   *  addition that just happened look like no change at all. Omit to keep
   *  the bounce working only within a single mount's own lifetime (fine
   *  for a caller with no concept of this bar remounting mid-conference). */
  callInstanceId?: string;
  /** Per explicit request (Agent Workspace 2.0 Phase 1 only): hides the
   *  "Add video" button entirely. This bar's own divider just before it
   *  stays either way — it still separates the call-feature cluster from
   *  Hang Up whether or not "Add video" sits between them (see that
   *  divider's own comment). Defaults `true`; every other tier/call site
   *  keeps the button exactly as before. */
  showAddVideo?: boolean;
  /**
   * No longer used — this bar dropped its wide/compact/stretch responsive
   * toggle entirely (see this file's own top doc comment: "just take the
   * existing compact version — stretch it the full width of the container
   * and remove media queries"), so there's only one rendering left and
   * nothing for this prop to switch between anymore. Kept, accepted, and
   * ignored purely so Phase 1/Phase 2's existing call sites (the only two
   * that ever passed it) don't need their own JSX touched.
   */
  stretch?: boolean;
  /** Customer's display name, phone number, or email — shown as a small
   *  identity line above the elapsed-call timer in this bar's leading slot,
   *  next to a small avatar chip, per explicit request/reference screenshot
   *  ("add the customer avatar. Add the name / number/email above the
   *  timer"). Pass whichever identifier the caller already resolved for
   *  this call (a real name when known, else the raw number/email a
   *  `Thread`'s own value holds — see this repo's `Interaction.id` doc
   *  comment for the `quickdial:<number>` id pattern used when no contact
   *  record matches a dialed number). Omit entirely to render neither the
   *  avatar nor this line — same "renders fine without it" fallback every
   *  other optional prop here already follows (see `elapsedSeconds`'s own
   *  doc comment) — for a caller that hasn't wired customer identity
   *  through yet. */
  customerLabel?: string;
  /** Initials to show inside the avatar chip instead of the generic
   *  fallback glyph, once the caller has a real contact match (the same
   *  initials a caller would derive the same way `interaction-nav-item.tsx`
   *  's own avatar already does via `getInitials`). Only meaningful while
   *  `customerLabel` is also set — without a real contact match this avatar
   *  instead shows a plain white `Plus` glyph, per the reference
   *  screenshot's unmatched-quickdial-number case (see this file's own top
   *  doc comment). */
  customerInitials?: string;
  /** Per explicit request ("change the avatar from user to headset if the
   *  voice call is with an agent or skill"): swaps the avatar's fallback
   *  glyph (shown whenever `customerInitials` isn't set) from the generic
   *  `User` outline to the same `Headset` glyph `ParticipantChip`'s own
   *  `isInternalAgent` avatar already uses for an internal colleague — one
   *  consistent "this is a person on staff, not a customer" signal across
   *  both surfaces. Ignored while `customerInitials` is set (a real contact
   *  match always shows initials regardless of kind) or while
   *  `customerLabel` itself is unset (no avatar renders at all then). */
  isAgentOrSkill?: boolean;
  /** Every OTHER Interaction currently bridged with this call via "Merge
   *  Calls" (resolved by the caller from `Interaction.mergedInteractionIds`
   *  — see that field's own doc comment, agent-next-gen-interaction-
   *  dashboard.tsx). Distinct from `colleagues`/`onColleaguesChange` above:
   *  a merged interaction is a fully separate, independently-dialed
   *  customer call, not an internal agent merged into this one. Presence
   *  (`length > 0`) alone gates the merged-call roster strip and disables
   *  Hold (see `onUnmergeCalls`'s own doc comment for why). */
  mergedInteractions?: {
    id: string;
    name: string;
    /** Per explicit request ("if merging an agent or skill into a
     *  customer call ... there is no selecting of the agent line"):
     *  `false` renders this row's name as plain, non-clickable text (no
     *  `onSelect` wired, same as an in-call Consult/Merge colleague's own
     *  name) instead of a focus-switching button. Default `true` — every
     *  existing customer-customer merge is unaffected. */
    selectable?: boolean;
  }[];
  /** Fired when the agent clicks a merged customer's name (in this bar's
   *  own roster strip) — the caller's own `switchActiveInteraction`, so
   *  clicking a name re-focuses the whole page (transcript, record header,
   *  Customer Info panel) onto that interaction. This bar has no notion of
   *  "which interaction is active" itself. */
  onSelectMergedInteraction?: (interactionId: string) => void;
  /** Splits every interaction in this merged call back into fully
   *  independent calls (clears `mergedInteractionIds` on all of them).
   *  Presence alone shows the Un-merge button in the roster strip. */
  onUnmergeCalls?: () => void;
  /** Ends every interaction's voice call in this merged group at once
   *  (sets `voiceCallEnded` on all of them). Presence alone shows the End
   *  All Calls button in the roster strip — gated behind its own inline
   *  confirm, same pattern as `ParticipantChip`'s "Drop {name}?" step,
   *  since this ends more than just the call currently in view. */
  onEndAllCalls?: () => void;
  /** The one OTHER live voice call eligible for the Consult/Transfer
   *  popover's own "Join live call" shortcut — per explicit request ("a
   *  user has called an agent individually and later decides to add them
   *  into a conference"): a customer call and a separately-dialed agent/
   *  skill call, each still fully independent (not yet bridged), can be
   *  joined together from EITHER side's own Consult/Transfer popover, not
   *  just the generic "Merge Calls" kebab. `undefined` whenever the caller
   *  doesn't have exactly one such candidate (see `findJoinableLiveCall`'s
   *  own doc comment, each page file) — no picker here even if more than
   *  one exists, per explicit request; that broader case stays the "Merge
   *  Calls" kebab's job. Presence alone shows the row in
   *  `ConferencePicker`, above its Favorites/Agents/Skills tabs. */
  joinableCall?: { id: string; name: string };
  /** Fired when the agent taps "Join" on `joinableCall` above — the
   *  caller's own `handleJoinLiveCall`. Per explicit follow-up correction
   *  ("when an agent is added to a customer voice call through any consult/
   *  transfer action, it is considered a conference call, not a merged
   *  call — cannot be 'unmerged'"): this is DELIBERATELY NOT the same
   *  bridge mechanism the generic "Merge Calls" kebab uses
   *  (`mergedInteractionIds`/`onUnmergeCalls`) — joining through this
   *  popover instead folds the agent straight into the customer's own
   *  `Thread.colleagues` (ending the agent's own now-redundant separate
   *  call outright), the exact same shape an in-call Consult-then-Merge
   *  already produces, and the same reason there's no "un-join" for it
   *  either. */
  onJoinCall?: (interactionId: string) => void;
  /** Populates the Consult/Transfer popover's own "Select Outbound Skill"
   *  step (`ConferencePicker`'s own `ConsultSetupStep` doc comment) — each
   *  page passes its own existing `OUTBOUND_CONFIG.skillOptions`, the SAME
   *  constant it already uses for `AddChannelAdHocButton`/Quick Dial, not a
   *  fresh list invented here. */
  skillOptions: { value: string; label: string }[];
  className?: string;
  /** Strips the outline border + background off Mute/Add video/End Call
   *  (the trailing "dark" cluster) — per explicit request ("remove the
   *  icon button outlines and background of the mute, video, end call so
   *  they fit better when in the 'above assignment list' view. Only for
   *  this view."): the left nav's own `voiceControlsPosition ===
   *  "aboveAssignments"` host (each page's own `renderVoiceCallControls`
   *  call site) passes this `true`; the bottom bar's own call site omits
   *  it, leaving that rendering exactly as it's always been — Mute/Add
   *  video keep their bordered `variant="outline"` look and End Call keeps
   *  its solid-red filled `Button`. Only touches the icon-only
   *  (`controlsIconOnly`) rendering of these three controls — the left nav
   *  host is always narrow enough that the wide/labeled branches never
   *  render there anyway, so there's nothing to change on those. End Call
   *  specifically swaps from a real `Button variant="destructive"` to the
   *  SAME plain `CompactCallControlButton` (`critical`) every other
   *  control here already uses — red TEXT on hover/press, no solid fill —
   *  rather than just stripping classes off the `Button`, since a filled
   *  destructive `Button` has no "outline-less, background-less" variant
   *  of its own to fall back to. */
  trailingControlsPlain?: boolean;
  /** Folds Mute/Add video/End Call into the SAME wrapping row as Hold/Mask/
   *  Record/Keypad/Consult, right after Consult, instead of keeping them in
   *  their own separate trailing cluster — per explicit request ("move the
   *  mute, video, end call buttons to the second row next to the consult/
   *  transfer icon. The intent is to reduce height of the component"): in
   *  the left nav's narrow floating host (see `trailingControlsPlain`'s own
   *  doc comment for that host), the decorative cluster and the trailing
   *  cluster are each their OWN flex-wrap box — two separate wrapping pools
   *  — so even when there's visibly empty room at the end of Consult's own
   *  row, Mute/Add video/End Call can never flow onto it; they always start
   *  a fresh row in their own box, one control per row at this host's
   *  narrow width, which read as needlessly tall. This prop merges all
   *  eight controls into ONE shared wrapping pool (no behavior/styling
   *  change to the buttons themselves — purely which box they're a child
   *  of), so they pack together row by row instead. The bottom bar's own
   *  call site omits this — its centered-decorative/anchored-right-dark
   *  two-cluster layout (this file's own top doc comment) is unaffected. */
  mergeTrailingIntoCluster?: boolean;
  /** Drops this card's own border/rounded corners/background, replacing
   *  them with just a top hairline divider — for the "Within the
   *  assignment tile" `VoiceControlsPosition` (agent-next-gen-voice-
   *  controls-position.ts), where this bar renders as the TAIL END of an
   *  `InteractionNavItem`'s own already-bordered/backgrounded card
   *  (`AgentWorkspace2WithDeskPage.tsx`'s own call site, inside its
   *  `sortedAssignmentsForDisplay.map`), not as its own separate floating/
   *  pinned card the way the bottom bar and "Above the assignment list"
   *  hosts both still are. Without this, the bar's own `cardRef` border/
   *  background would stack a second, visually disconnected box directly
   *  underneath the tile's own — the exact "two containers" nested-border
   *  bug this file's own `className`/`extraClassName` doc comments
   *  elsewhere already describe fixing for the OTHER two hosts, just one
   *  layer deeper here since there's no `className` override that reaches
   *  `cardRef` itself. Omit (or `false`) to keep this card's normal
   *  border/background/rounded corners exactly as before — every existing
   *  caller is unaffected. */
  embedded?: boolean;
}

// Module-level (NOT component state) — survives this bar's own remounts on
// purpose. Records, per `callInstanceId`, the last colleague count the
// Conference tag's "just changed" bounce has already fired for. See
// `callInstanceId`'s own doc comment (`VoiceCallControlsProps`) for the
// full bug this exists to fix: without a record that outlives any ONE
// mount, a colleague added via a path that also remounts this bar (e.g.
// `handleJoinLiveCall` switching which interaction is displayed) looks
// identical, from the fresh instance's own point of view, to "nothing
// changed" — `initialColleagues` already reflects the addition by the time
// that instance's very first render runs. A plain module-level `Map`
// (rather than anything React-managed) is deliberate: this is purely a
// side-channel memory aid for an animation trigger, not real application
// state — it never needs to cause a re-render on its own, just be read/
// written from inside an effect that already runs for other reasons.
const lastBouncedColleagueCountByCallInstance = new Map<string, number>();

export function VoiceCallControls({
  onHangUp,
  onTransferComplete,
  consultSkillRequest,
  onConsultSkillRequestHandled,
  elapsedSeconds,
  heldElapsedSeconds,
  customerHeldElapsedSeconds,
  onCustomerHoldChange,
  onToggleVideo,
  videoOpen,
  onHold: onHoldControlled,
  onHoldChange,
  conferenceOpen: conferenceOpenControlled,
  onConferenceOpenChange,
  consultAnchorRef,
  onColleaguesChange,
  initialColleagues,
  callInstanceId,
  showAddVideo = true,
  stretch = false,
  customerLabel,
  customerInitials,
  isAgentOrSkill,
  mergedInteractions,
  onSelectMergedInteraction,
  onUnmergeCalls,
  onEndAllCalls,
  joinableCall,
  onJoinCall,
  skillOptions,
  className,
  trailingControlsPlain,
  mergeTrailingIntoCluster,
  embedded,
}: VoiceCallControlsProps) {
  // Decorative-only fallback for a caller that hasn't wired `onHoldChange`
  // through yet — see that prop's own doc comment (same `localVideoAdded`/
  // `onToggleVideo` split just below).
  const [localOnHold, setLocalOnHold] = useState(false);
  const onHold = onHoldChange ? !!onHoldControlled : localOnHold;
  const setOnHold = onHoldChange ?? setLocalOnHold;
  // "· MM:SS" suffix for the Hold/Resume button's own label/tooltip — see
  // `heldElapsedSeconds`'s own doc comment. Only while actually on hold;
  // `onHold` flipping back to `false` (Resume) drops this immediately even
  // if a stale `heldElapsedSeconds` briefly lingers in the caller's props.
  const heldElapsedLabel = onHold && heldElapsedSeconds !== undefined ? formatElapsedTime(heldElapsedSeconds) : undefined;
  const [muted, setMuted] = useState(false);
  const [masked, setMasked] = useState(false);
  const [recording, setRecording] = useState(false);
  // Decorative-only fallback for a caller that hasn't wired a real video
  // window through `onToggleVideo` yet — see that prop's own doc comment.
  const [localVideoAdded, setLocalVideoAdded] = useState(false);
  const videoAdded = onToggleVideo ? !!videoOpen : localVideoAdded;
  const [keypadOpen, setKeypadOpen] = useState(false);
  // Optionally controlled — see `onHold`'s own identical split just above
  // for the pattern. Lifted per explicit follow-up request ("the
  // consult/transfer icon in the top right will trigger the same popup as
  // the 'conference' icon button does now"): the record header's own
  // "Consult / Transfer" button (agent-next-gen-transcript.tsx) lives in a
  // completely different part of the component tree than this bar, so the
  // two can only open the exact same popover if whichever page renders
  // both lifts this one boolean to a shared piece of state and passes it
  // to both — a caller that doesn't wire `onConferenceOpenChange` through
  // still gets the original fully-local behavior for free.
  const [localConferenceOpen, setLocalConferenceOpen] = useState(false);
  const conferenceOpen = onConferenceOpenChange ? !!conferenceOpenControlled : localConferenceOpen;
  const setConferenceOpen = onConferenceOpenChange ?? setLocalConferenceOpen;
  // Grace period for the Consult popover's own `onInteractOutside` guard,
  // just below — per a confirmed bug report ("the popup briefly appears
  // then disappears") that survived even the existing `consultAnchorRef?.
  // current?.contains(e.target)` guard (that guard's own doc comment,
  // below, already covers ONE version of this race — the kebab's trigger
  // BUTTON regaining focus). The version that survived it: opening from a
  // kebab row that ALSO has to switch which interaction is active (this
  // bar remounts fresh for the newly-active call) fires a stray
  // `focusOutside` whose target is the kebab `DropdownMenu`'s own PORTALED
  // content div, mid-close — a real Radix container-focus fallback, not a
  // genuine outside click, but it's rendered in a portal outside
  // `consultAnchorRef.current` (the row), so `.contains()` is false for it
  // no matter what. Rather than trying to enumerate every possible
  // closing-dropdown DOM shape here, this ignores ANY interact-outside for
  // a brief window right after `consultAnchorRef.current` was just set
  // (i.e. opened from somewhere other than this bar's own Consult button) —
  // long enough for that closing kebab's own focus churn to finish, short
  // enough that a genuine outside click a moment later still dismisses
  // normally.
  const consultAnchorJustSetRef = useRef(false);
  useEffect(() => {
    if (!conferenceOpen || !consultAnchorRef?.current) return;
    consultAnchorJustSetRef.current = true;
    const timer = window.setTimeout(() => {
      consultAnchorJustSetRef.current = false;
    }, 150);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conferenceOpen]);
  // The real consult-then-merge conference flow — ported from the
  // reference app's identical `voiceCallColleagues`/`voiceCallConsult`
  // (AgentNextGenPage.tsx), just kept local to this component instead of
  // lifted to a page-level `Record<assignmentId, ...>`.
  //
  // CORRECTED per an explicit bug report ("when I merged another customer
  // into an existing conference, the conference call seemed to end, and
  // kicked out the conferencing agent"): this used to assume plain local
  // state was enough because "this app only ever has one live voice call
  // at a time, so this bar is never remounted per interaction" — true when
  // this was written, FALSE since "Merge Calls" shipped. This bar's own
  // `key` (the page call sites below) is deliberately
  // `${displayedVoiceCallInteraction.id}:${displayedVoiceCallThread.id}`,
  // and switching which bridged member is "displayed" (clicking a merged
  // customer's name, `onSelectMergedInteraction`) changes that key — a
  // real, intentional remount (same one that correctly gives a genuinely
  // DIFFERENT call its own fresh mute/hold/consult state). The bug: local
  // `useState([])` defaulted to empty on every one of those remounts
  // too, and the sync effect just below (`onColleaguesChange`) fires on
  // MOUNT as well as on every change — so the instant an agent switched
  // which bridged customer they were viewing, this bar wiped that OTHER
  // customer's real, persisted colleague roster back to `[]` before ever
  // learning what it actually was. Confirmed live: start a conference on
  // Call A (Consult + Merge a colleague), bridge in Call B (Merge Calls),
  // switch focus to A's own name in the merged roster — the colleague was
  // gone. `initialColleagues` (prop, below) is the fix: the SAME
  // `Thread.colleagues` field `onColleaguesChange` already writes out to,
  // now also read back in as this state's OWN seed on (re)mount — the
  // exact two-way pattern `onHold`/`heldByAgent` on this same bar already
  // established; `colleagues` was the one field that had only ever been
  // wired as write-only.
  const [colleagues, setColleagues] = useState<CallColleague[]>(
    () => initialColleagues?.map((c) => ({ id: c.id, name: c.name, isOnHold: false, isInternalAgent: c.isInternalAgent })) ?? []
  );
  // Whether a real conference is in progress — the main bar's own Hold
  // button (and `onHold`/`heldElapsedSeconds`) means something different
  // once this is true (see `customerOnHold`'s own doc comment, right
  // below, and the button's own doc comment further down): per explicit
  // follow-up request ("what is needed is either to hide the main customer
  // hold button when in a conference... Or change its behavior to become a
  // hold for the agent... keep main button, allow that to be the agent's
  // self-hold"), the CUSTOMER'S own hold stops being this bar's own
  // `onHold`/main-button concern the moment a real conference exists —
  // the customer becomes just another roster row with its own independent
  // hold, same as every colleague.
  const isConference = colleagues.length > 0;
  // The customer's own hold state, once in a conference — previously the
  // customer's roster row shared the SAME `onHold` the main bar's button
  // also drove (literally two controls for one piece of state, per a
  // confirmed bug report: "the original customer... now has two hold
  // buttons. That is redundant and unnecessary"). Independent local state
  // now, exactly like `CallColleague.isOnHold` — the customer is
  // conceptually just another participant's row once a conference exists.
  // Reset to `false` (and `onHold` cleared) every time a colleague
  // merges in — see `handleMergeConsult`'s own doc comment for why: the
  // customer always starts a (new, or further-grown) conference un-held,
  // regardless of whatever transient hold the consult step itself put
  // them under — that hold existed only so they wouldn't overhear the
  // private consult, and ends the moment the consult does.
  const [customerOnHold, setCustomerOnHold] = useState(false);
  // Reports every `customerOnHold` flip up to the caller — per explicit
  // follow-up request ("when in a conference, show the hold timer for
  // customer or agent is on hold"): the red hold-timer line below used to
  // only ever read `heldElapsedSeconds`, a prop driven entirely by the
  // PAGE's own `Thread.heldSinceTick` (set from `onHoldChange`, i.e. only
  // ever self-hold once `isConference`) — `customerOnHold` itself never
  // had an elapsed duration of its own to show, since it's local-only
  // state this bar invented for the roster split (see this field's own
  // doc comment just above) with no page-level timestamp backing it.
  // `customerHeldElapsedSeconds` (this file's own `VoiceCallControlsProps`
  // doc comment) is the parallel prop a caller computes the exact same way
  // `heldElapsedSeconds` already is, from a new, equally parallel
  // `Thread.customerHeldSinceTick`. Wraps every `setCustomerOnHold` call
  // site (not just one) so this can never drift out of sync with the real
  // state.
  const updateCustomerOnHold = (next: boolean) => {
    setCustomerOnHold(next);
    onCustomerHoldChange?.(next);
  };
  // The exact parallel of `heldElapsedLabel` (computed earlier, above), for
  // the CUSTOMER's own hold instead — see `customerHeldElapsedSeconds`'s
  // own doc comment.
  const customerHeldElapsedLabel =
    customerOnHold && customerHeldElapsedSeconds !== undefined
      ? formatElapsedTime(customerHeldElapsedSeconds)
      : undefined;
  // Whether the AGENT is currently self-held (only meaningful once
  // `isConference` — see that const's own doc comment). Per explicit
  // direction ("lock down most controls... Mute/Keypad/Consult/Add Video
  // disable... roster Hold/Transfer/Drop per participant stay usable"),
  // LATER narrowed by a follow-up ("keep the consult button active even
  // when agent is on hold") — Consult stays usable (the agent can still
  // start a new consult, e.g. to loop in one more person, before
  // resuming); Mute/Keypad/Add Video still gate on this (nothing to mute
  // or dial while the agent isn't actually on the line). Deliberately
  // does NOT touch the roster's own per-participant controls (Hold/
  // Transfer/Drop, `rosterInteractive`) — those govern the CONFERENCE
  // among everyone else, which keeps running uninterrupted while the
  // agent steps away (per explicit confirmation: "customer and
  // colleagues [should] still be able to talk to each other
  // uninterrupted").
  const isSelfHeld = onHold && isConference;
  // Notifies the caller every time the roster's actual MEMBERSHIP changes
  // (a merge or a drop) — see `onColleaguesChange`'s own doc comment.
  // Deliberately keyed on `colleagues` itself, not called inline inside
  // `handleMergeConsult`/`handleDropColleague`, so this fires correctly
  // regardless of which of those (or any future one) changed the array,
  // without each having to separately compute/pass the resulting list.
  // `onColleaguesChange` itself isn't in the dep array — a caller that
  // doesn't memoize it shouldn't re-fire this on every one of its own
  // unrelated re-renders.
  useEffect(() => {
    onColleaguesChange?.(colleagues.map((c) => ({ id: c.id, name: c.name })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colleagues]);
  // Picks up a colleague the PAGE added directly to `Thread.colleagues`
  // (`initialColleagues`) without this bar ever remounting — needed for
  // "Join call" (`onJoinCall`'s own doc comment): joining a separately-
  // dialed agent/skill call writes straight onto the CUSTOMER interaction's
  // own persisted thread, which this bar is often already mounted and
  // displaying (the agent triggered "Join call" from the CUSTOMER side's own
  // Consult/Transfer popover, not the agent's) — no interaction/thread id
  // changed, so the `key`-based remount (`initialColleagues`'s own doc
  // comment above) never fires and the lazy `useState` initializer never
  // re-runs. This effect is the other half: merge in any `initialColleagues`
  // entry not already present locally. One-directional (only ADDS missing
  // ids, never removes) — a local drop already round-trips out via
  // `onColleaguesChange` above, so by the time this runs again
  // `initialColleagues` itself reflects the removal too, same eventual-
  // consistency every other two-way prop pair on this bar already relies on.
  // Bails out (returns the same `prev` reference) when nothing's missing, so
  // this never triggers an extra render just because `initialColleagues` is
  // a fresh array reference every parent render.
  useEffect(() => {
    if (!initialColleagues?.length) return;
    setColleagues((prev) => {
      const prevIds = new Set(prev.map((c) => c.id));
      const missing = initialColleagues.filter((c) => !prevIds.has(c.id));
      if (missing.length === 0) return prev;
      return [...prev, ...missing.map((c) => ({ id: c.id, name: c.name, isOnHold: false }))];
    });
  }, [initialColleagues]);
  // "Just changed" flourish for the Conference tag (below) — per explicit
  // follow-up request ("make the conference pill stand out more ... try a
  // little animation bubble effect"), then revised several times more:
  //  1. First pass was a soft `animate-ping` ring, deemed too subtle.
  //  2. Second pass added a second staggered ring + a `zoom-in` pop, deemed
  //     too busy (and started immediately, with no pause to actually
  //     notice a "before" state first).
  //  3. Third pass: no rings at all, a single CSS `scale-125` toggle
  //     (delayed half a second, grow-then-settle).
  //  4. This pass, per the LATEST explicit follow-up ("the conference pill
  //     animation can be a bit more lively. Like two bubbles so it seems
  //     more organic" — confirmed answer: "Double bounce"): a single smooth
  //     grow-then-settle read as a little flat, so the Tag now plays TWO
  //     visible rebounds instead of one — `BUBBLE_SCALE_KEYFRAMES` below
  //     (100% → 130% → 90% → 110% → 100%), like a ball settling after two
  //     bounces, via `framer-motion`'s keyframe-array `animate` (already a
  //     dependency as of the roster strip's own `layout` animations — no
  //     new library for this). `BUBBLE_DELAY_MS` is still the pause before
  //     this starts at all — the actual state change (someone joins/drops)
  //     happens instantly, then this flourish fires half a second later, so
  //     there's a beat where the roster itself visibly updates first,
  //     before the pill reacts. Tracked via a ref (not just comparing to
  //     the previous render's own value) specifically so this only fires
  //     on a REAL change, not on every re-render this bar happens to get
  //     while the count stays the same — seeded from
  //     `lastBouncedColleagueCountByCallInstance` (module-level, see its
  //     own doc comment) rather than unconditionally from `colleagues.
  //     length`, so a REMOUNT of this same underlying call doesn't lose
  //     track of what it had already bounced for. Falls back to the
  //     current count when there's no recorded history yet (a genuinely
  //     new call, or `callInstanceId` wasn't passed) — the original,
  //     "no bounce on first mount" behavior.
  const prevColleagueCountRef = useRef(
    (callInstanceId !== undefined && lastBouncedColleagueCountByCallInstance.get(callInstanceId)) ??
      colleagues.length
  );
  const [conferenceBubbling, setConferenceBubbling] = useState(false);
  const BUBBLE_DELAY_MS = 500;
  // Total time the two-bounce keyframe sequence itself takes to play,
  // below — `conferenceBubbling` only needs to stay `true` for this long
  // before resetting; the keyframes already end back at scale 1 on their
  // own, this is just bookkeeping so a second change mid-bounce starts
  // clean rather than compounding onto an in-flight one.
  const BUBBLE_DURATION_MS = 600;
  const bubbleTimeoutRef = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (colleagues.length === prevColleagueCountRef.current) return;
    // Per explicit bug report ("the double bounce animation only happens
    // in the first instance when a conference call is created. Adding more
    // participants does not trigger the animation") — root cause #2 (#1 was
    // `callInstanceId`/the module-level Map above): React's `StrictMode`
    // (on in this app — see main.tsx) deliberately double-invokes a mount's
    // own effects in development — run, clean up, run again — specifically
    // to catch effects that aren't safe to repeat. This effect USED to
    // mark `prevColleagueCountRef`/the Map as "already seen" immediately,
    // the moment it decided to schedule a bounce — so StrictMode's own
    // sequence played out as: (1) run — detects the change, schedules a
    // timeout, marks the count as seen; (2) cleanup — cancels that pending
    // timeout; (3) run again — checks the SAME count, which the first run
    // already marked as seen, so it silently does nothing. The bounce was
    // scheduled once and then cancelled, forever. Fixed by deferring BOTH
    // "mark this as seen" writes into the timeout's own callback, so they
    // only actually happen once the bounce truly fires — the second
    // (StrictMode) run then re-schedules a fresh timeout exactly like the
    // first one did, instead of seeing stale "already handled" bookkeeping
    // that was never actually acted on.
    const nextCount = colleagues.length;
    bubbleTimeoutRef.current = window.setTimeout(() => {
      prevColleagueCountRef.current = nextCount;
      if (callInstanceId !== undefined) {
        lastBouncedColleagueCountByCallInstance.set(callInstanceId, nextCount);
      }
      setConferenceBubbling(true);
      bubbleTimeoutRef.current = window.setTimeout(() => setConferenceBubbling(false), BUBBLE_DURATION_MS);
    }, BUBBLE_DELAY_MS);
    return () => window.clearTimeout(bubbleTimeoutRef.current);
  }, [colleagues.length]);
  const [consult, setConsult] = useState<VoiceCallConsult | undefined>(undefined);
  // Collapsed by default — the conference/merged-call roster disclosure
  // (below) replaces the old always-visible pill strip, so a plain call
  // isn't forced to carry an empty-looking affordance either; purely local
  // UI state, same "no need to survive a remount" reasoning the old
  // `ConsultBanner`'s own `conferenceExpanded` used to follow.
  const [rosterExpanded, setRosterExpanded] = useState(false);
  // Which colleague row (if any) just landed via a merge — per explicit
  // follow-up request ("if a consult is merged I like auto-opening the list
  // to show all of the controls, and animating the newly added
  // participant"). Confirmed the collapsed-during-consult behavior above
  // stays as-is; this only covers the MOMENT a consult turns into a real
  // conference member (`handleMergeConsult`, below), which both expands
  // the roster AND sets this so that one row's own entrance can be called
  // out from the rest of a roster that's otherwise all appearing at once
  // (it was collapsed going into the merge). Auto-clears after a few
  // seconds, same "flip a flag, auto-revert" idiom this file's own
  // confirm states already use — this is a one-shot entrance cue, not a
  // persistent highlight.
  const [recentlyMergedColleagueId, setRecentlyMergedColleagueId] = useState<string | null>(null);
  useEffect(() => {
    if (!recentlyMergedColleagueId) return;
    const timeout = window.setTimeout(() => setRecentlyMergedColleagueId(null), 2000);
    return () => window.clearTimeout(timeout);
  }, [recentlyMergedColleagueId]);

  // Per explicit request ("when end call is clicked transition the end
  // call button to a hanging up state (disabled) then disable the other
  // buttons at the same time and animate the call controls out (down)"),
  // refined by a later explicit follow-up ("wait one second after the
  // call is ended before animating out the controls"): two states, not
  // one, so the disabled "hanging up" look and the slide-out animation
  // don't happen in the same instant. `isEnding` flips immediately on
  // click and gates the disabling half — every other control below reads
  // `disabled={isEnding}` (or ORs it into a disabled expression it already
  // had, e.g. Record/masked) and the End Call button itself swaps to its
  // disabled "Hanging Up..." look right away. `isExiting` only flips a
  // full second later (`HANG_UP_HOLD_MS` below) and is what the outer
  // card's own transition classes (see that div's doc comment below)
  // actually key off of — so an agent sees the "hanging up" state hold for
  // a beat before the bar starts sliding away, instead of both happening
  // at once. The real `onHangUp` callback — the one thing here that
  // actually closes the channel (see this file's own top doc comment) —
  // is deliberately DEFERRED past both delays (the 1s hold plus the exit
  // transition's own duration) rather than fired on click: this whole bar
  // unmounts the instant the caller closes the channel (see each tier
  // page's own "voice has no composer" branch), which would cut the
  // hold/exit sequence short if `onHangUp` ran synchronously.
  const HANG_UP_HOLD_MS = 1000;
  const HANG_UP_EXIT_MS = 300;
  const [isEnding, setIsEnding] = useState(false);
  // Per a real, reported ADA/accessibility gap (found while reviewing this
  // component for a lyra-ui port): Record used to be natively `disabled`
  // while `masked` was on, which — combined with `Button`'s own shared
  // `disabled:pointer-events-none`/`disabled:opacity-40` styling and the
  // native `disabled` attribute's own focus removal — made the `Tooltip`
  // explaining WHY it's disabled ("Recording disabled while masking is
  // on") completely unreachable for everyone: a mouse user can't hover a
  // `pointer-events-none` element to trigger it, and a keyboard/screen-
  // reader user can't tab to an element the browser has removed from the
  // tab order at all. `recordDisabled` now backs an `aria-disabled`
  // instead (see the Record button's own call site below) — the button
  // stays hoverable/focusable, Radix's `Tooltip.Trigger` opens on either,
  // and this same boolean still blocks the actual click/keyboard-activate
  // behavior and paints the same dimmed look, so it reads and behaves as
  // disabled without hiding why.
  const recordDisabled = masked || isEnding;
  const [isExiting, setIsExiting] = useState(false);
  const hangUpTimeoutsRef = useRef<number[]>([]);
  useEffect(() => {
    return () => {
      hangUpTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);
  // Per explicit follow-up bug report ("when the call controls animate out
  // the main container drops instantly instead of animating with the
  // controls"): the slide/fade transition above only ever moved this bar
  // visually — it never shrank the actual space this bar RESERVES in the
  // caller's flex column (see this file's own top doc comment: this whole
  // component is a `shrink-0` flex sibling of `InteractionTranscript`), so
  // that space stayed put for the full exit transition and only vanished
  // the instant this component actually unmounts (once `onHangUp` fires
  // and the caller closes the channel) — a hard one-frame snap for
  // whatever sits above it, landing right as the slide/fade was still
  // finishing. Collapsing this bar's own rendered height to 0 in lock-step
  // with that same transition means the transcript column above grows
  // into the vacated space gradually, over the same 300ms, instead of
  // jumping the instant this bar disappears.
  //
  // `collapseHeight` is `null` while this bar is in its normal (or merely
  // "hanging up"/disabled) state — no inline height override, sized by its
  // own content exactly as it always was. It's only ever set once
  // `isExiting` flips: first to this bar's OWN just-measured rendered
  // height (a CSS `height` transition can't animate from `auto`, only
  // between two concrete pixel values — setting it to the height it
  // already visually has causes no jump), then, one animation frame later,
  // down to `0` — that second state change is what the outer div's own
  // `transition-all` class (below) actually animates. `overflow-hidden`
  // rides along with the collapse (see that div's own style/className) so
  // the padding/content don't visibly poke out past the shrinking box.
  const barRef = useRef<HTMLDivElement>(null);
  const [collapseHeight, setCollapseHeight] = useState<number | null>(null);

  // Per an explicit follow-up request ("when the width of the call
  // controls goes below 991px make the hold/mask/record/keypad/transcript/
  // volume icon only buttons and 40px", then "when the call controls go
  // below 768px make the mute/video/end call buttons icon buttons 40px"):
  // this bar regains a measured, self-width-driven responsive split — NOT
  // the old three-way wide/compact/stretch toggle this file's own top doc
  // comment describes removing (that one swapped the WHOLE bar between
  // renderings at a single 768px threshold and got removed over a real
  // resize bug). This is two independent, narrower thresholds layered on
  // top of the current single (labeled) rendering: Hold through Volume
  // drop to icon-only `CompactCallControlButton` + `Tooltip` first, at
  // 991px, while Mute/Add video/End Call keep their labels down to a
  // second, narrower 768px threshold — matching the reference screenshot,
  // which still shows "Mute"/"Add video"/"End Call" as visible text at a
  // width where Hold-through-Volume have already gone icon-only. Both
  // thresholds are measured off the same `ResizeObserver`, watching
  // `cardRef` (the actual bordered card below, not the outer full-bleed
  // wrapper `barRef` tracks — that wrapper carries its own `px-6` padding,
  // which would push the effective trigger width off by that inset) —
  // same "measure my own container, not the viewport" pattern
  // `ScheduleToolbar`'s own `containerRef`/`isWide`/`isCompact`
  // (SchedulePanel.tsx) already uses, and the same one this file's own
  // now-removed `isCompact` used to use before it was dropped.
  const CONTROLS_COMPACT_BREAKPOINT = 991;
  const CONTROLS_ICON_ONLY_BREAKPOINT = 768;
  const cardRef = useRef<HTMLDivElement>(null);
  // This bar's own Consult button, self-ref'd so ITS OWN click can
  // explicitly set `consultAnchorRef` to itself before opening — see that
  // button's own `onClick` below for why this turned out to be necessary
  // (relying on `consultAnchorRef.current` reverting to `null`/`children`
  // on close did not reliably re-anchor the popover back here on the next
  // open, confirmed live: the popover kept reopening at the LAST external
  // anchor's position even after the ref was correctly nulled out on
  // close). Always setting a real, explicit anchor on every open — never
  // leaning on the null-means-fall-back-to-children path at all — sidesteps
  // whatever that bug is.
  const consultButtonSelfRef = useRef<HTMLButtonElement>(null);
  const [controlsCompact, setControlsCompact] = useState(false);
  const [controlsIconOnly, setControlsIconOnly] = useState(false);
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      setControlsCompact(width < CONTROLS_COMPACT_BREAKPOINT);
      setControlsIconOnly(width < CONTROLS_ICON_ONLY_BREAKPOINT);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!isExiting) return;
    const el = barRef.current;
    if (!el) return;
    setCollapseHeight(el.getBoundingClientRect().height);
    const raf = requestAnimationFrame(() => setCollapseHeight(0));
    return () => cancelAnimationFrame(raf);
  }, [isExiting]);
  // Starting a consult — extracted out of `ConferencePicker`'s own
  // `onSelect` prop (its call site, below) so an EXTERNAL caller can start
  // the exact same consult without going through that picker's UI at all —
  // see `consultSkillRequest`'s own doc comment (`VoiceCallControlsProps`)
  // for the concrete case this exists for ("AI next best action" suggesting
  // a specific skill; per explicit follow-up, "if ai-assist panel is
  // active and shows these action buttons, go straight to consult with
  // skill" — clicking one shouldn't dump the agent into the picker to
  // find and click that same skill a second time).
  const handleConsultSelect = (person: ConferencePickerPerson) => {
    setConferenceOpen(false);
    setConsult({
      id: person.id,
      name: person.name,
      isOnHold: false,
      isInternalAgent: person.isInternalAgent,
    });
    setOnHold(true);
    // See this same reasoning at the original call site below — force the
    // roster disclosure closed the moment a NEW consult starts.
    setRosterExpanded(false);
  };
  // Acts on `consultSkillRequest` the moment a caller sets it — matches
  // against `CONFERENCE_SKILLS`' own `name` (case-insensitive, since a
  // caller is passing a human label like "Technical Support", not one of
  // this file's own `skill-...` ids) and, if found, starts the consult
  // immediately via `handleConsultSelect` exactly as if the agent had
  // opened the picker, switched to Skills, and clicked it themselves. Does
  // nothing while already consulting (`consult` truthy) — no real meaning
  // to "start a second consult" over an existing one, and silently
  // overwriting the agent's own in-progress one would be surprising.
  // Always reports "handled" regardless of whether it actually matched or
  // was skipped, same "the caller's own request state can't get stuck
  // forever" convention `create-new.tsx`'s own `dialpadRequest` effect
  // follows.
  useEffect(() => {
    if (!consultSkillRequest) return;
    if (!consult) {
      const skill = CONFERENCE_SKILLS.find(
        (s) => s.name.toLowerCase() === consultSkillRequest.toLowerCase()
      );
      if (skill) handleConsultSelect(skill);
    }
    onConsultSkillRequestHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consultSkillRequest]);
  // Cancel — ported from the reference app's `startVoiceCallConsult`'s
  // cancel path: the private side-conversation is abandoned, and the
  // primary customer (auto-held the instant the consult started) resumes.
  // Leaves `colleagues` untouched — cancelling a NEW consult never affects
  // anyone already merged in from an earlier one.
  const handleCancelConsult = () => {
    setConsult(undefined);
    setOnHold(false);
  };
  // Swap — per explicit follow-up request ("provide a way to swap and
  // hold between the consult and the customer"): flips exactly which of
  // the two legs is live vs. held, in lockstep — captures the CURRENT
  // `onHold` value before either update lands, since the new consult-hold
  // state is simply the old customer-hold state (and vice versa). Only
  // meaningful while a consult is in progress; the only two things that
  // call this are the customer's and the consult's own Hold buttons in
  // `ConsultBanner` (both wired to this SAME function — see that
  // component's own doc comment for why pressing either one is identical).
  const handleSwapConsult = () => {
    if (!consult) return;
    setOnHold(!onHold);
    setConsult({ ...consult, isOnHold: onHold });
  };
  // Merge — ported from the reference app's `mergeVoiceCallConsult`: the
  // consult becomes a real `CallColleague` and the primary customer resumes
  // into what's now a three-(or-more-)way conference.
  const handleMergeConsult = () => {
    if (!consult) return;
    // `setCustomerOnHold(false)` — NOT carried forward from `onHold` —
    // per a confirmed bug report ("when additional participants are
    // merged into a conference call, the voice call puts the customer on
    // hold. That shouldn't be the behavior. The default should be no one
    // is on hold unless the user/agent selected hold"). An earlier pass
    // here carried the customer's pre-merge `onHold` value into their new
    // independent `customerOnHold` field (see `isConference`/
    // `customerOnHold`'s own doc comments, above), reasoning "don't
    // silently un-hold someone genuinely on hold" — but that conflated
    // two different things: `onHold` is true at this exact moment ONLY
    // because `ConferencePicker`'s own `onSelect` auto-holds the customer
    // for the DURATION of the private consult (so they don't overhear
    // it) — a transient side effect of consulting, not a deliberate
    // choice the agent made about the customer. That transient hold ends
    // the instant the consult itself ends, i.e. right here at merge — the
    // customer (and every other participant) should always start a new
    // conference un-held, exactly like every other colleague entry
    // already does (`isOnHold: false`, right below), until the agent
    // deliberately holds someone afterward.
    updateCustomerOnHold(false);
    setColleagues((prev) => [
      ...prev,
      { id: consult.id, name: consult.name, isOnHold: false, isInternalAgent: consult.isInternalAgent },
    ]);
    setConsult(undefined);
    setOnHold(false);
    // Per explicit follow-up request ("if a consult is merged I like
    // auto-opening the list to show all of the controls, and animating the
    // newly added participant") — the roster stayed deliberately collapsed
    // for the DURATION of the consult (per this bar's own "keep things
    // simpler" rule, confirmed as still wanted), but a merge is the moment
    // that private side-conversation becomes a real, visible conference
    // member — worth surfacing immediately rather than leaving the agent to
    // notice (or go looking for) it.
    setRosterExpanded(true);
    setRecentlyMergedColleagueId(consult.id);
  };
  // Transfer — per explicit request ("a user can toggle between an agent or
  // skill and customer. Show a transfer icon next to the agent/skill so
  // upon talking with them a user can then simply transfer the customer"):
  // completing a transfer means THIS agent's own leg is done — the customer
  // is now connected with the consult target instead — so this reuses
  // `handleHangUp` wholesale (same animated exit, same "any in-flight
  // consult is abandoned outright" semantics that function's own doc
  // comment already describes) rather than inventing a second, parallel
  // end-of-call path. Declared here (not inlined at `ConsultBanner`'s call
  // site) purely so it reads as its own named action, same convention every
  // other consult/colleague handler on this bar already follows.
  const handleTransferConsult = () => {
    if (!consult) return;
    const name = consult.name;
    handleEndForEveryone();
    onTransferComplete?.(name);
  };
  // Drop — ported from the reference app's `dropVoiceCallColleague`. Only
  // ever fired from `ParticipantChip`'s own Check/X confirm step, never
  // directly on a single click (see that component's own doc comment) —
  // this function itself doesn't need its own confirmation.
  const handleDropColleague = (colleagueId: string) => {
    setColleagues((prev) => prev.filter((c) => c.id !== colleagueId));
  };
  // Row-level hold for one specific colleague — ported from the reference
  // app's `toggleVoiceCallColleagueHold`. Independent of the primary
  // customer's own hold (`onHold`/`setOnHold`) and of every OTHER
  // colleague's — see `CallColleague.isOnHold`'s own doc comment.
  const handleToggleColleagueHold = (colleagueId: string) => {
    setColleagues((prev) => prev.map((c) => (c.id === colleagueId ? { ...c, isOnHold: !c.isOnHold } : c)));
  };
  // Transfer to an already-merged colleague — per explicit follow-up
  // request ("after an agent is added to a conference, the customer can be
  // transferred from that point to the agent that's in the conference").
  // Used to be a decorative no-op (an earlier explicit request, "remove all
  // of the notifications that trigger upon any action," had stripped its
  // placeholder toast with nothing real to do instead) — now reuses the
  // exact same "this agent's own leg is done" ending `handleTransferConsult`
  // already established, just triggered from the roster's own Transfer icon
  // (`ParticipantRow`'s onTransfer, below) instead of the active-consult
  // card's.
  const handleTransferColleague = (colleague: CallColleague) => {
    handleEndForEveryone();
    onTransferComplete?.(colleague.name);
  };
  // Cold transfer — per explicit follow-up request ("the consult popup
  // includes the option to 'cold transfer' right to another agent or
  // skill"): `ConferencePicker`'s own per-row Transfer icon used to be
  // fully decorative (no `onClick` at all) — this hands the customer
  // straight to whoever was picked WITHOUT ever starting a consult first,
  // same "this agent's own leg is done" ending every other Transfer action
  // on this bar already uses.
  const handleColdTransfer = (person: ConferencePickerPerson) => {
    setConferenceOpen(false);
    handleEndForEveryone();
    onTransferComplete?.(person.name);
  };
  // Per explicit follow-up request ("look at ... Microsoft Teams and other
  // similar apps for how a user can end a group call, or choose to leave
  // it"): Teams gives its organizer a plain "Leave" by default with "End
  // meeting" tucked behind a chevron; Zoom's single "End" button opens a
  // two-option choice ("End Meeting for All" vs "Leave Meeting"), no extra
  // confirmation on top of picking one. This bar follows Zoom's shape
  // (`showLeaveChoice`/`EndCallChoiceMenu`, both below) — a plain 1:1 call
  // keeps today's single-click hang-up untouched; a Conference or Merge
  // Calls party gets the two-option popover instead.
  //
  // `showLeaveChoice` — true once there's actually someone who'd keep the
  // call going without this agent (a merged colleague, OR a bridged Merge
  // Calls partner) — never true for a plain 1:1 call, matching both
  // reference apps' own identical gating.
  const showLeaveChoice = colleagues.length > 0 || !!mergedInteractions?.length;
  const [endCallMenuOpen, setEndCallMenuOpen] = useState(false);
  // Inline "Confirm End Call?" — per explicit request ("any end call should
  // have a confirmation step"), only for the plain 1:1 single-click path
  // below: once `showLeaveChoice` is true, opening `EndCallChoiceMenu` and
  // then picking "Leave"/"End Call for Everyone" is already its own
  // two-step confirmation, so this doesn't layer a second one on top of
  // that. Same lightweight flip-the-label-for-a-few-seconds pattern used
  // everywhere else this request touched, not a popover.
  const [confirmingEndCall, setConfirmingEndCall] = useState(false);
  useEffect(() => {
    if (!confirmingEndCall) return;
    const timeout = window.setTimeout(() => setConfirmingEndCall(false), 5000);
    return () => window.clearTimeout(timeout);
  }, [confirmingEndCall]);
  // Which option was actually picked from `EndCallChoiceMenu` — purely so
  // the animated-exit label below (`endingLabel`) can say "Leaving..."
  // instead of "Hanging Up..."/"Ending All Calls..." when that's what's
  // actually happening. Irrelevant (stays at its default) for the plain
  // 1:1 case, where there's no menu to have picked anything from.
  const [endAction, setEndAction] = useState<"end" | "leave">("end");
  // Shared animated-exit sequencing — was `handleHangUp`'s own inline body;
  // factored out so both `handleEndForEveryone` and the new `handleLeaveCall`
  // (below) get the identical spinner/hold/fade timeline and the identical
  // double-fire guard/popover-closing behavior, differing only in which
  // real action actually ends the call once the animation finishes.
  const beginHangUpSequence = (finalAction: () => void) => {
    // Guards against a double-fire (e.g. a stray extra click before the
    // button's own `disabled` re-renders) from scheduling the end callback
    // twice.
    if (isEnding) return;
    setIsEnding(true);
    // Force-close the Keypad/Conference popovers too — don't leave a
    // conflicting open state showing once the call is ending. Any
    // in-flight consult is abandoned outright (not merged) — ending the
    // whole call takes the private side-conversation down with it, same as
    // hanging up on a real phone mid-consult would.
    setKeypadOpen(false);
    setConferenceOpen(false);
    setConsult(undefined);
    hangUpTimeoutsRef.current.push(
      window.setTimeout(() => {
        setIsExiting(true);
        hangUpTimeoutsRef.current.push(window.setTimeout(finalAction, HANG_UP_EXIT_MS));
      }, HANG_UP_HOLD_MS)
    );
  };
  // Per explicit follow-up ("look at end all icon for a merged call and the
  // end call button from the original voice controls. They seem to be
  // redundant in this scenario"): this bar's own roster strip used to carry
  // a SECOND "end" control (a small icon + inline confirm, "End all calls")
  // whenever a Merge Calls bridge was active — redundant with this button,
  // which was always visible too, just with narrower (single-call) scope.
  // That second control is gone now (see the roster strip's own comment);
  // this ONE button (today's default choice, and `EndCallChoiceMenu`'s own
  // "End Call for Everyone" option once a choice exists) picks the right
  // scope itself instead — `onEndAllCalls` (ends every bridged member at
  // once) when `mergedInteractions` is non-empty, the original single-call
  // `onHangUp` otherwise. Falls back to `onHangUp` if a caller wires
  // `mergedInteractions` without also wiring `onEndAllCalls` — same
  // "missing handler, don't crash" convention every other optional callback
  // here already follows.
  const handleEndForEveryone = () => {
    setEndAction("end");
    beginHangUpSequence(() => {
      if (mergedInteractions?.length && onEndAllCalls) {
        onEndAllCalls();
      } else {
        onHangUp();
      }
    });
  };
  // New — per the same explicit follow-up: lets the agent step away while
  // the call keeps going for whoever's left, instead of always taking
  // everyone down with it.
  //
  // Merge Calls (`mergedInteractions.length > 0`): a REAL, different
  // outcome from `handleEndForEveryone` above — un-merge first
  // (`onUnmergeCalls`, already wired in from the page, already splits the
  // bridge back into two fully independent interactions) and only THEN end
  // this agent's own leg (`onHangUp`). The other bridged interaction keeps
  // running, genuinely independent — it already has its own separate
  // `VoiceCallControls` instance once that interaction is viewed, so there's
  // nothing else this needs to do for it to keep going.
  //
  // Conference (`colleagues.length > 0`, no merge): there is NO real
  // telephony backend here modeling "the call continues without the
  // agent" — `colleagues` is a roster riding on this agent's own `Thread`,
  // not an independently-running call of its own, so there's nothing left
  // for "leave" to do differently from "end for everyone" without one.
  // This branch is just `onHangUp()` — the SAME single call
  // `handleTransferConsult` above already reuses for its own identical
  // "this agent's own leg is done" case — which means Leave and End Call
  // for Everyone are functionally IDENTICAL for a pure-Conference call
  // today. Accepted, not hidden: the menu still shows both options for
  // mental-model consistency with the Merge Calls case above, where they
  // genuinely do differ — revisit this the moment a real backend can
  // actually represent a conference continuing without this agent.
  const handleLeaveCall = () => {
    setEndAction("leave");
    beginHangUpSequence(() => {
      if (mergedInteractions?.length) {
        onUnmergeCalls?.();
      }
      onHangUp();
    });
  };
  // Resting label is always just "End Call" now — the old merge-aware
  // "End All Calls" nuance moved into `EndCallChoiceMenu`'s own "End Call
  // for Everyone" option label instead, since clicking this button no
  // longer hangs up directly once `showLeaveChoice` is true (it opens that
  // menu instead) — there's no longer a resting state where this label
  // needs to pre-announce which scope a direct click would use.
  const endCallLabel = "End Call";
  const endingLabel =
    endAction === "leave" ? "Leaving..." : mergedInteractions?.length ? "Ending All Calls..." : "Hanging Up...";
  // The End Call button's own click handler — opens `EndCallChoiceMenu`
  // instead of hanging up directly once there's an actual choice to make
  // (`showLeaveChoice`); otherwise arms `confirmingEndCall`, which swaps the
  // ENTIRE control for an explicit "End call?" + Check/X confirm (below) —
  // per explicit follow-up ("I find the confirmation to end a call
  // confusing and not noticeable. Don't realize I need to click the same
  // icon twice"), a first pass that just relabeled the same button in place
  // wasn't noticeable enough. Only the Check button actually calls
  // `handleEndForEveryone`.
  const handleEndCallButtonClick = () => {
    if (showLeaveChoice) {
      setEndCallMenuOpen((open) => !open);
      return;
    }
    setConfirmingEndCall(true);
  };

  // Conference/Merged-call tags — pulled out into one shared fragment (same
  // "render in two possible positions without duplicating the JSX" reason
  // `trailingButtons`, just below, already exists for) so the identity
  // block's own two call sites (inline with the name on the wide/bottom-bar
  // host, or on their own line under the timer on the narrow rail — see
  // each call site's own doc comment) can't drift out of sync with each
  // other. Per explicit follow-up request ("move the conference pill in
  // the left rail view under the timer and above the controls"): sharing
  // the NAME's line worked fine on the wide bottom bar (plenty of room),
  // but crowded/truncated the customer name unnecessarily in the narrow
  // rail, where this now gets its own line instead.
  const conferenceTags = (
    <>
      {/* Conference indicator — per explicit follow-up request ("show in
          the voice control bar that there is a conference happening. A
          label and/or icon calling attention that this call is in a
          conference"): once any colleague is actually merged in. Same
          `Users` glyph the left-nav assignment card now also shows for
          this exact state (`InteractionNavItemProps.isConferenceCall`,
          interaction-nav-item.tsx) — one consistent "this is a conference"
          signal across both surfaces.

          Per a design critique (this one "Conference" tag used to ALSO
          cover a Merge-Calls bridge — two structurally different
          relationships rendering as the exact same chip, with no way to
          tell which kind of multi-party state was actually active): this
          tag is now SCOPED to `colleagues` only — an internal agent/skill
          merged into this one customer's own thread — and a second,
          separate "Merged call" tag (below) covers the bridged-interaction
          case instead. Both can render at once, reflecting that they
          really are two independent things that can both be true on the
          same call at the same time — collapsing that reality down to a
          single chip is exactly what created the ambiguity. */}
      {colleagues.length > 0 && (
        // Per explicit follow-up request ("make the conference pill stand
        // out more, move it away from the name a little bit so it is more
        // noticeable, change color, try a little animation bubble
        // effect"): `ml-2` on top of this row's own `gap-1.5` gives the
        // pill noticeably more breathing room from the customer name
        // specifically (the "Merged call" tag right after it, if also
        // showing, stays at the plain `gap-1.5` distance — the ask was
        // separation from the NAME, not from this tag's own neighbor) —
        // only meaningful on the wide host's inline-with-name call site;
        // harmless (just an unused extra left margin) on the rail's own
        // separate-line call site. `purple` (was `info`/blue, which read
        // as just another status chip) is one of Tag's three fixed
        // categorical-accent variants, same family "Merged call" already
        // uses (`teal`) but a visually distinct hue, so the two multi-
        // party tags don't read as the same color family. Per a round of
        // later explicit follow-ups (full history on `conferenceBubbling`'s
        // own doc comment above): a single grow-then-settle scale read as
        // a little flat ("a bit more lively ... like two bubbles so it
        // seems more organic"), so this is now a `framer-motion` keyframe-
        // array animation — two visible rebounds (100% → 130% → 90% →
        // 110% → 100%) instead of one smooth ease — on a plain wrapping
        // `motion.span` around the otherwise-unchanged `Tag`, delayed half
        // a second after the roster actually changes. `animate`'s own
        // value only ever switches between a static `1` and the keyframe
        // array (never torn down mid-flight some other way), so framer-
        // motion always plays the full sequence once per real
        // `conferenceBubbling` flip rather than needing this component to
        // hand-manage individual animation steps.
        <motion.span
          className="ml-2 inline-flex shrink-0"
          animate={{ scale: conferenceBubbling ? [1, 1.3, 0.9, 1.1, 1] : 1 }}
          transition={{
            duration: BUBBLE_DURATION_MS / 1000,
            times: [0, 0.25, 0.5, 0.75, 1],
            ease: "easeInOut",
          }}
        >
          <Tag
            label="Conference"
            variant="purple"
            shape="pill"
            icon={<Users className="h-3 w-3" strokeWidth={1.5} />}
          />
        </motion.span>
      )}
      {/* Merged-call indicator — a Merge-Calls bridge (two fully separate
          Interactions spliced together), distinct from the internal
          "Conference" case above. Reuses `Merge`, the SAME icon the
          "Merge Calls" kebab menu item already uses (channel-row.tsx) —
          one consistent glyph for this concept across the entry point and
          the resulting state, same reasoning the Conference tag's own
          `Users` glyph already follows for ITS concept. `teal` (one of
          Tag's three fixed categorical-accent variants — see
          `TagVariant`'s own doc comment, tag.tsx) rather than `info`
          specifically so it reads as a visually distinct category from
          the blue "Conference" tag, not a second copy of the same status
          color. */}
      {!!mergedInteractions?.length && (
        <Tag
          label="Merged call"
          variant="teal"
          shape="pill"
          className="shrink-0"
          icon={<Merge className="h-3 w-3" strokeWidth={1.5} />}
        />
      )}
    </>
  );

  // Mute/Add video/End Call — pulled out into one shared fragment (not
  // inlined at a single call site) so `mergeTrailingIntoCluster`'s own doc
  // comment's "same buttons, different box" merge can reuse this EXACT
  // JSX from either of its two possible positions without duplicating it
  // (and risking the two copies drifting — see `scroll-chevron.tsx`'s own
  // doc comment in lyra-ui for the precedent this avoids).
  const trailingButtons = (
    <>
      {/* Mute — moved out of the centered cluster above and given
          `strong` (see `WideCallControlButton`'s own doc comment for
          what that darkens) per the reference screenshot, which shows
          this icon visibly darker than the rest of the bar. Behavior
          unchanged; no more wrapping `Tooltip` (see the block comment
          a few controls up for why). */}
      {controlsIconOnly ? (
        <Tooltip content={muted ? "Unmute" : "Mute"} placement="top">
          <CompactCallControlButton
            icon={muted ? <MicOff className="h-5 w-5" strokeWidth={1.5} /> : <Mic className="h-5 w-5" strokeWidth={1.5} />}
            active={muted}
            strong
            // See `trailingControlsPlain`'s own doc comment — drops the
            // bordered `outline` look for the left nav's narrow host.
            variant={trailingControlsPlain ? undefined : "outline"}
            aria-label={muted ? "Unmute" : "Mute"}
            onClick={() => setMuted((m) => !m)}
            // `isSelfHeld` — nothing to mute while the agent isn't on the
            // line (see that const's own doc comment, above).
            disabled={isEnding || isSelfHeld}
          />
        </Tooltip>
      ) : (
        <WideCallControlButton
          icon={muted ? <MicOff className="h-5 w-5" strokeWidth={1.5} /> : <Mic className="h-5 w-5" strokeWidth={1.5} />}
          label={muted ? "Unmute" : "Mute"}
          active={muted}
          strong
          // Per explicit request ("make the mute / video buttons
          // outline icon buttons") — see `WideCallControlButton`'s own
          // `variant` doc comment.
          variant="outline"
          onClick={() => setMuted((m) => !m)}
          // See `isEnding`'s/`isSelfHeld`'s own doc comments, above.
          disabled={isEnding || isSelfHeld}
        />
      )}
      {/* Add video — same `strong` darkening as Mute per the reference
          screenshot (only visible in practice where `showAddVideo` is
          true, i.e. Phase 2 — Phase 1 hides this button entirely, see
          `showAddVideo`'s own doc comment above). Icon swap: slashed =
          off (no video), plain = on (video added), matching Mute's own
          convention. */}
      {showAddVideo && (controlsIconOnly ? (
        <Tooltip content={videoAdded ? "Remove video" : "Add video"} placement="top">
          <CompactCallControlButton
            icon={videoAdded ? <Video className="h-5 w-5" strokeWidth={1.5} /> : <VideoOff className="h-5 w-5" strokeWidth={1.5} />}
            active={videoAdded}
            strong
            // See `trailingControlsPlain`'s own doc comment — drops the
            // bordered `outline` look for the left nav's narrow host.
            variant={trailingControlsPlain ? undefined : "outline"}
            aria-label={videoAdded ? "Remove video" : "Add video"}
            onClick={() => {
              if (onToggleVideo) {
                onToggleVideo();
                return;
              }
              setLocalVideoAdded((prev) => !prev);
            }}
            // `isSelfHeld` — see that const's own doc comment, above.
            disabled={isEnding || isSelfHeld}
          />
        </Tooltip>
      ) : (
        <WideCallControlButton
          icon={videoAdded ? <Video className="h-5 w-5" strokeWidth={1.5} /> : <VideoOff className="h-5 w-5" strokeWidth={1.5} />}
          label={videoAdded ? "Remove video" : "Add video"}
          active={videoAdded}
          strong
          variant="outline"
          onClick={() => {
            if (onToggleVideo) {
              onToggleVideo();
              return;
            }
            setLocalVideoAdded((prev) => !prev);
          }}
          disabled={isEnding || isSelfHeld}
        />
      ))}
      {/* End Call — see this file's own git history for the full "why" on
          every detail below (size/height/filled-red/disabled-while-ending
          reasoning) — unchanged, just lifted into this shared fragment.
          Wrapped in a `Popover` (new) whose `open` can only ever be true
          once `showLeaveChoice` is — a plain 1:1 call's Popover never
          opens, so every detail below renders/behaves exactly as it always
          has for that case; only a Conference/Merge Calls party's click
          now opens `EndCallChoiceMenu` instead of hanging up directly. */}
      {confirmingEndCall ? (
        // Explicit "End call?" + Check/X — same established idiom this
        // file's own Drop/Transfer confirms already use (`ParticipantRow`'s
        // `confirmingAction`, `ConferencePicker`'s `confirmingTransferId`),
        // reused here instead of a same-button relabel per the explicit
        // follow-up above. Replaces the WHOLE End Call control (every
        // `controlsIconOnly`/`showLeaveChoice` variant below) rather than
        // threading a confirm state into each of those four separately —
        // only the plain 1:1 path (`!showLeaveChoice`) ever arms this, see
        // `handleEndCallButtonClick`.
        <span
          className={cn(
            "flex shrink-0 items-center gap-1.5",
            // `embedded` — per explicit follow-up request/screenshot ("I
            // find the placement of the end call confirmation odd in the
            // 'within tile' setting. try pinning to the right of the
            // tile"): this whole fragment is shared across every host
            // (`mergeTrailingIntoCluster && trailingButtons`, above, folds
            // it into the same wrapping row as Hold/Mask/Record/Keypad/
            // Consult) — the within-tile card is narrow enough that this
            // confirm almost always wraps onto its own line below those,
            // where it read as stranded at the row's LEFT edge (the
            // wrapping row's default start alignment) rather than reading
            // as the End Call control's own replacement. `w-full
            // justify-end` only for the embedded/within-tile host — the
            // wide bottom bar and the compact left-nav rail (both already
            // narrow/tight by design, see `mergeTrailingIntoCluster`'s own
            // doc comment) weren't the ones flagged and keep their
            // existing left-started layout.
            embedded && "w-full justify-end"
          )}
        >
          <span className="lyra-body-sm whitespace-nowrap text-lyra-status-critical-strong">End call?</span>
          <button
            type="button"
            aria-label="Confirm end call"
            onClick={() => {
              setConfirmingEndCall(false);
              handleEndForEveryone();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-lyra-status-critical-subtle text-lyra-status-critical-strong hover:bg-lyra-state-hover"
          >
            <Check className="h-5 w-5" strokeWidth={2} />
          </button>
          <button
            type="button"
            aria-label="Cancel"
            onClick={() => setConfirmingEndCall(false)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-lyra-fg-secondary hover:bg-lyra-state-hover"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </span>
      ) : (
      <Popover
        open={showLeaveChoice && endCallMenuOpen}
        onOpenChange={setEndCallMenuOpen}
        placement="top"
        bodyPadding={false}
        content={
          <EndCallChoiceMenu
            onLeave={() => {
              setEndCallMenuOpen(false);
              handleLeaveCall();
            }}
            onEndForEveryone={() => {
              if (isSelfHeld) return;
              setEndCallMenuOpen(false);
              handleEndForEveryone();
            }}
            endForEveryoneDisabled={isSelfHeld}
          />
        }
      >
        {controlsIconOnly ? (
          // Native `title` (not `Tooltip`) on each button below — same
          // reason the Keypad button right above uses one instead of
          // wrapping in `Tooltip`: `Tooltip`'s own `asChild`/`Slot` cloning
          // and this `Popover`'s do the same thing to the same immediate
          // child, so nesting one inside the other silently breaks ref
          // forwarding to the real `<button>` — which is exactly why this
          // control's own Leave/End choice menu used to render anchored to
          // the wrong place entirely (confirmed live: it opened pinned near
          // the top of the page instead of next to this button) once this
          // bar was narrow enough to hit this icon-only branch. Fixed by
          // dropping the wrapping `Tooltip` outright, same fix already
          // applied to Keypad.
          trailingControlsPlain && !showLeaveChoice ? (
            // See `trailingControlsPlain`'s own doc comment — the same
            // plain `CompactCallControlButton` every other control here
            // uses (`critical` = red text on hover/press, no solid
            // fill), instead of the filled destructive `Button` the
            // bottom bar keeps. `isEnding`'s own disabled/spinner
            // behavior is unchanged. Only while `!showLeaveChoice`
            // (a plain 1:1 call) — see the filled branch's own doc
            // comment for why a Leave/End choice changes this.
            <CompactCallControlButton
              icon={
                isEnding ? (
                  <Spinner variant="circle" size="sm" label="Hanging up" />
                ) : (
                  <PhoneOff className="h-5 w-5" strokeWidth={1.5} />
                )
              }
              critical
              title={isEnding ? endingLabel : endCallLabel}
              aria-label={isEnding ? endingLabel : endCallLabel}
              onClick={handleEndCallButtonClick}
              disabled={isEnding}
            />
          ) : (
            // Filled destructive red square + white icon — the SAME
            // look the wide/bottom-bar host always kept. Per explicit
            // follow-up ("treat it more like the button when at the
            // bottom of screen with the red square shape and icon
            // reversed inside it"): the rail's own `trailingControlsPlain`
            // plain-icon treatment (branch above) is too easy to miss
            // once there's an actual Leave/End-for-everyone choice
            // behind it, so THIS specific control stays filled/
            // prominent even in the rail whenever `showLeaveChoice` is
            // true, same as the always-filled wide rendering below.
            // `size="icon-lg"` (36px, was the 40px `icon-xl` every other
            // control in this row — CompactCallControlButton's own doc
            // comment — deliberately shares) — per explicit follow-up
            // request ("make this button a bit smaller"), scoped to just
            // this one filled End Call button, not the whole row.
            <Button
              variant="destructive"
              size="icon-lg"
              className="shrink-0"
              onClick={handleEndCallButtonClick}
              disabled={isEnding}
              title={isEnding ? endingLabel : endCallLabel}
              aria-label={isEnding ? endingLabel : endCallLabel}
            >
              {isEnding ? (
                <Spinner variant="circle" size="sm" color="inverse" label="Hanging up" />
              ) : (
                <PhoneOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              )}
            </Button>
          )
        ) : showLeaveChoice ? (
          // Split-button shape — per explicit follow-up request ("switch
          // the 'end call' wording for an arrow or caret, indicating that
          // clicking on it now will open additional choices. Sometimes
          // called a split button if that's available in the lyra ui"):
          // lyra-ui has no dedicated split-button primitive (confirmed —
          // `interaction-composer.tsx`'s own "Send ▾" control is the one
          // existing precedent for this exact shape, same doc comment
          // worded almost identically: "hand-built from two adjacent
          // `Button`s (rounded-r-none / rounded-l-none, a hairline divider
          // between) since lyra-ui has no dedicated split-button
          // component"). Copied verbatim here rather than inventing a new
          // visual language for the same concept. Both segments call the
          // SAME `handleEndCallButtonClick` — this is a purely VISUAL
          // affordance hinting that a choice exists, not a second,
          // differently-behaving click target; which of Leave/End-for-
          // everyone actually happens is still decided entirely inside
          // `EndCallChoiceMenu`, unchanged. Only rendered once
          // `showLeaveChoice` is true — a plain 1:1 call keeps today's
          // single, unsplit button below exactly as it already was.
          // `items-stretch` (not `items-center`) + `h-auto` on both
          // segments — same pairing this bar's own trailing cluster
          // already relies on (see this file's own top doc comment on
          // `h-auto`/`items-stretch`): without it, each segment would size
          // to its own shorter natural content height inside this wrapper
          // instead of both (and the hairline divider between them)
          // stretching to the SAME full height the single button they're
          // replacing already matched.
          <div className="inline-flex items-stretch">
            <Button
              variant="destructive"
              size="lg"
              className="h-auto shrink-0 gap-1.5 rounded-r-none"
              onClick={handleEndCallButtonClick}
              disabled={isEnding}
            >
              {isEnding ? (
                <Spinner variant="circle" size="sm" color="inverse" label="Hanging up" />
              ) : (
                <PhoneOff className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              )}
              {isEnding ? endingLabel : endCallLabel}
            </Button>
            <Button
              variant="destructive"
              size="icon-lg"
              className="h-auto shrink-0 rounded-l-none border-l border-white/25"
              onClick={handleEndCallButtonClick}
              disabled={isEnding}
              aria-label="More end call options"
            >
              <ChevronDown className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <Button
            variant="destructive"
            size="lg"
            className="h-auto shrink-0 gap-1.5"
            onClick={handleEndCallButtonClick}
            disabled={isEnding}
          >
            {isEnding ? (
              <Spinner variant="circle" size="sm" color="inverse" label="Hanging up" />
            ) : (
              <PhoneOff className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            )}
            {isEnding ? endingLabel : endCallLabel}
          </Button>
        )}
      </Popover>
      )}
    </>
  );

  return (
    // Per explicit request/reference screenshot: this bar floats as its own
    // bordered, rounded, shadowed white card rather than an edge-to-edge
    // strip — this OUTER div is a static (no conditional className of its
    // own) full-bleed wrapper that just supplies the horizontal inset the
    // card floats within and stays `shrink-0` in the composer/
    // `VoiceCallControls`-bar flex slot exactly as this whole component
    // already did. `className` (this component's own prop) lands here
    // rather than on the card below — no caller passes it today, but this
    // is the more useful target for a future one (positioning/spacing
    // overrides for the whole bar's slot, not the card's own look).
    // `w-full` explicit here (not just relied on as this flex item's own
    // implicit cross-axis stretch from a `flex-col` ancestor) — per an
    // explicit follow-up bug report/screenshot ("it's not full width")
    // after the compact-card-stretch fix above: `shrink-0` alone left this
    // wrapper's own WIDTH sized to content in practice once Phase 1/Phase
    // 2 pass their own `className="px-0 py-0 bg-transparent"` override
    // here (neutralizing this div's padding/background so the CALLER's own
    // wrapping row supplies those instead) — same "don't lean on ambient
    // stretch actually being definite" fix as `SidePanel`'s own `h-full`
    // doc comment (side-panel.tsx) describes for its pinned branch.
    <div
      ref={barRef}
      style={collapseHeight !== null ? { height: collapseHeight } : undefined}
      className={cn(
        "w-full shrink-0 bg-lyra-bg-surface-base px-6 py-3",
        // Per explicit request ("animate the call controls out (down)"),
        // refined by a later follow-up ("wait one second after the call is
        // ended before animating out the controls"): this keys off
        // `isExiting`, NOT `isEnding` — see `isEnding`'s own doc comment
        // above for why those two are separate states. `isExiting` only
        // flips a second after click, so the disabled "hanging up" look
        // holds for that beat before this transition (slide down + fade)
        // actually starts. `onHangUp` itself is deferred behind BOTH the
        // 1s hold and this transition's own duration, so it finishes
        // playing before the caller unmounts this bar entirely.
        "transition-all duration-300 ease-in-out",
        isExiting && "pointer-events-none translate-y-4 opacity-0",
        // `overflow-hidden` only once a height collapse is actually in
        // flight (`collapseHeight` non-null — see that state's own doc
        // comment above) — normal/"hanging up" rendering keeps this bar's
        // default visible overflow rather than clipping anything
        // unnecessarily the rest of the time.
        collapseHeight !== null && "overflow-hidden",
        className
      )}
    >
      {/* This card used to be one of three branches (wide two-row centered
          card / compact icon-only row / `stretch` single-row wide) picked
          by `stretch`+`isCompact` — see this file's own top doc comment
          ("just take the existing compact version — stretch it the full
          width of the container and remove media queries"). What's left is
          just the former COMPACT rendering's own look, made to fill its
          container instead of sizing to its own content: `w-full`, no
          `max-w`/`mx-auto` cap (those centered/capped this card within the
          outer full-bleed wrapper above — no longer wanted now that this is
          the only rendering), same flat 8px radius / tight padding /
          no-shadow treatment the compact branch always had. */}
      <div
        ref={cardRef}
        role="group"
        aria-label="Call controls"
        className={cn(
          // `bg-lyra-bg-surface-container-subtle` — per explicit request
          // ("make the background of the call controls the neutral
          // color"): was `bg-lyra-bg-surface-overlay` (a prior explicit
          // request to stand out from the page in dark mode — see this
          // file's own git history for that reasoning). `surface-
          // container-subtle` is this design system's actual "neutral"
          // surface token — the same one `Icon`'s own `background="neutral"`
          // variant maps to (icon.tsx) and the same one `SidePanel` uses
          // for its own panel surface (side-panel.tsx) — a plain neutral
          // gray container (`#fbfcfe` light / `#262626` dark) rather than
          // the lighter, "stands out" white/near-white treatment
          // `surface-overlay` gave it.
          // `embedded` (`VoiceCallControlsProps.embedded`'s own doc comment)
          // swaps this card's own border+background for just a plain top
          // divider — the host (an `InteractionNavItem`'s own card) already
          // supplies the real border/background this bar would otherwise
          // double up on.
          embedded
            ? "border-t border-lyra-border-subtle"
            : "border border-lyra-border-subtle bg-lyra-bg-surface-container-subtle",
          // `px-3 py-2` (was `px-2 py-1`) — per later explicit follow-up
          // request/reference screenshot ("make the voice controls
          // larger"): a little more breathing room around the now-taller
          // icon+label `WideCallControlButton`s (each roughly h-16 now,
          // was h-8) so they don't sit flush against this card's own
          // border.
          //
          // `flex-wrap` (was a rigid, never-wrapping single row) — per
          // explicit follow-up report/requirement ("test at 360px width...
          // it's important that all controls stay in view. An agent user
          // [at this width] is using most of the computer screen space for
          // another app... this Agent Workspace app is simply a control
          // center for the voice call"): a narrow agent-workspace column is
          // a REAL, intended use of this bar, not an edge case to merely
          // not-look-broken at — every control needs to stay reachable at
          // a glance, never hidden behind a scroll interaction the way an
          // open-ended roster of people reasonably can be (see
          // `rosterScrollRef`'s own doc comment for that distinction).
          // `justify-between` is dropped alongside it — it only ever
          // mattered for distributing LEFTOVER space on a single line, and
          // the middle slot's own `flex-auto` (below) already claims 100%
          // of any leftover space on its own via `flex-grow`, so there was
          // never really space left for `justify-between` to distribute in
          // the first place; keeping it around risked extra, unwanted
          // inter-row spacing once this row actually wraps.
          "w-full flex flex-wrap items-center gap-2 px-3 py-2",
          !embedded && "rounded-lg"
        )}
      >
        {/* Three real flex slots now (timer / main buttons+volume / dark
            mute+video+End Call), replacing the former two-slot layout — per
            explicit request/reference screenshot ("update the call control
            button order to be like the attached screenshot"). The
            screenshot's own left-to-right shape is: a timer alone at the
            far left with a large gap after it, a centered cluster of
            lighter/decorative controls, a divider, a visibly DARKER
            mute+video pair, then a large red "End Call" button anchored to
            the far right. `justify-between` on this row still does the
            bookending work (leading slot now shrinkable — see its own
            `className`'s doc comment just below — trailing slot still
            `shrink-0`, middle slot `flex-1`+`justify-center` claims
            whatever space is left and centers its own contents within it)
            — same mechanism the old two-slot layout already used, just
            with a third slot added and the controls redistributed among
            all three. */}
        <div className="flex min-w-0 items-center gap-2">
          {/* Was `shrink-0` (rigidly reserving this slot's full natural
              width — avatar + the UN-truncated name/Conference/Merged tags
              + timer — no matter how little room the card actually had) —
              per explicit follow-up report ("in a small width, the call
              controls and conference pills become messy"): with a real
              customer name, this slot alone could reserve 200px+ of a
              ~450px-wide narrow card, starving the decorative cluster
              (see that slot's own doc comment, just below) of room it
              needs to wrap onto its own line cleanly. `min-w-0` (replacing
              `shrink-0`) lets the flex layout actually impose a narrower
              width on this slot once space is tight, which is what lets
              `customerLabel`'s own `truncate` (below) genuinely shorten the
              name instead of always rendering at full length with room
              reserved for it regardless. The avatar itself still can't
              shrink below its own fixed `h-9 w-9 shrink-0`, and the
              Conference/Merged `Tag`s are each still `shrink-0` too — so
              squeezing this slot only ever eats into the name text itself,
              never the avatar or an already-short status pill, which is
              exactly the right thing to sacrifice first here. */}
          {/* Avatar chip + identity line — added per explicit request/
              reference screenshot ("add the customer avatar. Add the name /
              number/email above the timer"). Only renders while the caller
              has passed `customerLabel` through (see that prop's own doc
              comment) — same "omit to render nothing extra" fallback the
              rest of this bar's optional props already follow, so an
              existing caller that hasn't wired customer identity through
              yet is unaffected. Purple background reuses this app's own
              existing "Voice channel = purple" accent convention (see this
              file's own top doc comment); the fallback glyph is explicitly
              `text-white` per a follow-up clarification ("keep it white
              though not black") rather than this design system's default
              (dark) icon color.

              Also gated on `!embedded` — per explicit follow-up request
              ("no need to have the customer name appear twice, the second
              instance can be hidden along with the second avatar circle"):
              the "Within the assignment tile" host (`VoiceCallControlsProps
              .embedded`'s own doc comment) already sits directly under an
              `InteractionNavItem` card showing this SAME customer's own
              name and avatar — this bar's own copy of both is pure
              duplication there, not genuinely new information the way it
              is on the other two hosts (which don't already have a card
              showing that identity right above them). Timer/hold-timer and
              the Conference tag (below) are untouched — those aren't
              shown anywhere else on this specific card. */}
          {customerLabel && !embedded && (
            <div
              aria-hidden="true"
              // Per a later explicit follow-up request ("update the purple
              // plus to be a primary avatar with the users initials"):
              // swapped from this app's own "Voice channel = purple" accent
              // (see this file's own top doc comment for that original
              // reasoning) to lyra-ui's actual `Button`-`"default"`-variant
              // primary token pair (`bg-lyra-bg-primary` +
              // `text-lyra-fg-on-primary`) and a generic `User` outline
              // glyph in place of `Plus` — matching `interaction-nav-item
              // .tsx`'s own no-contact-match avatar fallback (a person
              // outline, not the quickdial-specific `Plus` this bar
              // originally reused) now that a real design-system component
              // (lyra-ui's `VoiceCallControls`) exists to be consistent
              // with.
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lyra-bg-primary"
            >
              {customerInitials ? (
                <span className="lyra-label-sm text-lyra-fg-on-primary">{customerInitials}</span>
              ) : isAgentOrSkill ? (
                <Headset className="h-4 w-4 text-lyra-fg-on-primary" strokeWidth={1.5} />
              ) : (
                <User className="h-4 w-4 text-lyra-fg-on-primary" strokeWidth={1.5} />
              )}
            </div>
          )}
          <div className="flex min-w-0 flex-col justify-center">
            {customerLabel && !embedded && (
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="lyra-body-sm truncate text-lyra-fg-primary">{customerLabel}</span>
                {/* Conference/Merged tags — rendered inline with the name
                    here ONLY in the wide/bottom-bar host. In the narrow
                    rail (`trailingControlsPlain`), they move to their own
                    line below instead (after the timer/hold-timer lines,
                    still above the decorative control icons) — per
                    explicit follow-up request ("move the conference pill
                    in the left rail view under the timer and above the
                    controls"): competing with the name for this same
                    narrow line crowded/truncated it unnecessarily there. */}
                {!trailingControlsPlain && conferenceTags}
              </span>
            )}
            {/* Timer — moved here from its old trailing position (see this
              bar's own git history: "move the timer to the far right after
              volume") per the reference screenshot, which shows the
              timer/status leading the WHOLE bar on the far left instead.
              Digits/width behavior unchanged (see the comment that used to
              sit here for the "why" of the fixed `w-[34px]` digit width and
              `tabular-nums`) — only its position moved, and its own
              trailing divider is dropped since it's now alone in the
              leftmost slot with nothing to its left to separate from.
              Per explicit follow-up request ("when record is enabled make
              the clock icon on the left of the timer a red badge"): the
              leading glyph now swaps from the plain `Clock` outline to a
              solid red `Circle` — the SAME icon+fill/text color pair
              (`fill-lyra-status-critical-strong text-lyra-status-critical-
              strong`) the Record button below already uses for its own
              filled/active state, so this reuses an existing "recording"
              treatment instead of inventing a new badge style — whenever
              `recording` is on, reverting to the plain clock the instant
              recording stops. Per an explicit follow-up request ("make the
              red dot next to the timer pulse or animate when recording"):
              `animate-pulse` (Tailwind's own built-in fade in/out keyframe,
              already relied on elsewhere in this app for "something's
              live" affordances) is added here so the dot itself breathes
              while recording, on top of its plain solid-red look — the
              Record button's own filled-red `Circle` (just below, in the
              decorative cluster) intentionally keeps its plain static fill:
              this pulsing is specific to the badge this request named, not
              a blanket "recording" treatment applied everywhere red shows
              up in this bar. */}
          {elapsedSeconds !== undefined && (
            <span
              className="flex items-center gap-1 lyra-body-sm text-lyra-fg-secondary"
              aria-label={`Call duration ${formatElapsedTime(elapsedSeconds)}`}
            >
              {recording ? (
                <Circle
                  className="h-4 w-4 shrink-0 fill-lyra-status-critical-strong text-lyra-status-critical-strong animate-pulse"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              ) : (
                <Clock className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              )}
              <span className="w-[34px] shrink-0 text-right tabular-nums">{formatElapsedTime(elapsedSeconds)}</span>
            </span>
          )}
          {/* Hold timer — per explicit follow-up request ("remove the
              Resume timer in the voice control/hold component. Simply list
              a hold timer in red under the normal call timer"): the
              Hold/Resume button's own label no longer carries `· MM:SS`
              (see that button's own doc comment) — this is where that same
              duration (`heldElapsedLabel`, unchanged/still computed above)
              moved to instead, as its own line directly under the main
              call-duration line above, in the same red
              (`text-lyra-status-critical-strong`) this app's whole "on
              hold" color language now uses (`OnHoldPill`/`ParticipantChip`/
              this bar's own Hold/Resume button).

              Per three later explicit follow-ups: (1) "change the 'you're
              on hold' text just to say 'hold'" — this used to read "You're
              on hold" once `isConference`/plain "On Hold" otherwise; briefly
              became always just "Hold". (2) "when in a conference, show the
              hold timer for customer or agent is on hold" — this line used
              to gate purely on `onHold` (self-hold once `isConference`), so
              a held CUSTOMER with the agent still on the line showed no
              timer at all. `activeHoldLabel`/`activeHoldText` below pick
              whichever of the two is actually active (self-hold takes
              priority in the rare case both are somehow true at once — see
              `customerHeldElapsedLabel`'s own doc comment) — pre-conference
              this is unchanged, since `onHold` IS the customer's own hold at
              that point. (3) "return the 'you're on hold' text if only the
              agent is on hold in a conference" — plain "Hold" turned out to
              UNDER-explain the self-hold case specifically (the one case
              where "who, exactly, is on hold" genuinely isn't obvious from
              context the way it is everywhere else): self-hold during a
              conference goes back to "You're on hold"; every other case
              (pre-conference, or the CUSTOMER held during a conference)
              stays the plain "Hold" (2) already settled on. */}
          {(() => {
            const selfHeldInConference = onHold && isConference;
            const activeHoldLabel = onHold
              ? heldElapsedLabel
              : isConference && customerOnHold
                ? customerHeldElapsedLabel
                : undefined;
            return (
              activeHoldLabel && (
                <span className="lyra-body-xs text-lyra-status-critical-strong">
                  {selfHeldInConference ? "You're on hold" : "Hold"} ·{" "}
                  <span className="tabular-nums">{activeHoldLabel}</span>
                </span>
              )
            );
          })()}
          {/* Rail-only placement — see `conferenceTags`'s own doc comment
              (near its definition, above the return statement) for the
              full "why". `showLeaveChoice` is the same underlying
              condition (`colleagues.length > 0 || !!mergedInteractions
              ?.length`) as what actually gates `conferenceTags`'s own
              content — reused here rather than re-deriving it, purely to
              avoid rendering an empty wrapping `span` when neither tag
              actually applies. */}
          {trailingControlsPlain && showLeaveChoice && (
            <span className="mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5">{conferenceTags}</span>
          )}
          </div>
        </div>
        <div className="flex min-w-0 flex-auto items-stretch justify-center gap-1">
          {/* `flex-auto` (`flex: 1 1 auto`, was `flex-1`/`flex: 1 1 0%`) —
              per explicit follow-up report/requirement ("test at 360px
              width, and it's important that all controls stay in view"):
              this slot used to render Hold-through-Volume directly as
              children of a `flex-1` box with no overflow handling, so once
              their combined width exceeded whatever room the leading/
              trailing `shrink-0` slots left it, these `shrink-0` buttons
              had nowhere to go but to overflow past this box's own edges
              (caught from a screenshot). A first fix reached for a
              scrollable-row-with-chevrons (the same pattern the roster
              strip still uses, above) — but that HIDES controls behind a
              scroll interaction, which is fine for an open-ended roster of
              people and wrong for a fixed, small set of call controls an
              agent needs to see at a glance, especially once this app is
              basically acting as a standalone "control center" for the
              call in a narrow window. `flex-auto` is what fixes this
              properly instead: a `flex: 1 1 0%` item's hypothetical size
              for the browser's own wrap/overflow math is its BASIS (0,
              regardless of real content), so the outer card row (now
              `flex-wrap`, see its own doc comment) never saw this slot as
              contributing to an overflow and never wrapped anything —
              `flex-auto`'s basis is the slot's real intrinsic content width
              instead, so once leading+this slot+trailing genuinely don't
              fit on one line, the ROW wraps this whole slot onto its own
              line, where the `flex-wrap` just below (replacing the old
              `overflow-x-auto`) lets Hold-through-Volume reflow across
              that line's full width instead of being clipped or scrolled.
              Still has `flex-grow:1` (unchanged from `flex-1`), so this
              slot still claims 100% of any leftover space and `justify-
              center` still centers its own children within it whenever
              there's enough room for everything on one line — the common,
              wide-desktop case is visually unchanged. */}
          <div
            className={cn(
              "flex min-w-0 flex-wrap items-stretch gap-1",
              // Per explicit follow-up request ("spread the voice controls
              // across the container so they're more centered"): this inner
              // cluster used to just size itself to its own content and get
              // centered as ONE block by the outer slot's `justify-center`
              // — fine on a wide bottom bar where everything fits on one
              // row, but in the narrow rail (`trailingControlsPlain`,
              // `mergeTrailingIntoCluster`'s multi-row wrap) it read as a
              // small, off-center clump instead of actually using the
              // row's full width. `w-full justify-between` here makes this
              // cluster claim the full row and spread each wrapped LINE's
              // icons evenly across it instead.
              trailingControlsPlain && "w-full justify-between"
            )}
          >
          {/* Decorative cluster — Hold/Mask/Record/Keypad/Consult (Transcript
              and Volume were removed outright, per explicit request),
              unchanged in behavior/styling from before, just relocated out
              of the old leading `justify-start` slot into this slot
              (originally `justify-center`, then briefly `justify-end` per
              an explicit follow-up request — "move the middle buttons to
              the right" — so this cluster sat flush against the divider/
              dark-cluster/End Call group that follows it). Per a LATER
              explicit follow-up request/reference screenshot ("center the
              hold through volume buttons when the call controls expand and
              add separators to the left and right around these buttons"):
              back to `justify-center` — so this cluster centers within
              whatever open space the leading/trailing `shrink-0` slots
              leave it once this bar is wider than its own contents need —
              now bracketed by its own leading/trailing dividers (the first
              child below, and the one right after Consult further down —
              Transcript/Volume used to sit between them, removed per
              explicit request) instead of relying on the trailing dark
              cluster's divider to read as this group's right edge. Those
              two dividers are deliberately INSIDE this centered flex item
              (not floated at the leading/trailing slot boundaries) so they
              travel with the cluster as it centers, staying flush against
              Hold/Volume at any container width rather than drifting away
              from them into the open space `justify-center` creates on
              either side. `items-stretch` (was `items-center`) is what lets
              those two divider `span`s reach this row's full height via
              their own `self-center`, same reasoning as the trailing dark
              cluster's own divider (see that slot's own comment) — every
              `WideCallControlButton` here is already `h-auto`/content-sized
              regardless of the row's own `align-items`, so this doesn't
              change their height. Mute itself is still OUT of this cluster,
              in the trailing dark group below — see that slot's own
              comment for why. */}
          {/* Left separator — see this slot's own doc comment just above
              for why it lives here (inside the centered flex item) rather
              than at the slot boundary.

              No longer visible (`bg-lyra-border-subtle` dropped) on EITHER
              host — per two rounds of explicit follow-up report/screenshot
              ("remove the vertical lines that appear in this group", then
              "for above assignment tile, the vertical lines can be removed
              also"): first removed for just the bottom bar (once its own
              `mx-2` spacing fix, right separator below, already gave its
              cluster a visible gap of its own), then for the left-nav/
              above-assignments host too, once the SAME "lines are now
              redundant clutter" verdict was extended to it. Kept as a
              `shrink-0`-sized, zero-background `span` (not removed
              outright) rather than deleting the element — it still
              occupies the same `gap-1` slot either host's layout already
              accounts for, so removing just the color keeps every other
              spacing/wrap measurement in this row unchanged.

              Per a later confirmed usertesting finding ("left-align the
              Consult icon with the Hold icon above it — it seems out of
              bounds"), omitted outright on the `trailingControlsPlain`
              host, matching the right separator's own identical fix
              (below): once that one was dropped, Consult's wrapped line
              had no leading phantom item, while Hold's line still did —
              under this row's own `justify-between` (this slot's own doc
              comment, above), that one extra flex item at the START of
              Hold's line shifts Hold's real left edge rightward by a full
              distributed gap, while Consult (now the genuine first item on
              its own line) sits flush at the row's true left edge instead.
              Confirmed live: Hold's button measured 13.5px further right
              than Consult's with this divider still present. Dropping it
              here puts both rows' first real icon at the same left edge.
              The bottom bar's own wide/labeled rendering (one single
              un-wrapped row, not two independently-justified lines) is
              unaffected. */}
          {!trailingControlsPlain && <span aria-hidden="true" className="h-4 w-px shrink-0 self-center" />}
          {/* `mainHoldOn` — per a confirmed usability finding ("some agents
              clicking easily on the main hold icon to hold only
              themselves, others thought surely they were putting the
              customer on hold... a critique that the hold behavior
              changes when in a conference and maybe shouldn't"): this
              button used to silently swap WHAT it held (the customer,
              then — once `isConference` — the agent instead) with no
              visual signal that its own meaning had just changed. It now
              ALWAYS means "hold the customer," full stop, matching its
              own label/icon regardless of conference state — self-hold
              moved onto the "You" roster row instead (that row's own doc
              comment, above, has the other half of this fix), which is
              where testers already expected it (every OTHER participant
              already has their own Hold icon right next to their name).
              Mid-consult is the one exception: `handleSwapConsult` already
              owns this button there (added for a separate, earlier
              usability finding — unaffected by this one). */}
          {(() => {
            const mainHoldOn = consult ? onHold : isConference ? customerOnHold : onHold;
            const mainHoldClick = () =>
              consult ? handleSwapConsult() : isConference ? updateCustomerOnHold(!customerOnHold) : setOnHold(!onHold);
            return controlsCompact ? (
            // No more `· MM:SS` suffix on "Resume" — per explicit follow-up
            // request ("remove the Resume timer in the voice control/hold
            // component. Simply list a hold timer in red under the normal
            // call timer"): `heldElapsedLabel` itself is unchanged/still
            // computed above, just no longer read here — it now drives the
            // new red hold-timer line in the identity column instead (see
            // that span's own doc comment, right after the main elapsed-
            // time span above).
            <Tooltip content={mainHoldOn ? "Resume" : "Hold"} placement="top">
              <CompactCallControlButton
                icon={mainHoldOn ? <Play className="h-5 w-5" strokeWidth={1.5} /> : <Pause className="h-5 w-5" strokeWidth={1.5} />}
                active={mainHoldOn}
                aria-label={mainHoldOn ? "Resume" : "Hold"}
                // Red (critical), not amber (warning) — per explicit follow-up
                // request ("change the hold color from its current color to
                // a red color") — matches `ParticipantChip`'s own per-
                // participant hold icon, which already used critical-red for
                // this exact state.
                className={
                  mainHoldOn
                    ? "text-lyra-status-critical-strong bg-lyra-status-critical-subtle hover:text-lyra-status-critical-strong"
                    : undefined
                }
                onClick={mainHoldClick}
                // Still disabled once this call is bridged into a merged
                // call (`mergedInteractions`) — holding one leg of a merge
                // has no clear meaning once two independent customers are
                // actually on the same bridge (see that prop's own doc
                // comment).
                disabled={isEnding || !!mergedInteractions?.length}
              />
            </Tooltip>
          ) : (
            <WideCallControlButton
              icon={mainHoldOn ? <Play className="h-5 w-5" strokeWidth={1.5} /> : <Pause className="h-5 w-5" strokeWidth={1.5} />}
              // No more `· MM:SS` suffix — see the compact variant's own
              // identical comment just above.
              label={mainHoldOn ? "Resume" : "Hold"}
              active={mainHoldOn}
              // Red (critical), not amber (warning) — see the compact
              // variant's own identical comment just above.
              className={
                mainHoldOn
                  ? "text-lyra-status-critical-strong bg-lyra-status-critical-subtle hover:text-lyra-status-critical-strong"
                  : undefined
              }
              onClick={mainHoldClick}
              disabled={isEnding || !!mergedInteractions?.length}
            />
          );
          })()}
          {controlsCompact ? (
            <Tooltip content="Mask" placement="top">
              <CompactCallControlButton
                icon={
                  masked ? (
                    <AudioLinesOff className="h-5 w-5" strokeWidth={1.5} />
                  ) : (
                    <AudioLines className="h-5 w-5" strokeWidth={1.5} />
                  )
                }
                active={masked}
                aria-label="Mask"
                onClick={() => {
                  const next = !masked;
                  setMasked(next);
                  if (next && recording) {
                    setRecording(false);
                  }
                }}
                disabled={isEnding}
              />
            </Tooltip>
          ) : (
            <WideCallControlButton
              // Per explicit request ("use audio lines and audio lines off
              // for the masking icon"): swaps between `AudioLines`/
              // `AudioLinesOff` on `masked`, mirroring the existing
              // `Mic`/`MicOff` toggle just below (`muted ? MicOff : Mic`) —
              // the slashed icon shows while the effect (masking the real
              // voice signal) is actively engaged. Requires
              // lucide-react >=1.33.0 (bumped in package.json), the first
              // published version that includes `AudioLinesOff` — it does
              // not exist in the 0.468.0 that was previously pinned.
              icon={
                masked ? (
                  <AudioLinesOff className="h-5 w-5" strokeWidth={1.5} />
                ) : (
                  <AudioLines className="h-5 w-5" strokeWidth={1.5} />
                )
              }
              label="Mask"
              active={masked}
              onClick={() => {
                const next = !masked;
                setMasked(next);
                // Per explicit request ("when voice masking is on
                // recording must turn off and become disabled"): masking
                // the real voice signal and recording it are mutually
                // exclusive, so turning masking ON forces any in-progress
                // recording off — the Record button itself is disabled
                // just below for as long as masking stays on, so there's
                // no way to start a new one until masking is turned back
                // off.
                if (next && recording) {
                  setRecording(false);
                }
              }}
              // See `isEnding`'s own doc comment above.
              disabled={isEnding}
            />
          )}
          {/* Record — `Tooltip`'s `content` now covers two reasons to
              show it: the existing masked-explanation text (unchanged), OR,
              once icon-only below 991px (`controlsCompact`), the button's
              own label (there's no visible label text left to read it off
              in that rendering). `disabled` only suppresses it when
              NEITHER applies. `recordDisabled` (see its own doc comment
              above) drives BOTH renderings' actual disabled behavior now,
              via `aria-disabled` rather than native `disabled` — the ADA
              fix this whole block exists for. */}
          <Tooltip
            content={masked ? "Recording disabled while masking is on" : recording ? "Stop" : "Record"}
            placement="top"
            disabled={!masked && !controlsCompact}
          >
            {controlsCompact ? (
              <CompactCallControlButton
                icon={
                  <Circle
                    className={cn("h-5 w-5", recording && "fill-lyra-status-critical-strong text-lyra-status-critical-strong")}
                    strokeWidth={1.5}
                  />
                }
                active={recording}
                aria-label={recording ? "Stop" : "Record"}
                aria-disabled={recordDisabled}
                className={recordDisabled ? "opacity-40" : undefined}
                onClick={() => {
                  if (recordDisabled) return;
                  setRecording((prev) => !prev);
                }}
                onKeyDown={(e) => {
                  if (recordDisabled && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                  }
                }}
              />
            ) : (
              <WideCallControlButton
                icon={
                  <Circle
                    className={cn("h-5 w-5", recording && "fill-lyra-status-critical-strong text-lyra-status-critical-strong")}
                    strokeWidth={1.5}
                  />
                }
                label={recording ? "Stop" : "Record"}
                active={recording}
                aria-disabled={recordDisabled}
                className={recordDisabled ? "opacity-40" : undefined}
                onClick={() => {
                  if (recordDisabled) return;
                  setRecording((prev) => !prev);
                }}
                onKeyDown={(e) => {
                  if (recordDisabled && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                  }
                }}
              />
            )}
          </Tooltip>
          {/* Keypad — no more wrapping `Tooltip` (see the block comment a
              few controls up for why) — `Popover`'s own Radix trigger
              still clones its click/ref/aria props straight onto its
              immediate child, which is exactly what `WideCallControlButton`
              being `forwardRef`+`...rest` is for (see that component's own
              doc comment). `aria-label` set directly on it (flows through
              its own `...rest` spread) is now redundant with its own
              visible label text, but harmless to leave. */}
          <Popover
            open={keypadOpen && !isEnding && !isSelfHeld}
            onOpenChange={(next: boolean) => {
              if (!isEnding && !isSelfHeld) setKeypadOpen(next);
            }}
            placement="top"
            bodyPadding={false}
            content={<DialPad />}
          >
            {controlsCompact ? (
              // Native `title` (not `Tooltip`) — `Tooltip`'s own
              // `asChild`/`Slot` cloning and `Popover`'s do the same thing
              // to the same immediate child, so nesting one inside the
              // other here silently drops whichever one's props land on a
              // plain (non-forwardRef, non-rest-spreading) wrapper
              // component instead of the real `<button>`. A native title
              // attribute needs no such wiring and still names the button
              // for anyone hovering it.
              <CompactCallControlButton
                icon={<Grid3x3 className="h-5 w-5" strokeWidth={1.5} />}
                active={keypadOpen}
                aria-label="Keypad"
                title="Keypad"
                // `isSelfHeld` — nothing to dial while the agent isn't on
                // the line (see that const's own doc comment, above).
                disabled={isEnding || isSelfHeld}
              />
            ) : (
              <WideCallControlButton
                icon={<Grid3x3 className="h-5 w-5" strokeWidth={1.5} />}
                label="Keypad"
                active={keypadOpen}
                aria-label="Keypad"
                // See `isEnding`'s own doc comment above — `beginHangUpSequence`
                // also force-closes this popover directly (`setKeypadOpen
                // (false)`) rather than relying on this alone, since
                // `disabled` only blocks NEW opens, not one already open.
                // `isSelfHeld` — see that const's own doc comment, above.
                disabled={isEnding || isSelfHeld}
              />
            )}
          </Popover>
          {/* Consult — per explicit request ("add a conference icon and
              interaction to the voice controls ... match our app's existing
              convention"), then built out further per a later explicit
              follow-up ("continue to build this conference flow out ...
              follow stoker-agent-test for the merge conference call flow"),
              then per a later explicit follow-up ("change the conference
              icon in the voice bar to the consult transfer icon. Change the
              word 'conference' to Consult") renamed/re-iconed to match the
              record header's own "Consult / Transfer" button exactly
              (`TransferIcon`, same composite `ConsultTransferIcon`
              recreates in lyra-ui's channel-row.tsx — see that function's
              own doc comment) — that header button now opens this SAME
              popover too (`conferenceOpen`/`onConferenceOpenChange` below),
              so the two read as one shared "Consult" action regardless of
              which button triggered it, not two separate features that
              happen to look alike. Picking a row in `ConferencePicker` no
              longer adds anyone directly — it starts a real consult
              (`setConsult`, `handleCancelConsult`/`handleMergeConsult`
              above), auto-holding the primary customer exactly the way the
              reference's `startVoiceCallConsult` does, with
              `ConsultCard`/the roster disclosure (both rendered above
              this row, below) as the actual merge UI. `disabled` includes
              `!!consult` — only one consult can be in flight at a time,
              same as the reference (there's no second Cancel/Merge banner
              to show while one's already open); already-merged colleagues
              don't block reopening this to add another. */}
          <Popover
            // Per explicit follow-up request ("keep the consult button
            // active even when agent is on hold") — Consult is deliberately
            // NOT part of `isSelfHeld`'s lockdown (unlike Mute/Keypad/Add
            // video, above): the agent can still start a new consult while
            // self-held, e.g. to loop in one more person before resuming.
            open={conferenceOpen && !isEnding}
            onOpenChange={(next: boolean) => {
              if (!isEnding) setConferenceOpen(next);
            }}
            // Per explicit request ("show the consult popup next to that
            // selection, so a user doesn't have to jump away from where
            // they just clicked"): this popover used to always anchor HERE
            // (this button), even when it was actually opened from the
            // record-header's own separate "Consult / Transfer" icon
            // (agent-next-gen-transcript.tsx) — clicking that button popped
            // this SAME popover open, but visibly in the wrong place (down
            // here) regardless of where the agent actually clicked.
            // `consultAnchorRef` (lifted to the page, cleared back to
            // `null` whenever this popover closes — see each page's own
            // `onConferenceOpenChange` wrapper) repositions it onto
            // whichever element actually triggered the open instead; once
            // cleared/`null` again, `children` (this button) goes back to
            // being the anchor, same `virtualAnchorRef` escape hatch the
            // "Merge Calls" picker already uses (AgentWorkspace2WithDeskPage.tsx)
            // for the identical "opened from somewhere else entirely"
            // situation. `asAnchor` is permanent (not conditional) here,
            // since this button now drives `open` through its own explicit
            // `onClick` below instead of relying on Radix's Trigger-
            // injected click — `asAnchor` is what stops THAT injected click
            // from also firing and immediately re-toggling right back.
            asAnchor
            virtualAnchorRef={consultAnchorRef}
            // Per explicit follow-up request ("the dropdown consult/
            // transfer listed in a dropdown should also show the consult
            // popup"): without this, opening from the record-header
            // kebab's own "Consult / Transfer" row (channel-row.tsx's
            // `onConsultTransferClick`) opened this popover and then
            // immediately closed it again — the kebab's `DropdownMenu`
            // closing returns focus to ITS OWN trigger (a descendant of
            // `consultAnchorRef.current`, the whole toggle/tab this popover
            // is now virtually anchored to), which this Popover's own
            // outside-interaction detection otherwise reads as "focus moved
            // somewhere outside me" and closes on. Same guard — and same
            // root cause — `lyra-ui`'s own `ChannelTab`/`ChannelToggle`
            // Outcome popover already needed for its identical "opened from
            // this same kebab" case (see that component's own
            // `onInteractOutside` comment, channel-row.tsx). Only matters
            // while `consultAnchorRef.current` is actually set (opened from
            // somewhere other than this bar's own Consult button, which
            // never has this race since it's not inside a closing dropdown).
            // `consultAnchorJustSetRef` (above) covers the OTHER version of
            // this same race this `.contains()` check alone can't — see its
            // own doc comment.
            onInteractOutside={(e: Event) => {
              if (consultAnchorJustSetRef.current || consultAnchorRef?.current?.contains(e.target as Node)) {
                e.preventDefault();
              }
            }}
            placement="top"
            bodyPadding={false}
            content={
              <ConferencePicker
                onSelect={handleConsultSelect}
                joinableCall={joinableCall}
                onJoinCall={
                  onJoinCall
                    ? (interactionId) => {
                        setConferenceOpen(false);
                        onJoinCall(interactionId);
                      }
                    : undefined
                }
                skillOptions={skillOptions}
                onTransfer={handleColdTransfer}
              />
            }
          >
            {controlsCompact ? (
              <CompactCallControlButton
                ref={consultButtonSelfRef}
                // `size="md"` — per a confirmed usertesting finding
                // (screenshot: testers discovered every other icon in this
                // row by hovering it but skipped Consult), matches this
                // composite icon's size to every sibling's own `h-5 w-5`
                // instead of its hardcoded-smaller default — see
                // `TransferIcon`'s own doc comment.
                icon={<TransferIcon size="md" />}
                active={conferenceOpen}
                aria-label="Consult"
                title="Consult"
                disabled={isEnding || !!consult}
                // `asAnchor` above means this button no longer gets a
                // click-to-toggle for free from Radix's own Trigger wiring
                // — replaces it explicitly, same open/close toggle Radix's
                // injected handler used to perform. Explicitly (re)sets the
                // anchor to ITSELF on every open — see
                // `consultButtonSelfRef`'s own doc comment for why this
                // bar can't just lean on `consultAnchorRef` reverting to
                // `null`/`children` on close.
                onClick={() => {
                  if (isEnding || consult) return;
                  const next = !conferenceOpen;
                  if (next) consultAnchorRef && (consultAnchorRef.current = consultButtonSelfRef.current);
                  setConferenceOpen(next);
                }}
              />
            ) : (
              <WideCallControlButton
                ref={consultButtonSelfRef}
                // See the compact variant's own identical comment just above.
                icon={<TransferIcon size="md" />}
                label="Consult"
                active={conferenceOpen}
                aria-label="Consult"
                // See `isEnding`'s own doc comment above — `beginHangUpSequence`
                // also force-closes this popover directly (`setConference
                // Open(false)`) rather than relying on this alone, same
                // reasoning Keypad's identical prop already gives.
                disabled={isEnding || !!consult}
                // See the compact variant's own identical comment just above.
                onClick={() => {
                  if (isEnding || consult) return;
                  const next = !conferenceOpen;
                  if (next) consultAnchorRef && (consultAnchorRef.current = consultButtonSelfRef.current);
                  setConferenceOpen(next);
                }}
              />
            )}
          </Popover>
          {/* Right separator — see the leading one's own doc comment
              (this slot's opening `<div>`, above) for why this lives here,
              right after Consult, rather than at this slot's trailing
              boundary. Transcript and Volume (previously the last two
              controls before this divider) were removed outright per
              explicit request ("remove volume and transcript buttons from
              all voice controls") — this bar no longer owns any transcript-
              panel-toggle or call-volume concept at all; a caller that used
              to wire `onToggleTranscript`/`transcriptOpen` through now just
              doesn't (see each page's own `<VoiceCallControls>` call site).

              `mx-2` ONLY for the bottom bar's own wide/labeled rendering
              (`mergeTrailingIntoCluster && !trailingControlsPlain` — true
              only once the bottom-bar host turned `mergeTrailingIntoCluster`
              on too, see that call site's own doc comment) — per explicit
              follow-up report/screenshot ("increase the space between the
              mute, video and end call buttons and the other buttons. The
              intent is to balance the padding better"): the parent row's
              plain `gap-1` (4px) read as the SAME tight spacing already
              used BETWEEN Hold/Mask/Record/Keypad/Consult themselves, so
              this divider sat almost flush against Mute right after it —
              no visual beat between "the decorative cluster" and "the
              controls that actually affect the call" groups, even though
              they're conceptually distinct (same distinction the OTHER,
              `trailingControlsPlain`-true left-nav host doesn't need extra
              room for — its buttons are already icon-only and packed
              tightly by design, see `mergeTrailingIntoCluster`'s own doc
              comment, so this stays scoped to just the bottom bar rather
              than widening that narrow card's cluster too). Added on BOTH
              sides (`mx-2`, not `ml-2`) so Consult-to-divider gets the same
              extra room as divider-to-Mute — one consistent gap on either
              side of this one dividing line, not a lopsided gap only on
              one side of it.

              The line itself (`bg-lyra-border-subtle`) is now gone on
              EITHER host, not just the bottom bar — per two rounds of
              explicit follow-up report/screenshot ("remove the vertical
              lines that appear in this group", then "for above assignment
              tile, the vertical lines can be removed also"): first removed
              only for the bottom bar (once its own `mx-2` fix, right here,
              already gave that cluster real breathing room of its own),
              then for the left-nav host too. `mx-2` itself stays gated to
              `mergeTrailingIntoCluster && !trailingControlsPlain` (bottom
              bar only) — that spacing fix was never about the line, and
              the left-nav host's own tight `gap-1` packing is unaffected by
              dropping just the color. See the LEFT separator's own doc
              comment (just above, same slot's opening boundary) for the
              identical reasoning applied there. */}
          {/* Per the same confirmed usertesting finding as `TransferIcon`'s
              own `size="md"` call site above (testers didn't notice Consult
              was part of this action row): on the `trailingControlsPlain`
              host, this divider — already colorless/invisible on both
              hosts, see the long comment above — sits exactly between
              Consult and Mute once this pool wraps such that Consult lands
              alone at the start of a line with Mute/Add video/End Call
              (the common case at this host's narrow width). With this
              row's own `justify-between` (this slot's own doc comment,
              above), one extra flex item between two VISIBLE icons doesn't
              just take up its own 1px — it inserts a whole extra
              distributed gap, roughly doubling the visual space between
              Consult and Mute compared to Mute-to-Add-video or Add-video-
              to-End-Call. That's what read as "Consult isn't part of this
              group" — not icon size alone. Omitted outright on this host;
              the bottom bar's own wide/labeled rendering (where this line
              sits between a true leading cluster and a true trailing
              cluster on ONE un-wrapped row, not a phantom mid-line gap)
              is unaffected. */}
          {!trailingControlsPlain && (
            <span
              aria-hidden="true"
              className={cn("h-4 w-px shrink-0 self-center", mergeTrailingIntoCluster && "mx-2")}
            />
          )}
          {/* `mergeTrailingIntoCluster` — see that prop's own doc comment —
              folds Mute/Add video/End Call into THIS SAME wrapping pool,
              right after Consult, instead of leaving them in their own
              separate trailing box below (which never shares a row with
              this one, even when there's visible room). */}
          {mergeTrailingIntoCluster && trailingButtons}
          </div>
        </div>
        {!mergeTrailingIntoCluster && (
          <div className="flex shrink-0 items-stretch gap-2">{trailingButtons}</div>
        )}
        {/* Consult card + conference/merged-call roster — ONE shared
            section living INSIDE this same bordered card, under the main
            controls, rather than as separate boxes stacked above it (an
            earlier pass rendered each as its own bordered box above this
            one — per explicit follow-up, "it only needs one [container],
            put the participant list and the consult flow under the main
            controls"). `showLeaveChoice` (already computed above, same
            `colleagues.length > 0 || !!mergedInteractions?.length`
            condition) gates the section's own divider/padding — nothing
            extra renders for a plain 1:1 call. `ConsultCard` (when
            consulting) sits above the roster disclosure when both are
            present, matching this file's existing stacking order. */}
        {(consult || showLeaveChoice) && (
          <div className="flex w-full flex-col gap-2 border-t border-lyra-border-subtle pt-2">
            {consult && (
              <ConsultCard
                consultName={consult.name}
                consultOnHold={consult.isOnHold}
                onToggleHold={handleSwapConsult}
                onCancel={handleCancelConsult}
                onMerge={handleMergeConsult}
                onTransfer={handleTransferConsult}
                trailingControlsPlain={trailingControlsPlain}
              />
            )}
            {(() => {
              const hasRoster = colleagues.length > 0 || !!mergedInteractions?.length;
              if (!hasRoster) return null;
              const rosterInteractive = !consult;
              const showMerged = !!mergedInteractions?.length;
              const chips: { key: string; node: React.ReactNode }[] = [
                {
                  key: "you",
                  node: (
                    // Self-hold's own control, now LIVE here — per a
                    // confirmed usability finding ("some agents clicking
                    // easily on the main hold icon to hold only
                    // themselves, others thought surely they were putting
                    // the customer on hold... other testers tried to find
                    // the hold next to their own avatar in the participant
                    // lists to put only themselves on hold"). This row
                    // used to be static (`isOnHold={false}`, no toggle at
                    // all) — self-hold lived ONLY on the main bar's own
                    // Hold button once `isConference`, with no visual
                    // signal that the SAME button had just started meaning
                    // something different than it did a moment ago. Moving
                    // it here instead means "Hold" the main button, the
                    // customer's own roster row, and this row are now each
                    // doing exactly what their position already implies —
                    // see the main button's own doc comment for the other
                    // half of this fix. Only interactive once `isConference`
                    // (self-hold has no real meaning for a Merge Calls
                    // bridge with no actual colleague — see `isSelfHeld`'s
                    // own doc comment) and never mid-consult (same
                    // `rosterInteractive` gate every other row's own
                    // controls already use).
                    <ParticipantRow
                      label="You"
                      isSelf
                      isOnHold={isSelfHeld}
                      onToggleHold={rosterInteractive && isConference ? () => setOnHold(!onHold) : undefined}
                    />
                  ),
                },
                {
                  key: "customer",
                  node: (
                    // `customerOnHold`, not `onHold`, once a real conference
                    // exists — per a confirmed bug report ("the original
                    // customer... now has two hold buttons. That is
                    // redundant and unnecessary... should have only a hold
                    // inline in the list of names like other participants"):
                    // `onHold`/the main bar's own Hold button is now the
                    // AGENT's own self-hold once `isConference` (see that
                    // const's own doc comment) — the customer's hold is its
                    // own independent state instead, exactly like every
                    // colleague's own `isOnHold`. Falls back to `onHold`
                    // only in the one case this row can render WITHOUT a
                    // real conference (`hasRoster` via `mergedInteractions`
                    // alone, no actual colleagues) — unchanged there, and
                    // that main button stays disabled in that case anyway
                    // (`mergedInteractions?.length` in its own `disabled`).
                    // Per explicit follow-up request/usability finding
                    // ("testing showed users wanting to click the
                    // customer's hold/resume button in order to switch
                    // between customer and agent consult ... only one can
                    // be active at a time during a consult so clicking
                    // consult hold, or customer hold will change the
                    // other"): this row's hold button used to be disabled
                    // outright during a consult (`rosterInteractive`
                    // false). It's now a SECOND entry point into the exact
                    // same swap `ConsultCard`'s own hold button already
                    // drives (`handleSwapConsult`) — clicking either one
                    // flips which of the two is held, both always agree,
                    // since both just read/write the one shared `onHold`.
                    <ParticipantRow
                      label={customerLabel ?? "Customer"}
                      isOnHold={consult ? onHold : isConference ? customerOnHold : onHold}
                      onToggleHold={
                        consult
                          ? handleSwapConsult
                          : isConference
                            ? () => updateCustomerOnHold(!customerOnHold)
                            : () => setOnHold(!onHold)
                      }
                    />
                  ),
                },
                ...colleagues.map((colleague) => ({
                  key: colleague.id,
                  node: (
                    <ParticipantRow
                      label={colleague.name}
                      kind="colleague"
                      isInternalAgent={colleague.isInternalAgent ?? true}
                      // Calls out the row that just landed via a merge — see
                      // `recentlyMergedColleagueId`'s own doc comment. A
                      // plain mount-in animation wouldn't distinguish this
                      // row from any other: the roster was COLLAPSED going
                      // into the merge (`handleMergeConsult` also expands
                      // it), so every row mounts at the same instant the
                      // disclosure opens, new colleague included — a brief
                      // highlight tint + pulse is what actually sets this
                      // ONE row apart from the rest, auto-clearing itself
                      // once `recentlyMergedColleagueId` resets.
                      className={
                        colleague.id === recentlyMergedColleagueId
                          ? "animate-pulse bg-lyra-status-success-subtle"
                          : undefined
                      }
                      // Read-only peek (mid-consult): every row shares the
                      // SAME current hold state as the customer (`onHold`),
                      // not each colleague's own `isOnHold` — see this
                      // section's own top doc comment.
                      isOnHold={rosterInteractive ? colleague.isOnHold : onHold}
                      onToggleHold={rosterInteractive ? () => handleToggleColleagueHold(colleague.id) : undefined}
                      // Only an agent or skill gets a Transfer icon — a
                      // dialpad-dialed outbound number (`isInternalAgent:
                      // false`) isn't a real colleague to hand the call off
                      // to, so it only ever shows Hold/Hang Up, per explicit
                      // follow-up request ("only an agent or skill will show
                      // a transfer icon. Every other participant type
                      // including the dialpad outbound shows only the hold
                      // or hangup icons").
                      onTransfer={
                        rosterInteractive && (colleague.isInternalAgent ?? true)
                          ? () => handleTransferColleague(colleague)
                          : undefined
                      }
                      onHangUp={rosterInteractive ? () => handleDropColleague(colleague.id) : undefined}
                    />
                  ),
                })),
                ...(showMerged
                  ? mergedInteractions!.map((interaction) => ({
                      key: interaction.id,
                      node: (
                        <ParticipantRow
                          label={interaction.name}
                          kind="merged"
                          onSelect={
                            interaction.selectable !== false && onSelectMergedInteraction
                              ? () => onSelectMergedInteraction(interaction.id)
                              : undefined
                          }
                        />
                      ),
                    }))
                  : []),
              ];
              // A small overlapping-circles preview next to the toggle's own
              // count — per explicit follow-up request ("bring some visual
              // attention to the conferencing participant list... a few
              // small overlapping avatar circles next to '3 participants',
              // like Slack/Teams/Zoom roster previews"). Same avatar
              // look/color each `ParticipantRow` already uses per `kind`
              // (colleague = blue/headset, merged = teal, customer = plain
              // initials) — "You" excluded, same as the toggle's own count
              // (`chips.length - 1`) already excludes it. Capped at 3 visible
              // circles with a "+N" overflow badge, so a large conference
              // doesn't blow out this toggle's own compact width.
              const previewEntries: { key: string; label: string; isInternalAgent: boolean; kind?: "colleague" | "merged" }[] = [
                { key: "customer", label: customerLabel ?? "Customer", isInternalAgent: false },
                ...colleagues.map((colleague) => ({ key: colleague.id, label: colleague.name, isInternalAgent: colleague.isInternalAgent ?? true, kind: "colleague" as const })),
                ...(showMerged
                  ? mergedInteractions!.map((interaction) => ({ key: interaction.id, label: interaction.name, isInternalAgent: false, kind: "merged" as const }))
                  : []),
              ];
              const visiblePreviewEntries = previewEntries.slice(0, 3);
              const previewOverflowCount = previewEntries.length - visiblePreviewEntries.length;
              const avatarStack = (
                <span className="flex shrink-0 items-center">
                  {visiblePreviewEntries.map((entry, i) => (
                    <span
                      key={entry.key}
                      aria-hidden="true"
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full ring-2 ring-lyra-bg-surface-container-subtle lyra-body-xs-emphasis",
                        i > 0 && "-ml-1.5",
                        entry.kind === "colleague"
                          ? "bg-lyra-status-info-subtle text-lyra-status-info-strong"
                          : entry.kind === "merged"
                            ? "bg-lyra-accent-teal-soft text-lyra-accent-teal-strong"
                            // Solid primary blue, not the neutral
                            // `bg-lyra-bg-surface-container-subtle` fill —
                            // per explicit follow-up request ("don't allow
                            // a white avatar, or any avatar color that is
                            // too close to the background colors across
                            // the project"): that token IS this toggle's
                            // own surrounding card background, so the
                            // customer's circle was reading as invisible
                            // rather than just muted. Same pairing
                            // `ParticipantRow`'s own default avatar now
                            // uses, for the identical reason.
                            : "bg-lyra-bg-primary text-lyra-fg-on-primary"
                      )}
                      style={{ zIndex: visiblePreviewEntries.length - i }}
                    >
                      {entry.isInternalAgent ? (
                        <Headset className="h-2.5 w-2.5" strokeWidth={1.5} />
                      ) : (
                        <span style={{ fontSize: "9px" }}>{initialsFor(entry.label)}</span>
                      )}
                    </span>
                  ))}
                  {previewOverflowCount > 0 && (
                    // Solid dark-neutral fill (not another blue/teal — this
                    // isn't a real person) + light text, same "don't allow
                    // a color too close to the background" fix as every
                    // other avatar above.
                    <span
                      aria-hidden="true"
                      className="-ml-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lyra-fg-secondary text-lyra-fg-on-primary ring-2 ring-lyra-bg-surface-container-subtle"
                      style={{ fontSize: "9px" }}
                    >
                      +{previewOverflowCount}
                    </span>
                  )}
                </span>
              );
              return (
                // Per explicit follow-up request ("set a maximum width for
                // the participant list when at bottom of screen"): the wide
                // bottom-bar host otherwise stretches this list (and its own
                // toggle button) edge-to-edge of however wide the bar
                // happens to be — capped here instead, same "narrow,
                // readable column" treatment a roster is meant to have
                // regardless of how much raw width the surrounding bar has.
                // Left-aligned (no `mx-auto`) per a later explicit follow-up
                // ("the participant list at the bottom of screen can be
                // left-aligned, still with a maximum width") rather than
                // centered — matches the identity block/controls above it,
                // which are themselves left-anchored, not centered as a
                // block. The rail host (`trailingControlsPlain`) already IS
                // narrow by nature, so it keeps the full-width behavior.
                <div className={cn("w-full", !trailingControlsPlain && "max-w-sm")}>
                  <button
                    type="button"
                    onClick={() => setRosterExpanded((e) => !e)}
                    aria-expanded={rosterExpanded}
                    className="flex w-full items-center gap-1.5 rounded-lyra-sm px-1 py-1 lyra-body-sm text-lyra-fg-secondary hover:bg-lyra-state-hover"
                  >
                    {avatarStack}
                    {/* Per explicit bug report ("the participant count
                        should include 'you' the agent. Visually the list
                        looks like three people, which is correct. But the
                        participant count says '2 participants'"): `chips`
                        (right above) already includes "You" as its own
                        row — this used to subtract 1 specifically to
                        exclude it, matching the avatar-stack preview's own
                        identical exclusion (`previewEntries`, above —
                        intentionally left as-is: a small glanceable "who
                        ELSE is on this call" preview is a different,
                        reasonable thing to show than the actual headcount
                        text this toggle reports). */}
                    {chips.length} {chips.length === 1 ? "participant" : "participants"}
                    {/* Per explicit follow-up request ("the dropdown caret
                        in the conference participant list is not being
                        noticed... make that a bit larger and more
                        noticeable"): was `h-3.5 w-3.5`/`strokeWidth={1.5}`
                        inheriting this button's own muted `text-lyra-fg-
                        secondary` — easy to miss as a real affordance next
                        to the roster count text it sat flush against.
                        Bigger (`h-5 w-5`), a bolder stroke, and its own
                        `text-lyra-fg-default` (this row's full-strength
                        text color, not the muted secondary one) make it
                        read as a deliberate "this expands" control rather
                        than a trailing decorative glyph. */}
                    <ChevronDown
                      className={cn(
                        "ml-auto h-5 w-5 shrink-0 text-lyra-fg-default transition-transform",
                        rosterExpanded && "rotate-180"
                      )}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>
                  {rosterExpanded && (
                    <div className="divide-y divide-lyra-border-subtle">
                      {chips.map((chip) => (
                        <React.Fragment key={chip.key}>{chip.node}</React.Fragment>
                      ))}
                      {showMerged && onUnmergeCalls && (
                        <button
                          type="button"
                          onClick={onUnmergeCalls}
                          className="flex w-full items-center gap-1.5 px-2 py-1.5 lyra-body-sm text-lyra-fg-secondary hover:bg-lyra-state-hover"
                        >
                          <Split className="h-3.5 w-3.5" strokeWidth={2} />
                          Un-merge calls
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
