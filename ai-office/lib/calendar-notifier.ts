// Google Calendar integration для AI OFFICE
// Агент создаёт события в Google Calendar когда получает задачу с датой встречи.
// Claude Duet читает тот же Calendar → пуш на iPhone CEO.
//
// Настройка:
//   1. Google Cloud Console → APIs → Google Calendar API → Enable
//   2. Credentials → OAuth 2.0 → Desktop app → скачай client_secret.json
//   3. Получи refresh_token: npx ts-node scripts/get-google-token.ts
//   4. Добавь переменные ниже в .env

export type CalendarStatus = 'connected' | 'needs_credentials' | 'error';

export interface MeetingEvent {
  title: string;
  description?: string;
  startAt: Date;
  endAt?: Date;        // по умолчанию startAt + 1 час
  attendees?: string[]; // email-адреса
  source?: string;      // 'resti' | 'ceo_task' | etc.
}

export interface CreatedEvent {
  id: string;
  url: string;
  title: string;
  startAt: Date;
}

function isConfigured(): boolean {
  return !!(
    process.env.GOOGLE_CALENDAR_CLIENT_ID &&
    process.env.GOOGLE_CALENDAR_CLIENT_SECRET &&
    process.env.GOOGLE_CALENDAR_REFRESH_TOKEN
  );
}

export function getCalendarStatus(): CalendarStatus {
  if (!isConfigured()) return 'needs_credentials';
  return 'connected';
}

export async function createMeetingEvent(event: MeetingEvent): Promise<CreatedEvent> {
  if (!isConfigured()) {
    throw new Error(
      'NEEDS_CONNECTION: Google Calendar credentials not configured. ' +
      'Add GOOGLE_CALENDAR_CLIENT_ID, GOOGLE_CALENDAR_CLIENT_SECRET, ' +
      'GOOGLE_CALENDAR_REFRESH_TOKEN to .env'
    );
  }

  // Dynamic import — googleapis is an optional dep
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { google } = await import('googleapis').catch(() => {
    throw new Error('googleapis not installed. Run: npm install googleapis');
  });

  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CALENDAR_CLIENT_ID,
    process.env.GOOGLE_CALENDAR_CLIENT_SECRET,
  );

  auth.setCredentials({
    refresh_token: process.env.GOOGLE_CALENDAR_REFRESH_TOKEN,
  });

  const calendar = google.calendar({ version: 'v3', auth });
  const calendarId = process.env.GOOGLE_CALENDAR_ID ?? 'primary';

  const startAt = event.startAt;
  const endAt = event.endAt ?? new Date(startAt.getTime() + 60 * 60 * 1000);

  const description = [
    event.description ?? '',
    '',
    `📋 Создано AI OFFICE${event.source ? ` (${event.source})` : ''}`,
  ].join('\n').trim();

  const response = await calendar.events.insert({
    calendarId,
    requestBody: {
      summary: event.title,
      description,
      start: { dateTime: startAt.toISOString(), timeZone: process.env.CEO_TIMEZONE ?? 'Asia/Almaty' },
      end:   { dateTime: endAt.toISOString(),   timeZone: process.env.CEO_TIMEZONE ?? 'Asia/Almaty' },
      attendees: event.attendees?.map(email => ({ email })),
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 30 },
          { method: 'popup', minutes: 10 },
        ],
      },
    },
  });

  const created = response.data;
  return {
    id:      created.id ?? '',
    url:     created.htmlLink ?? '',
    title:   created.summary ?? event.title,
    startAt: new Date(created.start?.dateTime ?? startAt),
  };
}

// Удобная обёртка для агентов: принимает строку даты
export async function scheduleAgentMeeting(opts: {
  title: string;
  dateStr: string;    // ISO-строка или '2026-12-15 10:00'
  description?: string;
  source?: string;
}): Promise<CreatedEvent | { error: string }> {
  try {
    const startAt = new Date(opts.dateStr);
    if (isNaN(startAt.getTime())) {
      return { error: `Не удалось разобрать дату: ${opts.dateStr}` };
    }
    return await createMeetingEvent({
      title: opts.title,
      description: opts.description,
      startAt,
      source: opts.source ?? 'ai-office',
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}
