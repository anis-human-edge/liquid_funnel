const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function fetcher<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

export const api = {
  journeys: {
    list: () => fetcher('/api/journeys'),
    get: (id: string) => fetcher(`/api/journeys/${id}`),
    create: (data: Record<string, unknown>) =>
      fetcher('/api/journeys', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Record<string, unknown>) =>
      fetcher(`/api/journeys/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    publish: (id: string) =>
      fetcher(`/api/journeys/${id}/publish`, { method: 'POST' }),
    unpublish: (id: string) =>
      fetcher(`/api/journeys/${id}/unpublish`, { method: 'POST' }),
    delete: (id: string) =>
      fetcher(`/api/journeys/${id}`, { method: 'DELETE' }),
  },
  segments: {
    list: (journeyId: string) => fetcher(`/api/journeys/${journeyId}/segments`),
    create: (journeyId: string, data: Record<string, unknown>) =>
      fetcher(`/api/journeys/${journeyId}/segments`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Record<string, unknown>) =>
      fetcher(`/api/segments/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) =>
      fetcher(`/api/segments/${id}`, { method: 'DELETE' }),
  },
  contentLibrary: {
    list: (journeyId: string) => fetcher(`/api/journeys/${journeyId}/content-library`),
    create: (journeyId: string, data: Record<string, unknown>) =>
      fetcher(`/api/journeys/${journeyId}/content-library`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Record<string, unknown>) =>
      fetcher(`/api/content-library/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) =>
      fetcher(`/api/content-library/${id}`, { method: 'DELETE' }),
  },
  slots: {
    list: (journeyId: string) => fetcher(`/api/journeys/${journeyId}/slots`),
    update: (id: string, data: Record<string, unknown>) =>
      fetcher(`/api/slot-content/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    regenerate: (id: string) =>
      fetcher(`/api/slot-content/${id}/regenerate`, { method: 'POST' }),
  },
  leads: {
    list: (journeyId: string, page?: number) =>
      fetcher(`/api/journeys/${journeyId}/leads?page=${page || 1}`),
    get: (id: string) => fetcher(`/api/leads/${id}`),
    export: (journeyId: string) =>
      fetcher(`/api/journeys/${journeyId}/leads/export`, { method: 'POST' }),
  },
  analytics: {
    overview: (journeyId: string) => fetcher(`/api/journeys/${journeyId}/analytics/overview`),
    events: (journeyId: string) => fetcher(`/api/journeys/${journeyId}/analytics/events`),
    alerts: (journeyId: string) => fetcher(`/api/journeys/${journeyId}/alerts`),
  },
};
