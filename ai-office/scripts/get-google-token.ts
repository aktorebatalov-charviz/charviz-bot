// Одноразовый скрипт — запускать локально на своём компьютере, НЕ на сервере.
// Получает Google OAuth2 refresh_token для Google Calendar API.
//
// Как использовать:
//   1. Создай OAuth 2.0 credentials в Google Cloud Console (тип: Desktop app)
//   2. Скопируй client_id и client_secret в .env.local
//   3. npx ts-node scripts/get-google-token.ts
//   4. Скопируй полученный refresh_token в .env

import * as readline from 'readline';
import { google } from 'googleapis';

const CLIENT_ID     = process.env.GOOGLE_CALENDAR_CLIENT_ID ?? '';
const CLIENT_SECRET = process.env.GOOGLE_CALENDAR_CLIENT_SECRET ?? '';
const REDIRECT_URI  = 'urn:ietf:wg:oauth:2.0:oob'; // копируй-вставь поток

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('Добавь GOOGLE_CALENDAR_CLIENT_ID и GOOGLE_CALENDAR_CLIENT_SECRET в .env.local');
  process.exit(1);
}

const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

const authUrl = oAuth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: ['https://www.googleapis.com/auth/calendar.events'],
  prompt: 'consent',
});

console.log('\n1. Открой эту ссылку в браузере:');
console.log('\n' + authUrl + '\n');
console.log('2. Войди в аккаунт Google и разреши доступ');
console.log('3. Скопируй код с экрана и вставь ниже\n');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question('Введи код: ', async (code) => {
  rl.close();
  try {
    const { tokens } = await oAuth2Client.getToken(code.trim());
    console.log('\n✅ Готово! Добавь это в .env:');
    console.log(`GOOGLE_CALENDAR_REFRESH_TOKEN=${tokens.refresh_token}`);
  } catch (err) {
    console.error('Ошибка:', err);
  }
});
