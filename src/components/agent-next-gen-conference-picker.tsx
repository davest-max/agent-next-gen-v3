// Consult / Transfer picker, ported from the stoker-next-gen-v3 voice call
// controls (ConferencePicker and its colleague/skill data). Kept in its own file
// so the voice call bar only imports it. Tabs: Favorites / Agents / Skills; each
// row has Call (consult), Chat, and Transfer (cold transfer) actions.
import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import {
  ActionIconButton,
  Button,
  ListItem,
  PhoneInput,
  Select,
  SearchInput,
  Spinner,
  Tab,
  TabList,
  isPhoneNumberComplete,
  formatPhoneForDisplay,
  PHONE_COUNTRIES,
  type PhoneCountry,
  type PhoneValue,
} from "@nicecxone/lyra-ui";
import { CREATE_NEW_AGENTS } from "@nicecxone/lyra-ui/agents-data";
import { ArrowRight, Check, ChevronRight, Grid3x3, Merge, MessageSquare, Phone, Search, X } from "lucide-react";
import { initialsFor } from "@/components/agent-next-gen-shared-utils";

/** A row `ConferencePicker` (just below) lists under any of its three tabs
 *  — an avatar (initials over `CREATE_NEW_AGENTS`' own real per-agent
 *  `avatarClassName`, or a flat neutral tint for a skill queue, which has
 *  no such per-record color), a name, and a subtitle (an agent's real
 *  `role`, or a fixed "Skill queue" label). Deliberately NOT the full
 *  `CreateNewOutboundContact` shape `create-new.tsx`'s own Outbound picker
 *  uses — this popover has no channel/phone/status logic to drive, just
 *  "who am I looking at, who do I tap." */
export interface ConferencePickerPerson {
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

export function ConferencePicker({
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
