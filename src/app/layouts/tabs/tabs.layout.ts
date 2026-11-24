import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { filter } from 'rxjs';

import { APP_ROUTES } from '../../core/constants/routes';
import { AuthService } from '../../core/services/auth.service';
import { profileImage } from '../../core/utils/image-src';

interface RailLink {
  href: string;
  label: string;
  hint: string;
  icon: string;
  group: 'Clinical' | 'Account';
}

const LINKS: readonly RailLink[] = [
  {
    href: '/tabs/patients',
    label: 'Patients',
    hint: 'Register, assess, prescribe',
    icon: 'people-outline',
    group: 'Clinical',
  },
  {
    href: '/tabs/appointments',
    label: 'Appointments',
    hint: 'Book and open a visit',
    icon: 'calendar-outline',
    group: 'Clinical',
  },
  {
    href: '/tabs/ward',
    label: 'Patient Details',
    hint: 'Inpatients for this doctor',
    icon: 'bed-outline',
    group: 'Clinical',
  },
  { href: '/tabs/profile', label: 'Profile', hint: 'Licence and speciality', icon: 'person-outline', group: 'Account' },
  {
    href: '/tabs/settings',
    label: 'Settings',
    hint: 'Theme and this device',
    icon: 'settings-outline',
    group: 'Account',
  },
];

const TOP_LEVEL = new Set([
  '/tabs/patients',
  '/tabs/appointments',
  '/tabs/ward',
  '/tabs/profile',
  '/tabs/settings',
  '/tabs/dashboard',
]);

@Component({
  selector: 'app-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonRouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './tabs.layout.html',
  styleUrl: './tabs.layout.scss',
})
export class TabsPage {
  readonly native = Capacitor.isNativePlatform();
  readonly links = LINKS;
  readonly groups = ['Clinical', 'Account'] as const;

  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  readonly menuOpen = signal(false);
  readonly compact = signal(false);
  private readonly url = signal(this.router.url);

  readonly showMenuButton = computed(() => {
    if (!this.compact()) {
      return false;
    }
    const path = this.url().split('?')[0].replace(/\/$/, '');
    return TOP_LEVEL.has(path);
  });

  readonly doctorName = computed(() => this.auth.session()?.user.fullName || 'Signed-in doctor');
  readonly doctorPhoto = computed(() => profileImage(this.auth.session()?.user.avatarUrl));

  readonly doctorMeta = computed(() => {
    const session = this.auth.session();
    const role = session?.user.role || 'Doctor';
    const hospital = session?.doctor?.hospitalName || session?.user.hospitalName;
    return hospital ? `${role} · ${hospital}` : role;
  });

  constructor() {
    if (this.native || typeof window === 'undefined') {
      return;
    }

    const media = window.matchMedia('(max-width: 991px)');
    const sync = (): void => {
      this.compact.set(media.matches);
      if (!media.matches) {
        this.menuOpen.set(false);
      }
    };
    sync();
    media.addEventListener('change', sync);
    inject(DestroyRef).onDestroy(() => media.removeEventListener('change', sync));

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        this.url.set(event.urlAfterRedirects);
        this.menuOpen.set(false);
      });
  }

  linksFor(group: RailLink['group']): readonly RailLink[] {
    return this.links.filter((link) => link.group === group);
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  signOut(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl(APP_ROUTES.login),
      error: () => void this.router.navigateByUrl(APP_ROUTES.login),
    });
  }
}
