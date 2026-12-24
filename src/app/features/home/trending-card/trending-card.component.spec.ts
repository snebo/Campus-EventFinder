import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TrendingCardComponent } from './trending-card.component';

describe('TrendingCardComponent', () => {
  let component: TrendingCardComponent;
  let fixture: ComponentFixture<TrendingCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrendingCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TrendingCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('event', { id: 'trnd-01', title: 'Jollof Festival', when: 'Today' });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
