/** Listas da API chegam como array ou paginadas ({ items, total }); a tela só precisa dos itens. */
export type ListResponse<T> = T[] | { items?: T[] | null; data?: T[] | null } | null | undefined;

export function listItems<T>(response: ListResponse<T>): T[] {
  if (Array.isArray(response)) return response;
  return response?.items ?? response?.data ?? [];
}
