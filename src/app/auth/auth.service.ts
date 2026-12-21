import { Injectable, computed, inject, signal } from '@angular/core';
import { OAuthService } from 'angular-oauth2-oidc';
import { authConfig } from '../../environments/environment';
import { PERMISSIONS, Permission, Role } from './permissions';

const KNOWN: Role[] = ['CUSTOMER', 'OFFICER', 'ADMIN'];

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly oauth = inject(OAuthService);
  private readonly _roles = signal<Role[]>([]);
  readonly roles = this._roles.asReadonly();
  readonly username = signal<string | null>(null);
  readonly loggedIn = computed(() => this.username() !== null);

  /** Goi trong APP_INITIALIZER: nap discovery, xu ly ?code= sau redirect, bat silent refresh. */
  async init(): Promise<void> {
    this.oauth.configure(authConfig);
    this.oauth.setupAutomaticSilentRefresh();
    this.oauth.events.subscribe(() => this.refreshState());
    await this.oauth.loadDiscoveryDocumentAndTryLogin();
    this.refreshState();
  }

  login(targetUrl?: string): void {
    this.oauth.initCodeFlow(targetUrl);
  }

  logout(): void {
    this.oauth.logOut();
  }

  /** URL cu truoc khi bi chuyen sang Keycloak (state). */
  get redirectTarget(): string | undefined {
    const s = this.oauth.state;
    return s ? decodeURIComponent(s) : undefined;
  }

  has(permission: Permission): boolean {
    const allowed = PERMISSIONS[permission] as Role[];
    return this._roles().some((r) => allowed.includes(r));
  }

  private refreshState(): void {
    if (!this.oauth.hasValidAccessToken()) {
      this.username.set(null);
      this._roles.set([]);
      return;
    }
    const claims = decodeJwt(this.oauth.getAccessToken());
    let roles = ((claims['realm_access']?.roles ?? []) as string[]).filter((r): r is Role =>
      KNOWN.includes(r as Role),
    );
    // BR-07: ADMIN + OFFICER khong duoc dung chung -> bo OFFICER (giong KeycloakRoleConverter backend)
    if (roles.includes('ADMIN')) roles = roles.filter((r) => r !== 'OFFICER');
    this._roles.set(roles);
    this.username.set(claims['preferred_username'] ?? claims['sub']);
  }
}

function decodeJwt(token: string): Record<string, any> {
  const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(decodeURIComponent(escape(atob(part))));
}
