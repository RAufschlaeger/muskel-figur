# Connect an OpenClaw agent

> **Optional.** The chat is off at first. Everything else works the same without it, and nothing goes to an AI. Turn it on and off in the app: the lock at the top right, **Chat with your AI**. Off means: the page is gone, and your agent hears nothing more. Your access stays stored until you delete it in the chat.

The app talks to your agent through the OpenAI-compatible interface of the OpenClaw gateway. [Tailscale](https://tailscale.com) protects the way there: only your own devices can then reach the gateway.

> **Important:** The gateway token gives full access to your gateway. Do not write it into any chat or issue, and never open the gateway to the internet (no port forwarding, no Tailscale Funnel). If OpenClaw runs on a computer of your employer, find out first whether you may use Tailscale there.

## 1. Turn on the interface

On the computer with OpenClaw:

```sh
openclaw config set gateway.http.endpoints.chatCompletions.enabled true
openclaw config get gateway.port      # usually 18789
openclaw gateway restart
```

After that `~/.openclaw/openclaw.json` should say:

```json5
{
  gateway: {
    bind: "loopback",
    auth: { mode: "token", token: "…" },
    http: { endpoints: { chatCompletions: { enabled: true } } }
  }
}
```

Would you rather have your agent do it? In the app, **Chat, My OpenClaw agent** has a message ready to copy.

## 2. Make it reachable through Tailscale

1. Install Tailscale on the computer and on the phone and sign in to both with **the same account**.
2. Look at what is running already, and give OpenClaw **a port of its own**. Otherwise it may replace another service:

```sh
tailscale serve status
tailscale serve --bg --https=8443 http://127.0.0.1:18789
```

Replace `18789` with your port from step 1. Your address is now `https://<computer>.<network>.ts.net:8443`. `tailscale serve status` shows the name.

3. Check it on the computer. Without a token the answer has to be `401`:

```sh
curl -s -o /dev/null -w "%{http_code}\n" https://<computer>.<network>.ts.net:8443/v1/models
```

## 3. Enter it in the app

1. Turn on Tailscale on the phone. A key appears at the top.
2. Tap the lock at the top right, turn on **Chat with your AI** and open **Chat, My OpenClaw agent**.
3. **Address:** the address with `:8443`.
4. **Gateway token:** the value of `gateway.auth.token` from `~/.openclaw/openclaw.json`. Best transfer it with a password manager.
5. Choose what the chat gets from the app.
6. Tap **Save and check**. After that your agents are listed under **Agent**, for example `openclaw/main` or `openclaw/health`. Tap one of them. With several agents this is required.

### An agent of its own for health

With an agent of its own, health data stays apart from your other conversations. On the computer with OpenClaw:

```sh
openclaw agents add health
```

The assistant asks for workspace and model. With a local model, for example through Ollama, the data does not leave your computer. In the app the agent is then called `openclaw/health`.

## 4. What the agent hears

- Your questions carry the data you chose in step 5.
- If **Share entries automatically** is on, the app sends the current state after new entries. The agent is asked to put it into `muskel-figur.md` in its workspace. So it knows about it outside the app too.
- With the same switch it gets the summary as text and the picture with the muscles used after every workout.
- Under **Fitness, Photos** you can have it assess posture and progress photos. It gets the photos of the day and those from last time to compare. If it cannot be reached, the request waits, and the app tries every 3 minutes while it is open.
- It only sees other photos if you send them. For this it needs a model that understands pictures. With Ollama, `ollama show <model>` then says "vision".

## 5. Pictures both ways

**Photos to the agent.** If the model can see pictures, OpenClaw has to know it too. If the model is entered in the configuration by hand, `"image"` belongs to its input. Otherwise OpenClaw drops the photo without a message, and the agent only sees the word for it. `0` is the position of the model in the list:

```sh
openclaw config get models.providers.ollama.models
openclaw config set 'models.providers.ollama.models[0].input' '["text","image"]' --strict-json
```

`agents.defaults.imageModel` does not help here (checked with OpenClaw 2026.12.22).

**Pictures from the agent.** The interface only carries text, attachments get lost. So the app asks the agent for one of these:

- **Drawings** as SVG right in the answer.
- **Picture files** with their full path: `![Title](/full/path/picture.png)`. The app fetches them with your token from the same gateway. It only hands out files from allowed folders, above all the workspace. Possible are PNG, JPG, WebP, GIF, SVG and HTML files with an SVG drawing.

The app does not open addresses on the internet by itself, and no script runs in pictures.

## The names in the blocks

The blocks below are a protocol between the app and the agent. Their names are German in both languages of the app. The app tells the agent about them with every question, so you do not have to set up anything.

## 6. Logging by chat

Write for example "3 sets of 10 rows with 40 kg", "I weigh 72.4 kg" or "took zinc". The app reads simple sentences itself. For everything else your agent can add a proposal, as a block with `eintrag` and JSON:

````
```eintrag
{"art":"training","tag":"2026-12-28","uebung":"Rudern","saetze":[{"wdh":10,"kg":40}]}
```
````

It is only logged when you tap **Log**. Possible are only sets of known exercises, a weight, and a tick for remedies that are in the plan already. The agent cannot change amounts or medicines this way.

### New exercises

Tell your agent for example "Add wall sit as a new exercise, with a guide". It answers with one block per exercise:

````
```uebung
{"name":"Wall sit","gruppe":"Beine","zaehlt":"sekunden","je_seite":false,"muskeln":["quads","gesaess"],"hinweis":"Back against the wall","schritte":["Back against the wall, feet two steps in front of it.","Slide down until your thighs are level.","Hold, then slowly come up."],"achte":"Your knees stay above your feet.","aehnlich":"Squats"}
```
````

- `gruppe` (group): `Brust`, `Schultern`, `Rücken`, `Arme`, `Beine`, `Gesäß`, `Rumpf`, `Hand` or `Mobility`
- `zaehlt` (what counts): `wdh_kg` (reps and kg), `wdh` (reps), `sekunden` (seconds), `sekunden_kg` (seconds and kg) or `minuten` (minutes)
- `je_seite`: per side
- `muskeln` (muscles): ids from `data.part.js`, the main one first. This also brings the exercise into the suggestions of the day
- `hinweis`, `schritte`, `achte`: a short note, the steps, and what to keep in mind
- `aehnlich` (similar): an exercise of the app whose drawing fits. Without it the guide is words only

It only gets into the app when you tap **Add**. After that it is under **Exercises**, where you can change or delete it. The app does not read a list that the agent writes into a file of its own.

### Talking instead of typing

If the text field is empty, there is a microphone on the right. Tap it and speak, the text is then sent right away. The square cancels, and what was understood stays in the field. The phone reads answers to spoken questions aloud, which you can turn off with the speaker at the top.

## 7. Workout suggestion from the agent

If **Workouts and history** is shared, the app asks your agent for a suggestion for today once on days without a workout, and again when you change the length or the muscles or tap **Another suggestion**. Until it answers, the suggestion of the app is shown. You can turn this off below the suggestion on the page **Exercises**.

It gets the list of exercises, the last workouts and how long the muscles have rested, and answers like this:

````
```plan
{"kurz":"Mostly legs and back today.","uebungen":[{"id":"kniebeugen","saetze":4,"grund":"4 days of rest"}]}
```
````

`kurz` is the summary, `saetze` the number of sets, `grund` the reason. The app only takes exercises it knows, at most one heavy lift, at most two for hand and forearm and at most 4 sets per exercise, and adjusts the length. It works out weights and reps itself from your last sets. If the answer does not fit, the suggestion of the app stays.

## 8. Wins from the agent

The app recognizes new records, weekly goals and round numbers itself. Your agent may suggest something in addition, in the chat or when it gets the state after new entries:

````
```feier
{"titel":"Four weeks in","text":"You have been training regularly for four weeks."}
```
````

With `"art":"anstoss"` this becomes a small nudge without confetti. If the app is open, it shows it, otherwise a notification comes (from 8:00 to 22:00, at most one a day). The app does not show links or praise for weight, food or tablets. You can turn this off under **History > Wins**.

For this to work without the chat as well, **Share entries automatically** has to be on. The state is sent when you open the app or log something.

## If something does not work

| Message | Cause |
|---|---|
| Address not found | Tailscale is off on the phone, or it is another account |
| The service cannot be reached | The gateway is not running, or step 2 is missing |
| The key was rejected (401) | Token copied wrong, paste it without quotes and spaces |
| Not found (404) | Interface still off, or the address points to another service |
| Multiple agents are configured (400) | Choose an agent in the app |
| "Here is the picture", but there is none | The agent attached it. Write: "Draw it as SVG right in the answer" |
| Picture not found (404) | The file is not in the workspace, or the path is wrong |
| Agent sees no photo | See section 5 |
| Cannot be reached right now | Usually Tailscale is off on the phone. The key in the status bar is then missing |
| No answer for a long time | A local model loads the first time. The app waits up to 10 minutes |

**Did the token end up somewhere it does not belong?** Replace it and enter the new one in the app:

```sh
openclaw config set gateway.auth.token "$(openssl rand -hex 24)"
openclaw gateway restart
```

## Without OpenClaw

**Chat, Another server** takes any server with an OpenAI-compatible interface, for example Ollama (`http://<ip>:11434`). Without https the app only allows addresses in your own network.
