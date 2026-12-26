<img src="build/icon.png" width="112" alt="">

# ChatRoost

WhatsApp, Messenger and your other chat services in one desktop window.
Built with Electron and TypeScript. The interface is in English and Serbian.

![Adding a service in ChatRoost](docs/screenshot.png)

## Features

- WhatsApp and Messenger out of the box, ten more services to pick from, or any web address you type in
- Every service has its own isolated session, so you can add the same one twice for two accounts
- Unread counts on each service, and on the Dock icon on macOS
- Native notifications that open the service they came from
- Per-service mute, rename, reorder and remove (right-click the icon)
- Follows the system language, or pick one under View → Language
- Shortcuts: `Cmd+1`–`9` switch service, `Cmd+N` add, `Cmd+R` reload (`Ctrl` on Windows)

On macOS, closing the window keeps ChatRoost running so messages still arrive; on Windows it quits the app.
Screen sharing in calls is not supported.

## Install

On a Mac with [Homebrew](https://brew.sh):

```sh
brew install --cask dexterns88/tap/chatroost
```

Or download the file for your computer from the [latest release](https://github.com/dexterns88/ChatRoost/releases/latest):

| Computer | File |
| --- | --- |
| Mac with Apple silicon (M1 or newer) | `ChatRoost-…-mac-arm64.dmg` |
| Mac with Intel | `ChatRoost-…-mac-x64.dmg` |
| Windows 10 or 11 | `ChatRoost-…-windows-x64-setup.exe` |

The builds are not signed with a paid developer certificate, so the system warns you the first time:

- **macOS:** open ChatRoost once and close the warning. Then go to System Settings → Privacy & Security and click **Open Anyway**.
- **Windows:** in the SmartScreen window click **More info**, then **Run anyway**.

If you would rather not do that, build it yourself as described below.

## Build and run

Needs Node 24.

```sh
npm install
npm run package   # runnable app inside release/
npm run dist      # installer (.dmg or .exe) inside release/
```

For development:

```sh
npm start
npm test
```

macOS shows notifications only from the packaged app, not from `npm start`.

## Privacy

ChatRoost loads each service's official web app directly. It has no server and collects nothing.
Your service list and logins stay on your computer, in `~/Library/Application Support/ChatRoost/`
on macOS and `%APPDATA%\ChatRoost\` on Windows.
As with any browser profile, someone who can read that folder could use your logged-in sessions.

## Adding a service to the list

Add its name, address, color and optional 24×24 SVG path to [`src/main/catalog.json`](src/main/catalog.json).

## Disclaimer

ChatRoost is an independent project. It is not affiliated with, endorsed by or sponsored by Meta, WhatsApp
or any other service it can open. Names and logos belong to their owners. Service icons come from
[Simple Icons](https://simpleicons.org).

## License

[MIT](LICENSE)
