import { Component, OnInit } from '@angular/core';
import { Router, NavigationStart, NavigationEnd, NavigationCancel, NavigationError } from '@angular/router';
import { ThemeService } from './core/services/theme.service';
import { LoadingService } from './core/services/loading.service';
import { LanguageService } from './core/services/language.service';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit {
  title = 'EduCRM';
  isLoading$: Observable<boolean>;

  constructor(
    private themeService: ThemeService,
    private languageService: LanguageService,
    private loadingService: LoadingService,
    private router: Router
  ) {
    this.isLoading$ = this.loadingService.showOverlay$.pipe(
      tap(showOverlay => {
        if (showOverlay) {
          document.body.classList.add('body-loading-lock');
        } else {
          document.body.classList.remove('body-loading-lock');
        }
      })
    );

    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        this.loadingService.show();
      } else if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        this.loadingService.hide();
      }
    });
  }

  ngOnInit(): void {
    this.themeService.init();
    // Applies the persisted language (or 'en' default) app-wide, before any feature
    // module renders — this is what makes the whole app, not just the navbar, come up
    // in the previously-selected language on reload/login.
    this.languageService.init();
  }
}
