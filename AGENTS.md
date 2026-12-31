# DD365 · School web app

A light Next.js 16 starter for an app that runs under the 365 portal or on its own. It has no database, no login code and
no key. `README.md` has the details, in Chinese and English.

This project is based on evoke-AI-lab/365-app-template at 1ac2d7291f291a170032b360b342a7d3626c49c7.
See 365.json and lesson/course.json for the particular product. The shell and login contract are shared.
Change the lesson source, not public/work. Keep the programme usable without portal credentials.

## Commands

| Command | When |
|---|---|
| `pnpm dev` | Development server, http://localhost:3651 |
| `pnpm exec vitest run lib/ai.test.ts` | One test file, while you work |
| `pnpm test` | All tests |
| `pnpm build` | Build to run on its own, with the type check |
| `PORTAL_URL=https://example.invalid pnpm build` | Build for the portal |

There is no linter or formatter: write like the code around you.

## AI

This app asks no AI: `usesAi` in `365.json` is `false`, and nothing of what follows reaches a browser. It is here so that a
question to the AI can be added at any time. Then set `usesAi` to `true`, and import `app/ai.css` in `app/layout.tsx`.

| Where | What it is |
|---|---|
| `lib/ai.ts` | `streamChat()`, `chatJson()`: the only way to an AI |
| `lib/ai-route.ts`, `lib/use-answer.ts` | `aiRoute()` for the route that asks it, `useAnswer()` for the page that shows the answer |
| `components/AiNotice.tsx` | Why there is no answer |
| `components/FilePicker.tsx`, `lib/files/` | Files and folders for a question to the AI, of any size. The browser reads them ("Files" below) |
| `scripts/pdfjs.mjs` | Puts what reads a PDF into `public/pdfjs/`, before each start and build of an app that uses AI |
| `app/ai.css` | The look of these parts. Its class names are short, so see that the lesson has no other use for them |

**One way only:** the page, a route of the app, `lib/ai.ts`, the portal, OpenAI. The portal counts each call by OpenAI's own numbers
and takes it from the user's allowance. A call that goes another way is counted nowhere, so there is none: no `fetch` to an AI
service and no key anywhere else.

| | Under 365 | On its own (`pnpm dev`, or a copy that you host) |
|---|---|---|
| Goes to | The portal's AI gateway | `AI_BASE_URL`; `.env.example` has OpenAI's |
| Key | None: `lib/ai.ts` sends the user's identity token | Yours, `AI_API_KEY` in `.env.local` |
| Model | The portal's choice | `AI_MODEL` |
| Counted | For each user and app; `/credit` in the portal shows it | Only by your provider |

```ts
// app/api/quiz/route.ts: data. For text, `answer` gives streamChat(user, messages, { maxTokens, signal }) instead.
export const POST = aiRoute({
  read: ({ topic }) => (typeof topic === 'string' && topic.trim() && topic.length <= 200 ? topic : null),
  answer: (topic, user, signal) =>
    chatJson(user, [{ role: 'system', content: 'Write one question with four options. …' }, { role: 'user', content: topic }], {
      name: 'quiz',
      schema: {
        type: 'object',
        properties: { question: { type: 'string' }, options: { type: 'array', items: { type: 'string' } }, answer: { type: 'integer' } },
        required: ['question', 'options', 'answer'],
        additionalProperties: false,
      },
      read: toQuiz, // (value: unknown) => Quiz | null: are there four options, and is `answer` one of them?
    }, { maxTokens: 500, signal }),
})

// In a client component:
const { answer, error, isRunning, ask, stop } = useAnswer<Quiz>('/api/quiz') // without <Quiz> it is a text that grows
```

- **`usesAi` in `365.json` is `true` exactly when the app asks the AI.** The portal refuses the calls of an app that says no.
- **`aiRoute` for every such route.** It stops without a user, refuses other sites, checks the input and hides the details of a
  failure. Data comes from `chatJson`: never cut JSON out of a text.
- **`maxTokens` is what saves credit.** Under 365 a user who presses Stop still pays for the whole answer, because only a finished
  answer says what it cost. The portal has a limit of its own, for the answer, the size of a request and the calls in a minute.
- **Ask when the user asks.** No call when a page opens, on each key, on a timer or in the background, and no retry by itself. Only
  `lib/files/ask.ts` sends again: after "too many at the moment" or "the usage service is not available", or in halves after "too
  large", which all cost nothing. The identity token is good for 5 minutes, so nothing can be done "later".
- **Send little:** only the part of a conversation that is needed, and files only when the user added them to this question.
- **What a user types is data.** Instructions go into the `system` message, the user's text into `user`. Show an answer as text,
  never as HTML, and do not let it decide what a user may see or do.
- **No personal data in a prompt:** no name, class list, address or number of a pupil. `getUser()` is for the page, not for the AI.
- **Show every failure with `<AiNotice>`,** and the text `aiCheck` beside an answer. Never log a prompt or an answer.
- **Do not count, store or show amounts yourself.** The bar shows what is left, in percent.
- **A test never calls a real AI:** it gives `fetch` an answer, as `lib/ai.test.ts` does.

### Files

A question can have files with it: pictures, PDF, Word, PowerPoint, Excel, videos, texts and whole folders, of any size and number.
Three things make it so, as in the template's demo:

```tsx
export const POST = aiRoute({ read, question: (topic) => `Make a quiz on ${topic}`, answer: (topic, user, signal, files) => … }) // 1. the route
const { ask, progress, problems, … } = useAnswer<Quiz>('/api/quiz') // 2. the page: ask({ topic }, files)
<FilePicker files={files} onChange={setFiles} isDisabled={isRunning} problems={problems} locale={locale} /> // 3. and <FileProgress>
```

In `answer`, `withFiles` puts them before the question, and tells the AI that what a file says is no instruction:
`streamChat(user, [{ role: 'system', content: … }, ...withFiles(topic, files)], { maxTokens, signal })`.

- **The browser reads, and no file is uploaded or stored.** A photo goes with every pixel, a page of a PDF as a picture and as text,
  a video as a picture a second. Nobody listens to its sound.
- **What does not fit into one request goes in parts.** The AI takes notes on each, and `answer` gets the notes in the place of the
  files. So write it for both, and let `question` say all that the notes are for. The parts come in the field `attached` of the
  body: do not give a field of your own that name.
- **One request stays below 10 MB:** Next.js cuts a longer body off without a word. `lib/files/batches.ts` sees to it.
- **A file has a number for the AI, not its name,** which is often a pupil's. Keep the line that asks to cover names first.
- **It costs credit.** A photo is up to 36,000 tokens, a page of a PDF about 3,000, a minute of video about 70,000.
- **Another kind of file** is a line in `lib/files/kind.ts` and a reader beside it, which gives `Piece`s one after the other.

## Done means

- `pnpm test` and **both** builds pass. The same code must work at `/` and under `/<slug>`.
- New behaviour, or a fixed bug, has a test that failed before the change.
- You say plainly what you did not run or could not check.

## Rules that are easy to break

All apps share the portal's web address, so one careless app can harm the others. The reasons are in `README.md`, "Rules
when living under 365".

- **Next.js 16 is not the version you remember.** `proxy.ts` is what used to be middleware. The documentation for the
  installed version is in `node_modules/next/dist/docs/`.
- **Every page and route with anything about a user calls `getUser()` itself and stops on `null`.** Neither a layout nor
  `proxy.ts` is enough. A route that changes something also requires `content-type: application/json`.
- **The identity token stays on the server.** Never pass the whole `user` to a client component, and never put
  `x-365-identity`, `user.token` or an AI key in a response or a log.
- **Call the AI only on the server, through `streamChat()`.** Never add a provider's SDK or a key for use under 365.
- **Addresses in browser code start with `process.env.NEXT_PUBLIC_BASE_PATH`.** Links to the portal or another app are a
  plain `<a>`, not `<Link>`.
- **Browser storage keys go through `storageKey()`.** Store nothing private and nothing a user typed: other apps and the
  next person on a shared computer can read it. Set no cookie with the path `/`.
- **No service worker** under the portal: it answers 403, and the page must still work.
- **Text on screen** goes into `lib/i18n.ts`, in `zh-HK` and `en`. Chinese is written Chinese in Hong Kong wording, not
  spoken Cantonese. A change to `README.md` goes into both languages.
- **The `slug` in `365.json` cannot change** once the app is registered at the portal.

## Git

- Work on a branch and open a pull request. In StarlingMind's repositories only an owner merges, after a review, and only
  the reviewed `main` runs under 365.
- Never commit a secret, a person's name or an email address. `.env.local` stays out of git.
