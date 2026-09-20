import { Component, Input, OnChanges } from '@angular/core';
import { NavItem } from './nav-item';
import { Router } from '@angular/router';
import { NavService } from '../../../../core/services/nav.service';

@Component({
  selector: 'app-nav-item',
  templateUrl: './nav-item.component.html',
  styleUrls: [],
})
export class AppNavItemComponent implements OnChanges {
  @Input() item: NavItem | any;
  @Input() depth: any;

  constructor(public navService: NavService, public router: Router) {
    if (this.depth === undefined) {
      this.depth = 0;
    }
  }

  ngOnChanges() {
    this.navService.currentUrl.subscribe((url: string) => {
      if (this.item.route && url) {
      }
    });
  }

  isItemActive(route: string): boolean {
    if (!route) return false;
    
    // For main dashboards, require exact match to prevent false positives for sub-pages
    const exactRoutes = ['/admin', '/student', '/employee', '/manager', '/branch-partner', '/company', '/referral'];
    if (exactRoutes.includes(route)) {
      return this.router.isActive(route, true);
    }
    
    // For other routes (e.g., /employee/task-accountability), match if the current path starts with the route
    const currentPath = this.router.url.split('?')[0];
    return currentPath.startsWith(route);
  }

  onItemSelected(item: NavItem) {
    if (!item.children || !item.children.length) {
      this.router.navigate([item.route]);
    }
 
    // scroll
    document.querySelector('.page-wrapper')?.scroll({
      top: 0,
      left: 0,
    });
  }
}
