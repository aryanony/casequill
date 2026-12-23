import React, { useCallback, useEffect, useState } from 'react';
import {
  getClinicalDepartment,
  getDepartmentPostingSchema,
  type ActiveClinicalPosting,
  type ClinicalDepartmentId,
  type ClinicalDepartmentPathway,
  type ClinicalIntake,
  type ClinicalReportResponse,
  type ClinicalState,
  type ClinicalTurn,
  type NextQuestionPayload,
} from '@casequill/config';
import { Info } from 'lucide-react';
import { AdaptiveQuestionView } from './AdaptiveQuestionView.tsx';
import {
  ClinicalApiError,
  createSessionId,
  deleteMentorSession,
  fetchClinicalAiStatus,
  loadSavedMentorSessions,
  requestClinicalReport,
  requestNextClinicalQuestion,
  saveMentorSession,
  type ClinicalMentorSession,
  type MentorStage,
} from './clinical-mentor-client.ts';
import { ComplaintIntakeCard } from './ComplaintIntakeCard.tsx';
import { DepartmentPicker } from './DepartmentPicker.tsx';
import { ClinicalReportView } from './ClinicalReportView.tsx';

export interface ClinicalMentorViewProps {
  activePosting?: ActiveClinicalPosting | null;
  onSetActivePosting?: (input: {
    departmentId: ClinicalDepartmentId;
    postingUnit?: string;
    timelineMode?: 'ongoing' | 'dated';
    endDateIso?: string;
    durationDays?: number;
  }) => void;
  onOpenSwitchPosting?: () => void;
  onNotify?: (message: string) => void;
}

function emptyIntakeFor(
  departmentId: ClinicalDepartmentId,
  overrideUnit?: string,
): ClinicalIntake {
  const schema = getDepartmentPostingSchema(departmentId);
  return {
    departmentId,
    postingUnit:
      overrideUnit && schema.postingUnits.includes(overrideUnit)
        ? overrideUnit
        : schema.defaultUnit,
    complaints: [],
    duration: '',
    associatedSymptoms: '',
    ageSex: '',
    additionalInfo: '',
    specializedDetails: undefined,
  };
}

export const ClinicalMentorView: React.FC<ClinicalMentorViewProps> = ({
  activePosting = null,
  onSetActivePosting,
  onOpenSwitchPosting,
  onNotify,
}) => {
  const initialDeptId: ClinicalDepartmentId = activePosting?.departmentId ?? 'general_medicine';
  const [stage, setStage] = useState<MentorStage>(() =>
    activePosting ? 'intake' : 'department',
  );
  const [sessionId, setSessionId] = useState<string>(() => createSessionId());
  const [departmentId, setDepartmentId] = useState<ClinicalDepartmentId>(initialDeptId);
  const [intake, setIntake] = useState<ClinicalIntake>(() =>
    emptyIntakeFor(initialDeptId, activePosting?.postingUnit),
  );
  const [turns, setTurns] = useState<ClinicalTurn[]>([]);
  const [newSymptomsAdded, setNewSymptomsAdded] = useState<string[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<NextQuestionPayload | null>(null);
  const [clinicalState, setClinicalState] = useState<ClinicalState | null>(null);
  const [readyForReport, setReadyForReport] = useState(false);
  const [stopReason, setStopReason] = useState<string | null>(null);
  const [report, setReport] = useState<ClinicalReportResponse | null>(null);

  const [savedSessions, setSavedSessions] = useState<ClinicalMentorSession[]>(() =>
    loadSavedMentorSessions(),
  );
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void fetchClinicalAiStatus().then((status) => {
      if (alive) setAiConfigured(status.configured);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Automatically reflect newly selected active posting when idle on department/intake screens
  useEffect(() => {
    if (!activePosting) return;
    if (turns.length === 0 && !report && (stage === 'department' || stage === 'intake')) {
      setDepartmentId(activePosting.departmentId);
      setIntake((prev) =>
        prev.departmentId === activePosting.departmentId && prev.complaints.length > 0
          ? { ...prev, postingUnit: activePosting.postingUnit }
          : emptyIntakeFor(activePosting.departmentId, activePosting.postingUnit),
      );
      if (stage === 'department') setStage('intake');
    }
  }, [activePosting?.departmentId, activePosting?.postingUnit]);

  const persistCurrent = useCallback(
    (overrides: Partial<ClinicalMentorSession>) => {
      const baseIntake = overrides.intake ?? intake;
      if (!baseIntake.complaints.length) return;
      const nextSessions = saveMentorSession({
        id: overrides.id ?? sessionId,
        departmentId: overrides.departmentId ?? departmentId,
        stage: overrides.stage ?? stage,
        intake: baseIntake,
        turns: overrides.turns ?? turns,
        newSymptomsAdded: overrides.newSymptomsAdded ?? newSymptomsAdded,
        currentQuestion:
          overrides.currentQuestion !== undefined ? overrides.currentQuestion : currentQuestion,
        clinicalState:
          overrides.clinicalState !== undefined ? overrides.clinicalState : clinicalState,
        stopReason: overrides.stopReason !== undefined ? overrides.stopReason : stopReason,
        report: overrides.report !== undefined ? overrides.report : report,
        updatedAt: new Date().toISOString(),
      });
      setSavedSessions(nextSessions);
    },
    [
      sessionId,
      departmentId,
      stage,
      intake,
      turns,
      newSymptomsAdded,
      currentQuestion,
      clinicalState,
      stopReason,
      report,
    ],
  );

  const fetchNextQuestion = useCallback(
    async (args: {
      targetIntake: ClinicalIntake;
      targetTurns: ClinicalTurn[];
      targetNewSymptoms: string[];
      forceContinue?: boolean;
      targetSessionId?: string;
    }) => {
      setLoading(true);
      setErrorMessage(null);
      setErrorCode(null);
      try {
        const res = await requestNextClinicalQuestion({
          intake: args.targetIntake,
          turns: args.targetTurns,
          newSymptomsAdded: args.targetNewSymptoms.length ? args.targetNewSymptoms : undefined,
          forceContinue: args.forceContinue,
        });

        const isReady = res.status === 'ready_for_report' || !res.question;
        setClinicalState(res.clinicalState);
        setCurrentQuestion(isReady ? null : res.question);
        setReadyForReport(isReady);
        setStopReason(res.stopReason);
        setStage('interview');

        persistCurrent({
          id: args.targetSessionId ?? sessionId,
          departmentId: args.targetIntake.departmentId,
          stage: 'interview',
          intake: args.targetIntake,
          turns: args.targetTurns,
          newSymptomsAdded: args.targetNewSymptoms,
          currentQuestion: isReady ? null : res.question,
          clinicalState: res.clinicalState,
          stopReason: res.stopReason,
          report: null,
        });
      } catch (err) {
        if (err instanceof ClinicalApiError) {
          setErrorCode(err.code);
          setErrorMessage(err.message);
        } else {
          setErrorCode('NETWORK_ERROR');
          setErrorMessage('Network error while contacting the clinical reasoning service. Please retry.');
        }
      } finally {
        setLoading(false);
      }
    },
    [persistCurrent, sessionId],
  );

  const handleSelectDepartment = (dept: ClinicalDepartmentPathway) => {
    setSessionId(createSessionId());
    setDepartmentId(dept.id);
    setIntake(emptyIntakeFor(dept.id));
    setTurns([]);
    setNewSymptomsAdded([]);
    setCurrentQuestion(null);
    setClinicalState(null);
    setReadyForReport(false);
    setStopReason(null);
    setReport(null);
    setErrorMessage(null);
    setErrorCode(null);
    setStage('intake');
  };

  const handleQuickLaunchScenario = (
    dept: ClinicalDepartmentPathway,
    scenario: ClinicalDepartmentPathway['exampleScenarios'][number],
  ) => {
    const newId = createSessionId();
    const schema = getDepartmentPostingSchema(dept.id);
    const prefilled: ClinicalIntake = {
      departmentId: dept.id,
      postingUnit: schema.defaultUnit,
      complaints: [...scenario.complaints],
      duration: scenario.duration,
      associatedSymptoms: scenario.associatedSymptoms,
      ageSex: scenario.ageSex,
      additionalInfo: scenario.additionalInfo,
    };
    setSessionId(newId);
    setDepartmentId(dept.id);
    setIntake(prefilled);
    setTurns([]);
    setNewSymptomsAdded([]);
    setCurrentQuestion(null);
    setClinicalState(null);
    setReadyForReport(false);
    setStopReason(null);
    setReport(null);
    setErrorMessage(null);
    setErrorCode(null);
    setStage('intake');
  };

  const handleStartHistory = (submittedIntake: ClinicalIntake) => {
    setIntake(submittedIntake);
    setTurns([]);
    setNewSymptomsAdded([]);
    setCurrentQuestion(null);
    setClinicalState(null);
    setReadyForReport(false);
    setStopReason(null);
    setReport(null);
    setStage('interview');
    void fetchNextQuestion({
      targetIntake: submittedIntake,
      targetTurns: [],
      targetNewSymptoms: [],
    });
  };

  const handleInstantDiagnosis = async (submittedIntake: ClinicalIntake) => {
    setIntake(submittedIntake);
    setTurns([]);
    setNewSymptomsAdded([]);
    setCurrentQuestion(null);
    setClinicalState(null);
    setReadyForReport(false);
    setStopReason(null);
    setReport(null);
    setReportLoading(true);
    setErrorMessage(null);
    setErrorCode(null);
    try {
      const generated = await requestClinicalReport({
        intake: submittedIntake,
        turns: [],
        clinicalState: null,
      });
      setReport(generated);
      setStage('report');
      persistCurrent({
        departmentId: submittedIntake.departmentId,
        stage: 'report',
        intake: submittedIntake,
        turns: [],
        report: generated,
      });
      onNotify?.('Instant AI Diagnosis Report & 5 summaries ready.');
    } catch (err) {
      if (err instanceof ClinicalApiError) {
        setErrorCode(err.code);
        setErrorMessage(err.message);
      } else {
        setErrorCode('NETWORK_ERROR');
        setErrorMessage('Could not generate the instant diagnosis report. Please retry.');
      }
    } finally {
      setReportLoading(false);
    }
  };

  const handleSubmitAnswer = ({
    selectedOptions,
    freeTextAnswer,
  }: {
    selectedOptions: string[];
    freeTextAnswer: string;
  }) => {
    if (!currentQuestion) return;
    const parts = [
      selectedOptions.join(', '),
      freeTextAnswer ? `Additional detail: ${freeTextAnswer}` : '',
    ].filter(Boolean);
    const turn: ClinicalTurn = {
      id: currentQuestion.id,
      phase: currentQuestion.phase,
      question: currentQuestion.text,
      clinicalPurpose: currentQuestion.clinicalPurpose,
      selectedOptions,
      freeTextAnswer: freeTextAnswer || undefined,
      combinedAnswer: parts.join(' — '),
    };
    const nextTurns = [...turns, turn];
    setTurns(nextTurns);
    setCurrentQuestion(null);
    void fetchNextQuestion({
      targetIntake: intake,
      targetTurns: nextTurns,
      targetNewSymptoms: newSymptomsAdded,
    });
  };

  const handleAddNewSymptom = (symptom: string) => {
    const nextSymptoms = [...newSymptomsAdded, symptom];
    setNewSymptomsAdded(nextSymptoms);
    setCurrentQuestion(null);
    setReadyForReport(false);
    void fetchNextQuestion({
      targetIntake: intake,
      targetTurns: turns,
      targetNewSymptoms: nextSymptoms,
    });
    onNotify?.('New symptom added — updating differential reasoning.');
  };

  const handleEditTurn = (turnIndex: number, updatedAnswerText: string) => {
    const target = turns[turnIndex];
    if (!target) return;
    const updatedTurn: ClinicalTurn = {
      ...target,
      selectedOptions: [updatedAnswerText],
      freeTextAnswer: undefined,
      combinedAnswer: updatedAnswerText,
    };
    // Re-evaluate reasoning from the edited answer onward so subsequent questions stay accurate
    const rewoundTurns = [...turns.slice(0, turnIndex), updatedTurn];
    setTurns(rewoundTurns);
    setCurrentQuestion(null);
    setReadyForReport(false);
    void fetchNextQuestion({
      targetIntake: intake,
      targetTurns: rewoundTurns,
      targetNewSymptoms: newSymptomsAdded,
    });
    onNotify?.(`Updated Q${turnIndex + 1} — re-evaluating reasoning from here.`);
  };

  const handleGenerateReport = async () => {
    setReportLoading(true);
    setErrorMessage(null);
    setErrorCode(null);
    try {
      const generated = await requestClinicalReport({
        intake,
        turns,
        newSymptomsAdded: newSymptomsAdded.length ? newSymptomsAdded : undefined,
        clinicalState,
      });
      setReport(generated);
      setStage('report');
      persistCurrent({ stage: 'report', report: generated });
    } catch (err) {
      if (err instanceof ClinicalApiError) {
        setErrorCode(err.code);
        setErrorMessage(err.message);
      } else {
        setErrorCode('NETWORK_ERROR');
        setErrorMessage('Could not generate the report due to a network error. Please retry.');
      }
    } finally {
      setReportLoading(false);
    }
  };

  const handleResumeSession = (session: ClinicalMentorSession) => {
    setSessionId(session.id);
    setDepartmentId(session.departmentId);
    setIntake(session.intake);
    setTurns(session.turns);
    setNewSymptomsAdded(session.newSymptomsAdded);
    setCurrentQuestion(session.currentQuestion);
    setClinicalState(session.clinicalState);
    setReadyForReport(session.stage === 'interview' && !session.currentQuestion && session.turns.length > 0);
    setStopReason(session.stopReason);
    setReport(session.report);
    setErrorMessage(null);
    setErrorCode(null);
    setStage(session.stage);
  };

  const handleDeleteSession = (id: string) => {
    setSavedSessions(deleteMentorSession(id));
  };

  const dept = getClinicalDepartment(departmentId);

  return (
    <div
      data-testid="clinical-mentor-workspace"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5"
    >
      {/* Honest Server Configuration Notice when GEMINI_API_KEY is missing */}
      {aiConfigured === false && (
        <div
          role="status"
          data-testid="mentor-key-missing-notice"
          className="rounded-xl bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/30 px-4 py-3 flex items-start gap-2.5 text-xs text-[#1E4768] dark:text-[#D6EBFA]"
        >
          <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>AI Service Setup Pending:</strong> All 14 clinical posting pathways are ready to
            browse. Live adaptive AI questioning requires <code>GEMINI_API_KEY</code> configured in
            the server environment (Settings &gt; Secrets).
          </span>
        </div>
      )}

      {stage === 'department' && (
        <DepartmentPicker
          selectedDepartmentId={departmentId}
          savedSessions={savedSessions}
          onSelectDepartment={handleSelectDepartment}
          onQuickLaunchScenario={handleQuickLaunchScenario}
          onResumeSession={handleResumeSession}
          onDeleteSession={handleDeleteSession}
        />
      )}

      {stage === 'intake' && (
        <ComplaintIntakeCard
          department={dept}
          initialIntake={intake}
          loading={loading}
          instantLoading={reportLoading}
          isDefaultPosting={activePosting?.departmentId === dept.id}
          onPinAsDefaultPosting={
            onSetActivePosting
              ? (unit) =>
                  onSetActivePosting({
                    departmentId: dept.id,
                    postingUnit: unit,
                    timelineMode: activePosting?.timelineMode ?? 'ongoing',
                    endDateIso: activePosting?.endDateIso,
                    durationDays: activePosting?.durationDays,
                  })
              : undefined
          }
          onOpenSwitchPosting={onOpenSwitchPosting}
          errorMessage={errorMessage}
          onBackToDepartments={() => setStage('department')}
          onStartHistory={handleStartHistory}
          onInstantDiagnosis={(submitted) => void handleInstantDiagnosis(submitted)}
        />
      )}

      {stage === 'interview' && (
        <AdaptiveQuestionView
          department={dept}
          intake={intake}
          turns={turns}
          newSymptomsAdded={newSymptomsAdded}
          currentQuestion={currentQuestion}
          clinicalState={clinicalState}
          readyForReport={readyForReport}
          stopReason={stopReason}
          loading={loading}
          reportLoading={reportLoading}
          errorMessage={errorMessage}
          errorCode={errorCode}
          onSubmitAnswer={handleSubmitAnswer}
          onAddNewSymptom={handleAddNewSymptom}
          onEditTurn={handleEditTurn}
          onGenerateReport={() => void handleGenerateReport()}
          onAskOneMore={() =>
            void fetchNextQuestion({
              targetIntake: intake,
              targetTurns: turns,
              targetNewSymptoms: newSymptomsAdded,
              forceContinue: true,
            })
          }
          onRetryLastAction={() =>
            void fetchNextQuestion({
              targetIntake: intake,
              targetTurns: turns,
              targetNewSymptoms: newSymptomsAdded,
            })
          }
          onChangeDepartment={() => setStage('department')}
          onEditIntake={() => setStage('intake')}
        />
      )}

      {stage === 'report' && report && (
        <ClinicalReportView
          department={dept}
          intake={intake}
          report={report}
          onAskMoreQuestions={() => {
            setStage('interview');
            setCurrentQuestion(null);
            setReadyForReport(false);
            void fetchNextQuestion({
              targetIntake: intake,
              targetTurns: turns,
              targetNewSymptoms: newSymptomsAdded,
              forceContinue: true,
            });
          }}
          onNewCase={() => {
            if (activePosting) {
              setDepartmentId(activePosting.departmentId);
              setIntake(emptyIntakeFor(activePosting.departmentId, activePosting.postingUnit));
              setTurns([]);
              setNewSymptomsAdded([]);
              setReport(null);
              setClinicalState(null);
              setCurrentQuestion(null);
              setStage('intake');
            } else {
              setStage('department');
            }
          }}
        />
      )}
    </div>
  );
};
