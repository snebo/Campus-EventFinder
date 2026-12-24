import { Lock, ChevronRight, LucideAngularModule } from 'lucide-angular';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SecurityLinkComponent } from './security-link.component';

describe('SecurityLinkComponent', () => {
  let component: SecurityLinkComponent;
  let fixture: ComponentFixture<SecurityLinkComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SecurityLinkComponent, LucideAngularModule.pick({ Lock, ChevronRight })],
    }).compileComponents();

    fixture = TestBed.createComponent(SecurityLinkComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('label', 'Change password');
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
