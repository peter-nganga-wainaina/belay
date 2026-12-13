// Draws the approval page (see ApprovalFlow for what it does). Built by
// scripts/connector/build-page.mjs with Belay's Supabase URL and public key filled in.

import { createClient } from '@supabase/supabase-js';

import { SupabaseAuthService } from '@/auth/SupabaseAuthService';

import { type ClaudeAccess } from '../../ClaudeConnection';
import { SupabaseClaudeConnection } from '../../SupabaseClaudeConnection';
import { ApprovalFlow, type ApprovalScreen } from '../ApprovalFlow';
import { SupabaseApprovalRequests } from '../SupabaseApprovalRequests';

declare const SUPABASE_URL: string;
declare const SUPABASE_PUBLISHABLE_KEY: string;

const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  // Signed in only while the page is open: other pages on the same site could read a saved session.
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const flow = new ApprovalFlow(new URLSearchParams(window.location.search).get('authorization_id'), {
  auth: new SupabaseAuthService(client),
  connection: new SupabaseClaudeConnection(client),
  requests: new SupabaseApprovalRequests(client),
});
const page = document.getElementById('page')!;
/** Kept so a wrong password doesn't mean typing the email again. */
let typedEmail = '';

type Child = Node | string;

/** Text always goes in as text, so an app's name can't put HTML on the page. */
function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  properties: Partial<HTMLElementTagNameMap[Tag]> = {},
  ...children: Child[]
): HTMLElementTagNameMap[Tag] {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

function heading(title: string, words: string): Child[] {
  return [
    element('img', { className: 'icon', src: './icon.png', alt: '' }),
    element('h1', {}, title),
    element('p', { className: 'muted' }, words),
  ];
}

const errorLine = (error: string | null): Child[] =>
  error ? [element('p', { className: 'error' }, error)] : [];

/** Runs one step with the buttons off, then shows where it led. */
async function step(run: () => Promise<void>) {
  for (const control of page.querySelectorAll('button')) control.disabled = true;
  await run();
  show(flow.screen);
}

function show(screen: ApprovalScreen) {
  switch (screen.kind) {
    case 'signIn':
      return page.replaceChildren(...signInScreen(screen.error));
    case 'choose':
      return page.replaceChildren(...chooseScreen(screen));
    case 'leaving':
      page.replaceChildren(...heading('All set', 'Taking you back…'));
      return window.location.assign(screen.url);
    case 'problem':
      return page.replaceChildren(...heading("Couldn't connect", screen.message));
  }
}

function signInScreen(error: string | null): Child[] {
  const email = element('input', {
    type: 'email',
    name: 'email',
    autocomplete: 'username',
    value: typedEmail,
    required: true,
  });
  const password = element('input', {
    type: 'password',
    name: 'password',
    autocomplete: 'current-password',
    required: true,
  });
  const form = element(
    'form',
    {},
    element('label', { className: 'field' }, 'Email', email),
    element('label', { className: 'field' }, 'Password', password),
    ...errorLine(error),
    element('button', { type: 'submit' }, 'Sign in'),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    typedEmail = email.value;
    void step(() => flow.signIn(email.value, password.value));
  });
  return [
    ...heading('Connect Claude to Belay', 'Sign in with your Belay account to continue.'),
    form,
    element(
      'p',
      { className: 'muted' },
      element('br'),
      'Forgot your password, or new here? Use the Belay app, then come back to Claude.',
    ),
  ];
}

const CHOICES: { access: ClaudeAccess; title: string; words: string }[] = [
  {
    access: 'readOnly',
    title: 'Read-only',
    words: 'Claude can see what you see, but changes nothing.',
  },
  {
    access: 'full',
    title: 'Full access',
    words:
      'Claude can also tick things off, add and edit for you. It can never delete, nudge your partner or change settings.',
  },
];

function chooseScreen(screen: Extract<ApprovalScreen, { kind: 'choose' }>): Child[] {
  const options = CHOICES.map(({ access, title, words }) => {
    const input = element('input', {
      type: 'radio',
      name: 'access',
      value: access,
      checked: access === 'readOnly',
    });
    const label = element(
      'label',
      { className: 'choice' },
      input,
      element('div', {}, element('b', {}, title), element('span', { className: 'muted' }, words)),
    );
    return { access, input, label };
  });
  const allow = element('button', { type: 'button' }, 'Allow');
  allow.addEventListener('click', () => {
    const chosen = options.find((option) => option.input.checked)!;
    void step(() => flow.allow(chosen.access));
  });
  const deny = element('button', { type: 'button', className: 'quiet' }, 'Don’t allow');
  deny.addEventListener('click', () => void step(() => flow.deny()));
  return [
    ...heading(
      `${screen.appName} wants to use your Belay`,
      `Signed in as ${screen.email}. You'll go back to ${screen.returnsTo}.`,
    ),
    element(
      'p',
      {},
      'It will see your goals, habits and to-dos, private ones included, and whatever your partner shares with you.',
    ),
    element(
      'fieldset',
      {},
      element('legend', {}, 'What can it do?'),
      ...options.map((option) => option.label),
    ),
    ...errorLine(screen.error),
    element('div', { className: 'buttons' }, allow, deny),
    element(
      'p',
      { className: 'muted' },
      'Change this or disconnect any time in Belay: Settings › Claude.',
    ),
  ];
}

// Inside another site's frame, a click here could be tricked out of the user; show nothing.
if (window.top === window.self) show(flow.screen);
