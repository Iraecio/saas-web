import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  // compileComponents resolve o @defer do toaster, que importa o módulo Lucide
  // inteiro: no vitest essa primeira importação passa dos 10s padrão, e com a
  // suíte completa em paralelo chega a passar de 30s.
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  }, 60_000);

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });
});
