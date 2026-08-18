export interface DigestConfig {
  channels: string[];
  question: string;
}

// Read fresh on every call so editing .env takes effect on the next /digest
// without needing a restart, at essentially zero cost.
export function loadDigestConfig(): DigestConfig {
  const channels = (process.env.DIGEST_CHANNELS ?? '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);

  if (channels.length === 0) {
    throw new Error('DIGEST_CHANNELS must be a non-empty comma-separated list in .env.');
  }

  const question = (process.env.DIGEST_QUESTION ?? '').trim();
  if (!question) {
    throw new Error('DIGEST_QUESTION must be set in .env.');
  }

  return { channels, question };
}
