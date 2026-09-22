import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { Router, NavigationEnd } from '@angular/router';
import { MatSidenav } from '@angular/material/sidenav';
import { AuthService } from '../../core/services/auth.service';
import { NavService } from '../../core/services/nav.service';
import { ThemeService } from '../../core/services/theme.service';
import { navItems } from './sidebar/sidebar-data';

const MOBILE_VIEW = 'screen and (max-width: 768px)';
const TABLET_VIEW = 'screen and (min-width: 769px) and (max-width: 1024px)';
const MONITOR_VIEW = 'screen and (min-width: 1024px)';

@Component({
  selector: 'app-full',
  templateUrl: './full.component.html',
  styleUrls: [],
})
export class FullComponent implements OnInit, OnDestroy {

  @ViewChild('leftsidenav')
  public sidenav: MatSidenav | any;

  //get options from service
  isSidebarMini = false;
  private layoutChangesSubscription = Subscription.EMPTY;
  private subscriptions = new Subscription();
  private isMobileScreen = false;
  private isContentWidthFixed = true;
  private isCollapsedWidthFixed = false;
  private htmlElement!: HTMLHtmlElement;

  get isOver(): boolean {
    return this.isMobileScreen;
  }

  constructor(
    private breakpointObserver: BreakpointObserver,
    private authService: AuthService,
    private navService: NavService,
    public themeService: ThemeService,
    private router: Router
  ) {
    this.htmlElement = document.querySelector('html')!;
    this.layoutChangesSubscription = this.breakpointObserver
      .observe([MOBILE_VIEW, TABLET_VIEW, MONITOR_VIEW])
      .subscribe((state) => {
        // SidenavOpened must be reset true when layout changes
        this.isMobileScreen = state.breakpoints[MOBILE_VIEW];
        this.isContentWidthFixed = state.breakpoints[MONITOR_VIEW];
      });

    // Close mobile sidebar on route navigation
    this.subscriptions.add(
      this.router.events
        .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
        .subscribe(() => {
          if (this.isOver && this.sidenav && this.sidenav.opened) {
            this.sidenav.close();
          }
        })
    );

    // Close mobile sidebar on nav selection request
    this.subscriptions.add(
      this.navService.closeNavRequest$.subscribe(() => {
        if (this.isOver && this.sidenav && this.sidenav.opened) {
          this.sidenav.close();
        }
      })
    );
  }

  get footerNavItems() {
    const user = this.authService.currentUserValue;
    if (!user) return [];

    const role = user.role.toUpperCase();
    
    // Check if the user has a specific role that has its own menu items
    const hasSpecificRoleItems = navItems.some(item => 
      item.roles && item.roles.map(r => r.toUpperCase()).includes(role)
    );

    const items = navItems.filter((item) => {
      if (!item.displayName || !item.route) return false;
      if (!item.roles || item.roles.length === 0) return true;
      const normalizedRoles = item.roles.map((r) => r.toUpperCase());
      
      if (normalizedRoles.includes(role)) return true;

      // Special employee fallback: only apply if the user does NOT have their own specific role items
      if (!hasSpecificRoleItems && normalizedRoles.includes('EMPLOYEE') && user.isEmployee) {
        return true;
      }

      return false;
    });

    // Take the top 5 dynamic navigation routes for this role
    return items.slice(0, 5);
  }

  ngOnInit(): void { }

  ngOnDestroy() {
    this.layoutChangesSubscription.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  toggleCollapsed() {
    this.isContentWidthFixed = false;
  }

  onSidenavClosedStart() {
    this.isContentWidthFixed = false;
  }

  onSidenavOpenedChange(isOpened: boolean) {
    this.isCollapsedWidthFixed = !this.isOver;
  }

  handleSidebarToggle() {
    if (this.isOver) {
      this.sidenav.toggle();
    } else {
      this.isSidebarMini = !this.isSidebarMini;
    }
  }
}
