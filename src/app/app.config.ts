import {
  APP_INITIALIZER,
  ApplicationConfig,
  LOCALE_ID,
  PLATFORM_ID,
  inject,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser, registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import {
  provideRouter,
  withComponentInputBinding,
  withNavigationErrorHandler,
} from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  provideClientHydration,
  withEventReplay,
  withNoIncrementalHydration,
} from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { responseTransformInterceptor } from './core/interceptors/response-transform.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { impersonationInterceptor } from './core/interceptors/impersonation.interceptor';
import { AuthService } from './core/services/auth';
import { reloadOnChunkError } from './core/utils/chunk-reload';

registerLocaleData(localePt, 'pt-BR');

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withNavigationErrorHandler((event) => {
        const win = inject(DOCUMENT).defaultView;
        if (win && isPlatformBrowser(inject(PLATFORM_ID))) reloadOnChunkError(event, win);
      }),
    ),
    provideHttpClient(
      withFetch(),
      withInterceptors([
        responseTransformInterceptor,
        authInterceptor,
        impersonationInterceptor,
        errorInterceptor,
      ]),
    ),
    provideClientHydration(withEventReplay(), withNoIncrementalHydration()),
    {
      provide: APP_INITIALIZER,
      multi: true,
      useFactory: () => {
        const auth = inject(AuthService);
        const platformId = inject(PLATFORM_ID);
        return () => {
          if (!isPlatformBrowser(platformId)) return Promise.resolve();
          return firstValueFrom(auth.bootstrap()).then(() => void 0);
        };
      },
    },
  ],
};
