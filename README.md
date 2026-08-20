# Archive News

Archive News is a small Manifest V3 Chrome extension that opens recognized
article URLs from selected technology, business, and mainstream publishers
through `https://archive.ph/`.

It starts with 33 publishers, including Financial Times, The Wall Street
Journal, The New York Times, The Economist, The Independent, Bloomberg, Wired,
Business Insider, MIT Technology Review, The Atlantic, and The Washington Post.
The options page lets you enable or disable any built-in publisher and add or
remove custom domains.

## Behavior

- Automatic routing is on by default.
- Only top-level navigations matching article-shaped URL patterns are
  redirected. Home pages, most section pages, and account pages are left alone.
- The toolbar popup can open any ordinary web page in archive.ph manually.
- Automatic routing can be paused globally or per publisher.
- Custom domains use a conservative article-path heuristic.
- archive.ph is the default; archive.is and archive.li can be selected when the
  preferred hostname is unavailable on the current network.

Archive availability varies by URL. The extension does not capture pages,
modify publisher content, collect browsing data, or include analytics or remote
code.

Use the extension only for material you are legally permitted to access. An
archive copy does not change the source's copyright, licence, or redistribution
terms.

## Permissions

- `declarativeNetRequestWithHostAccess` performs the selected redirects before
  publisher pages load.
- `host_permissions` is limited to the built-in publisher list.
- `optional_host_permissions` lets the options page request access to one
  custom domain at the moment the user adds it. Removing the custom publisher
  also removes that access.
- `storage` keeps the publisher list and toggles in the current Chrome profile.
- `activeTab` lets the popup open the current page in archive.ph when clicked.

## Install from GitHub

1. Download `archive-news-2.0.0.zip` from the
   [latest GitHub release](https://github.com/krystofmincev-ewise/archive-news-extension/releases/latest).
2. Unzip the download to a permanent local folder.
3. Open `chrome://extensions`.
4. Enable **Developer mode**.
5. Click **Load unpacked** and select the unzipped folder.

Chrome stores extension settings in the current Chrome profile. The extension
contains no subscription credentials, cookies, or account data; sign in to any
publisher separately through Chrome.

## Develop locally

```sh
git clone https://github.com/krystofmincev-ewise/archive-news-extension.git
cd archive-news-extension
npm test
```

Then load the cloned folder as an unpacked extension:

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select the cloned project folder.

## Verify

```sh
npm test
```

For a Chrome Web Store release, zip only these runtime files:

```text
manifest.json
background.js
config.js
popup.html
popup.css
popup.js
options.html
options.css
options.js
icons/
```

## Licence

The extension source is available under the [MIT License](LICENSE).
