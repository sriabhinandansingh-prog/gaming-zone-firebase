#!/usr/bin/env node
/**
 * Reads a Firebase web app config (the JSON served by
 * https://<project>.web.app/__/firebase/init.json) from stdin and writes the
 * VITE_* variables the client needs into .env.production.local
 */
const chunks = []
for await (const chunk of process.stdin) chunks.push(chunk)
const cfg = JSON.parse(Buffer.concat(chunks).toString('utf8'))
const need = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']
const missing = need.filter((k) => !cfg[k])
if (missing.length) {
  console.error('init.json is missing:', missing.join(', '))
  process.exit(1)
}
const lines = [
  `VITE_FIREBASE_API_KEY=${cfg.apiKey}`,
  `VITE_FIREBASE_AUTH_DOMAIN=${cfg.authDomain}`,
  `VITE_FIREBASE_PROJECT_ID=${cfg.projectId}`,
  `VITE_FIREBASE_STORAGE_BUCKET=${cfg.storageBucket}`,
  `VITE_FIREBASE_MESSAGING_SENDER_ID=${cfg.messagingSenderId}`,
  `VITE_FIREBASE_APP_ID=${cfg.appId}`,
  `VITE_FUNCTIONS_REGION=${process.env.VITE_FUNCTIONS_REGION || 'asia-south1'}`,
]
if (process.env.VITE_FIREBASE_APPCHECK_SITE_KEY) {
  lines.push(`VITE_FIREBASE_APPCHECK_SITE_KEY=${process.env.VITE_FIREBASE_APPCHECK_SITE_KEY}`)
}
const { writeFileSync } = await import('node:fs')
writeFileSync('.env.production.local', lines.join('\n') + '\n')
console.log('Wrote .env.production.local for project', cfg.projectId)
