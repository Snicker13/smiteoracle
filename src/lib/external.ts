// Outbound links only. SmiteSource's content stays on SmiteSource; its terms do not allow copying it.
const SMITESOURCE_SLUG: Record<string, string> = { 'hua-mulan': 'mulan', 'princess-bari': 'bari' };

export const smitesourceUrl = (godId: string) => `https://smitesource.com/god/${SMITESOURCE_SLUG[godId] ?? godId}`;
