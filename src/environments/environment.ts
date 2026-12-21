import { AuthConfig } from 'angular-oauth2-oidc';

/** Moi truong local: Keycloak 8180 (realm loan), API di qua dev-server proxy (proxy.env.conf.js). */
export const environment = {
  production: false,
  /** Moi API nguoi dung cua backend nam duoi /client-api/v1/** (spec client-api); /internal/** chi danh cho S2S. */
  clientApiRoot: '/client-api/v1',
  authUrl: 'http://localhost:8180',
  realm: 'loan',
  clientId: 'loan-spa',
};

export const authConfig: AuthConfig = {
  issuer: `${environment.authUrl}/realms/${environment.realm}`,
  redirectUri: window.location.origin + '/',
  postLogoutRedirectUri: window.location.origin + '/',
  clientId: environment.clientId,
  responseType: 'code', // Authorization Code + PKCE (client public)
  scope: 'openid profile',
  requireHttps: false,
  showDebugInformation: !environment.production,
  sessionChecksEnabled: false,
};
