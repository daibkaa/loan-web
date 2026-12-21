import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideHttpClient, withInterceptors, withInterceptorsFromDi } from '@angular/common/http';
import { errorInterceptor } from './core/error.interceptor';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideOAuthClient } from 'angular-oauth2-oidc';
import { environment } from '../environments/environment';
import { AuthService } from './auth/auth.service';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    // errorInterceptor dung truoc interceptor gan token (DI) -> moi lan retry deu di qua lop gan token
    provideHttpClient(withInterceptors([errorInterceptor]), withInterceptorsFromDi()),
    // Gan "Authorization: Bearer" cho moi request toi API (qua proxy /client-api/v1)
    provideOAuthClient({
      resourceServer: {
        allowedUrls: [environment.clientApiRoot],
        sendAccessToken: true,
      },
    }),
    // Dang nhap phai xong truoc khi router chay guard
    provideAppInitializer(() => inject(AuthService).init()),
  ],
};
