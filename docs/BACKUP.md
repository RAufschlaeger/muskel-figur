# Backup on your OpenClaw server

> **Optional.** You only need this with your own OpenClaw server. The app works just as well without backups.

If you want, the app backs up everything it stores: workouts, intake, weight, watch data, posture, photos, imported data and chat. Tokens and passwords are left out. It uses the same address and token as the chat. The server needs a small extension for this, once.

## Set up

1. Download `muskel-figur-backup.zip` from the **Releases** or take the folder `openclaw-backup`. Read `index.js`, it has fewer than 100 lines.
2. Install it on the computer with OpenClaw:

```sh
unzip muskel-figur-backup.zip -d muskel-figur-backup
openclaw plugins install ./muskel-figur-backup --force --accept-capabilities
openclaw gateway restart
```

`--force` confirms that you trust the source, `--accept-capabilities` the rights of the extension. If you use `plugins.allow`, add `muskel-figur-backup` there.

3. In the app: the lock at the top right, **Backup on your server**, turn it on. A password is optional. If you forget it, the backups are lost.

## When it backs up

Shortly after you leave the app and twice a day, whenever the server can be reached. If nothing has changed, nothing is sent. If it fails for 3 days, the app shows a warning.

It keeps the last 30 days and the last version of each month, in the folder `~/.openclaw/muskel-figur-backup`. Photos that you delete in the app disappear there too.

## New phone

Install the app, turn on the chat, connect the agent, turn on the backup. If there is a backup on the server already, the app does not overwrite it but asks. Tap the version you want, then **Replace**. You can undo this once.

The backup is on **one** computer. If that fails while the phone is lost too, everything is gone. Include the folder in the backup of the computer.

## Limits

Tested with OpenClaw 2026.12.22. The interface for extensions counts as experimental there. Whoever has the gateway token can fetch and delete the backups.
