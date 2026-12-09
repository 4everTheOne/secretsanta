import { lazy, Suspense, useEffect, useState } from 'react';
import { RulesModal } from '../components/RulesModal';
import { GeneratedPairs, generatePairs } from '../utils/generatePairs';
import { ParticipantsList } from '../components/ParticipantsList';
import { SecretSantaLinks } from '../components/SecretSantaLinks';
import { EventTheme, GroupRestriction, isEventTheme, Participant, ParticipantGroup, Rule, ShareMessageTemplates } from '../types';
import type { ConfigurationStep } from '../types';
import { Link } from 'react-router-dom';
import { PostCard } from '../components/PostCard';
import { Trans, useTranslation } from 'react-i18next';
import { PageTransition } from '../components/PageTransition';
import { ArrowLeft, ArrowRight, Code, Rows } from '@phosphor-icons/react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { Layout } from '../components/Layout';
import { GroupsModal } from '../components/GroupsModal';
import { EVENT_THEMES } from '../themes';
import {
  DEFAULT_SHARE_MESSAGE_TEMPLATES,
  migrateShareMessageTemplates,
  updateDefaultShareMessageTemplates,
} from '../utils/shareMessages';

const Settings = lazy(() =>
  import('../components/Settings').then(module => ({ default: module.Settings }))
);

function migrateParticipants(value: any) {
  // The first release of the new tool used an array of participants.
  if (Array.isArray(value)) {
    const migrated: Record<string, Participant> = {};
    const ids = new Map<string, string>();

    for (const participant of value) {
      const id = crypto.randomUUID();
      ids.set(participant.name, id);
    }

    for (const participant of value) {
      const id = ids.get(participant.name)!;

      migrated[id] = {
        id,
        name: participant.name,
        rules: participant.rules.map(({type, targetParticipant}: {type: string, targetParticipant: string}) => {
          const targetParticipantId = ids.get(targetParticipant);
          return targetParticipantId ? {type, targetParticipantId} : null;
        }).filter((rule: any): rule is Rule => {
          return !!rule;
        }),
      };

      console.log(migrated);
    }

    return migrated;
  }

  return value;
}

function migrateAssignments(value: any) {
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return null;
    }

    console.log({
      hash: ``,
      pairings: value.map(([giver, receiver]) => ({
        giver: {id: ``, name: giver},
        receiver: {id: ``, name: receiver},
      })),
    });

    return {
      hash: ``,
      pairings: value.map(([giver, receiver]) => ({
        giver: {id: ``, name: giver},
        receiver: {id: ``, name: receiver},
      })),
    };
  }

  return value;
}

export function Home() {
  const { t } = useTranslation();
  const [isTextView, setIsTextView] = useState(false);

  const [participants, setParticipants] = useLocalStorage<Record<string, Participant>>('secretSantaParticipants', {}, migrateParticipants);
  const [groups, setGroups] = useLocalStorage<ParticipantGroup[]>('secretSantaGroups', []);
  const [groupRestrictions, setGroupRestrictions] = useLocalStorage<GroupRestriction[]>('secretSantaGroupRestrictions', []);
  const [assignments, setAssignments] = useLocalStorage<GeneratedPairs | null>('secretSantaAssignments', null, migrateAssignments);
  const [instructions, setInstructions] = useLocalStorage<string>('secretSantaInstructions', '');
  const [shareMessageTemplates, setShareMessageTemplates] = useLocalStorage<ShareMessageTemplates>(
    'secretSantaShareMessageTemplates',
    DEFAULT_SHARE_MESSAGE_TEMPLATES,
    migrateShareMessageTemplates
  );
  const [theme, setTheme] = useLocalStorage<EventTheme>(
    'secretSantaTheme',
    'secret-santa',
    value => isEventTheme(value) ? value : 'secret-santa'
  );
  const themeTranslationKey = EVENT_THEMES[theme].translationKey;

  const handleThemeChange = (nextTheme: EventTheme) => {
    setShareMessageTemplates(current =>
      updateDefaultShareMessageTemplates(current, theme, nextTheme)
    );
    setTheme(nextTheme);
  };

  useEffect(() => {
    setShareMessageTemplates(current =>
      updateDefaultShareMessageTemplates(current, 'secret-santa', theme)
    );
  }, [theme]);

  const [configurationStep, setConfigurationStep] = useState<ConfigurationStep>('participants');
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);
  const [isGroupsModalOpen, setIsGroupsModalOpen] = useState(false);

  const configurationStepLabels = {
    participants: 'configuration.steps.participants',
    groups: 'configuration.steps.groups',
    rules: 'configuration.steps.rules',
    settings: 'configuration.steps.settings',
    review: 'configuration.steps.review',
    share: 'links.title',
  } as const;
  const configurationSteps: ConfigurationStep[] = [
    'participants',
    'groups',
    'rules',
    'settings',
    'review',
    ...(assignments ? ['share' as const] : []),
  ];

  const handleGeneratePairs = () => {
    const assignments = generatePairs(participants, groupRestrictions);
    if (assignments === null) {
      alert(Object.keys(participants).length < 2 
        ? t('errors.needMoreParticipants')
        : t('errors.invalidPairs')
      );
      return;
    }

    setAssignments(assignments);
    setConfigurationStep('share');
  };

  const handleStepChange = (step: ConfigurationStep) => {
    if (step === 'share' && !assignments) {
      return;
    }

    if (step !== 'participants') {
      setIsTextView(false);
    }
    setConfigurationStep(step);
  };

  const changeStep = (direction: -1 | 1) => {
    const adjacentStep = configurationSteps[configurationSteps.indexOf(configurationStep) + direction];
    if (adjacentStep) {
      handleStepChange(adjacentStep);
    }
  };

  const toggleViewButton = (
    <button
      type="button"
      onClick={(e) => {
        setIsTextView(!isTextView);
      }}
      className="rounded-full p-2 text-gray-600 hover:bg-gray-100"
      title={t(isTextView ? 'participants.switchToFormView' : 'participants.switchToTextView')}
    >
      {isTextView ? <Rows size={20} weight={`bold`} /> : <Code size={20} weight={`bold`} />}
    </button>
  );

  return <>
    <PageTransition>
      <Layout menuItems={[]} stacked theme={theme} onChangeTheme={handleThemeChange}>
        <div className="mx-auto w-full max-w-4xl space-y-8">
          <PostCard className="!rotate-0" theme={theme}>
            <div className="space-y-4">
              <h1 className="theme-heading text-xl sm:text-2xl font-bold mb-4 text-red-700">
                {t(`themes.${themeTranslationKey}.home.title`)}
              </h1>
              <div className="space-y-4 text-gray-600">
                <Trans
                  i18nKey={`themes.${themeTranslationKey}.home.explanation`}
                  components={{
                    p: <p/>,
                    githubLink: <a className="text-blue-500 underline" href="https://github.com/4everTheOne/secretsanta/" target="_blank"/>,
                    exampleLink: <Link className="text-blue-500 underline" to="/pairing?from=Simba&to=c1w%2FUV9lXC12U578BHPYZhXxhsK0fPTqoQDU9CA7W581P%2BM%3D"/>,
                  }}
                />
              </div>
            </div>
          </PostCard>

          <PostCard className="!rotate-0" theme={theme}>
            <nav aria-label={t('configuration.stepsLabel')} className="mb-5">
              <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {configurationSteps.map((step, index) => (
                  <li key={step}>
                    <button
                      type="button"
                      onClick={() => handleStepChange(step)}
                      aria-current={configurationStep === step ? 'step' : undefined}
                      className={`flex h-full w-full items-center gap-2 rounded-lg border p-2 text-left text-xs sm:text-sm ${
                        configurationStep === step
                          ? 'border-blue-600 bg-blue-50 text-blue-900'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-white font-semibold shadow-sm">
                        {index + 1}
                      </span>
                      <span>{t(configurationStepLabels[step])}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-gray-800">
                {t(configurationStepLabels[configurationStep])}
              </h2>
              {configurationStep === 'participants' && toggleViewButton}
            </div>

            {(configurationStep === 'participants'
              || configurationStep === 'groups'
              || configurationStep === 'rules'
              || configurationStep === 'review') && (
              <ParticipantsList
                participants={participants}
                groups={groups}
                groupRestrictions={groupRestrictions}
                step={configurationStep}
                isTextView={isTextView}
                onChangeParticipants={setParticipants}
                onManageGroups={() => setIsGroupsModalOpen(true)}
                onOpenRules={(id) => {
                  setSelectedParticipantId(id);
                  setIsRulesModalOpen(true);
                }}
                onGeneratePairs={handleGeneratePairs}
              />
            )}

            {configurationStep === 'settings' && (
              <Suspense fallback={
                <div role="status" className="min-h-48 animate-pulse rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                  {t('settings.editorLoading')}
                </div>
              }>
                <Settings
                  instructions={instructions}
                  onChangeInstructions={setInstructions}
                  shareMessageTemplates={shareMessageTemplates}
                  onChangeShareMessageTemplates={setShareMessageTemplates}
                />
              </Suspense>
            )}

            {configurationStep === 'share' && assignments && (
              <SecretSantaLinks
                assignments={assignments}
                instructions={instructions}
                theme={theme}
                participants={participants}
                groupRestrictions={groupRestrictions}
                shareMessageTemplates={shareMessageTemplates}
                onGeneratePairs={handleGeneratePairs}
              />
            )}

            <div className="mt-5 flex justify-between gap-2">
              {configurationSteps.indexOf(configurationStep) > 0 ? (
                <button
                  type="button"
                  onClick={() => changeStep(-1)}
                  className="flex items-center gap-2 rounded px-3 py-2 text-gray-600 hover:bg-gray-100"
                >
                  <ArrowLeft size={18} />
                  {t('configuration.back')}
                </button>
              ) : <span />}

              {configurationStep !== 'review' && configurationStep !== 'share' && (
                <button
                  type="button"
                  onClick={() => changeStep(1)}
                  className="flex items-center gap-2 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                  {t('configuration.continue')}
                  <ArrowRight size={18} />
                </button>
              )}
            </div>
          </PostCard>
        </div>
      </Layout>
    </PageTransition>
    {isRulesModalOpen && selectedParticipantId && (
      <RulesModal
        isOpen={isRulesModalOpen}
        onClose={() => setIsRulesModalOpen(false)}
        participants={participants}
        participantId={selectedParticipantId}
        onChangeParticipants={setParticipants}
      />
    )}
    {isGroupsModalOpen && (
      <GroupsModal
        isOpen={isGroupsModalOpen}
        onClose={() => setIsGroupsModalOpen(false)}
        groups={groups}
        onChangeGroups={setGroups}
        groupRestrictions={groupRestrictions}
        onChangeGroupRestrictions={setGroupRestrictions}
        participants={participants}
        onChangeParticipants={setParticipants}
      />
    )}
  </>;
}