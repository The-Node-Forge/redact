import type { DetectGroup } from './types.js';

export interface Pattern {
  name: string;
  group: DetectGroup | 'custom';
  // a named `secret` group limits the replacement to that part; `pre` / `post` are kept
  regex: RegExp;
  validate?: (match: string) => boolean;
}

const luhn = (match: string): boolean => {
  const digits = match.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
};

export const BUILT_IN_PATTERNS: Pattern[] = [
  {
    name: 'privateKey',
    group: 'secrets',
    regex:
      /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
  },
  {
    name: 'jwt',
    group: 'secrets',
    regex: /\beyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/g,
  },
  {
    name: 'urlCredentials',
    group: 'secrets',
    regex: /(?<pre>\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/]*:)(?<secret>[^\s@/]+)(?=@)/gi,
  },
  {
    name: 'queryParam',
    group: 'secrets',
    regex:
      /(?<pre>[?&](?:access_token|refresh_token|id_token|token|api_key|apikey|key|password|passwd|secret|client_secret|signature|sig|x-amz-signature|x-amz-credential|x-amz-security-token)=)(?<secret>[^&#\s]+)/gi,
  },
  {
    name: 'authHeader',
    group: 'secrets',
    regex: /\b(?<pre>(?:Bearer|Basic)\s+)(?<secret>[A-Za-z0-9._~+/-]{8,}=*)/gi,
  },
  { name: 'aws', group: 'secrets', regex: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  {
    name: 'github',
    group: 'secrets',
    regex: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})/g,
  },
  {
    name: 'stripe',
    group: 'secrets',
    regex: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{10,}/g,
  },
  { name: 'stripe', group: 'secrets', regex: /\bwhsec_[A-Za-z0-9+/=]{20,}/g },
  { name: 'slack', group: 'secrets', regex: /\bxox[abposr]-[A-Za-z0-9-]{10,}/g },
  { name: 'anthropic', group: 'secrets', regex: /\bsk-ant-[A-Za-z0-9_-]{20,}/g },
  {
    name: 'openai',
    group: 'secrets',
    regex: /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}/g,
  },
  {
    name: 'google',
    group: 'secrets',
    regex: /\bAIza[0-9A-Za-z_-]{35}(?![0-9A-Za-z_-])/g,
  },
  {
    name: 'card',
    group: 'cards',
    regex: /(?<![\d-])\d(?:[ -]?\d){12,18}(?![\d-])/g,
    validate: luhn,
  },
  {
    name: 'email',
    group: 'email',
    regex: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g,
  },
  { name: 'ssn', group: 'ssn', regex: /\b\d{3}-\d{2}-\d{4}\b/g },
  {
    name: 'ip',
    group: 'ip',
    regex: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
  },
];

export const DEFAULT_DETECT: DetectGroup[] = ['secrets', 'cards'];

export const toGlobal = (re: RegExp): RegExp =>
  re.flags.includes('g')
    ? new RegExp(re.source, re.flags)
    : new RegExp(re.source, `${re.flags}g`);
