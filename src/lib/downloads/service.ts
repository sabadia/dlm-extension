import { DlmClient } from '../api/client';
import type { WhoAmI } from '../api/client';
import type { ConnectionService } from '../connection/service';
import { t } from '../i18n';
import type { Logger } from '../log/log';
import type { SecretStore } from '../settings/store';

export interface DownloadsDeps {
  secrets: Pick<SecretStore, 'get'>;
  connection: Pick<ConnectionService, 'get'>;
  log: Logger;
  /** Asks the daemon who the token is. Tests pass a fake. */
  whoami?: (baseUrl: string, token: string) => Promise<Pick<WhoAmI, 'scope'>>;
}

/**
 * The one thing the extension still asks of the downloads: a check that the whole way to DLM works, from the
 * browser to a token the daemon accepts and that may hand downloads over.
 *
 * It does not download anything. An earlier version made DLM download its own health report, but the daemon refuses an
 * extension token any address on its own machine, so that test failed for a daemon on the same computer.
 */
export class DownloadsService {
  constructor(private readonly deps: DownloadsDeps) {}

  async test(): Promise<void> {
    const state = await this.deps.connection.get();
    if (state.kind !== 'connected') throw new Error(t('links.offline'));
    const token = await this.deps.secrets.get(state.targetId);
    if (!token) throw new Error(t('links.offline'));
    const whoami =
      this.deps.whoami ?? ((baseUrl, secret) => new DlmClient({ baseUrl, token: secret }).whoami());
    const who = await whoami(state.baseUrl, token);
    // A read-only token is accepted by the daemon but every download is then refused.
    if (who.scope === 'read') throw new Error(t('onboarding.readOnly'));
  }
}
