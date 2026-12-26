<img src="build/icon.png" width="112" alt="">

# ChatRoost

WhatsApp, Messenger and your other chat services in one desktop window.
Built with Electron and TypeScript. The interface is in English and Serbian.

![Adding a service in ChatRoost](docs/screenshot.png)

## Features

- WhatsApp and Messenger out of the box, ten more services to pick from, or any web address you type in
- Every service has its own isolated session, so you can add the same one twice for two accounts
- Unread counts on each service and on the Dock icon
- Native notifications that open the service they came from
- Per-service mute, rename, reorder and remove (right-click the icon)
- Follows the system language, or pick one under View → Language
- Shortcuts: `Cmd+1`–`9` switch service, `Cmd+N` add, `Cmd+R` reload

Screen sharing in calls is not supported.

## Build and run

Developed and tested on macOS (Apple silicon) with Node 24. There are no prebuilt downloads yet.

```sh
npm install
npm run package   # creates ChatRoost.app inside release/
```

For development:

```sh
npm start
npm test
```

macOS shows notifications only from the packaged app, not from `npm start`.

## Privacy

ChatRoost loads each service's official web app directly. It has no server and collects nothing.
Your service list and logins stay on your computer, in `~/Library/Application Support/ChatRoost/`.
As with any browser profile, someone who can read that folder could use your logged-in sessions.

## Adding a service to the list

Add its name, address, color and optional 24×24 SVG path to [`src/main/catalog.json`](src/main/catalog.json).

## Disclaimer

ChatRoost is an independent project. It is not affiliated with, endorsed by or sponsored by Meta, WhatsApp
or any other service it can open. Names and logos belong to their owners. Service icons come from
[Simple Icons](https://simpleicons.org).

## License

[MIT](LICENSE)
