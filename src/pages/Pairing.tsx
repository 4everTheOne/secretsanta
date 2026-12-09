import "@fontsource/dancing-script/700.css";
import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { decryptText } from '../utils/crypto';
import { PostCard } from '../components/PostCard';
import { Trans, useTranslation } from 'react-i18next';
import { MenuItem, SideMenu } from '../components/SideMenu';
import { PageTransition } from '../components/PageTransition';
import { ArrowLeft, Info } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import CryptoJS from 'crypto-js';
import { Layout } from "../components/Layout";
import { EventTheme, isEventTheme, ReceiverData } from "../types";
import { interpolateInstructions, sanitizeInstructionHtml } from "../utils/instructions";
import { EVENT_THEMES } from "../themes";

async function loadPairing(searchParams: URLSearchParams): Promise<[string, ReceiverData]> {
  // Legacy pairings, not generated anymore; remove after 2025-01-01
  if (searchParams.has(`name`) && searchParams.has(`key`) && searchParams.has(`pairing`)) {
    const name = searchParams.get(`name`)!;
    const key = searchParams.get(`key`)!;
    const pairing = searchParams.get(`pairing`)!;

    return [name, {name: CryptoJS.AES.decrypt(pairing, key).toString(CryptoJS.enc.Utf8)}];
  }

  if (searchParams.has(`to`)) {
    const from = searchParams.get('from')!;
    const to = searchParams.get('to')!;
    const decrypted = await decryptText(to);

    try {
      // Try to parse as JSON first (new format with hint)
      const data = JSON.parse(decrypted) as ReceiverData;
      return [from, data];
    } catch {
      // If parsing fails, it's the old format (just the name)
      return [from, {name: decrypted, hint: undefined} as ReceiverData];
    }
  }

  throw new Error(`Missing key or to parameter in search params`);
}

export function Pairing() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const requestedTheme = searchParams.get('theme');
  const theme: EventTheme = isEventTheme(requestedTheme) ? requestedTheme : 'secret-santa';
  const themeTranslationKey = EVENT_THEMES[theme].translationKey;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assignment, setAssignment] = useState<[string, ReceiverData] | null>(null);
  const [instructions, setInstructions] = useState<string | null>(null);
  const personalizedInstructions = instructions && assignment
    ? interpolateInstructions(instructions, {
      participant: assignment[0],
      recipient: assignment[1].name,
      giftHint: assignment[1].hint ?? '',
    })
    : null;
  const safeInstructions = personalizedInstructions
    ? sanitizeInstructionHtml(personalizedInstructions)
    : '';

  useEffect(() => {
    const decryptReceiver = async () => {
      try {
        setAssignment(await loadPairing(searchParams));
        setInstructions(searchParams.get('info'));
      } catch (err) {
        console.error('Decryption error:', err);
        setError(t('pairing.error'));
      } finally {
        setLoading(false);
      }
    };

    decryptReceiver();
  }, [searchParams, t]);

  if (error) {
    return (
      <div className="min-h-screen bg-red-700 flex items-center justify-center">
        <div className="text-xl text-white">{error}</div>
      </div>
    );
  }

  const menuItems = [
    <MenuItem key={`back`} to="/" icon={<ArrowLeft weight={`bold`}/>}>
      {t(`themes.${themeTranslationKey}.pairing.start`)}
    </MenuItem>
  ];

  return (
    <Layout menuItems={menuItems} theme={theme}>
      <div>
        {!loading && assignment && (
          <motion.div
            initial={{ rotateZ: -360 * 1, scale: 0 }}
            animate={{ rotateZ: 0, scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ ease: `easeIn`, duration: .6 }}
          >
            <PostCard theme={theme}>
              <h1 className="theme-heading text-3xl font-bold mb-6 text-center text-red-700">
                {t(`themes.${themeTranslationKey}.pairing.title`)}
              </h1>
              <p className="mb-6 text-center text-gray-600">
                <Trans
                  i18nKey={`themes.${themeTranslationKey}.pairing.assignment`}
                  components={{
                    name: <span className="font-semibold">{assignment![0]}</span>
                  }}
                />
              </p>
              <div className="text-8xl font-bold text-center p-6 font-dancing-script">
                {assignment[1].name}
              </div>
              {(safeInstructions || assignment[1].hint) && (
                <div className="mt-6 flex p-4 bg-gray-50 rounded-lg leading-6 text-gray-600 whitespace-pre-wrap">
                  <div className="mr-4">
                    <Info size={24}/>
                  </div>
                  <div className="space-y-2 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_li]:ml-5 [&_ol]:list-decimal [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:list-disc">
                    {assignment[1].hint && <p>{assignment[1].hint}</p>}
                    {safeInstructions && <div dangerouslySetInnerHTML={{ __html: safeInstructions }} />}
                  </div>
                </div>
              )}
            </PostCard>
          </motion.div>
        )}
      </div>
    </Layout>
  );
}
