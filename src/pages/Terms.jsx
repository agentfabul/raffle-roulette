import { Link } from 'react-router-dom'
import { ScrollText } from 'lucide-react'
import LegalPage from '../components/LegalPage.jsx'
import { LEGAL, operatorName } from '../config/legal.js'

/** Terms of Use. Plain-language starting point; not legal advice. */
export default function Terms() {
  const op = operatorName()
  const Op = op[0].toUpperCase() + op.slice(1)
  const sections = [
    {
      id: 'acceptance',
      title: 'Accepting these terms',
      body: ['By using Raffle Roulette (“the app”), you agree to these Terms of Use and to the Privacy Policy. If you do not agree, please do not use the app.'],
    },
    {
      id: 'service',
      title: 'What the app is',
      body: [
        'Raffle Roulette is a free tool for running raffles and prize draws. It runs entirely in your web browser: there are no accounts, and your data is stored only on your device.',
        `${Op} may change, pause or stop the app at any time, without notice.`,
      ],
    },
    {
      id: 'organiser',
      title: 'Your responsibilities as organiser',
      body: [
        [
          'You run your raffle and are responsible for it, including its rules, prizes, eligibility and announcing results.',
          'Raffles, lotteries and prize draws are regulated in many places. Some need a permit, or are not allowed when people pay to enter. You must check and follow the laws that apply to you.',
          'You must have the right to use any personal data, photos, logos or other material you add, and you must inform participants as the law requires.',
          'Do not use the app for anything unlawful, deceptive or harmful, such as fake draws or collecting money under false pretences.',
        ],
      ],
    },
    {
      id: 'fairness',
      title: 'Random selection and results',
      body: [
        'Winners are selected with your browser’s cryptographically secure random number generator (Web Crypto API). The winner is decided before the animation plays, and every draw is recorded in Raffle History.',
        `The app is a tool. ${Op} does not run, supervise or guarantee your raffle, and is not responsible for any dispute about a draw, a result or a prize.`,
      ],
    },
    {
      id: 'data',
      title: 'Your data and backups',
      body: [
        'Your data is stored only in your browser. It can be lost if you clear your browser data, change device or browser, or if storage fails. Export backups regularly (Settings → Backup & restore).',
        `${Op} cannot access, restore or recover your data.`,
      ],
    },
    {
      id: 'pin',
      title: 'Admin PIN',
      body: ['The optional admin PIN only helps prevent accidental changes on a shared screen. It is not a security system and does not protect your data from someone with access to your device.'],
    },
    {
      id: 'acceptable-use',
      title: 'Acceptable use',
      body: [
        [
          'Do not try to disrupt, overload, probe or break the website or its hosting.',
          'Do not use the app to store or display unlawful, hateful or infringing content.',
          'Do not present the app or its results as something they are not.',
        ],
      ],
    },
    {
      id: 'ip',
      title: 'Content and intellectual property',
      body: [`You keep all rights to the content you add. The app’s design and code belong to ${op}${LEGAL.operator ? '' : ' or its authors'}, except third-party open-source software used under its own licences.`],
    },
    {
      id: 'warranty',
      title: 'No warranty',
      body: ['The app is provided “as is” and “as available”, free of charge, without warranties of any kind, express or implied, including that it will be error-free, uninterrupted, or fit for a particular purpose.'],
    },
    {
      id: 'liability',
      title: 'Limitation of liability',
      body: [`To the fullest extent the law allows, ${op} is not liable for any loss or damage arising from your use of the app, including lost data, lost profits, disputes about raffle results or prizes, or failure to follow raffle laws. Nothing in these terms limits liability that cannot be limited by law.`],
    },
    {
      id: 'changes',
      title: 'Changes to these terms',
      body: ['These terms may be updated. The “Last updated” date above shows the latest version. Continuing to use the app after a change means you accept the updated terms.'],
    },
    ...(LEGAL.governingLaw
      ? [{ id: 'law', title: 'Governing law', body: [`These terms are governed by the laws of ${LEGAL.governingLaw}.`] }]
      : []),
  ]
  return (
    <LegalPage
      title="Terms of Use"
      icon={ScrollText}
      intro={
        <>
          Please read these terms before using Raffle Roulette. How data is handled is explained in the{' '}
          <Link to="/privacy" className="text-primary underline">
            Privacy Policy
          </Link>
          .
        </>
      }
      sections={sections}
      other={{ to: '/privacy', label: 'Read the Privacy Policy' }}
    />
  )
}
