import { provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { afterEach, expect, it, vi } from 'vitest';
import elItemDetail from '../../assets/i18n/el/item-detail.json';
import { CartService } from '../services/cart.service';
import { ConfigService } from '../services/config.service';
import { ModeService } from '../services/mode.service';
import { ItemDetailPage } from './item-detail.page';

const storageKey = 'online-order-cart-v1';

afterEach(() => localStorage.removeItem(storageKey));

it('adds two identically customized sweet crepes with one cart action', async () => {
  localStorage.removeItem(storageKey);
  await TestBed.configureTestingModule({
    imports: [ItemDetailPage, TranslateModule.forRoot()],
    providers: [
      provideRouter([]),
      provideIonicAngular(),
      provideZoneChangeDetection(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '53' }) } } },
      { provide: ConfigService, useValue: { isOnlineOrderingEnabled: true } },
      { provide: ModeService, useValue: { isDineIn: false } },
    ],
  }).compileComponents();
  const translate = TestBed.inject(TranslateService);
  translate.setTranslation('el', { 'item-detail': elItemDetail });
  translate.use('el');
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const fixture = TestBed.createComponent(ItemDetailPage);
  fixture.autoDetectChanges();
  await fixture.whenStable();

  const page = fixture.nativeElement as HTMLElement;
  const actionBar = page.querySelector<HTMLElement>('.action-bar')!;
  actionBar.style.width = '320px';
  const quantity = page.querySelector<HTMLElement>('.item-quantity')!;
  const [decrease, increase] = page.querySelectorAll<HTMLButtonElement>('.item-quantity button');
  const addButton = page.querySelector<HTMLIonButtonElement>('.add-btn')!;
  expect(quantity.getBoundingClientRect().right).toBeLessThan(addButton.getBoundingClientRect().left);
  expect(quantity.getBoundingClientRect().bottom).toBeGreaterThan(addButton.getBoundingClientRect().top);
  expect(actionBar.getBoundingClientRect().height).toBeLessThanOrEqual(72);
  const ingredientNames = ['SWE_MERENTA', 'SWE_MPISKOTO', 'SWE_MPANANA'];
  expect(decrease.disabled).toBe(true);
  expect(addButton.disabled).toBe(true);

  for (const name of ingredientNames) {
    const option = Array.from(page.querySelectorAll<HTMLButtonElement>('.extra-chip'))
      .find((button) => button.querySelector('.extra-name')?.textContent?.trim() === name);
    expect(option).toBeDefined();
    option!.click();
  }
  increase.click();
  await fixture.whenStable();

  expect(page.querySelector('.item-quantity .qty-value')?.textContent?.trim()).toBe('2');
  expect(page.querySelector('.total-value')?.textContent?.trim()).toBe('€10.00');
  expect(addButton.disabled).toBe(false);
  addButton.click();
  await fixture.whenStable();

  const cart = TestBed.inject(CartService);
  expect(cart.getItems()).toEqual([expect.objectContaining({
    id: 53,
    quantity: 2,
    basePrice: 3.5,
    ingredients: ingredientNames.map((name) => ({ name, price: 0.5 })),
  })]);
  expect(cart.getTotal()).toBe(10);
  expect(navigate).toHaveBeenCalledWith(['/home']);

  fixture.componentInstance.ionViewWillEnter();
  expect(fixture.componentInstance.quantity).toBe(1);
});
