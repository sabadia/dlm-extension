import { render } from 'preact';
import '../../src/ui/theme.css';
import './page.css';
import { browser } from 'wxt/browser';
import { sendMessage } from '../../src/lib/bus/bus';
import { t } from '../../src/lib/i18n';
import type { PageLink } from '../../src/lib/links/filter';
import { App } from './App';

const root = document.getElementById('app');
const query = new URLSearchParams(location.search);
const tabId = Number(query.get('tab'));
/** A page a plugin looks up, instead of the links of an open tab. */
const page = query.get('page') ?? '';
const found = page ? await sendMessage(browser.runtime, 'links.page', { url: page }) : undefined;

const links: PageLink[] = found
  ? found.files.map((file) => ({ url: file.url, text: file.name, kind: 'link' as const }))
  : Number.isInteger(tabId) && tabId > 0
    ? await browser.tabs
        .sendMessage(tabId, { type: 'links.collect' })
        .then((value) => (Array.isArray(value) ? (value as PageLink[]) : []))
        .catch(() => [])
    : [];

if (root) {
  render(
    <App
      links={links}
      // The files of a page start unticked, as in the app: the choice is the person's.
      startEmpty={page !== ''}
      notice={
        found?.error ??
        (found?.sent
          ? found.sent.failed > 0
            ? t('links.sentSome', { ok: found.sent.ok, failed: found.sent.failed })
            : t('links.sent', { ok: found.sent.ok })
          : undefined)
      }
      onSend={(urls) =>
        page
          ? sendMessage(browser.runtime, 'links.pageSend', { url: page, picked: urls })
          : sendMessage(browser.runtime, 'links.send', { urls })
      }
      onProbe={(urls) => sendMessage(browser.runtime, 'media.probe', { urls })}
    />,
    root,
  );
}
