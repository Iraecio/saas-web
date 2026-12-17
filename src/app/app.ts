import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToasterComponent } from './shared/ui/toast/toaster';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, ToasterComponent],
  // O toaster fica fora do bundle inicial: os ícones Lucide vivem num único módulo e
  // entrariam inteiros no carregamento. As notificações ficam no serviço até ele montar.
  template: `<router-outlet />
    @defer (on idle) {
      <ui-toaster />
    }`,
})
export class App {}
