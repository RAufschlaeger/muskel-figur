# Components, sources and trademarks of others

## In the app

No code of others, no library, no font, no pictures of others. Body figure, exercise drawings and icons were written for this project as paths and formulas. Large parts of the project were created with the help of an AI (Claude by Anthropic).

On 28 December 2026 the paths were compared with these collections: Lucide, Feather, Tabler, Material Design Icons, Heroicons, Bootstrap Icons, Phosphor, react-body-highlighter, react-native-body-highlighter, body-highlighter, react-muscle-highlighter and body-muscles. Only short, common shapes such as rounded corners were the same. This is a comparison, not legal advice. Paths drawn after that date were also written for this project, but are not part of that comparison.

## For building and testing

These tools are not in the repository. Whoever builds downloads them and accepts their terms.

| Tool | Purpose | License |
|---|---|---|
| Android SDK (platform 34, build-tools) | `android.jar`, `aapt2`, `d8`, `apksigner` | Android Software Development Kit License Agreement, parts under Apache 2.0 and BSD |
| JDK, for example Eclipse Temurin | compiling Java | GPL 2.0 with Classpath Exception |
| Python | building, developing | PSF License |
| cryptography | signing the APK | Apache 2.0 or BSD-3-Clause |
| Playwright | testing the pages | Apache 2.0 |
| actions/checkout, setup-java, setup-python, upload-artifact, download-artifact | GitHub workflow | MIT |

The connection to the watch uses the Google Play services that are already installed on phone and watch. Google's library for them is not included: `Wear.java` and `WearIn.java` are written for this project. Names and numbers of the calls are in the interfaces of the project [microG](https://github.com/microg/GmsCore) (Apache 2.0). No code was taken from it.

`stubs/java/lang/invoke/LambdaMetafactory.java` is an empty shell written for this project. It only helps the compiler and is not in the app.

## Facts in the notes

The notes about supplements are written in our own words: [docs/SOURCES.md](docs/SOURCES.md)

## Trademarks

Android, Google, Google Play, Wear OS and Health Connect belong to Google LLC, Samsung, Samsung Health and Galaxy Watch belong to Samsung, Tailscale belongs to Tailscale Inc. OpenClaw, Ollama, GitHub and other names belong to their owners. They are only mentioned here to say what the app works with. This project has taken no logos from them, is not affiliated with any of them and is not supported by any of them.
