"use client";

import FormDialog from "@/components/FormDialog";
import ErrorBlock from "@/components/ErrorBlock";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import { HouseRules, Reckoning, ActiveThreads, LatelyBeheld, QuickAccess, Countdown, Summons, Masthead } from "./homeParts";
import { useCampaignRecords, useChapter, useNextSessionDate, useReckoning, useSignedInOnly } from "./useCampaignHome";

export default function CampaignHome() {
  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  useSignedInOnly();
  const { chapterData, chapterError, setChapterError, editingChapter, setEditingChapter, saveChapter } = useChapter();
  const { sessionData, chapterSession, latestRecap, recentNPCs, activeQuests, queryError } = useCampaignRecords();
  const { daysUntil, sessionDateStr } = useNextSessionDate(sessionData);
  const { currentGameDate, reckoning } = useReckoning();

  return (
    <div className="pt-9 px-14 pb-20 overflow-y-auto h-full">
      {editingChapter && (
        <FormDialog
          title="Edit chapter"
          fields={[
            { name: "title", label: "Chapter title" },
            { name: "arc", label: "Arc name", placeholder: "e.g. stormharbor arc — the session number is calculated automatically" },
          ]}
          initialValues={{ title: chapterData?.title ?? "", arc: chapterData?.arc ?? "" }}
          onSubmit={saveChapter}
          onCancel={() => setEditingChapter(false)}
        />
      )}
      {queryError && <ErrorBlock error={queryError.message} />}

      {/* Masthead */}
      <Masthead isDM={isDM} setEditingChapter={setEditingChapter} chapterData={chapterData} chapterSession={chapterSession} />
      {chapterError && <ErrorBlock error={chapterError} onDismiss={() => setChapterError(null)} />}

      {/* Next Session — wax-sealed summons */}
      <section className="grim-tome is-bordered mb-7 p-0 overflow-hidden">
        <div className="grid gap-0" style={{ gridTemplateColumns: "1.1fr 0.9fr" }}>

          {/* Parchment summons */}
          <Summons sessionDateStr={sessionDateStr} sessionData={sessionData} currentGameDate={currentGameDate} />

          {/* Dark countdown + last-time-on */}
          <Countdown daysUntil={daysUntil} sessionData={sessionData} sessionDateStr={sessionDateStr} latestRecap={latestRecap} />
        </div>
      </section>

      {/* Quick Access Sigils */}
      <QuickAccess />

      {/* Two-column field */}
      <div className="grid grid-cols-2 gap-4.5 mb-4.5">

        {/* Lately Beheld — recent NPCs */}
        <LatelyBeheld recentNPCs={recentNPCs} isAdmin={isAdmin} isDM={isDM} />

        {/* Active Threads */}
        <ActiveThreads activeQuests={activeQuests} />
      </div>

      {/* Calendar */}
      <Reckoning reckoning={reckoning} />

      {/* Ornament divider */}
      <div className="grim-rule-ornament"><span className="grim-rule-ornament-glyph">❦</span></div>

      {/* House Rules — parchment preview */}
      <HouseRules />

    </div>
  );
}
