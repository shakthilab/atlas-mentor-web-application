import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  private activeRequests = 0;
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private overlaySubject = new BehaviorSubject<boolean>(false);
  private overlayTimer: any = null;

  isLoading$: Observable<boolean> = this.loadingSubject.asObservable();
  showOverlay$: Observable<boolean> = this.overlaySubject.asObservable();

  show(): void {
    this.activeRequests++;
    Promise.resolve().then(() => {
      this.loadingSubject.next(true);

      if (!this.overlayTimer) {
        // Show full blocking overlay only if loading takes longer than 250ms
        this.overlayTimer = setTimeout(() => {
          if (this.activeRequests > 0) {
            this.overlaySubject.next(true);
          }
        }, 250);
      }
    });
  }

  hide(): void {
    this.activeRequests--;
    if (this.activeRequests <= 0) {
      this.activeRequests = 0;
      if (this.overlayTimer) {
        clearTimeout(this.overlayTimer);
        this.overlayTimer = null;
      }
      Promise.resolve().then(() => {
        this.loadingSubject.next(false);
        this.overlaySubject.next(false);
      });
    }
  }

  forceHide(): void {
    this.activeRequests = 0;
    if (this.overlayTimer) {
      clearTimeout(this.overlayTimer);
      this.overlayTimer = null;
    }
    Promise.resolve().then(() => {
      this.loadingSubject.next(false);
      this.overlaySubject.next(false);
    });
  }
}
