import { HttpClient, HttpEvent } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CreateOrderDto, Order } from '../../../core/models/order.model';
import { Professional } from '../../../core/models/professional.model';
import { ClientPronunciation } from '../../../core/models/pronunciation.model';
import { Service } from '../../../core/models/service.model';
import { WalletBalance } from '../../../core/models/wallet.model';
import {
  ProfessionalApiResponse,
  ProfessionalService,
} from '../../professionals/services/professional';
import {
  PrivatePronunciationApiItem,
  PronunciationService,
} from '../../pronunciations/services/pronunciation';

interface OnBehalfContextResponse {
  client: OnBehalfContext['client'];
  balance: WalletBalance;
  voiceActors: ProfessionalApiResponse;
  producers: ProfessionalApiResponse;
  services: Service[];
  pronunciations: { items: PrivatePronunciationApiItem[] };
}

/** Saldo e catálogo vistos pelo cliente que receberá o pedido. */
export interface OnBehalfContext {
  client: { id: string; name: string | null; email: string };
  balance: WalletBalance;
  voiceActors: Professional[];
  producers: Professional[];
  services: Service[];
  pronunciations: ClientPronunciation[];
}

@Injectable({ providedIn: 'root' })
export class OrderOnBehalfService {
  private readonly baseUrl = `${environment.apiUrl}/orders/on-behalf`;
  // HttpClient direto: a tela precisa do status e da mensagem originais da API.
  private readonly http = inject(HttpClient);
  private readonly professionals = inject(ProfessionalService);
  private readonly pronunciations = inject(PronunciationService);

  context(clientId: string): Observable<OnBehalfContext> {
    return this.http.get<OnBehalfContextResponse>(`${this.baseUrl}/${clientId}/context`).pipe(
      map((response) => ({
        ...response,
        voiceActors: this.professionals.normalizeResponse(response.voiceActors).professionals,
        producers: this.professionals.normalizeResponse(response.producers).professionals,
        pronunciations: response.pronunciations.items.map((item) =>
          this.pronunciations.normalizePrivatePronunciation(item),
        ),
      })),
    );
  }

  create(clientId: string, dto: CreateOrderDto): Observable<HttpEvent<Order>> {
    return this.http.post<Order>(`${this.baseUrl}/${clientId}`, dto, {
      reportProgress: true,
      observe: 'events',
    });
  }
}
