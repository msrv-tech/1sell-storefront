import useSWR from 'swr'

export interface AddressConfig {
  enabled: boolean
  provider?: 'dadata' | string
  country?: string
}

const fetcher = (url: string) => fetch(url).then(res => {
  if (!res.ok) {
    throw new Error(`Failed to fetch: ${res.status}`)
  }
  return res.json()
})

export function useAddressConfig(): {
  config: AddressConfig | null
  isLoading: boolean
  error: any
} {
  const { data, error, isLoading } = useSWR<AddressConfig>(
    '/api/meta/address-config',
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      refreshInterval: 60000, // Обновляем каждую минуту
      dedupingInterval: 30000, // Дедупликация на 30 секунд
      onErrorRetry: (error, key, config, revalidate, { retryCount }) => {
        // Не ретраим при 503 ошибках (недоступен Core API)
        if (error.message.includes('503')) {
          return
        }
        if (retryCount < 3) {
          setTimeout(() => revalidate({ retryCount }), 5000)
        }
      }
    }
  )

  return {
    config: data || null,
    isLoading,
    error
  }
}

